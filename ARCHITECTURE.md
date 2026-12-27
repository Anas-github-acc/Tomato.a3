<p align="center">
  <img src="https://tomato.anasahamad.tech/Tomato_icon_red.png" alt="Tomato Live" width="140" />
</p>

<h1 align="center">Architecture</h1>

<p align="center">System design and engineering trade-offs behind Tomato Live.</p>

---

## Overview

Tomato Live is a Go monolith deployed as a single container on AWS ECS Fargate. One process handles the HTTP API, the dispatch workers, and the rider offline sweeper. Postgres is the source of truth for orders and payments. Redis holds rider locations, dispatch offers, and the Redis Streams queue. The web client is a Next.js 16 application deployed to Vercel.

---

## Order Flow

```mermaid
flowchart TD
    A[Customer on Next.js web] -->|POST /api/orders| B[Go API: order PLACED]
    W[Payment provider] -->|signed webhook| P[Verify HMAC, set paid_at]
    B --> P
    P -->|restaurant accepts| C[ACCEPTED]
    C -->|restaurant marks ready| D[READY]
    D -->|XADD| S[(Redis Stream dispatch:ready)]
    S --> E[Dispatch worker]
    E -->|H3 k-ring search| R[(Rider index in Redis)]
    E -->|offer, SET NX, 30s TTL| F[Best-ranked rider]
    F -->|POST .../offers/offerId/accept| G[Conditional UPDATE in Postgres]
    G --> H[PICKED_UP, then DELIVERED]
    H -->|location pings| R
    B -.->|GET /api/orders/id/track| T[SSE: snapshot, location, eta, status, close]
```

### Notes on the flow

The payment webhook does not transition the order on its own. It verifies the HMAC signature, records the payment, and stamps `paid_at` on the order. Only then can the restaurant transition the order into `ACCEPTED`.

When an order enters `READY`, the service appends a message to the `dispatch:ready` Redis Stream. A pool of dispatch workers consumes the stream through a consumer group. Each worker performs an H3 k-ring search around the restaurant cell, scores candidate riders by distance (with a boost for batchable orders), and creates an offer with `SET NX` and a 30 second TTL.

If the offer is not accepted within 30 seconds, the next candidate rider is offered the order. If no candidate accepts after `DISPATCH_MAX_ATTEMPTS`, the message is dead-lettered to `dispatch:dlq`.

A `PLACED` order may be cancelled by the customer or the restaurant. An `ACCEPTED` order may be cancelled only by the restaurant. Once dispatched, only administrative action can cancel.

### Ranking rules

Rider ranking is primarily by haversine distance from the restaurant. Two modifiers apply:

- **Batching boost.** A rider already carrying one order receives a head-start if the new pickup is within 700 m and the drop direction aligns within a tolerance of the current drop.
- **Surge expansion.** A pickup cell with 10 or more unaccepted orders expands the search radius to 1.5 times the default.

---

## Data Model

Migrations are in [apps/api/migrations](apps/api/migrations). Rider positions are not stored in Postgres.

### users

Every account, regardless of role.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | primary key |
| email | text | unique |
| password_hash | text | bcrypt |
| role | text | customer, restaurant, rider, admin |
| name | text | |
| phone | text | |
| created_at | timestamptz | |

### restaurants

One per restaurant user. Deleted with the user.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | primary key |
| user_id | uuid | unique, FK users, ON DELETE CASCADE |
| name | text | |
| lat, lng | double precision | pickup coordinates |
| created_at | timestamptz | |

### riders

One per rider user. Deleted with the user.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | primary key |
| user_id | uuid | unique, FK users, ON DELETE CASCADE |
| capacity | int | default 2, max concurrent orders |
| is_online | bool | updated by offline sweeper |
| created_at | timestamptz | |

### orders

The source of truth for every order.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | primary key |
| customer_id | uuid | FK users |
| restaurant_id | uuid | FK restaurants |
| assigned_rider_id | uuid | FK riders, null until accept succeeds |
| status | text | PLACED, ACCEPTED, READY, PICKED_UP, DELIVERED, CANCELLED |
| total | numeric(10,2) | |
| items | jsonb | |
| pickup_lat, pickup_lng | double precision | |
| drop_lat, drop_lng | double precision | |
| idempotency_key | text | |
| paid_at | timestamptz | set by payment webhook |
| placed_at, ready_at, picked_up_at, delivered_at, cancelled_at | timestamptz | |

Indexes: partial unique on `(customer_id, idempotency_key)` where `idempotency_key IS NOT NULL`, plus indexes on `status`, `(restaurant_id, status)`, and `(assigned_rider_id, status)`.

### order_events

Immutable history of status changes. Cascades from orders.

| Column | Type | Notes |
|--------|------|-------|
| id | bigserial | |
| order_id | uuid | FK orders, ON DELETE CASCADE |
| from_status, to_status | text | |
| actor_id, actor_role | uuid, text | |
| reason | text | optional note |
| created_at | timestamptz | |

### payments

Successful payments. One per order on the happy path.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | primary key |
| order_id | uuid | FK orders |
| amount | numeric(10,2) | |
| status | text | |
| provider_payment_id | text | unique |
| created_at | timestamptz | |

### webhook_events

Seen webhook ids. Makes replayed webhooks a no-op.

| Column | Type | Notes |
|--------|------|-------|
| provider_event_id | text | primary key |
| received_at | timestamptz | |
| payload | jsonb | |

---

## Trade-offs

### Go monolith over microservices

One deploy, workers in-process, minimal infrastructure. The dispatcher and the API share a connection pool and a logger. The cost is that scaling the API scales the workers along with it. Acceptable for a city-scale system; a split becomes worth it only at multi-city scale.

### Redis for ephemeral state, Postgres for truth

Offers and locks live in Redis for speed. The accept handler runs a conditional `UPDATE orders SET assigned_rider_id = $r WHERE assigned_rider_id IS NULL AND status = 'READY'` inside a transaction. A lost or expired Redis key cannot cause a double assignment because the Postgres predicate will fail for the second accept. The price is keeping the rider load counter consistent across both stores.

### H3 resolution 9 over PostGIS or geohash

Each H3 cell is approximately 175 m across its edge. Each one is a Redis sorted set keyed by cell id, so widening the search is a matter of reading more rings in constant time per ring. No PostGIS round trip, no geohash prefix scan. Distance filtering and ranking happen in the application after the cells are read.

### Single `cache.t4g.micro` Redis node, cluster mode disabled

The Lua scripts used for offer locking and capacity checks touch multiple keys and require them on the same shard. Cluster mode would force either a keyspace reshape or the loss of cross-key atomicity. The chosen trade is throughput ceiling and a single point of failure in exchange for correctness guarantees. Vertical scale (larger node) is the first step before any horizontal partitioning.

### Server-Sent Events, not WebSockets, for tracking

SSE is one-way, uses plain HTTP, reconnects natively via `Last-Event-ID`, and is cheaper to run behind an ALB. The limitation is that the browser `EventSource` API cannot set an `Authorization` header; the web client currently uses a signed URL fallback when consuming the real stream.

### Neon Postgres in Singapore, Fargate in Mumbai

Cross-region latency is approximately 40 ms per query. The system batches reads where possible, and the hot path (offer, accept) runs predominantly in Redis. If cross-region latency becomes a bottleneck, the migration path is RDS Postgres in `ap-south-1`.

### Demo auto-dispatch flag

`DEMO_AUTO_DISPATCH=true` causes newly created orders to skip payment and restaurant acceptance and transition directly to `READY`. This exists so a grader can create a customer order from the web UI and see it reach a rider without operating a restaurant. The flag is off by default in the code and on in the Terraform deployment. It must be disabled before production use.

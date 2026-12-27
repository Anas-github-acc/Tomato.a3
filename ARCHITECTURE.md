<p align="center">
  <img src="https://tomato.anasahamad.tech/Tomato_icon_red.png" alt="Tomato Live" width="140" />
</p>

<h1 align="center">Tomato Live</h1>

<p align="center">How an order gets from a customer's tap to a rider at the door.</p>

## Order flow

```mermaid
flowchart TD
    A[Customer on Next.js web] -->|POST /api/orders| B[Go API: order PLACED]
    W[Payment provider] -->|signed webhook| P[Sets paid_at]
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

Same thing in plain text.

```
Customer (Next.js web)
   |  POST /api/orders
   v
Go API: order PLACED  <-- signed payment webhook sets paid_at
   |  restaurant accepts (needs paid_at)
   v
ACCEPTED
   |  restaurant marks ready
   v
READY --XADD--> Redis Stream dispatch:ready
                   |
                   v
             Dispatch worker --H3 k-ring--> rider index (Redis)
                   |  offer (SET NX, 30s TTL)
                   v
             Best-ranked rider
                   |  POST /api/riders/{id}/offers/{offerId}/accept
                   v
             Conditional UPDATE (Postgres)
                   |
                   v
             PICKED_UP --> DELIVERED   (location pings go to Redis)

Customer <== SSE /api/orders/{id}/track: snapshot, location, eta, status, close
```

The webhook doesn't move the order by itself. It records the payment and stamps `paid_at`, and the restaurant can't accept until that's set. A PLACED order can be cancelled by the customer or the restaurant, an ACCEPTED one only by the restaurant.

No answer in 30 seconds, and the next rider gets asked. If nobody takes it, the order goes on a retry list and comes back to the stream 10 seconds later. A reaper reclaims messages from dead workers and dead-letters the ones that keep failing.

Ranking is mostly distance. A rider already carrying one order gets a head start if the new pickup is within 700m and the drop is in roughly the same direction. A pickup cell with 10+ open orders searches a 1.5x wider radius.

## Data model

Migrations live in [apps/api/migrations](apps/api/migrations). Rider positions aren't in Postgres at all.

**users** - every account, all roles.
- `id`, `email` (unique), `password_hash`, `role`, `name`, `phone`, `created_at`

**restaurants** - one per restaurant user, deleted with it.
- `id`, `user_id` (unique), `name`, `lat`, `lng`, `created_at`

**riders** - one per rider user, deleted with it.
- `id`, `user_id` (unique), `capacity` (default 2), `is_online`, `created_at`

**orders** - the truth about every order.
- `id`, `customer_id`, `restaurant_id`, `assigned_rider_id`
- `status`, `total`, `items` (jsonb)
- `pickup_lat`, `pickup_lng`, `drop_lat`, `drop_lng`
- `idempotency_key`, `paid_at`
- `created_at`, `updated_at`, `placed_at`, `ready_at`, `picked_up_at`, `delivered_at`, `cancelled_at`

Unique on `(customer_id, idempotency_key)` when a key is sent, so a double tap makes one order. Indexed on `status`, `(restaurant_id, status)` and `(assigned_rider_id, status)`.

**order_events** - history of status changes and dispatch notes (`ON DELETE CASCADE` from orders).
- `id`, `order_id`, `from_status`, `to_status`, `actor_id`, `actor_role`, `reason`, `created_at`

**payments** - successful payments.
- `id`, `order_id`, `amount`, `status`, `provider_payment_id` (unique), `created_at`

**webhook_events** - seen webhook ids, so a redelivery is a no-op.
- `provider_event_id` (primary key), `received_at`, `payload`

## Trade-offs

**One Go monolith.** One deploy, workers in-process, hardly any infra. The cost is that scaling the API scales the workers too.

**Redis decides who gets asked, Postgres decides who got it.** Offers and locks are fast and throwaway. Accept runs an `UPDATE ... WHERE assigned_rider_id IS NULL AND status = 'READY'`, so a lost or expired Redis key can't double-assign. The price is keeping two stores in step (the rider load counter lives in both, more or less).

**H3 resolution 9 instead of PostGIS or geohash.** Cells have ~175m edges. Each one is a Redis set, so widening the search is just reading more rings, then one batched Postgres query for capacities. We own the distance filtering and ranking ourselves.

**One `cache.t4g.micro` Redis node, cluster mode off.** The Lua scripts touch several keys and need them on one shard. Scaling out would mean reshaping the keyspace or giving up cross-key atomicity. It's also a single point of failure.

**SSE, not WebSockets, for tracking.** It's one-way data and plain HTTP. A reconnect just gets a fresh snapshot. The catch: browser `EventSource` can't set an `Authorization` header and the endpoint wants one, so the web page doesn't get the real stream yet.

**Neon in Singapore, Fargate in Mumbai.** About 40ms between them, which we're living with. If it bites, move to RDS.

**A demo auto-dispatch flag.** With `DEMO_AUTO_DISPATCH` on, new orders skip payment and restaurant accept and land straight in READY, so you can reach the rider screen with two accounts. It's off by default in the app and on in the Terraform deploy. Turn it off before anyone pays real money.

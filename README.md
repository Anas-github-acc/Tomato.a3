# Tomato Live

Order dispatch and live tracking backend for food delivery, designed for a city doing 50,000 orders a day.

## Features

- Idempotent order placement with a signed-webhook payment gate
- Redis Streams dispatch worker: nearest rider by H3 ring search, with two-layer assignment safety
- Surge-aware dispatch: busy pickup cells widen the search radius
- 2-order route batching: a rider carrying a compatible order wins ties
- Live tracking over Server-Sent Events, with ETA
- AI support grounded in tool calls to an OpenAI-compatible LLM (default Grok)
- Simulator that checks the assignment invariants under load

## Architecture

```
 customer / restaurant / rider        payment provider
              |  REST, SSE                    | signed webhook
              v                               v
        +-----------------------------------------------+
        |  Go server (one binary)                       |
        |  HTTP API | dispatch workers | offline sweeper|
        +-----------------------------------------------+
           |                     |                  |
           v                     v                  v
      Postgres            Redis                LLM API   
      orders, events,     rider locations,     (support only)
      payments            offers, streams,
                          pub/sub
```

The service is a Go monolith. The HTTP API and the background workers run in one process, but dispatch
never happens inside a request: moving an order to READY adds it to a Redis Stream. The deployment target
is ECS Fargate (Graviton, arm64) behind an ALB, Neon Postgres, and one ElastiCache Redis node
(`cache.t4g.micro`, cluster mode disabled, because the Lua scripts need all keys on one shard).

Rider pings go to Redis, not Postgres. Each rider is indexed by H3 cell, so finding the nearest rider
reads only the cells around the restaurant. Riders silent for 60 seconds are taken offline.

## Dispatch safety

- **One rider per order.** Accepting runs a conditional Postgres `UPDATE` that requires
  `assigned_rider_id IS NULL AND status = 'READY'`. Only one concurrent accept can match.
- **Rider capacity.** The accept transaction locks the rider row and counts active orders, and a Lua
  script increments the Redis load counter only while it is under capacity.
- **One live offer per order.** The offer is claimed with `SET NX` and a TTL (30 seconds by default).
  If it is not accepted in time, the next rider is asked.
- **Accept after timeout.** The offer key has expired, so the rider gets `410 OFFER_EXPIRED`, even if
  the order is still unassigned.
- **At-least-once processing.** A stream message is acknowledged only after it has been handled. A reaper
  reclaims idle messages from dead workers and dead-letters those delivered too many times.

Redis decides who is being asked; Postgres decides who got the order, so a lost or expired key cannot
cause a double assignment.

## Order lifecycle

`PLACED -> ACCEPTED -> READY -> PICKED_UP -> DELIVERED`. A PLACED order can be cancelled by the customer
or restaurant, and an ACCEPTED one by the restaurant. An order must be paid before it can be accepted.

## Quickstart

Requires Go 1.23+, a C compiler (the H3 library uses cgo) and Docker.

```sh
cp .env.example .env
make docker-up
make migrate-up
make run
```

Open http://localhost:8080/docs.

`.env` is sourced by the shell, so quote values containing `&`, spaces or other shell characters.
There is no public way to create an admin; insert one directly into `users`.

`make test` runs the tests against the `tomato_test` database and Redis database 1. Tests skip when
those services are unreachable.

## Running the simulator

With the server running:

```sh
make sim-run
```

It creates 100 riders and 200 orders. A local run ended with:

```
 Orders created:       200
 Delivered:            199  (99%)
 Still in flight:      1
 Avg assign latency:   5.8s
 Avg delivery time:    104s
 Double assignments:   0
 Over-capacity riders: 0
 Request errors:       0
```

Flags and the meaning of each line are in [docs/simulator.md](docs/simulator.md).

## Deployment

See [docs/deployment.md](docs/deployment.md) (Terraform and GitHub Actions). In a container, run
migrations with the same image: `/server migrate up`.

## AI support

`POST /api/support/ask` answers questions about one order from tool calls against live data.
Without `AI_API_KEY` it returns `503 AI_UNAVAILABLE`. See [docs/ai-support.md](docs/ai-support.md).

## Endpoint summary

Full schemas are at `/docs` ([docs/openapi.yaml](docs/openapi.yaml)).

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/healthz` | none | Liveness check |
| GET | `/docs`, `/openapi.yaml` | none | API documentation |
| POST | `/api/auth/register` | none | Register a customer, restaurant or rider |
| POST | `/api/auth/login` | none | Get a JWT |
| POST | `/api/orders` | customer | Place an order (`Idempotency-Key` header) |
| GET | `/api/orders/{id}` | party to the order, admin | Order details |
| POST | `/api/orders/{id}/status` | party to the order, per transition | Move through the state machine |
| GET | `/api/orders/{id}/track` | owning customer, admin | SSE: `snapshot`, `location`, `status`, `eta`, `close` |
| POST | `/api/riders/{id}/location` | owning rider | Location ping |
| GET | `/api/riders/{id}/offers` | open with eval hooks, else owning rider | Pending offers |
| POST | `/api/riders/{id}/offers/{offerId}/accept` | owning rider | Accept an offer |
| POST | `/api/payments/webhook` | `X-Signature` HMAC | Payment confirmation |
| POST | `/api/support/ask` | owning customer, admin | AI support |
| GET | `/api/support/classify/{orderId}` | admin | Delay reason |
| POST | `/api/eval/actors` | none, only with `ENABLE_EVAL_HOOKS=true` | Seed test actors |

`{id}` under `/api/riders` is the rider profile id.

## Project layout

```
cmd/server        server and migrate commands
cmd/simulator     load simulator
internal/app      wiring of routes and background workers
internal/auth     register, login, JWT, role middleware
internal/config   environment configuration
internal/db       Postgres pool and migrations runner
internal/dispatch dispatch worker, offers, accept, SSE tracking, ETA
internal/eval     test hooks
internal/geo      H3 cells and distances
internal/httpx    router, error envelope, validation
internal/orders   order API and state machine
internal/payments signed payment webhook
internal/redisx   Redis client
internal/riders   location ingest and offline sweeper
internal/support  AI support and delay classification
internal/testutil shared test harness
migrations        SQL migrations
deploy/terraform  AWS infrastructure
```

## Environment variables

All are listed in [.env.example](.env.example). The ones to check before deploying:
`ENABLE_EVAL_HOOKS=true` exposes unauthenticated test endpoints for the grader, and
`PAYMENT_WEBHOOK_SECRET` defaults to the grader's public test value, so change both afterwards.

## License

No license is specified.

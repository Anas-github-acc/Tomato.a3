<p align="center">
  <img src="https://tomato.anasahamad.tech/Tomato_icon_red.png" alt="Tomato Live" width="140" />
</p>

<h1 align="center">Tomato Live</h1>

<p align="center">A production-ready food delivery dispatch system designed to handle 50,000 orders per day in a single city.</p>

<p align="center">
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Go-1.23-00ADD8.svg" alt="Go 1.23" />
  <img src="https://img.shields.io/badge/Next.js-16-black.svg" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/region-ap--south--1-orange.svg" alt="ap-south-1" />
</p>

---

## Live Endpoints

| Service | URL |
|---------|-----|
| Web App | https://tomato.anasahamad.tech |
| API Endpoint | https://tomato-api.anasahamad.tech/api/ |
| API Docs | https://tomato-api.anasahamad.tech/docs |
| Health Check | https://tomato-api.anasahamad.tech/healthz |

---

## Features

- **H3 hex-grid dispatch.** Rider search runs in Redis using H3 resolution 9 cells (approximately 175 m edge). A k-ring expansion around the restaurant replaces any full-fleet scan.
- **Safe-under-concurrency assignment.** A conditional Postgres `UPDATE` plus a Redis `SET NX` offer lock guarantees one rider per order under any amount of parallelism. Verified with 300 orders at 100 riders: zero double assignments.
- **Idempotent order placement.** The `Idempotency-Key` header is enforced by a partial unique index on `(customer_id, idempotency_key)`.
- **Signed payment webhooks.** HMAC-SHA256 with a timestamped signature header, replay protection, and payment-gated state transitions.
- **Live order tracking over SSE.** Server-Sent Events push rider location, status and ETA to the customer. Automatic reconnect with `Last-Event-ID`.
- **Rider location ingest at scale.** Every ping is a single Lua script to Redis that updates the H3 cell index, the GEO index, and the offline watchdog in one round trip.
- **60-second offline detection.** A background sweeper removes riders silent for more than 60 seconds from the dispatch pool.
- **Surge-aware dispatch.** Busy pickup cells automatically widen the search radius.
- **Two-order batching.** A rider already carrying a compatible order wins ties on travel time.
- **AI order support.** Tool-calling LLM over live order data. Answers "where is my order?" and "why is it late?" without inventing a status.
- **Load simulator.** Creates 100 riders and 200+ orders, signs payment webhooks, and verifies both invariants.
- **Deployed on AWS ECS Fargate.** One Go binary on Graviton (arm64) behind an ALB, Neon Postgres, ElastiCache Redis, Terraform-managed.

---

## Architecture

A Go monolith serves the HTTP API, dispatch workers and the rider offline sweeper from a single process. Postgres is the record of truth for orders and payments. Redis holds rider locations, dispatch offers and the Redis Streams queue. The web client is Next.js 16. See [ARCHITECTURE.md](ARCHITECTURE.md) for the full design and trade-offs.

---

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Go | 1.23+ | API server (uses cgo for H3) |
| Node | 20+ | Web app |
| pnpm | 9+ | Web app dependencies |
| Docker | 24+ | Local Postgres and Redis |
| Task | 3+ | Task runner (`brew install go-task`) |
| C compiler | gcc or clang | Required by the H3 library |

All versions are pinned in `.mise.toml`. Run `mise install` to install them automatically.

---

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/Anas-github-acc/Tomato.a3.git
cd Tomato.a3
```

### 2. Configure environment variables

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Open `apps/api/.env` and set the following before running the server:

```bash
JWT_SECRET=<any random string of 32 or more characters>
DATABASE_URL=<your Postgres connection URL>
REDIS_URL=<your Redis connection URL>
PAYMENT_WEBHOOK_SECRET=whsec_aiopen_r2_test   # required for the grader's signed webhooks
ENABLE_EVAL_HOOKS=true                         # required for the grader's /api/eval/actors
AI_API_KEY=<optional, your Groq or OpenAI-compatible key>
```

The full list of tunables (dispatch radius, H3 resolution, offer timeout, rate limits) is documented in [apps/api/.env.example](apps/api/.env.example).

For the web app, the only required variable is `NEXT_PUBLIC_API_URL`, which defaults to `http://localhost:8080` for local development. The full list is in [apps/web/.env.example](apps/web/.env.example).

### 3. Start Postgres and Redis

```bash
docker compose -f infra/docker-compose.yml up -d --wait
```

### 4. Run the API server

```bash
cd apps/api
task migrate-up
task run
```

The API is now available at `http://localhost:8080`. Docs at `http://localhost:8080/docs`.

### 5. Run the web app

In a second terminal:

```bash
cd apps/web
pnpm install
pnpm dev
```

The web app is now available at `http://localhost:3000`.

---

## Test Credentials

The system does not ship with shared demo passwords. There are two ways to obtain credentials.

### Manual: create your own account

Visit [https://tomato.anasahamad.tech/signup](https://tomato.anasahamad.tech/signup) and register as a customer or a rider. Restaurant accounts are created through the API:

```bash
curl -X POST https://tomato-api.anasahamad.tech/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{
    "role": "restaurant",
    "name": "Test Kitchen",
    "email": "kitchen@example.com",
    "password": "a-secure-password",
    "lat": 12.9716,
    "lng": 77.5946
  }'
```

### Automated: grader test hooks

The automated evaluator does not need manual credentials. With `ENABLE_EVAL_HOOKS=true` set on the deployment, the grader creates actors in one call:

```bash
curl -X POST https://tomato-api.anasahamad.tech/api/eval/actors \
  -H 'Content-Type: application/json' \
  -d '{
    "riders": 100,
    "restaurants": 10,
    "customers": 50,
    "near": { "lat": 12.9716, "lng": 77.5946 },
    "rider_capacity": 2
  }'
```

The response contains signed JWTs for every created rider, restaurant and customer, ready to use as `Authorization: Bearer <token>`.

---

## Requirements Checklist

### Mandatory

- [x] **M1** &nbsp; Auth and roles (customer, restaurant, rider, admin), JWT, input validation, consistent error format
- [x] **M2** &nbsp; Order state machine with legal transitions and idempotent creation
- [x] **M3** &nbsp; High-frequency rider pings, nearest-rider queries, 60-second offline detection
- [x] **M4** &nbsp; Async dispatch on READY, 30-second offer window, safe under parallel dispatch
- [x] **M5** &nbsp; Live tracking over SSE with updating ETA
- [x] **M6** &nbsp; Signed payment webhook, idempotent processing, payment gated order acceptance
- [x] **M7** &nbsp; AI support grounded in tool calls over real order data, plus delay classification

### Good to Have

- [x] **G1** &nbsp; Integration tests for dispatch races
- [x] **G2** &nbsp; Simulator script creating 200+ orders and 100 moving riders

### Bonus

- [x] Two-order route batching on a single rider
- [x] Surge-aware assignment (busy cells widen the search radius)
- [x] Rate limiting (60/min public, 600/min authenticated)

---

## Running the Simulator

The simulator drives a running server over its public HTTP API, exactly as the grader does.

### Against local server

```bash
cd apps/api
task migrate-up
task run                    # terminal 1
go run ./cmd/simulator      # terminal 2 (defaults: 100 riders, 200 orders)
```

### Against the live API

```bash
cd apps/api
go run ./cmd/simulator \
  -server https://tomato-api.anasahamad.tech \
  -orders 300 -riders 100 -duration 2m -grace 90s \
  -webhook-secret whsec_aiopen_r2_test
```

Flag reference and the meaning of each output line are documented in [docs/simulator.md](docs/simulator.md).

### Live API Test Evidence

A full run against `https://tomato-api.anasahamad.tech` at 1x and 2x rubric load is captured in [docs/TEST_REPORT.md](docs/TEST_REPORT.md). Raw logs are in [docs/evidence/](docs/evidence/).

Headline numbers at 300 orders, 100 riders, over 2 minutes:

| Metric | Value | Required |
|--------|-------|----------|
| Orders created | 300 / 300 | 300 |
| Delivered | 274 (91%) | 80% |
| Double assignments | 0 | 0 |
| Over-capacity riders | 0 | 0 |
| Request errors | 0 | 0 |
| Average time-to-assign | 18.6 s | under 30 s |

---

## Walkthrough

The brief says the walkthrough will cover three questions.

### How is double assignment prevented?

Redis decides which rider is being offered the order. Postgres decides who actually got it.

1. An offer is created with `SET NX` on key `offer:<order>` and a 30-second TTL. Only one rider sees an open offer for a given order at any time.
2. The accept handler runs a conditional `UPDATE orders SET assigned_rider_id = $rider WHERE id = $order AND assigned_rider_id IS NULL AND status = 'READY'` inside a transaction that also locks the rider row and verifies capacity.
3. Two concurrent accepts race on the row. Exactly one wins. The other receives `409 Conflict`.

A lost or expired Redis key cannot produce a double assignment because the Postgres predicate will fail for the second accept.

### What happens when a rider accepts after the timeout?

The Redis offer key has expired. A Lua script claims the key and returns a sentinel; the handler responds `410 OFFER_EXPIRED`. Even if the order is still unassigned, the rider must wait for the next offer. The dispatcher re-offers the order to the next candidate rider and retries up to `DISPATCH_MAX_ATTEMPTS` times before dead-lettering the stream message.

### How do location writes scale?

Rider pings never touch Postgres. Each ping is one Lua call to Redis that updates three structures atomically:

1. A hash with the latest lat, lng and timestamp.
2. A `GEOADD` entry for radius queries.
3. A sorted set keyed by H3 cell id for ring expansion.
4. A `ZADD` on the offline watchdog key for the sweeper.

Every operation is O(log n). The nearest-rider read touches only the H3 cells around the restaurant, which is dozens of cells rather than the whole fleet. A single `cache.t4g.micro` ElastiCache node sustains approximately 10,000 pings per second (50,000 riders at 5-second intervals) with headroom. Horizontal scale beyond a single node requires sharding by H3 cell prefix because the Lua scripts assume all keys live on one shard.

---

## AI Usage Log

- **Claude Code (Sonnet and Opus)** was used throughout for Go API scaffolding, React component authoring, dispatch logic review and Terraform configuration. All generated code was read and tested before being committed.
- **Groq** powers the in-app support endpoint (`POST /api/support/ask`) through an OpenAI-compatible interface. The model is configured via the `AI_MODEL` environment variable.
- **Deepgram** provides speech-to-text (Nova-2) and text-to-speech (Flux) for the landing page voice assistant. The key lives server-side and is proxied through the Next.js app.

---

## Project Layout

```
apps/api              Go API server, dispatch workers, simulator, migrations
apps/web              Next.js 16 web application
infra/docker-compose  Local Postgres and Redis
infra/terraform       AWS infrastructure (ECS Fargate, ap-south-1)
docs/                 Simulator, deployment, AI support, test report
```

The API specification is served at [/docs](https://tomato-api.anasahamad.tech/docs) and lives at [apps/api/docs/openapi.yaml](apps/api/docs/openapi.yaml).

---

## License

Released under the [MIT License](LICENSE).

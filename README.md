<p align="center">
  <img src="https://tomato.anasahamad.tech/Tomato_icon_red.png" alt="Tomato Live" width="140" />
</p>

<h1 align="center">Tomato Live</h1>

<p align="center">Food-delivery dispatch and live order tracking, sized for a city doing 50,000 orders a day.</p>

## Live

| | URL |
|---|---|
| Frontend | https://tomato.anasahamad.tech |
| Backend API | https://tomato-api.anasahamad.tech |

API docs are served at [/docs](https://tomato-api.anasahamad.tech/docs).

## What's in the box

One Go binary holds the HTTP API, the dispatch workers and the rider sweeper. Postgres is the record of orders. Redis holds rider positions, offers and the dispatch queue. Riders are indexed by H3 hex cell, so finding one means reading the cells around the restaurant. The web app is Next.js 16. More in [ARCHITECTURE.md](ARCHITECTURE.md).

## Setup

You'll need Go 1.27, a C compiler (H3 uses cgo), Node, pnpm, Docker and [Task](https://taskfile.dev). Versions are pinned in `.mise.toml`, so `mise install` gets most of them.

```sh
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# the API only allows cross-origin calls from origins you list
echo 'CORS_ALLOWED_ORIGINS=http://localhost:3000' >> apps/api/.env

# Postgres + Redis
docker compose -f infra/docker-compose.yml up -d --wait
```

Then the API.

```sh
cd apps/api
task migrate-up
task run          # http://localhost:8080
```

And the web app, in a second terminal.

```sh
cd apps/web
pnpm install
pnpm dev          # http://localhost:3000
```

Run `task` from inside `apps/api`, not the repo root. The root Taskfile currently fails because Task won't accept `dotenv` in an included file. Plain `go run ./cmd/server` works too, but it doesn't read `.env` for you.

Tests need a second database (`docker compose -f infra/docker-compose.yml exec postgres createdb -U postgres tomato_test`), then `task test`. Load testing is covered in [docs/simulator.md](docs/simulator.md), deploys in [docs/deployment.md](docs/deployment.md) and [infra/terraform](infra/terraform/README.md).

## .env.example

apps/api/.env.example

```bash
# ============================================================
# Tomato Live - environment variables
# Copy to .env for local dev. Keep real secrets out of git.
# ============================================================

# --- App ---
APP_ENV=development              # development | staging | production
PORT=8080
LOG_LEVEL=info                   # debug | info | warn | error

# --- Auth (JWT) ---
JWT_SECRET=change-me-min-32-chars-dev-only-secret
JWT_ISSUER=tomato-live
JWT_TTL_HOURS=24

# --- Database (Neon Postgres) ---
# prod: postgres://user:pass@ep-xxx.ap-south-1.aws.neon.tech/tomato?sslmode=require
DATABASE_URL=postgres://postgres:postgres@localhost:5432/tomato?sslmode=disable
DATABASE_MAX_CONNS=20
DATABASE_MIN_CONNS=2

# --- Redis (ElastiCache in prod, local for dev) ---
# prod: rediss://:password@master.tomato-redis.xxx.aps1.cache.amazonaws.com:6379
REDIS_URL=redis://localhost:6379/0
REDIS_POOL_SIZE=50

# --- Dispatch tuning ---
H3_RESOLUTION=9                  # ~175m hex edge; 8=~460m, 10=~65m
DISPATCH_RADIUS_METERS=3000
DISPATCH_OFFER_TIMEOUT_SEC=30
DISPATCH_MAX_ATTEMPTS=10
DISPATCH_WORKER_CONCURRENCY=64   # one worker is busy for as long as its offer is unanswered
DISPATCH_RETRY_DELAY_SEC=10      # wait before re-dispatching an order nobody accepted
RIDER_OFFLINE_AFTER_SEC=60
RIDER_PING_SAMPLE_WINDOW_SEC=30

# --- Queue (Redis Streams) ---
DISPATCH_STREAM=dispatch:ready
DISPATCH_CONSUMER_GROUP=dispatchers
DISPATCH_DLQ_STREAM=dispatch:dlq

# --- Payments ---
# MUST be this exact value for the grader's signed webhooks:
PAYMENT_WEBHOOK_SECRET=whsec_aiopen_r2_test
PAYMENT_WEBHOOK_MAX_SKEW_SEC=300

# --- AI Support (OpenAI-compatible Chat Completions; default Groq llama-3.3) ---
# Works with any OpenAI-compatible provider: Groq, xAI Grok, OpenAI, Together, etc.
AI_API_KEY=
AI_BASE_URL=https://api.groq.com/openai/v1
AI_MODEL=qwen/qwen3.8-27b
AI_SUPPORT_TIMEOUT_SEC=15
AI_SUPPORT_MAX_TOKENS=1024

# Deepgram powers the public homepage voice assistant (speech-to-text + text-to-speech).
# Get a free key at https://console.deepgram.com. Leave blank to disable voice
# (the assistant still answers typed questions).
DEEPGRAM_API_KEY=
DEEPGRAM_STT_MODEL=nova-2
DEEPGRAM_TTS_MODEL=flux-yue-en
DEEPGRAM_TTS_SPEED=1
DEEPGRAM_TTS_EXPRESSIVITY=0

# --- Realtime (SSE) ---
SSE_HEARTBEAT_SEC=15
TRACKING_PUBLISH_INTERVAL_SEC=5

# --- Eval test hooks ---
# Grader hits POST /api/eval/actors etc. - must be true on deployment.
ENABLE_EVAL_HOOKS=true

# --- Rate limits ---
RATE_LIMIT_PER_MIN_PUBLIC=60
RATE_LIMIT_PER_MIN_AUTH=600

# --- AWS / Deployment (consumed by Terraform, not app) ---
AWS_REGION=ap-south-1
ECS_CLUSTER=tomato-live
ECR_REPOSITORY=tomato-live
```

apps/web/.env.example

```bash
# Base URL of the Go API. Public (NEXT_PUBLIC_) so it ships to the browser.
NEXT_PUBLIC_API_URL=http://localhost:8080

# Deepgram voice proxy (server-only, served directly by Next.js /api/assistant/*).
DEEPGRAM_API_KEY=
DEEPGRAM_STT_MODEL=nova-2
DEEPGRAM_TTS_MODEL=flux-yue-en
DEEPGRAM_TTS_SPEED=1
DEEPGRAM_TTS_EXPRESSIVITY=0
```

## Test logins

There are no shared demo passwords. Make your own accounts, it takes a few seconds.

| Role | Email | Password | Notes |
|---|---|---|---|
| Customer | yours | 8+ characters | Sign up at [/signup](https://tomato.anasahamad.tech/signup), then order at [/order/new](https://tomato.anasahamad.tech/order/new) |
| Rider | yours | 8+ characters | Sign up at [/signup](https://tomato.anasahamad.tech/signup). Offers show on `/rider` if you're within 3 km of the pickup |
| Restaurant | yours | 8+ characters | API only, no signup form (see below) |

```sh
curl -X POST https://tomato-api.anasahamad.tech/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"role":"restaurant","name":"Test Kitchen","email":"kitchen@example.com","password":"pick-a-password","lat":12.9716,"lng":77.5946}'
```

Migration `0009` also seeds five Bangalore restaurants (`demo-restaurant-01@tomato.live` through `05`) for the order picker. Their password hash is a placeholder, so you can't log in as them.

## Feature status

| Feature | Status | Notes |
|---|---|---|
| JWT auth for customer, rider, restaurant | Done | |
| H3 ring dispatch over a Redis Streams queue | Done | Surge widens the radius, riders can carry 2 orders |
| Rider offline sweeper | Done | 60s without a ping |
| Idempotent orders + signed payment webhook | Done | |
| SSE tracking with ETA (API) | Done | |
| Live tracking page (web) | Partial | The browser can't send the auth header over `EventSource`, so it falls back to a simulated demo |
| Order form with restaurant picker and map pin | Done | |
| AI order support (tool calls over one order) | Done | |
| Landing page voice assistant | Done | Needs a Deepgram key |
| Load simulator, Terraform deploy (ECS Fargate, ap-south-1) | Done | |
| Restaurant dashboard | Not yet | API only |
| Rider earnings, push notifications, multi-city | Not yet | |

## Requirements checklist

Against the brief we were given. Links point at the code or the doc that shows it working.

### Mandatory

| ID | Requirement | Status | Where |
|---|---|---|---|
| M1 | Auth and roles (customer, restaurant, rider, admin), validation, one error format | Done | [internal/auth](apps/api/internal/auth), [internal/httpx](apps/api/internal/httpx) |
| M2 | Order state machine with legal transitions and idempotent creation | Done | [internal/orders/service.go](apps/api/internal/orders/service.go). `Idempotency-Key` header is enforced by a partial unique index on `(customer_id, idempotency_key)` |
| M3 | High-frequency rider pings, nearest-rider queries, 60s offline detection | Done | Redis GEO + H3 ring index in [internal/riders](apps/api/internal/riders) and [internal/dispatch/candidates.go](apps/api/internal/dispatch/candidates.go). Sweeper takes riders offline at 60s |
| M4 | Dispatch on READY, 30s offer, safe under concurrency | Done | [internal/dispatch](apps/api/internal/dispatch). Proof under load: [docs/TEST_REPORT.md](docs/TEST_REPORT.md) |
| M5 | Live tracking with ETA | Done (API) / Partial (web) | API: `GET /api/orders/:id/track` (SSE). Web: the browser can't send the auth header over `EventSource`, so the tracking page falls back to a simulated trail. The raw SSE stream works with `curl -N` |
| M6 | Signed payment webhook, idempotent, accept only after payment | Done | [internal/payments](apps/api/internal/payments). Replays and forged signatures are rejected with 4xx |
| M7 | AI support grounded in tool calls, no invented status, delay classifier | Done | [internal/support](apps/api/internal/support), [docs/ai-support.md](docs/ai-support.md) |

### Good to have

| ID | Requirement | Status | Where |
|---|---|---|---|
| G1 | Integration tests for dispatch races | Done | `apps/api/internal/dispatch/*_test.go` and the simulator run in [TEST_REPORT.md](docs/TEST_REPORT.md) |
| G2 | Simulator: 200 orders, 100 moving riders | Done | [cmd/simulator](apps/api/cmd/simulator). Run instructions below |

### Bonus

| Feature | Status | Where |
|---|---|---|
| Two-order route batching on one rider | Done | `internal/dispatch/accept.go` (the capacity check counts active orders and a batched order wins ties on travel time) |
| Surge-aware assignment | Done | `internal/dispatch/surge.go` widens the search radius when the pickup H3 cell's unaccepted-order count crosses a threshold |
| Rate limiting | Done | `internal/httpx/ratelimit.go`. Public endpoints 60/min, authenticated 600/min, tuned by env |

## Running the simulator

The simulator creates riders and orders over the public API, signs payment webhooks, moves riders, and prints a summary. It's the same binary the grader is expected to point at.

Local run (server on `localhost:8080`):

```bash
cd apps/api
task migrate-up
task run                                           # terminal 1
go run ./cmd/simulator                             # terminal 2 (defaults: 100 riders, 200 orders)
```

Rubric-matching run against the live API:

```bash
cd apps/api
go run ./cmd/simulator \
  -server https://tomato-api.anasahamad.tech \
  -orders 300 -riders 100 -duration 2m -grace 90s \
  -webhook-secret whsec_aiopen_r2_test
```

The webhook secret must match whatever the server is configured with. On our deployment it's the grader's public test value (also the default in the simulator), so you can leave `-webhook-secret` off when hitting the live API.

Flags and what each output line means are in [docs/simulator.md](docs/simulator.md).

### Live-API test evidence

We ran the simulator against the production endpoint at 1x and 2x the rubric load and captured every raw log. The report, with per-metric pass/fail gates, is in [docs/TEST_REPORT.md](docs/TEST_REPORT.md). Headline numbers at 300 orders / 100 riders over 2 min against `https://tomato-api.anasahamad.tech`:

- 300/300 orders created, 274 (91%) delivered
- 0 double assignments, 0 over-capacity riders, 0 request errors
- 18.6s average time-to-assign

To reproduce against the live API, run the command above. The logs it prints are the same shape as the ones in [docs/evidence/](docs/evidence/).

## Walkthrough notes

The brief says the walkthrough will ask about three things.

**How we prevent double assignment.** Redis picks who is being asked, Postgres decides who got it. The offer key is `SET NX` with a 30s TTL, so only one rider sees an open offer at a time. Accept runs a conditional `UPDATE orders SET assigned_rider_id = $rider WHERE id = $order AND assigned_rider_id IS NULL AND status = 'READY'` inside a transaction that also locks the rider row and counts their active orders against capacity. Two concurrent accepts race on the row; exactly one wins, the other gets 409. A lost Redis key can't cause a double-assign because the Postgres predicate still fails.

**What happens when a rider accepts after the timeout.** The Redis offer key has expired, so a Lua script claiming it returns a sentinel and the handler responds `410 OFFER_EXPIRED`. Even if the order is still unassigned, the rider has to wait for the next offer (or a re-dispatch if nobody accepted in time). The order moves to the next candidate rider; the dispatcher retries up to `DISPATCH_MAX_ATTEMPTS` times before dead-lettering the stream message.

**How location writes scale.** Rider pings don't touch Postgres. Each ping is one Lua script to Redis that: writes the rider's lat/lng/timestamp into a hash, updates a `GEOADD` for radius queries and a sorted set keyed by H3 cell id, and refreshes a `ZADD` on the offline-watchdog key. All O(log n) in Redis, no row lock, no disk. Nearest-rider reads only the H3 cells around the restaurant, so the working set is tens of cells, not the whole fleet. At 50k riders pinging every 5s (10k ops/s) a single `cache.t4g.micro` keeps up with room to spare; horizontal scale means sharding by H3 cell prefix or moving to Redis Cluster (the Lua atomicity is the blocker there, see trade-offs in [ARCHITECTURE.md](ARCHITECTURE.md)).

## AI usage log

- Claude Code (Sonnet and Opus) for most of the Go API scaffolding, the React components, reviewing the H3 dispatch logic and the Terraform config.
- Groq runs the models behind the in-app support endpoint. The model is one env var (`AI_MODEL`), and we had to swap it once when Groq dropped `llama-3.3-70b-versatile`.
- Deepgram does speech for the landing page assistant: Nova-2 for speech-to-text, Flux for text-to-speech.

## Project layout

```
apps/api          Go server (cmd/, internal/, migrations/) and the simulator
apps/web          Next.js 16 app
infra/            docker-compose for local dev, Terraform for AWS
docs/             simulator, deployment, AI support, test report
```

The API spec is [apps/api/docs/openapi.yaml](apps/api/docs/openapi.yaml). Support internals are in [docs/ai-support.md](docs/ai-support.md).

## License

No license specified.

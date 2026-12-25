# Simulator

Drives a running server over its public HTTP API: customers order, a payment webhook is signed and sent, restaurants accept and ready, riders ping, poll offers, accept, pick up and deliver.

## Run

The server needs `ENABLE_EVAL_HOOKS=true` and `DISPATCH_WORKER_CONCURRENCY` of about 64 (one worker is held per unanswered offer).

```sh
make docker-up && make migrate-up
make run                                  # terminal 1
make sim-run                              # terminal 2
make sim-run SIM_ARGS="--server https://example.com --orders 50"
```

## Flags

| Flag | Default | Meaning |
|---|---|---|
| `--server` | `http://localhost:8080` | target |
| `--riders`, `--orders` | 100, 200 | load |
| `--restaurants`, `--customers` | 20, 50 | actors to create |
| `--duration` | 2m | run length; orders are placed in the first 30s |
| `--grace` | 90s | extra time for in-flight orders; the run ends early once all finish |
| `--area-lat`, `--area-lng`, `--area-radius-m` | 12.9716, 77.5946, 5000 | area |
| `--rider-capacity` | 2 | orders per rider |
| `--speed-mps` | 60 | rider speed on a job, deliberately faster than real |
| `--webhook-secret` | `whsec_aiopen_r2_test` | must match the server |

## Reading the summary

| Line | Meaning |
|---|---|
| Orders created, Delivered, Still in flight | server status at the end |
| Avg assign latency | restaurant marking READY to a successful accept; includes offer polling (2s), rider think time (0.5-2.5s) and waiting for a free rider |
| Avg delivery time | order placed to DELIVERED, including simulated preparation |
| Double assignments | orders that two riders accepted, or whose `assigned_rider_id` changed. Must be 0 |
| Over-capacity riders | riders given more orders than their capacity. Must be 0 |
| Request errors | transport errors, 5xx and failed customer or restaurant steps, with up to 5 samples |

The exit code is 1 if either invariant is broken or no order was created. Expected 409/410 replies to accepts are not errors.

Use a fresh or test database: rows are not cleaned up, and unfinished orders from earlier runs may still be offered to new riders.

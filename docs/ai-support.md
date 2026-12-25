# AI support

## Endpoints

| Endpoint | Who | Uses the LLM |
|---|---|---|
| `POST /api/support/ask` | the customer who owns the order, or an admin | yes |
| `GET /api/support/classify/{orderId}` | admin | no |

## How the tool loop works

The backend is any OpenAI-compatible Chat Completions API. The default is Grok by xAI.

1. The order is loaded and access-checked before anything is sent to the model.
2. The system prompt, the question with the order id, and the tools below go to `POST {AI_BASE_URL}/chat/completions` with `tool_choice: "auto"`.
3. While `finish_reason` is `tool_calls`, the server runs each call, appends one `role: "tool"` message per `tool_call_id` and asks again (at most 5 turns).
4. Otherwise the message `content` is the `answer`; empty content is an error. Every call made is listed in `sources`, in order.

Grounding: the system prompt requires a tool call for any claim about status, location or ETA. A reply with empty `sources` used no order data (for example, a greeting). The server does not check the wording of the answer against the sources.

The tools only work on the order named in the request. A call with another order id gets an error result, so a question cannot talk the model into reading someone else's order.

## Tools

| Tool | Returns |
|---|---|
| `get_order` | status, timestamps, `assigned_rider_id`, total, `paid` |
| `get_rider_location` | `lat`, `lng`, `heading`, `speed_mps`, `updated_at`; `null` if unassigned, stale (over `RIDER_OFFLINE_AFTER_SEC`) or the order is finished |
| `get_rider_eta` | `eta_seconds`, `waypoint`, `distance_m`, computed the same way as live tracking; `null` in the same cases |
| `classify_delay` | `code`, `human` |

## Delay codes

| Code | When |
|---|---|
| `AWAITING_PAYMENT` | PLACED and unpaid |
| `PREPARING` | PLACED and paid for under 10 minutes, or ACCEPTED for up to 20 minutes |
| `RESTAURANT_SLOW` | PLACED and unconfirmed for 10 minutes or more, or ACCEPTED for over 20 minutes |
| `NO_RIDER_YET` | READY, no rider, under 60 seconds |
| `DISPATCH_STRUGGLING` | READY, no rider, 60 seconds or more |
| `RIDER_EN_ROUTE_TO_PICKUP` | READY with a rider |
| `RIDER_EN_ROUTE_TO_CUSTOMER` | PICKED_UP |
| `DELIVERED`, `CANCELLED` | final states |

## Example

```sh
curl -s -X POST localhost:8080/api/support/ask \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" -H 'Content-Type: application/json' \
  -d '{"order_id":"<uuid>","question":"Where is my order?"}'
```

```json
{
  "answer": "Your order is on the way. The rider is about 1.2 km away, ETA about 4 minutes.",
  "sources": [
    {"tool": "get_order", "input": {"order_id": "<uuid>"}, "output": {"status": "PICKED_UP", "paid": true}},
    {"tool": "get_rider_eta", "input": {"order_id": "<uuid>"}, "output": {"eta_seconds": 240, "waypoint": "customer", "distance_m": 1200}}
  ]
}
```

(Outputs are abbreviated.)

## Configuration

| Variable | Default | Notes |
|---|---|---|
| `AI_API_KEY` | empty | Empty or `CHANGE_ME` makes `ask` return 503 `AI_UNAVAILABLE`; the server still starts |
| `AI_BASE_URL` | `https://api.x.ai/v1` | Include the version path; `/chat/completions` is appended |
| `AI_MODEL` | `grok-2-latest` | For example `grok-beta`, `grok-3`, or `gpt-4o` with OpenAI |
| `AI_SUPPORT_TIMEOUT_SEC` | 15 | Whole loop; 503 `AI_TIMEOUT` |
| `AI_SUPPORT_MAX_TOKENS` | 1024 | Sent as `max_tokens` on each model call |

Any other upstream failure, or a reply with no text, returns 502 `AI_UPSTREAM`. A truncated reply (`finish_reason: "length"`) that has text is returned as the answer.

## Using another provider

Set `AI_BASE_URL`, `AI_API_KEY` and `AI_MODEL` together. The model must support tool calling.

| Provider | `AI_BASE_URL` | Key prefix |
|---|---|---|
| Grok (xAI), default | `https://api.x.ai/v1` | `xai-` |
| Groq (a different company) | `https://api.groq.com/openai/v1` | `gsk_` |
| OpenAI | `https://api.openai.com/v1` | `sk-` |

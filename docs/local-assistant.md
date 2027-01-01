# Local order assistant

The authenticated `POST /assistant/chat` API uses Spring AI and an Ollama model
running on your computer. It answers order-status and recent-order questions;
it cannot place, cancel or modify orders. No hosted model API key is required.

## Start locally on Windows with Docker Desktop

1. Install/start [Ollama](https://ollama.com/download/windows).
2. Run `ollama list`. If missing, download the model with `ollama pull qwen3.5:4b`.
3. Run `docker compose up --build -d` from the project folder.

The API container reaches Windows Ollama at `http://host.docker.internal:11434`.
If running Java directly on Windows, the default is `http://localhost:11434`.
Compose does not start Ollama. Keep the Ollama Windows app running.

`OLLAMA_MODEL` in `.env` can select another installed, tool-capable local model.
The default is `qwen3.5:4b`. Models are not downloaded during application startup.
The 4B model uses several GB of RAM and may respond slowly on CPU, especially
on its first request. No cloud fallback is configured. Local inference has no
per-request API fee; it uses your computer's memory, processing and electricity.

## Postman

Log in using `POST /auth/login`. Then create:

- Method: **POST**
- URL: `http://localhost:8080/assistant/chat`
- Authorization: **Bearer Token**, using the customer's login token
- Body: **raw / JSON**

```json
{
  "message": "What is the status of my order 1?"
}
```

Replace `1` with an order ID owned by that account. A successful response has:

```json
{
  "reply": "Your order 1 is confirmed."
}
```

The wording varies and the status comes from your database. Other examples:

- `List my recent orders.`
- `What is the total of my order 1?`

Each request is independent: there is no conversation memory. Include the order
ID in each question about a particular order. Recent orders are limited to five.
The model has no payment, tracking, delivery-estimate or policy data.

## Errors and troubleshooting

| Status | Meaning |
| --- | --- |
| 400 | Missing, blank or more than 1,000 characters in `message` |
| 401 | Missing, invalid or expired login token |
| 429 | Another assistant request is running; retry when it finishes |
| 503 | Model unavailable, model call failed, timed out, or exceeded its lookup budget |

For 503, check `ollama list`, confirm Ollama is running, and inspect
`docker compose logs --tail=50 api`. To check container connectivity:

```sh
docker compose exec api curl --max-time 10 http://host.docker.internal:11434/api/tags
```

If Postman times out before a CPU response finishes, increase its request timeout.
The backend allows 120 seconds for each model HTTP call, at most four tool lookups,
and one concurrent assistant request per application instance. This is a local
demo configuration, not a production rate-limiting design.

## Implementation and boundaries

`AssistantController` obtains the identity from Spring Security. `AssistantService`
creates fresh `OrderAssistantTools` for that request. The tools expose no email or
user-ID parameter and call the existing owner-scoped `OrderService` methods.
Even an admin can only inspect their own orders through this assistant.

Only order IDs, statuses, totals and their INR currency reach the model. No address, password, JWT or
email is included in tool output. No SQL or write operations are exposed.
Prompts and provider response bodies are not logged by application code.

Authorization is enforced by Java/database queries, not by the system prompt.
Model-generated wording can still be inaccurate; use `GET /orders/{id}` as the
authoritative record. Automated tests do not require a running model. A real
Ollama smoke test is needed separately to check model quality and local speed.

Run the optional smoke test with `mvn -Dtest=LocalAssistantSmokeTest -Dassistant.smoke=true test`.
It uses the real local model with synthetic order data, including an attempted
identity override, and does not modify your database. Ordinary `mvn verify` skips it.

References: [Spring AI 1.1 setup](https://docs.spring.io/spring-ai/reference/1.1/getting-started.html),
[Ollama integration](https://docs.spring.io/spring-ai/reference/1.1/api/chat/ollama-chat.html).

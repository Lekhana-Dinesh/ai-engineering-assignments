# AI Customer Support Assistant

This Week 1 assignment builds an API that drafts empathetic customer support replies for an e-commerce company using four supplied policies. It uses JavaScript ES modules, Node.js, Express, dotenv, and the native Google Gen AI SDK.

## Setup and run

Open PowerShell from the coursework repository. Use Node.js 22 or newer.

```powershell
Set-Location .\week-1\01-customer-support
npm ci
Copy-Item .env.example .env
notepad .env
```

Replace the two placeholders in `.env` with your Gemini API key and a Gemini text model ID available to your account.

| Variable | Value |
| --- | --- |
| `GEMINI_API_KEY` | Your Gemini Developer API key |
| `GEMINI_MODEL` | The Gemini text model ID to use |

Check connectivity, then start the API:

```powershell
npm run check:gemini
npm start
```

The connectivity check sends a short greeting prompt and succeeds only when Gemini returns non-blank text. Startup checks that both settings have values. The server listens at `http://127.0.0.1:3000`.

## API

Send `POST /support/reply` with `Content-Type: application/json`.

```json
{
  "customerName": "Rahul",
  "complaint": "I received a damaged product yesterday.",
  "tone": "professional"
}
```

The three fields must be non-blank strings. Supported tones are `professional`, `friendly`, and `apologetic`. The API trims surrounding whitespace before using the fields.

Illustrative HTTP 200 response:

```json
{
  "response": "Dear Rahul, I'm sorry your product arrived damaged. Damaged products are eligible for replacement after verification."
}
```

| Status | Meaning |
| --- | --- |
| 200 | Gemini returned non-blank text in `response`. |
| 400 | A field is missing or invalid, or the JSON body could not be parsed. |
| 413 | The request body exceeds the JSON parser's size limit. |
| 502 | Gemini returned no text or the provider call failed. |

Error responses use an `error` string. For an empty complaint, the body is `{"error":"complaint must be a non-blank string."}`.

## Company policies

- Products can be returned within seven days of delivery.
- An approved refund takes five to seven business days to process.
- Damaged products can be replaced after verification.
- Orders can be cancelled before shipment.

## How it works

Express parses the request and checks all three fields before making a Gemini call. The server creates one SDK client at startup and reuses it for each valid request. The app sends the role, policies and reply rules as a system instruction. It serializes the name, complaint and requested tone separately as customer data. This lets the model adjust wording while keeping the same policy context. The prompt asks for empathy when the policies do not cover a request and tells the model to avoid making unauthorized promises. The app reads `result.text` and returns it in the `response` field.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/app.js` | Express route, validation, prompt and response handling |
| `src/policies.js` | Company policy text |
| `src/gemini.js` | Loads configuration and creates the Gemini client |
| `src/server.js` | Starts the local API |
| `src/check-gemini.js` | Runs a standalone Gemini connectivity check |
| `tests/support.test.js` | HTTP tests with a mocked Gemini client |
| `screenshots/README.md` | Postman requests and screenshot checklist |

## Testing and evidence

Run `npm test` from this folder. The tests use a real local Express server with a mocked Gemini client. They check the response contract, the policy and tone sent to Gemini, rejection before model invocation, malformed JSON, upstream failures, empty replies, and separation of prompt-injection text from the system instruction.

With the API running and Gemini configured, use [the Postman checklist](screenshots/README.md) to run all six faculty scenarios. It includes exact bodies for a damaged item, a return after 15 days, an approved refund pending two days, an empty complaint, a compensation demand and cancellation after shipment. Capture real request and response screenshots and check the actual replies against the expected policy. The checklist also includes tone comparisons and extra validation cases.

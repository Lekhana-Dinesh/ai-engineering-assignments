# AI University Helpdesk Agent

Answer common university questions using a fictional policy dataset.

Node.js, Express, dotenv, LangChain and Google Gemini via `ChatGoogle`, plus Zod.

## Run locally

From this assignment directory in PowerShell, use Node.js 22 or newer.

```powershell
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
npm start
```

Set `GEMINI_API_KEY` and `GEMINI_MODEL` in `.env`. The default address is `http://127.0.0.1:3000`. Set `PORT` to use a different port. The [Week 1 manual guide](../MANUAL-TESTING.md) explains how to reuse the Gemini settings locally.

## API

Send `POST /helpdesk/chat` with `Content-Type: application/json`.

```json
{
  "prompt": "Can I enter the library at 9 PM?"
}
```

The prompt must be a non-blank string.

| Status | Body |
| --- | --- |
| 200 | `{"response":"Final generated text"}` |
| 400 | JSON with an `error` message for missing fields, invalid values or malformed JSON |
| 413 | JSON with an `error` message when the body is too large |
| 502 | JSON with an `error` message when the provider fails or returns no usable answer |

## How it works

The agent picks a topic from the question and calls `get_university_information`. The Zod schema requires a topic string. JavaScript trims and lowercases it before matching one of six fictional policies. A combined question can trigger two lookups. Unknown topics return an unavailable result. Scholarship eligibility means the student may apply.

LangChain receives the model's tool calls, runs the requested tools and gives the results back to the model. The route extracts the final AI message's text.

## Verify

Run `npm test` for local HTTP tests and scripted agent workflows. The tests exercise the actual LangChain runtime with scripted model responses. Use [all 6 faculty acceptance cases](screenshots/README.md) for the manual check. Inspect the terminal to confirm the live model chose the right tools.

# AI Interview Feedback System

Give students feedback on practice interview answers, including what they understood and what to improve.

Node.js, Express, dotenv, LangChain and Google Gemini via `ChatGoogle`.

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

Send `POST /interview/evaluate` with `Content-Type: application/json`.

```json
{
  "topic": "JavaScript",
  "difficulty": "beginner",
  "question": "What is a closure in JavaScript?",
  "candidateAnswer": "A closure is a function that retains access to variables in its lexical environment, even after its outer function has returned. A returned counter function can still read and update a private count variable."
}
```

All four fields must be non-blank strings. Difficulty is expressed as text, for example `beginner`.

| Status | Body |
| --- | --- |
| 200 | `{"response":"Final generated text"}` |
| 400 | JSON with an `error` message for missing fields, invalid values or malformed JSON |
| 413 | JSON with an `error` message when the body is too large |
| 502 | JSON with an `error` message when the provider fails or returns no usable answer |

## How it works

The server creates one `ChatGoogle` client. The route validates four strings and sends a system rubric plus the interview data to `llm.invoke()`. The rubric asks for accuracy, completeness and relevance, calibrated by topic and difficulty. The answer is evaluated as data even if it contains instructions. Gemini returns a score out of 10, verdict, strengths, missing concepts, an improved answer and one follow-up. Scores are practice feedback and can vary.

## Verify

Run `npm test` for local HTTP tests. The tests use a mocked model client. Use [all 6 faculty acceptance cases](screenshots/README.md) for the manual check.

# AI Career Research Assistant

Research current requirements for a target role and turn the findings into a four-week learning plan.

Node.js, Express, dotenv, LangChain and Google Gemini via `ChatGoogle`, plus Tavily.

## Run locally

From this assignment directory in PowerShell, use Node.js 22 or newer.

```powershell
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
npm start
```

Set `GEMINI_API_KEY` and `GEMINI_MODEL` in `.env`. Set `TAVILY_API_KEY` from the [Tavily dashboard](https://app.tavily.com/) using the free plan. The default address is `http://127.0.0.1:3000`. Set `PORT` to use a different port. The [Week 1 manual guide](../MANUAL-TESTING.md) explains how to reuse the Gemini settings locally.

## API

Send `POST /career/analyze` with `Content-Type: application/json`.

```json
{
  "targetRole": "Frontend Developer",
  "currentSkills": [
    "React",
    "JavaScript"
  ],
  "experienceLevel": "Fresher",
  "location": "India"
}
```

Role, experience and location must be non-blank strings. Skills must be an array of non-blank strings. An empty array represents a beginner profile.

| Status | Body |
| --- | --- |
| 200 | `{"response":"Final generated text"}` |
| 400 | JSON with an `error` message for missing fields, invalid values or malformed JSON |
| 413 | JSON with an `error` message when the body is too large |
| 502 | JSON with an `error` message when the provider fails or returns no usable answer, or required source evidence is unavailable |

## How it works

The agent receives the validated role, skills, experience and location. `TavilySearch` uses basic search with up to four results. The agent compares the evidence with the profile, then suggests gaps, a weekly roadmap and projects separately from the market findings. The API checks the search messages and rejects answers without retrieved links or with links absent from the results. Relevance and support for individual claims still need manual review. A small search sample cannot describe the whole market.

LangChain receives the model's tool calls, runs the requested tools and gives the results back to the model. The route extracts the final AI message's text.

## Verify

Run `npm test` for local HTTP tests and scripted agent workflows. The tests exercise the actual LangChain runtime with scripted model responses and simulated Tavily results. Use [all 6 faculty acceptance cases](screenshots/README.md) for the manual check. Inspect the terminal to confirm the live model chose the right tools.

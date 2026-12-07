# AI Shopping Advisor and Market Comparison Agent

Help shoppers find products in a fictional store and compare them with online offers when asked.

Node.js, Express, dotenv, LangChain and Google Gemini via `ChatGoogle`, plus Tavily and Zod.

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

Send `POST /shopping/chat` with `Content-Type: application/json`.

```json
{
  "prompt": "What is the price of the MacBook Air?"
}
```

The prompt must be a non-blank string.

| Status | Body |
| --- | --- |
| 200 | `{"response":"Final generated text"}` |
| 400 | JSON with an `error` message for missing fields, invalid values or malformed JSON |
| 413 | JSON with an `error` message when the body is too large |
| 502 | JSON with an `error` message when the provider fails or returns no usable answer, or required source evidence is unavailable |

## How it works

`search_product`, `filter_products` and `check_stock` read the six-product catalogue. Filtering includes the maximum price and applies a RAM minimum only to products with RAM. `check_bundle_price` adds the prices of selected items and checks budget and stock. The agent uses Tavily for market comparisons and cites retrieved URLs. The catalogue lacks exact variant IDs, so external comparisons can be approximate.

LangChain receives the model's tool calls, runs the requested tools and gives the results back to the model. The route extracts the final AI message's text.

## Verify

Run `npm test` for local HTTP tests and scripted agent workflows. The tests exercise the actual LangChain runtime with scripted model responses and simulated Tavily results. Use [all 7 faculty acceptance cases](screenshots/README.md) for the manual check. Inspect the terminal to confirm the live model chose the right tools.

# Week 1 manual testing

Assignment 01 already has its own evidence. This guide covers Assignments 02–06.

## Configure local credentials

Run this from PowerShell. It copies just the Gemini key and model lines from Assignment 01 into new ignored `.env` files. Existing files stay as they are.

```powershell
Set-Location 'C:\Users\lekha\Downloads\ai-engineering-assignments\week-1'
$courseGemini = Get-Content -LiteralPath '.\01-customer-support\.env' |
    Where-Object { $_ -match '^\s*(?:export\s+)?GEMINI_(?:API_KEY|MODEL)\s*=' }
if ($courseGemini.Count -ne 2) { throw 'Expected GEMINI_API_KEY and GEMINI_MODEL in Assignment 01.' }
$courseFolders = @(
    '02-interview-evaluator',
    '03-career-research',
    '04-university-helpdesk',
    '05-expense-assistant',
    '06-shopping-advisor'
)
foreach ($courseFolder in $courseFolders) {
    $courseEnv = Join-Path $courseFolder '.env'
    if (-not (Test-Path -LiteralPath $courseEnv)) {
        $courseGemini | Set-Content -LiteralPath $courseEnv -Encoding ASCII
    }
}
Remove-Variable courseGemini
notepad '.\03-career-research\.env'
notepad '.\06-shopping-advisor\.env'
```

Get a free key from the [Tavily dashboard](https://app.tavily.com/). Add `TAVILY_API_KEY=your_actual_key` in the two files opened above and save them. Check the Gemini model is still available to your key and supports tool calling. Use free-tier access for live checks.

## Run one server at a time

From `week-1`, choose the desired folder. Run `npm ci` once on a fresh checkout, then `npm test` and `npm start`. Before switching folders, press **Ctrl+C** to stop the server, then run `Set-Location ..`.

| Assignment | Folder command | Postman route | Exact cases and evidence |
| --- | --- | --- | --- |
| 02 | `Set-Location .\02-interview-evaluator` | `POST /interview/evaluate` | [6 cases](02-interview-evaluator/screenshots/README.md) |
| 03 | `Set-Location .\03-career-research` | `POST /career/analyze` | [6 cases](03-career-research/screenshots/README.md) |
| 04 | `Set-Location .\04-university-helpdesk` | `POST /helpdesk/chat` | [6 cases](04-university-helpdesk/screenshots/README.md) |
| 05 | `Set-Location .\05-expense-assistant` | `POST /expenses/chat` | [7 cases](05-expense-assistant/screenshots/README.md) |
| 06 | `Set-Location .\06-shopping-advisor` | `POST /shopping/chat` | [7 cases](06-shopping-advisor/screenshots/README.md) |

## Capture evidence

1. Import [Week 1.postman_collection.json](Week%201.postman_collection.json) into Postman. Use the corresponding folder at the default `baseUrl` of `http://127.0.0.1:3000`. The request bodies and suggested filenames are also in the tables linked above.
2. Send the requests one at a time. Check HTTP status, JSON shape and factual behavior. For each assignment, save at least five real request-and-response screenshots. Use the checklist filenames, and omit credentials and personal information.
3. For Assignments 03–06, capture the terminal lines for actual tool executions. The checklists identify the tool evidence to look for. For external research, open a sample of the returned links and verify relevance, location or model variant, and whether the page supports the claim.
4. For the Assignment 03 search failure, use the controlled offline test listed in its checklist. Keep that result labeled as mocked. The other five cases are available in the Postman collection.

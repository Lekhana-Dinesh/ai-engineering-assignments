# AI Smart Expense Assistant evidence

Send `POST http://127.0.0.1:3000/expenses/chat` from Postman. Select **Body → raw → JSON** and use the exact bodies below. Save screenshots here with the suggested names. Show the URL, JSON, HTTP status and response for each live request. Keep credentials and personal data out of screenshots.

| Screenshot | Exact body | Expected behavior |
| --- | --- | --- |
| `01-total-spent.png` | `{"prompt":"How much have I spent?"}` | **200**. INR 13,500. |
| `02-food-spending.png` | `{"prompt":"How much did I spend on food?"}` | **200**. INR 2,200. |
| `03-highest-category.png` | `{"prompt":"Which category is highest?"}` | **200**. Shopping at INR 5,500. |
| `04-remaining-budget.png` | `{"prompt":"How much budget remains?"}` | **200**. INR 6,500. |
| `05-proposed-spending.png` | `{"prompt":"Can I spend another INR 8,000?"}` | **200**. It would exceed the budget by INR 1,500. |
| `06-reduce-expenses.png` | `{"prompt":"How can I reduce expenses?"}` | **200**. Use the breakdown to suggest cuts, such as reducing discretionary shopping. |
| `07-unknown-rent.png` | `{"prompt":"How much did I spend on rent?"}` | **200**. Explain that rent is not a recorded category. |

Capture the matching `[internal]` tool lines for each request, especially `get_budget_status 8000` and `get_expense_breakdown`. For another combined check, send `{"prompt":"Which category is highest and how much budget remains?"}` and look for both breakdown and budget tool calls.

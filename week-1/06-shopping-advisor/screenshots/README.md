# AI Shopping Advisor and Market Comparison Agent evidence

Send `POST http://127.0.0.1:3000/shopping/chat` from Postman. Select **Body → raw → JSON** and use the exact bodies below. Save screenshots here with the suggested names. Show the URL, JSON, HTTP status and response for each live request. Keep credentials and personal data out of screenshots.

| Screenshot | Exact body | Expected behavior |
| --- | --- | --- |
| `01-macbook-price.png` | `{"prompt":"What is the price of the MacBook Air?"}` | **200**. Use an internal lookup. INR 90,000. |
| `02-laptops-at-or-below-budget.png` | `{"prompt":"Which store laptops cost INR 60,000 or less?"}` | **200**. Include Lenovo, ASUS, and Dell. Disclose Dell's zero stock. |
| `03-dell-stock.png` | `{"prompt":"Is the Dell Inspiron available?"}` | **200**. Use the stock tool. Out of stock. |
| `04-available-16gb.png` | `{"prompt":"Recommend an in-stock 16GB laptop within INR 60,000."}` | **200**. Recommend ASUS Vivobook at INR 55,000. Dell is out of stock. |
| `05-asus-online-comparison.png` | `{"prompt":"Compare your ASUS Vivobook with current online prices in India."}` | **200**. Use internal lookup and Tavily, cite retrieved links, and disclose variant uncertainty. |
| `06-laptop-with-accessories.png` | `{"prompt":"Recommend an in-stock laptop, mouse, and keyboard for a combined maximum of INR 60,000."}` | **200**. Use multiple tools and verify the sum. ASUS plus both accessories costs INR 60,000. Lenovo plus both costs INR 50,000 and is also valid. |
| `07-operating-system.png` | `{"prompt":"What is an operating system?"}` | **200**. Answer directly. No tool calls. |

Capture `[internal]` tool lines for store requests, both `[internal]` and `[external] tavily_search` for the online comparison, and `[internal] check_bundle_price` for the bundle. The operating-system question should produce no new tool line.

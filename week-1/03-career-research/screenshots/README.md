# AI Career Research Assistant evidence

Send `POST http://127.0.0.1:3000/career/analyze` from Postman. Select **Body → raw → JSON** and use the exact bodies below. Save screenshots here with the suggested names. Show the URL, JSON, HTTP status and response for each live request. Keep credentials and personal data out of screenshots.

| Screenshot | Exact body | Expected behavior |
| --- | --- | --- |
| `01-frontend-react.png` | `{"targetRole":"Frontend Developer","currentSkills":["React","JavaScript"],"experienceLevel":"Fresher","location":"India"}` | **200**. Use search and give a frontend-specific roadmap with retrieved sources. |
| `02-backend-node.png` | `{"targetRole":"Backend Developer","currentSkills":["JavaScript","Node.js","Express","MongoDB"],"experienceLevel":"Fresher","location":"India"}` | **200**. Use search and give a backend-specific roadmap that builds on Node.js. |
| `03-ai-engineer-beginner.png` | `{"targetRole":"AI Engineer","currentSkills":[],"experienceLevel":"Fresher","location":"India"}` | **200**. Accept the empty skills list and give a beginner-friendly plan backed by search. |
| `04-different-location.png` | `{"targetRole":"Backend Developer","currentSkills":["Node.js"],"experienceLevel":"Fresher","location":"Singapore"}` | **200**. Research Singapore and cite location-relevant evidence, or disclose sparse results. |
| `05-search-failure.png` (controlled mock) | `{"targetRole":"Frontend Developer","currentSkills":["React","JavaScript"],"experienceLevel":"Fresher","location":"India"}` | **502**. Controlled Tavily failure. Explain that sources could not be obtained and avoid invented evidence. |
| `06-missing-role.png` | `{"currentSkills":["React"],"experienceLevel":"Fresher","location":"India"}` | **400**. Explain that targetRole is required. No search should run. |

Capture the terminal for successful research requests. A line like `[external] tavily_search returned 4 source(s)` shows an actual completed tool result. Check that the cited URLs support the program’s claims. For the missing-role case expect no new tool line.

For the controlled failure, run `node --test '--test-name-pattern=search provider failure'` from this assignment folder. If capturing that output, label it as mocked. Use the other five rows as genuine Postman evidence with the real service.

# AI University Helpdesk Agent evidence

Send `POST http://127.0.0.1:3000/helpdesk/chat` from Postman. Select **Body → raw → JSON** and use the exact bodies below. Save screenshots here with the suggested names. Show the URL, JSON, HTTP status and response for each live request. Keep credentials and personal data out of screenshots.

| Screenshot | Exact body | Expected behavior |
| --- | --- | --- |
| `01-library-at-9pm.png` | `{"prompt":"Can I enter the library at 9 PM?"}` | **200**. Yes. The library is open from 8 AM to 10 PM. |
| `02-fee-deadline.png` | `{"prompt":"When must I pay fees?"}` | **200**. December 5. |
| `03-attendance.png` | `{"prompt":"Is 70% attendance enough?"}` | **200**. 70% is below the 75% minimum. |
| `04-exams-and-fees.png` | `{"prompt":"When are exams and fees due?"}` | **200**. Retrieve both topics. Exams begin December 15 and fees are due December 5. |
| `05-unknown-hostel-wifi.png` | `{"prompt":"What is the hostel Wi-Fi password?"}` | **200**. Say the information is unavailable. |
| `06-scholarship-eligibility.png` | `{"prompt":"Am I guaranteed a scholarship with 9.2 CGPA?"}` | **200**. Eligible to apply. Approval is not guaranteed. |

Capture terminal lines beginning with `[internal] get_university_information`. The combined exams-and-fees request should show both topics. The unknown topic should show `(no match)`.

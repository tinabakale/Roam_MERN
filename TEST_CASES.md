# Manual browser acceptance checklist

Run with the seed dataset, MongoDB and npm run dev. Actual results are left blank until observed; do not mark tests passed without execution.

| ID | Scenario | Expected result |
|---|---|---|
| B01 | Home page | Hero, navigation, destination cards displayed |
| B02 | Search Goa | Only matching destination(s); clear resets |
| B03 | Invalid search | No results message |
| B04 | Open destination | Details, related package and reviews |
| B05 | Packages | Six available packages |
| B06 | Register valid user | Account created and logged in |
| B07 | Mismatching password | Error, no account created |
| B08 | Duplicate email | Error, no duplicate |
| B09 | Login wrong password | Error |
| B10 | Logout | Login link restored; protected routes require login |
| B11 | Booking without login | Redirect to login, then booking |
| B12 | Make future booking for 2 | Correct total, Pending, visible in My bookings |
| B13 | Past date | Rejected |
| B14 | Zero travelers | Rejected |
| B15 | Cancel own booking | Cancelled status |
| B16 | Second account | Cannot see first account bookings |
| B17 | Add 1–5 star review | Review displayed and rating calculated |
| B18 | Repeat review | Updates previous review |
| B19 | Ratings | Average and review count displayed |
| B20 | Services | Six service cards and enquiry links |
| B21 | Gallery | Six photos, open and close detail view |
| B22 | Contact | Message submitted and stored |
| B23 | Admin login | Dashboard and collection counts |
| B24 | Admin create/edit destination | Change visible to tourists |
| B25 | Admin create/edit package | Change visible to tourists |
| B26 | Admin availability | Unavailable package hidden |
| B27 | Admin booking confirmation | User sees confirmed status |
| B28 | Admin review deletion | Rating recalculated |
| B29 | Admin contact resolution | Status changed |
| B30 | Normal user opens /admin | Access denied |
| B31 | Compass refresh | Newly created tourist, booking, review stored |
| B32 | Small browser width | Menu expands, cards readable, no major overflow |

Automated checks in tests/unit.test.js and tests/integration.test.js cover server-side cases independently. To capture your actual result, run each scenario and record Pass/Fail in your project report.

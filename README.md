# Physician money rounds

An interactive personal finance course for early-career physicians: 23 cases, 20 calculators, spaced review and a printable plan. It includes the federal HRSA Primary Care Loan and how its service promise changes career, loan and home decisions.

**Draft.** The content has not yet been reviewed by the CPA, student loan specialist, loan officer, certified coder and healthcare attorney it names. It is education, not financial, tax, legal or billing advice. Dr. Rivera and her figures are invented.

## Files

- `index.html`: page shell and styles
- `math.js`: figures that expire (`REG`), tax and loan math, and one calculator per case (`CALC`)
- `cases.js`: all case content
- `app.js`: routing, case player, review schedule and plan

There is no build step. Run it locally with `python3 -m http.server`, then open http://localhost:8000.

## Updating figures

Edit `REG` and `ASOF` in `math.js`. Some values also appear in the text of `cases.js` and in calculator defaults, so search for the old number there too.

## Privacy

Everything a reader types stays in their browser's local storage. The site has no server, analytics or accounts.

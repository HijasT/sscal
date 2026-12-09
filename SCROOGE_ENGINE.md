# Scrooge Engine — v15.2.14

## Calculation (November/December 2026)

1. **Achievement and tier**: gross team sales / target, using the configured Legacy tier ladder.
2. **Remove full-price Dubai It sales**: employee net sales = gross sales − AED 10,000 × verified full-price package count. Team net sales are the sum of employee net sales. Discounted/other package revenue remains included.
3. **Team P1/P2 pool**: net team sales × applicable tier rate, split 50/50.
4. **P1**: equal allocation of the P1 pool by roster headcount, before calendar eligibility.
5. **P2**: net personal sales / net team sales × P2 pool. If net team sales are zero, P2 allocations are zero.
6. **Pro-rating**: apply eligible calendar days / days in month to **P1 only** for new joiners. Redistribute withheld P1 equally among eligible **existing** staff. **P2 is never pro-rated**: every employee, including new joiners, receives their full P2 allocation based on actual eligible net revenue.
7. **Dubai IT bonus**: when the team qualifies (>=80% achievement), add the configured AED bonus per verified full-price Dubai IT package after P1/P2. Bonus is not pro-rated.
8. **Rounding**: P1/P2 are rounded to fils; signed Accounting Remainder is recorded separately.

## Export behaviour

The selected Legacy or Scrooge report downloads as an XLSX workbook with separate **Summary** and **Staff** sheets. The Summary includes the selected engine, the configured Dubai IT bonus rate when a bonus was actually earned, and the download date. The Staff sheet includes a Dubai IT Bonus column only when the total bonus is greater than zero. PDF remains available with the same conditional bonus column.

# Scrooge Engine — v15.2.13

## Calculation (November/December 2026 comparison)

1. **Achievement and tier**: gross team sales / target, using the same configured tier ladder as Legacy and Mr. Krabs.
2. **Remove full-price Dubai It sales**: for each employee, net sales = gross sales − AED 10,000 × verified full-price package count. Team net sales = sum of employee net sales. Discounted/other package revenue remains included.
3. **Team P1/P2 pool**: net team sales × applicable tier rate, split 50/50.
4. **P1**: equal allocation of the P1 pool by roster headcount, before calendar eligibility.
5. **P2**: net personal sales / net team sales × P2 pool, before calendar eligibility. If net team sales are zero, P2 pool and allocations are zero.
6. **Pro-rating**: apply eligible calendar days / days in month to **P1 only** for new joiners. Redistribute the withheld P1 equally among eligible **existing** staff. **P2 is never pro-rated**: every employee, including new joiners, receives their full P2 allocation based on their actual net personal revenue / net team revenue. Scrooge has no P2 withholding or P2 redistribution. A new joiner's shorter tenure changes only their equal P1 share, not the P2 earned from their revenue.
7. **Bonus**: only at >=80% tier achievement, add AED 500 per verified full-price Dubai It package (or configured AED amount) **after** each employee's rounded P1 and P2. Bonus is not pro-rated.
8. **Rounding**: P1 and P2 individually rounded to fils; signed Accounting Remainder recorded separately. Never arbitrarily assign residual fils.

## Difference from Mr. Krabs

Both engines exclude full-price Dubai It from **pool revenue**. Mr. Krabs weights employee P2 and P2 redistribution by **gross** sales, including Dubai It, and retains its existing P1/P2 calendar pro-rata policy. Scrooge excludes full-price Dubai It from **P2 revenue weights** and does not pro-rate or redistribute P2. Scrooge's calendar pro-rata applies only to equal-split P1.

Scrooge is shown in the Bulk ranking selector after Dubai It verification and eligible-day confirmation. The ranking shows P1, P2, package count, separate bonus and bonus-inclusive total. **No official Scrooge CSV or PDF export** is enabled; Legacy exports are unchanged. Policy scope is limited to November–December 2026, as with Mr. Krabs.

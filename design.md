# Kleon Overview — Design Reference

**Release baseline:** Beta 7  
**Route:** `/new`  
**Product:** Kleon — local-first sales intelligence and incentive reporting

This document records the approved Overview design and interaction rules. Use it as the reference when extending or restyling the Overview. Preserve the established light-mode visual language; dark mode should be an equally legible adaptation, not a different visual concept.

## 1. Design principles

- **Clarity before decoration.** The Overview is a concise operational dashboard, not a dense reporting screen.
- **Local-first and privacy-conscious.** Workbook data and calculations remain in the browser. Do not introduce fabricated, sample, or synthetic business figures.
- **Consistent hierarchy.** Use compact uppercase KPI labels, prominent values, restrained supporting deltas, and clear section headings.
- **Neutral foundation, purple accent.** Purple is the primary interaction accent. Green indicates positive performance; red indicates negative or below-tier performance; amber and blue distinguish KPI categories.
- **Responsive by design.** Cards must retain readable widths and avoid overflow, clipped labels, or awkward wrapping.

## 2. Page structure

The Overview follows this order:

1. **Page heading** — “Greetings.” No descriptive paragraph underneath. Preserve the normal heading-to-dashboard spacing.
2. **KPI row** — Team Sales, Target Achievement, Incentive Pool, Converted Clients.
3. **Main dashboard row** — Sales performance chart and Quick access panel.
4. **Centre-wise performance** — Centre cards with sales, revenue share, package count, and client count.
5. **Privacy panel** — “Private by design” explanation and on-device processing indicator.

When no usable workbook calculation is available, show the existing Incentive Reports and Sales Assistant launch cards instead of empty or invented dashboard metrics.

## 3. KPI cards

- Use four equal-width cards on wide screens, two columns on compact screens.
- Each card has a small uppercase label, a category icon, and one prominent value.
- Team Sales and Target Achievement retain their existing comparison context.
- Incentive Pool and Converted Clients show a percentage delta against the previous available month when the selected calculation is the latest available monthly period.
- Compare the latest month with the immediately preceding available month in the workbook. Do not assume missing calendar months contain zero.
- If a valid percentage comparison cannot be calculated (for example, no prior month or a prior value of zero), show “Comparison unavailable”; do not invent a percentage.
- Incentive Pool is zero when the monthly achievement is below the first configured incentive tier.

## 4. Sales performance chart

- Display the latest 12 available monthly workbook sheets, in chronological order, through the current month. Missing months are skipped; future-dated sheets are excluded.
- Each month is one visual group containing two adjacent bars: **Target** and **Sales**.
- Use the same vertical scale for all months in the chart.
- A sales bar whose achievement is below the minimum configured incentive-tier threshold receives a red cap at its top. This identifies a month that did not reach any incentive tier. The red cap must remain distinguishable in both themes.
- The legend identifies Target, Sales, and Below incentive tier.
- Values beneath the chart are aggregate totals across exactly the months shown in that chart:
  - 12-month target = sum of the displayed monthly targets.
  - 12-month sales = sum of the displayed monthly sales.
  - Achievement = aggregate sales divided by aggregate target, multiplied by 100.
- Do not substitute the currently selected report period's totals for these chart-period aggregates.

## 5. Quick access

Keep a compact panel alongside the chart with direct actions to:
- Open incentive reports.
- Open Sale Assistant.

Use full-width, clearly clickable rows with a visible action indicator. Do not add engine labels or redundant explanatory blocks.

## 6. Centre-wise performance

- Present centres in a responsive card grid.
- Each card shows the centre label, revenue share, sales, package count, and client count.
- Keep centre cards visually subordinate to the KPI row and main chart.
- Preserve the common Full report action in the section heading; do not add individual report links to every centre card.
- Show an unassigned-staff note only when the calculation reports unassigned staff.

## 7. Privacy panel

Retain a restrained privacy panel communicating that workbook data, calculations, package selections, and exports are processed in the browser. Explain that retention follows the user's selected setting. Do not imply server-side storage or account-based processing.

## 8. Colour, typography, and components

- **Background:** soft neutral grey in light mode; deep charcoal/navy in dark mode.
- **Surfaces:** white cards in light mode; subtly elevated blue-charcoal surfaces in dark mode.
- **Primary accent:** Kleon purple.
- **Text:** strong contrast for primary values and headings; secondary labels remain readable, not washed out.
- **Borders and separators:** low-contrast neutral lines, visible in both themes.
- **Positive / negative:** green for positive deltas, red for negative deltas and below-tier chart caps.
- **Typography:** retain the existing system font stack and Manrope-style display hierarchy already used by the app.
- **Shape:** consistent rounded card corners, restrained shadows, and compact spacing.
- **Icons:** use the existing consistent icon treatment; avoid decorative icon proliferation.

Avoid fixed colours that defeat theme tokens unless the colour has a semantic purpose (for example, the red below-tier marker).

## 9. Theme requirements

Dark mode must preserve the same hierarchy and layout as light mode. In particular:
- KPI values, labels, chart labels, gridlines, centre metrics, and panel descriptions must have sufficient contrast.
- Chart target and sales bars must remain visually distinct.
- Quick access controls and privacy panel must use dark-theme surfaces and readable text.
- Semantic colours (positive, negative, below-tier) must remain clear without glowing or overpowering the data.
- Do not alter the approved light-mode appearance while refining dark mode.

## 10. Responsive behaviour

- **Desktop:** four KPI cards; chart and Quick access in a two-column row; centre cards in a multi-column grid.
- **Tablet:** two KPI columns; chart and Quick access stack; centre cards use two columns where space allows.
- **Mobile:** two compact KPI columns; chart remains horizontally readable with month labels; centre cards stack to one column; chart summary values may wrap cleanly.
- Keep the navigation and top actions usable without causing horizontal page overflow.
- Maintain deliberate vertical gaps between the heading, KPI row, chart row, centre section, and privacy panel.

## 11. Data integrity and comparison rules

- Use only saved workbook sheets and the current saved calculation snapshot.
- Monthly sheet names must be parsed and sorted chronologically.
- Monthly incentive pool comparisons use the configured tier ladder and the same pool rule as the monthly calculation: sales multiplied by the achieved tier rate.
- Converted-client totals for historical months are the sum of the clients field across staff rows in that month's sheet.
- Only show current-vs-previous deltas when the saved calculation matches the latest available monthly sheet. Otherwise indicate that comparison is unavailable.
- Missing workbook data must remain missing; never backfill with assumed values.

## 12. Change control

For future Overview changes:
1. Read this document before editing the Overview.
2. Preserve existing calculation semantics and privacy guarantees.
3. Update this document when layout, data definitions, comparison rules, or visual tokens change.
4. Increment `BETA_VERSION` for each user-facing beta release.
5. Verify the production build and preview before requesting production deployment.

# Changelog

All notable changes to this project are documented in this file.

## [15.3.0]

### Added
- Added a reconciled TOTAL row to the downloadable staff incentive table, summing each numeric column including Dubai IT counts and bonuses.
- Kept average sales, packages and converted clients per person visible in the stats cards.

### Improved
- Polished PDF and XLSX exports with clear report headings, period and download metadata, structured summary/staff tables, readable table styling, repeat headers, totals and print layout.


## [15.2.17]

### Added
- Display the complete downloaded-report summary as on-screen stats cards, using the same verified summary data as PDF and XLSX exports.


## [15.2.16]

### Fixed
- Corrected the application version displayed in the header and About tab to match the release version; added regression coverage to keep the UI version and package version in sync.

### Changed — PDF incentive report layout
- Put the download timestamp at the top-right of the PDF summary page.
- Separated the summary and staff incentive table onto distinct PDF pages.
- Reordered the summary and clarified the team achievement, tier, Dubai IT deduction, incentive pool, pool split, incentive paid and accounting remainder labels.
- Retained the verified non-discounted Dubai IT package count and Dubai IT bonus total in the summary.

## [15.2.15]

### Added
- Added the verified total count of non-discounted Dubai IT packages to the Team Incentives Report summary, immediately before the Dubai IT bonus total.

## [15.2.14]

### Changed — two-engine calculator and XLSX reporting
- Retired the experimental third engine; Legacy and Scrooge are the only selectable calculation engines.
- Replaced bulk CSV download with an XLSX workbook containing Summary and Staff sheets, including the download date.
- Added conditional Dubai IT bonus summary and table column; both are omitted when the earned bonus total is zero.
- Renamed Clients to Converted Clients and wrapped long table headers.


## [15.2.13]

### Fixed — Scrooge new-joiner P2 entitlement
- Scrooge now applies calendar-day pro-rata only to the equal P1 allocation. The withheld P1 amount is redistributed equally among eligible existing staff.
- P2 remains the full revenue-weighted entitlement for every employee, including new joiners; Scrooge no longer pro-rates or redistributes P2.
- Updated the individual estimate, Scrooge engine documentation and regression coverage. Legacy calculation policy remains unchanged.

## [13.3.0]

### Phase 3 — final strict TypeScript and architecture audit
- Enabled application-wide TypeScript strict mode after migrating the calculator UI, workbook parser and golden tests to explicit types.
- Preserved an additional noUncheckedIndexedAccess strict domain gate for workbook contracts, attendance, sheet naming and period aggregation.
- Removed unsafe `any` casts from incentive validation and replaced the legacy partial error object with a typed, fail-closed zero-payment result; original validation messages and valid payout formulas remain unchanged.
- Defined a discriminated union for the next-tier projection and updated regression assertions to validate the correct branch.
- Removed remaining explicit `any` parameters from the tier-settings editor and Sale Assistant session rehydration, validating restored line items before access.
- Added tests for invalid incentive inputs returning zero payouts; all previous Phase 1/2 workbook and browser scenarios remain mandatory CI checks.
- Marked Phase 3 code refactoring complete while documenting external real-workbook finance sign-off and repository branch-protection requirements separately.

## [13.2.0]

### Phase 3 — Excel and typed presentation modules
- Split Excel processing into typed contracts, attendance logic, employee code/month-name utilities, worksheet extraction, period aggregation, and a stable compatibility facade for existing imports.
- Typed the XLSX worksheet parser's entry point and cell-error helper; removed the PDF export's unscoped any casts.
- Extracted next-tier projections and center summary models from the Bulk React component into a pure, testable presentation module.
- Introduced a separate strict TypeScript migration configuration with strict null checks and noUncheckedIndexedAccess for the refactored workbook domain.
- Added regression tests proving the facade's existing public behavior, tier ladder, and center percentages.
- Incentive formulas, reporting cutoff interpretation and accounting-held residual fils policy remain unchanged.

## [13.1.0]

### Phase 3 — typed calculation/report architecture (increment 1)
- Extracted Bulk view selection and end-to-end payout calculations from the React component into the pure, typed `lib/bulkCalculation.ts` service.
- Introduced typed `BulkResult` and `BulkCalculatedData` contracts shared by the UI and PDF exporter, removing the `any` payout-input boundary.
- Moved CSV construction and spreadsheet-formula sanitization to testable `lib/bulkCsv.ts` and kept export reconciliation fail-closed.
- Added domain regression tests for quarter/month selection, stable golden payouts, accounting remainders, exclusions, manual targets, invalid inputs and CSV injection.
- The existing UI, approved monetary policy, workbook parser, reporting cutoff and export layouts remain unchanged.
- Phase 3 continues with parser modularization and progressive strict TypeScript after this regression-protected increment.

## [13.0.0]

### Major — Phase 2 automated regression protection
- Introduced a declarative synthetic golden-workbook fixture with independently specified expected employee attendance, sales, P1/P2, incentive pool and Accounting Remainder; the fixture is assembled into a real XLSX and round-tripped through the production parser.
- Added regression tests for month-to-month isolation, annual aggregation, exclusions, manual targets and fixed accounting outcomes.
- Added Chromium browser integration tests for actual XLSX upload, staff-payout display, downloadable CSV contents, downloaded PDF accounting text, employee exclusion recalculation and the Individual Calculator.
- Expanded GitHub Actions quality checks to include test coverage reporting, TypeScript, production build and browser smoke tests; failed browser artifacts are retained for investigation.
- Documented release-gate setup, real-workbook sign-off requirements and browser-test commands in PHASE2_TEST_STRATEGY.md.
- Incentive calculations, attendance semantics, the signed Accounting Remainder policy and CSV/PDF payout formulas remain unchanged.

## [12.11.1]

### Improved — Accounting Remainder CSV and PDF exports
- Added a shared Accounting export summary for both CSV and PDF, displaying Total Incentive Pool, Total Staff Payouts, signed Accounting Remainder, and Accounting Status.
- Positive remainders are flagged as unallocated; negative remainders are flagged as staff payouts exceeding the pool, both pending Accounting review.
- Export summaries validate that pool = staff payout total + signed remainder in whole fils.
- Added export regression tests covering positive, negative, zero, and inconsistent remainder amounts. Employee payouts and incentive formulas are unchanged.

## [12.11.0]

### Changed — Accounting-held residual fils (owner-approved)
- Removed largest-remainder allocation to employees. Each employee's raw P1 and P2 entitlement is rounded independently to two decimals, with no extra or removed fils assigned to any individual.
- Team pool remains rounded to fils; **Accounting Remainder = rounded incentive pool − sum of individually rounded staff payouts**. A positive balance is unallocated; a negative balance means individual rounding exceeded the pool. Both are presented for Accounting review.
- Bulk Calculator displays the total staff payouts and the signed Accounting Remainder alongside the pool. CSV/PDF reports include the same accounting summary and preserve staff P1/P2/Total amounts.
- Monthly Beta Insights uses the same rounded staff payouts and shows the signed Accounting Remainder; hypothetical 100% personal payouts are rounded independently.
- Individual Calculator displays independently rounded personal P1/P2 values, with a note directing users to Bulk for the team remainder.
- Replaced residual-distribution tests with checks for positive/negative/zero accounting balances, unchanged employee rounding, exclusions, order independence, and exact pool = staff payouts + accounting remainder.
- Does not alter incentive tier thresholds, raw P1/P2 formulas, Excel attendance rules or projections.

## [12.10.9]

### Fixed — TypeScript allocation result narrowing
- Used an explicit error-property guard for the roster-aware allocation result in Bulk Calculator and its regression tests, allowing correct TypeScript narrowing under the existing project settings.
- No change to incentive formulas or rounding policy.

## [12.10.8]

### Fixed — residual-fils regression validation
- Updated duplicate-identifier error wording to match the existing validation regression test; approved largest-remainder business logic is unchanged.

## [12.10.7]

### Changed — approved residual-fils allocation
- Official Bulk Calculator payouts now use a roster-aware largest-remainder allocation in integer fils, allocating P1 and P2 independently and summing per-staff components to the displayed total.
- Each separately rounded team P1 pool and residual P2 pool reconciles exactly to the rounded team incentive pool; staff P1, P2 and totals reconcile exactly in fils.
- Deterministic tie-breaking uses the employee code embedded in each staff name. Missing codes fall back to a normalized full name; duplicate identifiers block allocation rather than assigning money unpredictably.
- Monthly Beta actual incentives and the 100% personal-only comparison now use reconciled whole-fils allocations. The hypothetical simulator remains clearly illustrative.
- CSV and PDF exports use the exact same finalized payout fields as the ranking table, with PDF export protected by an exact-fils audit.
- Individual Calculator explicitly labels its personal calculation as an estimate because the final employee-code tie-break cannot be determined without the full staff roster; displayed estimate components sum to the displayed estimate total.
- Stale persisted pre-allocation Bulk results are discarded on upgrade and recalculated to prevent exporting superseded payouts.
- Added tests for whole-fils reconciliation, stable employee-code ties, differing P1/P2 splits, exclusions, zero sales, duplicate identifiers and shared report formatting.
- No changes to tier boundaries, raw incentive formulas, Sales Tracker attendance semantics or the 9.95% projection adjustment.

## [12.10.6]

### Fixed — quality gate TypeScript verification
- Enabled allowImportingTsExtensions under noEmit so the existing Node test imports are valid TypeScript.
- Corrected a regression test's over-narrow inferred tuple type.
- No changes to incentive calculations or payouts.

## [12.10.5]

### Added — Phase 1 verification
- Added GitHub Actions quality gate to run npm test, TypeScript verification and a production build for commits and pull requests.
- Extracted workbook parsing as a testable pure function; added realistic XLSX round-trip integration fixtures for NA/blank/zero, future blank days, broken formulas and the newer client-row layout.
- Added proposal-only deterministic largest-remainder fils reconciliation preview and unit tests; live incentive payouts remain unchanged until the business approves a rounding policy.
- Added PHASE1_VERIFICATION.md documenting what is testable and the remaining real-workbook sign-off requirements.

## [12.10.4]

### Fixed — Excel attendance clarification
- Corrected blank daily sales cells: blanks mean zero sales and count as worked days **through the last reported day**; future blank dates are excluded to avoid inflating working-day counts.
- Preserved NA/N/A as absent (not worked) and numeric zero as present with zero sales.
- Added tests for blank/NA behavior and reporting-cutoff attendance.
- Clarified the attendance audit documentation. Source-code version advances independently from any stale browser/PWA or older deployment.

## [12.10.3]

### Fixed — Phase 1 incentive accuracy
- Rejected non-finite and overflowing incentive inputs, out-of-range P1 percentages, and fractional staff counts before computing payouts.
- Standardized zero team sales to produce zero incentive pool, zero personal contribution and zero staff payouts, rather than an error that Bulk previously read as undefined fields.
- Bulk Calculator and monthly Beta comparisons now stop on invalid staff payout results or failed team pool reconciliation. Empty active-staff sets no longer fabricate a divisor of one.
- Individual Calculator rejects partially numeric manual entries instead of silently truncating them.
- XLSX daily sales: NA/N/A means absent; numeric 0 means an attended day with no sales. Broken formulas and non-numeric text do not count as worked days. The one-day fallback only applies to sheets without any dated daily columns.
- Added input-validation, zero-sales, team reconciliation and attendance regression tests.
- Documented the existing unrounded incentive formula, attendance rules and outstanding fils allocation approval in INCENTIVE_ACCURACY_AUDIT.md.

## [12.10.2]

### Fixed
- Improved the 9.95% projected-achievement adjustment: discount only the expected remaining sales, never already-recorded sales. Projection cannot fall below actual sales and equals actual exactly when the final day is reported.
- Recalculate projected 100% target date using the discounted future daily pace; clarify the forecast note in Tier Ladder.
- Added tests for late-month, last-day and month-end convergence cases.

## [12.10.1]

### Changed
- Simplified Bulk Calculator XLSX download instruction step 3 to: “Choose Download a copy.”

## [12.10.0]

### Changed
- Added one shared month picker at the top of hidden Beta Insights. It defaults to the current calendar month when available (otherwise the latest uploaded month), and drives all seven insight sections without changing the main Calculator period.
- The shared picker lists available workbook months. The previous-month comparison uses the selected month and its predecessor; other analyses use the selected month's staff, sales, incentives, daily entries and target.
- Incentive comparisons recalculate the chosen month's official split and hypothetical 0% equal / 100% personal split using the same pool. Positive deltas display green and negative deltas red.
- Revised Bulk Calculator XLSX instructions to File → Create a copy, then File → Download a copy, before uploading the .xlsx file.
- Applied a 9.95% reduction to final projected month-end sales and target achievement (not recorded sales); the projected 100%-target date uses the adjusted remaining pace.
- Added month-selection/default-current-month and incentive-comparison regression tests. The hidden Beta access gesture and official Calculator remain unchanged.

## [12.9.0]

### Added
- Each Center-wise Stats card now has an ON/OFF toggle that controls only the staff displayed in the main ranking table. All three centers are ON by default; turning off the last enabled center is prevented with an error message.
- Filtered ranking rows retain their original full-team rank numbers. The average divider remains calculated against the complete team and is positioned consistently among visible rows; unassigned staff remain visible.
- Team sales, average metrics, incentives, exports, center statistics and actual staff exclusion behavior are unaffected by these presentation-only switches.
- Regression tests for unchanged ranking positions, full-team average boundary, default visibility and minimum-one-center behavior.

## [12.8.0]

### Added — Bulk Calculator: Beta Insights
- Added seven experimental analyses within Bulk Calculator, concealed from the ordinary interface. Insights BETA becomes visible only after a discreet multi-tap interaction with the Bulk Calculations heading and can be hidden again. This is a convenience-level hidden entry, not authentication. Calculator & Rankings remains the default; official exports/calculations are unchanged.
- Daily sales pace needed to reach 100% of target, comparing required remaining calendar-day sales with the recorded pace.
- Interactive incentive scenario simulator for 85%, 100%, 110%, or a custom additional-sales amount, including estimated pool, average payout and hypothetical P1/P2 for a selected staff member.
- Separate productivity ranking based on sales per actual working day, plus days and sales totals.
- Month-to-month comparisons for sales, packages, clients and sales per staff-day, with equivalent elapsed-day comparisons for the in-progress current month.
- Three-segment revenue contribution analysis (top 20%, middle 30%, remaining 50% of staff), showing team shares and sales.
- Cumulative actual daily sales versus straight-line required target pace.
- Parser retains individual daily sales/packages/clients per staff for the beta charts; old cached workbooks may require re-upload.
- Added automated tests for per-day aggregation, productivity, concentration, comparison and incomplete historical daily data.
- Added staff-by-staff incentive comparison: official payout versus a hypothetical 0% P1 / 100% P2 sales-weighted distribution using the same pool, with signed AED differences and team totals.

### Notes
- Forecasts and scenarios are hypothetical and local to the uploaded data, and do not alter actual incentive calculations.
- Current-month insights needing daily data are unavailable when the workbook lacks reporting-day information. Historical and non-monthly views still support applicable team analyses.

## [12.7.0]

### Added
- The Calculator Tier Ladder now includes an actual-versus-projected achievement bar for the current month, with a 100% target marker, actual sales, projected month-end sales and estimated target date when reachable.
- Forecast uses the latest populated sales-day column from the uploaded workbook rather than assuming sales are complete through today; a simple calendar-day run rate estimates the remainder of the month.
- When reporting dates are unavailable or the selected period is not the current month, projections are omitted rather than invented.
- Added tests for reporting cutoffs, reached/missed targets and historical periods.

## [12.6.0]

### Added
- Calculator's staff ranking table now displays an average divider for the actively sorted numeric column, including sales (the default), incentives, packages, clients, days, per-day averages and revenue share.
- Divider recalculates from active staff and follows ascending or descending sort order; an employee exactly at the mean is always included in the at-or-above-average group.
- Unit tests cover ascending and descending ranking, ties at the average and empty datasets.

### Notes
- Alphabetical name sorting has no meaningful arithmetic average, so the divider is omitted for that column. Existing default Sales descending sort is preserved.

## [12.5.2]

### Changed
- Revised all 53 Sale Assistant package summaries to describe broad screening coverage and what clients can expect to learn, without routine visit details (vital signs, consent, questionnaires or doctor consultations).
- Clarified ECG as a heart electrical activity/rhythm recording and BCA as an estimate of body fat, muscle mass and their distribution. Marker-specific definitions remain in the separate Marker Insights bubbles.
- Added regression checks for summary scope, length and excluded administrative details.

## [12.5.1]

### Changed
- Rewrote all 53 Sale Assistant package summaries as brief, plain-language overviews of included screening areas and procedures rather than explanations of individual biomarkers or promotional sales notes.
- Preserved detailed biomarker definitions exclusively in Marker Insights; added coverage tests for package summary content.

## [12.5.0]

### Added
- Package comparison highlights prices, price difference, shared markers and markers or procedures unique to each package; comparisons use test IDs to distinguish food allergy from food intolerance tests with the same name.
- Marker finder now displays the two best matching packages, prioritising complete coverage and lower price, and explicitly marking incomplete matches.

### Changed
- Replaced the Sale Assistant's Sales Notes popover with a short client-friendly Package Summary. Removed sales-angle bullets and revised sensitive screening descriptions.
- Added regression coverage for summaries, comparison and two-option marker matching.

## [12.4.3]

### Added
- Clinical Marker Insights: tap any of the 130 clinical blood-marker chips under package details to see a short, locally stored explanation and an abbreviation expansion where relevant.
- One anchored overhead bubble at a time; tap the same or another marker, tap outside, or press Escape to dismiss or switch. On narrow screens the bubble adjusts its position. Food allergy, intolerance and respiratory allergy chips remain unchanged.
- Added regression tests for complete clinical marker coverage and allergy marker exclusions.

## [12.4.2]

### Fixed
- The Blood Tests Only filter now includes the standalone Cancer Risk – BRCA Genetic Test. Its required BRCA Consent Form is an administrative step, not a disqualifying procedure; multi-procedure BRCA bundles remain excluded.

## [12.4.1]

### Changed
- Prioritised Specialised Screening rows in the Sale Assistant: Longevity, gender-specific Cancer Risk, Food Allergy & Intolerance Bundle, Gut Microbiome, Coeliac, BCA, then ECG. Other screening packages follow in their previous relative order.

## [12.4.0]

### Changed
- Renamed **Other Screenings & Consults** to **Follow-ups** and moved it after Comprehensive Packages / Bundles in the Sale Assistant.
- Moved Body Composition Analysis (BCA) and ECG into Specialised Screening, and renamed **ECG & Consult** to **ECG** without changing its clinical contents.
- Moved Cortisol, Cardiometabolic Risk, Nutrition/Inflammation/Immune Health, Liver, Kidney/Metabolic, and Thyroid/Hormone/Vitamin profiles into Follow-ups.
- Updated package composition, add-on lookup, and sales notes for the ECG rename; aligned the displayed version and npm metadata.

## [12.3.0]

### Added
- **Settings toggle for "Hide covered packages."** A new Settings switch controls whether the Sale Assistant hides packages already covered by the selection (introduced in 12.2.0). On by default; the choice is saved locally (`sic_hide_covered`) and persists across sessions — nothing leaves the device.

## [12.2.0]

### Added
- **Hide already-covered packages.** Once a package is in your selection, the catalogue hides any package whose full content is already included in it — every marker AND every BCA/ECG/DNA-module/gut-kit item. If the selected package is missing even one of those, the other package stays visible (e.g. Dubai It hides almost everything, but not Ultimate Gut Health, which it lacks the gut kit for). The "Showing N of M" line notes how many are hidden; hiding is skipped while searching so a by-name search still finds everything, and it reverses when you change the selection.

## [12.1.3]

### Changed
- **Single-surface layout (no cards).** Following `mockups/material-you.html`, each tab's content now sits directly on one continuous lavender page surface instead of inside a bordered card — the page lightened to an airy lavender and the card chrome (background, border, shadow) removed. Individual elements (notices, fields, package rows) keep their own tonal fills.
- **Nav underline.** The active tab is marked by an accent underline again, not a filled pill.

## [12.1.2]

### Changed
- **App-bar nav polish (Material You).** The active tab is now a violet-tonal pill with a faint hover state layer, instead of an underline — brand colour spent only on the active state. Inactive tab labels moved to a darker ink for AA contrast on the lavender ground.
- **Flatter cards.** Dropped the card drop-shadow; with the page and cards sharing one tone, the hairline border alone defines a card (no redundant grey shadow).
- **Yellow moon in dark mode.** The dark-mode theme toggle shows a solid yellow crescent with a soft glow, not a dim outline.

## [12.1.1]

### Changed
- **One lavender surface (light mode).** The page and cards now share a single lavender tone, with cards defined by their hairline border instead of a white-vs-lavender fill contrast, so the UI no longer reads as two colours. Inner insets step gently darker for hierarchy, and the ambient aura is dialled down so it adds depth without acting as a second ground colour.

## [12.1.0]

### Changed
- **Immersive Material You app shell.** The top app bar is now full-bleed — it spans the viewport with a translucent, blurred (frosted) background and a bottom hairline, while its brand/nav/theme toggle stay aligned to the centered content column. Added soft ambient "aura" blobs behind the content and a tonal lavender ground, so the area around the cards reads as a cohesive surface instead of a flat white frame. Follows `mockups/material-you.html`.

## [12.0.2]

### Changed
- **About tidy-up.** Removed the redundant "Sale Assistant" umbrella tile from Core Features (its sub-features are listed individually), and the About page's collapsible sections (Calculation Example, Version History) now start collapsed.

## [12.0.1]

### Fixed
- **HEALTHMAXXING no longer lists DNA Hair/Acne as both a panel and a package.** A bundle's "Included packages" list now drops panels that belong to a standalone DNA package (DNA Hair Loss Panel, DNA Acne Panel), since its DNA is already summarised as DNA package chips — so Hair/Acne show once, as the package.

## [12.0.0]

### Changed
- **DNA modules shown as DNA package names in bundle details.** In a bundle's "Included packages" list, DNA modules now show the standalone DNA package name when they decompose exactly into whole DNA packages — Essentials bundles → "DNA - Essentials"; All of You / Dubai It → "DNA - All of You"; HEALTHMAXXING → "DNA - All of You · DNA - Hair Loss Package · DNA - Acne Package". Sets that don't map cleanly (Healthy Heart 4, Women's Clarity 7, Ultimate/Executive 11, Gut Health 4) keep the plain "DNA (N modules)" count. Matching is derived from the catalogue's own DNA packages, so it survives re-syncs.

## [11.15.0]

### Added
- **About: Sale Assistant feature tiles.** The Core Features grid now calls out Package Ladder, Compare Packages, Sales Notes, and Package Picker individually.

### Changed
- **"Included packages" is now the full bundle summary.** A bundle's details list the lab panels plus the other things that compose it — BCA, ECG, the gut microbiome kit — and a single "DNA (N modules)" chip, instead of panels alone. BCA/ECG (and the gut kit) show as their own items when they aren't part of a panel, so staff can read the whole bundle at a glance (e.g. Ultimate Gut Health → Food Allergy & Intolerance panel · BCA · Gut microbiome kit · DNA (4 modules)).

## [11.14.2]

### Changed
- **Package picker only lists pickable markers.** The marker picker now hides markers no sellable package for the selected gender covers (e.g. PSA for women, CA125 for men, standalone HIV/hepatitis screens), so every marker can actually lead to a package. The list updates when you switch Men/Women, and any now-hidden selected markers are dropped.
- **Smaller Men/Women pill in the picker** header.

## [11.14.1]

### Changed
- **Find package: allergen markers removed from the picker.** The marker list no longer includes Food Allergy, Food Intolerance, or Respiratory Allergy markers (≈340 individual allergens), leaving the blood/clinical markers staff actually pick by. Package coverage is unaffected.

## [11.14.0]

### Added
- **Find package by markers.** A "Find package" button on the Sale Assistant opens a picker listing every lab marker grouped by its clinical profile (Complete Blood Count, Liver Profile, Thyroid Profile, …) — independent of any package. Select the markers you need and the finder names the cheapest package that includes all of them, respecting the Men/Women filter. When no single package covers everything, it shows the closest one and which markers it misses. "Add to selection" drops the found package into the Package Ladder.
- **Associated packages listed first in bundle details.** A bundle's "Details" now opens with an "Included packages" section naming the panels it bundles (e.g. Premium PLUS Men's · Cancer Risk – Men's · Longevity …) before the components and marker breakdown, so staff can see at a glance what a bundle is built from.

### Changed
- **Internal product SKUs stored.** Each comprehensive-package record now carries its SKU in `lib/catalogue.json` (and the re-sync script preserves them). Reference only — never shown in the UI.

## [11.13.1]

### Changed
- **Sales notes reworded.** Every package's note now states why a customer would take it (customer benefit), rather than internal sales tactics, and no note references HEALTHMAXXING (it is a synthetic suggestion, not an official package). Removed the "staff only" label from the card.

## [11.13.0]

### Added
- **Staff sales notes on each package.** An "i" button on every Sale Assistant package opens a brief, staff-only "Sales notes" card: a plain-language line on what the package checks, plus a few quick selling angles. Hidden until tapped, so it isn't on screen in front of a customer. Copy lives in `lib/pitchNotes.ts` (keyed by package name, kept out of the synced catalogue so it survives re-syncs); it is an internal selling aid, not customer copy or medical advice, and is a **draft pending clinical/brand review**.

## [11.12.0]

### Changed
- **Single-line app bar.** The tool name and version, the navigation tabs, and the theme toggle now sit on one row (brand left, tabs beside it, toggle right) instead of a centred title stacked above a full-width tab strip. On small screens the tab strip scrolls on its own line below. The dark-mode toggle uses a plain outline moon (no glow).
- **Material You background (light mode).** Light mode moves to one cohesive lavender tonal family — the page is the lightest tone and cards/recessed surfaces step up gently from it — instead of white cards on a warm paper ground. Dark mode is unchanged.
- **Sale Assistant: only the search bar freezes.** The category chips and filter row now scroll normally; once the Men/Women row scrolls up behind the frozen search bar, a compact Men/Women control slides onto the search line, so the frozen zone stays one line tall.
- **Privacy note mentions offline.** Sale Assistant and Calculator now read "Everything runs locally in your browser and works offline. No data is ever sent out."

## [11.11.2]

### Changed
- **Design pass (UI Forge critique).** Unified the privacy notice to one plain sentence on every tab ("Everything runs locally in your browser. No data is ever sent out.") instead of two different dot-separated strings. Rewrote the About intro in the app's own language and dropped the marketing filler; turned its Core Features grid into a flat hairline-separated list. Settings toggles are now hairline rows instead of nested filled cards. The Bulk Excel picker is a styled button over a hidden input rather than the raw browser control. Removed the lone violet accent on the About heading (violet stays reserved for actions/state).

## [11.11.1]

### Added
- **Proper install icons.** Shipped real 192×192 and 512×512 PNG app icons (rasterised from the existing logo) and referenced them from the manifest as `maskable`, so installed shortcuts render crisply across platforms instead of relying on the SVG alone.
- **About tab now notes offline / installable support** under the privacy callout and in the version history.

## [11.11.0]

### Added
- **Works fully offline.** A service worker (`public/sw.js`) now caches the app shell and its assets at runtime, so once the page has loaded online it will reload, reopen and run the Excel/PDF exports with no network — and the app can be installed to the home screen / desktop as a PWA. The page HTML is fetched network-first, so online users always get the latest build; everything else is served cache-first. Nothing is ever sent out (only same-origin requests are cached), preserving the "100% local, no data shared" guarantee.

### Fixed
- **Web app manifest icons now resolve.** The manifest referenced two PNG icons that were never shipped; it now points at the existing `favicon.svg`, so the install prompt works.

## [11.10.3]

### Fixed
- **Package suggestions no longer claim bundles include packages they do not.** The "what it adds" / comparison logic collapsed a package into "included" whenever its blood markers happened to recur across the bundle's panels — so Ultimate Women's Longevity falsely listed the Nutrition/Inflammation/Immune profile and DNA Acne (whose DNA module it does not even carry). Inclusions are now driven by the catalogue composition, so only genuinely-bundled packages are shown; overlapping-but-separate markers appear as marker counts instead.

## [11.10.2]

### Changed
- **Switching Men/Women now clears the selected packages.** Packages are gender-specific, so a half-built quote no longer carries across a gender switch.
- **Discount trigger is now an icon only** (no "Add discount" text), so the word "discount" isn't shown to a customer who may be watching the screen. The salesperson still gets it via the tag icon (with tooltip); the discount controls are unchanged once opened.

## [11.10.1]

### Changed
- **"Add discount" button made more discreet** — a smaller, lower-height variant so it no longer dominates each selected-package row (also applied to the suggestion's "Try a discount" link).

## [11.10.0]

### Changed
- **HEALTHMAXXING is now two gender-specific packages** — "HEALTHMAXXING Men's Package" and "HEALTHMAXXING Women's Package". The catalogue shows the one matching the Men/Women toggle, and the Compare dropdown lists both. Each is its gender's Dubai It flagship plus the gender-neutral add-ons; selecting either still expands into the gender-correct component packages.
- **README rewritten** in the owner's voice, with the full version history.

## [11.9.3]

### Fixed
- **HEALTHMAXXING is now offered to women, not just men.** The catch-all's composition only listed the men's Dubai It flagship, so when a woman's selection was checked against it, HEALTHMAXXING never came up as a suggestion. It now covers both genders' flagships; selecting it still expands to the gender-correct Dubai It (men → Dubai It Men's, women → Dubai It Women's) and the gender-neutral add-ons.

### Changed
- **About: "Built with" credits Claude again** (name only), without the separate explanatory sentence.

## [11.9.2]

### Changed
- **Catalogue search bar drops its heading label** — the prompt now lives inside the field as placeholder text ("Search packages by name, category or marker…"), with an accessible label retained for screen readers.
- **About: merged the duplicated privacy statement** into the single privacy callout card (removed the redundant "100% Private" feature tile).

### Removed
- **About: removed the standalone "Claude was used for development" line** and the "and Claude" mention from Built with. Claude's involvement is documented in the Version History only.

## [11.9.1]

### Changed
- **Men/Women toggle moved onto the filter line**, as the first item before "Blood tests only" / "Non-invasive", keeping gender and the blood filters together.

## [11.9.0]

### Added
- **Search bar and category headings now freeze while scrolling the catalogue.** The search/filter bar sticks below the app header, and each category name pins just beneath it, so searching stays within reach down a long list.

### Changed
- **Vital Signs shows once in the client journey** (no "× N") — like blood collection, it happens once per visit regardless of how many packages are selected.
- **"Non-invasive" filter now includes swab-only DNA packages.** Redefined to simply mean "no blood draw", so **DNA - Essentials** and **DNA - All of You** (cheek-swab only) now appear. The **"Blood tests only"** filter is unchanged (same packages as before) but is now defined directly by components: a blood draw plus nothing other than vital signs and a doctor consultation.
- **Clicking "Details" scrolls the package to the top** so its breakdown opens downward into view instead of unfolding off-screen.

## [11.8.1]

### Changed
- **Client journey shows tubes drawn for Blood Collection, not a repeat count.** Blood collection is a single draw no matter how many packages are selected, so the journey no longer shows "Blood Collection × 2". Instead it shows the tube count of the package that needs the most tubes (e.g. a 2-tube and a 6-tube package show "6 tubes", not 8).

## [11.8.0]

### Added
- **Blood tube count shown on the Blood Collection component.** The Components row in a package's details now shows how many tubes are drawn, e.g. "Blood Collection · 3 tubes". Counts come from the "Number of Tubes per Package" blood-collection reference (V3, Oct 2026), stored as a name-keyed map in `catalogueUtils` so a catalogue re-sync won't overwrite them.

## [11.7.1]

### Fixed
- **Doctor consultation now appears in the package components.** The consultation is stored separately from the kit components, so it was missing from the new in-line Components row. It's now shown as a chip with its duration (e.g. "Doctor Consultation · 30 min").

## [11.7.0]

### Added
- **Package details now list the components in line.** Expanding a package in the Sale Assistant catalogue shows its components (Questionnaire, Blood Collection, Swab, ECG, BCA, Gut Kit, …) as a labelled row of chips at the top of the breakdown, above the "what's included" groups and blood panels.

## [11.6.1]

### Changed
- **All warnings, errors, and confirmations now show in one styled popup** instead of the browser's native `alert()` or an easy-to-miss inline card. A single app-wide message modal (`lib/notify.ts` + `MessageModal`) handles every message — colour-coded by type (error / warning / success) and dismissed with one button. Converted: Bulk upload size/parse errors and data-issue warnings, the "invalid target" and manual-target-override warnings, and all Settings save/reset/restore confirmations. Reopen chips remain for the bulk data-issue and manual-target cases so the details aren't lost after dismissal.

## [11.6.0]

### Added
- **Upload warnings now pop up in a modal, not a flat card.** When a sheet has data-quality issues, a modal appears on upload and must be acknowledged — flat banners get ignored. After dismissing, a compact amber chip stays so the issues can be reopened.
- **Missing-target warning.** A month sheet that has staff rows but no TARGET value is flagged (team achievement can't be calculated for it).
- **Manual-target override warning.** When the Bulk calculation runs on a manually entered target while the sheet already has one, a clear warning under the Team Target field shows it's using the manual value (and the sheet's value), so results aren't silently based on the wrong number.

## [11.5.7]

### Fixed
- **Broken Excel total cells no longer pass silently.** A `#REF!` (or other error / non-numeric) value in a staff member's total was previously coerced to `0` with no indication, quietly skewing that person's sales and the team figures. The parser now flags these: the file still loads, the bad figure counts as 0, and a warning banner on the Bulk tab lists exactly which staff/cells need fixing. Per the SOP, a **blank** cell still means 0 sales and **NA / N/A** still means absent — neither is warned about.

## [11.5.6]

### Added
- **Calculation test suite** (`tests/incentive.test.ts`, run with `npm test`). 21 tests cover the incentive engine: tier bracket boundaries (lower-inclusive/upper-exclusive), a fully hand-computed Tier 3 month, single-staff months, zero personal sales, P1=0, next-tier projections, top-tier extra, P1+P2 reconciliation, and input validation. Uses Node's built-in test runner via `tsx` (dev dependency only).

### Security
- **Upgraded `jspdf` 2.5.2 → 4.2.1 and `jspdf-autotable` 3.8.4 → 5.0.8**, clearing the vulnerable bundled `dompurify`. PDF export API is unchanged (same functional `autoTable(doc, …)` calls).

### Changed
- Bulk upload size limit raised from 15 MB to **20 MB**.
- Synced `package.json` version to match `APP_VERSION`.

## [11.5.5]

### Security
- **Added security response headers** (in `next.config.js`): a Content-Security-Policy with `connect-src 'self'` (the key guarantee that uploaded data can't be sent anywhere), plus `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, HSTS, and a locked-down `Permissions-Policy`. `script-src`/`style-src` keep `'unsafe-inline'` because the app depends on Next's inline bootstrap and the no-flash theme script.

## [11.5.4]

### Security
- **CSV export now neutralises spreadsheet formula injection.** Staff names come from the uploaded sheet and were written to the CSV unescaped; a name like `=HYPERLINK(...)` or `@SUM(...)` could execute when the export was opened in Excel/Sheets. Such values are now prefixed with `'` and all fields are quote-escaped.
- **File-size limit before parsing.** Bulk uploads over 15 MB are rejected with a clear message before the Excel parser runs, so an oversized or malicious file can't freeze the browser.

## [11.5.3]

### Security
- **Replaced the abandoned npm `xlsx` 0.18.5 with the official SheetJS build 0.20.3** (from cdn.sheetjs.com), clearing its known prototype-pollution and ReDoS advisories (GHSA-4r6h-8v6p-xvw6, GHSA-5pgg-2g8v-p4x9). The Excel parser is the app's main attack surface, so this is the priority fix. API is unchanged (read + utils).

## [11.5.2]

### Fixed
- **Combined packages now label all three marker groups.** In packages that bundle the food panels with regular blood work (Dubai It, Ultimate Gut Health), the non-food markers were shown in an unlabelled block above the labelled Food Allergy / Food Intolerance sections. The general markers now get a "Health Markers" heading, so the three groups are clearly distinct.

## [11.5.1]

### Changed
- **Hid sales-irrelevant services from the catalogue.** Standalone Doctor Consultation, Travel Fit Assessment, and all vaccinations (Seasonal Flu, Hajj & Umrah) no longer appear in the Sale Assistant catalogue or the compare tool — they don't earn sales incentive. They remain in the data so any saved selection still resolves.

## [11.5.0]

### Added
- **Explicit components database.** Every package in the catalogue now carries an explicit `components` list (Blood Collection, Swab, BCA, ECG, Gut Kit, Questionnaire, Vital Signs — in journey order; Doctor Consultation stays driven by the consultation time). This is now the single source of truth for the client Journey — editing a package's `components` changes its journey directly. The lists were generated from the official Service Catalogue and cross-checked against each package's panels and inclusions.

### Changed
- The Journey reads each package's declared `components` field instead of inferring the steps, so it is exact and stays in sync when a package's components are edited.

## [11.4.0]

### Changed
- **HEALTHMAXXING now expands into its component packages when selected.** Instead of adding one catch-all line, picking HEALTHMAXXING drops the real individual packages into the selection — Dubai It (matching the chosen gender), Respiratory Allergy, Gut Microbiome, DNA Acne, DNA Hair Loss, Coeliac, and Advanced Diabetes — so the quote shows exactly what the client gets. Applies to the catalogue "Add" button and to replacing the selection from a suggestion.
- **HEALTHMAXXING completed.** Added Coeliac Test and Advanced Diabetes Screening to its composition (previously missing), so it now truly covers the whole catalogue: 455 markers, AED 19,935 (was 19,150).

### Added
- **Floating "Package Ladder" button** in the Sale Assistant. The catalogue is long, so once the Package Ladder scrolls out of view a floating button appears (bottom-right, with the selected-count badge) that jumps back to it and opens it.

## [11.3.4]

### Changed
- **Healthy Heart Package updated to match the latest catalogue.** Price AED 2,450 → 2,750; markers 34 → 38 (added four Cardiac Risk Markers to the Healthy Heart Panel: Apolipoprotein A1 (APO-A1), Apolipoprotein B (APO-B), Apolipoprotein B/A1 ratio, and Lipoprotein (Lpa)). Verified against a full price + marker-name diff of all 51 packages; no other package changed.

## [11.3.3]

### Changed
- **Removed brand names from the catalogue.** DNA module names no longer carry third-party brand prefixes: "Biocertica DNA - …" → "DNA - …", "Fagron – Hair/Acne" → "DNA – Hair/Acne". No packages, prices, or markers changed.

## [11.3.2]

### Changed
- **Journey step order:** Blood Collection → Swab → BCA → ECG → Gut Kit → Questionnaire → Vital Signs → Doctor Consultation (last). Vital Signs now sits just before the consultation.

## [11.3.1]

### Changed
- **Journey: every DNA package now contributes both Swab and Questionnaire.** Both components are derived from the presence of DNA modules in a package, so any package that includes DNA shows them in the journey (previously only Swab was inferred, and Questionnaire never appeared).

## [11.3.0]

### Added
- **Client Journey in the Sale Assistant.** Selecting package(s) now shows the components the client goes through, as numbered steps, derived from each package's existing contents (lab panels, `comps`, and the `doctor` field) so it tracks package changes automatically. Repeated components show a count (e.g. `BCA × 2`), and **Doctor Consultation is the last step with the summed consultation time** across the selected packages (e.g. 1 hr + 15 min → 1 hr 15 min). Component detection is heuristic for now; Swab/Questionnaire mapping will become exact once the marker/module DB is built.

## [11.2.9]

### Fixed
- **Sale Assistant no longer suggests Essentials / All of You for a selection that includes BCA.** Those packages don't include Body Composition Analysis, so BCA was removed from their entry in the suggestion composition graph — previously they were offered as covering a BCA selection (and flagged as missing BCA). BCA stays on the packages that do include it (Ultimate, Executive, Dubai It, Women's Clarity, Healthy Heart), listed directly so their suggestions are unaffected.

## [11.2.8]

### Fixed
- **Removed BCA from Essentials & All of You packages (Men & Women).** These packages are not meant to list BCA; the line is gone from all four. (BCA remains in the packages that do include it — Healthy Heart, Women's Clarity, Ultimate, etc.)

## [11.2.7]

### Fixed
- **Duplicate cardiac markers in Essentials & All of You packages (Men & Women).** v10.12.0 added Apolipoprotein A1/B, the APO B/A1 ratio and Lipoprotein(a) as "Cardiac Risk Markers" rows, but those markers are already lab tests in the packages' Premium PLUS panel — so they showed twice. Removed the duplicate rows (markers remain via the panel).

## [11.2.6]

### Added
- **Proprietary LICENSE** (all rights reserved; no copying/scraping/redistribution without written permission). `package.json` marked `UNLICENSED`.

### Changed
- **Repository is now private.** Anti-scraping wording updated to a proprietary stance (robots.txt header, layout meta, and the About → Source line) — the public "fork from GitHub" invitation is removed since the repo is no longer public.
- **Disclaimer** now explicitly covers Smart Salem, **Klea Holding, and any of their subsidiaries**, in addition to any other organization.

## [11.2.5]

### Added
- **AI-scraping deterrents.** A `robots.txt` that disallows the known AI/dataset crawlers (GPTBot, ClaudeBot, CCBot, Google-Extended, PerplexityBot, Bytespider, …), `noai`/`noimageai` meta hints, and an About → Source line linking the GitHub repo asking people to fork it rather than scrape or clone the live site. These are deterrents honoured only by compliant crawlers; they cannot stop a browser or a non-compliant bot from reading a publicly served page.

## [11.2.4]

### Changed
- **Sale Assistant:** each package in the catalogue now carries a left "thread" in its category's wayfinding colour, so category membership is visible per row (not just at the group heading).
- **Light theme:** the warm paper ground now carries a few percent of the Klea brand violet (warm-lilac), while cards stay white. Dark theme unchanged.
- **Settings:** the three collapsible section titles are sized as subheadings (uniform, smaller) instead of full card titles.
- **About → Version History:** notes the original single-file HTML app, the migration to Next.js, and deployment on Vercel (v1 and v5 entries).

## [11.2.3]

### Changed
- **About page reorganised.** Calculation Example and Version History are now collapsible; the Privacy & Data note is folded into the Core Features section; and Version & Credits now sits above Version History.

## [11.2.2]

### Changed
- About: clarified that Claude is used for **development only** and that **no user data is ever sent to Claude** (everything runs in the browser). Claude's involvement is noted at v4 (analytics) and again at v8 (Sale Assistant), always as a development assistant.

## [11.2.1]

### Changed
- About → Version History: bulk processing is now attributed to **v3** (v2 is the feature additions on top of the individual calculator — tiers, Tier Ladder, export, themes).

## [11.2.0]

### Added
- **USD equivalent on the Sale Assistant total.** A new Settings → Preferences toggle ("Show USD equivalent") displays an approximate USD value beneath the AED total. The exchange rate (AED per USD, default 3.5) is editable in Settings. AED remains the primary currency; USD is shown only as an approximation.

### Changed
- **About → Version History now covers v1–v6 individually:** v1 individual calculator → v2 bulk Excel processing → v3 tiers/Tier Ladder/export → v4 analytics (when Claude joined as build assistant) → v5 Next.js rewrite → v6 consolidation.

## [11.1.0]

### Added
- **Version History on the About page.** A concise one-line-per-major-version summary (v1–v6 legacy/rewrite through v11), so what changed across the big releases is visible in-app.

## [11.0.1]

### Changed
- **Preferences (Kleon and "Keep data on this device") now sit at the top of the Settings page** and open by default, so the toggles are reachable without scrolling. Tier Configuration and Staff Center Allocation follow, collapsed.

## [11.0.0]

### Added
- **Discount caps on the Sale Assistant.** Each package now has a maximum discount — All of You and Essentials bundles up to 50%, Core Health Screening and Dubai It packages up to 10%. Entering a discount above the cap (as a % or an equivalent AED amount) highlights the field and shows a warning naming the package and its limit. Other packages stay uncapped.
- **"How to get the .xlsx file" steps** next to the Bulk upload box: open the Sales Tracker, File → Save As / Export → Excel Workbook (.xlsx), then upload it here.

## [10.15.0]

### Changed
- **Settings sections are now collapsible.** Tier Configuration, Staff Center Allocation, and Preferences each collapse/expand from their header (native `<details>`, keyboard-accessible, with a chevron). Tier Configuration starts open; the other two start collapsed to keep the page compact.

## [10.14.2]

### Fixed
- **Sale Assistant now consolidates multiple Core Health Screening selections.** The base screenings nest (Household ⊂ Standard ⊂ Premium ⊂ Premium PLUS), so when more than one is selected the biggest selected already covers the rest — it's now suggested directly instead of upselling to a higher-category bundle. Mixing in a package from another category (e.g. a Specialised add-on) still suggests the next bundle up, as in 10.14.1.

## [10.14.1]

### Fixed
- **Sale Assistant suggested a package already in the selection.** When two selected packages overlapped (e.g. Premium PLUS Men's, which already contains Cancer Risk Profile - Men), the tool suggested the larger one that was already selected — effectively dropping the other package. It now always suggests the next package up that covers all the selected markers and isn't itself already selected (here, Essentials Men's), so "Replace selection" is a real upsell.

### Changed
- Shortened the "Why saved data clears" info popover to two concise lines.

## [10.14.0]

### Added
- **"Why saved data clears" info button** next to the expiry countdown. Explains that everything is computed in-browser, that the 1-hour timer starts when the Excel file is uploaded and is not reset by switching the month/year view, and points to **Settings → Keep data on this device** to disable auto-clearing.

### Changed
- **Bulk results: Rank now follows the sorted column.** Clicking a column header re-ranks the table by that column (and direction) instead of always ranking by Sales, and the active column is highlighted in both the header and the body cells.
- Kleon poke line "Save the clicks for your CRM." → "Save the click for HIS."

### Fixed
- Bulk results Rank numbers (and top-3 highlight) were pinned to the Sales order regardless of which column the table was sorted by.

## [10.13.1]

### Fixed
- **Bulk upload read the wrong month's figures for the current (in-progress) month.** The parser locates each month's total from a pre-computed "`<Month> <YY> Ttl`" column, which the sheet owner only adds once the month closes. When that column was missing it silently fell back to a fixed column (often "Jan Total"), so the current month showed January's numbers. It now sums each staff member's daily columns when no total column exists — equal to the `Ttl` for finished months and the correct month-to-date value for the current one.

## [10.13.0]

### Changed
- **Editorial polish (light theme).** Warmer page ground (`#f4f2ec`), a flat confident app title and active-tab underline in place of the gradient ones, larger/tighter card titles, and the key incentive figures set in tighter tabular mono.
- **Header and tabs now stay pinned** (sticky `.topbar`) while the tab content scrolls.

## [10.12.0]

### Changed
- **Sale Assistant is now the first tab and the default view** on launch (nav order and landing tab).
- **Essentials and All of You packages (Men & Women)** no longer list BCA. They now list the Cardiac Risk Markers: Apolipoprotein A1 (APO-A1), Apolipoprotein B (APO-B), Apolipoprotein B/A1 ratio (APO B/APO A1), and Lipoprotein (Lpa).

## [10.11.0]

### Added
- **"Keep data on this device" setting.** Entered and uploaded data still clears 1 hour after it last changed by default, but Settings → Preferences now has a toggle to keep it until you clear it yourself. While on, the expiry countdown is hidden and nothing is auto-deleted.

## [10.10.0]

### Changed
- **The app is now called Kleon** (header, browser title, install name, About, README, package name) — taking the name of the floating robot mascot. The internal storage keys keep their `sic_` prefix, so nothing saved is lost.

## [10.9.1]

### Changed
- **Privacy notice is now uniform across tabs.** The Calculator's notice uses the same font size, weight, and lock-icon size as the Sale Assistant's.
- **Even vertical rhythm.** Heading → privacy notice → pill now use the same 24px spacing in both the Calculator and Sale Assistant tabs.

## [10.9.0]

### Added
- **Kleon introduces himself.** On the first-ever launch, Kleon greets you by name once ("Hi, I'm Kleon…"); the greeting is remembered and doesn't repeat on later visits.

### Changed
- **Calculator tab top matches the Sale Assistant's.** The card now leads with the "Calculator" title, then the privacy notice, then the Bulk / Individual pill — same order as the Sale Assistant.
- **Men / Women pill resized** to match the Bulk / Individual pill, so both segmented switches are the same size.

## [10.8.1]

### Changed
- Card description panels (e.g. the Calculator's "Upload your Excel file…" line) now use a flat 1px hairline instead of a violet left-accent bar, matching the privacy notice above them and the flat, one-accent design direction.

## [10.8.0]

### Added
- **Category wayfinding in the Sale Assistant.** Each catalogue category header now carries a small muted tone (a dot plus a tinted heading), one per category, so groups are easier to scan. Stays within the one-accent rule — violet is still reserved for actions and state.

### Changed
- **Calculator privacy notice** now matches the Sale Assistant's: a neutral hairline surface with a violet lock glyph, instead of the green banner.
- **Bulk / Individual switch** moved inside the card, so the Calculator's white box starts at the same height as the other tabs.

## [10.7.0]

### Changed
- **Calculator tab.** The "Bulk" tab is now "Calculator", and the Individual calculator moved inside it as a Bulk / Individual switch (defaults to Bulk). One fewer top-level tab; both calculators are still a click away.
- **Food allergy vs intolerance are now separated.** Any package that includes both the food-allergy and food-intolerance panels (the bundle, and everything built on it — Ultimate Gut Health, Dubai It, HEALTHMAXXING) now shows its food markers under separate "Food Allergy" and "Food Intolerance" sections in the details. This also restores ~39 markers (Apple, Anchovy, …) that exist in both panels and were previously collapsed into one.
- **Compare collapses whole packages.** When the markers unique to one package make up a complete individual package, Compare now shows that package's name instead of the full marker list, listing only the leftover markers.

## [10.6.1]

### Changed
- Package details now group blood markers by their profile/panel name (e.g. "Liver Profile" then its markers) instead of one flat list under the package's umbrella panel, for a cleaner read. Verified the five core screenings' markers against the source catalogue — they match.

## [10.6.0]

### Added
- **Compare packages.** A new "Compare packages" panel in the Sale Assistant: pick any two packages and see which markers and DNA modules each one has that the other is missing.
- **Partial combined-package suggestion.** When three or more individual packages are selected, the Package Ladder now also suggests the best mid-tier combined package that covers *most* of them (ranked by how many it covers, cheapest on ties), and "Replace" swaps only those covered packages for the combined one — the rest stay as individual lines (combined + individual). The oversized catch-alls (Dubai It / HEALTHMAXXING) are excluded so this stays a sensible upsell.

### Changed
- **Overlapping base tiers consolidate.** Selecting two nested screening tiers together (e.g. Standard + Premium, where Premium already includes Standard) now suggests the larger one alone; "Replace selection" drops the redundant smaller tier instead of pushing a bigger upgrade.
- The dark-mode theme button now shows a bright, glowing moon instead of a dim outline.
- About now mentions the Sale Assistant (intro and a Core Features card).

### Fixed
- DNA - Ancestry is a cheek-swab test, not a blood draw, so it now appears under the Sale Assistant's "Non-invasive" filter.

## [10.5.1]

### Changed
- Kleon is calmer: after its first placement it stays put for 45-120 seconds (40 when powered down) and each drift covers at most about 220px at a slower speed, instead of crossing the page.

### Fixed
- Settings: the Preferences heading still showed a cat emoji; it now uses a drawn icon like the other Settings cards.

## [10.5.0]

### Added
- **Kleon dresses for the occasion.** When the latest team achievement is 100% or more, Kleon wears a party hat and a little confetti floats around it (drawn in SVG rather than an emoji, to match the flat design). In December it wears a Santa hat and a white beard instead, with the confetti too if the team is at 100%+. Both are automatic: the achievement is read from the last Bulk calculation and the month from the clock.

## [10.4.0]

### Changed
- **The app is now called K’Nomics** (header, browser title, install name, About, README). The internal storage keys keep their `sic_` prefix, so nothing saved is lost.
- **Kleon, a floating robot, replaces the Sales Kitty.** A flat, original SVG robot (a smooth two-tone capsule with a dark glass visor, slim mint eyes and a soft halo underneath) that drifts slowly around the page, then stays in one place for 15-35 seconds, sometimes powering down for 20. Its eyes turn red when you poke it. It keeps the same personality: staff-name callouts, before/after 100% target comments (rewritten in robot voice) and wobbles when poked. Still never shown on the Sale Assistant tab; still switchable in Settings (now labelled Kleon). The setting is stored as `sic_robot_enabled`; the old `sic_kitty_enabled` is read as a fallback, so anyone who turned the cat off keeps Kleon off. In `lib/config.ts`, `DEFAULT_KITTY_ENABLED` is now `DEFAULT_ROBOT_ENABLED`.
- About no longer starts with a redundant "About Smart Incentive Calculator" title; the section heading below it carries the name and version.

## [10.3.0]

### Added
- **One-minute warning with an extension option.** When the saved-data countdown reaches 1 minute, a dialog shows the remaining time and offers "Keep for 1 more hour" (restarts the clock for all stored data) or "Dismiss". Closing it, pressing Esc or ignoring it changes nothing: the countdown keeps running and at zero the data is deleted and the page reloads.

### Changed
- At zero the page reload is documented as the refresh: browsers do not let a page force a cache-bypassing "hard" reload, but all in-memory state is lost on reload, so nothing expired stays on screen.

## [10.2.1]

### Fixed
- The light/dark toggle icon is now centred in its button (the shared `.icon` margin pushed it left).
- About now says "Next.js 14, React 18" (it said 15 and 19) and credits Claude in "Built with".
- Settings now lists the real default tier colours: Blue · Purple · Green (it also named Orange).

### Changed
- **Fonts are self-hosted.** IBM Plex Sans and JetBrains Mono (SIL OFL) are served from `public/fonts` instead of Google Fonts, so the app makes no external request at all, matching the "100% local" notice, and works offline.

## [10.2.0]

### Added
- **Countdown to deletion.** The header shows "Saved data clears in mm:ss" whenever entered or uploaded data is stored. It counts down to the soonest expiry; at zero the data is deleted and the page reloads. Hidden when nothing is stored.

### Changed
- **Sale Assistant redesigned** to the "Clinic Counter" mockup (`mockups/sale-assistant.html`); all other tabs are unchanged. The suggestion and what it adds now sit together, with the suggestion first on phones; per-package discounts are revealed on demand ("Add discount", "Try a discount on the suggestion"); whole packages in "What it adds" have an Add button and partial ones say "N more … markers" / "N more DNA modules" (no more ambiguous `+N`); "Move to Selected (replace)" is now "Replace selection with …" and says it can be undone; category headings are real headings with counts; the catalogue rows no longer repeat the category; icons are drawn SVGs instead of emoji and glyphs; contrast, 44px targets, keyboard focus and `aria-pressed`/`aria-expanded` state follow the mockup. The old `.sa-*` styles were replaced by a scoped `.sa` block in `app/globals.css`.
- Empty state is no longer stored (no Excel upload, no calculation, no Individual inputs, no selected packages), so the timer only runs when there is real data. The Men/Women choice is therefore remembered only while packages are selected.

## [10.1.0]

### Added
- **Entered and uploaded data now expires after 1 hour** (privacy). This covers the Bulk Excel upload and last calculation (`sic_bulk_upload`, `sic_bulk_results`), the Individual inputs and the Sale Assistant selection. The clock restarts whenever the data changes, so active use keeps it; reloading the page does not. Expired data is deleted on read, on load and by a once-a-minute check, which reloads an open page that has gone stale. Change the period with `DATA_RETENTION_MS` in `lib/config.ts`; the logic lives in the new `lib/storage.ts`.

### Changed
- Data saved by earlier versions has no timestamp, so it is deleted the first time 10.1.0 loads. Re-upload the workbook once.
- Preferences are not affected: theme, Kitty setting, incentive tiers and staff-center allocation are kept.

## [10.0.0]

### Removed
- **The Analytics feature is gone, in code and in wording.** This removes the Analytics Dashboard (which was already hidden), the saved monthly team history and per-person achievement badges that every Bulk calculation used to write, the analytics PDF export, and everything that supported them: `AnalyticsDashboardView`, `lib/analyticsUtils.ts`, `exportAnalyticsToPDF`, the dashboard's CSS and icons, the performance-score constants (`SCORE_WEIGHTS`, `BENCHMARK_*`), the `getPersonId` helper, and the `recharts` dependency (and its `optimizePackageImports` entry).
- About no longer lists "Performance Analytics" or the "Performance Score (Standards-Based)" section, and the privacy text, credits and Settings notes no longer mention analytics.

### Changed
- The first tab is now **Bulk** (was "Bulk & Analytics"), titled "Bulk Calculations"; its component is renamed `BulkAnalyticsTab` → `BulkTab`, with all related wording updated.
- Sales Kitty's before/after-100% comment pools now read the team achievement from the last Bulk calculation instead of the removed analytics history; the behaviour is unchanged.

### Notes
- Data already saved in a browser under `smart_incentive_analytics` is left untouched (nothing reads it any more); clearing site data removes it.

## [9.7.0]

### Added
- **Bulk PDF export now shows the pool split.** The summary lists the P1/P2 split percentage, the total P1 pool (equal share) and the total P2 pool (performance share), calculated the same way as the on-screen incentives.

### Changed
- **Sales Kitty is on by default again** (`DEFAULT_KITTY_ENABLED = true` in `lib/config.ts`). The constant is the single place to change the default; a user's own choice in Settings is saved in their browser and takes precedence.
- **No Sales Kitty on the Sale Assistant tab**, since that screen may be shown to a customer. The cat returns on the other tabs.

## [9.6.0]

Targeted fixes from the design audit; no layout or styling overhaul.

### Added
- **Undo for "Move to Selected (replace)".** Replacing the selection with a suggested package now shows a "Replaced N selected packages with … Undo" notice inside the ladder. Undo restores the exact previous selection (including per-line discounts). Any other change to the selection dismisses it.

### Fixed
- **Light-theme brand gradient.** `--brand-gradient` was resolved once on `:root` with the dark theme's colours, so in light mode (the default) the primary buttons, title and active-tab underline used the pale dark-theme violets and white button text was only 3.3:1. The gradient is now declared per theme. In the dark theme it now starts at `--accent-secondary`, so white button text stays at 5.4:1 or better.
- **Keyboard focus is visible.** Every button, link, input, select and summary now shows a 2px accent ring on `:focus-visible` (previously inputs suppressed their outline, some inline, and buttons relied on the browser default).
- **Touch targets in the Sale Assistant reach 44px:** Add/Remove, Details, Men/Women, discount %/AED toggle and value field, remove ✕, Clear, ladder bar and the filter checkboxes' rows. Filter chips, the search clear and the partial-add chips keep their look but get an enlarged hit area.
- **Phone header and tabs.** The title no longer runs under the theme toggle (which also stays 44px), and the five tabs are one horizontally scrolling strip instead of a 240px stack that pushed content down.
- **Dark flash on load.** The page painted in the dark palette and switched to light after hydration. A small script at the start of `<body>` now applies the saved or default theme before first paint.

## [9.5.5]

### Changed
- Package details no longer show the catalogue's bare "X" inclusion marks next to items (Vital Signs, BCA, ECG, DNA modules); an item being listed already means it is included. Real values such as "30 min" are still shown.

## [9.5.4]

### Changed
- Sales Kitty is now **off by default** (`DEFAULT_KITTY_ENABLED = false`); it can still be enabled in Settings.

## [9.5.3]

### Fixed
- The extra-markers click-bubble is no longer clipped — the Package Ladder container no longer hides overflow.

### Changed
- Extra DNA modules are now split into recognisable DNA packages plus a remainder: a suggestion that adds 11 DNA modules (All of You minus Ancestry) now shows "DNA - Essentials" (complete, with Add) and "+5 DNA modules", instead of a single "+11 DNA modules".

### Changed
- In "Suggested package adds", a **complete package** (all its markers/modules added, e.g. DNA - Essentials when a suggestion covers the whole DNA package) now shows the package name with an **Add button** — clicking it adds that package to Selected — and no click-bubble. Partial additions still show "+N …" with a click-bubble of the exact markers. Service add-ons (BCA/ECG/gut microbiome) map to their standalone package for the Add button.

### Changed
- **"Suggested package adds" is now package-aware and clickable.** When the extra markers make up a complete individual package (none of it already selected), the package name is shown greyed (e.g. "Cancer Risk - BRCA Genetic Test"); the rest is summarised per profile ("+3 Cancer Risk Profile"). A complete DNA package shows by name, otherwise "+N DNA modules". Clicking any chip opens a bubble listing the actual extra markers.

### Added
- **"Non-invasive" filter** — shows only packages that don't prick the patient: no blood markers, no DNA modules (DNA tests are blood-drawn) and no vaccinations (a needle). Leaves body composition, ECG, gut microbiome and plain consults.
- **Clear (✕) button** in the package search field.

### Changed
- "Blood tests only" and "Non-invasive" are now **mutually exclusive** (checking one unchecks the other). Neither is persisted — both clear on refresh.

### Changed
- **Selected Packages now shows what the suggestion adds by marker group, not by package.** Instead of greying out component packages (which could list e.g. Liver/Thyroid profiles whose markers are already inside a selected Premium screening), it shows only the extra markers the suggested package brings, summarised per profile (e.g. "+5 Lipid Profile", "+2 Thyroid Profile"), plus extra DNA modules and add-ons (BCA/ECG/gut microbiome).

### Fixed
- **Base screenings now ladder up for suggestions.** The composition graph nests HDS ⊂ Standard ⊂ Premium ⊂ Premium PLUS, so e.g. Standard + Cortisol now suggests Premium PLUS (previously only Premium + Cortisol did).

### Changed
- **"Blood tests only" now shows pure blood-test packages.** It hides any package that includes non-blood add-ons — DNA modules, gut microbiome kit, BCA or ECG — so comprehensives no longer appear (a doctor consultation is still allowed).

### Added
- **Discount on the suggested package.** The Suggestions area now has its own discount input (percentage or fixed AED); the discounted suggestion price flows into the comparison bar and the Package Ladder summary.

## [9.4.2]

### Added
- **DNA-module exclusion notice on suggestions.** When a suggested package carries fewer DNA modules than a selected package includes, the missing modules are flagged ("DNA modules not in this package") — e.g. suggesting Ultimate/Executive (11 modules) for a selection with DNA - All of You (12) now shows that Biocertica DNA - Ancestry is not included.

## [9.4.1]

### Fixed
- The greyed "still needed" packages under Selected Packages no longer list items already covered by a selected package. It now subtracts everything the current selection transitively includes, so e.g. with Premium PLUS Women's + BCA selected and Essentials Women's suggested, only DNA - Essentials is shown as missing (not Premium, Cortisol, Liver or the Thyroid profile, which Premium PLUS already includes).

### Added
- **Men/Women toggle** (default Men) at the top of the Sale Assistant — the catalogue and suggestions show only that gender's packages plus common (non-gendered) ones.
- **Category headings** in the catalogue list: results are grouped under the five source categories (Core Health Screening, Specialised Screening, DNA Insights, Other Screenings & Consults, Comprehensive Packages / Bundles).
- **"Selected Packages" → "Suggestions" ladder.** Suggestions shows the single cheapest package that includes everything selected, gendered to match the toggle (e.g. Blood Group + BRCA → Executive Men's, or Executive Women's on the Women toggle). The packages that suggestion would still add are listed **greyed with an Add button** under Selected Packages, and a **"Move to Selected (replace)"** button swaps the whole selection for that one package.

### Changed
- Renamed the quote section to **Package Ladder**, "Quote A" to **Selected Packages**, and "Quote B" to **Suggestions**.
- Suggestions now surface a single package (the cheapest that fully includes the selection) rather than an auto-composed multi-bundle mirror. **HEALTHMAXXING** is only suggested once the selected total reaches AED 10,000.

### Changed
- **Bundle suggestions now use an explicit package-composition graph.** Quote B suggests the cheapest package that *includes* the selected individual packages (based on how packages are actually built from one another), rather than the largest one that merely contains their markers. Examples: Premium + Cancer Risk – Men + Cortisol → **Premium PLUS Men's** (AED 1,695, cheaper than buying them separately); Blood Group + BRCA → **Executive** (not Dubai It); Premium PLUS Men's + Longevity + food tests → **Ultimate Men's Longevity + Food Allergy & Intolerance Bundle**. Coverage is transitive (e.g. Dubai It includes Executive, which includes All of You, which includes Premium PLUS…).

### Added
- **HEALTHMAXXING package** (AED 19,150) — an unofficial package that covers everything on offer (Dubai It + DNA Hair Loss + DNA Acne + Gut Microbiome + Respiratory Allergy). It is added to the catalogue (synthesised from its components' panels and inclusions) and participates in search, the quote, and suggestions like any other package.

### Changed
- The catalogue package button now **toggles** the package in and out of Quote A (Add ↔ Remove) instead of incrementing a quantity — packages are one-per-quote. Removed the per-line quantity stepper from Quote A accordingly (people don't buy the same package twice).

## [9.2.1]

### Fixed
- **Package search is now word-based.** A query matches when every typed word appears in the package name, category, or a marker name, regardless of order — so "dubai men" finds the Dubai It Men's Package and marker searches like "vitamin d" work. Previously the whole query had to be one contiguous substring.

### Changed
- **Package drill-down now mirrors the source catalogue's structure.** A package's details are shown as "What's included" groups (Consultation, BCA/ECG, DNA Modules, Microbiome, Vaccinations) followed by **Blood panels** — each panel listed with its marker count and markers — instead of the previous derived "component packages" / profile-grouped view. This applies to every package; a comprehensive simply lists its several panels (e.g. Dubai It → Premium PLUS Men's 80, Cancer Risk – Men 6, Longevity 22, Blood Group 2, BRCA 2, Food Allergy & Intolerance 292).

### Added
- **Excluded-markers check on Quote B.** When Quote B suggests a bundled version of Quote A, any markers present in Quote A's packages but not in the bundled composition are flagged ("Not in the bundle"). With the current catalogue (nested base panels; bundles are supersets of what they replace) this will normally be empty, but it surfaces automatically if a suggested bundle ever leaves a marker out.

### Fixed
- **Quote B no longer over-bundles into the most expensive package.** A bundle is now used only when the selection contains all of that bundle's own component packages (or, for a bundle with no panel-derived components like the Food Allergy & Intolerance Bundle, packages whose tests exactly make it up) — so, for example, Blood Group + BRCA Genetic Test now stay as individual lines instead of collapsing into the Dubai It package. Also fixed a circular component match where the Food Allergy & Intolerance Bundle and Ultimate Gut package each treated the other as their component (a bundle's component package is now the cheapest non-comprehensive package for that panel).

### Added
- **DNA package as a bundle component.** Where a bundle's DNA-module set exactly matches a standalone DNA package (e.g. "All of You Men's" / Dubai It → DNA - All of You, "Essentials Men's" → DNA - Essentials), that DNA package is now shown as a component in the drill-down, with its modules listed. Bundles carrying a custom DNA-module set that matches no package keep those modules under the "DNA Modules" inclusions section.

### Changed
- A bundle's drill-down now shows its tests **grouped under each component package** rather than as one flat list: it lists the composition (e.g. Executive Men's = Premium PLUS Men's + Cancer Risk – Men + Blood Group Test + BRCA Genetic Test), then each component package with its own resolved tests beneath it. Plain (non-bundle) packages still show their lab tests grouped by profile.

## [9.1.0]

### Changed
- **Quote B is now an automatic, live bundled mirror of Quote A.** Instead of manually applying individual bundle suggestions, Quote B always shows the fully-bundled version of Quote A — composing every applicable comprehensive/bundle package (e.g. Ultimate Men's + Food Allergy & Intolerance Bundle) plus any packages no bundle covers — and it updates as Quote A changes. Two greedy strategies (fewest bundles vs cheapest-first) are tried and the lower-priced composition is shown, avoiding both over-reach (one huge comprehensive) and redundant overlapping bundles.
- Quote B's lines are **editable for discounts** (percentage or fixed AED, per line), so the bundled price can be negotiated and compared against Quote A; the per-line discounts persist as Quote B recomposes. Quote B is otherwise read-only (its packages are derived from Quote A). The manual "+B" add button and per-bundle "Apply" suggestions are removed in favour of this automatic mirror.

## [9.0.0]

### Added
- **Quote B now suggests bundles based on Quote A.** As packages are added to Quote A, Quote B shows the cheapest "bundle a subset + keep the rest" combinations that cover Quote A's selection; one click fills Quote B with that bundled combination, so Quote A (à la carte) can be compared directly against the bundled version in Quote B.

### Removed
- **Customer name field** removed from both quotes — the quote tool is a pricing/comparison scratchpad, not a customer record.

## [8.18.0]

### Added
- **Side-by-side quote comparison.** The Sale Assistant tab now holds two quotes (A and B). Each catalogue row has "+A" / "+B" buttons, and a comparison bar shows both totals and which quote is lower. Each quote has an optional customer name.
- **Per-line discounts.** Every line in a quote carries its own discount, entered as a percentage or a fixed AED amount, with the line total updating live.
- **Search by marker.** Package search now also matches lab-test/marker names, so a package can be found by what it tests for (e.g. "vitamin d").
- **"Blood tests only" filter** — hides packages with no lab tests (consult-, vitals-, DNA- or vaccination-only) from the catalogue list.
- **Bundled-packages breakdown.** A bundle/comprehensive package's drill-down now lists the individual packages it is built from (e.g. Dubai It Men's shows Premium PLUS Men's, Cancer Risk – Men, Longevity, Blood Group, BRCA, and the Food Allergy & Intolerance Bundle) above the service inclusions and the full lab-test list, so it's clear which packages a bundle combines rather than only the raw tests.

### Changed
- **Bundle suggestions now support partial bundling.** Previously a bundle was only suggested when one comprehensive package covered the entire selection; now it finds the cheapest "bundle a subset + keep the rest" combination, so a bundle is still surfaced when it covers only part of the selection (uncovered packages stay as individual lines). Candidates are limited to comprehensive/bundle packages, and one click applies the suggestion (replaces the covered lines with the bundle).

### Removed
- **Quote PDF export.** The Sale Assistant quote no longer exports to PDF; the quote tool is now focused on on-screen comparison. (`exportQuoteToPDF` removed from `lib/pdfUtils.ts`.)

## [8.17.1]

### Changed
- The Sale Assistant bundle suggestion now shows only the single least-priced comprehensive package that covers the selection (previously up to three covering packages were listed). Covering packages are sorted by price, so the one shown is the cheapest package that includes the selected tests.

## [8.17.0]

### Added
- **Bundle opportunities in the Sale Assistant tab** — when two or more packages are in the quote, the tab surfaces comprehensive packages that fully cover the selection, showing the bundle price vs buying individually, the price difference (a saving or an upsell premium), and what extra the bundle adds (extra lab tests / add-ons like DNA modules, BCA/ECG, microbiome). One click adds the bundle to the quote. Coverage is content-based (matches on the actual lab tests + service components a package includes), so it correctly links e.g. the Food Allergy & Intolerance Bundle to its two component tests even though their panel names differ.

### Fixed
- **Package drill-down now shows every included lab test.** Previously the "what's included" view only listed the curated service-level summary (`comps` — doctor, vitals, DNA modules, etc.), so blood/biomarker tests were missing (e.g. Standard Health Screening showed only the doctor consultation and vitals, not its 50 lab markers). The drill-down now also resolves and lists the full lab-test breakdown grouped by profile (Complete Blood Count, Lipid Profile, etc.).

## [8.16.0]

### Added
- **Quote builder in the Sale Assistant tab** — add packages to a quote, adjust quantities, apply an optional percentage discount, and see a running AED subtotal/discount/total. The in-progress quote persists to `sessionStorage['sic_sale_quote']` so it survives tab switches within a session (and clears when the tab is closed), matching the Individual tab's behaviour.
- **Quote PDF export** (`exportQuoteToPDF` in `lib/pdfUtils.ts`) — exports the quote (optional customer name, line items, discount, total) to a PDF using the existing bundled jsPDF dynamic-import pattern, so it works with no network request.

## [8.15.0]

### Added
- **Sale Assistant tab** — a searchable, category-filtered browser for the full package catalogue (51 packages), showing AED prices and an expandable "what's included" breakdown per package. Runs entirely on a bundled static snapshot, so it makes no network calls (preserves the "100% local · no data shared" guarantee).
- `lib/catalogue.json` — bundled catalogue snapshot (51 services with prices + 33 panels + 471 tests), extracted from the upstream catalogue page.
- `lib/catalogueUtils.ts` — typed loader and pure helpers (search, category listing, AED formatting, panel/test drill-down, and quote-total math for the upcoming basket).
- `scripts/fetch-catalogue.mjs` — one-command re-sync that regenerates `lib/catalogue.json` from the upstream catalogue page (`node scripts/fetch-catalogue.mjs`); plain Node 18+, no dependencies.

## [8.14.2]

### Changed
- Added more variety to Sales Kitty's poke-reaction lines (6 new, on top of the existing 6), including the "You think this is funny? No incentive for you next month." line.

## [8.14.1]

### Fixed
- Sales Kitty jumped far more often than it walked — the jump-vs-walk threshold (20px) and box-target selection had no bias toward same-height targets, so most moves between the page's naturally varied-height boxes counted as jumps. Box selection now strongly prefers a target at roughly the same height as the current one (a walk) and prefers patrolling the current box over switching, with the height threshold raised to 50px. Verified via direct algorithmic sampling against live pages: walk-to-jump ratio improved from roughly even to ~75%/25% in favor of walking.
- The comment bubble could render partially or fully off-screen (clipped by `body`'s `overflow-x: hidden`) when the cat was near the left or right edge of the viewport, since it was always centered on the cat regardless of available space. It now anchors to whichever side keeps it fully on-screen when the cat is close to an edge.

### Changed
- Added more sarcastic lines to both the before-100% and after-100% comment pools.
- Sleeping is now a fixed 10 seconds (previously a 7-13s random range).

## [8.14.0]

### Changed
- Sales Kitty no longer roams to arbitrary points on the page — it now walks along the top edge of real rectangular UI elements (`.card`, result/stat cards, the slider section, inputs, selects, buttons, etc.), landing exactly on a box's top edge and walking horizontally across it. Moving to a box at roughly the same height reads as a normal walk; moving to one at a meaningfully different height triggers the jump/hop animation for the whole trip (looped bounce instead of one bounce then a flat glide) instead of a smooth diagonal glide. Falls back to the old free-roam behavior if no boxes are found on the page.
- Added a "sleeping" idle pose alongside sit/purr/lick/jump: body squishes down, legs tuck away, eyes close, tail stops wagging, and a small floating "Z" appears — held for a longer 7-13s nap instead of the usual 3-6s idle window.
- The personalized "{name}, is that you?" line is now capped to at most once every 2 minutes, regardless of how many auto-comments fire in between (previously it could roll on every ~20s comment).

Verified the box-landing math, jump-vs-walk classification, and sleep-pose timing via console tracing during development — this session's browser automation tab was subject to Chrome's background-tab timer throttling (multi-minute gaps between expected and actual timer fires when left unattended), which is a testing-environment artifact and doesn't affect a normal, focused user tab.

## [8.13.0]

### Changed
- Rebranded the accent color from slate-blue to the new brand purple (klea health), across both themes: `--accent-primary`/`--accent-secondary`/`--accent-tertiary`/`--accent-soft` in `app/globals.css`. Semantic colors (`--success`, `--warning`, `--error`) and the per-tier colors are untouched — those are status/identity colors, not brand.
- Added `--brand-gradient` (derived from the accent scale, so it stays theme-consistent) and applied it where a flat accent color reads as noise on a larger surface: `.btn-primary` backgrounds, the header `<h1>` title (gradient text via `background-clip: text`, with a solid-color fallback for browsers without support), and the active nav tab's underline (now a small gradient bar via `::after` instead of a flat `border-bottom-color`, since a gradient border-color isn't a thing). Thin elements (borders, small text, range slider thumb) keep the flat `--accent-primary` — a gradient doesn't read as anything but noise at 1-2px.
- Recolored Sales Kitty from orange to the brand purple (body/ears/legs/stripes/whiskers); nose and tongue stay pink/red as natural facial features.
- Updated `public/favicon.svg` and `public/manifest.json`'s `theme_color` from the old teal to the new purple.

## [8.12.0]

### Changed
- Sales Kitty's idle commentary now depends on team performance instead of one flat pool: separate `BEFORE_100_COMMENTS` and `AFTER_100_COMMENTS` sets, chosen by reading the most recently saved monthly team achievement from Bulk & Analytics' history (`localStorage['smart_incentive_analytics']`, read-only). Defaults to the before-100% pool if nothing's been calculated yet this session. Poke-reaction lines updated (one reworded, one added: "You think this is funny?").
- Comment display time increased from 4 to 5 seconds (`BUBBLE_MS`).

### Fixed
- The comment bubble rendered one word per line in a tall, narrow column instead of wrapping normally — the absolutely-positioned bubble had no explicit width, so its shrink-to-fit sizing was computed against a tiny available-width budget (its containing block is only as wide as the cat itself, and the bubble's `left: 50%` offset ate most of that). Fixed with `width: max-content` so it sizes to its text first, then wraps normally against `max-width`.

## [8.11.1]

### Fixed
- The cat visibly jumped downward the instant a comment bubble appeared (and jumped back when it closed) — `.sales-kitty-wrap` laid the bubble and cat out with `flex-direction: column`, so the bubble (first in DOM order) pushed the cat down to make room for itself instead of appearing as an overlay. The bubble is now absolutely positioned above the cat (`bottom: 100%`, centered), so it never affects the cat's own position — verified the button's bounding rect is pixel-identical whether or not the bubble is showing. Comment duration is unchanged at 4 seconds (`BUBBLE_MS`).

## [8.11.0]

### Added
- Sales Kitty on/off toggle in Settings → Preferences, persisted to `localStorage['sic_kitty_enabled']`. Defaults to on (`DEFAULT_KITTY_ENABLED` in `lib/config.ts`). The toggle state lives in `app/page.tsx` (same pattern as the theme toggle) and is passed down to `SettingsTab`, which now takes `kittyEnabled`/`onToggleKitty` props.

## [8.10.1]

### Fixed
- Sales Kitty's walk looked like it was being dragged to its next spot rather than walking there — the wrapper used a fixed 2.5s `ease-in-out` transition regardless of distance, so short hops crawled and long hops sped by, with an eased deceleration that read as something being "placed" rather than a creature stepping. Movement is now a constant ~90px/sec at a `linear` pace, with transition duration derived from the actual distance per move, so pace matches the leg-step animation naturally.

## [8.10.0]

### Changed
- Replaced Sales Kitty's emoji sprite with a proper animated inline-SVG cat (orange, with stripes, ears, tail, and four legs) — walking now animates a real leg-swing gait and a continuously wagging tail instead of swapping static glyphs; jumping, sitting, purring (squinting eyes), and licking (tongue flick) are now genuine part-level animations on the same character rather than different emoji.
- Auto-comments now fire on a strict minimum 20-second cooldown (previously they could appear as often as every ~17s during a settle phase) — the cat visibly stops, sits, and does a little "looking at you" head-nod while it talks, then resumes wandering. Poking it also resets the cooldown so it doesn't immediately chime in again afterward.
- Added a personalized line — "{first name}, is that you?" — used for a fraction of auto-comments when a staff name is available. Read-only: reads whatever names are already sitting in the last Bulk & Analytics Excel upload (`localStorage['sic_bulk_upload']`), reusing the existing `stripEmployeeCode()` helper to get a clean first name. No new coupling to calculator state, no data leaves the browser.
- Still fully local: no image assets, no new dependencies, `prefers-reduced-motion` now also disables the SVG's own CSS `animation`s (tail wag, leg step, look-nod, lick, jump, flinch), not just `transition`s.

## [8.9.1]

### Fixed
- Bulk & Analytics tab could crash entirely with "Cannot read properties of undefined (reading 'min')" whenever the tier list was empty or a stale/mismatched tier reference existed — a regression from the 8.7.0 tier restructuring, where `calculateIncentive()`'s "below lowest tier" projection (`lib/utils.ts`) indexed `sortedTiers[0]` without a guard, unlike the equivalent code already fixed in `BulkResultsView.tsx`. Also hardened `loadTiers()` to fall back to `DEFAULT_TIERS` when the saved tier list is empty or malformed (previously only an empty/missing localStorage value triggered the fallback), and added a matching guard to `BulkResultsView.tsx`'s own tier-projection logic for the case where a cached calculation's tier no longer matches any currently configured tier.

## [8.9.0]

### Changed
- Upgraded Sales Kitty (`components/Kitty.tsx`) from a single static pose to a proper walk/settle behavior loop: it now strolls to a random point, then randomly sits, purrs, licks (grooms), or jumps for a few seconds before showing its sarcastic comment and moving on — cycling indefinitely. Poses are native cat-face emoji swaps (🐈/😻/😽/🙀), no image assets. Considered wiring in a third-party "walking cat" widget (techtools.cz) instead but kept this local: an external `<script src>` would add an unpinned, unaudited third-party dependency executing on every page load, contradicting the app's "100% local calculation · No data shared" guarantee. Same click-to-poke interaction as before (now shows 😾), same comment pools, still zero dependencies/localStorage/network calls.

## [8.8.0]

### Added
- Sales Kitty (`components/Kitty.tsx`): a small cat that wanders the app (fixed-position, random walk, ~7-14s between moves) and periodically pops up a sarcastic one-liner about sales performance. Clicking it shows a "stop poking me, go do some sales instead"-style comeback instead. Purely decorative — no localStorage, no network, no dependency on any calculator state. Respects `prefers-reduced-motion` by staying put (still clickable) instead of wandering.

## [8.7.1]

### Changed
- Moved the `Tier` interface and `DEFAULT_TIERS` from `lib/utils.ts` into `lib/config.ts`, alongside the app's other app-wide defaults (`DEFAULT_P1_SPLIT`, `DEFAULT_STAFF_COUNT`, `DEFAULT_THEME`) — `lib/utils.ts` now imports them from there. `SettingsTab.tsx` now imports `DEFAULT_TIERS`/`Tier` from `@/lib/config` instead of `@/lib/utils`. No behavior change.

### Fixed
- The About tab's "How It Works" tier list and calculation example still described the pre-8.7.0 tier ladder (Tier 1 at 75–85%, a "Tier 4" at 111%+) — missed when the tiers changed in 8.7.0. Updated to match the current 3-tier ladder (85–101% / 101–111% / 111%+).

## [8.7.0]

### Changed
- Removed the old Tier 1 bracket (75–85%, 1.5% rate) from the default incentive tiers (`DEFAULT_TIERS` in `lib/utils.ts`). Team achievement below 85% now earns no pool (0% rate) instead of the old 1.5%. The default ladder is now: Tier 1 = 85–101% @ 2.5%, Tier 2 = 101–111% @ 3.0%, Tier 3 = 111%+ @ 3.5%. This only changes the *default* tiers — anyone with tiers already saved via Settings (`localStorage['sic_tiers']`) keeps their existing configuration and must update or reset it manually.

### Fixed
- The "next tier" projection shown when team achievement is below the lowest tier (in `IndividualTab` and `BulkResultsView`) hardcoded a 75% threshold and "Tier 1" label, which happened to match the old default. It now reads the actual lowest configured tier's minimum/name/rate, so it stays correct regardless of tier configuration.

## [8.6.5]

### Fixed
- Excel sheet tabs with stray leading/trailing/doubled whitespace in their name (e.g. `"May 26 "`) were silently dropped from month/year filtering (`lib/excelUtils.ts`) — the sheet parsed correctly but its raw, unnormalised name was used for exact-match and end-anchored (`/\d{2}$/`) lookups in `BulkResultsView`, `AnalyticsDashboardView`, and the year-list builder in `BulkAnalyticsTab`, none of which matched. Sheet names are now trimmed and internal whitespace collapsed once, at parse time, while the original raw name (whatever it actually is) is still used to look up the worksheet itself.

## [8.6.4]

### Changed
- Hid the "Analytics Dashboard (beta)" sub-view toggle in Bulk & Analytics — the tab now always shows Bulk Results. `AnalyticsDashboardView` and its data/history logic are untouched and can be re-enabled by restoring the toggle in `BulkAnalyticsTab.tsx`.

## [8.6.3]

### Changed
- Removed the 200 ceiling from performance score components (Sales, Clients, Packages, Pace) added in 8.6.2 — scores are now floored at 0 with no upper limit at all, so overall performance (still 50% Sales + 20% Clients + 20% Packages + 10% Pace) scales as high as actual over-achievement warrants instead of flattening out at a second ceiling.

## [8.6.2]

### Changed
- Performance score components (Sales, Clients, Packages, Pace) are no longer capped at 100 — they now run up to 200 (double the benchmark). With a hard 100 cap, most staff on a healthy team cleared the benchmark in most categories (the app's own tier system expects 100-111%+ team achievement most months) and collapsed into the same score regardless of how far above standard they actually were. Raising the ceiling to 200 keeps genuine over-achievers visibly ahead of people who just cleared the bar. `clampScore()` in `AnalyticsDashboardView.tsx` and the About tab's formula explanation updated to match; the score bars still render full-width (clipped) past 100%, but the numeric label now shows the true score.

## [8.6.1]

### Changed
- Client/Package benchmarks in the performance score are fixed constants again — `BENCHMARK_CLIENTS_PER_DAY` = 1 and `BENCHMARK_PACKAGES_PER_DAY` = 1.25 (`lib/config.ts`), replacing the per-period team-average derivation from 8.6.0. Sales/Pace scoring is unchanged.

## [8.6.0]

### Changed
- Bulk & Analytics is now the first/default tab instead of Individual.
- Client/Package benchmarks in the performance score are no longer fixed constants — they're now computed per period as the team's own average clients/day and packages/day across whatever sheets are in view. The fixed constants (1.5 clients/day, 1.0 packages/day) were too easy to clear, so once someone crossed them their score capped at 100 regardless of how they compared to teammates who did even better — a top seller could show 100 on Packages/Clients despite moving fewer than others. Deriving the benchmark from the team's actual data keeps "100 = met standard" meaningful without manual recalibration. Sales/Pace scoring (personal target vs team target ÷ headcount) is unchanged.
- Analytics history (badges, streaks, lifetime stats, rank history in `lib/analyticsUtils.ts`) is now keyed by employee code instead of staff name, via a new `getPersonId()` helper (`lib/excelUtils.ts`) — codes don't change when a name is corrected or updated between uploads, so history/badges no longer silently split into two people. The Analytics Dashboard's own in-view aggregation (`computePersonData` in `AnalyticsDashboardView.tsx`) uses the same identifier, so quarterly/yearly views also merge a person correctly across a mid-period name change. Existing history already saved under old name-based keys is left as-is (not migrated) — it simply won't merge with new code-keyed records for that person going forward. The UI always displays the human name; the code is never shown as the primary label.
- Settings tab's "Staff Center Allocation" list now shows the staff member's name (resolved from whatever workbook was last uploaded in Bulk & Analytics) as the primary label, with the employee code shown as a smaller editable field below it — the code remains the actual stored/unique identifier for the mapping. Before any upload, the raw code is shown (as before).
- Rewrote the About tab's performance-score section to describe the current standards-based formula (Sales/Clients/Packages/Pace) — it still described the old percentile-based formula (v7.2.0) removed in 8.5.0.

### Added
- Staff names now show a small "C"/"I"/"D" center tag (resolved from Staff Center Allocation) next to their name in Bulk Results' table, and throughout the Analytics Dashboard (dropdowns, individual view, leaderboards).

### Removed
- "Made with ❤️ for sales teams everywhere" footer line on the About tab.

## [8.5.0]

### Changed
- Analytics performance score is now standards-based instead of percentile/rank-based: each component scores against a fixed benchmark (100 = met the benchmark exactly), so a score means the same thing across different months and team compositions instead of only measuring who beat whom. Components: Sales 50% (sales vs personal share of team target), Clients 20% (avg clients/day vs `BENCHMARK_CLIENTS_PER_DAY`), Packages 20% (avg packages/day vs `BENCHMARK_PACKAGES_PER_DAY`), Pace 10% (actual daily sales rate vs expected rate). Replaces the old Sales 50% / Productivity 25% / Efficiency 25% percentile formula. New benchmarks and weights live in `lib/config.ts` (`BENCHMARK_CLIENTS_PER_DAY`, `BENCHMARK_PACKAGES_PER_DAY`, `BENCHMARK_WORKING_DAYS`, `SCORE_WEIGHTS`). A neutral score of 50 is applied for Clients when no client data exists for a person (older sheet format), so they're neither rewarded nor penalised.

## [8.4.0]

### Added
- Settings tab has a new "Staff Center Allocation" section to add/edit/remove employee-code-to-center mappings, with Save, Reset to Defaults, and a one-step undo after reset — mirrors the existing Tier Configuration UX. Overrides persist to `localStorage` and take effect immediately in Bulk Results' Center-wise Stats, without touching `lib/config.ts`.
- `STAFF_CENTERS` in `lib/config.ts` seeded with the real staff roster's corrected center allocation (a few people cross centers regardless of their employee-code prefix) as the shipped default.

## [8.3.0]

### Fixed
- Analytics performance score (`performanceScore`/`efficiencyScore`) came out as `NaN` for every person whenever nobody in the selected period had client data — the "no client data" fallback checked `efficiencyRank > 0`, which is always true, instead of checking whether an efficiency ranking actually existed. Surfaced while testing the new leaderboard movement indicator below, which depends on this score being a real number.

### Added
- Bulk Results now calculates automatically on upload and whenever the month/period selectors change — no need to click "Calculate Team Incentives" first (the button still works for a manual re-trigger).
- Bulk upload auto-selects the current calendar month's sheet; if that sheet has no usable data (missing or empty), it falls back to the previous month.
- Bulk Results shows a new "Center-wise Stats" section below the Tier Ladder: total sales, packages, clients, and revenue % per center. Centers and their staff mapping are configured via `CENTERS`/`STAFF_CENTERS` in `lib/config.ts`.
- Analytics leaderboards now show each person's month-on-month performance-score movement (↑/↓/→ with a `+N pts`/`-N pts` delta) next to their name, when viewing a single month with a prior month's sheet available.

### Changed
- Settings tab's "Current Tier System" panel is now expanded by default instead of collapsed.

### Removed
- `CLAUDE.md` is no longer tracked in git (added to `.gitignore`); it stays on disk locally as internal guidance for Claude Code.

## [8.2.0]

### Added
- Individual tab now gives live feedback: team achievement, tier, and pool breakdown recalculate automatically (debounced) as you type, instead of only on clicking "Calculate".
- Individual tab inputs (target, sales, staff count, P1/P2 split) persist to `sessionStorage` so switching tabs and coming back no longer blanks the form.
- Settings tab shows a "Last saved" timestamp for tier configuration, and offers a one-step "Restore previous tiers" undo after "Reset to Defaults".

### Fixed
- `getTier()` defaulted to the hardcoded `DEFAULT_TIERS` when called without an explicit tiers argument (as `BulkResultsView`'s tier-ladder calculation does), ignoring the user's saved tier configuration. Now defaults to `loadTiers()`.
- Individual Tab's staff count placeholder was hardcoded to `"29"` instead of reading `DEFAULT_STAFF_COUNT` from `lib/config.ts`.

### Changed
- Settings tab's "Current Tier System" preview no longer shows the raw hex color code under each tier card.

## [8.1.1]

### Fixed
- Month sheets and the `getAvailableMonths()` helper now sort chronologically (Jan → Dec, then by year) instead of alphabetically, so e.g. `["Apr 26", "Feb 26", "Jan 26"]` orders as Jan, Feb, Apr.
- A malformed/unexpected Excel file could throw during parsing and crash the whole app to a blank screen. The Bulk & Analytics tab is now wrapped in a React error boundary that shows a recoverable error message instead.

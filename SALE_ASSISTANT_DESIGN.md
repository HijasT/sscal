# Kleon Sale Assistant — Beta 8 Design Reference

**Release:** Beta 8  
**Route:** `/new` → Sale Assistant  
**Scope:** Presentation and workflow hierarchy only. Existing catalogue, package coverage, pricing, discount, recommendation, quote and privacy logic remain authoritative.

## Design intent
Make package discovery the primary task and move quote construction into a clear second stage. The catalogue should be immediately visible without first opening the Package Ladder. Preserve the Concept 02 visual language: neutral surfaces, restrained purple interaction accents, readable typography, and equivalent light/dark contrast.

## Page hierarchy
1. Local-processing notice.
2. Sticky package search and marker-based Package Picker.
3. Horizontally scrollable category filters.
4. Gender and package-type filters with a visible result count.
5. Catalogue grouped by the existing category order.
6. Package Ladder containing selected packages, totals, client journey, combined-package suggestions and undo.
7. Compare Packages as a secondary, collapsible utility.

## Interaction rules
- Search matches the existing package name, category and marker search behaviour.
- Category, gender, blood-only and non-invasive filters retain their current semantics.
- Package details remain expandable and the Add/Remove action continues to use the existing quote functions.
- Package Ladder remains collapsed until the user opens it or adds a package; its summary always shows the selected total and recommendation total when available.
- Package Picker remains marker-driven and uses the existing catalogue coverage matching.
- Compare Packages remains available without competing with the primary search and catalogue flow.
- Preserve the existing session-only quote persistence and browser-local processing. Do not add network calls or remote storage.

## Responsive behaviour
- Desktop: search field and picker share one row; package catalogue retains readable package rows; Package Ladder uses two columns for selection and suggestion.
- Tablet/mobile: search controls wrap without horizontal page overflow; category chips scroll horizontally; quote columns stack; package actions remain reachable.
- Sticky search and category headings must not overlap the app topbar or each other.
- Respect reduced-motion preferences.

## Data and calculation integrity
Do not modify catalogue data, package inclusion rules, marker matching, quote totals, discount caps, gender-specific package behaviour, suggestion ranking, undo semantics, client journey calculations, or USD display preferences as part of a visual rework.

## Change control
Keep this document aligned with future Sale Assistant layout changes. Increment `BETA_VERSION` for each user-facing beta release. Run the full quality gate and inspect desktop/mobile and both themes in the Vercel preview before requesting production deployment.

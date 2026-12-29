/**
 * lib/config.ts — Single source of truth for app-wide constants.
 *
 * HOW TO UPDATE:
 *   - Version:        bump APP_VERSION here; page.tsx and AboutTab read it automatically
 *   - Default split:  change DEFAULT_P1_SPLIT (0–100; P2 = 100 - P1)
 *   - Default staff:  change DEFAULT_STAFF_COUNT
 *   - Default theme:  change DEFAULT_THEME ('light' | 'dark')
 *   - Default tiers:  change DEFAULT_TIERS (lower bound inclusive, upper bound exclusive)
 *   - Kleon on/off:   change DEFAULT_ROBOT_ENABLED
 *   - Data retention: change DATA_RETENTION_MS (default 1 hour)
 *
 * Every component that needs these values imports from here — no more
 * hunting through multiple files to change a default.
 */

/** Displayed in the header, About tab, and page title. */
export const APP_VERSION = '15.3.0'

/** User-facing beta release sequence. Increment by one for each beta release. */
export const BETA_VERSION = 5

export interface Tier {
  id: string
  name: string
  min: number
  max: number
  rate: number
  color: string
}

/**
 * Default incentive tier ladder, used until the user customises tiers via
 * Settings (persisted to localStorage['sic_tiers']). Lookup is lower-bound
 * inclusive, upper-bound exclusive — see getTier() in lib/utils.ts.
 */
export const DEFAULT_TIERS: Tier[] = [
  { id: 'tier1', name: 'Tier 1', min: 80, max: 90, rate: 2, color: '#2196f3' },
  { id: 'tier2', name: 'Tier 2', min: 90, max: 100, rate: 2.5, color: '#9c27b0' },
  { id: 'tier3', name: 'Tier 3', min: 100, max: 110, rate: 3, color: '#4caf50' },
  { id: 'tier4', name: 'Tier 4', min: 110, max: Infinity, rate: 3.5, color: '#ff9800' },
]

/** Default P1 percentage (0–100). P2 = 100 - DEFAULT_P1_SPLIT. */
export const DEFAULT_P1_SPLIT = 50

/** Default staff count shown in the Individual calculator. */
export const DEFAULT_STAFF_COUNT = 29

/**
 * Default colour theme on first visit.
 * 'light' | 'dark'
 */
export const DEFAULT_THEME: 'light' | 'dark' = 'light'

/**
 * How long entered or uploaded data (Excel upload, last calculation,
 * Individual inputs, Sale Assistant selection) stays in the browser after it
 * was last changed. Older data is deleted automatically (see lib/storage.ts).
 */
export const DATA_RETENTION_MS = 60 * 60 * 1000

/**
 * Whether Kleon, the floating robot easter egg, roams the app by default (change this
 * constant to flip it). Only applies until a user toggles it in Settings; that
 * choice is saved in their browser and wins over this default. Kleon is
 * never shown on the Sale Assistant tab regardless (see app/page.tsx).
 */
export const DEFAULT_ROBOT_ENABLED = true

/**
 * Default exchange rate used for the Sale Assistant's optional USD display:
 * how many AED one USD is worth. AED stays the primary currency; USD is only
 * shown as an approximation when enabled in Settings, where the rate is also
 * editable (saved per browser).
 */
export const DEFAULT_USD_RATE = 3.5

/**
 * Center names shown in the Bulk Results "Center-wise Stats" section.
 * Edit the display labels here without touching STAFF_CENTERS below.
 */
export const CENTERS: Record<string, string> = {
  C: 'Center C',
  I: 'Center I',
  D: 'Center D',
}

/**
 * Maps each staff member's employee code (format "AE##-###") to a center
 * key from CENTERS above — keyed by code rather than name so this file
 * (committed to a public repo) never contains real staff names.
 *
 * Matched against the uploaded Excel by extracting an "AE##-###"-shaped
 * code out of the staff name cell (see EMPLOYEE_CODE_PATTERN in
 * lib/excelUtils.ts) — this assumes the sheet's name field includes the
 * code (e.g. "Jane Doe AE01-227"). Staff with no code, or a code not
 * listed here, are grouped as "Unassigned" in the center-wise stats.
 *
 * Seeded from code prefix (AE01 -> C, AE02 -> I, AE03 -> D) as a starting
 * point — a few people work across centers regardless of their code
 * prefix, so double check and reassign those manually below.
 */
export const STAFF_CENTERS: Record<string, string> = {
  // C (AE01)
  'AE01-227': 'C',
  'AE01-216': 'C',
  'AE01-228': 'C',
  'AE01-194': 'C',
  'AE01-219': 'C',
  'AE01-206': 'C',
  'AE01-207': 'C',
  'AE01-232': 'C',
  'AE01-238': 'C',
  'AE01-217': 'C',

  // I (AE02)
  'AE01-179': 'I',
  'AE02-138': 'I',
  'AE02-137': 'I',
  'AE02-123': 'I',
  'AE02-104': 'I',
  'AE02-141': 'I',
  'AE02-146': 'I',
  'AE01-225': 'I',
  'AE01-234': 'I',
  'AE03-153': 'I',

  // D (AE03)
  'AE03-101': 'D',
  'AE01-229': 'D',
  'AE01-190': 'D',
  'AE03-174': 'D',
  'AE03-176': 'D',
  'AE03-178': 'D',
  'AE02-110': 'D',
  'AE02-111': 'D',
  'AE01-224': 'D',
}

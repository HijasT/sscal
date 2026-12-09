/** Scrooge policy scenario: November/December 2026 only.
 * P1 is calendar-day prorated with withheld P1 redistributed equally to existing staff.
 * P2 is based on each employee's full eligible net revenue and is never prorated or redistributed.
 * Dubai IT bonus is calculated separately after P1/P2.
 */
import { toFils, boundedAwardFils } from './filsReconciliation'
import { DEFAULT_TIERS, type Tier } from './config'

export interface EngineStaffInput {
  name: string
  sales: number
  fullPriceDubaiItCount: number
  eligibleCalendarDays: number
  /** True only when found in the immediately previous month's roster. */
  isExistingStaff: boolean
}
export interface EngineStaffPreview {
  name: string
  p1BeforeProrata: number
  p2BeforeProrata: number
  p1AfterProrata: number
  p2AfterProrata: number
  prorataReduction: number
  redistributedP1: number
  redistributedP2: number
  p1: number
  p2: number
  dubaiItBonus: number
  totalIncentive: number
}
export type EnginePreviewOutcome =
  | { ok: false; error: string }
  | { ok: true; achievement: number; rate: number; eligibleRevenue: number;
      pool: number; p1Pool: number; p2Pool: number; totalDubaiItBonus: number;
      totalProrataReduction: number; undistributedProrata: number;
      accountingRemainderFils: number; status: 'comparison-only';
      staff: EngineStaffPreview[] }

export interface SharedPoolPreviewInput {
  teamTarget: number
  staff: readonly EngineStaffInput[]
  daysInMonth: number
  bonusAed: number
  period: string
  tiers?: readonly Tier[]
}

/** Krabs: gross P2 weights. Scrooge: exclude full-price Dubai It from P2 weights. */
export function export function previewScrooge(input: SharedPoolPreviewInput): EnginePreviewOutcome {
  return calculatePoolPreview(input)
}

function calculatePoolPreview(input: SharedPoolPreviewInput): EnginePreviewOutcome {
  const { teamTarget, staff, daysInMonth, bonusAed, period } = input
  const month = period.trim().replace(/\s+/g, ' ')
  if (!/^(Nov|Dec) 26$/.test(month)) return {
    ok: false, error: 'Scrooge comparisons currently support November and December 2026 only.'
  }
  if (!staff.length || !Number.isFinite(teamTarget) || teamTarget <= 0 ||
      !Number.isInteger(daysInMonth) || daysInMonth !== (month === 'Nov 26' ? 30 : 31) ||
      !Number.isFinite(bonusAed) || bonusAed < 0 || bonusAed > 100000 ||
      Math.abs(bonusAed * 100 - Math.round(bonusAed * 100)) > 0.000001) return {
    ok: false, error: 'Invalid target, eligible roster, calendar period or bonus rate.'
  }
  const identities = new Set<string>()
  for (const person of staff) {
    const key = person.name.trim().toLowerCase()
    if (!key || identities.has(key) ||
      !Number.isFinite(person.sales) || person.sales < 0 ||
      !Number.isSafeInteger(person.fullPriceDubaiItCount) || person.fullPriceDubaiItCount < 0 ||
      person.fullPriceDubaiItCount * 10000 > person.sales + 0.005 ||
      typeof person.isExistingStaff !== 'boolean' ||
      !Number.isInteger(person.eligibleCalendarDays) ||
      person.eligibleCalendarDays < 0 || person.eligibleCalendarDays > daysInMonth) return {
      ok: false, error: `Invalid employee, revenue, Dubai It count or eligible days for ${person.name}.`
    }
    identities.add(key)
  }
  const teamSales = staff.reduce((sum, p) => sum + p.sales, 0)
  const achievement = teamSales / teamTarget * 100
  // The exact same ladder is used by Legacy and Mr. Krabs.
  const tiers = input.tiers ?? DEFAULT_TIERS
  const selectedTier = tiers.find(tier => achievement >= tier.min && achievement < tier.max)
  const rate = selectedTier?.rate ?? 0
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) return {
    ok: false, error: 'Invalid shared incentive tier configuration.'
  }
  const eligibleRevenue = teamSales -
    staff.reduce((sum, p) => sum + p.fullPriceDubaiItCount * 10000, 0)
  if (!Number.isFinite(achievement) || !Number.isFinite(eligibleRevenue) || eligibleRevenue < 0) return {
    ok: false, error: 'Invalid team achievement or eligible revenue.'
  }
  const poolFils = toFils(eligibleRevenue * rate / 100)
  const pool = poolFils / 100
  const p1PoolFils = Math.round(poolFils / 2)
  const p2PoolFils = poolFils - p1PoolFils
  const p1Pool = p1PoolFils / 100
  const p2Pool = p2PoolFils / 100
  // Gross sales determine achievement; the shared pool and P2 weights exclude full-price Dubai It.
  const p2Sales = (person: EngineStaffInput) => person.sales - person.fullPriceDubaiItCount * 10000
  const p2Denominator = eligibleRevenue
  // Scrooge prorates P1 only: P2 is earned from actual eligible revenue
  // and is never reduced or redistributed by tenure.
  const preliminary = staff.map(person => {
    const p1BeforeProrata = p1Pool / staff.length
    const p2BeforeProrata = p2Denominator ? p2Pool * p2Sales(person) / p2Denominator : 0
    const factor = person.eligibleCalendarDays / daysInMonth
    const p1AfterProrata = p1BeforeProrata * factor
    const p2AfterProrata = p2BeforeProrata
    return { ...person, p1BeforeProrata, p2BeforeProrata, p1AfterProrata, p2AfterProrata }
  })
  const withheldP1 = preliminary.reduce((sum, p) => sum + p.p1BeforeProrata - p.p1AfterProrata, 0)
  const withheldP2 = 0
  // Old staff must appear in the previous calendar-month roster. New joiners
  // retain only their pro-rated shares; they NEVER receive redistribution.
  const recipients = preliminary.filter(p => p.isExistingStaff && p.eligibleCalendarDays > 0)
  const recipientSales = recipients.reduce((sum, p) => sum + p2Sales(p), 0)
  const unrounded = preliminary.map(p => {
    const eligible = p.isExistingStaff && p.eligibleCalendarDays > 0
    const redistributedP1 = eligible && recipients.length > 0 ? withheldP1 / recipients.length : 0
    const redistributedP2 = 0
    const p1 = p.p1AfterProrata + redistributedP1
    const p2 = p.p2AfterProrata + redistributedP2
    const dubaiItBonus = rate > 0 ? toFils(p.fullPriceDubaiItCount * bonusAed) / 100 : 0
    return {
      name: p.name, p1BeforeProrata: p.p1BeforeProrata, p2BeforeProrata: p.p2BeforeProrata,
      p1AfterProrata: p.p1AfterProrata, p2AfterProrata: p.p2AfterProrata,
      prorataReduction: (p.p1BeforeProrata - p.p1AfterProrata) + (p.p2BeforeProrata - p.p2AfterProrata),
      redistributedP1, redistributedP2, p1, p2, dubaiItBonus,
      totalIncentive: (toFils(p1) + toFils(p2) + toFils(dubaiItBonus)) / 100,
    }
  })
  const p1Awards = boundedAwardFils(unrounded.map(p => p.p1), p1PoolFils)
  const p2Awards = boundedAwardFils(unrounded.map(p => p.p2), p2PoolFils)
  const staffResult = unrounded.map((p, i) => ({ ...p, p1: p1Awards[i] / 100, p2: p2Awards[i] / 100,
    totalIncentive: (p1Awards[i] + p2Awards[i] + toFils(p.dubaiItBonus)) / 100 }))
  const roundedTeamFils = staffResult.reduce((sum, p) => sum + toFils(p.p1) + toFils(p.p2), 0)
  const undistributedProrata = (recipients.length ? 0 : withheldP1) + (recipientSales > 0 ? 0 : withheldP2)
  return {
    ok: true, achievement, rate, eligibleRevenue, pool, p1Pool, p2Pool,
    totalDubaiItBonus: staffResult.reduce((sum, p) => sum + p.dubaiItBonus, 0),
    totalProrataReduction: withheldP1 + withheldP2, undistributedProrata,
    accountingRemainderFils: poolFils - roundedTeamFils,
    status: 'comparison-only',
    staff: staffResult,
  }
}

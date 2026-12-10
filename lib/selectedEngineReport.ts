/** Compact, reconciled report shared by XLSX and PDF downloads. */
import type { BulkResult, BulkCalculatedData } from './bulkCalculation'
import type { IncentiveEngineChoice } from './enginePreferences'
import type { EnginePreviewOutcome } from './enginePreview'
import { auditLegacyBonusLedger, type LegacyBonusLedger } from './legacyBonus'
import { auditRoundedIncentives } from './incentiveAudit'
import { toFils } from './filsReconciliation'
import { isOctober2026 } from './dubaiItDetection'

export const REPORT_COLUMNS_BASE = ['Name','Total Incentive (AED)','Packages','Converted Clients','Sales (AED)','Revenue Share %','Dubai It','P1 (AED)','P2 (AED)']
export const REPORT_COLUMNS = [...REPORT_COLUMNS_BASE, 'Dubai It Bonus (AED)']
export const ENGINE_LABELS = { legacy: 'Legacy Engine', scrooge: 'Scrooge Engine' } as const
export interface CompactReport {
  engine: IncentiveEngineChoice
  period: string
  downloadedAt: string
  columns: string[]
  rows: string[][]
  totals: string[]
  remainderFils: number
  poolFils: number
  filename: string
  summary: string[][]
  bonusTotalFils: number
}
export function buildSelectedEngineReport(input: {
  engine: IncentiveEngineChoice; results: readonly BulkResult[]; data: BulkCalculatedData;
  legacyBonuses?: LegacyBonusLedger; preview?: EnginePreviewOutcome | null;
  counts?: Record<string, number | null>; bonusAed: number;
}): CompactReport {
  const { engine, results, data, legacyBonuses, preview, counts, bonusAed } = input
  if (!results.length) throw new Error('Cannot export an empty report')
  let pool = data.totalPool, p1Pool = data.p1Pool, p2Pool = data.p2Pool, remainderFils = data.remainderFils
  let rows: string[][]
  let bonusTotalFils = 0
  let nonDiscountedDubaiItCount: number | null = null
  if (engine === 'legacy') {
    if (data.viewMode === 'monthly' && !legacyBonuses) throw new Error('Verify Dubai It sales before downloading')
    const issue = auditRoundedIncentives(data.teamSales, pool, p1Pool, p2Pool, results, remainderFils)
    if (issue) throw new Error(issue)
    const bonusSummary = legacyBonuses ? auditLegacyBonusLedger(results, data, legacyBonuses) : null
    bonusTotalFils = bonusSummary?.totalBonusFils ?? 0
    nonDiscountedDubaiItCount = legacyBonuses
      ? results.reduce((sum, person) => {
          const award = legacyBonuses[person.name]
          return sum + (award ? award.count - (award.discountedCount ?? 0) : 0)
        }, 0)
      : null
    rows = results.map(person => {
      const award = bonusSummary?.byEmployee.get(person.name)
      const discount = legacyBonuses?.[person.name]?.discountedCount ?? 0
      const count = award ? (isOctober2026(data.sheets[0]) && data.viewMode === 'monthly'
        ? (award.count - discount) + '+' + discount : String(award.count)) : 'N/A'
      return [
        person.name, ((award?.totalFils ?? toFils(person.totalIncentive)) / 100).toFixed(2),
        String(person.packages), person.clients == null ? 'N/A' : String(person.clients),
        person.sales.toFixed(2), person.contribution.toFixed(2), count,
        person.p1.toFixed(2), person.p2.toFixed(2),
        ...(bonusTotalFils > 0 ? [((award?.amountFils ?? 0) / 100).toFixed(2)] : []),
      ]
    })
  } else {
    if (!preview?.ok || !counts || data.viewMode !== 'monthly' || preview.staff.length !== results.length)
      throw new Error('Scrooge requires a verified monthly calculation')
    if (!Number.isFinite(bonusAed) || bonusAed < 0 || bonusAed > 100000) throw new Error('Invalid bonus rate')
    pool = preview.pool; p1Pool = preview.p1Pool; p2Pool = preview.p2Pool
    remainderFils = preview.accountingRemainderFils
    bonusTotalFils = toFils(preview.totalDubaiItBonus)
    const awards = new Map(preview.staff.map(p => [p.name, p]))
    const countFor = (p: BulkResult) => {
      const count = counts[p.name]
      if (count == null || !Number.isSafeInteger(count) || count < 0 || count * 10000 > p.sales + .005)
        throw new Error('Unverified Dubai It count for ' + p.name)
      return count
    }
    nonDiscountedDubaiItCount = results.reduce((sum, person) => sum + countFor(person), 0)
    const net = data.teamSales - nonDiscountedDubaiItCount * 10000
    if (Math.abs(net - preview.eligibleRevenue) > 1e-6 || toFils(net * preview.rate / 100) !== toFils(pool))
      throw new Error('Scrooge pool does not reconcile')
    const audited = results.map(person => {
      const award = awards.get(person.name)
      if (!award) throw new Error('Scrooge roster does not reconcile')
      const bonus = preview.rate > 0 ? toFils(countFor(person) * bonusAed) : 0
      if (toFils(award.dubaiItBonus) !== bonus ||
          toFils(award.totalIncentive) !== toFils(award.p1) + toFils(award.p2) + bonus)
        throw new Error('Scrooge bonus does not reconcile')
      return { ...person, p1: award.p1, p2: award.p2,
        totalIncentive: (toFils(award.p1) + toFils(award.p2)) / 100 }
    })
    const issue = auditRoundedIncentives(data.teamSales, pool, p1Pool, p2Pool, audited, remainderFils)
    if (issue) throw new Error(issue)
    rows = results.map(person => {
      const award = awards.get(person.name)!
      const count = countFor(person)
      const share = net > 0 ? (person.sales - count * 10000) / net * 100 : 0
      return [
        person.name, award.totalIncentive.toFixed(2), String(person.packages),
        person.clients == null ? 'N/A' : String(person.clients), person.sales.toFixed(2),
        share.toFixed(2), String(count), award.p1.toFixed(2), award.p2.toFixed(2),
        ...(bonusTotalFils > 0 ? [award.dubaiItBonus.toFixed(2)] : []),
      ]
    })
  }
  const hasBonus = bonusTotalFils > 0
  const sumMoneyColumn = (index: number) => rows.reduce((sum, row) => sum + toFils(Number(row[index]) || 0), 0)
  const sumCountColumn = (index: number) => rows.reduce((sum, row) => {
    const value = row[index]
    if (!value || value === 'N/A') return sum
    return sum + value.split('+').reduce((partSum, part) => partSum + (Number(part) || 0), 0)
  }, 0)
  const totalDubaiIt = rows.reduce((sum, row) => {
    const value = row[6]
    if (!value || value === 'N/A') return sum
    const [full = '0', discounted = '0'] = value.split('+')
    return { full: sum.full + (Number(full) || 0), discounted: sum.discounted + (Number(discounted) || 0) }
  }, { full: 0, discounted: 0 })
  const totalClients = sumCountColumn(3)
  const totalShare = rows.reduce((sum, row) => sum + (Number(row[5]) || 0), 0)
  const totals = [
    'TOTAL',
    (sumMoneyColumn(1) / 100).toFixed(2),
    String(sumCountColumn(2)),
    String(totalClients),
    (sumMoneyColumn(4) / 100).toFixed(2),
    totalShare.toFixed(2),
    totalDubaiIt.discounted ? totalDubaiIt.full + '+' + totalDubaiIt.discounted : String(totalDubaiIt.full),
    (sumMoneyColumn(7) / 100).toFixed(2),
    (sumMoneyColumn(8) / 100).toFixed(2),
    ...(hasBonus ? [(sumMoneyColumn(9) / 100).toFixed(2)] : []),
  ]
  const engineLabel = hasBonus && bonusAed > 0
    ? `${ENGINE_LABELS[engine]} (AED ${bonusAed.toFixed(2)} Dubai IT bonus/package)`
    : ENGINE_LABELS[engine]
  const totalPaidFils = rows.reduce((sum, row) => sum + toFils(Number(row[1])), 0)
  const downloadedAt = new Date().toLocaleString('en-AE', {
    timeZone: 'Asia/Dubai', dateStyle: 'medium', timeStyle: 'short',
  })
  const tierRate = engine === 'scrooge' && preview?.ok ? preview.rate : data.tier.rate
  const achievement = engine === 'scrooge' && preview?.ok ? preview.achievement : data.teamAchievement
  const salesAfterDubaiItDeduction = nonDiscountedDubaiItCount == null
    ? null : data.teamSales - nonDiscountedDubaiItCount * 10000
  const summary = [
    ['Engine', engineLabel],
    ['Sales Target (AED)', data.target.toFixed(2)],
    ['Sales Achieved (AED)', data.teamSales.toFixed(2)],
    ['Team Achievement', achievement.toFixed(2) + '%'],
    ['Tier Achieved', data.tier.name + ' — ' + tierRate + '%'],
    ...(nonDiscountedDubaiItCount == null ? [] : [
      ['Non-Discounted Dubai IT Count', String(nonDiscountedDubaiItCount)],
      ['Total Dubai IT Bonus (AED)', (bonusTotalFils / 100).toFixed(2)],
      ['Sales After Dubai IT Deduction (AED)', salesAfterDubaiItDeduction!.toFixed(2)],
    ]),
    ['Incentive Pool (AED)', pool.toFixed(2)],
    ['Pool Split', (engine === 'legacy' ? data.p1Split : 50) + '% P1 / ' + (engine === 'legacy' ? 100 - data.p1Split : 50) + '% P2'],
    ['P1 Pool (Equal) (AED)', p1Pool.toFixed(2)],
    ['P2 Pool (Personal) (AED)', p2Pool.toFixed(2)],
    ['Staff Count', String(data.staffCount)],
    ['Incentive Paid (AED)', (totalPaidFils / 100).toFixed(2)],
    ['Accounting Remainder (AED)', (remainderFils / 100).toFixed(2)],
  ]
  const columns = hasBonus ? [...REPORT_COLUMNS_BASE, 'Dubai IT Bonus (AED)'] : [...REPORT_COLUMNS_BASE]
  return {
    engine, period: reportPeriodFilename(data.sheets), downloadedAt, columns, summary, rows, totals,
    remainderFils, poolFils: toFils(pool), filename: reportPeriodFilename(data.sheets), bonusTotalFils,
  }
}
export function reportPeriodFilename(sheets: readonly string[]): string {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const periods = sheets.map(sheet => {
    const match = sheet.trim().match(/^([A-Za-z]{3})\s*(\d{2}|\d{4})$/)
    if (!match) return { label: sheet.trim().replace(/[^a-zA-Z0-9 _-]/g, '-'), order: Infinity }
    const month = months.findIndex(m => m.toLowerCase() === match[1].toLowerCase())
    if (month < 0) return { label: sheet.trim().replace(/[^a-zA-Z0-9 _-]/g, '-'), order: Infinity }
    const year = Number(match[2]) + (match[2].length === 2 ? 2000 : 0)
    return { label: months[month] + ' ' + year, order: year * 12 + month }
  }).sort((a, b) => a.order - b.order)
  return [...new Set(periods.map(p => p.label))].join(', ') || 'Incentives'
}

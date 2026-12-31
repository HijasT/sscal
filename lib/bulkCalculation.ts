/**
 * Phase 3: pure bulk calculation boundary. No DOM, storage, React, or exports.
 * This module owns staff selection, rounding, payout auditing, and report data.
 */
import type { ExcelData, StaffData } from './excelUtils'
import { aggregateSheets } from './excelUtils'
import { getTier, loadTiers } from './utils'
import { calculateTeamIncentives } from './teamIncentives'
import { auditRoundedIncentives } from './incentiveAudit'
import type { Tier } from './config'
import { validateStaffRoster } from './rosterValidation'

export type BulkViewMode = 'monthly'|'custom'|'q1'|'q2'|'q3'|'q4'|'h1'|'h2'|'yearly'|'alltime'

export interface BulkResult extends StaffData {
  achievement: number
  tierName: string
  tierRate: number
  totalIncentive: number
  p1: number
  p2: number
  contribution: number
  avgPackagesPerDay: number
  avgSalesPerDay: number
  avgClientsPerDay: number
  maxKpiClients: number
}

export interface BulkCalculatedData {
  teamAchievement: number
  tier: Tier
  totalPool: number
  p1Pool: number
  p2Pool: number
  payoutPolicy: 'accounting-remainder-v1'
  remainderFils: number
  staffTotalFils: number
  target: number
  teamSales: number
  teamPackages: number
  teamClients: number
  avgSales: number
  avgPackages: number
  avgClients: number
  staffCount: number
  excludedCount: number
  sheets: string[]
  viewMode: BulkViewMode
  p1Split: number
}
export type BulkCalculationOutcome =
  | { ok: true; results: BulkResult[]; data: BulkCalculatedData; autoTarget: number; sourceStaffCount: number }
  | { ok: false; error: string; autoTarget?: number; sourceStaffCount?: number }

export function selectBulkSheets(
  excelData: readonly ExcelData[], mode: BulkViewMode, month: string, year: string,
  dateRange?: { start: string; end: string },
): ExcelData[] {
  if (mode === 'custom') {
    if (!dateRange?.start || !dateRange?.end || dateRange.start > dateRange.end) return []
    const start = new Date(`${dateRange.start}T00:00:00Z`)
    const end = new Date(`${dateRange.end}T00:00:00Z`)
    return excelData.flatMap(sheet => {
      const match = sheet.sheetName.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s*(\d{2}|\d{4})$/i)
      if (!match) return []
      const monthIndex = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(match[1].toLowerCase())
      const yearNumber = match[2].length === 2 ? 2000 + Number(match[2]) : Number(match[2])
      const monthStart = new Date(Date.UTC(yearNumber, monthIndex, 1))
      const monthEnd = new Date(Date.UTC(yearNumber, monthIndex + 1, 0))
      const from = start > monthStart ? start : monthStart
      const to = end < monthEnd ? end : monthEnd
      if (from > to) return []
      const daysInMonth = monthEnd.getUTCDate()
      const includedDays = Math.round((to.getTime() - from.getTime()) / 86400000) + 1
      const fullMonth = includedDays === daysInMonth
      const ratio = includedDays / daysInMonth
      const staff = sheet.staff.map(person => {
        if (fullMonth) return { ...person }
        if (person.daily?.length) {
          const daily = person.daily.filter(day => day.day >= from.getUTCDate() && day.day <= to.getUTCDate())
          const workingDays = daily.length
          const dubaiItCells = person.dubaiItCells?.filter(cell => cell.day >= from.getUTCDate() && cell.day <= to.getUTCDate())
          return { ...person, daily, packages: daily.reduce((n,d)=>n+d.packages,0), sales: Math.round(daily.reduce((n,d)=>n+d.sales,0)*100)/100, clients: daily.reduce((n,d)=>n+d.clients,0), workingDays, dubaiItCells, nonDiscountedDubaiItCount: undefined, firstExplicitWorkedDay: daily.length ? Math.min(...daily.map(d=>d.day)) : undefined }
        }
        return { ...person, packages: Math.round(person.packages*ratio), sales: Math.round(person.sales*ratio*100)/100, clients: person.clients == null ? undefined : Math.round(person.clients*ratio), workingDays: Math.round(person.workingDays*ratio), dubaiItCells: person.dubaiItCells?.filter(cell => cell.day >= from.getUTCDate() && cell.day <= to.getUTCDate()), nonDiscountedDubaiItCount: undefined }
      }).filter(person => person.sales !== 0 || person.packages !== 0 || person.workingDays !== 0 || (person.clients ?? 0) !== 0)
      return [{ ...sheet, staff, target: Math.round(sheet.target * ratio * 100) / 100, teamTotal: { packages: staff.reduce((n,p)=>n+p.packages,0), sales: Math.round(staff.reduce((n,p)=>n+p.sales,0)*100)/100 }, sheetName: sheet.sheetName }]
    })
  }
  if (mode === 'alltime') return [...excelData]
  if (mode === 'yearly') return excelData.filter(d => d.sheetName.includes(year))
  if (mode === 'monthly') {
    const name = `${month} ${year}`.trim()
    return excelData.filter(d => d.sheetName === name || d.sheetName === `${month}${year}`)
  }
  const periods: Record<Exclude<BulkViewMode,'alltime'|'yearly'|'monthly'|'custom'>, string[]> = {
    q1:['Jan','Feb','Mar'], q2:['Apr','May','Jun'],
    q3:['Jul','Aug','Sep'], q4:['Oct','Nov','Dec'],
    h1:['Jan','Feb','Mar','Apr','May','Jun'],
    h2:['Jul','Aug','Sep','Oct','Nov','Dec'],
  }
  return excelData.filter(d => {
    const [m,y] = d.sheetName.split(' ')
    return periods[mode].includes(m) && y === year
  })
}

export function calculateBulkReport(input: {
  sheets: readonly ExcelData[]
  manualTarget: string
  p1Split: number
  excludedStaff: ReadonlySet<string>
  viewMode: BulkViewMode
  tiers?: Tier[]
}): BulkCalculationOutcome {
  const { sheets, manualTarget, p1Split, excludedStaff, viewMode } = input
  if (!sheets.length) return { ok:false,error:'No sheets found for the selected view.' }
  const aggregated = sheets.length === 1 ? sheets[0] : aggregateSheets([...sheets])
  if (!aggregated.staff.length) return { ok:false,error:'No staff data was found for the selected view.' }
  const rosterError = validateStaffRoster(aggregated.staff)
  if (rosterError) return { ok:false,error:rosterError }
  const autoTarget = aggregated.target
  const sourceStaffCount = aggregated.staff.length
  const finalTarget = manualTarget.trim() ? Number(manualTarget) : autoTarget
  if (!Number.isFinite(finalTarget) || finalTarget <= 0) {
    return { ok:false,error:'Enter a valid Team Target or correct the Excel sheet.',autoTarget,sourceStaffCount }
  }
  const tiers=input.tiers ?? loadTiers()
  const identity = (name: string) => {
    const code = name.match(/\\b[A-Z]{2}\\d{2}-\\d{3}\\b/i)?.[0]?.toUpperCase()
    return code ? `code:${code}` : `name:${name.trim().toLocaleLowerCase('en')}`
  }
  const excludedKeys = new Set(aggregated.staff.filter(person => excludedStaff.has(person.name)).map(person => identity(person.name)))
  const includedAggregated = aggregated.staff.filter(person => !excludedKeys.has(identity(person.name)))
  if (!includedAggregated.length) return { ok:false,error:'Keep at least one staff member included.',autoTarget,sourceStaffCount }
  const n = includedAggregated.length
  const teamSales=includedAggregated.reduce((sum,p)=>sum+p.sales,0)
  const teamPackages=includedAggregated.reduce((sum,p)=>sum+p.packages,0)
  const teamClients=includedAggregated.reduce((sum,p)=>sum+(p.clients??0),0)

  // Multi-month periods are a sum of independent monthly incentive calculations.
  // This preserves each month's achievement tier and that month's eligible roster.
  const monthly = sheets.map(sheet => {
    const monthStaff = sheet.staff.filter(person => !excludedKeys.has(identity(person.name)))
    const monthTarget = manualTarget.trim()
      ? (autoTarget > 0 ? sheet.target * finalTarget / autoTarget : finalTarget / sheets.length)
      : sheet.target
    if (!monthStaff.length) return { sheet, target: monthTarget, payout: null as null, achievement: 0, tier: getTier(0,tiers) }
    const monthSales = monthStaff.reduce((sum,person)=>sum+person.sales,0)
    const payout = calculateTeamIncentives(monthTarget,monthStaff,p1Split,tiers)
    if ('error' in payout) return { sheet,target:monthTarget,payout:null as null,achievement:monthTarget > 0 ? monthSales/monthTarget*100 : 0,tier:getTier(0,tiers),error:payout.error }
    const achievement = monthTarget > 0 ? monthSales/monthTarget*100 : 0
    return { sheet,target:monthTarget,payout:payout.value,achievement,tier:getTier(achievement,tiers) }
  })
  const monthlyError = monthly.find(item => 'error' in item)
  if (monthlyError && 'error' in monthlyError) return {ok:false,error:monthlyError.error ?? 'A monthly incentive calculation failed.',autoTarget,sourceStaffCount}

  const overallAchievement=teamSales/finalTarget*100
  const tier=getTier(overallAchievement,tiers)
  const resultByIdentity = new Map(includedAggregated.map(person => [identity(person.name), {
    person,p1Fils:0,p2Fils:0,totalFils:0,contributionWeighted:0,contributionWeight:0,
    tierNames:new Set<string>(),tierRates:new Set<number>(),
  }]))
  let totalPoolFils=0, p1PoolFils=0, p2PoolFils=0
  for (const month of monthly) {
    if (!month.payout) continue
    totalPoolFils += month.payout.poolFils
    p1PoolFils += Math.round(month.payout.p1Pool*100)
    p2PoolFils += Math.round(month.payout.p2Pool*100)
    for (const award of month.payout.staff) {
      const row=resultByIdentity.get(identity(award.name))
      if (!row) continue
      row.p1Fils += Math.round(award.p1*100)
      row.p2Fils += Math.round(award.p2*100)
      row.totalFils += Math.round(award.totalIncentive*100)
      row.contributionWeighted += award.contribution * award.sales
      row.contributionWeight += award.sales
      row.tierNames.add(month.tier.name)
      row.tierRates.add(month.tier.rate)
    }
  }
  const results:BulkResult[]=includedAggregated.map(person=>{
    const row=resultByIdentity.get(identity(person.name))!
    const days=Math.max(person.workingDays,1)
    const clients=person.clients??0
    const tierNames=[...row.tierNames]
    const tierRates=[...row.tierRates]
    return {
      ...person,achievement:overallAchievement,
      tierName:tierNames.length ? tierNames.join(' + ') : tier.name,
      tierRate:tierRates.length===1 ? tierRates[0] : tier.rate,
      totalIncentive:row.totalFils/100,p1:row.p1Fils/100,p2:row.p2Fils/100,
      contribution:row.contributionWeight ? row.contributionWeighted/row.contributionWeight : 0,
      avgPackagesPerDay:person.packages/days,avgSalesPerDay:person.sales/days,
      avgClientsPerDay:clients/days,maxKpiClients:clients*20,
    }
  })
  const staffTotalFils=results.reduce((sum,person)=>sum+Math.round(person.totalIncentive*100),0)
  const remainderFils=totalPoolFils-staffTotalFils
  const totalPool=totalPoolFils/100, p1Pool=p1PoolFils/100, p2Pool=p2PoolFils/100
  const issue=auditRoundedIncentives(teamSales,totalPool,p1Pool,p2Pool,results,remainderFils)
  if(issue) return {ok:false,error:issue,autoTarget,sourceStaffCount}
  results.sort((a,b)=>b.sales-a.sales)
  return {ok:true,results,autoTarget,sourceStaffCount,data:{
    teamAchievement:overallAchievement,tier,totalPool,p1Pool,p2Pool,
    payoutPolicy:'accounting-remainder-v1',remainderFils,staffTotalFils,
    target:finalTarget,teamSales,teamPackages,teamClients,
    avgSales:teamSales/n,avgPackages:teamPackages/n,avgClients:teamClients/n,
    staffCount:n,excludedCount:excludedStaff.size,sheets:sheets.map(s=>s.sheetName),
    viewMode,p1Split,
  }}
}

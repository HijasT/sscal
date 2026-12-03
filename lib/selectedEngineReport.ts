/** Compact download for the selected, reconciled engine. */
import type { BulkResult, BulkCalculatedData } from './bulkCalculation'
import type { IncentiveEngineChoice } from './enginePreferences'
import type { MrKrabsPreviewOutcome } from './mrKrabsPreview'
import { auditLegacyBonusLedger, type LegacyBonusLedger } from './legacyBonus'
import { auditRoundedIncentives } from './incentiveAudit'
import { toFils } from './filsReconciliation'
import { isOctober2026 } from './dubaiItDetection'

export const REPORT_COLUMNS=['Name','Total Incentive (AED)','Packages','Clients','Sales (AED)','Revenue Share %','Dubai It','P1 (AED)','P2 (AED)','Dubai It Bonus (AED)']
export const ENGINE_LABELS={legacy:'Legacy Engine','mr-krabs':'Mr. Krabs Engine',scrooge:'Scrooge Engine'} as const
export interface CompactReport {
  engine: IncentiveEngineChoice
  period: string
  rows: string[][]
  remainderFils: number
  poolFils: number
  filename: string
  summary: string[][]
}
export function buildSelectedEngineReport(input:{
  engine: IncentiveEngineChoice; results: readonly BulkResult[]; data: BulkCalculatedData;
  legacyBonuses?: LegacyBonusLedger; preview?: MrKrabsPreviewOutcome | null;
  counts?: Record<string,number|null>; bonusAed: number;
}):CompactReport {
  const {engine,results,data,legacyBonuses,preview,counts,bonusAed}=input
  if(!results.length)throw new Error('Cannot export an empty report')
  let pool=data.totalPool, p1Pool=data.p1Pool, p2Pool=data.p2Pool,remainderFils=data.remainderFils
  let rows: string[][]
  if(engine==='legacy'){
    if(data.viewMode==='monthly'&&!legacyBonuses)throw new Error('Verify Dubai It sales before downloading')
    const issue=auditRoundedIncentives(data.teamSales,pool,p1Pool,p2Pool,results,remainderFils)
    if(issue)throw new Error(issue)
    const summary=legacyBonuses?auditLegacyBonusLedger(results,data,legacyBonuses):null
    rows=results.map(person=>{
      const award=summary?.byEmployee.get(person.name)
      const discount=legacyBonuses?.[person.name]?.discountedCount??0
      const count=award ? (isOctober2026(data.sheets[0])&&data.viewMode==='monthly' ? (award.count-discount)+'+'+discount : String(award.count)) : 'N/A'
      return [person.name,((award?.totalFils??toFils(person.totalIncentive))/100).toFixed(2),String(person.packages),
        person.clients==null?'N/A':String(person.clients),person.sales.toFixed(2),person.contribution.toFixed(2),count,
        person.p1.toFixed(2),person.p2.toFixed(2),award?(award.amountFils/100).toFixed(2):'N/A']
    })
  }else{
    if(!preview?.ok||!counts||data.viewMode!=='monthly'||preview.staff.length!==results.length)
      throw new Error('Selected engine requires a verified monthly calculation')
    if(!Number.isFinite(bonusAed)||bonusAed<0||bonusAed>100000)throw new Error('Invalid bonus rate')
    pool=preview.pool;p1Pool=preview.p1Pool;p2Pool=preview.p2Pool;remainderFils=preview.accountingRemainderFils
    const awards=new Map(preview.staff.map(p=>[p.name,p]))
    const countFor=(p:BulkResult)=>{
      const count=counts[p.name]
      if(count==null||!Number.isSafeInteger(count)||count<0||count*10000>p.sales+.005)throw new Error('Unverified Dubai It count for '+p.name)
      return count
    }
    const net=data.teamSales-results.reduce((n,p)=>n+countFor(p)*10000,0)
    if(Math.abs(net-preview.eligibleRevenue)>1e-6||toFils(net*preview.rate/100)!==toFils(pool))
      throw new Error('Selected engine pool does not reconcile')
    const audited=results.map(person=>{
      const award=awards.get(person.name)
      if(!award)throw new Error('Selected engine roster does not reconcile')
      const bonus=preview.rate>0?toFils(countFor(person)*bonusAed):0
      if(toFils(award.dubaiItBonus)!==bonus||toFils(award.totalIncentive)!==toFils(award.p1)+toFils(award.p2)+bonus)
        throw new Error('Selected engine bonus does not reconcile')
      return {...person,p1:award.p1,p2:award.p2,totalIncentive:(toFils(award.p1)+toFils(award.p2))/100}
    })
    const issue=auditRoundedIncentives(data.teamSales,pool,p1Pool,p2Pool,audited,remainderFils)
    if(issue)throw new Error(issue)
    rows=results.map(person=>{
      const award=awards.get(person.name)!
      const count=countFor(person)
      const share=engine==='scrooge'?(net>0?(person.sales-count*10000)/net*100:0):person.contribution
      return [person.name,award.totalIncentive.toFixed(2),String(person.packages),
        person.clients==null?'N/A':String(person.clients),person.sales.toFixed(2),share.toFixed(2),String(count),
        award.p1.toFixed(2),award.p2.toFixed(2),award.dubaiItBonus.toFixed(2)]
    })
  }
  const comparison=engine!=='legacy'&&preview?.ok?preview:null
  const rate=comparison?comparison.rate:data.tier.rate
  const split=engine==='legacy'?data.p1Split:50
  const summary=[
    ['Engine',ENGINE_LABELS[engine]],
    ['Team Achievement',(comparison?comparison.achievement:data.teamAchievement).toFixed(2)+'%'],
    ['Current Tier',data.tier.name+' ('+rate+'% rate)'],
    ['Total Pool (AED)',pool.toFixed(2)],
    ['Pool Split (P1 / P2)',split+'% / '+(100-split)+'%'],
    ['P1 Pool (Equal Share) (AED)',p1Pool.toFixed(2)],
    ['P2 Pool (Performance Share) (AED)',p2Pool.toFixed(2)],
    ['Staff Count',String(data.staffCount)],
    ['Team Target (AED)',data.target.toFixed(2)],
    ['Team Sales (AED)',data.teamSales.toFixed(2)],
    ['Accounting Remainder (AED)',(remainderFils/100).toFixed(2)],
  ]
  return {engine,period:data.sheets.join(' | '),filename:reportPeriodFilename(data.sheets),summary,rows,remainderFils,poolFils:toFils(pool)}
}
export function reportPeriodFilename(sheets:readonly string[]):string {
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const periods=sheets.map(sheet=>{
    const match=sheet.trim().match(/^([A-Za-z]{3})\s*(\d{2}|\d{4})$/)
    if(!match)return {label:sheet.trim().replace(/[^a-zA-Z0-9 _-]/g,'-'),order:Infinity}
    const month=months.findIndex(m=>m.toLowerCase()===match[1].toLowerCase())
    if(month<0)return {label:sheet.trim().replace(/[^a-zA-Z0-9 _-]/g,'-'),order:Infinity}
    const year=Number(match[2])+(match[2].length===2?2000:0)
    return {label:months[month]+' '+year,order:year*12+month}
  }).sort((a,b)=>a.order-b.order)
  return [...new Set(periods.map(p=>p.label))].join(', ')||'Incentives'
}
function quote(value:string):string {
  const safe=/^[=+\-@\t\r]/.test(value)?"'"+value:value
  return '"'+safe.replace(/"/g,'""')+'"'
}
export function compactReportCSV(report:CompactReport):string {
  const metadata=[['Period',report.period],['Summary'],...report.summary]
  const body=[REPORT_COLUMNS.join(','),...report.rows.map(row=>[quote(row[0]),...row.slice(1)].join(','))]
  return metadata.map(row=>row.map(quote).join(',')).join('\n')+'\n\n'+body.join('\n')+'\n'
}

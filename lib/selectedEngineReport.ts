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
  return {engine,period:data.sheets.join(' | '),rows,remainderFils,poolFils:toFils(pool)}
}
function quote(value:string):string {
  const safe=/^[=+\-@\t\r]/.test(value)?"'"+value:value
  return '"'+safe.replace(/"/g,'""')+'"'
}
export function compactReportCSV(report:CompactReport):string {
  const metadata=[['Engine',ENGINE_LABELS[report.engine]],['Period',report.period]]
  const body=[REPORT_COLUMNS.join(','),...report.rows.map(row=>[quote(row[0]),...row.slice(1)].join(','))]
  return metadata.map(row=>row.map(quote).join(',')).join('\n')+'\n\n'+body.join('\n')+
    '\n\n"Accounting Remainder (AED)","'+(report.remainderFils/100).toFixed(2)+'"\n'
}

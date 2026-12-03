import {test} from 'node:test'
import assert from 'node:assert/strict'
import {calculateBulkReport} from '../lib/bulkCalculation'
import {previewMrKrabs,previewScrooge} from '../lib/mrKrabsPreview'
import {buildSelectedEngineReport,compactReportCSV,REPORT_COLUMNS,reportPeriodFilename} from '../lib/selectedEngineReport'
import {calculateIndividualEngine} from '../lib/individualEngine'
import {boundedAwardFils,toFils} from '../lib/filsReconciliation'

test('all engine reports contain only the compact columns and reconcile without counting bonuses in the pool',()=>{
 const staff=[{name:'A',sales:70000,packages:7,clients:6,workingDays:20},{name:'B',sales:40000,packages:4,clients:3,workingDays:20}]
 const result=calculateBulkReport({sheets:[{sheetName:'Nov 26',staff,target:100000,teamTotal:{sales:110000,packages:11}}],manualTarget:'',p1Split:50,excludedStaff:new Set(),viewMode:'monthly'})
 assert.ok(result.ok)
 if(!result.ok)return
 const input={period:'Nov 26',daysInMonth:30,teamTarget:100000,bonusAed:500,staff:staff.map((p,i)=>({name:p.name,sales:p.sales,fullPriceDubaiItCount:i===0?2:0,eligibleCalendarDays:30,isExistingStaff:true}))}
 for(const engine of ['legacy','mr-krabs','scrooge'] as const){
  const preview=engine==='scrooge'?previewScrooge(input):previewMrKrabs(input)
  const report=buildSelectedEngineReport({engine,results:result.results,data:result.data,preview,counts:{A:2,B:0},bonusAed:500,legacyBonuses:{A:{count:2,amount:1000},B:{count:0,amount:0}}})
  assert.equal(report.rows[0].length,REPORT_COLUMNS.length)
  assert.equal(report.rows[0][9],'1000.00')
  assert.equal(report.rows.reduce((n,row)=>n+toFils(Number(row[7]))+toFils(Number(row[8])),0)+report.remainderFils,report.poolFils)
  assert.ok(report.remainderFils>=0&&report.remainderFils<=report.poolFils)
  assert.equal(report.rows[0][5],engine==='scrooge'?'55.56':'63.64')
  assert.equal(report.filename,'Nov 2026')
  const summary=Object.fromEntries(report.summary)
  assert.equal(summary['Total Pool (AED)'],engine==='legacy'?'3850.00':'3150.00')
  assert.equal(summary['Team Sales (AED)'],'110000.00')
  assert.equal(summary['Accounting Remainder (AED)'],(report.remainderFils/100).toFixed(2))
  assert.match(compactReportCSV(report),/Accounting Remainder/)
  assert.doesNotMatch(compactReportCSV(report),/Pkg\/Day|Max KPI|Staff Payouts/)
 }
 assert.throws(()=>buildSelectedEngineReport({engine:'scrooge',results:result.results,data:result.data,bonusAed:500}),/verified/)
})
test('bounded rounding keeps every budget intact',()=>{
 assert.deepEqual(boundedAwardFils([.416666,.416666,.416666],125),[41,41,41])
 assert.deepEqual(boundedAwardFils([.5,.5],100),[50,50])
 for(const run of [previewMrKrabs,previewScrooge]){
  const p=run({period:'Nov 26',daysInMonth:30,teamTarget:100,bonusAed:500,staff:[30,40,30].map((sales,i)=>({name:String(i),sales,fullPriceDubaiItCount:0,eligibleCalendarDays:30,isExistingStaff:true}))})
  assert.ok(p.ok)
  if(p.ok)assert.ok(p.accountingRemainderFils>=0&&p.accountingRemainderFils<=toFils(p.pool))
 }
})
test('individual estimates use engine-specific pool and revenue share',()=>{
 const input={target:500000,sales:600000,mySales:160000,staff:5,split:50,teamDubaiIt:10,myDubaiIt:4,bonusAed:500,days:30,monthDays:30}
 const s=calculateIndividualEngine({...input,engine:'scrooge'})
 const k=calculateIndividualEngine({...input,engine:'mr-krabs'})
 const l=calculateIndividualEngine({...input,engine:'legacy'})
 assert.equal(s.error,undefined)
 assert.equal(s.totalPool,17500)
 assert.equal(s.myContribution,24)
 assert.equal(s.myTotal,5850)
 assert.equal(k.totalPool,17500)
 assert.ok(k.myTotal>s.myTotal)
 assert.equal(l.totalPool,21000)
 assert.equal(calculateIndividualEngine({...input,engine:'scrooge',days:9}).dubaiItBonus,2000)
 assert.ok(calculateIndividualEngine({...input,engine:'scrooge',myDubaiIt:11}).error)
})

test('period filenames use actual calculated months and years',()=>{
 assert.equal(reportPeriodFilename(['Dec 26','Nov26','Jan 27']),'Nov 2026, Dec 2026, Jan 2027')
})

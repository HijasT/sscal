import {test} from 'node:test'
import assert from 'node:assert/strict'
import {calculateBulkReport} from '../lib/bulkCalculation'
import {previewScrooge} from '../lib/enginePreview'
import {buildSelectedEngineReport,REPORT_COLUMNS_BASE,reportPeriodFilename} from '../lib/selectedEngineReport'
import {calculateIndividualEngine} from '../lib/individualEngine'
import {boundedAwardFils,toFils} from '../lib/filsReconciliation'

test('Legacy and Scrooge reports reconcile and include only earned Dubai IT bonus details',()=>{
 const staff=[{name:'A',sales:70000,packages:7,clients:6,workingDays:20},{name:'B',sales:40000,packages:4,clients:3,workingDays:20}]
 const result=calculateBulkReport({sheets:[{sheetName:'Nov 26',staff,target:100000,teamTotal:{sales:110000,packages:11}}],manualTarget:'',p1Split:50,excludedStaff:new Set(),viewMode:'monthly'})
 assert.ok(result.ok)
 if(!result.ok)return
 const input={period:'Nov 26',daysInMonth:30,teamTarget:100000,bonusAed:500,staff:staff.map((p,i)=>({name:p.name,sales:p.sales,fullPriceDubaiItCount:i===0?2:0,eligibleCalendarDays:30,isExistingStaff:true}))}
 for(const engine of ['legacy','scrooge'] as const){
  const preview=engine==='scrooge'?previewScrooge(input):null
  const report=buildSelectedEngineReport({engine,results:result.results,data:result.data,preview,counts:{A:2,B:0},bonusAed:500,legacyBonuses:{A:{count:2,amount:1000},B:{count:0,amount:0}}})
  assert.equal(report.rows[0].length,report.columns.length)
  assert.equal(report.columns.length,REPORT_COLUMNS_BASE.length+1)
  assert.equal(report.rows[0][9],'1000.00')
  assert.equal(report.rows.reduce((n,row)=>n+toFils(Number(row[7]))+toFils(Number(row[8])),0)+report.remainderFils,report.poolFils)
  assert.ok(report.remainderFils>=0&&report.remainderFils<=report.poolFils)
  assert.equal(report.rows[0][5],engine==='scrooge'?'55.56':'63.64')
  assert.equal(report.filename,'Nov 2026')
  assert.ok(report.downloadedAt.length>0)
  const summary=Object.fromEntries(report.summary)
  assert.equal(summary['Incentive Pool (AED)'],engine==='legacy'?'3850.00':'3150.00')
  assert.equal(summary['Sales Achieved (AED)'],'110000.00')
  assert.equal(summary['Sales Target (AED)'],'100000.00')
  assert.equal(summary['Sales After Dubai IT Deduction (AED)'],'90000.00')
  assert.equal(summary['Team Achievement'],engine==='legacy'?'110.00%':'110.00%')
  assert.match(String(summary['Tier Achieved']),/Tier .*%/)
  assert.equal(summary['Incentive Paid (AED)'],(report.rows.reduce((sum,row)=>sum+toFils(Number(row[1])),0)/100).toFixed(2))
  assert.equal(summary['Non-Discounted Dubai IT Count'],'2')
  assert.equal(summary['Accounting Remainder (AED)'],(report.remainderFils/100).toFixed(2))
  assert.match(String(summary.Engine),engine==='scrooge'?/Scrooge Engine \(AED 500\.00 Dubai IT bonus\/package\)/:/Legacy Engine/)
  assert.equal(summary['Total Dubai IT Bonus (AED)'],'1000.00')
  assert.equal(summary['Pool Split'],'50% P1 / 50% P2')
 }
 assert.throws(()=>buildSelectedEngineReport({engine:'scrooge',results:result.results,data:result.data,bonusAed:500}),/verified/)
})
test('zero earned Dubai IT bonus hides its summary detail and staff column',()=>{
 const staff=[{name:'A',sales:100000,packages:10,clients:8,workingDays:20}]
 const result=calculateBulkReport({sheets:[{sheetName:'Nov 26',staff,target:100000,teamTotal:{sales:100000,packages:10}}],manualTarget:'',p1Split:50,excludedStaff:new Set(),viewMode:'monthly'})
 assert.ok(result.ok)
 if(!result.ok)return
 const preview=previewScrooge({period:'Nov 26',daysInMonth:30,teamTarget:100000,bonusAed:0,staff:[{name:'A',sales:100000,fullPriceDubaiItCount:1,eligibleCalendarDays:30,isExistingStaff:true}]})
 assert.ok(preview.ok)
 if(!preview.ok)return
 const report=buildSelectedEngineReport({engine:'scrooge',results:result.results,data:result.data,preview,counts:{A:1},bonusAed:0})
 assert.equal(report.bonusTotalFils,0)
 assert.deepEqual(report.columns,REPORT_COLUMNS_BASE)
 assert.equal(report.rows[0].length,REPORT_COLUMNS_BASE.length)
 assert.equal(report.summary.some(([label])=>label==='Total Dubai IT Bonus (AED)'),true)
 assert.equal(Object.fromEntries(report.summary)['Total Dubai IT Bonus (AED)'],'0.00')
 assert.equal(Object.fromEntries(report.summary)['Sales After Dubai IT Deduction (AED)'],'90000.00')
 assert.equal(Object.fromEntries(report.summary)['Incentive Pool (AED)'],(report.poolFils/100).toFixed(2))
 assert.equal(Object.fromEntries(report.summary)['Non-Discounted Dubai IT Count'],'1')
 assert.equal(report.summary[0][1],'Scrooge Engine')
})
test('bounded rounding keeps every budget intact',()=>{
 assert.deepEqual(boundedAwardFils([.416666,.416666,.416666],125),[41,41,41])
 assert.deepEqual(boundedAwardFils([.5,.5],100),[50,50])
 const p=previewScrooge({period:'Nov 26',daysInMonth:30,teamTarget:100,bonusAed:500,staff:[30,40,30].map((sales,i)=>({name:String(i),sales,fullPriceDubaiItCount:0,eligibleCalendarDays:30,isExistingStaff:true}))})
 assert.ok(p.ok)
 if(p.ok)assert.ok(p.accountingRemainderFils>=0&&p.accountingRemainderFils<=toFils(p.pool))
})
test('individual estimates use Legacy and Scrooge pool and revenue-share policies',()=>{
 const input={target:500000,sales:600000,mySales:160000,staff:5,split:50,teamDubaiIt:10,myDubaiIt:4,bonusAed:500,days:30,monthDays:30}
 const s=calculateIndividualEngine({...input,engine:'scrooge'})
 const l=calculateIndividualEngine({...input,engine:'legacy'})
 assert.equal(s.error,undefined)
 assert.equal(s.totalPool,17500)
 assert.equal(s.myContribution,24)
 assert.equal(s.myTotal,5850)
 assert.equal(l.totalPool,21000)
 assert.equal(calculateIndividualEngine({...input,engine:'scrooge',days:9}).dubaiItBonus,2000)
 assert.ok(calculateIndividualEngine({...input,engine:'scrooge',myDubaiIt:11}).error)
})

test('period filenames use actual calculated months and years',()=>{
 assert.equal(reportPeriodFilename(['Dec 26','Nov26','Jan 27']),'Nov 2026, Dec 2026, Jan 2027')
})

test('report totals row reconciles every numeric staff column for Legacy and Scrooge',()=>{
 const staff=[{name:'A',sales:70000,packages:7,clients:6,workingDays:20},{name:'B',sales:40000,packages:4,clients:3,workingDays:20}]
 const result=calculateBulkReport({sheets:[{sheetName:'Nov 26',staff,target:100000,teamTotal:{sales:110000,packages:11}}],manualTarget:'',p1Split:50,excludedStaff:new Set(),viewMode:'monthly'})
 assert.ok(result.ok)
 if(!result.ok)return
 const input={period:'Nov 26',daysInMonth:30,teamTarget:100000,bonusAed:500,staff:staff.map((p,i)=>({name:p.name,sales:p.sales,fullPriceDubaiItCount:i===0?2:0,eligibleCalendarDays:30,isExistingStaff:true}))}
 for(const engine of ['legacy','scrooge'] as const){
  const preview=engine==='scrooge'?previewScrooge(input):null
  const report=buildSelectedEngineReport({engine,results:result.results,data:result.data,preview,counts:{A:2,B:0},bonusAed:500,legacyBonuses:{A:{count:2,amount:1000},B:{count:0,amount:0}}})
  assert.equal(report.totals.length,report.columns.length)
  assert.equal(report.totals[0],'TOTAL')
  assert.equal(report.totals[1],(report.rows.reduce((sum,row)=>sum+toFils(Number(row[1])),0)/100).toFixed(2))
  assert.equal(report.totals[2],'11')
  assert.equal(report.totals[3],'9')
  assert.equal(report.totals[4],'110000.00')
  assert.equal(report.totals[5],'100.00')
  assert.equal(report.totals[6],'2')
  assert.equal(report.totals[7],(report.rows.reduce((sum,row)=>sum+toFils(Number(row[7])),0)/100).toFixed(2))
  assert.equal(report.totals[8],(report.rows.reduce((sum,row)=>sum+toFils(Number(row[8])),0)/100).toFixed(2))
  assert.equal(report.totals[9],'1000.00')
 }
})

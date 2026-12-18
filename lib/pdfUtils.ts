// PDF export utilities using jsPDF (bundled, not CDN)
import { formatCurrency } from './utils'
import { formattedPayout } from './reportPayout'
import { accountingExportRows } from './accountingExport'
import { auditRoundedIncentives } from './incentiveAudit'
import { auditLegacyBonusLedger, type LegacyBonusLedger } from './legacyBonus'
import type { BulkCalculatedData, BulkResult } from './bulkCalculation'

export async function exportBulkToPDF(calculatedData: BulkCalculatedData, results: readonly BulkResult[], bonuses?: LegacyBonusLedger) {
  const audit = auditRoundedIncentives(calculatedData.teamSales,
    calculatedData.totalPool, calculatedData.p1Pool, calculatedData.p2Pool, results, calculatedData.remainderFils)
  if (audit) throw new Error(`Cannot export unreconciled payouts: ${audit}`)
  const bonusSummary = bonuses ? auditLegacyBonusLedger(results, calculatedData, bonuses) : null
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])

  const doc = new jsPDF({ orientation: 'landscape' })
  const pageWidth = doc.internal.pageSize.getWidth()

  doc.setFontSize(20)
  doc.setTextColor(53, 80, 122)
  doc.text('Team Incentives Report', 15, 20)

  doc.setFontSize(12)
  doc.setTextColor(100, 100, 100)
  const viewTitle = getViewTitle(calculatedData.viewMode, calculatedData.sheets[0])
  doc.text(viewTitle, 15, 28)

  doc.setFontSize(9)
  doc.setTextColor(120, 120, 120)
  doc.text(`Sheets: ${calculatedData.sheets.join(', ')}`, 15, 34)

  doc.setFontSize(14)
  doc.setTextColor(0, 0, 0)
  doc.text('Summary', 15, 45)

  // Same split as calculateIncentive(): P1 gets p1Split% of the pool, P2 the rest.
  const p1Split = calculatedData.p1Split
  const p1Pool = calculatedData.p1Pool
  const p2Pool = calculatedData.p2Pool

  const summaryData = [
    ['Team Achievement', `${calculatedData.teamAchievement.toFixed(2)}%`],
    ['Current Tier',    `${calculatedData.tier.name} (${calculatedData.tier.rate}% rate)`],
    ...accountingExportRows(calculatedData).map(([label, value]) =>
      [label, label.includes('(AED)') ? `AED ${value}` : value]
    ),
    ...(bonusSummary && bonusSummary.totalBonusFils > 0 ? [
      ['Dubai It Bonus Total (AED)', 'AED ' + formatCurrency(bonusSummary.totalBonusFils / 100)],
      ['Grand Total Incl. Bonus (AED)', 'AED ' + formatCurrency(bonusSummary.grandTotalFils / 100)],
    ] : []),
    ['Pool Split (P1 / P2)', `${p1Split}% / ${100 - p1Split}%`],
    ['P1 Pool (Equal Share)',       `AED ${formatCurrency(p1Pool)}`],
    ['P2 Pool (Performance Share)', `AED ${formatCurrency(p2Pool)}`],
    ['Staff Count',     `${calculatedData.staffCount}`],
    ['Team Target',     `AED ${formatCurrency(calculatedData.target)}`],
    ['Team Sales',      `AED ${formatCurrency(calculatedData.teamSales)}`],
  ]

  autoTable(doc, {
    startY: 48,
    head: [],
    body: summaryData,
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: [80, 80, 80] as [number, number, number] },
      1: { textColor: [53, 80, 122] as [number, number, number], fontStyle: 'bold' },
    },
  })

  let finalY = ((doc as typeof doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 48) + 10
  doc.setFontSize(14)
  doc.setTextColor(0, 0, 0)
  doc.text('Staff Performance', 15, finalY)

  const tableData = results.map((person, idx) => {
    const pay = formattedPayout(person)
    return [
    `#${idx + 1}`,
    person.name,
    bonusSummary ? formatCurrency((bonusSummary.byEmployee.get(person.name)?.totalFils ?? 0) / 100) : pay.total,
    person.packages,
    person.clients ?? '-',
    formatCurrency(person.sales),
    person.workingDays,
    person.avgPackagesPerDay.toFixed(2),
    formatCurrency(person.avgSalesPerDay),
    person.clients ? person.avgClientsPerDay.toFixed(2) : '-',
    person.clients ? person.maxKpiClients : '-',
    `${person.contribution.toFixed(2)}%`,
    pay.p1,
    pay.p2,
    ...(bonusSummary && bonusSummary.totalBonusFils > 0 ? [bonusSummary.byEmployee.get(person.name)?.count ?? 0,formatCurrency((bonusSummary.byEmployee.get(person.name)?.amountFils ?? 0)/100)] : []),
  ] })

  autoTable(doc, {
    startY: finalY + 3,
    head: [['Rank', 'Name', 'Total (AED)', 'Packages', 'Converted Clients', 'Sales (AED)', 'Days', 'Pkg/Day', 'Sales/Day', 'Converted Clients/Day', 'Max KPI Converted Clients', '% Share', 'P1 (AED)', 'P2 (AED)', ...(bonusSummary && bonusSummary.totalBonusFils > 0 ? ['Dubai It','Dubai It Bonus (AED)'] : [])]],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [53, 80, 122] as [number, number, number], textColor: [255, 255, 255] as [number, number, number], fontSize: 9 },
    styles: { fontSize: 8, cellPadding: 2 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14 },
    },
  })

  const pageCount = doc.getNumberOfPages()
  doc.setFontSize(8)
  doc.setTextColor(150, 150, 150)
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.text(
      `Generated on ${new Date().toLocaleDateString()} - Page ${i} of ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' },
    )
  }

  doc.save(`team-incentives-${new Date().toISOString().split('T')[0]}.pdf`)
}

function getViewTitle(viewMode: string, firstSheet: string): string {
  if (viewMode === 'monthly') return firstSheet
  const titles: Record<string, string> = {
    q1: 'Q1 (Jan–Mar)', q2: 'Q2 (Apr–Jun)',
    q3: 'Q3 (Jul–Sep)', q4: 'Q4 (Oct–Dec)',
    h1: 'H1 (Jan–Jun)', h2: 'H2 (Jul–Dec)',
    yearly: 'Full Year',  alltime: 'All-Time',
  }
  return titles[viewMode] || viewMode
}

/** Compact selected-engine PDF; the same validated rows are used by XLSX. */
export async function exportSelectedEnginePDF(report: import('./selectedEngineReport').CompactReport) {
  const [{jsPDF},{default:autoTable}]=await Promise.all([
    import('jspdf'),import('jspdf-autotable')
  ])
  const doc=new jsPDF({orientation:'landscape'})
  const pageWidth=doc.internal.pageSize.getWidth()

  // Page 1: branded report heading, download timestamp and a clearly headed summary table.
  doc.setFontSize(19)
  doc.setTextColor(37,55,86)
  doc.text('TEAM INCENTIVE REPORT',14,20)
  doc.setFontSize(9)
  doc.setTextColor(105,112,124)
  doc.text('DOWNLOADED  '+report.downloadedAt,pageWidth-14,13,{align:'right'})
  doc.setFontSize(12)
  doc.setTextColor(53,80,122)
  doc.text('Summary of '+report.period,14,29)
  autoTable(doc,{startY:33,head:[['Metric','Value']],body:report.summary,theme:'striped',
    // Keep the complete accounting summary on page 1; never let the final
    // reconciliation rows spill onto the staff-table page.
    styles:{fontSize:8.5,cellPadding:2.1,overflow:'linebreak'},
    headStyles:{fillColor:[53,80,122],textColor:[255,255,255],fontStyle:'bold'},
    alternateRowStyles:{fillColor:[246,248,252]},
    columnStyles:{0:{fontStyle:'bold',cellWidth:112,textColor:[70,78,91]},1:{fontStyle:'bold',textColor:[37,65,108]}},
    margin:{left:14,right:14,bottom:17}})

  // Page 2 onward: a wide, readable staff table with a reconciled TOTAL footer.
  doc.addPage()
  doc.setFontSize(16)
  doc.setTextColor(37,55,86)
  doc.text('STAFF INCENTIVE TABLE',14,17)
  doc.setFontSize(9)
  doc.setTextColor(105,112,124)
  doc.text(report.period+'  •  '+report.engine.toUpperCase()+' ENGINE',14,23)
  autoTable(doc,{startY:28,head:[report.columns],body:report.rows,foot:[report.totals],theme:'grid',
    styles:{fontSize:7.2,cellPadding:1.8,overflow:'linebreak',valign:'middle'},
    headStyles:{fillColor:[53,80,122],textColor:[255,255,255],fontSize:7.2,fontStyle:'bold',halign:'center'},
    bodyStyles:{textColor:[45,52,64]},
    alternateRowStyles:{fillColor:[247,249,252]},
    footStyles:{fillColor:[225,232,243],textColor:[30,48,75],fontStyle:'bold',lineWidth:0.2,lineColor:[150,165,185]},
    columnStyles:{0:{cellWidth:42,fontStyle:'bold'},1:{cellWidth:23,halign:'right'},2:{cellWidth:15,halign:'right'},3:{cellWidth:20,halign:'right'},4:{cellWidth:23,halign:'right'},5:{cellWidth:17,halign:'right'},6:{cellWidth:15,halign:'center'},7:{cellWidth:21,halign:'right'},8:{cellWidth:21,halign:'right'},...(report.columns.length>9?{9:{cellWidth:25,halign:'right'}}:{})},
    margin:{left:10,right:10,top:28,bottom:17},
    showHead:'everyPage',showFoot:'lastPage',horizontalPageBreak:true,horizontalPageBreakRepeat:[0]})
  const pageCount=doc.getNumberOfPages()
  for(let page=1;page<=pageCount;page++){
    doc.setPage(page)
    doc.setFontSize(7.5)
    doc.setTextColor(125,132,143)
    doc.text('Kleon • Confidential incentive report',10,doc.internal.pageSize.getHeight()-8)
    doc.text('Page '+page+' of '+pageCount,pageWidth-10,doc.internal.pageSize.getHeight()-8,{align:'right'})
  }
  doc.save(report.filename+'.pdf')
}

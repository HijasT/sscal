const { test, expect } = require('@playwright/test')
const { readFileSync } = require('node:fs')
const XLSX = require('xlsx')
const { createGoldenXlsxBuffer } = require('../tests/fixtures/goldenWorkbook.cjs')
// Current shared four-tier policy: 100% achievement => 3% pool. The
// pre-v15.1 historical golden remains independently tested in Node tests.
const currentStaff = [
  {name:'Cora AE03-101',p1:0.50,p2:0.45,total:0.95},
  {name:'Amir AE01-227',p1:0.50,p2:0.60,total:1.10},
  {name:'Bela AE02-138',p1:0.50,p2:0.45,total:0.95},
]

async function uploadGolden(page, { dismissWarning = true } = {}) {
  // The golden expectations below describe November, not the latest calendar month.
  // Freeze the date so December and later CI runs exercise the same fixture.
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00Z'))
  await page.goto('/')
  await page.getByRole('button',{name:'Calculator',exact:true}).click()
  await page.locator('input[type="file"]').setInputFiles({
    name:'kleon-phase2-synthetic.xlsx',
    mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer:createGoldenXlsxBuffer(),
  })
  const remainder=page.locator('.stat-card').filter({hasText:'Accounting Remainder'})
  await expect(remainder).toContainText('AED 0.00')
  const warning = page.locator('dialog.msg-dialog.msg-warning')
  await expect(warning).toBeVisible()
  await expect(warning).toContainText('blank dates after day')
  if (dismissWarning) {
    await warning.getByRole('button', { name: 'Got it' }).click()
    await expect(warning).toBeHidden()
  }
  return remainder
}

test('upload XLSX and export exact golden XLSX and PDF accounting totals', async ({page})=>{
  const remainder=await uploadGolden(page)
  await expect(remainder).toContainText('AED 0.00')

  const downloadXLSX=page.waitForEvent('download')
  await page.getByRole('button',{name:'Download XLSX'}).click()
  const xlsxDownload=await downloadXLSX
  expect(xlsxDownload.suggestedFilename()).toBe('Nov 2026.xlsx')
  const workbook=XLSX.readFile(await xlsxDownload.path())
  const summary=XLSX.utils.sheet_to_json(workbook.Sheets.Summary,{header:1})
  const staffRows=XLSX.utils.sheet_to_json(workbook.Sheets.Staff,{header:1})
  expect(summary).toContainEqual(['Engine','Legacy Engine'])
  expect(summary).toContainEqual(['Team Achievement','100.00%'])
  expect(summary).toContainEqual(['Non-Discounted Dubai IT Count','0'])
  expect(summary).toContainEqual(['Total Dubai IT Bonus (AED)','0.00'])
  expect(summary).toContainEqual(['Sales After Dubai IT Deduction (AED)','100.00'])
  expect(summary).toContainEqual(['Incentive Pool (AED)','3.00'])
  expect(summary).toContainEqual(['Incentive Paid (AED)','3.00'])
  expect(summary).toContainEqual(['Accounting Remainder (AED)','0.00'])
  expect(staffRows[0]).toEqual(['Name','Total Incentive (AED)','Packages','Converted Clients','Sales (AED)','Revenue Share %','Dubai It','P1 (AED)','P2 (AED)'])
  expect(staffRows.some(row=>row[0]==='Cora AE03-101')).toBe(true)
  for(const person of currentStaff) {
    const row=staffRows.find(item=>item[0]===person.name)
    expect(row).toBeTruthy()
    expect(Number(row[7]).toFixed(2)).toBe(person.p1.toFixed(2))
    expect(Number(row[8]).toFixed(2)).toBe(person.p2.toFixed(2))
    expect(Number(row[1]).toFixed(2)).toBe(person.total.toFixed(2))
  }

  const downloadPDF=page.waitForEvent('download')
  await page.getByRole('button',{name:'Download PDF'}).click()
  const pdfDownload=await downloadPDF
  expect(pdfDownload.suggestedFilename()).toBe('Nov 2026.pdf')
  const pdfBytes=readFileSync(await pdfDownload.path())
  expect(pdfBytes.subarray(0,4).toString()).toBe('%PDF')
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs')
  const doc=await pdfjs.getDocument({data:new Uint8Array(pdfBytes),useSystemFonts:true}).promise
  expect(doc.numPages).toBeGreaterThanOrEqual(2)
  const pageText=async n=>{
    const pdfPage=await doc.getPage(n)
    const content=await pdfPage.getTextContent()
    return content.items.map(item=>item.str).join(' ')
  }
  const summaryPage=await pageText(1)
  const staffPage=await pageText(2)
  expect(summaryPage).toContain('Downloaded:')
  expect(summaryPage).toContain('Summary of Nov 2026')
  expect(summaryPage).toContain('Accounting Remainder')
  expect(summaryPage).toContain('Legacy Engine')
  expect(summaryPage).toContain('Team Achievement')
  expect(summaryPage).toContain('Sales Achieved')
  expect(summaryPage).toContain('Incentive Pool')
  expect(summaryPage).not.toContain('Cora AE03-101')
  expect(staffPage).toContain('Staff Incentive Table')
  expect(staffPage).toContain('Cora AE03-101')
})

test('staff exclusion re-calculates the tier, payouts and Accounting Remainder',async ({page})=>{
  await uploadGolden(page)
  await page.getByRole('button',{name:'Exclude Bela AE02-138 and recalculate'}).click()
  await expect(page.locator('.stat-card').filter({hasText:'Total Pool'})).toContainText('AED 0.00')
  await expect(page.locator('.stat-card').filter({hasText:'Accounting Remainder'})).toContainText('AED 0.00')
  await expect(page.getByText('1 staff excluded')).toBeVisible()
})

test('trailing blank-day warning is visible, actionable and dismissible', async ({page}) => {
  await uploadGolden(page, { dismissWarning: false })
  const warning = page.locator('dialog.msg-dialog.msg-warning')
  await expect(warning).toContainText('set a reporting cutoff and re-upload')
  await warning.getByRole('button', { name: 'Got it' }).click()
  await expect(warning).toBeHidden()
  await expect(page.getByRole('button', { name: 'Download XLSX' })).toBeEnabled()
})

test('Individual mode preserves independently rounded personal awards',async ({page})=>{
  await page.goto('/')
  await page.getByRole('button',{name:'Calculator',exact:true}).click()
  await page.getByRole('button',{name:'Individual',exact:true}).click()
  const form=page.locator('.form-grid')
  await form.locator('input').nth(0).fill('100')
  await form.locator('input').nth(1).fill('100')
  await form.locator('input').nth(2).fill('30')
  await form.locator('input').nth(3).fill('3')
  await page.getByRole('button',{name:'Calculate Incentive'}).click()
  await expect(page.getByText('Incentive Breakdown')).toBeVisible()
  await expect(page.getByText('team-wide Accounting Remainder',{exact:false})).toBeVisible()
})

test('compact download excludes extra audit columns', async ({page}) => {
  await uploadGolden(page)
  await expect(page.getByRole('button',{name:'Download Audit XLSX'})).toHaveCount(0)
  const pending=page.waitForEvent('download')
  await page.getByRole('button',{name:'Download XLSX'}).click()
  const downloaded=await pending
  const workbook=XLSX.readFile(await downloaded.path())
  const staffRows=XLSX.utils.sheet_to_json(workbook.Sheets.Staff,{header:1})
  const summary=XLSX.utils.sheet_to_json(workbook.Sheets.Summary,{header:1})
  expect(staffRows[0]).toEqual(['Name','Total Incentive (AED)','Packages','Converted Clients','Sales (AED)','Revenue Share %','Dubai It','P1 (AED)','P2 (AED)'])
  expect(staffRows[0]).not.toContain('Dubai IT Bonus (AED)')
  expect(summary.some(row=>row[0]==='Dubai IT Bonus Total (AED)')).toBe(false)
  expect(summary).toContainEqual(['Accounting Remainder (AED)','0.00'])
})

test('Dubai It bonus control is beside engine selector, persists and is removed from Settings',async ({page})=>{
  await page.goto('/')
  await page.getByRole('button',{name:'Calculator',exact:true}).click()
  await page.locator('input[type="file"]').setInputFiles({
    name:'kleon-bonus-control.xlsx',
    mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer:createGoldenXlsxBuffer(),
  })
  const warning=page.locator('dialog.msg-dialog.msg-warning')
  await expect(warning).toBeVisible()
  await warning.getByRole('button',{name:'Got it'}).click()
  await expect(warning).toBeHidden()
  const engine=page.locator('#bulk-incentive-engine')
  const bonus=page.locator('#bulk-dubai-it-bonus')
  await expect(engine).toBeVisible()
  await expect(bonus).toBeVisible()
  await expect(engine).toHaveValue('legacy')
  await bonus.fill('650.25')
  await expect(bonus).toHaveValue('650.25')
  await expect(page.getByRole('button',{name:'Save bonus'})).toHaveCount(0)
  await engine.selectOption('scrooge')
  await page.reload()
  await page.getByRole('button',{name:'Calculator',exact:true}).click()
  await expect(page.locator('#bulk-dubai-it-bonus')).toHaveValue('650.25')
  await page.getByRole('button',{name:'Settings',exact:true}).click()
  await expect(page.locator('#dubai-it-bonus')).toHaveCount(0)
})

test('ranking keeps Rank and Name visible while scrolling horizontally; engine styling matches month',async ({page})=>{
  await uploadGolden(page)
  const scroll=page.locator('.rank-table-scroll')
  const name=scroll.locator('tbody td.rank-freeze-name').first()
  const rank=scroll.locator('tbody td.rank-freeze-rank').first()
  const [nameBefore,rankBefore]=await Promise.all([name.boundingBox(),rank.boundingBox()])
  expect(nameBefore).toBeTruthy();expect(rankBefore).toBeTruthy()
  await scroll.evaluate(el=>{el.scrollLeft=450})
  await expect.poll(()=>scroll.evaluate(el=>el.scrollLeft)).toBeGreaterThan(100)
  const [nameAfter,rankAfter]=await Promise.all([name.boundingBox(),rank.boundingBox()])
  expect(Math.abs(nameAfter.x-nameBefore.x)).toBeLessThan(3)
  expect(Math.abs(rankAfter.x-rankBefore.x)).toBeLessThan(3)
  const engine=page.locator('#bulk-incentive-engine')
  const month=page.getByText('MONTH',{exact:true}).locator('..').locator('select')
  for(const property of ['fontSize','fontWeight','borderRadius','backgroundColor']){
    const e=await engine.evaluate((el,prop)=>getComputedStyle(el)[prop],property)
    const m=await month.evaluate((el,prop)=>getComputedStyle(el)[prop],property)
    expect(e,property).toBe(m)
  }
})

test('achieved current-month target displays captioned Nailed It GIF filling the card',async ({page})=>{
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00Z'))
  await uploadGolden(page)
  await expect(page.getByText('Already reached',{exact:true})).toHaveCount(0)
  const card=page.locator('.bulk-target-achieved-card')
  await expect(card).toBeVisible()
  // The GIF must not expand the projection grid: retain the same card
  // dimensions as the existing achievement and month-end metric boxes.
  const statCards=page.locator('.bulk-projection-stats > div')
  const firstBox=await statCards.first().boundingBox()
  const achievedBox=await card.boundingBox()
  expect(firstBox).toBeTruthy()
  expect(achievedBox).toBeTruthy()
  expect(Math.abs(achievedBox.height-firstBox.height)).toBeLessThan(3)
  expect(Math.abs(achievedBox.width-firstBox.width)).toBeLessThan(3)
  const gif=card.locator('img')
  await expect(gif).toBeVisible()
  await expect(gif).toHaveAttribute('src','/nailed-it.gif')
  const metadata=await gif.evaluate(img=>({complete:img.complete,width:img.naturalWidth,height:img.naturalHeight}))
  expect(metadata.complete).toBe(true)
  expect(metadata.width).toBeGreaterThan(150)
  expect(metadata.height).toBeGreaterThan(80)
  const fills=await gif.evaluate(img=>{const parent=img.parentElement.getBoundingClientRect();const box=img.getBoundingClientRect();return {dw:Math.abs(box.width-parent.width),dh:Math.abs(box.height-parent.height)}})
  expect(fills.dw).toBeLessThan(3)
  expect(fills.dh).toBeLessThan(3)
})

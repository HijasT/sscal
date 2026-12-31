'use client'
import { Fragment, useState, useEffect, useRef, useMemo } from 'react'
import { extractEmployeeCode, type ExcelData } from '@/lib/excelUtils'
import { calculateBulkReport, selectBulkSheets, type BulkResult, type BulkCalculatedData, type BulkViewMode } from '@/lib/bulkCalculation'
import { buildSelectedEngineReport } from '@/lib/selectedEngineReport'
import { nextBulkTierInfo, bulkCenterStats } from '@/lib/bulkPresentation'
import { formatCurrency, loadTiers, loadStaffCenters } from '@/lib/utils'
import { formattedPayout } from '@/lib/reportPayout'
import { exportSelectedEnginePDF } from '@/lib/pdfUtils'
import { DEFAULT_P1_SPLIT, CENTERS, APP_VERSION } from '@/lib/config'
import { getFresh, setFresh, clearFresh } from '@/lib/storage'
import { notify } from '@/lib/notify'
import { DownloadIcon } from '@/components/icons'
import { CenterBadge } from '@/components/CenterBadge'
import { projectMonthlySales } from '@/lib/salesProjection'
import { averageDivider } from '@/lib/rankAverage'
import { BulkInsightsBeta } from '@/components/tabs/BulkInsightsBeta'
import { DubaiItComparisonPanel } from '@/components/tabs/DubaiItComparisonPanel'
import { readEnginePreferences, writeEnginePreferences, type IncentiveEngineChoice } from '@/lib/enginePreferences'
import type { EnginePreviewOutcome } from '@/lib/enginePreview'
import type { LegacyBonusLedger } from '@/lib/legacyBonus'
import { isOctober2026 as isOctober2026Period } from '@/lib/dubaiItDetection'
import { formatDubaiItCount } from '@/lib/dubaiItCountDisplay'
import { visibleCenterRankings, nextCenterVisibility } from '@/lib/centerRankingVisibility'
import { NAILED_IT_GIF } from '@/lib/nailedItGif'

type ViewMode = BulkViewMode
type SortCol = keyof BulkResult

interface Props {
  excelData: ExcelData[]
  viewMode: ViewMode
  selectedMonth: string
  selectedYear: string
  customStartDate: string
  customEndDate: string
  betaUnlocked?: boolean
  onHideBeta?: () => void
}

const TH: React.CSSProperties = {
  padding: '10px 12px',
  textAlign: 'left',
  fontSize: '12px',
  fontWeight: '600',
  color: 'var(--text-primary)',
  cursor: 'pointer',
  userSelect: 'none',
  whiteSpace: 'normal',
  overflowWrap: 'anywhere',
  lineHeight: 1.25,
  verticalAlign: 'bottom',
  background: 'var(--bg-secondary)',
  borderBottom: '2px solid var(--border-color)',
  position: 'sticky',
  top: 0,
  zIndex: 2,
}

const TD: React.CSSProperties = {
  padding: '10px 12px',
  fontSize: '13px',
  color: 'var(--text-secondary)',
  fontFamily: "'JetBrains Mono', monospace",
  whiteSpace: 'nowrap',
}

// Persists computed results so switching tabs (which unmounts this
// component) doesn't lose the last calculation.
const STORAGE_KEY = 'sic_bulk_results'

interface PersistedResults {
  payoutVersion: string
  target: string
  autoTarget: number
  staffCount: number
  p1Split: number
  results: BulkResult[]
  calculatedData: BulkCalculatedData | null
  excludedStaff: string[]
}

function loadPersistedResults(): Partial<PersistedResults> {
  if (typeof window === 'undefined') return {}
  try {
    const stored = getFresh('local', STORAGE_KEY)
    if (!stored) return {}
    const parsed = JSON.parse(stored) as Partial<PersistedResults>
    // Do not display/export stale pre-rounding payouts on an app upgrade.
    return parsed.payoutVersion === APP_VERSION ? parsed : {
      target: parsed.target, p1Split: parsed.p1Split,
      excludedStaff: parsed.excludedStaff,
    }
  } catch {
    return {}
  }
}

export function BulkResultsView({ excelData, viewMode, selectedMonth, selectedYear, customStartDate, customEndDate, betaUnlocked = false, onHideBeta }: Props) {
  const persisted = loadPersistedResults()
  const [target, setTarget]           = useState(persisted.target ?? '')
  const [autoTarget, setAutoTarget]   = useState(persisted.autoTarget ?? 0)
  const [staffCount, setStaffCount]   = useState(persisted.staffCount ?? 0)
  const [p1Split, setP1Split]         = useState(persisted.p1Split ?? DEFAULT_P1_SPLIT)
  const [results, setResults]         = useState<BulkResult[]>(persisted.results ?? [])
  const [calculatedData, setCalcData] = useState<BulkCalculatedData | null>(persisted.calculatedData ?? null)
  const [engineChoice, setEngineChoice] = useState<IncentiveEngineChoice>('legacy')
  const [bonusDraft, setBonusDraft] = useState('500')
  const [bonusAed, setBonusAed] = useState(500)
  const [engineSnapshot, setEngineSnapshot] = useState<{ key: string; engine: IncentiveEngineChoice; preview: EnginePreviewOutcome | null; counts: Record<string, number | null>; discountedCounts: Record<string, number | null>; bonusAed: number } | null>(null)
  useEffect(() => {
    const prefs = readEnginePreferences()
    setEngineChoice(prefs.engine)
    setBonusAed(prefs.bonusAed)
    setBonusDraft(String(prefs.bonusAed))
  }, [])
  const [sortColumn, setSortCol]      = useState<SortCol>('sales')
  const [sortDir, setSortDir]         = useState<'asc' | 'desc'>('desc')
  const [bulkSubtab, setBulkSubtab]   = useState<'calculator' | 'beta'>('calculator')
  useEffect(() => {
    setBulkSubtab(betaUnlocked ? 'beta' : 'calculator')
  }, [betaUnlocked])
  const [excludedStaff, setExcluded]  = useState<Set<string>>(new Set(persisted.excludedStaff ?? []))
  // Visibility toggles affect only ranking rows; no results or incentives change.
  const [centerVisibility, setCenterVisibility] = useState<Record<string, boolean>>(
    () => Object.fromEntries(Object.keys(CENTERS).map(key => [key, true]))
  )
  const toggleCenterVisibility = (key: string) => {
    const next = nextCenterVisibility(centerVisibility, key)
    if (!next) {
      notify({ level: 'error', title: 'Keep at least one center visible',
        messages: ['At least one center must remain ON in the ranking table.'] })
      return
    }
    setCenterVisibility(next)
  }

  // Persist the last calculation so it survives a tab switch/remount.
  useEffect(() => {
    if (typeof window === 'undefined') return
    // Nothing calculated yet: store nothing (and drop any older copy).
    if (results.length === 0 && calculatedData === null) return clearFresh('local', STORAGE_KEY)
    setFresh('local', STORAGE_KEY, JSON.stringify({
      payoutVersion: APP_VERSION,
      target, autoTarget, staffCount, p1Split, results, calculatedData,
      excludedStaff: Array.from(excludedStaff),
    }))
  }, [target, autoTarget, staffCount, p1Split, results, calculatedData, excludedStaff])

  // Clear a previous calculation when a genuinely new file is uploaded while
  // this view is mounted (not on the initial mount/restore from persistence).
  const prevExcelDataRef = useRef(excelData)
  useEffect(() => {
    if (prevExcelDataRef.current !== excelData) {
      prevExcelDataRef.current = excelData
      setResults([])
      setCalcData(null)
      setExcluded(new Set())
    }
  }, [excelData])

  const getSheetsForView = (): ExcelData[] =>
    selectBulkSheets(excelData, viewMode, selectedMonth, selectedYear, { start: customStartDate, end: customEndDate })

  const toggleExclude = (name: string) => {
    setExcluded(prev => {
      const next = new Set(prev)
      next.has(name) ? next.delete(name) : next.add(name)
      return next
    })
  }

  const clearExclusions = () => setExcluded(new Set())

  // Recalculates automatically whenever the effective inputs change — a new
  // file is uploaded, the month/period selectors change, or the user tweaks
  // target/P1-split/exclusions — instead of requiring a manual button click.
  // Debounced so typing in the target field doesn't recalculate per keystroke.
  useEffect(() => {
    if (!excelData.length) return
    const handle = setTimeout(() => handleCalculate(true), 400)
    return () => clearTimeout(handle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [excelData, viewMode, selectedMonth, selectedYear, customStartDate, customEndDate, target, p1Split, excludedStaff])

  // A manual Team Target overriding the sheet's own target: warn (in the popup)
  // so results aren't silently based on the wrong number.
  const overrideActive = target.trim() !== '' && autoTarget > 0 && parseFloat(target) !== autoTarget
  const overrideMessage = () =>
    `Calculating on your manual target (AED ${formatCurrency(parseFloat(target) || 0)}), not the sheet's AED ${formatCurrency(autoTarget)}. Clear the Team Target field to use the sheet value.`
  const prevOverride = useRef<boolean | null>(null)
  useEffect(() => {
    if (prevOverride.current === null) { prevOverride.current = overrideActive; return } // don't pop up on mount
    if (overrideActive && !prevOverride.current) {
      notify({ level: 'warning', title: 'Using a manual target', messages: [overrideMessage()] })
    }
    prevOverride.current = overrideActive
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overrideActive])

  const handleCalculate = (silent = false) => {
    const outcome = calculateBulkReport({
      sheets: getSheetsForView(),
      manualTarget: target,
      p1Split,
      excludedStaff,
      viewMode,
      dateRange: viewMode === 'custom' ? { start: customStartDate, end: customEndDate } : undefined,
    })
    if (outcome.autoTarget !== undefined) setAutoTarget(outcome.autoTarget)
    if (outcome.sourceStaffCount !== undefined) setStaffCount(outcome.sourceStaffCount)
    if (!outcome.ok) {
      setResults([])
      setCalcData(null)
      if (!silent) {
        const issue = 'error' in outcome ? outcome.error : 'Could not calculate incentives'
        notify({ level:'error', title:'Calculation blocked', messages:[issue] })
      }
      return
    }
    setResults(outcome.results)
    setCalcData(outcome.data)
    setSortCol('sales')
    setSortDir('desc')
  }

  // Never present stale or unverified Scrooge figures as ranked payouts.
  const selectedSheet = viewMode === 'monthly' ? getSheetsForView()[0] : undefined
  const snapshotKey = JSON.stringify([
    selectedSheet?.sheetName, calculatedData?.target, selectedSheet?.staff.map(p=>[p.name,p.dubaiItCells,p.nonDiscountedDubaiItCount,p.firstExplicitWorkedDay]),
    results.map(p => [p.name, p.sales, p.totalIncentive]),
  ])
  const engineReady = engineChoice !== 'legacy' && !!selectedSheet &&
    engineSnapshot?.engine === engineChoice && engineSnapshot.bonusAed === bonusAed &&
    engineSnapshot?.key === snapshotKey && engineSnapshot.preview?.ok === true
  const dubaiEvidenceReady = !!selectedSheet && engineSnapshot?.key === snapshotKey
  const dubaiCounts = dubaiEvidenceReady ? engineSnapshot?.counts : undefined
  const discountedCounts = dubaiEvidenceReady ? engineSnapshot?.discountedCounts : undefined
  const isOctober2026 = isOctober2026Period(selectedSheet?.sheetName)
  const dubaiBonusRate = bonusAed
  const legacyBonusReady = engineChoice === 'legacy' && !!selectedSheet && !!dubaiCounts &&
    (!isOctober2026 || !!discountedCounts) &&
    results.every(person => Number.isSafeInteger(dubaiCounts[person.name]) &&
      (dubaiCounts[person.name] ?? -1) >= 0 &&
      (!isOctober2026 || (Number.isSafeInteger(discountedCounts?.[person.name]) &&
        (discountedCounts?.[person.name] ?? -1) >= 0)))
  // The ordinary team incentive pool stays unchanged. Bonuses are a separate
  // employee-specific ledger that is added only AFTER P1/P2, including in exports.
  const legacyBonusLedger: LegacyBonusLedger | undefined = legacyBonusReady
    ? Object.fromEntries(results.map(person => {
        const fullCount = dubaiCounts![person.name]!
        const discounted = isOctober2026 ? (discountedCounts?.[person.name] ?? 0) : 0
        const count = fullCount + discounted
        // October discounted Dubai It earns AED 500 per package irrespective
        // of achievement; the existing full-price bonus gate is unchanged.
        const fullBonus = calculatedData && calculatedData.teamAchievement >= 80
          ? fullCount * dubaiBonusRate : 0
        return [person.name,{count,discountedCount:discounted,amount:Math.round((fullBonus + discounted * 500) * 100) / 100}]
      }))
    : undefined
  const activePreview=engineReady && engineSnapshot?.preview?.ok ? engineSnapshot.preview : null
  const activePool=engineChoice==='legacy'?calculatedData?.totalPool:activePreview?.pool
  const activeRemainder=engineChoice==='legacy'?calculatedData?.remainderFils:activePreview?.accountingRemainderFils
  const activeBonusTotalFils = engineChoice === 'legacy'
    ? (legacyBonusLedger ? Object.values(legacyBonusLedger).reduce((sum, award) => sum + Math.round(award.amount * 100), 0) : 0)
    : (activePreview?.ok ? Math.round(activePreview.totalDubaiItBonus * 100) : 0)
  const hasDubaiItBonus = activeBonusTotalFils > 0
  const displayResults: BulkResult[] = engineReady && engineSnapshot?.preview?.ok
    ? results.map(p => {
        const award = engineSnapshot.preview?.ok
          ? engineSnapshot.preview.staff.find(row => row.name === p.name)
          : undefined
        return award ? { ...p, p1: award.p1, p2: award.p2, totalIncentive: award.totalIncentive,
          contribution: engineChoice === 'scrooge' && engineSnapshot.preview?.ok ? (engineSnapshot.preview.eligibleRevenue > 0 ? (p.sales - (dubaiCounts?.[p.name] ?? 0)*10000)/engineSnapshot.preview.eligibleRevenue*100 : 0) : p.contribution } : p
      })
    : legacyBonusLedger
      ? results.map(p => ({
          ...p,
          totalIncentive: (Math.round(p.totalIncentive * 100) +
            Math.round((legacyBonusLedger[p.name]?.amount ?? 0) * 100)) / 100,
        }))
      : results
  const switchEngine = (choice: IncentiveEngineChoice) => {
    try {
      writeEnginePreferences({ ...readEnginePreferences(), engine: choice })
      setEngineChoice(choice)
    } catch (error) {
      notify({ level: 'error', title: 'Could not switch engine', messages: [
        error instanceof Error ? error.message : 'Invalid engine choice',
      ] })
    }
  }
  // Update calculations and local preferences as soon as a valid amount is entered.
  // Keep intermediate input (such as an empty field) editable without committing it.
  const updateDubaiBonus = (draft: string) => {
    setBonusDraft(draft)
    if (!/^\d+(?:\.\d{0,2})?$/.test(draft)) return
    const parsed = Number(draft)
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100000) return
    const value = Math.round(parsed * 100) / 100
    try {
      writeEnginePreferences({ ...readEnginePreferences(), bonusAed: value })
      setBonusAed(value)
    } catch (error) {
      notify({ level: 'error', title: 'Could not update Dubai It bonus', messages: [
        error instanceof Error ? error.message : 'Please enter a valid bonus.',
      ] })
    }
  }
  const normalizeDubaiBonus = () => setBonusDraft(String(bonusAed))
  const onEnginePreviewChange = useMemo(() =>
    (evidence: {engine: IncentiveEngineChoice; preview: EnginePreviewOutcome | null; counts: Record<string, number | null>; discountedCounts: Record<string, number | null>; bonusAed: number}) =>
      setEngineSnapshot({ key: snapshotKey, ...evidence }),
    [snapshotKey])
  const dubaiBonusQualifies = (engineReady && engineSnapshot?.preview?.ok)
    ? engineSnapshot.preview.rate > 0
    : (calculatedData?.teamAchievement ?? 0) >= 80
  const sortedResults = useMemo(() => [...displayResults].sort((a, b) => {
    const av = a[sortColumn] ?? (sortColumn === 'name' ? '' : 0)
    const bv = b[sortColumn] ?? (sortColumn === 'name' ? '' : 0)
    const m = sortDir === 'asc' ? 1 : -1
    return (av < bv ? -1 : av > bv ? 1 : 0) * m
  }), [displayResults, sortColumn, sortDir])

  // Name has no meaningful average. For every numeric sort, calculate the mean
  // from exactly the staff shown, and keep equal-to-average staff in the
  // at-or-above group (regardless of ascending or descending order).
  const divider = sortColumn === 'name'
    ? null
    : averageDivider(sortedResults, (person) => Number(person[sortColumn] ?? 0), sortDir)
  // Retain the original rank indices and the team-wide average even when
  // a center is hidden. Unassigned staff have no center toggle and stay visible.
  const centerMapping = loadStaffCenters()
  const centerRanking = visibleCenterRankings(
    sortedResults,
    centerVisibility,
    person => {
      const code = extractEmployeeCode(person.name)
      return code ? centerMapping[code] : null
    },
    divider?.index ?? null,
  )
  const averageLabel: Partial<Record<SortCol, string>> = {
    sales: 'Sales', totalIncentive: 'Total incentive', packages: 'Packages',
    clients: 'Converted Clients', workingDays: 'Days', avgPackagesPerDay: 'Packages/day',
    avgSalesPerDay: 'Sales/day', avgClientsPerDay: 'Clients/day',
    maxKpiClients: 'Max KPI converted clients', contribution: 'Revenue share',
    p1: 'P1', p2: 'P2',
  }
  const averageValue = divider ? (
    ['sales', 'totalIncentive', 'avgSalesPerDay', 'p1', 'p2'].includes(sortColumn)
      ? `AED ${formatCurrency(divider.average)}`
      : sortColumn === 'contribution'
        ? `${divider.average.toFixed(2)}%`
        : divider.average.toFixed(2)
  ) : ''
  const averageRow = divider && (
    <tr className="rank-average-divider">
      <td colSpan={hasDubaiItBonus ? 17 : 16}>
        <span>Average {averageLabel[sortColumn]}: <strong>{averageValue}</strong></span>
        <span className="rank-average-hint">
          {sortDir === 'desc' ? 'At or above average ↑  ·  Below average ↓' : 'Below average ↑  ·  At or above average ↓'}
        </span>
      </td>
    </tr>
  )

  const handleSort = (col: SortCol) => {
    if (sortColumn === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('desc') }
  }
  const si = (col: SortCol) => sortColumn === col ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''

  // Highlight the column the table is currently sorted by (header + body cells).
  const thHl = (col: SortCol, extra?: React.CSSProperties): React.CSSProperties =>
    sortColumn === col
      ? { ...TH, ...extra, color: 'var(--accent-primary)', background: 'color-mix(in srgb, var(--accent-primary) 16%, var(--bg-secondary))' }
      : { ...TH, ...extra }
  const tdHl = (col: SortCol, extra?: React.CSSProperties): React.CSSProperties =>
    sortColumn === col
      ? { ...TD, ...extra, background: 'color-mix(in srgb, var(--accent-primary) 10%, transparent)' }
      : { ...TD, ...extra }

  const nextTierInfo = nextBulkTierInfo(calculatedData, loadTiers())
  const centerStats = bulkCenterStats(
    results, calculatedData, loadStaffCenters(), CENTERS, extractEmployeeCode
  )

  const currentSheets=JSON.stringify(getSheetsForView().map(s=>s.sheetName))===JSON.stringify(calculatedData?.sheets)
  const exportReady=!!calculatedData && currentSheets && calculatedData.p1Split===p1Split &&
    (!target.trim() || Number(target)===calculatedData.target) &&
    calculatedData.excludedCount===excludedStaff.size && results.every(p=>!excludedStaff.has(p.name)) &&
    (engineChoice==='legacy'?(!selectedSheet||legacyBonusReady):engineReady)
  const getExportReport=()=>{
    if(!exportReady||!calculatedData)throw new Error('Calculate and verify the selected engine first')
    const byName=new Map(results.map(p=>[p.name,p]))
    const ordered=sortedResults.map(p=>byName.get(p.name)!)
    return buildSelectedEngineReport({engine:engineChoice,results:ordered,data:calculatedData,
      legacyBonuses:legacyBonusLedger,preview:activePreview,counts:dubaiCounts,bonusAed})
  }
  // Derive these cards from the same model as the PDF/XLSX summary.
  const reportSummary = exportReady ? getExportReport().summary : null
  const handleExportXLSX=async()=>{
    try {
      const report=getExportReport()
      const XLSX = await import('xlsx')
      const summaryRows: (string | number)[][] = [
        ['Team Incentives Report'], ['Period', report.period], ['Downloaded', report.downloadedAt], [], ['Summary'], ['Metric', 'Value'], ...report.summary,
      ]
      const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows)
      summarySheet['!cols'] = [{ wch: 34 }, { wch: 56 }]
      summarySheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }]
      const staffSheet = XLSX.utils.aoa_to_sheet([
        ['TEAM INCENTIVE REPORT', ...Array(Math.max(0, report.columns.length - 1)).fill('')],
        ['Period', report.period],
        ['Downloaded', report.downloadedAt],
        [],
        report.columns,
        ...report.rows,
        report.totals,
      ])
      staffSheet['!cols'] = report.columns.map((column, index) => ({ wch: index === 0 ? 30 : Math.max(14, Math.min(26, column.length + 3)) }))
      staffSheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: report.columns.length - 1 } }]
      staffSheet['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 4, c: 0 }, e: { r: report.rows.length + 4, c: report.columns.length - 1 } }) }
      staffSheet['!freeze'] = { xSplit: 1, ySplit: 5, topLeftCell: 'B6', activePane: 'bottomRight', state: 'frozen' }
      staffSheet['!pageSetup'] = { orientation: 'landscape', fitToWidth: 1, fitToHeight: 0 }
      staffSheet['!margins'] = { left: 0.25, right: 0.25, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 }
      
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary')
      XLSX.utils.book_append_sheet(workbook, staffSheet, 'Staff')
      XLSX.writeFile(workbook, report.filename + '.xlsx')
    }catch(error){
      notify({level:'error',title:'XLSX export blocked',messages:[error instanceof Error?error.message:'Could not export report']})
    }
  }
  const handleExportPDF=async()=>{
    try{await exportSelectedEnginePDF(getExportReport())}
    catch(error){notify({level:'error',title:'PDF export blocked',messages:[error instanceof Error?error.message:'Could not export report']})}
  }

  // Forecast the CURRENT month only. The parser's last populated daily-sales
  // column determines the cutoff (never assume the upload includes today).
  const projection = (() => {
    if (viewMode !== 'monthly' || !calculatedData) return null
    const sheets = getSheetsForView()
    if (sheets.length !== 1) return null
    const year = selectedYear.length === 2 ? 2000 + Number(selectedYear) : Number(selectedYear)
    const month = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].indexOf(selectedMonth) + 1
    return projectMonthlySales({
      sales: calculatedData.teamSales, target: calculatedData.target,
      year, month, lastReportedDay: sheets[0].lastReportedDay,
      now: new Date(),
    })
  })()

  const getViewTitle = () => {
    if (viewMode === 'monthly') {
      const nm: Record<string,string> = {Jan:'January',Feb:'February',Mar:'March',Apr:'April',May:'May',Jun:'June',Jul:'July',Aug:'August',Sep:'September',Oct:'October',Nov:'November',Dec:'December'}
      return `${nm[selectedMonth]??selectedMonth} 20${selectedYear}`
    }
    const t: Record<string,string> = {q1:'Q1 (Jan-Mar)',q2:'Q2 (Apr-Jun)',q3:'Q3 (Jul-Sep)',q4:'Q4 (Oct-Dec)',h1:'H1 (Jan-Jun)',h2:'H2 (Jul-Dec)',yearly:'Full Year',alltime:'All-Time'}
    return t[viewMode]??viewMode
  }

  return (
    <>
      {excelData.length > 0 && (
        <>
          <div className="form-grid" style={{marginTop:0}}>
            <div className="form-group">
              <label>Team Target (AED) <span style={{fontSize:'12px',color:'var(--text-muted)'}}>Auto or Manual</span></label>
              <input type="number" value={target} onChange={e=>setTarget(e.target.value)} placeholder={autoTarget>0?`Auto: ${autoTarget}`:'Auto-detected'} min="0" />
              {overrideActive && (
                <button type="button" className="bulk-warn-chip" style={{marginTop:'8px',marginBottom:0}}
                  onClick={() => notify({ level: 'warning', title: 'Using a manual target', messages: [overrideMessage()] })}>
                  ⚠ Using a manual target (not the sheet's) — details
                </button>
              )}
            </div>
            <div className="form-group">
              <label>Staff Count <span style={{fontSize:'12px',color:'var(--text-muted)'}}>Auto-detected</span></label>
              <input type="number" value={staffCount||''} disabled style={{background:'var(--bg-tertiary)'}} />
            </div>
          </div>

          <div className="slider-section">
            <div className="slider-header">
              <span className="slider-label">Pool Split Distribution</span>
              <div className="slider-values">
                <span className="slider-badge slider-badge-p1">P1: {p1Split}%</span>
                <span className="slider-badge slider-badge-p2">P2: {100-p1Split}%</span>
              </div>
            </div>
            <input type="range" min="0" max="100" value={p1Split} step="5" onChange={e=>setP1Split(Number(e.target.value))} />
            <div className="slider-ticks">
              <span>0/100</span><span>25/75</span><span>50/50</span><span>75/25</span><span>100/0</span>
            </div>
          </div>

          <button className="btn btn-primary btn-block" onClick={() => handleCalculate()}>
            <span>Calculate Team Incentives</span><span>→</span>
          </button>
        </>
      )}

      {results.length > 0 && calculatedData && (
        <>
        <div className="bulk-subtabs" role="tablist" aria-label="Bulk Calculator sections">
          <button type="button" role="tab" id="bulk-tab-calculator"
            aria-selected={bulkSubtab === 'calculator'} aria-controls="bulk-panel-calculator"
            onClick={() => setBulkSubtab('calculator')}>Calculator & Rankings</button>
          {betaUnlocked && (
            <button type="button" role="tab" id="bulk-tab-beta"
              aria-selected={bulkSubtab === 'beta'} aria-controls="bulk-panel-beta"
              onClick={() => setBulkSubtab('beta')}>Insights <span className="beta-label">BETA</span></button>
          )}
        </div>
        <div id="bulk-panel-calculator" role="tabpanel" aria-labelledby="bulk-tab-calculator"
          hidden={bulkSubtab !== 'calculator'} style={{marginTop:'18px'}}>

          {/* Title */}
          <div style={{display:'flex',alignItems:'center',padding:'16px',background:'var(--bg-tertiary)',borderRadius:'var(--radius-md)',marginBottom:'16px'}}>
            <span style={{fontSize:'18px',fontWeight:'600',color:'var(--text-primary)'}}>Team Incentives — {getViewTitle()}</span>
          </div>

          {/* Sheets */}
          <div style={{padding:'10px 16px',background:'var(--bg-tertiary)',border:'1px solid var(--border-color)',borderRadius:'var(--radius-sm)',marginBottom:'16px',fontSize:'13px',color:'var(--text-secondary)'}}>
            <strong style={{color:'var(--accent-primary)'}}>Sheets:</strong> {calculatedData.sheets.join(', ')}
          </div>

          {/* Exclusion banner */}
          {calculatedData.excludedCount > 0 && (
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 16px',background:'color-mix(in srgb, var(--warning) 10%, transparent)',border:'1px solid color-mix(in srgb, var(--warning) 40%, transparent)',borderRadius:'var(--radius-sm)',marginBottom:'16px',fontSize:'13px',color:'var(--warning)'}}>
              <span><strong>{calculatedData.excludedCount} staff excluded</strong> — incentives recalculated for remaining {calculatedData.staffCount}</span>
              <button onClick={clearExclusions} style={{background:'none',border:'1px solid var(--warning)',color:'var(--warning)',padding:'4px 10px',borderRadius:'var(--radius-sm)',cursor:'pointer',fontSize:'12px',fontWeight:'600'}}>Restore all</button>
            </div>
          )}

          {/* Stats — exact downloaded-report summary plus operational metrics. */}
          <div className="summary-stats" style={{marginBottom:'24px'}}>
            {reportSummary ? reportSummary.map(([label, value]) => {
              const isAed = label.endsWith('(AED)')
              const numericValue = Number(value)
              const displayValue = isAed && Number.isFinite(numericValue)
                ? 'AED ' + formatCurrency(numericValue) : value
              return <div className="stat-card" key={label}>
                <div className="stat-label">{label}</div>
                <div className="stat-value" style={{fontSize:'16px',overflowWrap:'anywhere'}}>{displayValue}</div>
              </div>
            }) : <>
              <div className="stat-card"><div className="stat-label">Achievement</div><div className="stat-value">{calculatedData.teamAchievement.toFixed(2)}<span className="stat-unit">%</span></div><div style={{display:'flex',alignItems:'center',gap:'10px',marginTop:'8px',flexWrap:'wrap'}}><div className="stat-value" style={{fontSize:'18px'}}>{calculatedData.tier.name}</div><div className="tier-badge" style={{background:`${calculatedData.tier.color}22`,color:calculatedData.tier.color,marginTop:0}}>{calculatedData.tier.rate}% rate</div></div></div>
              <div className="stat-card"><div className="stat-label">Total Pool</div><div className="stat-value" style={{fontSize:'18px'}}>{activePool==null?'Pending':'AED '+formatCurrency(activePool)}</div></div>
              <div className="stat-card"><div className="stat-label">Accounting Remainder</div><div className="stat-value" style={{fontSize:'18px'}}>{activeRemainder==null?'Pending':'AED '+formatCurrency(activeRemainder/100)}</div><div style={{fontSize:'12px',color:'var(--text-secondary)'}}>{activeRemainder==null?'Selected engine awaiting verification':activeRemainder>0?'Unallocated balance — within the incentive pool':'No rounding difference'}</div></div>
              {hasDubaiItBonus && <div className="stat-card"><div className="stat-label">Dubai IT Bonus Total</div><div className="stat-value" style={{fontSize:'18px'}}>AED {formatCurrency(activeBonusTotalFils / 100)}</div></div>}
              <div className="stat-card"><div className="stat-label">Active Staff</div><div className="stat-value">{calculatedData.staffCount}</div></div>
              <div className="stat-card"><div className="stat-label">Team Target</div><div className="stat-value" style={{fontSize:'16px'}}>AED {formatCurrency(calculatedData.target)}</div></div>
              <div className="stat-card"><div className="stat-label">Team Sales</div><div className="stat-value" style={{fontSize:'16px'}}>AED {formatCurrency(calculatedData.teamSales)}</div></div>
            </>}
            <div className="stat-card"><div className="stat-label">Avg Sales / Person</div><div className="stat-value" style={{fontSize:'16px'}}>AED {formatCurrency(calculatedData.avgSales)}</div></div>
            <div className="stat-card"><div className="stat-label">Total Packages</div><div className="stat-value" style={{fontSize:'18px'}}>{calculatedData.teamPackages.toLocaleString('en-US')}</div></div>
            <div className="stat-card"><div className="stat-label">Avg Packages / Person</div><div className="stat-value" style={{fontSize:'18px'}}>{calculatedData.avgPackages.toFixed(1)}</div></div>
            {calculatedData.teamClients > 0 && <div className="stat-card"><div className="stat-label">Total Clients</div><div className="stat-value" style={{fontSize:'18px'}}>{calculatedData.teamClients}</div></div>}
            <div className="stat-card"><div className="stat-label">Avg Clients / Person</div><div className="stat-value" style={{fontSize:'18px'}}>{calculatedData.avgClients.toFixed(1)}</div></div>
          </div>

          {/* Tier Ladder — between stats and table */}
          {nextTierInfo && (
            nextTierInfo.isMaxTier ? (
              <div style={{padding:'18px 20px',background:'color-mix(in srgb, var(--success) 8%, transparent)',border:'1px solid color-mix(in srgb, var(--success) 30%, transparent)',borderRadius:'var(--radius-md)',marginBottom:'24px'}}>
                <div style={{fontSize:'11px',fontWeight:'700',color:'var(--success)',marginBottom:'8px',textTransform:'uppercase',letterSpacing:'0.08em'}}>Tier Ladder</div>
                <div style={{fontSize:'20px',fontWeight:'700',color:'var(--success)',fontFamily:"'JetBrains Mono',monospace",marginBottom:'6px'}}>+ AED {formatCurrency(nextTierInfo.extraIncentive)}</div>
                <div style={{fontSize:'13px',color:'var(--text-secondary)',lineHeight:'1.6'}}>
                  Maximum tier reached. Team at <strong>{calculatedData.teamAchievement.toFixed(2)}%</strong> — earning <strong>AED {formatCurrency(nextTierInfo.extraIncentive)}</strong> above the {nextTierInfo.thresholdPercentage}% threshold. Every extra sale keeps growing the pool at {nextTierInfo.currentRate}%.
                </div>
              </div>
            ) : (
              <div style={{padding:'18px 20px',background:'var(--bg-tertiary)',border:'1px solid var(--border-color)',borderRadius:'var(--radius-md)',marginBottom:'24px'}}>
                <div style={{fontSize:'11px',fontWeight:'700',color:'var(--text-muted)',marginBottom:'8px',textTransform:'uppercase',letterSpacing:'0.08em'}}>Tier Ladder — Next: {nextTierInfo.nextTierName} ({nextTierInfo.nextTierRate}%)</div>
                <div style={{fontSize:'20px',fontWeight:'700',color:'var(--accent-primary)',fontFamily:"'JetBrains Mono',monospace",marginBottom:'6px'}}>AED {formatCurrency(nextTierInfo.deficit)} needed</div>
                <div style={{fontSize:'13px',color:'var(--text-secondary)',lineHeight:'1.6',marginBottom:'10px'}}>
                  Reach <strong>AED {formatCurrency(nextTierInfo.requiredSales)}</strong> ({nextTierInfo.requiredPercentage}% of target) to unlock {nextTierInfo.nextTierName} at {nextTierInfo.nextTierRate}% rate.
                </div>
                <div style={{height:'6px',background:'var(--border-color)',borderRadius:'3px',overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${Math.min((calculatedData.teamSales/nextTierInfo.requiredSales)*100,100)}%`,background:'var(--accent-primary)',borderRadius:'3px',transition:'width 0.4s ease'}} />
                </div>
                <div style={{fontSize:'11px',color:'var(--text-muted)',marginTop:'4px',textAlign:'right'}}>
                  {((calculatedData.teamSales/nextTierInfo.requiredSales)*100).toFixed(1)}% of the way there
                </div>
              </div>
            )
          )}

          {/* Projection remains visible even after the maximum tier is reached. */}
          {projection && (
            <section className="bulk-projection" aria-label="Projected sales achievement">
              <div className="bulk-projection-heading">
                <strong>Projected target achievement</strong>
                <span>As of {projection.cutoff} {selectedMonth} {selectedYear.length === 2 ? '20' + selectedYear : selectedYear}</span>
              </div>
              <div className="bulk-projection-stats">
                <div><span>Achieved as of reporting date</span><strong>{projection.currentPercent.toFixed(1)}%</strong></div>
                <div><span>Projected month-end (future sales −6.6%)</span><strong>{projection.projectedPercent.toFixed(1)}%</strong></div>
                {projection.targetReached ? (
                  <div className="bulk-target-achieved-card" role="status" aria-label="100% target achieved — Nailed it!">
                    <img src={NAILED_IT_GIF} alt="Nailed it!" loading="eager" />
                    <span className="bulk-target-achieved-reduced-motion">100% target achieved</span>
                  </div>
                ) : (
                  <div><span>Estimated 100% target date</span><strong>{
                    projection.dailySales === 0 ? 'No sales pace yet'
                      : projection.targetDay
                        ? `${projection.targetDay} ${selectedMonth}`
                        : 'Not at current pace'
                  }</strong></div>
                )}
              </div>
              <div className="bulk-projection-chart">
                <div className="bulk-projection-bar">
                  <div className="bulk-projection-actual" style={{
                    width: `${Math.min(100, projection.currentPercent / projection.scaleMax * 100)}%`,
                  }} />
                  <div className="bulk-projection-forecast" style={{
                    left: `${Math.min(100, projection.currentPercent / projection.scaleMax * 100)}%`,
                    width: `${Math.max(0, (projection.projectedPercent - projection.currentPercent) / projection.scaleMax * 100)}%`,
                  }} />
                  <div className="bulk-projection-target" style={{ left: `${100 / projection.scaleMax * 100}%` }}>
                    <span>100% target</span>
                  </div>
                  <span className="bulk-projection-today" style={{
                    left: `${Math.min(100, projection.currentPercent / projection.scaleMax * 100)}%`,
                  }}>{projection.cutoff === new Date().getDate() ? "Today" : "Reported"}</span>
                </div>
                <div className="bulk-projection-axis"><span>0%</span><span>{projection.scaleMax}%</span></div>
                <div className="bulk-projection-legend">
                  <span><i className="bulk-projection-key-actual" />Actual · AED {formatCurrency(calculatedData.teamSales)}</span>
                  <span><i className="bulk-projection-key-forecast" />Projected total · AED {formatCurrency(projection.projectedSales)}</span>
                </div>
              </div>
              <p className="bulk-projection-note">
                Actual through the latest recorded sales day ({projection.cutoff} {selectedMonth}), not necessarily today.
                Projection uses the recorded calendar-day pace (AED {formatCurrency(projection.dailySales)}/day) and reduces only expected remaining sales by 6.6%. Recorded sales are never reduced; at month-end the projection equals actual sales.
              </p>
            </section>
          )}

          {/* Center-wise Stats — just below the tier ladder */}
          {centerStats && (
            <div style={{marginBottom:'24px'}}>
              <div style={{fontSize:'11px',fontWeight:'700',color:'var(--text-muted)',marginBottom:'10px',textTransform:'uppercase',letterSpacing:'0.08em'}}>Center-wise Stats</div>
              <p className="center-ranking-help">Turn centers on or off to filter staff shown in the rank table. Rankings, averages, sales and incentives stay unchanged.</p>
              <div className="summary-stats" style={{marginBottom:centerStats.unassigned>0?'8px':0}}>
                {centerStats.rows.map(row => (
                  <div key={row.key} className="stat-card">
                    <div className="center-stats-heading">
                      <div className="stat-label">{row.label}</div>
                      <button type="button" role="switch" className="center-ranking-toggle"
                        aria-checked={centerVisibility[row.key] !== false}
                        aria-label={`Show ${row.label} staff in rankings`}
                        title={`Show/hide ${row.label} staff in rank table`}
                        onClick={() => toggleCenterVisibility(row.key)}>
                        <span className="center-ranking-toggle-track"><span className="center-ranking-toggle-thumb" /></span>
                        <span>{centerVisibility[row.key] !== false ? 'ON' : 'OFF'}</span>
                      </button>
                    </div>
                    <div style={{display:'flex',flexDirection:'column',gap:'6px'}}>
                      <div style={{fontSize:'13px',color:'var(--text-secondary)'}}>Sales: <strong style={{color:'var(--text-primary)',fontFamily:"'JetBrains Mono', monospace"}}>AED {formatCurrency(row.sales)}</strong></div>
                      <div style={{fontSize:'13px',color:'var(--text-secondary)'}}>Packages: <strong style={{color:'var(--text-primary)',fontFamily:"'JetBrains Mono', monospace"}}>{row.packages}</strong></div>
                      <div style={{fontSize:'13px',color:'var(--text-secondary)'}}>Clients: <strong style={{color:'var(--text-primary)',fontFamily:"'JetBrains Mono', monospace"}}>{row.clients}</strong></div>
                      <div style={{fontSize:'13px',color:'var(--text-secondary)'}}>Revenue %: <strong style={{color:'var(--accent-primary)',fontFamily:"'JetBrains Mono', monospace"}}>{row.revenuePct.toFixed(2)}%</strong></div>
                    </div>
                  </div>
                ))}
              </div>
              {centerStats.unassigned > 0 && (
                <div style={{fontSize:'12px',color:'var(--warning)'}}>
                  {centerStats.unassigned} staff not mapped to a center — update STAFF_CENTERS in lib/config.ts
                </div>
              )}
            </div>
          )}

          {/* Both policies use the same parsed workbook evidence. Never modify official Legacy payout rows. */}
          {viewMode === 'monthly' && getSheetsForView().length === 1 && (
            <DubaiItComparisonPanel
              sheet={getSheetsForView()[0]}
              workbookSheets={excelData}
              results={results}
              calculation={calculatedData}
              selectedEngine={engineChoice}
              bonusAed={bonusAed}
              onPreviewChange={onEnginePreviewChange}
            />
          )}

          {/* Matching controls share the same sizing and typography. On narrow
              screens they wrap without stretching either field unexpectedly. */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',gap:'14px',alignItems:'end',marginBottom:'12px'}}>
            <div className="form-group" style={{marginBottom:0,minWidth:0}}>
              <label htmlFor="bulk-incentive-engine" style={{fontSize:'11px',fontWeight:700,textTransform:'uppercase',letterSpacing:'0.5px',color:'var(--text-muted)'}}>Ranking calculation engine</label>
              <select id="bulk-incentive-engine" value={engineChoice}
                style={{width:'100%',padding:'12px 16px',fontSize:'14px',fontWeight:600,
                  color:'var(--text-primary)',background:'var(--bg-secondary)',
                  border:'1px solid var(--border-color)',borderRadius:'var(--radius-md)',
                  cursor:'pointer',transition:'var(--transition-base)',outline:'none'}}
                onFocus={e=>{e.currentTarget.style.borderColor='var(--accent-primary)'}}
                onBlur={e=>{e.currentTarget.style.borderColor='var(--border-color)'}}
                onChange={e => switchEngine(e.target.value as IncentiveEngineChoice)}>
                <option value="legacy">Legacy Engine</option>
                <option value="scrooge">Scrooge Engine</option>
              </select>
            </div>
            <div className="form-group" style={{marginBottom:0,minWidth:0}}>
              <label htmlFor="bulk-dubai-it-bonus">Dubai It bonus (AED/package)</label>
              <input id="bulk-dubai-it-bonus" type="number" min="0" max="100000" step="0.01"
                style={{width:'100%',height:'48px',font:'inherit'}}
                value={bonusDraft} onChange={e => updateDubaiBonus(e.target.value)}
                onBlur={normalizeDubaiBonus}
                aria-describedby="bulk-dubai-it-bonus-help"/>
            </div>
          </div>
          <p id="bulk-dubai-it-bonus-help" style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'12px'}}>
            Bonus updates automatically when a valid amount is entered.
          </p>
          {engineChoice !== 'legacy' && !engineReady && (
            <p role="status" style={{fontSize:13,color:'var(--warning)',marginBottom:12}}>
              {'Scrooge'} ranking unavailable for this period or pending Dubai It / eligibility verification.
              The Legacy ranking remains visible; no Scrooge figures are substituted.
            </p>
          )}
          {engineReady && <p role="status" style={{fontSize:13,color:'var(--text-secondary)',marginBottom:12}}>
            Showing Scrooge payouts (including Dubai It bonus). PDF and XLSX use the selected engine. Total Pool and Accounting Remainder above reflect this engine; center metrics remain Legacy-based.
          </p>}
          {engineChoice === 'legacy' && selectedSheet && !legacyBonusReady && (
            <p role="status" style={{fontSize:12,color:'var(--warning)',marginBottom:8}}>
              Dubai It package verification is pending. Legacy P1/P2 remains visible, but bonus-inclusive totals and exports are unavailable until all counts are verified.
            </p>
          )}
          {/* Table — frozen header, horizontal + vertical scroll */}
          <div className="center-rank-summary" role="status">Showing {centerRanking.rows.length} of {sortedResults.length} ranked staff — {engineReady ? 'Scrooge' : 'Legacy'} ranking. Rankings are recalculated for the selected payout view.</div>
          <div className="rank-table-scroll" style={{overflow:'auto',maxHeight:'520px',marginBottom:'24px'}}>
              <table style={{width:'100%',borderCollapse:'separate',borderSpacing:0,minWidth:'1650px'}}>
                <thead>
                  <tr>
                    <th className="rank-freeze-rank" style={{...TH,width:'70px',minWidth:'70px',maxWidth:'70px'}}>Rank</th>
                    <th className="rank-freeze-name" style={thHl('name',{width:'240px',minWidth:'240px',maxWidth:'240px'})} onClick={()=>handleSort('name')}>Name{si('name')}</th>
                    <th style={thHl('totalIncentive')} onClick={()=>handleSort('totalIncentive')}>{engineReady || legacyBonusReady ? 'Total incl. bonus' : 'Total'}{si('totalIncentive')}</th>
                    <th style={thHl('packages')} onClick={()=>handleSort('packages')}>Packages{si('packages')}</th>
                    <th style={thHl('clients')} onClick={()=>handleSort('clients')}>Converted Clients{si('clients')}</th>
                    <th style={thHl('sales')} onClick={()=>handleSort('sales')}>Sales{si('sales')}</th>
                    <th style={thHl('workingDays',{fontSize:'11px'})} onClick={()=>handleSort('workingDays')}>Days{si('workingDays')}</th>
                    <th style={thHl('avgPackagesPerDay',{fontSize:'11px'})} onClick={()=>handleSort('avgPackagesPerDay')}>Pkg/Day{si('avgPackagesPerDay')}</th>
                    <th style={thHl('avgSalesPerDay',{fontSize:'11px'})} onClick={()=>handleSort('avgSalesPerDay')}>Sales/Day{si('avgSalesPerDay')}</th>
                    <th style={thHl('avgClientsPerDay',{fontSize:'11px'})} onClick={()=>handleSort('avgClientsPerDay')}>Converted Clients/Day{si('avgClientsPerDay')}</th>
                    <th style={thHl('maxKpiClients',{fontSize:'11px'})} onClick={()=>handleSort('maxKpiClients')}>Max KPI Converted Clients{si('maxKpiClients')}</th>
                    <th style={thHl('contribution')} onClick={()=>handleSort('contribution')}>Revenue Share %{si('contribution')}</th>
                    <th style={{...TH,cursor:'default'}} title={engineChoice === 'legacy' && isOctober2026 ? 'Full-price + discounted Dubai It packages' : 'Full-price Dubai It packages'}>Dubai It{engineChoice === 'legacy' && isOctober2026 ? ' (Full+Discounted)' : ''}</th>
                    <th style={thHl('p1')} onClick={()=>handleSort('p1')}>P1{si('p1')}</th>
                    <th style={thHl('p2')} onClick={()=>handleSort('p2')}>P2{si('p2')}</th>
                    {hasDubaiItBonus && <th style={{...TH,cursor:'default'}}>Dubai It Bonus (AED)</th>}
                    <th style={{...TH,width:'46px',textAlign:'center',cursor:'default'}}>Excl.</th>
                  </tr>
                </thead>
                <tbody>
                  {centerRanking.rows.map(({ person, rank }, i) => {
                    const isTop3 = rank <= 3
                    const nc     = isTop3 ? 'var(--accent-primary)' : 'var(--text-secondary)'
                    return (
                      <Fragment key={person.name}>
                        {centerRanking.dividerIndex === i && averageRow}
                      <tr style={{borderBottom:'1px solid var(--border-color)',background:isTop3?'var(--accent-soft)':undefined}}>
                        <td className="rank-freeze-rank" style={{...TD,width:'70px',minWidth:'70px',maxWidth:'70px',fontWeight:isTop3?'700':'normal',color:nc,fontFamily:"'JetBrains Mono', monospace"}}>#{rank}</td>
                        <td className="rank-freeze-name" title={person.name} style={tdHl('name',{width:'240px',minWidth:'240px',maxWidth:'240px',fontWeight:isTop3?'700':'normal',color:nc})}>{person.name}<CenterBadge name={person.name} /></td>
                        <td style={tdHl('totalIncentive',{fontWeight:'600',color:isTop3?'var(--accent-primary)':'var(--success)'})}>AED {formattedPayout(person).total}</td>
                        <td style={tdHl('packages')}>{person.packages}</td>
                        <td style={tdHl('clients')}>{person.clients??'-'}</td>
                        <td style={tdHl('sales')}>AED {formatCurrency(person.sales)}</td>
                        <td style={tdHl('workingDays',{color:'var(--text-muted)'})}>{person.workingDays}</td>
                        <td style={tdHl('avgPackagesPerDay')}>{person.avgPackagesPerDay.toFixed(2)}</td>
                        <td style={tdHl('avgSalesPerDay')}>{formatCurrency(person.avgSalesPerDay)}</td>
                        <td style={tdHl('avgClientsPerDay')}>{person.clients ? person.avgClientsPerDay.toFixed(2) : '-'}</td>
                        <td style={tdHl('maxKpiClients')}>{person.clients ? person.maxKpiClients : '-'}</td>
                        <td style={tdHl('contribution')}>{person.contribution.toFixed(2)}%</td>
                        <td style={TD}>{!dubaiCounts ? '—' : formatDubaiItCount(dubaiCounts[person.name], discountedCounts?.[person.name], engineChoice === 'legacy' && isOctober2026)}</td>
                        <td style={tdHl('p1')}>AED {formattedPayout(person).p1}</td>
                        <td style={tdHl('p2')}>AED {formattedPayout(person).p2}</td>
                        {hasDubaiItBonus && <td style={TD}>{!dubaiCounts ? '—' : dubaiCounts[person.name] == null ? 'Pending' : `AED ${formatCurrency(engineChoice === 'legacy' && isOctober2026 ? (dubaiBonusQualifies ? (dubaiCounts[person.name] ?? 0) * dubaiBonusRate : 0) + (discountedCounts?.[person.name] ?? 0) * 500 : dubaiBonusQualifies ? (dubaiCounts[person.name] ?? 0) * dubaiBonusRate : 0)}`}</td>}
                        <td style={{...TD,textAlign:'center',padding:'10px 6px'}}>
                          <button
                            onClick={()=>toggleExclude(person.name)}
                            title={`Exclude ${person.name} and recalculate`}
                             aria-label={`Exclude ${person.name} and recalculate`}
                            style={{background:'none',border:'1px solid var(--border-color)',color:'var(--text-muted)',width:'24px',height:'24px',borderRadius:'50%',cursor:'pointer',fontSize:'15px',lineHeight:'1',display:'inline-flex',alignItems:'center',justifyContent:'center',transition:'var(--transition-base)'}}
                            onMouseEnter={e=>{const b=e.currentTarget;b.style.borderColor='var(--error)';b.style.color='var(--error)'}}
                            onMouseLeave={e=>{const b=e.currentTarget;b.style.borderColor='var(--border-color)';b.style.color='var(--text-muted)'}}
                          >×</button>
                        </td>
                      </tr>
                      </Fragment>
                    )
                  })}
                  {centerRanking.dividerIndex === centerRanking.rows.length && averageRow}
                </tbody>
              </table>
          </div>

          {/* Export */}
          <div style={{display:'flex',gap:'12px'}}>
            <button className="btn btn-secondary" disabled={!exportReady} onClick={handleExportXLSX}><><DownloadIcon />Download XLSX</></button>

            <button className="btn btn-secondary" disabled={!exportReady} onClick={handleExportPDF}><><DownloadIcon />Download PDF</></button>
          </div>
        </div>
        {betaUnlocked && bulkSubtab === 'beta' && (
          <div id="bulk-panel-beta" role="tabpanel" aria-labelledby="bulk-tab-beta">
            <div className="beta-exit"><button type="button" onClick={onHideBeta}>Hide Beta Insights</button></div>
            <BulkInsightsBeta
              excelData={excelData}
              viewMode={viewMode}
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
              customStartDate={customStartDate}
              customEndDate={customEndDate}
              excludedNames={excludedStaff}
              teamTarget={calculatedData.target}
              p1Split={p1Split}
            />
          </div>
        )}
        </>
      )}
    </>
  )
}

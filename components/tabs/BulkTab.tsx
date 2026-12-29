'use client'
import { useState, useEffect, useRef, type ReactNode } from 'react'
import { parseExcelFile, pickDefaultMonth, type ExcelData } from '@/lib/excelUtils'
import { BulkResultsView } from './BulkResultsView'
import { BarChartIcon, UploadIcon } from '@/components/icons'
import { getFresh, setFresh, clearFresh, setBulkTestDataPersistent } from '@/lib/storage'
import { notify } from '@/lib/notify'
import { scopeUploadWarnings } from '@/lib/uploadWarningScope'

type ViewMode = 'monthly' | 'q1' | 'q2' | 'q3' | 'q4' | 'h1' | 'h2' | 'yearly' | 'alltime'

const SHORT_MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const getCurrentMonthShort = () => SHORT_MONTHS[new Date().getMonth()]
const getCurrentYearShort  = () => String(new Date().getFullYear()).slice(-2)

// Persists the shared upload + view selection so switching tabs (which
// unmounts this component) doesn't lose the uploaded workbook.
const STORAGE_KEY = 'sic_bulk_upload'

interface PersistedUpload {
  excelData: ExcelData[]
  viewMode: ViewMode
  selectedMonth: string
  selectedYear: string
}

function loadPersistedUpload(): Partial<PersistedUpload> {
  if (typeof window === 'undefined') return {}
  try {
    const stored = getFresh('local', STORAGE_KEY)
    return stored ? JSON.parse(stored) : {}
  } catch {
    return {}
  }
}

export function BulkTab({ modeSwitch }: { modeSwitch?: ReactNode }) {
  // SSR-safe defaults — localStorage isn't available during the server
  // render, so starting from it here would make the client's first render
  // diverge from the server's and trigger a hydration mismatch. The actual
  // persisted values are applied after mount instead (see below), which
  // matters now that this is the default/first-rendered tab.
  const [viewMode, setViewMode] = useState<ViewMode>('monthly')
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthShort())
  const [selectedYear, setSelectedYear] = useState(getCurrentYearShort())
  const [excelData, setExcelData] = useState<ExcelData[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [parseWarnings, setParseWarnings] = useState<string[]>([])

  const WARN_TITLE = (n: number) => `${n} data issue${n === 1 ? '' : 's'} in this upload`
  const showWarnings = (warns: string[]) =>
    notify({
      level: 'warning',
      title: WARN_TITLE(warns.length),
      messages: [
        "The file still loaded, but these need attention — any unreadable figure was counted as 0. Fix them in the Sales Tracker and re-upload.",
        ...warns,
      ],
    })
  const [availableYears, setAvailableYears] = useState<string[]>([])
  const [hasHydrated, setHasHydrated] = useState(false)
  // Discreet five-tap entry for experimental insights. This only obscures the
  // entry point; it is not authentication and cannot restrict source access.
  const [betaUnlocked, setBetaUnlocked] = useState(false)
  const headingTaps = useRef({ count: 0, last: 0 })
  const onHeadingTap = () => {
    const now = Date.now()
    const previous = headingTaps.current
    const count = now - previous.last < 950 ? previous.count + 1 : 1
    headingTaps.current = { count, last: now }
    if (count >= 5) {
      setBetaUnlocked(true)
      headingTaps.current = { count: 0, last: 0 }
    }
  }

  // Apply whatever was persisted from a previous session, once, after mount.
  useEffect(() => {
    const persisted = loadPersistedUpload()
    if (persisted.excelData !== undefined) setExcelData(persisted.excelData)
    if (persisted.viewMode !== undefined) setViewMode(persisted.viewMode)
    if (persisted.selectedMonth !== undefined) setSelectedMonth(persisted.selectedMonth)
    if (persisted.selectedYear !== undefined) setSelectedYear(persisted.selectedYear)
    setHasHydrated(true)
  }, [])

  // Persist shared upload state so it survives a tab switch/remount. Skipped
  // until the hydrate effect above has run, so it doesn't overwrite saved
  // data with the SSR-safe defaults before they've been applied.
  useEffect(() => {
    if (!hasHydrated || typeof window === 'undefined') return
    if (excelData.length === 0) return clearFresh('local', STORAGE_KEY)
    setFresh('local', STORAGE_KEY, JSON.stringify({ excelData, viewMode, selectedMonth, selectedYear }))
  }, [hasHydrated, excelData, viewMode, selectedMonth, selectedYear])

  // Extract available years from excelData
  useEffect(() => {
    if (excelData.length > 0) {
      const years = new Set<string>()
      excelData.forEach(sheet => {
        const match = sheet.sheetName.match(/\d{2}$/)
        if (match) years.add(match[0])
      })
      // Keep the currently selected year selectable even if no sheet matches it yet
      // (e.g. auto-selected current year on upload before that sheet exists).
      if (selectedYear) years.add(selectedYear)
      const yearList = Array.from(years).sort()
      setAvailableYears(yearList)
      if (yearList.length > 0 && !selectedYear) {
        setSelectedYear(yearList[yearList.length - 1])
      }
    }
  }, [excelData])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0]
    if (!uploadedFile) return

    // Reject oversized files before parsing, so a huge/malicious upload can't
    // freeze the browser. Real sales trackers are well under a few MB.
    const MAX_UPLOAD_BYTES = 20 * 1024 * 1024
    if (uploadedFile.size > MAX_UPLOAD_BYTES) {
      e.target.value = ''
      notify({
        level: 'error',
        title: 'File too large',
        messages: [`That file is ${(uploadedFile.size / 1024 / 1024).toFixed(1)} MB. Please upload a sales tracker under 20 MB.`],
      })
      return
    }

    setIsProcessing(true)

    try {
      const data = await parseExcelFile(uploadedFile)
      // The user's explicit test upload is retained on this browser (including
      // its computed report) until they clear it. No workbook is sent to a server.
      setBulkTestDataPersistent(true)
      setExcelData(data)
      // Surface data-quality warnings (broken "#REF!" totals, a missing TARGET)
      // in the app-wide popup — a flat banner gets ignored. The file still loads.
      const warns = data.flatMap((d) => d.warnings ?? [])
      setParseWarnings(warns)
      // Historical issues remain reviewable but do not interrupt current work.
      const { recent } = scopeUploadWarnings(data)
      if (recent.length > 0) showWarnings(recent)
      // Auto-select the current month/year on every fresh upload, falling
      // back to the previous month if the current one has no usable data.
      // Results then calculate automatically (see BulkResultsView).
      setViewMode('monthly')
      const novemberTestSheet = data.find(sheet => /^Nov\\s*26$/i.test(sheet.sheetName.trim()))
      const { month, year } = novemberTestSheet ? { month: 'Nov', year: '26' } : pickDefaultMonth(data)
      setSelectedMonth(month)
      setSelectedYear(year)
    } catch (error) {
      console.error('Error parsing Excel:', error)
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      notify({ level: 'error', title: 'Could not read the file', messages: [errorMsg] })
    } finally {
      setIsProcessing(false)
    }
  }

  const clearTestWorkbook = () => {
    if (!window.confirm('Clear the saved test workbook and its calculated report from this browser?')) return
    clearFresh('local', STORAGE_KEY)
    clearFresh('local', 'sic_bulk_results')
    setBulkTestDataPersistent(false)
    setExcelData([])
    setParseWarnings([])
    setAvailableYears([])
  }

  return (
    <section className="card km-live-bulk-card">
      {modeSwitch}

      <div className="card-header">
        <h2 className="card-title"><BarChartIcon className="icon-lg" /><button type="button" className="bulk-stealth-heading" onClick={onHeadingTap}>Bulk Calculations</button></h2>
        <div className="card-description">Upload your Excel file to calculate bulk incentives for the whole team</div>
      </div>

      {/* Shared workbook upload — redesigned presentation, original parser retained. */}
      <section className="km-upload-panel km-live-upload-panel" aria-label="Workbook upload">
        <div className="km-upload-top">
          <span className="km-upload-icon"><UploadIcon /></span>
          <div className="km-upload-copy">
            <h3>Upload sales workbook <span>SHARED INPUT</span></h3>
            <p>{excelData.length > 0 ? `${excelData.length} worksheet(s) loaded and ready for reporting` : 'Choose the monthly Sales Tracker workbook to calculate incentives for your team.'}</p>
          </div>
          <label className="file-input-btn km-file-button" aria-disabled={isProcessing}>
            {isProcessing ? 'Processing…' : excelData.length > 0 ? 'Replace workbook' : 'Choose Excel file'}
            <input type="file" accept=".xlsx,.xls" onChange={handleFileUpload} disabled={isProcessing} />
          </label>
        </div>
        <div className="km-upload-drop">
          <span className="km-upload-cloud">⇧</span>
          <div><b>{isProcessing ? 'Reading workbook…' : excelData.length > 0 ? 'Workbook loaded successfully' : 'Excel workbook (.xlsx or .xls)'}</b><small>{isProcessing ? 'Please keep this tab open while the file is processed.' : excelData.length > 0 ? 'Saved in this browser until you clear it. The workbook is not sent to a server.' : 'Your file is processed locally in this browser. It is not uploaded to a server.'}</small></div>
          <span className="km-file-state">{isProcessing ? 'WORKING' : excelData.length > 0 ? 'SAVED HERE' : 'LOCAL ONLY'}</span>
        </div>
        {excelData.length > 0 && <div className="km-upload-persist-row"><span>Local test copy · retained until manually cleared</span><button type="button" onClick={clearTestWorkbook}>Clear workbook</button></div>}
        <div className="km-upload-help">
          <div><b>How to get the .xlsx file</b><ol><li>Open the Sales Tracker spreadsheet.</li><li>Open <b>File</b> and choose <b>Create a copy</b>.</li><li>Choose <b>Download a copy</b>.</li><li>Select the downloaded workbook above.</li></ol></div>
          <div className="km-upload-note"><span>◈</span><p><b>Privacy note</b><br/>Workbook parsing and incentive calculations stay on this device. Uploading a file does not send it to Kleon or a remote service.</p></div>
        </div>
      </section>

      {/* Compact reopener — the popup fires on upload; this brings it back after
          dismissal so the issues aren't lost. */}
      {parseWarnings.length > 0 && (
        <button type="button" className="bulk-warn-chip" onClick={() => showWarnings(parseWarnings)}>
          ⚠ {parseWarnings.length} data issue{parseWarnings.length === 1 ? '' : 's'} in this upload — review
        </button>
      )}

      {/* View Controls - Modern Dropdowns */}
      {excelData.length > 0 && (
        <>
          {/* View Selectors - Above Tabs */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: viewMode === 'monthly' ? '1fr 1fr 1fr' : viewMode === 'alltime' ? '1fr' : '1fr 1fr',
            gap: '12px',
            marginBottom: '16px',
            padding: '16px',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)'
          }}>
            {/* VIEW MODE */}
            <div style={{display: 'flex', flexDirection: 'column', gap: '8px'}}>
              <label style={{
                fontSize: '11px',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                color: 'var(--text-muted)'
              }}>
                VIEW MODE
              </label>
              <select
                value={viewMode}
                onChange={(e) => setViewMode(e.target.value as ViewMode)}
                style={{
                  padding: '12px 16px',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: 'var(--text-primary)',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  transition: 'var(--transition-base)',
                  outline: 'none'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent-primary)'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-color)'
                }}
              >
                <option value="monthly">Monthly</option>
                <option value="q1">Q1 (Jan-Mar)</option>
                <option value="q2">Q2 (Apr-Jun)</option>
                <option value="q3">Q3 (Jul-Sep)</option>
                <option value="q4">Q4 (Oct-Dec)</option>
                <option value="h1">H1 (Jan-Jun)</option>
                <option value="h2">H2 (Jul-Dec)</option>
                <option value="yearly">Yearly</option>
                <option value="alltime">All-Time</option>
              </select>
            </div>

            {/* MONTH (only for monthly view) */}
            {viewMode === 'monthly' && (
              <div style={{display: 'flex', flexDirection: 'column', gap: '8px'}}>
                <label style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  color: 'var(--text-muted)'
                }}>
                  MONTH
                </label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  style={{
                    padding: '12px 16px',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: 'var(--text-primary)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    transition: 'var(--transition-base)',
                    outline: 'none'
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = 'var(--accent-primary)'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-color)'
                  }}
                >
                  <option value="Jan">January</option>
                  <option value="Feb">February</option>
                  <option value="Mar">March</option>
                  <option value="Apr">April</option>
                  <option value="May">May</option>
                  <option value="Jun">June</option>
                  <option value="Jul">July</option>
                  <option value="Aug">August</option>
                  <option value="Sep">September</option>
                  <option value="Oct">October</option>
                  <option value="Nov">November</option>
                  <option value="Dec">December</option>
                </select>
              </div>
            )}

            {/* YEAR (all modes except alltime) */}
            {viewMode !== 'alltime' && (
              <div style={{display: 'flex', flexDirection: 'column', gap: '8px'}}>
                <label style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  color: 'var(--text-muted)'
                }}>
                  YEAR
                </label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  style={{
                    padding: '12px 16px',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: 'var(--text-primary)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    transition: 'var(--transition-base)',
                    outline: 'none'
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = 'var(--accent-primary)'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-color)'
                  }}
                >
                  {availableYears.map(year => (
                    <option key={year} value={year}>20{year}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <BulkResultsView
            excelData={excelData}
            viewMode={viewMode}
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
            betaUnlocked={betaUnlocked}
            onHideBeta={() => setBetaUnlocked(false)}
          />
        </>
      )}

      {/* Empty state remains factual until a workbook is selected. */}
      {excelData.length === 0 && !isProcessing && (
        <div className="km-empty-report-state">
          <span>▤</span>
          <div><b>Your report will appear here</b><p>After selecting a workbook, choose a reporting period. Kleon will calculate the report using the selected incentive engine.</p></div>
        </div>
      )}
    </section>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import { BulkTab } from '@/components/tabs/BulkTab'
import { IndividualTab } from '@/components/tabs/IndividualTab'
import { SaleAssistantTab } from '@/components/tabs/SaleAssistantTab'
import { SettingsTab } from '@/components/tabs/SettingsTab'
import { AboutTab } from '@/components/tabs/AboutTab'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Robot } from '@/components/Robot'
import { DataExpiryTimer } from '@/components/DataExpiryTimer'
import { MessageModal } from '@/components/MessageModal'
import { getFresh, purgeExpiredData } from '@/lib/storage'
import { type ExcelData, extractEmployeeCode } from '@/lib/excelUtils'
import { bulkCenterStats, type CenterPerformanceRow } from '@/lib/bulkPresentation'
import { type BulkCalculatedData, type BulkResult } from '@/lib/bulkCalculation'
import { getTier, loadStaffCenters, loadTiers } from '@/lib/utils'
import { APP_VERSION, BETA_VERSION, DEFAULT_THEME, DEFAULT_ROBOT_ENABLED, CENTERS } from '@/lib/config'
import { MoonIcon, SunIcon, SparklesIcon, SettingsIcon } from '@/components/icons'
import './concept2.css'
import './sale-assistant-beta8.css'

type Screen = 'overview' | 'incentives' | 'assistant' | 'settings' | 'about'
type CalcMode = 'bulk' | 'individual'
type OverviewDashboard = { data: BulkCalculatedData; sheets: ExcelData[]; centers: CenterPerformanceRow[]; unassigned: number }

const navigation: { id: Screen; label: string; icon: string; group: string }[] = [
  { id: 'overview', label: 'Overview', icon: '◫', group: 'WORKSPACE' },
  { id: 'incentives', label: 'Incentive reports', icon: '▤', group: 'WORKSPACE' },
  { id: 'assistant', label: 'Sale Assistant', icon: 'sparkles', group: 'TOOLS' },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'PREFERENCES' },
  { id: 'about', label: 'About Kleon', icon: 'ⓘ', group: 'PREFERENCES' },
]


function OverviewWorkbookDashboard({ dashboard, onOpenReports, onOpenAssistant }: { dashboard: OverviewDashboard; onOpenReports: () => void; onOpenAssistant: () => void }) {
  const { data, sheets, centers, unassigned } = dashboard
  const money = (value: number) => new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(value)
  const monthIndex: Record<string, number> = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 }
  const parsedRows = sheets.map(sheet => {
    const match = sheet.sheetName.trim().match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{2,4})$/i)
    if (!match) return null
    const year = Number(match[2].length === 2 ? '20' + match[2] : match[2])
    const month = match[1][0].toUpperCase() + match[1].slice(1, 3).toLowerCase()
    return { label: `${month} '${String(year).slice(-2)}`, sheetName: sheet.sheetName, sales: Number(sheet.teamTotal.sales), target: Number(sheet.target), clients: sheet.staff.reduce((sum, person) => sum + (person.clients ?? 0), 0), sort: year * 12 + monthIndex[month] }
  }).filter((row): row is {label:string;sheetName:string;sales:number;target:number;clients:number;sort:number} => !!row && Number.isFinite(row.sales) && Number.isFinite(row.target)).sort((a,b)=>a.sort-b.sort)
  const currentMonth = new Date().getFullYear() * 12 + new Date().getMonth()
  const availableRows = parsedRows.filter(row => row.sort <= currentMonth)
  const chartRows = availableRows.slice(-12)
  const previous = availableRows.length > 1 ? availableRows[availableRows.length - 2] : null
  const tiers = loadTiers()
  const monthlyPool = (row: typeof chartRows[number]) => {
    const tier = getTier(row.target > 0 ? row.sales / row.target * 100 : 0, tiers)
    return tier.rate > 0 ? row.sales * tier.rate / 100 : 0
  }
  const latest = availableRows[availableRows.length - 1]
  const delta = (current:number, prior:number|null|undefined) => prior && prior !== 0 ? ((current-prior)/Math.abs(prior))*100 : null
  const comparisonMatchesCurrent = !!latest && data.viewMode === 'monthly' && data.sheets.includes(latest.sheetName)
  const salesDeltaAmount = comparisonMatchesCurrent && previous ? latest.sales - previous.sales : null
  const achievementDelta = comparisonMatchesCurrent && latest && previous && latest.target > 0 && previous.target > 0 ? delta(latest.sales/latest.target*100, previous.sales/previous.target*100) : null
  const incentivePool = data.teamAchievement >= Math.min(...tiers.map(tier => tier.min)) ? data.totalPool : 0
  const incentivePoolDelta = comparisonMatchesCurrent && previous ? incentivePool - monthlyPool(previous) : null
  const clientsDelta = comparisonMatchesCurrent && previous ? data.teamClients - previous.clients : null
  const comparisonLabel = previous?.sheetName ?? null
  const deltaLabel = (value:number|null, suffix:string = '%') => value === null || !comparisonLabel ? 'Comparison unavailable' : `${value >= 0 ? '+' : ''}${value.toFixed(1)}${suffix} vs ${comparisonLabel}`
  const amountDeltaLabel = (value:number|null, formatter:(amount:number)=>string) => value === null || !comparisonLabel ? 'Comparison unavailable' : `${value >= 0 ? '+' : '−'}${formatter(Math.abs(value))} vs ${comparisonLabel}`
  const chartTargetTotal = chartRows.reduce((sum, row) => sum + row.target, 0)
  const chartSalesTotal = chartRows.reduce((sum, row) => sum + row.sales, 0)
  const chartAchievement = chartTargetTotal > 0 ? chartSalesTotal / chartTargetTotal * 100 : 0
  const minimumTier = Math.min(...tiers.map(tier => tier.min))
  const chartMax = Math.max(1, ...chartRows.flatMap(row => [row.sales, row.target]))
    return (
    <div className="km-overview-dashboard">
      <div className="km-overview-kpis">
        <article className="km-overview-kpi km-overview-kpi-sales"><div className="km-overview-kpi-top"><span className="km-overview-kpi-label">TEAM SALES</span><span className="km-overview-kpi-icon purple" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 17 17 5M8 5h9v9"/></svg></span></div><strong>{money(data.teamSales)}</strong><div className="km-overview-kpi-foot"><span className={salesDeltaAmount === null ? '' : salesDeltaAmount >= 0 ? 'km-positive' : 'km-negative'}>{salesDeltaAmount === null ? 'Comparison unavailable' : `${salesDeltaAmount >= 0 ? '+' : '−'}${money(Math.abs(salesDeltaAmount))} vs ${comparisonLabel}`}</span></div><div className="km-overview-mini-bars" aria-hidden="true">{chartRows.slice(-12).map((row,i)=><i key={row.sort} style={{height:`${Math.max(8,row.sales/chartMax*100)}%`}}/>)}</div></article>
        <article className="km-overview-kpi"><div className="km-overview-kpi-top"><span className="km-overview-kpi-label">TARGET ACHIEVEMENT</span><span className="km-overview-kpi-icon green" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="m8 12 2.5 2.5L16 9"/></svg></span></div><strong>{data.teamAchievement.toFixed(1)}%</strong><div className="km-overview-kpi-foot"><span className={achievementDelta === null ? '' : achievementDelta >= 0 ? 'km-positive' : 'km-negative'}>{deltaLabel(achievementDelta)}</span></div><div className="km-overview-progress"><i style={{ width: `${Math.max(0, Math.min(100, data.teamAchievement))}%` }} /></div><small>{money(data.teamSales)} of {money(data.target)}</small></article>
        <article className="km-overview-kpi"><div className="km-overview-kpi-top"><span className="km-overview-kpi-label">INCENTIVE POOL</span><span className="km-overview-kpi-icon amber" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 7h16v10H4zM8 7V5h8v2M8 12h8"/></svg></span></div><strong>{money(incentivePool)}</strong><div className="km-overview-kpi-foot"><span className={incentivePoolDelta === null ? '' : incentivePoolDelta >= 0 ? 'km-positive' : 'km-negative'}>{amountDeltaLabel(incentivePoolDelta, money)}</span></div></article>
        <article className="km-overview-kpi"><div className="km-overview-kpi-top"><span className="km-overview-kpi-label">CONVERTED CLIENTS</span><span className="km-overview-kpi-icon blue" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 19v-1.5A4.5 4.5 0 0 1 8 13h2a4.5 4.5 0 0 1 4.5 4.5V19M17 8v6M14 11h6"/></svg></span></div><strong>{data.teamClients}</strong><div className="km-overview-kpi-foot"><span className={clientsDelta === null ? '' : clientsDelta >= 0 ? 'km-positive' : 'km-negative'}>{amountDeltaLabel(clientsDelta, amount => new Intl.NumberFormat('en-AE', { maximumFractionDigits: 0 }).format(amount))}</span></div></article>
      </div>
      <div className="km-overview-dashboard-grid">
        <section className="km-overview-panel km-overview-sales-chart">
          <div className="km-overview-panel-head"><div><h2>Sales performance</h2><p>Last 12 available months · sales against target</p></div><button type="button" onClick={onOpenReports}>View report ↗</button></div>
          {chartRows.length ? <div className="km-overview-chart">
            <div className="km-overview-chart-y"><span>{money(chartMax)}</span><span>{money(chartMax*.75)}</span><span>{money(chartMax*.5)}</span><span>{money(chartMax*.25)}</span><span>AED 0</span></div>
            <div className="km-overview-chart-plot"><div className="km-overview-chart-grid"><i/><i/><i/><i/><i/></div><div className="km-overview-chart-columns">{chartRows.map(row=><div className="km-overview-chart-column" key={row.sort}><div className="km-overview-chart-bars"><i title={`Target ${money(row.target)}`} style={{height:`${Math.max(1,row.target/chartMax*100)}%`}}/><b className={row.target > 0 && row.sales / row.target * 100 < minimumTier ? 'tier-missed' : ''} title={`Sales ${money(row.sales)}${row.target > 0 && row.sales / row.target * 100 < minimumTier ? ' · below first incentive tier' : ''}`} style={{height:`${Math.max(1,row.sales/chartMax*100)}%`}}/></div><small>{row.label}</small></div>)}</div></div>
          </div> : <p className="km-overview-empty">Monthly workbook totals are not available.</p>}
          <div className="km-overview-chart-legend"><span><i className="target"/>Target</span><span><i className="sales"/>Sales</span><span><i className="missed"/>Below incentive tier</span></div>
          <div className="km-overview-chart-foot"><span>12-month target <b>{money(chartTargetTotal)}</b></span><span>12-month sales <b>{money(chartSalesTotal)}</b></span><strong>{chartAchievement.toFixed(1)}% achieved</strong></div>
        </section>
        <section className="km-overview-panel km-overview-engine">
          <div className="km-overview-panel-head"><div><h2>Quick access</h2><p>Continue with your team workflow</p></div></div>
          <button className="km-overview-open-report" type="button" onClick={onOpenReports}>Open incentive reports <span>→</span></button>
          <button className="km-overview-open-assistant" type="button" onClick={onOpenAssistant}>Open Sale Assistant <span>→</span></button>
        </section>
      </div>
      <section className="km-overview-panel km-overview-centres">
        <div className="km-overview-panel-head"><div><h2>Centre-wise performance</h2><p>Sales, packages and clients by centre</p></div><button type="button" onClick={onOpenReports}>Full report ↗</button></div>
        <div className="km-overview-centre-grid">{centers.map(center=><article className="km-overview-centre-card" key={center.key}><div className="km-overview-centre-head"><b>{center.label}</b><strong>{center.revenuePct.toFixed(1)}%</strong></div><strong className="km-overview-centre-sales">{money(center.sales)}</strong><div className="km-overview-centre-metrics"><span><b>{center.packages}</b> Packages</span><span><b>{center.clients}</b> Clients</span></div></article>)}</div>
        {unassigned > 0 && <p className="km-overview-unassigned">{unassigned} staff member{unassigned===1?'':'s'} not mapped to a centre.</p>}
      </section>
      <section className="km-live-privacy-panel km-overview-privacy-panel">
        <div className="km-overview-privacy-title"><span aria-hidden="true">◈</span><b>Private by design</b></div>
        <p>Your workbook, calculations, package selections and exports stay in your browser. Kleon does not require an account, backend or database. Working data follows the retention setting you choose.</p>
        <span className="km-overview-privacy-foot"><i /> ON-DEVICE PROCESSING</span>
      </section>
    </div>
  )
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>('overview')
  const [calcMode, setCalcMode] = useState<CalcMode>('bulk')
  const [theme, setTheme] = useState<'light' | 'dark'>(DEFAULT_THEME)
  const [robotEnabled, setRobotEnabled] = useState(DEFAULT_ROBOT_ENABLED)
  const [workbookLoaded, setWorkbookLoaded] = useState(false)
  const [overviewDashboard, setOverviewDashboard] = useState<OverviewDashboard | null>(null)
  const topbarRef = useRef<HTMLDivElement>(null)
  const title = navigation.find(item => item.id === screen)?.label ?? 'Overview'

  useEffect(() => {
    const savedTheme = localStorage.getItem('sic_theme') as 'light' | 'dark' | null
    const effectiveTheme = savedTheme ?? DEFAULT_THEME
    setTheme(effectiveTheme)
    document.body.classList.toggle('light-mode', effectiveTheme === 'light')

    const savedRobot = localStorage.getItem('sic_robot_enabled') ?? localStorage.getItem('sic_kitty_enabled')
    if (savedRobot !== null) setRobotEnabled(savedRobot === 'true')

    purgeExpiredData()
    try {
      const raw = getFresh('local', 'sic_bulk_upload')
      const saved = raw ? JSON.parse(raw) : null
      const sheets: ExcelData[] = Array.isArray(saved?.excelData) ? saved.excelData : []
      setWorkbookLoaded(sheets.length > 0)
      const resultsRaw = getFresh('local', 'sic_bulk_results')
      const results = resultsRaw ? JSON.parse(resultsRaw) : null
      const data = results?.calculatedData as BulkCalculatedData | undefined
      const staffResults = Array.isArray(results?.results) ? results.results as BulkResult[] : []
      if (data && staffResults.length) {
        const centerSummary = bulkCenterStats(staffResults, data, loadStaffCenters(), CENTERS, extractEmployeeCode)
        setOverviewDashboard(centerSummary ? { data, sheets, centers: centerSummary.rows, unassigned: centerSummary.unassigned } : null)
      } else setOverviewDashboard(null)
    } catch {
      setWorkbookLoaded(false)
    }
  }, [])

  useEffect(() => {
    const el = topbarRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const update = () => document.documentElement.style.setProperty('--topbar-h', `${el.offsetHeight}px`)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.body.classList.toggle('light-mode', next === 'light')
    localStorage.setItem('sic_theme', next)
  }

  const toggleRobot = (enabled: boolean) => {
    setRobotEnabled(enabled)
    localStorage.setItem('sic_robot_enabled', String(enabled))
  }

  const openScreen = (next: Screen) => {
    if (next === 'overview') {
      try {
        const uploadRaw = getFresh('local', 'sic_bulk_upload')
        const upload = uploadRaw ? JSON.parse(uploadRaw) : null
        const sheets: ExcelData[] = Array.isArray(upload?.excelData) ? upload.excelData : []
        setWorkbookLoaded(sheets.length > 0)
        const raw = getFresh('local', 'sic_bulk_results')
        const saved = raw ? JSON.parse(raw) : null
        const data = saved?.calculatedData as BulkCalculatedData | undefined
        const staffResults = Array.isArray(saved?.results) ? saved.results as BulkResult[] : []
        const centerSummary = data && staffResults.length ? bulkCenterStats(staffResults, data, loadStaffCenters(), CENTERS, extractEmployeeCode) : null
        setOverviewDashboard(centerSummary ? { data: data!, sheets, centers: centerSummary.rows, unassigned: centerSummary.unassigned } : null)
      } catch { setOverviewDashboard(null) }
    }
    setScreen(next)
    if (next === 'incentives') setCalcMode('bulk')
  }

  const modeSwitch = (
    <div className="km-live-mode-switch" role="group" aria-label="Incentive report mode">
      <button type="button" aria-pressed={calcMode === 'bulk'} onClick={() => setCalcMode('bulk')}>Bulk calculations</button>
      <button type="button" aria-pressed={calcMode === 'individual'} onClick={() => setCalcMode('individual')}>Individual calculator</button>
    </div>
  )

  return (
    <>
      {robotEnabled && screen !== 'assistant' && <Robot />}
      <main className={`km-shell${theme === 'dark' ? ' km-dark' : ''}`}>
        <aside className="km-sidebar" aria-label="Main navigation">
          <div className="km-brand">
            <div className="km-brand-mark" aria-hidden="true"><svg viewBox="0 0 64 64"><rect x="1" y="1" width="62" height="62" rx="15" fill="#7469D8"/><path d="M19 14V50M19 34L39 17M27 30L45 50" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
            <div><strong>kleon</strong><small>SALES INTELLIGENCE</small></div>
          </div>
          {screen !== 'overview' && screen !== 'assistant' && screen !== 'incentives' && <div className="km-workspace">
            <span className="km-avatar">K</span>
            <div><b>Personal workspace</b><small>Workspace</small></div>
            <span className="km-chevron">⌄</span>
          </div>}
          <div className="km-nav-group">
            {navigation.map(item => (
              <div className={item.id === 'assistant' ? 'km-nav-item km-nav-item-assistant' : 'km-nav-item'} key={item.id}>
                <button onClick={() => openScreen(item.id)} className={screen === item.id ? 'active' : ''}>
                  <span className="km-nav-icon">{item.icon === 'sparkles' ? <SparklesIcon /> : item.icon === 'settings' ? <SettingsIcon /> : item.icon}</span>{item.label}
                  {item.id === 'incentives' && <span className="km-nav-dot" />}
                </button>
                {item.id === 'assistant' && screen === 'assistant' && <div className="km-nav-tools" aria-label="Sale Assistant tools">
                  <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('kleon:assistant-tool',{detail:'compare'}))}>Package comparison</button>
                  <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('kleon:assistant-tool',{detail:'suggest'}))}>Package suggestion</button>
                  <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('kleon:assistant-tool',{detail:'picker'}))}>Package picker</button>
                </div>}
              </div>
            ))}
          </div>
          <div className="km-sidebar-bottom">
            <div className="km-privacy">
              <span className="km-lock">◈</span>
              <div><b>Your data stays yours</b><small>100% local processing</small></div>
              <span className="km-check">✓</span>
            </div>
          </div>
        </aside>

        <section className="km-main">
          <div className="km-topbar" ref={topbarRef}>
            <div className="km-topbar-spacer" aria-hidden="true" />
            <div className="km-top-actions">
              <span className="km-local"><i /> Local mode</span>
              <span className="km-beta-pill">Beta {BETA_VERSION}</span>
              <span className="km-expiry"><DataExpiryTimer showPersistentStatus onOpenSettings={() => openScreen('settings')} /></span>
              <button className="km-icon-btn" type="button" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} aria-pressed={theme === 'dark'}>
                {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
              </button>
            </div>
          </div>

          <div className="km-content km-live-content">
            <div className="km-page-heading">
              <div>
                
                <h1>{screen === 'incentives' ? 'Incentive reports' : screen === 'overview' ? <>Greetings. <span>Here’s your team at a glance.</span></> : title}</h1>
                <p>
                  {screen === 'incentives' ? 'Calculate, review and export your team incentive reports.' :
                    screen === 'overview' ? '' :
                    screen === 'assistant' ? 'Browse health packages and build a customer quote.' :
                    screen === 'settings' ? 'Configure your calculation rules and app preferences.' :
                    'Kleon · Sales incentive calculator and Sale Assistant.'}
                </p>
              </div>
              {screen === 'incentives' && <span className="km-live-version">LEGACY + SCROOGE ENGINES</span>}
            </div>

            {screen === 'overview' && (
              <div className="km-overview-v16">
                {workbookLoaded && overviewDashboard && (
                  <OverviewWorkbookDashboard dashboard={overviewDashboard} onOpenReports={() => openScreen('incentives')} onOpenAssistant={() => openScreen('assistant')} />
                )}
                {(!workbookLoaded || !overviewDashboard) && <>
                <div className="km-overview-modules km-overview-two-cards">
                  <section className="km-overview-module km-overview-module-primary">
                    <span className="km-overview-module-icon">▤</span>
                    <span className="km-overview-module-copy">
                      <small>REPORTING & CALCULATIONS</small>
                      <b>Incentive reports</b>
                      <span>Upload your Sales Tracker workbook to calculate team incentives, review payouts and export reports.</span>
                    </span>
                    <div className="km-overview-card-status">
                      <b className={workbookLoaded ? 'is-loaded' : ''}>{workbookLoaded ? 'Workbook loaded' : 'No workbook loaded'}</b>
                      <button type="button" onClick={() => openScreen('incentives')}>{workbookLoaded ? 'Open incentive reports' : 'Upload workbook'} <i>→</i></button>
                    </div>
                  </section>
                  <section className="km-overview-module">
                    <span className="km-overview-module-icon km-overview-module-icon-alt"><SparklesIcon /></span>
                    <span className="km-overview-module-copy">
                      <small>PACKAGE CATALOGUE & CUSTOMER QUOTES</small>
                      <b>Sales Assistant</b>
                      <span>Browse health packages, compare inclusions, build package combinations and prepare customer quotes.</span>
                    </span>
                    <div className="km-overview-card-status">
                      <b>Ready to use</b>
                      <button type="button" onClick={() => openScreen('assistant')}>Open Sales Assistant <i>→</i></button>
                    </div>
                  </section>
                </div>

                </>}
              </div>
            )}

            {screen === 'incentives' && (
              <ErrorBoundary label={calcMode === 'bulk' ? 'Bulk calculations' : 'Individual calculator'}>
                {calcMode === 'bulk' ? <BulkTab modeSwitch={modeSwitch} onWorkbookStatusChange={setWorkbookLoaded} /> : <IndividualTab modeSwitch={modeSwitch} />}
              </ErrorBoundary>
            )}
            {screen === 'assistant' && <ErrorBoundary label="Sale Assistant"><div className="km-live-assistant"><SaleAssistantTab /></div></ErrorBoundary>}
            {screen === 'settings' && <div className="km-live-settings"><SettingsTab robotEnabled={robotEnabled} onToggleRobot={toggleRobot} /></div>}
            {screen === 'about' && <div className="km-live-about"><AboutTab /></div>}

            <footer className="km-live-footer"><span>kleon <b>BETA {BETA_VERSION}</b></span><span>Local-first · Private · Offline capable</span></footer>
          </div>
        </section>
      </main>
      <MessageModal />
    </>
  )
}

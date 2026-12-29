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
import { loadStaffCenters } from '@/lib/utils'
import { readEnginePreferences } from '@/lib/enginePreferences'
import { APP_VERSION, BETA_VERSION, DEFAULT_THEME, DEFAULT_ROBOT_ENABLED, CENTERS } from '@/lib/config'
import { MoonIcon, SunIcon, SparklesIcon, SettingsIcon } from '@/components/icons'
import './concept2.css'

type Screen = 'overview' | 'incentives' | 'assistant' | 'settings' | 'about'
type CalcMode = 'bulk' | 'individual'
type OverviewDashboard = { data: BulkCalculatedData; results: BulkResult[]; sheets: ExcelData[]; centers: CenterPerformanceRow[]; unassigned: number; engine: 'legacy' | 'scrooge' }

const navigation: { id: Screen; label: string; icon: string; group: string }[] = [
  { id: 'overview', label: 'Overview', icon: '◫', group: 'WORKSPACE' },
  { id: 'incentives', label: 'Incentive reports', icon: '▤', group: 'WORKSPACE' },
  { id: 'assistant', label: 'Sale Assistant', icon: 'sparkles', group: 'TOOLS' },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'PREFERENCES' },
  { id: 'about', label: 'About Kleon', icon: 'ⓘ', group: 'PREFERENCES' },
]


function OverviewWorkbookDashboard({ dashboard, onOpenReports, onOpenAssistant }: { dashboard: OverviewDashboard; onOpenReports: () => void; onOpenAssistant: () => void }) {
  const { data, sheets, results, centers, unassigned, engine } = dashboard
  const money = (value: number) => new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(value)
  const monthIndex: Record<string, number> = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 }
  const parsedRows = sheets.map(sheet => {
    const match = sheet.sheetName.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\\s+(\\d{2,4})$/i)
    if (!match) return null
    const year = Number(match[2].length === 2 ? '20' + match[2] : match[2])
    return { label: match[1], sales: Number(sheet.teamTotal.sales), target: Number(sheet.target), sort: year * 12 + monthIndex[match[1]] }
  }).filter((row): row is {label:string;sales:number;target:number;sort:number} => !!row && Number.isFinite(row.sales) && Number.isFinite(row.target)).sort((a,b)=>a.sort-b.sort)
  const chartRows = parsedRows.slice(-12)
  const previous = parsedRows.length > 1 ? parsedRows[parsedRows.length - 2] : null
  const latest = parsedRows[parsedRows.length - 1]
  const delta = (current:number, prior:number|null|undefined) => prior && prior !== 0 ? ((current-prior)/Math.abs(prior))*100 : null
  const salesDelta = latest && previous ? delta(latest.sales, previous.sales) : null
  const achievementDelta = latest && previous && latest.target > 0 && previous.target > 0 ? delta(latest.sales/latest.target*100, previous.sales/previous.target*100) : null
  const chartMax = Math.max(1, ...chartRows.flatMap(row => [row.sales, row.target]))
  const deltaLabel = (value:number|null) => value === null ? 'Previous month unavailable' : `${value >= 0 ? '↑ +' : '↓ '}${value.toFixed(1)}% vs last month`
  const topPerformers = [...results].sort((a,b)=>b.sales-a.sales).slice(0,4)
  return (
    <div className="km-overview-dashboard">
      <div className="km-overview-kpis">
        <article className="km-overview-kpi km-overview-kpi-sales"><div className="km-overview-kpi-top"><span className="km-overview-kpi-label">TEAM SALES</span><span className="km-overview-kpi-icon purple" aria-hidden="true">↗</span></div><strong>{money(data.teamSales)}</strong><div className="km-overview-kpi-foot"><span className={salesDelta === null ? '' : salesDelta >= 0 ? 'km-positive' : 'km-negative'}>{deltaLabel(salesDelta)}</span></div><div className="km-overview-mini-bars" aria-hidden="true">{chartRows.slice(-12).map((row,i)=><i key={row.sort} style={{height:`${Math.max(8,row.sales/chartMax*100)}%`}}/>)}</div></article>
        <article className="km-overview-kpi"><div className="km-overview-kpi-top"><span className="km-overview-kpi-label">TARGET ACHIEVEMENT</span><span className="km-overview-kpi-icon green" aria-hidden="true">◎</span></div><strong>{data.teamAchievement.toFixed(1)}%</strong><div className="km-overview-kpi-foot"><span className={achievementDelta === null ? '' : achievementDelta >= 0 ? 'km-positive' : 'km-negative'}>{achievementDelta === null ? 'Comparison unavailable' : `${achievementDelta >= 0 ? '+' : ''}${achievementDelta.toFixed(1)}% vs last month`}</span></div><div className="km-overview-progress"><i style={{ width: `${Math.max(0, Math.min(100, data.teamAchievement))}%` }} /></div><small>{money(data.teamSales)} of {money(data.target)}</small></article>
        <article className="km-overview-kpi"><div className="km-overview-kpi-top"><span className="km-overview-kpi-label">INCENTIVE POOL</span><span className="km-overview-kpi-icon amber" aria-hidden="true">◈</span></div><strong>{money(data.totalPool)}</strong><div className="km-overview-kpi-foot"><span>Previous-period calculation unavailable</span></div><small>Across {data.staffCount} team members</small></article>
        <article className="km-overview-kpi"><div className="km-overview-kpi-top"><span className="km-overview-kpi-label">CONVERTED CLIENTS</span><span className="km-overview-kpi-icon blue" aria-hidden="true">✳</span></div><strong>{data.teamClients}</strong><div className="km-overview-kpi-foot"><span>Current calculation</span></div><small>Across all included team members</small></article>
      </div>
      <div className="km-overview-dashboard-grid">
        <section className="km-overview-panel km-overview-sales-chart">
          <div className="km-overview-panel-head"><div><h2>Sales performance</h2><p>Last 12 available months · sales against target</p></div><button type="button" onClick={onOpenReports}>View report ↗</button></div>
          {chartRows.length ? <div className="km-overview-chart">
            <div className="km-overview-chart-y"><span>{money(chartMax)}</span><span>{money(chartMax*.75)}</span><span>{money(chartMax*.5)}</span><span>{money(chartMax*.25)}</span><span>AED 0</span></div>
            <div className="km-overview-chart-plot"><div className="km-overview-chart-grid"><i/><i/><i/><i/><i/></div><div className="km-overview-chart-columns">{chartRows.map(row=><div className="km-overview-chart-column" key={row.sort}><div className="km-overview-chart-bars"><i title={`Target ${money(row.target)}`} style={{height:`${Math.max(1,row.target/chartMax*100)}%`}}/><b title={`Sales ${money(row.sales)}`} style={{height:`${Math.max(1,row.sales/chartMax*100)}%`}}/></div><small>{row.label}</small></div>)}</div></div>
          </div> : <p className="km-overview-empty">Monthly workbook totals are not available.</p>}
          <div className="km-overview-chart-legend"><span><i className="target"/>Target</span><span><i className="sales"/>Sales</span></div>
          <div className="km-overview-chart-foot"><b>{money(data.teamSales)}</b><span>total achieved</span><strong>{data.teamAchievement.toFixed(1)}% of target</strong></div>
        </section>
        <section className="km-overview-panel km-overview-engine">
          <div className="km-overview-panel-head"><div><h2>Incentive engine</h2><p>Current calculation model</p></div><span className="km-overview-active">ACTIVE</span></div>
          <div className="km-overview-engine-info"><span className="km-overview-engine-icon">{engine === 'scrooge' ? 'S' : 'L'}</span><div><b>{engine === 'scrooge' ? 'Scrooge engine' : 'Legacy engine'}</b><small>Selected incentive calculation policy</small></div></div>
          <div className="km-overview-engine-status"><span>Calculation status</span><b>Ready to review</b></div>
          <button className="km-overview-open-report" type="button" onClick={onOpenReports}>Open incentive reports <span>→</span></button>
          <button className="km-overview-open-assistant" type="button" onClick={onOpenAssistant}>Open Sale Assistant <span>→</span></button>
        </section>
      </div>
      <section className="km-overview-panel km-overview-centres">
        <div className="km-overview-panel-head"><div><h2>Centre-wise performance</h2><p>Sales, packages and clients by centre</p></div><button type="button" onClick={onOpenReports}>Full report ↗</button></div>
        <div className="km-overview-centre-grid">{centers.map(center=><article className="km-overview-centre-card" key={center.key}><div className="km-overview-centre-head"><b>{center.label}</b><strong>{center.revenuePct.toFixed(1)}%</strong></div><strong className="km-overview-centre-sales">{money(center.sales)}</strong><div className="km-overview-centre-bar"><i style={{width:`${Math.max(0,Math.min(100,center.revenuePct))}%`}}/></div><div className="km-overview-centre-metrics"><span><b>{center.packages}</b> Packages</span><span><b>{center.clients}</b> Clients</span></div><button type="button" onClick={onOpenReports}>View centre report ↗</button></article>)}</div>
        {unassigned > 0 && <p className="km-overview-unassigned">{unassigned} staff member{unassigned===1?'':'s'} not mapped to a centre.</p>}
      </section>
      <section className="km-overview-panel km-overview-top-performers"><div className="km-overview-panel-head"><div><h2>Top performers</h2><p>Leading the team in the selected calculation</p></div><button type="button" onClick={onOpenReports}>Full report ↗</button></div><div className="km-overview-table-wrap"><table className="km-overview-table"><thead><tr><th>TEAM MEMBER</th><th>SALES</th><th>TARGET</th><th>ACHIEVEMENT</th><th>INCENTIVE</th><th>TIER</th></tr></thead><tbody>{topPerformers.map((person,index)=><tr key={person.name}><td><span className="km-overview-rank">{index+1}</span><b>{person.name}</b></td><td>{money(person.sales)}</td><td>{money(person.target)}</td><td><span className="km-overview-achievement">{person.achievement.toFixed(1)}%</span></td><td>{money(person.totalIncentive)}</td><td>{person.tierName}</td></tr>)}</tbody></table></div></section>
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
        setOverviewDashboard(centerSummary ? { data, results: staffResults, sheets, centers: centerSummary.rows, unassigned: centerSummary.unassigned, engine: readEnginePreferences().engine } : null)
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
        setOverviewDashboard(centerSummary ? { data: data!, results: staffResults, sheets, centers: centerSummary.rows, unassigned: centerSummary.unassigned, engine: readEnginePreferences().engine } : null)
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
      <main className="km-shell">
        <aside className="km-sidebar" aria-label="Main navigation">
          <div className="km-brand">
            <div className="km-brand-mark">k</div>
            <div><strong>kleon</strong><small>SALES INTELLIGENCE</small></div>
          </div>
          {screen !== 'overview' && screen !== 'assistant' && screen !== 'incentives' && <div className="km-workspace">
            <span className="km-avatar">K</span>
            <div><b>Personal workspace</b><small>Workspace</small></div>
            <span className="km-chevron">⌄</span>
          </div>}
          {['WORKSPACE', 'TOOLS', 'PREFERENCES'].map(group => (
            <div className="km-nav-group" key={group}>
              <p>{group}</p>
              {navigation.filter(item => item.group === group).map(item => (
                <button key={item.id} onClick={() => openScreen(item.id)} className={screen === item.id ? 'active' : ''}>
                  <span className="km-nav-icon">{item.icon === 'sparkles' ? <SparklesIcon /> : item.icon === 'settings' ? <SettingsIcon /> : item.icon}</span>{item.label}
                  {item.id === 'incentives' && <span className="km-nav-dot" />}
                </button>
              ))}
            </div>
          ))}
          <div className="km-sidebar-bottom">
            <div className="km-privacy">
              <span className="km-lock">◈</span>
              <div><b>Your data stays yours</b><small>100% local processing</small></div>
              <span className="km-check">✓</span>
            </div>
            <div className="km-profile">
              <div className="km-profile-avatar">K</div>
              <div><b>Personal workspace</b><small>Beta {BETA_VERSION}</small></div>
            </div>
          </div>
        </aside>

        <section className="km-main">
          <div className="km-topbar" ref={topbarRef}>
            <div className="km-topbar-spacer" aria-hidden="true" />
            <div className="km-top-actions">
              <span className="km-local"><i /> Local mode</span>
              <span className="km-expiry"><DataExpiryTimer /></span>
              <button className="km-icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
                {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
              </button>
              <span className="km-user">K</span>
            </div>
          </div>

          <div className="km-content km-live-content">
            <div className="km-page-heading">
              <div>
                
                <h1>{screen === 'incentives' ? 'Incentive reports' : screen === 'overview' ? <>Good morning. <span>Here’s your team at a glance.</span></> : title}</h1>
                <p>
                  {screen === 'incentives' ? 'Calculate, review and export your team incentive reports.' :
                    screen === 'overview' ? 'A clear view of performance, incentives and what needs attention.' :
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
                <section className="km-live-privacy-panel km-overview-privacy-panel">
                  <div className="km-overview-privacy-title"><span>◈</span><b>Private by design</b></div>
                  <p>Your workbook, calculations, package selections and exports stay in your browser. Kleon does not require an account, backend or database. Working data follows the existing retention settings.</p>
                  <span className="km-overview-privacy-foot"><i /> ON-DEVICE PROCESSING</span>
                </section>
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

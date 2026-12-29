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
import { APP_VERSION, BETA_VERSION, DEFAULT_THEME, DEFAULT_ROBOT_ENABLED } from '@/lib/config'
import { MoonIcon, SunIcon, SparklesIcon, SettingsIcon } from '@/components/icons'
import './concept2.css'

type Screen = 'overview' | 'incentives' | 'assistant' | 'settings' | 'about'
type CalcMode = 'bulk' | 'individual'

const navigation: { id: Screen; label: string; icon: string; group: string }[] = [
  { id: 'overview', label: 'Overview', icon: '◫', group: 'WORKSPACE' },
  { id: 'incentives', label: 'Incentive reports', icon: '▤', group: 'WORKSPACE' },
  { id: 'assistant', label: 'Sale Assistant', icon: 'sparkles', group: 'TOOLS' },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'PREFERENCES' },
  { id: 'about', label: 'About Kleon', icon: 'ⓘ', group: 'PREFERENCES' },
]

export default function Home() {
  const [screen, setScreen] = useState<Screen>('overview')
  const [calcMode, setCalcMode] = useState<CalcMode>('bulk')
  const [theme, setTheme] = useState<'light' | 'dark'>(DEFAULT_THEME)
  const [robotEnabled, setRobotEnabled] = useState(DEFAULT_ROBOT_ENABLED)
  const [workbookLoaded, setWorkbookLoaded] = useState(false)
  const [overviewStats, setOverviewStats] = useState<{ teamSales: number; teamAchievement: number; totalPool: number; staffCount: number } | null>(null)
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
      setWorkbookLoaded(Array.isArray(saved?.excelData) && saved.excelData.length > 0)
      const resultsRaw = getFresh('local', 'sic_bulk_results')
      const results = resultsRaw ? JSON.parse(resultsRaw) : null
      const data = results?.calculatedData
      setOverviewStats(data && Number.isFinite(data.teamSales) && Number.isFinite(data.teamAchievement) && Number.isFinite(data.totalPool) && Number.isFinite(data.staffCount) ? { teamSales: data.teamSales, teamAchievement: data.teamAchievement, totalPool: data.totalPool, staffCount: data.staffCount } : null)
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
        const raw = getFresh('local', 'sic_bulk_results')
        const saved = raw ? JSON.parse(raw) : null
        const data = saved?.calculatedData
        setOverviewStats(data && Number.isFinite(data.teamSales) && Number.isFinite(data.teamAchievement) && Number.isFinite(data.totalPool) && Number.isFinite(data.staffCount) ? { teamSales: data.teamSales, teamAchievement: data.teamAchievement, totalPool: data.totalPool, staffCount: data.staffCount } : null)
      } catch { setOverviewStats(null) }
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
                {workbookLoaded && overviewStats && (
                  <div className="km-overview-stats" aria-label="Workbook summary">
                    <article className="km-overview-stat"><small>TEAM SALES</small><strong>{new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(overviewStats.teamSales)}</strong><span>Sales achieved</span></article>
                    <article className="km-overview-stat"><small>TEAM ACHIEVEMENT</small><strong>{overviewStats.teamAchievement.toFixed(1)}%</strong><span>Against team target</span></article>
                    <article className="km-overview-stat"><small>INCENTIVE POOL</small><strong>{new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(overviewStats.totalPool)}</strong><span>Total pool</span></article>
                    <article className="km-overview-stat"><small>STAFF INCLUDED</small><strong>{overviewStats.staffCount}</strong><span>In current calculation</span></article>
                  </div>
                )}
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

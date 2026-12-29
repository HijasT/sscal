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
import { purgeExpiredData } from '@/lib/storage'
import { APP_VERSION, DEFAULT_THEME, DEFAULT_ROBOT_ENABLED } from '@/lib/config'
import { MoonIcon, SunIcon } from '@/components/icons'
import '../mockup/mockup.css'
import '../mockup/experience.css'

type Screen = 'overview' | 'incentives' | 'assistant' | 'settings' | 'about'
type CalcMode = 'bulk' | 'individual'

const navigation: { id: Screen; label: string; icon: string; group: string }[] = [
  { id: 'overview', label: 'Overview', icon: '◫', group: 'WORKSPACE' },
  { id: 'incentives', label: 'Incentive reports', icon: '▤', group: 'WORKSPACE' },
  { id: 'assistant', label: 'Sale Assistant', icon: '✳', group: 'TOOLS' },
  { id: 'settings', label: 'Settings', icon: '⚙', group: 'PREFERENCES' },
  { id: 'about', label: 'About Kleon', icon: 'ⓘ', group: 'PREFERENCES' },
]

export default function Home() {
  const [screen, setScreen] = useState<Screen>('overview')
  const [calcMode, setCalcMode] = useState<CalcMode>('bulk')
  const [theme, setTheme] = useState<'light' | 'dark'>(DEFAULT_THEME)
  const [robotEnabled, setRobotEnabled] = useState(DEFAULT_ROBOT_ENABLED)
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
          <div className="km-workspace">
            <span className="km-avatar">K</span>
            <div><b>Keep Alive</b><small>Workspace</small></div>
            <span className="km-chevron">⌄</span>
          </div>
          {['WORKSPACE', 'TOOLS', 'PREFERENCES'].map(group => (
            <div className="km-nav-group" key={group}>
              <p>{group}</p>
              {navigation.filter(item => item.group === group).map(item => (
                <button key={item.id} onClick={() => openScreen(item.id)} className={screen === item.id ? 'active' : ''}>
                  <span className="km-nav-icon">{item.icon}</span>{item.label}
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
              <div><b>Personal workspace</b><small>Kleon v{APP_VERSION}</small></div>
            </div>
          </div>
        </aside>

        <section className="km-main">
          <div className="km-topbar" ref={topbarRef}>
            <div className="km-breadcrumb"><span>Workspace</span><i>/</i><b>{title}</b>{screen === 'incentives' && <><i>/</i><b>{calcMode === 'bulk' ? 'Bulk' : 'Individual'}</b></>}</div>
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
                <div className="km-eyebrow">KEEP ALIVE / {title.toUpperCase()}</div>
                <h1>{screen === 'incentives' ? 'Incentive reports' : screen === 'overview' ? 'Welcome to Kleon' : title}</h1>
                <p>
                  {screen === 'incentives' ? 'Calculate, review and export your team incentive reports.' :
                    screen === 'overview' ? 'Your private workspace for incentive calculations and customer package guidance.' :
                    screen === 'assistant' ? 'Browse health packages and build a customer quote.' :
                    screen === 'settings' ? 'Configure your calculation rules and app preferences.' :
                    'Kleon · Sales incentive calculator and Sale Assistant.'}
                </p>
              </div>
              {screen === 'incentives' && <span className="km-live-version">LEGACY + SCROOGE ENGINES</span>}
            </div>

            {screen === 'overview' && (
              <div className="km-overview-v16">
                <section className="km-overview-welcome">
                  <div><span className="km-overview-kicker">YOUR WORKSPACE</span><h2>Everything in one place.</h2><p>Run team incentive reports and prepare customer package recommendations from one private workspace.</p></div>
                  <span className="km-overview-status"><i /> LOCAL WORKSPACE</span>
                </section>
                <div className="km-overview-section-head"><div><h2>Workspace</h2><p>Choose where you want to work.</p></div></div>
                <div className="km-overview-modules">
                  <button className="km-overview-module km-overview-module-primary" onClick={() => openScreen('incentives')}>
                    <span className="km-overview-module-icon">▤</span><span className="km-overview-module-copy"><small>REPORTING & CALCULATIONS</small><b>Incentive reports</b><span>Upload your monthly Excel workbook, calculate team payouts, review individual results and export reports.</span></span><strong>Open reports <i>→</i></strong>
                  </button>
                  <button className="km-overview-module" onClick={() => openScreen('assistant')}>
                    <span className="km-overview-module-icon km-overview-module-icon-alt">✳</span><span className="km-overview-module-copy"><small>PACKAGE CATALOGUE & QUOTES</small><b>Sale Assistant</b><span>Browse the package catalogue, compare inclusions, build package combinations and prepare customer quotes.</span></span><strong>Open assistant <i>→</i></strong>
                  </button>
                </div>
                <div className="km-overview-lower">
                  <section className="km-overview-empty-state"><div className="km-overview-empty-icon">◷</div><div><small>REPORTING STATUS</small><b>No workbook loaded</b><p>Upload a Sales Tracker workbook in Incentive Reports to calculate and review your team's results. Nothing is displayed here until you load real data.</p></div><button onClick={() => openScreen('incentives')}>Upload workbook <span>→</span></button></section>
                  <section className="km-live-privacy-panel"><div className="km-overview-privacy-title"><span>◈</span><b>Private by design</b></div><p>Your workbook, calculations, package selections and exports stay in your browser. Kleon does not require an account, backend or database. Working data follows the existing retention settings.</p><span className="km-overview-privacy-foot"><i /> ON-DEVICE PROCESSING</span></section>
                </div>
              </div>
            )}

            {screen === 'incentives' && (
              <ErrorBoundary label={calcMode === 'bulk' ? 'Bulk calculations' : 'Individual calculator'}>
                {calcMode === 'bulk' ? <BulkTab modeSwitch={modeSwitch} /> : <IndividualTab modeSwitch={modeSwitch} />}
              </ErrorBoundary>
            )}
            {screen === 'assistant' && <ErrorBoundary label="Sale Assistant"><div className="km-live-assistant"><SaleAssistantTab /></div></ErrorBoundary>}
            {screen === 'settings' && <div className="km-live-settings"><SettingsTab robotEnabled={robotEnabled} onToggleRobot={toggleRobot} /></div>}
            {screen === 'about' && <div className="km-live-about"><AboutTab /></div>}

            <footer className="km-live-footer"><span>kleon <b>v{APP_VERSION}</b></span><span>Local-first · Private · Offline capable</span></footer>
          </div>
        </section>
      </main>
      <MessageModal />
    </>
  )
}

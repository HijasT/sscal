'use client'

import { useMemo, useState } from 'react'
import './mockup.css'

type Screen = 'overview' | 'incentives' | 'calculator' | 'assistant' | 'settings'
type Engine = 'Scrooge' | 'Legacy'

const staff = [
  { name: 'A. Thomas', centre: 'Dubai Mall', sales: 48250, target: 42000, incentive: 1688, tier: 'Tier 4' },
  { name: 'M. Rahman', centre: 'BurJuman', sales: 39700, target: 38000, incentive: 1191, tier: 'Tier 3' },
  { name: 'S. Nair', centre: 'Dubai Mall', sales: 35400, target: 40000, incentive: 708, tier: 'Tier 2' },
  { name: 'R. Kumar', centre: 'Deira', sales: 32800, target: 35000, incentive: 656, tier: 'Tier 2' },
  { name: 'F. Ali', centre: 'BurJuman', sales: 29100, target: 32000, incentive: 582, tier: 'Tier 2' },
]

const packages = [
  { id: 1, name: 'Essential Health', category: 'CORE SCREENING', price: 499, detail: 'A practical annual health baseline', tags: ['Blood tests', 'Doctor consultation'], tone: 'mint' },
  { id: 2, name: 'Executive Health', category: 'COMPREHENSIVE', price: 1299, detail: 'A broader picture of overall wellbeing', tags: ['Advanced blood panel', 'ECG', 'Consultation'], tone: 'violet' },
  { id: 3, name: 'Vitality Plus', category: 'SPECIALISED', price: 799, detail: 'Focused screening with added insights', tags: ['Heart health', 'Vitamin profile'], tone: 'amber' },
  { id: 4, name: 'DNA Insights', category: 'DNA INSIGHTS', price: 1899, detail: 'Personalised genetic health insights', tags: ['DNA analysis', 'Digital report'], tone: 'blue' },
]

const money = (n: number) => 'AED ' + Math.round(n).toLocaleString('en-US')
const navItems: { id: Screen; label: string; icon: string; group: string }[] = [
  { id: 'overview', label: 'Overview', icon: '◫', group: 'WORKSPACE' },
  { id: 'incentives', label: 'Incentive reports', icon: '▤', group: 'WORKSPACE' },
  { id: 'calculator', label: 'Individual calculator', icon: '⌗', group: 'WORKSPACE' },
  { id: 'assistant', label: 'Sale assistant', icon: '✳', group: 'TOOLS' },
  { id: 'settings', label: 'Settings', icon: '⚙', group: 'PREFERENCES' },
]

export default function KleonMockup() {
  const [screen, setScreen] = useState<Screen>('overview')
  const [engine, setEngine] = useState<Engine>('Scrooge')
  const [period, setPeriod] = useState('December 2026')
  const [dark, setDark] = useState(false)
  const [query, setQuery] = useState('')
  const [quote, setQuote] = useState<number[]>([1, 3])
  const [teamTarget, setTeamTarget] = useState('700000')
  const [teamSales, setTeamSales] = useState('735000')
  const [mySales, setMySales] = useState('73500')
  const [staffCount, setStaffCount] = useState('29')
  const [split, setSplit] = useState(50)
  const [showNotice, setShowNotice] = useState(true)

  const selectedPackages = packages.filter(p => quote.includes(p.id))
  const quoteTotal = selectedPackages.reduce((sum, p) => sum + p.price, 0)
  const achievement = Number(teamTarget) > 0 ? Number(teamSales) / Number(teamTarget) * 100 : 0
  const estimate = useMemo(() => {
    const sales = Number(mySales) || 0
    const rate = achievement >= 110 ? 0.035 : achievement >= 100 ? 0.03 : achievement >= 90 ? 0.025 : achievement >= 80 ? 0.02 : 0
    const pool = sales * rate
    return engine === 'Scrooge' ? pool : pool * split / 100 + pool * (100 - split) / 100
  }, [mySales, achievement, engine, split])

  const title = navItems.find(n => n.id === screen)?.label ?? 'Overview'

  return (
    <main className={`km-shell ${dark ? 'km-dark' : ''}`}>
      <aside className="km-sidebar">
        <div className="km-brand"><div className="km-brand-mark">k</div><div><strong>kleon</strong><small>SALES INTELLIGENCE</small></div></div>
        <div className="km-workspace"><span className="km-avatar">K</span><div><b>Keep Alive</b><small>Workspace</small></div><span className="km-chevron">⌄</span></div>
        {['WORKSPACE', 'TOOLS', 'PREFERENCES'].map(group => <div className="km-nav-group" key={group}>
          <p>{group}</p>{navItems.filter(n => n.group === group).map(item => <button key={item.id} onClick={() => setScreen(item.id)} className={screen === item.id ? 'active' : ''}><span className="km-nav-icon">{item.icon}</span>{item.label}{item.id === 'incentives' && <span className="km-nav-dot" />}</button>)}
        </div>)}
        <div className="km-sidebar-bottom"><div className="km-privacy"><span className="km-lock">◈</span><div><b>Your data stays yours</b><small>100% local processing</small></div><span className="km-check">✓</span></div><div className="km-profile"><div className="km-profile-avatar">HT</div><div><b>Workspace admin</b><small>Personal workspace</small></div><span className="km-more">···</span></div></div>
      </aside>

      <section className="km-main">
        <header className="km-topbar"><div className="km-breadcrumb"><span>Workspace</span><i>/</i><b>{title}</b></div><div className="km-top-actions"><span className="km-local"><i /> Local mode</span><button className="km-icon-btn" onClick={() => setDark(!dark)} aria-label="Toggle theme">{dark ? '☼' : '☾'}</button><button className="km-help">?</button><div className="km-user">HT</div></div></header>
        <div className="km-content">
          <div className="km-page-heading"><div><div className="km-eyebrow">KEEP ALIVE / {title.toUpperCase()}</div><h1>{screen === 'overview' ? 'Good morning.' : title}<span>{screen === 'overview' ? ' Here’s your team at a glance.' : ''}</span></h1><p>{screen === 'overview' ? 'A clear view of performance, incentives and what needs attention.' : screen === 'incentives' ? 'Review team performance and incentive distribution.' : screen === 'calculator' ? 'Model an individual payout with transparent inputs.' : screen === 'assistant' ? 'Find the right health package for every customer.' : 'Make Kleon work the way your team does.'}</p></div><div className="km-heading-actions">{screen !== 'assistant' && <select value={period} onChange={e => setPeriod(e.target.value)}><option>December 2026</option><option>November 2026</option><option>October 2026</option></select>}{screen === 'incentives' && <button className="km-primary" onClick={() => setShowNotice(true)}>↓ Export report</button>}</div></div>

          {screen === 'overview' && <>
            {showNotice && <div className="km-notice"><span className="km-notice-icon">✦</span><div><b>December reporting is ready for review</b><small>Sample figures are shown in this concept. Upload your workbook in the final experience to see actual results.</small></div><button onClick={() => setShowNotice(false)}>×</button></div>}
            <div className="km-kpis">
              <article className="km-kpi"><div className="km-kpi-top"><span>TEAM SALES</span><span className="km-kpi-icon purple">↗</span></div><strong>AED 2.13M</strong><div className="km-kpi-foot"><span className="km-positive">↑ 8.4%</span><span>vs last month</span></div><div className="km-mini-bars">{[28,38,32,52,44,65,58,72,61,88,74,96].map((h,i)=><i key={i} style={{height:h+'%'}} />)}</div></article>
              <article className="km-kpi"><div className="km-kpi-top"><span>TARGET ACHIEVEMENT</span><span className="km-kpi-icon green">◎</span></div><strong>106.5%</strong><div className="km-kpi-foot"><span className="km-positive">+6.5%</span><span>above target</span></div><div className="km-progress"><i style={{width:'86%'}} /></div><small className="km-muted">AED 2.13M of AED 2.00M</small></article>
              <article className="km-kpi"><div className="km-kpi-top"><span>INCENTIVE POOL</span><span className="km-kpi-icon amber">◈</span></div><strong>AED 64,280</strong><div className="km-kpi-foot"><span className="km-positive">↑ 5.2%</span><span>vs last month</span></div><small className="km-muted km-kpi-bottom">Across 29 team members</small></article>
              <article className="km-kpi"><div className="km-kpi-top"><span>DUBAI IT BONUS</span><span className="km-kpi-icon blue">✳</span></div><strong>AED 3,200</strong><div className="km-kpi-foot"><span>64 qualifying packages</span></div><small className="km-muted km-kpi-bottom">Full-price sales only</small></article>
            </div>
            <div className="km-grid-main">
              <article className="km-panel km-performance"><div className="km-panel-head"><div><h2>Sales performance</h2><p>Monthly sales against target</p></div><button className="km-quiet">View report ↗</button></div><div className="km-chart-legend"><span><i className="legend-sales" /> Sales</span><span><i className="legend-target" /> Target</span></div><div className="km-chart"><div className="km-ylabels"><span>250k</span><span>200k</span><span>150k</span><span>100k</span><span>50k</span><span>0</span></div><div className="km-chart-area"><div className="km-gridlines"><i/><i/><i/><i/><i/><i/></div><div className="km-columns">{[{m:'Jul',v:48,t:58},{m:'Aug',v:62,t:58},{m:'Sep',v:56,t:58},{m:'Oct',v:76,t:66},{m:'Nov',v:69,t:66},{m:'Dec',v:91,t:80}].map(d=><div className="km-column" key={d.m}><div className="km-bars"><i style={{height:d.t+'%'}}/><b style={{height:d.v+'%'}}/></div><span>{d.m}</span></div>)}</div></div></div><div className="km-chart-caption"><span><b>AED 2,130,184</b> total achieved</span><span className="km-positive">106.5% of target</span></div></article>
              <article className="km-panel km-engine-panel"><div className="km-panel-head"><div><h2>Incentive engine</h2><p>Choose the calculation model</p></div><span className="km-status">ACTIVE</span></div><div className="km-engine-switch"><button className={engine==='Legacy'?'selected':''} onClick={()=>setEngine('Legacy')}>Legacy</button><button className={engine==='Scrooge'?'selected':''} onClick={()=>setEngine('Scrooge')}>Scrooge</button></div><div className="km-engine-info"><div className="km-engine-symbol">S</div><div><b>{engine} engine</b><small>{engine==='Scrooge'?'Verified Dubai IT exclusions and bonus rules.':'Original incentive payout methodology.'}</small></div></div><div className="km-engine-meta"><span>Calculation status</span><b><i/> Ready to calculate</b></div><button className="km-outline-wide" onClick={()=>setScreen('calculator')}>Open calculator <span>→</span></button></article>
            </div>
            <article className="km-panel km-table-panel"><div className="km-panel-head"><div><h2>Top performers</h2><p>Leading the team this month</p></div><button className="km-quiet" onClick={()=>setScreen('incentives')}>Full report ↗</button></div><div className="km-table-wrap"><table className="km-table"><thead><tr><th>TEAM MEMBER</th><th>CENTRE</th><th>SALES</th><th>TARGET</th><th>ACHIEVEMENT</th><th>INCENTIVE</th><th>TIER</th></tr></thead><tbody>{staff.slice(0,4).map((s,i)=><tr key={s.name}><td><span className="km-staff-avatar">{s.name.split(' ').map(x=>x[0]).join('')}</span><b>{s.name}</b></td><td>{s.centre}</td><td>{money(s.sales)}</td><td>{money(s.target)}</td><td><span className="km-achievement">{(s.sales/s.target*100).toFixed(1)}%</span></td><td className="km-money">{money(s.incentive)}</td><td><span className="km-tier">{s.tier}</span></td></tr>)}</tbody></table></div></article>
          </>}

          {screen === 'incentives' && <><div className="km-report-toolbar"><div className="km-engine-switch"><button className={engine==='Legacy'?'selected':''} onClick={()=>setEngine('Legacy')}>Legacy engine</button><button className={engine==='Scrooge'?'selected':''} onClick={()=>setEngine('Scrooge')}>Scrooge engine</button></div><span className="km-muted">Showing illustrative sample data</span></div><div className="km-kpis km-kpis-compact"><article className="km-kpi"><span className="km-muted">TOTAL SALES</span><strong>AED 2.13M</strong><small>Team achievement 106.5%</small></article><article className="km-kpi"><span className="km-muted">TOTAL INCENTIVE</span><strong>AED 64,280</strong><small>29 staff members</small></article><article className="km-kpi"><span className="km-muted">DUBAI IT BONUS</span><strong>AED 3,200</strong><small>64 qualifying units</small></article><article className="km-kpi"><span className="km-muted">ACCOUNTING REMAINDER</span><strong>AED 0.00</strong><small>Fully reconciled</small></article></div><article className="km-panel km-table-panel"><div className="km-panel-head"><div><h2>Team incentive breakdown</h2><p>Ranked by total incentive · {engine} engine</p></div><input className="km-search" placeholder="Search team..." value={query} onChange={e=>setQuery(e.target.value)} /></div><div className="km-table-wrap"><table className="km-table"><thead><tr><th>TEAM MEMBER</th><th>CENTRE</th><th>SALES</th><th>ACHIEVEMENT</th><th>TIER</th><th>P1 POOL</th><th>P2 POOL</th><th>TOTAL PAID</th></tr></thead><tbody>{staff.filter(s=>s.name.toLowerCase().includes(query.toLowerCase())||s.centre.toLowerCase().includes(query.toLowerCase())).map(s=><tr key={s.name}><td><b>{s.name}</b></td><td>{s.centre}</td><td>{money(s.sales)}</td><td><span className="km-achievement">{(s.sales/s.target*100).toFixed(1)}%</span></td><td><span className="km-tier">{s.tier}</span></td><td>{money(s.incentive*.5)}</td><td>{money(s.incentive*.5)}</td><td className="km-money">{money(s.incentive)}</td></tr>)}</tbody></table></div><div className="km-table-foot">5 sample team members <span>Figures are illustrative only</span></div></article></>}

          {screen === 'calculator' && <div className="km-calc-layout"><article className="km-panel km-form-panel"><div className="km-panel-head"><div><h2>Calculation inputs</h2><p>Change any value to update the estimate</p></div><span className="km-status">LIVE PREVIEW</span></div><label className="km-field-label">INCENTIVE ENGINE</label><div className="km-engine-switch km-engine-full"><button className={engine==='Legacy'?'selected':''} onClick={()=>setEngine('Legacy')}>Legacy</button><button className={engine==='Scrooge'?'selected':''} onClick={()=>setEngine('Scrooge')}>Scrooge</button></div><div className="km-form-grid">{[{label:'Team target (AED)',value:teamTarget,set:setTeamTarget},{label:'Team sales (AED)',value:teamSales,set:setTeamSales},{label:'My sales (AED)',value:mySales,set:setMySales},{label:'Staff count',value:staffCount,set:setStaffCount}].map(f=><label className="km-field" key={f.label}><span>{f.label}</span><input type="number" value={f.value} onChange={e=>f.set(e.target.value)} /></label>)}</div><div className="km-form-divider"/><div className="km-field-label">POOL DISTRIBUTION</div><div className="km-split-label"><span>P1 pool <b>{split}%</b></span><span>P2 pool <b>{100-split}%</b></span></div><input className="km-range" type="range" min="0" max="100" step="5" value={split} onChange={e=>setSplit(Number(e.target.value))} disabled={engine==='Scrooge'} /><small className="km-muted">{engine==='Scrooge'?'Scrooge uses its fixed P1-only individual policy in this estimate.':'Adjust the P1/P2 allocation to model the payout.'}</small></article><article className="km-panel km-result-panel"><div className="km-result-label">ESTIMATED INCENTIVE</div><div className="km-result-value">{money(estimate)}</div><span className="km-result-sub">Illustrative estimate · not payroll output</span><div className="km-result-rule"/><div className="km-result-row"><span>Team achievement</span><b>{achievement.toFixed(1)}%</b></div><div className="km-result-row"><span>Applied tier rate</span><b>{achievement>=110?'3.5%':achievement>=100?'3.0%':achievement>=90?'2.5%':achievement>=80?'2.0%':'0.0%'}</b></div><div className="km-result-row"><span>My sales</span><b>{money(Number(mySales)||0)}</b></div><div className="km-result-row"><span>Selected engine</span><b>{engine}</b></div><div className="km-result-note">This prototype uses simplified demonstration maths. The production engine's verified calculation logic will be integrated only after design approval.</div></article></div>}

          {screen === 'assistant' && <div className="km-assistant-layout"><div className="km-catalogue"><div className="km-panel km-catalogue-tools"><div className="km-gender"><button className="selected">Men</button><button>Women</button></div><input className="km-search km-search-wide" placeholder="Search packages, tests or markers..." value={query} onChange={e=>setQuery(e.target.value)} /><button className="km-filter">☷ Filters</button></div><div className="km-catalogue-heading"><div><h2>Explore packages</h2><p>Curated health screening options</p></div><span>{packages.filter(p=>p.name.toLowerCase().includes(query.toLowerCase())).length} packages</span></div><div className="km-package-grid">{packages.filter(p=>p.name.toLowerCase().includes(query.toLowerCase())||p.category.toLowerCase().includes(query.toLowerCase())).map(p=><article className="km-package" key={p.id}><div className={'km-package-art '+p.tone}><span>{p.id===1?'✳':p.id===2?'◇':p.id===3?'⌁':'◉'}</span><small>{p.category}</small></div><div className="km-package-body"><h3>{p.name}</h3><p>{p.detail}</p><div className="km-tags">{p.tags.map(t=><span key={t}>{t}</span>)}</div><div className="km-package-foot"><b>{money(p.price)}</b><button className={quote.includes(p.id)?'added':''} onClick={()=>setQuote(old=>old.includes(p.id)?old.filter(x=>x!==p.id):[...old,p.id])}>{quote.includes(p.id)?'✓ Added':'+ Add to quote'}</button></div></div></article>)}</div></div><aside className="km-panel km-quote"><div className="km-panel-head"><div><h2>Selected packages</h2><p>Your customer quote</p></div><span className="km-count">{quote.length}</span></div>{selectedPackages.length===0?<div className="km-empty">Select a package to build a quote.</div>:selectedPackages.map(p=><div className="km-quote-line" key={p.id}><div><b>{p.name}</b><button onClick={()=>setQuote(old=>old.filter(x=>x!==p.id))}>Remove</button></div><strong>{money(p.price)}</strong></div>)}<div className="km-quote-total"><span>Subtotal</span><b>{money(quoteTotal)}</b></div><div className="km-quote-total"><span>Discount</span><b>AED 0</b></div><div className="km-quote-grand"><span>Estimated total</span><b>{money(quoteTotal)}</b></div><button className="km-primary km-quote-button" onClick={()=>window.alert('Mockup only — quote export is not connected.')}>Prepare quote <span>→</span></button><small className="km-muted">Prices shown are demonstration values.</small></aside></div>}

          {screen === 'settings' && <div className="km-settings-layout"><article className="km-panel"><div className="km-panel-head"><div><h2>Appearance</h2><p>Choose how Kleon looks on this device</p></div></div><div className="km-setting-row"><div><b>Dark appearance</b><small>Switch between light and dark themes</small></div><button className={'km-toggle '+(dark?'on':'')} onClick={()=>setDark(!dark)}><i/></button></div></article><article className="km-panel"><div className="km-panel-head"><div><h2>Privacy & data</h2><p>Local-first by design</p></div><span className="km-status">ON DEVICE</span></div><div className="km-setting-row"><div><b>Automatic data expiry</b><small>Clear working data after one hour of inactivity</small></div><span className="km-setting-value">1 hour</span></div><div className="km-setting-row"><div><b>Data processing</b><small>Calculations run in your browser</small></div><span className="km-setting-value km-positive">Local only ✓</span></div></article></div>}
          <footer className="km-footer"><span>kleon <b>CONCEPT 01</b></span><span>Independent design exploration · Sample data only</span></footer>
        </div>
      </section>
    </main>
  )
}

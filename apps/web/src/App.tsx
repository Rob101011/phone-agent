import { useState } from 'react'
import {
  Activity,
  AudioLines,
  Building2,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Headphones,
  Phone,
  Search,
  Settings2,
  SlidersHorizontal,
} from 'lucide-react'
import './App.css'

function App() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All calls')
  const [range, setRange] = useState('Last 30 days')

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Switchboard home">
          <span className="brand-mark"><AudioLines size={19} strokeWidth={2.2} /></span>
          <span>switchboard</span>
        </a>

        <div className="workspace-picker">
          <span className="workspace-icon"><Building2 size={17} /></span>
          <span className="workspace-name">Your workspace</span>
          <ChevronDown size={15} />
        </div>

        <nav className="primary-nav" aria-label="Main navigation">
          <p className="nav-label">WORKSPACE</p>
          <a className="nav-item active" href="#calls" aria-current="page">
            <Phone size={17} />
            <span>Calls</span>
            <span className="nav-count">0</span>
          </a>
          <div className="nav-item muted" aria-disabled="true">
            <AudioLines size={17} />
            <span>Agents</span>
          </div>
          <div className="nav-item muted" aria-disabled="true">
            <Building2 size={17} />
            <span>Phone numbers</span>
          </div>
        </nav>

        <div className="sidebar-bottom">
          <div className="connection-card">
            <span className="connection-dot" />
            <div>
              <strong>Phone system</strong>
              <span>Not connected</span>
            </div>
            <Settings2 size={16} />
          </div>
          <div className="nav-item muted" aria-disabled="true">
            <CircleHelp size={17} />
            <span>Help</span>
          </div>
          <div className="user-row">
            <span className="avatar">U</span>
            <div className="user-copy"><strong>Account</strong><span>Workspace owner</span></div>
            <Settings2 size={16} />
          </div>
        </div>
      </aside>

      <main className="main-panel" id="calls">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>Calls</strong></div>
          <div className="topbar-actions">
            <span className="environment-tag"><span /> DEVELOPMENT</span>
            <span className="avatar top-avatar" aria-label="Account">U</span>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow"><Activity size={14} /> CALL OPERATIONS</div>
              <h1>Calls</h1>
              <p className="page-subtitle">Review call activity and recordings.</p>
            </div>
            <label className="date-picker">
              <CalendarDays size={16} />
              <select aria-label="Date range" value={range} onChange={(event) => setRange(event.target.value)}>
                <option>Last 7 days</option>
                <option>Last 30 days</option>
                <option>Last 90 days</option>
              </select>
              <ChevronDown size={15} className="date-chevron" />
            </label>
          </section>

          <section className="metrics" aria-label="Call metrics">
            <div className="metric"><span>Total calls</span><strong>0</strong><small>IN SELECTED PERIOD</small></div>
            <div className="metric"><span>Answered</span><strong>0</strong><small>0% ANSWER RATE</small></div>
            <div className="metric"><span>Talk time</span><strong>0 <i>min</i></strong><small>CONNECTED TIME</small></div>
            <div className="metric"><span>Recordings</span><strong>0</strong><small>AVAILABLE TO REVIEW</small></div>
          </section>

          <section className="call-section" aria-labelledby="recent-calls-title">
            <div className="section-heading">
              <div>
                <h2 id="recent-calls-title">Call history</h2>
                <p>Recent inbound and outbound calls</p>
              </div>
              <span className="call-count"><SlidersHorizontal size={15} /> 0 results</span>
            </div>

            <div className="table-toolbar">
              <label className="search-field">
                <Search size={16} />
                <input
                  type="search"
                  placeholder="Search phone number"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search phone number"
                />
                <kbd>/</kbd>
              </label>
              <div className="status-filter" role="group" aria-label="Filter calls by status">
                {['All calls', 'Answered', 'Missed'].map((item) => (
                  <button
                    className={status === item ? 'selected' : ''}
                    key={item}
                    onClick={() => setStatus(item)}
                    type="button"
                    aria-pressed={status === item}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>CONTACT</th>
                    <th>DIRECTION</th>
                    <th>AGENT</th>
                    <th>DATE &amp; TIME</th>
                    <th>DURATION</th>
                    <th>STATUS</th>
                    <th>RECORDING</th>
                  </tr>
                </thead>
              </table>
              <div className="empty-state">
                <div className="empty-icon"><Headphones size={21} /></div>
                <strong>No calls yet</strong>
                <span>Call activity will appear here.</span>
              </div>
            </div>
            <footer className="table-footer"><span>Showing 0 calls</span><span>Updated just now</span></footer>
          </section>
        </div>
      </main>
    </div>
  )
}

export default App

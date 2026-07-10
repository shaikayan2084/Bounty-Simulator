import React, { useState, useEffect, useRef } from 'react'
import { Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom'

const API = import.meta.env.VITE_API_URL || '/api'

function getToken() { return localStorage.getItem('token') }
function getHeaders() { return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` } }

async function api(url, data = null) {
  const opts = { headers: getHeaders() }
  if (data) { opts.method = 'POST'; opts.body = JSON.stringify(data) }
  const res = await fetch(API + url, opts)
  const json = await res.json()
  if (!res.ok) throw new Error(json.detail || 'Request failed')
  return json
}

// --- Login Page ---
function Login() {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState('')
  const nav = useNavigate()
  const submit = async () => {
    try {
      const data = await api('/login', { username: u, password: p })
      localStorage.setItem('token', data.token)
      localStorage.setItem('username', data.user.username)
      nav('/dashboard')
    } catch (e) { setErr(e.message) }
  }
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>🔒 Bug Bounty Simulator</h1>
        <h2>Login</h2>
        {err && <div className="error">{err}</div>}
        <input placeholder="Username" value={u} onChange={e => setU(e.target.value)} />
        <input type="password" placeholder="Password" value={p} onChange={e => setP(e.target.value)} />
        <button onClick={submit}>Login</button>
        <p>No account? <Link to="/register">Register</Link></p>
      </div>
    </div>
  )
}

// --- Register Page ---
function Register() {
  const [u, setU] = useState(''); const [e, setE] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState('')
  const nav = useNavigate()
  const submit = async () => {
    try {
      const data = await api('/register', { username: u, email: e, password: p })
      localStorage.setItem('token', data.token)
      localStorage.setItem('username', data.user.username)
      nav('/dashboard')
    } catch (e) { setErr(e.message) }
  }
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>🔒 Bug Bounty Simulator</h1>
        <h2>Register</h2>
        {err && <div className="error">{err}</div>}
        <input placeholder="Username" value={u} onChange={e => setU(e.target.value)} />
        <input placeholder="Email" value={e} onChange={e => setE(e.target.value)} />
        <input type="password" placeholder="Password" value={p} onChange={e => setP(e.target.value)} />
        <button onClick={submit}>Register</button>
        <p>Have an account? <Link to="/">Login</Link></p>
      </div>
    </div>
  )
}

// --- Dashboard ---
function Dashboard() {
  const [profile, setProfile] = useState(null)
  const [leaderboard, setLeaderboard] = useState([])
  const nav = useNavigate()

  useEffect(() => {
    api('/profile').then(setProfile).catch(() => { localStorage.clear(); nav('/') })
    api('/leaderboard').then(setLeaderboard)
  }, [])

  if (!profile) return <div className="loading">Loading...</div>

  return (
    <div className="page">
      <nav><h2>🔒 Bug Bounty Simulator</h2><div><span>Welcome, {profile.username}</span><button onClick={() => { localStorage.clear(); nav('/') }}>Logout</button></div></nav>
      <div className="dashboard">
        <div className="stats">
          <div className="stat-card"><h3>{profile.rank}</h3><p>Rank</p></div>
          <div className="stat-card"><h3>{profile.xp} XP</h3><p>Experience</p></div>
          <div className="stat-card"><h3>{profile.missions_completed}</h3><p>Completed</p></div>
          <div className="stat-card"><h3>{profile.badges.length}</h3><p>Badges</p></div>
        </div>
        <div className="dashboard-actions">
          <Link to="/missions" className="btn-primary">Start Hacking</Link>
          {profile.username === 'admin' && <Link to="/admin" className="btn-secondary">Admin Panel</Link>}
        </div>
        {profile.badges.length > 0 && (
          <div className="badges-section">
            <h3>🏆 Badges</h3>
            <div className="badge-list">{profile.badges.map((b, i) => <span key={i} className="badge">{b}</span>)}</div>
          </div>
        )}
        <div className="leaderboard">
          <h3>🏅 Leaderboard</h3>
          <table><thead><tr><th>#</th><th>User</th><th>XP</th><th>Rank</th></tr></thead>
            <tbody>{leaderboard.map((u, i) => (
              <tr key={u.id} className={u.username === profile.username ? 'highlight' : ''}>
                <td>{i + 1}</td><td>{u.username}</td><td>{u.xp}</td><td>{u.rank}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// --- Missions (Select Company + Challenge) ---
function Missions() {
  const [challenges, setChallenges] = useState([])
  const [completion, setCompletion] = useState({})
  const [filter, setFilter] = useState('All')

  useEffect(() => {
    api('/challenges').then(data => setChallenges(data))
    api('/profile').then(p => {
      setCompletion(Object.fromEntries(p.badges.map(b => [b, true])))
    }).catch(() => {})
  }, [])

  const companies = [...new Set(challenges.map(c => c.company))]
  const filtered = filter === 'All' ? challenges : challenges.filter(c => c.company === filter)

  return (
    <div className="page">
      <nav><h2>🔒 Mission Selection</h2><div><Link to="/dashboard">Dashboard</Link><button onClick={() => { localStorage.clear(); window.location.href = '/' }}>Logout</button></div></nav>
      <div className="filter-bar">
        <button className={filter === 'All' ? 'active' : ''} onClick={() => setFilter('All')}>All</button>
        {companies.map(c => <button key={c} className={filter === c ? 'active' : ''} onClick={() => setFilter(c)}>{c}</button>)}
      </div>
      <div className="challenge-grid">
        {filtered.map(ch => (
          <Link to={`/challenge/${ch.id}`} key={ch.id} className={`challenge-card difficulty-${ch.difficulty.toLowerCase()}`}>
            <h3>{ch.name}</h3>
            <p className="company">{ch.company}</p>
            <p className="difficulty">{ch.difficulty} • {ch.xp_reward} XP</p>
            <p className="category">{ch.category.replace('_', ' ')}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}

// --- Interactive Challenge Simulators ---

function SimSQLI({ ch, onExploit }) {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [res, setRes] = useState(null); const [loading, setLoading] = useState(false)
  const go = async () => {
    setLoading(true); setRes(null)
    try { const r = await api('/simulate', { challenge_id: ch.id, action: { username: u, password: p } }); setRes(r); if (r.auto_flag) onExploit(r.auto_flag) }
    catch (e) { setRes({ success: false, message: e.message }) }
    finally { setLoading(false) }
  }
  return <div className="sim-box"><h3>🔐 Secure Bank Login</h3>
    <input placeholder="Username" value={u} onChange={e => setU(e.target.value)} />
    <input type="password" placeholder="Password" value={p} onChange={e => setP(e.target.value)} />
    <button onClick={go} disabled={loading}>{loading ? 'Connecting...' : 'Login'}</button>
    {res && <div className={`sim-result ${res.success ? 'success' : 'error'}`}>
      {res.success && <span className="sim-check">✓</span>}
      <p>{res.message}</p>
      {res.sql && <pre className="sql-display">{res.sql}</pre>}
      {!res.success && <p className="sim-tip">💡 Tip: Try SQL injection in the username field</p>}
    </div>}
  </div>
}

function SimXSS({ ch, onExploit }) {
  const [comment, setComment] = useState(''); const [res, setRes] = useState(null); const [loading, setLoading] = useState(false)
  const go = async () => {
    setLoading(true); setRes(null)
    try { const r = await api('/simulate', { challenge_id: ch.id, action: { comment } }); setRes(r); if (r.auto_flag) onExploit(r.auto_flag) }
    catch (e) { setRes({ success: false, message: e.message }) }
    finally { setLoading(false) }
  }
  return <div className="sim-box"><h3>💬 SocialNet Comment Section</h3>
    <textarea placeholder="Write a comment..." value={comment} onChange={e => setComment(e.target.value)} rows={3} />
    <button onClick={go} disabled={loading}>{loading ? 'Posting...' : 'Post Comment'}</button>
    {res && <div className={`sim-result ${res.success ? 'success' : 'error'}`}>
      {res.success && <span className="sim-check">✓</span>}
      <p>{res.message}</p>
      {res.rendered && <div className="rendered-comment" dangerouslySetInnerHTML={{ __html: res.rendered }} />}
      {!res.success && <p className="sim-tip">💡 Tip: Try &lt;script&gt;alert('XSS')&lt;/script&gt;</p>}
    </div>}
  </div>
}

function SimIDOR({ ch, onExploit }) {
  const [pid, setPid] = useState(''); const [res, setRes] = useState(null); const [loading, setLoading] = useState(false)
  const go = async () => {
    setLoading(true); setRes(null)
    try { const r = await api('/simulate', { challenge_id: ch.id, action: { patient_id: Number(pid) } }); setRes(r); if (r.auto_flag) onExploit(r.auto_flag) }
    catch (e) { setRes({ success: false, message: e.message }) }
    finally { setLoading(false) }
  }
  return <div className="sim-box"><h3>🏥 HealthCare Plus Patient Records</h3>
    <p className="sim-desc">Your patient ID is 42. Try accessing other patients' records.</p>
    <div className="sim-idor-controls">
      <input type="number" placeholder="Patient ID" value={pid} onChange={e => setPid(e.target.value)} min={1} />
      <button onClick={go} disabled={loading}>{loading ? 'Fetching...' : 'View Record'}</button>
    </div>
    {res && <div className={`sim-result ${res.success ? 'success' : 'error'}`}>
      {res.success && <span className="sim-check">✓</span>}
      <p>{res.message}</p>
      {res.patient && <div className="patient-data"><pre>{JSON.stringify(res.patient, null, 2)}</pre></div>}
      {!res.success && <p className="sim-tip">💡 Tip: Try IDs higher than 100</p>}
    </div>}
  </div>
}

function SimWeakPassword({ ch, onExploit }) {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [res, setRes] = useState(null); const [loading, setLoading] = useState(false)
  const go = async () => {
    setLoading(true); setRes(null)
    try { const r = await api('/simulate', { challenge_id: ch.id, action: { username: u, password: p } }); setRes(r); if (r.auto_flag) onExploit(r.auto_flag) }
    catch (e) { setRes({ success: false, message: e.message }) }
    finally { setLoading(false) }
  }
  return <div className="sim-box"><h3>🔑 CorpNet Systems Employee Login</h3>
    <p className="sim-desc">Recon found usernames: john, jane, admin. One uses a very weak password.</p>
    <input placeholder="Username" value={u} onChange={e => setU(e.target.value)} />
    <input type="password" placeholder="Password" value={p} onChange={e => setP(e.target.value)} />
    <button onClick={go} disabled={loading}>{loading ? 'Authenticating...' : 'Login'}</button>
    {res && <div className={`sim-result ${res.success ? 'success' : 'error'}`}>
      {res.success && <span className="sim-check">✓</span>}
      <p>{res.message}</p>
      {!res.success && <p className="sim-tip">💡 Tip: Try 'john' with a common password</p>}
    </div>}
  </div>
}

function SimDirectory({ ch, onExploit }) {
  const [path, setPath] = useState(''); const [res, setRes] = useState(null); const [loading, setLoading] = useState(false)
  const go = async () => {
    setLoading(true); setRes(null)
    try { const r = await api('/simulate', { challenge_id: ch.id, action: { path } }); setRes(r); if (r.auto_flag) onExploit(r.auto_flag) }
    catch (e) { setRes({ success: false, message: e.message }) }
    finally { setLoading(false) }
  }
  return <div className="sim-box"><h3>📁 OnlineShop Directory Browser</h3>
    <p className="sim-desc">robots.txt reveals disallowed paths: /admin, /backup, /config</p>
    <div className="sim-dir-controls">
      <span className="dir-prefix">/</span>
      <input placeholder="path (e.g. backup)" value={path} onChange={e => setPath(e.target.value)} />
      <button onClick={go} disabled={loading}>{loading ? 'Browsing...' : 'Browse'}</button>
    </div>
    {res && <div className={`sim-result ${res.success ? 'success' : 'error'}`}>
      {res.success && <span className="sim-check">✓</span>}
      <p>{res.message}</p>
      {res.contents && <div className="dir-contents"><strong>Directory contents:</strong><ul>{res.contents.map((f, i) => <li key={i}>{f}</li>)}</ul></div>}
      {!res.success && <p className="sim-tip">💡 Tip: Check robots.txt — try /backup</p>}
    </div>}
  </div>
}

function SimJWT({ ch, onExploit }) {
  const [token, setToken] = useState(''); const [res, setRes] = useState(null); const [loading, setLoading] = useState(false)
  const go = async () => {
    setLoading(true); setRes(null)
    try { const r = await api('/simulate', { challenge_id: ch.id, action: { token } }); setRes(r); if (r.auto_flag) onExploit(r.auto_flag) }
    catch (e) { setRes({ success: false, message: e.message }) }
    finally { setLoading(false) }
  }
  const encodeBase64 = (obj) => btoa(JSON.stringify(obj)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
  const genJWT = () => {
    const h = encodeBase64({"alg":"none"})
    const p = encodeBase64({"sub":"admin"})
    setToken(`${h}.${p}.`)
  }
  return <div className="sim-box"><h3>🪙 APIGateway JWT Forge</h3>
    <p className="sim-desc">The API uses JWT authentication. Forge a token to access admin endpoints.</p>
    <textarea placeholder="Paste your JWT here..." value={token} onChange={e => setToken(e.target.value)} rows={2} />
    <div className="sim-jwt-actions">
      <button className="btn-small" onClick={genJWT}>Generate alg:none Token</button>
      <button onClick={go} disabled={loading}>{loading ? 'Verifying...' : 'Send Token'}</button>
    </div>
    {res && <div className={`sim-result ${res.success ? 'success' : 'error'}`}>
      {res.success && <span className="sim-check">✓</span>}
      <p>{res.message}</p>
      {res.decoded && <pre className="jwt-decoded">{JSON.stringify(res.decoded, null, 2)}</pre>}
      {!res.success && <p className="sim-tip">💡 Tip: Click "Generate" and send the token</p>}
    </div>}
  </div>
}

function SimFileUpload({ ch, onExploit }) {
  const [filename, setFilename] = useState(''); const [res, setRes] = useState(null); const [loading, setLoading] = useState(false)
  const go = async () => {
    setLoading(true); setRes(null)
    try { const r = await api('/simulate', { challenge_id: ch.id, action: { filename } }); setRes(r); if (r.auto_flag) onExploit(r.auto_flag) }
    catch (e) { setRes({ success: false, message: e.message }) }
    finally { setLoading(false) }
  }
  return <div className="sim-box"><h3>📤 CloudStorage Pro File Upload</h3>
    <p className="sim-desc">Upload a file to the server. Only certain extensions are allowed.</p>
    <input placeholder="Filename (e.g. shell.php.jpg)" value={filename} onChange={e => setFilename(e.target.value)} />
    <button onClick={go} disabled={loading}>{loading ? 'Uploading...' : 'Upload'}</button>
    {res && <div className={`sim-result ${res.success ? 'success' : 'error'}`}>
      {res.success && <span className="sim-check">✓</span>}
      <p>{res.message}</p>
      {!res.success && <p className="sim-tip">💡 Tip: Try double extension like shell.php.jpg</p>}
    </div>}
  </div>
}

function SimCSRF({ ch, onExploit }) {
  const [origin, setOrigin] = useState('https://evil.com'); const [email, setEmail] = useState('attacker@evil.com'); const [res, setRes] = useState(null); const [loading, setLoading] = useState(false)
  const go = async () => {
    setLoading(true); setRes(null)
    try { const r = await api('/simulate', { challenge_id: ch.id, action: { origin, email } }); setRes(r); if (r.auto_flag) onExploit(r.auto_flag) }
    catch (e) { setRes({ success: false, message: e.message }) }
    finally { setLoading(false) }
  }
  return <div className="sim-box"><h3>📧 EmailService Inc - CSRF Attack</h3>
    <p className="sim-desc">Craft a cross-origin request to change the admin's email.</p>
    <input placeholder="Origin" value={origin} onChange={e => setOrigin(e.target.value)} />
    <input placeholder="New Email" value={email} onChange={e => setEmail(e.target.value)} />
    <button onClick={go} disabled={loading}>{loading ? 'Sending...' : 'Send Forged Request'}</button>
    {res && <div className={`sim-result ${res.success ? 'success' : 'error'}`}>
      {res.success && <span className="sim-check">✓</span>}
      <p>{res.message}</p>
      {res.origin_detected && <p className="sim-detail">Origin detected: {res.origin_detected}</p>}
      {!res.success && <p className="sim-tip">💡 Tip: Use a different origin (e.g. https://evil.com)</p>}
    </div>}
  </div>
}

// --- Hacker Terminal Overlay ---
function HackScreen({ flag, challengeName, xp, onDone }) {
  const [lines, setLines] = useState([])
  const [visible, setVisible] = useState(true)
  const lineIndex = useRef(0)

  const script = [
    { text: '', delay: 400 },
    { text: `root@kali ~ $ ./exploit --target "${challengeName}"`, delay: 60 },
    { text: '', delay: 200 },
    { text: '[+] Initializing exploit module...', delay: 40 },
    { text: '[+] Scanning target vulnerabilities...', delay: 30 },
    { text: '[!] WARNING: Intrusion detection system detected', delay: 50 },
    { text: '[+] Bypassing firewall... OK', delay: 40 },
    { text: '[+] Bypassing authentication...', delay: 60 },
    { text: '[+] Injecting payload...', delay: 35 },
  ]

  useEffect(() => {
    if (lineIndex.current >= script.length) return
    const line = script[lineIndex.current]
    const idx = lineIndex.current
    let charPos = 0

    const interval = setInterval(() => {
      charPos++
      setLines(prev => {
        const copy = [...prev]
        copy[idx] = line.text.substring(0, charPos)
        return copy
      })
      if (charPos >= line.text.length) {
        clearInterval(interval)
        lineIndex.current++
        if (idx === script.length - 1) {
          setTimeout(() => {
            setLines(prev => [...prev,
              '',
              '  ╔═══════════════════════════════════════╗',
              '  ║          ACCESS GRANTED              ║',
              `  ║  FLAG: ${flag.padEnd(29)}║`,
              '  ║                                      ║',
              `  ║  +${xp} XP earned                     ║`,
              '  ╚═══════════════════════════════════════╝',
              '',
              'root@kali ~ $ █',
            ])
            setTimeout(() => {
              setVisible(false)
              onDone()
            }, 2500)
          }, 500)
        }
      }
    }, line.delay)
    return () => clearInterval(interval)
  }, [])

  if (!visible) return null

  return (
    <div className="hack-overlay">
      <div className="hack-terminal">
        <div className="hack-terminal-header">
          <span className="hack-terminal-dot red" />
          <span className="hack-terminal-dot yellow" />
          <span className="hack-terminal-dot green" />
          <span className="hack-terminal-title">root@kali: ~</span>
        </div>
        <div className="hack-terminal-body">
          {lines.map((l, i) => (
            <div key={i} className={`hack-line ${l.includes('FLAG:') ? 'hack-flag' : ''} ${l.includes('ACCESS GRANTED') ? 'hack-success' : ''} ${l.includes('WARNING') ? 'hack-warn' : ''} ${l.includes('root@kali') ? 'hack-prompt' : ''}`}>
              {l}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const SIMULATORS = {
  sql_injection: SimSQLI, xss: SimXSS, idor: SimIDOR,
  weak_password: SimWeakPassword, directory_discovery: SimDirectory,
  jwt: SimJWT, file_upload: SimFileUpload, csrf: SimCSRF,
}

// --- Challenge Detail ---
function Challenge() {
  const [ch, setCh] = useState(null)
  const [hintLvl, setHintLvl] = useState(0)
  const [flag, setFlag] = useState('')
  const [msg, setMsg] = useState('')
  const [showSolution, setShowSolution] = useState(false)
  const [recon, setRecon] = useState(null)
  const [completed, setCompleted] = useState(false)
  const [hackScreen, setHackScreen] = useState(null)
  const submittedRef = useRef(false)
  const id = window.location.pathname.split('/').pop()
  const nav = useNavigate()
  const SimComponent = ch ? SIMULATORS[ch.category] : null

  useEffect(() => {
    api(`/challenges/${id}`).then(data => { setCh(data); if (data.recon_data) setRecon(JSON.parse(data.recon_data)) }).catch(() => nav('/missions'))
  }, [id])

  const submitToBackend = async (flagValue) => {
    try {
      const data = await api(`/challenges/${id}/submit`, { flag: flagValue })
      submittedRef.current = true
      return data
    } catch (e) {
      setMsg(`❌ ${e.message}`)
      return null
    }
  }

  const doManualSubmit = async () => {
    const data = await submitToBackend(flag)
    if (data) {
      setHackScreen({ flag, challengeName: ch.name, xp: data.xp_earned })
    }
  }

  const handleExploit = (autoFlag) => {
    setFlag(autoFlag)
    setHackScreen({ flag: autoFlag, challengeName: ch.name, xp: ch.xp_reward })
  }

  const handleHackDone = async () => {
    setHackScreen(null)
    if (!submittedRef.current) {
      const data = await submitToBackend(flag)
      if (data) {
        setCompleted(true)
        setMsg(`✅ ${data.message} (+${data.xp_earned} XP)`)
      }
    } else {
      setCompleted(true)
      setMsg('✅ Challenge completed!')
    }
  }

  if (!ch) return <div className="loading">Loading...</div>

  return (
    <div className="page">
      <nav><h2>🔒 {ch.name}</h2><div><Link to="/missions">Missions</Link><Link to="/dashboard">Dashboard</Link></div></nav>
      <div className="challenge-detail">
        <div className="challenge-meta">
          <span className={`diff-${ch.difficulty.toLowerCase()}`}>{ch.difficulty}</span>
          <span>{ch.company}</span>
          <span>{ch.xp_reward} XP</span>
          <span>{ch.category.replace('_', ' ')}</span>
        </div>
        <p className="challenge-desc">{ch.description}</p>

        {recon && (
          <div className="recon-section">
            <h3>🔍 Reconnaissance</h3>
            <div className="recon-grid">
              {recon.technologies && <div><strong>Technologies:</strong> {recon.technologies.join(', ')}</div>}
              {recon.server && <div><strong>Server:</strong> {recon.server}</div>}
              {recon.robots_txt && <div className="code-block"><strong>robots.txt:</strong> {recon.robots_txt}</div>}
              {recon.hidden_pages && <div><strong>Hidden Pages:</strong> {recon.hidden_pages.join(', ')}</div>}
              {recon.http_headers && <div><strong>HTTP Headers:</strong><pre>{JSON.stringify(recon.http_headers, null, 2)}</pre></div>}
              {recon.endpoints && <div><strong>Endpoints:</strong> {recon.endpoints.join(', ')}</div>}
              {recon.users && <div><strong>Discovered Users:</strong> {recon.users.join(', ')}</div>}
              {recon.upload_path && <div><strong>Upload Path:</strong> {recon.upload_path}</div>}
            </div>
          </div>
        )}

        {SimComponent && !completed && (
          <div className="sim-section">
            <h3>🎮 Interactive Simulation</h3>
            <SimComponent ch={ch} onExploit={handleExploit} />
          </div>
        )}

        <div className="flag-submit">
          <h3>🎯 Submit Flag</h3>
          <input placeholder="Enter flag (e.g., FLAG{...})" value={flag} onChange={e => setFlag(e.target.value)} disabled={completed} />
          <button onClick={doManualSubmit} disabled={completed || !flag}>Submit</button>
          {msg && <div className="msg">{msg}</div>}
        </div>

        <div className="hints-section">
          <h3>💡 Hints</h3>
          {[ch.hint1, ch.hint2, ch.hint3].map((h, i) => (
            hintLvl > i ? <div key={i} className="hint">Hint {i + 1}: {h}</div> : null
          ))}
          {hintLvl < 3 && <button className="btn-small" onClick={() => setHintLvl(hintLvl + 1)}>Show Next Hint</button>}
        </div>

        <div className="solution-section">
          <button className="btn-small" onClick={() => setShowSolution(!showSolution)}>
            {showSolution ? 'Hide' : 'Show'} Solution
          </button>
          {showSolution && <div className="solution"><strong>Solution:</strong> {ch.solution}</div>}
        </div>

        <div className="learning-section">
          <h3>📚 What You Learned</h3>
          <p>{ch.learning}</p>
        </div>
      </div>
      {hackScreen && (
        <HackScreen
          flag={hackScreen.flag}
          challengeName={hackScreen.challengeName}
          xp={hackScreen.xp}
          onDone={handleHackDone}
        />
      )}
    </div>
  )
}

// --- Admin Panel ---
function Admin() {
  const [users, setUsers] = useState([])
  const [challenges, setChallenges] = useState([])
  const [form, setForm] = useState({ name: '', company: '', category: '', difficulty: 'Easy', description: '', xp_reward: 50, flag: '', hint1: '', hint2: '', hint3: '', solution: '', learning: '', recon_data: '' })
  const [msg, setMsg] = useState('')

  const load = () => { api('/admin/users').then(setUsers).catch(() => setMsg('Admin access required')); api('/challenges').then(setChallenges) }
  useEffect(load, [])

  const createChallenge = async () => {
    try { await api('/admin/challenges', {...form, xp_reward: Number(form.xp_reward)}); setMsg('Challenge created!'); load() }
    catch (e) { setMsg(e.message) }
  }

  const reset = async () => {
    if (confirm('Reset all scores?')) { await api('/admin/reset'); load(); setMsg('Scores reset') }
  }

  return (
    <div className="page">
      <nav><h2>🔒 Admin Panel</h2><div><Link to="/dashboard">Dashboard</Link></div></nav>
      {msg && <div className="msg">{msg}</div>}
      <div className="admin-grid">
        <div className="admin-section">
          <h3>Users ({users.length})</h3>
          <table><thead><tr><th>ID</th><th>Username</th><th>XP</th><th>Rank</th></tr></thead>
            <tbody>{users.map(u => <tr key={u.id}><td>{u.id}</td><td>{u.username}</td><td>{u.xp}</td><td>{u.rank}</td></tr>)}</tbody>
          </table>
          <button className="btn-danger" onClick={reset}>Reset All Scores</button>
        </div>
        <div className="admin-section">
          <h3>Create Challenge</h3>
          <div className="ch-form">
            {['name','company','category','difficulty','flag'].map(f => (
              <input key={f} placeholder={f.replace('_',' ')} value={form[f]} onChange={e => setForm({...form, [f]: e.target.value})} />
            ))}
            <textarea placeholder="Description" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
            <input type="number" placeholder="XP Reward" value={form.xp_reward} onChange={e => setForm({...form, xp_reward: e.target.value})} />
            {['hint1','hint2','hint3','solution','learning'].map(f => (
              <textarea key={f} placeholder={f} value={form[f]} onChange={e => setForm({...form, [f]: e.target.value})} rows={2} />
            ))}
            <textarea placeholder="Recon data (JSON)" value={form.recon_data} onChange={e => setForm({...form, recon_data: e.target.value})} rows={3} />
            <button onClick={createChallenge}>Create Challenge</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// --- App with Routes ---
export default function App() {
  const token = getToken()
  return (
    <Routes>
      <Route path="/" element={token ? <Navigate to="/dashboard" /> : <Login />} />
      <Route path="/register" element={token ? <Navigate to="/dashboard" /> : <Register />} />
      <Route path="/dashboard" element={token ? <Dashboard /> : <Navigate to="/" />} />
      <Route path="/missions" element={token ? <Missions /> : <Navigate to="/" />} />
      <Route path="/challenge/:id" element={token ? <Challenge /> : <Navigate to="/" />} />
      <Route path="/admin" element={token ? <Admin /> : <Navigate to="/" />} />
    </Routes>
  )
}

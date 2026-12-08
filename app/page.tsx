'use client';
import { useEffect, useState, FormEvent } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { Button } from '../components/ui/button';
import Calendar from './calendar';
import PayTable from './pay-table';
import Planner from './planner';
import type { Portal, Row, Person } from './types';

const pages = ['Dashboard', 'My Profile', 'Leave', 'Calendar', 'Payroll', 'Attendance', 'Directory', 'Performance', 'Benefits', 'Learning', 'Helpdesk', 'Documents', 'News', 'Settings'];
const kinds: Record<string, string[]> = { 'My Profile': ['Profile change'], Leave: ['Leave'], Calendar: ['Calendar'], Payroll: ['Reimbursement', 'Tax declaration'], Attendance: ['Timesheet', 'WFH', 'Regularization'], Benefits: ['Dependent'], Helpdesk: ['Ticket'], Performance: ['Feedback'] };
const options: Record<string, string[]> = { 'Profile change': ['phone', 'emergency', 'skills', 'education'], Ticket: ['Asset', 'Access', 'Software'], Regularization: ['Missing attendance'], WFH: ['Work from home'] };
const pdf = (id: string) => '/api/portal?pdf=' + encodeURIComponent(id);
function Logo() {
  const [fallback, setFallback] = useState(false);
  return (
    <div className="brand-logos">
      {fallback ? (
        <strong className="wordmark">Micron</strong>
      ) : (
        <img
          className="logo"
          src="/assets/mlogo.png"
          width="110"
          height="38"
          alt="Micron"
          onError={() => setFallback(true)}
        />
      )}
      <span className="sematrix-lockup">
        <img src="/assets/sematrix.png" width="38" height="38" alt="" />
        <strong>Sematrix</strong>
      </span>
    </div>
  );
}
function WorkspaceLoader() {
  return <main className="workspace-loader" aria-busy="true" aria-label="Loading employee workspace">
    <div className="placeholder-banner" /><div className="placeholder-grid">
      {[1, 2, 3].map(n => <div key={n} />)}
    </div><span role="status">Loading your workspace…</span>
  </main>;
}
function Org({ people, root }: { people: Person[]; root: Person }) { const children = people.filter(p => p.manager === root.id); return <details><summary>{root.name} · {root.title}</summary><div className="branch">{children.length ? children.map(p => <Org key={p.id} people={people} root={p} />) : 'Individual contributor'}</div></details> }
function Chart({ rows, dark = false }: { rows: Row[]; dark?: boolean }) {
  const tickColor = dark ? '#cbd5e1' : '#475569';
  return <div style={{ height: 200 }}><ResponsiveContainer width="100%" height="100%"><BarChart data={rows.map(r => ({ month: r.start.slice(0, 7), net: net(r) }))}><XAxis dataKey="month" tick={{ fill: tickColor, fontSize: 12 }} /><YAxis tick={{ fill: tickColor, fontSize: 12 }} /><Tooltip /><Bar dataKey="net" fill="#7c3aed" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>;
}
function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => '"' + String(v).replace(/"/g, '""') + '"';
  const csv = [headers.map(escape).join(','), ...rows.map(r => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
function net(r: Row) { const b = JSON.parse(r.body); if ('Gross salary' in b) return b['Gross salary'] - b['MBA tuition deduction']; return b.basic + b.hra + b.allowance - b.pf - b.professionalTax - b.tds; }
const rupee = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
function nextPayday(today: string) {
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7)), d = Number(today.slice(8, 10));
  const target = d <= 7 ? new Date(y, m - 1, 1) : new Date(y, m, 1);
  return '1–7 ' + target.toLocaleDateString('en-IN', { month: 'short' });
}
function formatCountdown(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}
function MicrosoftAuthLogo() {
  return (
    <svg width="40" height="40" viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="msAuthGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <path d="M24 4L8 10.5V22.5C8 33.2 14.8 42.3 24 45C33.2 42.3 40 33.2 40 22.5V10.5L24 4Z" fill="url(#msAuthGrad)" />
      <rect x="17" y="21" width="14" height="11" rx="2.5" fill="#ffffff" />
      <path d="M20 21V18C20 15.8 21.8 14 24 14C26.2 14 28 15.8 28 18V21" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="24" cy="26.5" r="1.8" fill="#0284c7" />
    </svg>
  );
}
function GoogleAuthLogo() {
  return (
    <svg width="40" height="40" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />
      <path d="M24 9V24" stroke="#4285F4" strokeWidth="5.2" strokeLinecap="round" />
      <path d="M24 24L37 16.5" stroke="#EA4335" strokeWidth="5.2" strokeLinecap="round" />
      <path d="M24 24L37 31.5" stroke="#FBBC05" strokeWidth="5.2" strokeLinecap="round" />
      <path d="M24 24V39" stroke="#34A853" strokeWidth="5.2" strokeLinecap="round" />
      <path d="M24 24L11 31.5" stroke="#4285F4" strokeWidth="5.2" strokeLinecap="round" />
      <path d="M24 24L11 16.5" stroke="#EA4335" strokeWidth="5.2" strokeLinecap="round" />
      <circle cx="24" cy="24" r="4.2" fill="#ffffff" />
    </svg>
  );
}
export default function Page() {
  const [data, set] = useState<Portal | null>(null), [screen, stage] = useState('loading'), [page, go] = useState('Dashboard'), [busy, wait] = useState(false), [notice, msg] = useState(''), [query, search] = useState(''), [kind, choose] = useState(''), [help, assist] = useState(''), [showLogin, sign] = useState(true), [now, setNow] = useState(() => Date.now()), [theme, setTheme] = useState('violet'), [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  async function refresh() { const r = await fetch('/api/portal', { cache: 'no-store' }); const v = await r.json(); if (r.status === 401) { set(null); stage('login') } else if (v.change) { set(null); stage('change') } else if (r.ok) { set(v); stage('ready') } else throw Error('Could not load the workspace'); }
  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('portal-theme') : null;
    if (saved) { setTheme(saved); document.documentElement.dataset.theme = saved; }
    refresh().catch(() => { stage('error'); msg('Unable to load the workspace. Check the database setup.') });
  }, []);
  function changeTheme(next: string) {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem('portal-theme', next);
  }
  useEffect(() => {
    if (!data?.passwordUnlockAt || data.passwordUnlockAt <= Date.now()) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [data?.passwordUnlockAt]);
  function nav(p: string) { go(p); choose(kinds[p]?.[0] || ''); search(''); msg(''); if (['Payroll', 'My Profile'].includes(p)) fetch('/api/portal?sensitive=' + encodeURIComponent(p)).catch(() => { }); }
  async function send(input: Record<string, unknown>) { wait(true); msg(''); try { const r = await fetch('/api/portal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) }); const b = await r.json(); if (!r.ok) { if (r.status === 401) await refresh(); throw Error(b.error) } await refresh(); if (input.action === 'logout' || input.action === 'login') { go('Dashboard'); choose(''); search(''); assist(''); } msg(input.action === 'logout' ? 'Signed out.' : 'Saved.'); return true; } catch (e) { msg(e instanceof Error ? e.message : 'Request failed'); return false; } finally { wait(false) } }
  async function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const f = e.currentTarget, fields = Object.fromEntries(new FormData(f)); let file = ''; if (fields.file instanceof File && fields.file.size) { if (fields.file.size > 250000) { msg('Choose a PDF smaller than 250 KB.'); return; } file = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(fields.file as File); }); } const ok = await send({ ...fields, action: 'create', kind, half: fields.half === 'on', amount: Number(fields.amount || 0), file }); if (ok) f.reset(); }
  const me = data?.me, own = data?.own || [], directory = data?.directory || [], team = data?.team || [];
  const by = (k: string) => own.filter(r => r.kind === k);
  const limits = { ...data?.limits }; by('Policy').forEach(r => limits[r.title] = JSON.parse(r.body).days);
  const balance = (name: string) => limits[name] - by('Leave').filter(r => r.title === name && ['Pending', 'Approved'].includes(r.status)).reduce((s, r) => s + JSON.parse(r.body).days, 0);
  const name = (id: string) => directory.find(p => p.id === id)?.name || id;
  const available = [...pages, ...(me?.role === 'MANAGER' ? ['Manager'] : me?.role === 'HR_ADMIN' ? ['Manager', 'HR Admin'] : [])];
  const pending = team.filter(r => r.status === 'Pending' && r.owner !== me?.id);
  const events = [
    ...by('Calendar'),
    ...by('Leave').filter(r => ['Approved', 'Pending'].includes(r.status)).map(r => ({ ...r, title: r.status === 'Pending' ? 'Your leave (Pending)' : 'Your leave', status: r.status })),
    ...by('WFH').filter(r => ['Approved', 'Pending'].includes(r.status)).map(r => ({ ...r, title: r.status === 'Pending' ? 'WFH (Pending)' : 'WFH', status: r.status })),
    ...by('Regularization').filter(r => ['Approved', 'Pending'].includes(r.status)).map(r => ({ ...r, title: r.status === 'Pending' ? 'Regularization (Pending)' : 'Regularization', status: r.status })),
    ...(data?.away || []).map(r => ({ ...r, title: name(r.owner) + ' · away', status: 'Approved' })),
    ...team.filter(r => r.kind === 'Leave' && r.status === 'Approved' && r.owner !== me?.id && !data?.away.some(a => a.id === r.id)).map(r => ({ ...r, title: name(r.owner) + ' · away', status: 'Approved' })),
  ];
  function list(rows: Row[], review = false) { return <div className="records">{!rows.length && <p>No records yet.</p>}{rows.map(r => { const b = JSON.parse(r.body); return <article key={r.id}><div><div className="record-head"><strong>{r.title}</strong><span className={'status-badge ' + r.status}>{r.status}</span></div><small>{review ? name(r.owner) + ' · ' : ''}{r.start}{r.end && r.end !== r.start ? ' – ' + r.end : ''}</small>{b.note && <p>{b.note}</p>}{b.decisionNote && <p className="decision-note">Reviewer note: {b.decisionNote}</p>}{b.summary || b.feedback || b.cover}{typeof b.progress === 'number' && <label>Progress · {b.progress}% <progress value={b.progress} max="100" /></label>}{b.file && <a href={b.file} download="attachment.pdf">Download attachment</a>}{b.in && <small>{new Date(b.in).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })} – {b.out ? new Date(b.out).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) : 'On shift'} IST</small>}{b.amount > 0 && <small>{r.kind === 'Timesheet' ? b.amount + ' hours' : rupee(b.amount)}</small>}</div><div className="record-actions">{review && r.status === 'Pending' ? <><input className="decision-input" aria-label="Reviewer note" placeholder="Optional note" value={decisionNotes[r.id] || ''} onChange={e => setDecisionNotes(prev => ({ ...prev, [r.id]: e.target.value }))} />{['Approved', 'Rejected'].map(t => <button disabled={busy} key={t} onClick={() => send({ action: 'decision', id: r.id, title: t, note: decisionNotes[r.id] || '' })}>{t === 'Approved' ? 'Approve' : 'Reject'}</button>)}</> : r.kind === 'Leave' && r.status === 'Pending' ? <button disabled={busy} onClick={() => send({ action: 'cancel', id: r.id })}>Cancel</button> : ['Learning', 'Benefits', 'Performance'].includes(r.kind) && ['Active', 'Assigned', 'Eligible'].includes(r.status) ? <button disabled={busy} onClick={() => send({ action: 'complete', id: r.id })}>{r.kind === 'Benefits' ? 'Enroll' : 'Mark complete'}</button> : null}</div></article> })}</div> }
  const actionTitles: Record<string, string> = { 'My Profile': 'Profile Update Request', Leave: 'Apply for Leave', Payroll: 'Claims & Tax Declarations', Attendance: 'Work & Shift Requests', Benefits: 'Register Dependent', Helpdesk: 'Raise Support Ticket', Performance: 'Share Feedback' };
  const actionForm = kinds[page] && <section className="card futuristic-action"><div className="action-head"><div><small className="panel-kicker">QUICK ACTION</small><h2>{actionTitles[page] || 'Quick Request'}</h2></div>{kinds[page].length > 1 && <div className="pill-tabs" role="tablist" aria-label="Entry type">{kinds[page].map(k => <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => choose(k)}>{k}</button>)}</div>}</div><form onSubmit={submit} key={page + kind} className="futuristic-form"><div className="form-row"><label>{kind === 'Profile change' ? 'Field to update' : kind === 'Leave' ? 'Leave type' : 'Title or category'}{(options[kind] || kind === 'Leave') ? <select name="title">{(options[kind] || Object.keys(limits)).map(t => <option key={t}>{t}</option>)}</select> : <input required name="title" maxLength={150} placeholder="Enter a short title" />}</label>{['Timesheet', 'Reimbursement', 'Tax declaration'].includes(kind) && <label>{kind === 'Timesheet' ? 'Hours' : 'Amount in INR'}<input name="amount" type="number" min=".01" step=".01" required placeholder="0.00" /></label>}</div>{['Leave', 'Calendar', 'Regularization', 'WFH', 'Timesheet'].includes(kind) && <div className="form-row"><label>Start date<input type="date" required name="start" /></label>{['Leave', 'Calendar', 'WFH'].includes(kind) && <label>End date<input type="date" required name="end" /></label>}</div>}{kind === 'Leave' && <div className="form-row"><label className="inline-check"><input type="checkbox" name="half" /> Half day (0.5 day)</label><label>Supporting PDF (optional)<input name="file" type="file" accept="application/pdf" /></label></div>}<label>{kind === 'Profile change' ? 'New value' : 'Details'}<textarea name="note" maxLength={1200} required={['Leave', 'Profile change', 'Ticket'].includes(kind)} placeholder="Add details or notes..." /></label><div className="form-actions"><button disabled={busy} className="primary">Submit {kind.toLowerCase()}</button></div></form></section>;
  const payments = by('Payroll').sort((a, b) => a.start.localeCompare(b.start));
  const logform = <form onSubmit={async e => { e.preventDefault(); const fields = Object.fromEntries(new FormData(e.currentTarget)); await send({ ...fields, action: screen === 'change' || page === 'Settings' && me ? 'password' : 'login' }) }}>{screen !== 'change' && !me && <label>Enter your email address<input type="email" name="email" autoComplete="username" required /></label>}<label>{screen === 'change' || me ? 'New password (12 or more characters)' : 'Password'}<input name="password" type="password" minLength={screen === 'change' || me ? 12 : 1} maxLength={72} autoComplete={screen === 'change' || me ? 'new-password' : 'current-password'} required /></label><Button disabled={busy}>{busy ? <span className="spinner" /> : null}{screen === 'change' || me ? 'Update password' : 'Sign in'}</Button></form>;
  const unreadNotifs = (data?.notificationsReadAt ? 0 : pending.length + by('News').length);
  const twoFactor = data?.twoFactor || { microsoft: false, google: false };
  return <>{busy && <div className="request-progress" role="status" aria-label="Processing request" />}<header><div className="brand"><Logo /><span>Employee Portal</span></div><nav><select aria-label="Color theme" className="theme-select" value={theme} onChange={e => changeTheme(e.target.value)}><option value="violet">Micron Violet</option><option value="ocean">Ocean Blue</option><option value="emerald">Emerald</option><option value="midnight">Midnight Dark</option></select>{me ? <><button onClick={() => nav('Calendar')}>Calendar</button><button aria-label="Notifications" onClick={() => nav('Notifications')}>♢ {unreadNotifs}</button><Menu.Root><Menu.Trigger className="avatar" aria-label="Account menu">{me.name.split(' ').map(x => x[0]).join('')}</Menu.Trigger><Menu.Portal><Menu.Content className="menu">{['My Profile', 'Settings', 'Sign out'].map(s => <Menu.Item key={s} onSelect={() => s === 'Sign out' ? void send({ action: 'logout' }) : nav(s)}>{s}</Menu.Item>)}</Menu.Content></Menu.Portal></Menu.Root></> : <button onClick={() => sign(true)}>Sign in</button>}</nav></header>
    {screen === 'loading' ? <WorkspaceLoader /> : screen === 'error' ? <main><button onClick={() => location.reload()}>Retry connection</button></main> : !me || !data ? <main className="landing"><section className="intro"><small>EMPLOYEE SELF-SERVICE</small><h1>Your workday<br />starts here.</h1><p>Access your calendar, pay and people services.</p></section>{showLogin && <section className="signin card"><h2>{screen === 'change' ? 'Set your password' : 'Sign in'}</h2><p>Use your account credentials.</p>{logform}<div className="support"><button onClick={() => assist('For this local, contact the person administering your installation to reset your password.')}>Forgot Password?</button><button onClick={() => assist('For sign-in support, use the seeded email and temporary password listed in the project README.')}>Unable to sign in? Visit Support</button></div>{help && <p>{help}</p>}</section>}</main> :
      <div className="shell"><aside><label>Search workspace<input value={query} onChange={e => search(e.target.value)} placeholder="Pages or people" /></label>{available.filter(p => p.toLowerCase().includes(query.toLowerCase())).map(p => <button aria-current={page === p ? 'page' : undefined} onClick={() => nav(p)} key={p}>{p}</button>)}{query && directory.filter(p => p.name.toLowerCase().includes(query.toLowerCase())).map(p => <button key={p.id} onClick={() => { nav('Directory'); search(p.name) }}>{p.name}</button>)}</aside><main key={page} className="view"><section className="hero"><small>{me.department.toUpperCase()}</small><h1>{page === 'Dashboard' ? 'Hello, ' + me.name.split(' ')[0] + '.' : page}</h1><p>{page === 'Dashboard' ? me.title + ' · ' + me.details.location : me.name + ' · ' + me.id}</p></section>
        {page === 'Dashboard' && <><Planner data={data} navigate={nav} /><div className="tiles">{[['Casual leave', balance('Casual') + ' days', 'Leave'], ['Next payday', nextPayday(data.today), 'Payroll'], ['Pending approvals', me.role === 'EMPLOYEE' ? own.filter(r => r.status === 'Pending').length : pending.length, me.role === 'EMPLOYEE' ? 'Leave' : 'Manager']].map(([t, v, p]) => <button key={t} onClick={() => nav(String(p))}><small>{t}</small><strong>{v}</strong></button>)}</div><div className="dashboard-grid"><section className="card"><h2>Quick actions</h2><div className="quick-actions-grid">{['Leave', 'Calendar', 'Attendance', 'Helpdesk'].map(p => <button key={p} onClick={() => nav(p)}>{p} →</button>)}</div></section><section className="card"><h2>Holidays ahead</h2>{list(by('Calendar').filter(r => r.status === 'Holiday' && r.start >= data.today))}</section><section className="card"><h2>Celebrations</h2><p>Your birthday · <strong>{me.details.birthday}</strong></p><p>Work anniversary · <strong>{me.details.joined.slice(5)}</strong></p></section></div></>}
        {['Dashboard', 'News', 'Notifications'].includes(page) && <section className="card"><div className="section-head-row"><h2>{page === 'Notifications' ? 'Notifications & Announcements' : 'Announcements'}</h2>{page === 'Notifications' && <button type="button" disabled={busy} onClick={() => send({ action: 'read_notifications' })}>Mark all as read</button>}</div>{list(by('News'))}{page === 'Notifications' && list(own.filter(r => ['Approved', 'Rejected', 'Pending'].includes(r.status)))}</section>}
        {page === 'My Profile' && <section className="card"><h2>{me.name}</h2><p>{me.email} · {me.title}</p><dl>{Object.entries(me.details).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><a href={pdf('idproof')}>ID summary PDF</a> · <a href={pdf('offer')}>offer letter</a>{list(by('Profile change'))}</section>}
        {page === 'Leave' && <section className="card"><h2>Available leave</h2><dl>{Object.keys(limits).map(t => <div key={t}><dt>{t}</dt><dd>{balance(t)} days</dd></div>)}</dl><a href={pdf('policy')}>View leave policy</a>{list(by('Leave'))}</section>}
        {page === 'Calendar' && <Calendar today={data.today} events={events} leaveTypes={Object.keys(limits)} busy={busy} canDelete={ev => ev.kind === 'Calendar' && (ev.owner === me.id || (ev.owner === 'ALL' && me.role === 'HR_ADMIN'))} onCreate={send} onDelete={id => send({ action: 'delete_event', id })} />}
        {page === 'Payroll' && <section className="card"><div className="section-head-row"><h2>Pay statements</h2><button type="button" onClick={() => downloadCsv('payroll-statements.csv', ['Month', 'Net (INR)', 'Settlement Date'], payments.map(r => [r.start.slice(0, 7), net(r), r.end || '']))}>Export Payroll CSV ↓</button></div><p className="pay-meta">Year to date · <strong>{rupee(payments.filter(r => r.start.slice(0, 4) === data.today.slice(0, 4)).reduce((s, r) => s + net(r), 0))} net</strong> <span className="pay-window-pill">Payday window: 1st–7th every month</span></p><Chart rows={payments} dark={theme === 'midnight'} /><div className="pay-list">{payments.map(r => <details className="pay-accordion" key={r.id}><summary><span className="pay-month">{new Date(r.start + 'T12:00:00Z').toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</span><span className="pay-summary-right"><span className="pay-net-pill">{rupee(net(r))} net</span><span className="pay-chevron" aria-hidden="true">▾</span></span></summary><div className="pay-accordion-body">{r.end && <p className="pay-settlement">Settlement date · <strong>{r.end}</strong></p>}<PayTable body={r.body} /><a className="btn-pdf" href={pdf(r.id)}>Download Payslip PDF ↓</a></div></details>)}</div><h3>Annualized compensation</h3><p>{payments.length ? rupee(12 * Object.entries(JSON.parse(payments[payments.length - 1].body)).filter(([k]) => ['Gross salary', 'basic', 'hra', 'allowance'].includes(k)).reduce((sum, [, v]) => sum + Number(v), 0)) : '—'} annualized gross salary</p><a className="btn-pdf" href={pdf('form16')}>Form 16 Worksheet ↓</a>{list([...by('Reimbursement'), ...by('Tax declaration')])}</section>}
        {page === 'Attendance' && <><section className="card"><div className="section-head-row"><h2>Time clock</h2><button type="button" onClick={() => downloadCsv('attendance-logs.csv', ['Kind', 'Title', 'Start', 'End', 'Status'], [...by('Attendance'), ...by('WFH'), ...by('Regularization'), ...by('Timesheet')].map(r => [r.kind, r.title, r.start, r.end || r.start, r.status]))}>Export Attendance CSV ↓</button></div><button disabled={busy} onClick={() => send({ action: 'clock', title: by('Attendance').some(r => r.status === 'Open') ? 'Check out' : 'Check in' })}>{by('Attendance').some(r => r.status === 'Open') ? 'Check out' : 'Check in'}</button>{list([...by('Attendance'), ...by('WFH'), ...by('Regularization'), ...by('Timesheet')])}</section><Calendar today={data.today} events={by('Attendance')} /></>}
        {page === 'Directory' && <section className="card"><h2>Reporting line</h2><p>Manager · {name(me.manager || 'None')}　 Skip level · {name(directory.find(p => p.id === me.manager)?.manager || 'None')}</p><h3>Direct reports</h3><p>{directory.filter(p => p.manager === me.id).map(p => p.name).join(', ') || 'No direct reports'}</p>{directory.filter(p => !p.manager).map(p => <Org people={directory} root={p} key={p.id} />)}<h2>Team directory</h2><input aria-label="Find a colleague" placeholder="Find a colleague" value={query} onChange={e => search(e.target.value)} />{directory.filter(p => (p.name + p.department).toLowerCase().includes(query.toLowerCase())).map(p => <article key={p.id}><strong>{p.name}</strong><small>{p.department} · {p.email}</small></article>)}</section>}
        {page === 'Manager' && <><section className="card"><h2>Team overview</h2><p>{directory.filter(p => p.manager === me.id).length} direct reports · {team.filter(r => r.kind === 'Attendance' && r.start === data.today).length} attendance records today</p><h3>Approval queue</h3>{list(pending, true)}</section><Calendar today={data.today} events={events} /></>}
        {['Performance', 'Benefits', 'Learning', 'Helpdesk'].includes(page) && <section className="card"><h2>{page === 'Helpdesk' ? 'My tickets' : page === 'Performance' ? 'Goals and reviews' : page === 'Benefits' ? 'Coverage and dependents' : 'Assigned learning'}</h2>{list(page === 'Helpdesk' ? by('Ticket') : page === 'Performance' ? [...by(page), ...by('Feedback')] : page === 'Benefits' ? [...by(page), ...by('Dependent')] : by(page))}{page === 'Learning' && by(page).some(r => r.status === 'Completed') && <a href={pdf('certificate')}>Download completion certificate</a>}</section>}
        {page === 'Documents' && <section className="card"><h2>Document library</h2>{Object.entries({ policy: 'Leave policy', form: 'Expense claim form', verification: 'Employment verification letter', offer: 'offer letter', idproof: 'ID summary' }).map(([id, title]) => <article key={id}><a href={pdf(id)}>{title} ↓ PDF</a></article>)}</section>}
        {page === 'HR Admin' && <section className="card"><h2>Directory and policy settings</h2><form onSubmit={e => { e.preventDefault(); send({ action: 'admin', kind: 'Department', ...Object.fromEntries(new FormData(e.currentTarget)) }) }}><label>Employee<select name="id">{directory.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>New department<input required name="note" /></label><button disabled={busy}>Update department</button></form><form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); send({ action: 'admin', kind: 'Policy', title: f.get('title'), amount: Number(f.get('amount')) }) }}><label>Leave category<select name="title">{Object.keys(limits).map(x => <option key={x}>{x}</option>)}</select></label><label>Allowance in days<input name="amount" type="number" min="0" max="366" required /></label><button disabled={busy}>Update allowance</button></form><h3>Mock payroll run</h3><p>{directory.length} seeded employees · September–November 2026</p><h3>Audit log</h3>{list(data.audit)}</section>}
        {page === 'Settings' && <>
          <section className="card">
            <h2>Change password</h2>
            <p>For account security, password changes require a request followed by a mandatory 12-hour cooling-off timer before you can set a new password.</p>
            {!data.passwordUnlockAt ? (
              <div className="security-timer">
                <span className="panel-kicker">SECURITY VERIFICATION</span>
                <p>No active password change request. Start the 12-hour timer to unlock password updates.</p>
                <button disabled={busy} className="primary" onClick={() => send({ action: 'password_request' })}>
                  Request password change (12h timer)
                </button>
              </div>
            ) : data.passwordUnlockAt > now ? (
              <div className="security-timer active" role="status">
                <span className="panel-kicker">12-HOUR SECURITY COOLDOWN ACTIVE</span>
                <div className="timer-digits">{formatCountdown(data.passwordUnlockAt - now)}</div>
                <progress max={12 * 3600 * 1000} value={Math.max(0, 12 * 3600 * 1000 - (data.passwordUnlockAt - now))} />
                <p>Unlocks at <strong>{new Date(data.passwordUnlockAt).toLocaleString('en-IN')}</strong>. Password input is locked until the countdown finishes.</p>
              </div>
            ) : (
              <div className="security-timer unlocked">
                <span className="panel-kicker">✓ 12-HOUR TIMER COMPLETE</span>
                <p>Your account is unlocked to set a new password.</p>
                {logform}
              </div>
            )}
          </section>
          <section className="card">
            <h2>Authentication</h2>
            <p>Connect an authenticator app to enable two-factor authentication (2FA) for your employee account.</p>
            <div className="auth-grid">
              <div className={twoFactor.microsoft ? 'auth-provider connected' : 'auth-provider'}>
                <div className="auth-provider-head">
                  <MicrosoftAuthLogo />
                  <div>
                    <strong>Microsoft Authenticator</strong>
                    <small>{twoFactor.microsoft ? 'Connected · Saved to account' : 'Approve sign-ins or enter a 6-digit code'}</small>
                  </div>
                </div>
                {twoFactor.microsoft && <code className="totp-key">Setup key: MICRON-MS-{me.id.slice(-4)}-2FA</code>}
                <button
                  type="button"
                  disabled={busy}
                  className={twoFactor.microsoft ? 'toggle-pill active' : 'primary'}
                  onClick={() => send({ action: 'toggle_2fa', title: 'microsoft' })}
                >
                  {twoFactor.microsoft ? '✓ Linked (Disconnect)' : 'Link Microsoft Authenticator'}
                </button>
              </div>
              <div className={twoFactor.google ? 'auth-provider connected' : 'auth-provider'}>
                <div className="auth-provider-head">
                  <GoogleAuthLogo />
                  <div>
                    <strong>Google Authenticator</strong>
                    <small>{twoFactor.google ? 'Connected · Saved to account' : 'Generate time-based 6-digit verification codes'}</small>
                  </div>
                </div>
                {twoFactor.google && <code className="totp-key">Setup key: MICRON-GA-{me.id.slice(-4)}-2FA</code>}
                <button
                  type="button"
                  disabled={busy}
                  className={twoFactor.google ? 'toggle-pill active' : 'primary'}
                  onClick={() => send({ action: 'toggle_2fa', title: 'google' })}
                >
                  {twoFactor.google ? '✓ Linked (Disconnect)' : 'Link Google Authenticator'}
                </button>
              </div>
            </div>
          </section>
        </>}{page !== 'Calendar' && actionForm}</main></div>}
    <footer><Logo /><div><a href="https://in.micron.com/legal">Legal</a><a href="https://in.micron.com/Privacy">Privacy</a><a href="https://in.micron.com/micron-support">Contact</a></div><small>©2026 Micron Technology, Inc.</small><small>Affiliated with Micron Technology, Inc.</small></footer>{notice && <div className="toast" role="status">{notice}<button aria-label="Dismiss message" onClick={() => msg('')}>×</button></div>}</>
}








import { useState } from 'react';
import { Pause, Play, RotateCcw, Zap } from 'lucide-react';
import { Badge, Panel, QualityPages, Table } from '../QualityIntelligence.jsx';
import { Loading, Status, agentName, fmt, useAction, useHub, useResource } from './common.jsx';
import { AG07_ROUTES } from './QualityHubPages.jsx';
import { MachineMaster } from './Ag06Forms.jsx';

export function Notifications({ go }) {
  const { can } = useHub();
  const act = useAction();
  const [unread, setUnread] = useState(false);
  const resource = useResource(`/notifications${unread ? '?unread=true' : ''}`);
  return <>
    <Panel title="Hub notifications" sub="Routed by department inbox; your role sees its own inbox"
      action={<div className="hub-actions"><div className="ag07-chip-row"><button aria-pressed={!unread} onClick={() => setUnread(false)}>All</button>
        <button aria-pressed={unread} onClick={() => setUnread(true)}>Unread</button></div>
        <button className="ag07-button" disabled={!can('notifications.read')} onClick={() => act('/notifications/read-all', {}, 'Marked as read', resource.reload)}>Mark all read</button></div>}>
      <Loading resource={resource}>{d => <Table columns={['Time', 'To', 'Priority', 'Title', 'Message', 'From', '']}
        rows={d.items.map(n => ({ id: n.id, cells: [fmt.time(n.created_at), n.recipient, n.priority || n.severity,
          <strong>{n.title}</strong>, n.body, agentName(n.source_agent), n.read_at ? <small>read</small> :
            <button className="ag07-button" onClick={() => act(`/notifications/${n.id}/read`, {}, null, resource.reload)}>Mark read</button>] }))}
        empty="No notifications." />}</Loading>
    </Panel>
    {can('view') && <Panel title="Quality Agent department notification log" sub="Original Quality Agent delivery log">
      <div className="ag07-content"><QualityPages pages={['Updates']} navigate={key => go(AG07_ROUTES[key] || 'plant/quality')} /></div></Panel>}
  </>;
}

export function DataSources() {
  const resource = useResource('/data-sources');
  return <Panel title="Data sources" sub="Industrial access is read-only. Simulated sources are labelled and never mixed with live data.">
    <Loading resource={resource}>{rows => <Table columns={['Source', 'Integration', 'Direction', 'Status', 'Last record', 'Records']}
      rows={rows.map(s => ({ id: s.name, cells: [<strong>{s.name}</strong>, <code>{s.system}</code>, s.direction,
        <Badge tone={s.status === 'Live' || s.status === 'Configured' ? 'success' : s.status === 'Simulated' ? 'purple' : 'warning'}>{s.status}</Badge>,
        fmt.time(s.last_record_at), fmt.num(s.records)] }))} />}</Loading>
  </Panel>;
}

export function AutomationLogs({ go }) {
  const { can } = useHub();
  const [tab, setTab] = useState('jobs');
  const jobs = useResource(tab === 'jobs' ? '/automation/jobs' : null);
  const events = useResource(tab === 'events' ? '/events?limit=200' : null);
  const logs = useResource(tab === 'steps' ? '/activity?limit=300' : null);
  const audit = useResource(tab === 'audit' ? '/audit' : null);
  const security = useResource('/security/summary');
  return <>
    <Loading resource={security}>{s => <div className="hub-blocked"><Zap size={16} /><div><strong>PLC / OT write attempts by agents: {s.plc_write_attempts_by_agents}</strong> ·
      Denied requests audited: {s.denied_requests}<small style={{ color: 'rgba(255,255,255,.65)' }}>Forbidden by design: {Object.keys(s.forbidden_actions).join(', ')}</small></div></div>}</Loading>
    <div className="ag07-chip-row">{[['jobs', 'LLM / automation jobs'], ['events', 'Event bus'], ['steps', 'Execution steps'], ['audit', 'Audit trail'], ['ag07', 'Quality Agent automation runs']]
      .filter(([k]) => k !== 'audit' || can('audit.view')).map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === 'jobs' && <Panel title="Automation jobs" sub="Retried with backoff; after the last attempt a labelled rules fallback is stored">
      <Loading resource={jobs}>{rows => <Table columns={['Created', 'Agent', 'Kind', 'Status', 'Attempts', 'Result', 'Error']}
        rows={rows.map(j => ({ id: j.id, cells: [fmt.time(j.created_at), agentName(j.agent_id), j.kind, <Status value={j.status} />, `${j.attempts}/${j.max_attempts}`,
          <small>{j.result_summary ? JSON.stringify(j.result_summary) : '—'}</small>, <small>{j.error || '—'}</small>] }))} empty="No jobs." />}</Loading></Panel>}
    {tab === 'events' && <Panel title="Event bus" sub="Unique event ids, dedupe keys, hop limit 4, retries ×5 then dead-letter">
      <Loading resource={events}>{rows => <Table columns={['Time', 'Event id', 'Type', 'From → To', 'Correlation', 'Hop', 'Attempts', 'Status', 'Error']}
        rows={rows.map(e => ({ id: e.id, cells: [fmt.time(e.created_at), <code>{e.event_id.slice(0, 8)}</code>, <code>{e.event_type}</code>,
          `${agentName(e.source_agent)} → ${agentName(e.target_agent) || 'broadcast'}`, <code>{e.correlation_id.slice(0, 8)}</code>, e.hop, e.attempts, <Status value={e.status} />, <small>{e.error || ''}</small>] }))} />}</Loading></Panel>}
    {tab === 'steps' && <Panel title="Execution steps"><Loading resource={logs}>{rows => <ul className="hub-feed">{rows.map(l => <li key={l.id} className={`hub-${l.level}`}>
      <time>{fmt.clock(l.created_at)}</time><span className={`hub-agent-chip hub-${l.agent_id}`}>{agentName(l.agent_id)}</span><span>{l.step}</span><span>{l.message}</span></li>)}</ul>}</Loading></Panel>}
    {tab === 'audit' && <Panel title="Audit trail" sub="Every human decision and every refused action">
      <Loading resource={audit}>{rows => <Table columns={['Time', 'Actor', 'Role', 'Action', 'Target', 'Allowed', 'Details']}
        rows={rows.map(a => ({ id: a.id, cells: [fmt.time(a.created_at), a.actor, a.actor_role, <code>{a.action}</code>, a.target,
          a.allowed ? <Badge tone="success">allowed</Badge> : <Badge tone="danger">denied</Badge>, <small>{JSON.stringify(a.details)}</small>] }))} />}</Loading></Panel>}
    {tab === 'ag07' && <div className="ag07-content"><QualityPages pages={['AI Agent']} navigate={key => go(AG07_ROUTES[key] || 'plant/quality')} /></div>}
  </>;
}

export function Simulator() {
  const { can, demo } = useHub();
  const act = useAction();
  const resource = useResource('/simulator');
  const allowed = can('simulator.control');
  if (!demo) return <Panel title="Demo simulator disabled"><p className="ag07-empty">Live mode: the simulator cannot run and simulated data is never mixed with live data.</p></Panel>;
  return <Loading resource={resource}>{s => <>
    <Panel title="Simulator" sub={`12 machines · tick every ${s.interval_seconds} s · ${s.ticks} ticks · last ${fmt.time(s.last_tick_at)}`}
      action={<Badge tone={s.running ? 'success' : 'warning'}>{s.running ? 'Running' : 'Paused'}</Badge>}>
      <div className="hub-controls">
        <button className="ag07-button" disabled={!allowed || s.running} onClick={() => act('/simulator/start', {}, 'Simulator started', resource.reload)}><Play size={14} />Start</button>
        <button className="ag07-button" disabled={!allowed || !s.running} onClick={() => act('/simulator/pause', {}, 'Simulator paused', resource.reload)}><Pause size={14} />Pause</button>
        <button className="ag07-button" disabled={!allowed} onClick={() => act('/simulator/reset', {}, 'Simulator reset to normal production', resource.reload)}><RotateCcw size={14} />Reset</button>
        {!allowed && <small>Only Administrators can drive the simulator.</small>}
      </div>
      {!!Object.keys(s.overrides || {}).length && <><h3>Active overrides</h3><pre>{JSON.stringify(s.overrides, null, 2)}</pre></>}
      {!!s.pending?.length && <small>Pending follow-ups: {s.pending.map(p => p.kind || p).join(', ')}</small>}
    </Panel>
    <Panel title="Scenarios" sub="Each scenario writes clearly labelled simulated records; agents detect them through their normal cycles">
      <div className="hub-scenarios">{s.scenarios.map(sc => <article key={sc.id}><div><strong>{sc.id.replaceAll('_', ' ')}</strong><small>{sc.description}</small></div>
        <button className={sc.id === 'combined_incident' ? 'ag07-primary' : 'ag07-button'} disabled={!allowed}
          onClick={() => act(`/simulator/scenarios/${sc.id}`, {}, `Scenario triggered: ${sc.id}`, resource.reload)}>Trigger</button></article>)}</div>
    </Panel>
    <Panel title="Scenario history"><Table columns={['Time', 'Scenario', 'Result']} rows={[...s.history].reverse().map((h, i) => ({ id: i,
      cells: [fmt.time(h.at), h.scenario, <small>{typeof h.result === 'string' ? h.result : JSON.stringify(h.result)}</small>] }))} empty="No scenarios triggered yet." /></Panel>
  </>}</Loading>;
}

export function Users() {
  const { can, toast } = useHub();
  const act = useAction();
  const resource = useResource('/users');
  const [created, setCreated] = useState(null);
  const create = async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = await act('/users', Object.fromEntries(form), 'User created', resource.reload);
    if (result) { setCreated(result); event.currentTarget?.reset?.(); }
  };
  return <Loading resource={resource}>{d => <>
    <Panel title="Users" sub="Tokens are stored only as hashes">
      <Table columns={['User', 'Name', 'Role', 'Department', 'Active', 'Demo sign-in', '']} rows={d.users.map(u => ({ id: u.id, cells: [u.username, u.full_name, u.role_id, u.department_id,
        u.active ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>, u.demo_token ? <Badge tone="purple">demo</Badge> : '—',
        can('users.manage') ? <button className="ag07-button" onClick={() => act(`/users/${u.id}/${u.active ? 'deactivate' : 'activate'}`, {}, 'User updated', resource.reload)}>
          {u.active ? 'Deactivate' : 'Activate'}</button> : null] }))} />
    </Panel>
    {can('users.manage') && <Panel title="Create user">
      <form className="ag07-form" onSubmit={create}>
        <label>Username<input name="username" required pattern="[a-zA-Z0-9_.\-]{3,80}" /></label>
        <label>Full name<input name="full_name" required minLength={2} /></label>
        <label>Role<select name="role_id">{d.roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
        <button className="ag07-primary">Create</button>
      </form>
      {created && <div className="ag07-result">Token for <strong>{created.username}</strong> (shown once): <code>{created.token}</code>
        <button className="ag07-button" onClick={() => { navigator.clipboard?.writeText(created.token); toast('Copied'); }}>Copy</button></div>}
    </Panel>}
    <Panel title="Role permissions" sub="Enforced server-side on every request">
      <div className="ag07-table-wrap"><table className="ag07-table hub-matrix"><thead><tr><th>Permission</th>{d.roles.map(r => <th key={r.id}>{r.name}</th>)}</tr></thead>
        <tbody>{Object.entries(d.permissions).map(([p, label]) => <tr key={p}><td><code>{p}</code><small>{label}</small></td>
          {d.roles.map(r => <td key={r.id}>{(r.permissions || []).includes(p) ? <span className="hub-yes">✓</span> : ''}</td>)}</tr>)}</tbody></table></div>
    </Panel>
    <Panel title="Never permitted — for any role or agent"><ul className="hub-caveats">{Object.entries(d.forbidden_actions).map(([k, v]) => <li key={k}><code>{k}</code> — {v}</li>)}</ul></Panel>
  </>}</Loading>;
}

export function Settings() {
  const { can } = useHub();
  const act = useAction();
  const resource = useResource('/settings', { live: false });
  const [values, setValues] = useState({});
  const editable = can('settings.edit');
  return <Loading resource={resource}>{d => <>
    <Panel title="Agent thresholds" sub="Validated server-side and audited">
      <Table columns={['Agent', 'Setting', 'Current', 'Range', '']} rows={d.editable.map(s => {
        const key = `${s.agent_id}.${s.key}`;
        const current = d.agents[key];
        return { id: key, cells: [agentName(s.agent_id), <code>{s.key}</code>, current == null ? <span className="hub-na">default</span> : String(current), `${s.min} – ${s.max}`,
          editable ? <div className="hub-actions"><input type="number" step="any" min={s.min} max={s.max} style={{ width: 100 }} value={values[key] ?? ''}
            onChange={e => setValues(v => ({ ...v, [key]: e.target.value }))} placeholder={current ?? ''} />
            <button className="ag07-button" disabled={values[key] === undefined || values[key] === ''} onClick={() => act('/settings',
              { agent_id: s.agent_id, key: s.key, value: Number(values[key]) }, `${key} updated`, resource.reload)}>Save</button></div> : null] };
      })} />
      {d.ag07_thresholds && <small>Quality Agent spike rule in effect: ≥ {d.ag07_thresholds.multiplier}× the 4-week baseline{d.ag07_thresholds.absolute_pct != null ? `, absolute fallback ${d.ag07_thresholds.absolute_pct}%` : ''}.</small>}
    </Panel>
    <MachineMaster />
    <Panel title="Runtime"><dl className="ag07-capa-grid">{Object.entries(d.runtime).map(([k, v]) => <div key={k}><dt>{k.replaceAll('_', ' ')}</dt><dd>{String(v)}</dd></div>)}</dl>
      <small>API keys and database credentials live only in backend environment variables and are never sent to the browser.</small></Panel>
  </>}</Loading>;
}

// ------------------------------------------------------------------------------------------- email configuration
const OUTBOX_TONES = { Sent: 'success', Pending: 'neutral', Sending: 'purple', Failed: 'danger', Expired: 'warning' };
const splitAddresses = text => (text || '').split(/[\n,;]+/).map(a => a.trim()).filter(Boolean);

function RoutingEditor({ config, onSaved }) {
  const { send, toast, can } = useHub();
  const [enabled, setEnabled] = useState(config.enabled);
  const [severity, setSeverity] = useState(config.min_severity);
  const [routes, setRoutes] = useState(() => Object.fromEntries(config.departments.map(d => [d, (config.routes[d] || []).join('\n')])));
  const [allTo, setAllTo] = useState(() => (config.all_to || []).join('\n'));
  const [saving, setSaving] = useState(false);
  const editable = can('settings.edit');
  const save = async () => {
    setSaving(true);
    try {
      const body = { enabled, min_severity: severity, all_to: splitAddresses(allTo),
        routes: Object.fromEntries(Object.entries(routes).map(([d, text]) => [d, splitAddresses(text)])) };
      const saved = await send('/email/config', { method: 'PUT', body });
      toast('Email routing saved');
      onSaved(saved);
    } catch (error) {
      toast(error.message, true);
    } finally {
      setSaving(false);
    }
  };
  return <Panel title="Department routing" sub="Each department's notifications are emailed to these internal addresses. Customers are never emailed by the hub."
    action={<button className="ag07-primary" disabled={!editable || saving} onClick={save}>{saving ? 'Saving…' : 'Save routing'}</button>}>
    <div className="hub-filters" style={{ marginBottom: 14 }}>
      <label>Email delivery<select value={enabled ? 'on' : 'off'} disabled={!editable} onChange={e => setEnabled(e.target.value === 'on')}>
        <option value="off">Off (in-app only)</option><option value="on" disabled={!config.smtp.configured}>On</option></select></label>
      <label>Minimum severity<select value={severity} disabled={!editable} onChange={e => setSeverity(e.target.value)}>
        {config.severities.map(s => <option key={s} value={s}>{s === 'info' ? 'Info and above (everything)' : s === 'warning' ? 'Warning and above' : 'Critical only'}</option>)}</select></label>
      {!config.smtp.configured && <small>Set the SMTP variables and restart the backend before switching email on.</small>}
    </div>
    <div className="hub-email-all">
      <label><span>Every notification<em>{splitAddresses(allTo).length} address(es) · all severities</em></span>
        <textarea rows={2} value={allTo} disabled={!editable} placeholder="one address per line"
          onChange={e => setAllTo(e.target.value)} /></label>
      <small>Gets one email for every notification: threshold reached, machine down, breakdowns, maintenance, tickets, new
        machines, readings, quality alerts and more. Needs Email delivery On.
        {config.all_to_env?.length > 0 && <> Also one email per event to <b>{config.all_to_env.join(', ')}</b> (HUB_EMAIL_ALL_TO)
          {config.all_cc_env?.length > 0 && <>, Cc <b>{config.all_cc_env.join(', ')}</b> (HUB_EMAIL_ALL_CC)</>} from backend/.env.</>}</small>
    </div>
    <div className="hub-email-routes">{config.departments.map(d => <label key={d}>
      <span>{d}<em>{splitAddresses(routes[d]).length} address(es)</em></span>
      <textarea rows={3} value={routes[d]} disabled={!editable} placeholder="one address per line"
        onChange={e => setRoutes(r => ({ ...r, [d]: e.target.value }))} />
    </label>)}</div>
    {config.smtp.allowed_domains.length > 0 && <small style={{ marginTop: 10 }}>Allowed recipient domains: {config.smtp.allowed_domains.join(', ')}</small>}
  </Panel>;
}

export function EmailSettings() {
  const { can, send, toast } = useHub();
  const act = useAction();
  const admin = can('settings.edit');
  const config = useResource(admin ? '/email/config' : null);
  const [status, setStatus] = useState('');
  const outbox = useResource(admin && can('audit.view') ? `/email/outbox${status ? `?status=${status}` : ''}` : null);
  const [to, setTo] = useState('');
  const [testing, setTesting] = useState(false);
  const [override, setOverride] = useState(null);
  const refresh = () => { setOverride(null); outbox.reload?.(); config.reload?.(); };
  const test = async () => {
    setTesting(true);
    try {
      const result = await send('/email/test', { method: 'POST', body: { to } });
      toast(result.status === 'Sent' ? `Test email sent to ${result.to}` : `Test email ${result.status.toLowerCase()}: ${result.error || ''}`, result.status !== 'Sent');
      refresh();
    } catch (error) {
      toast(error.message, true);
    } finally {
      setTesting(false);
    }
  };
  if (!admin) return <Panel title="Email configuration"><p className="ag07-empty">Only administrators can view or change email settings.</p></Panel>;
  return <Loading resource={config} label="Loading email configuration…">{loaded => {
    const c = override || loaded;
    const smtp = c.smtp;
    const failed = c.outbox.Failed + c.outbox.Expired;
    return <>
      <div className="ag07-metrics ag07-metrics-five">
        {[['SMTP server', smtp.configured ? 'Configured' : 'Not set', smtp.configured ? `${smtp.host}:${smtp.port}` : 'In-app notifications only', smtp.configured ? 'success' : 'warning'],
          ['Email delivery', c.enabled ? 'On' : 'Off', `Minimum severity: ${c.min_severity}`, c.enabled ? 'success' : undefined],
          ['Sent', fmt.num(c.outbox.Sent), 'Accepted by the SMTP server'],
          ['Waiting', fmt.num(c.outbox.Pending + c.outbox.Sending), 'Queued or retrying'],
          ['Failed', fmt.num(failed), 'After 5 attempts or 24 h', failed ? 'warning' : undefined],
        ].map(([label, value, detail, tone]) => <div key={label} className={`ag07-metric ag07-${tone || 'neutral'}`}>
          <div className="ag07-metric-label"><span>{label}</span></div><strong>{value}</strong><small>{detail}</small></div>)}
      </div>
      <div className="ag07-two-col">
        <Panel title="SMTP server" sub="Read from backend environment variables. The password is never stored in the database or shown here.">
          <dl className="ag07-detail-grid">
            <div><dt>Server</dt><dd>{smtp.host ? `${smtp.host}:${smtp.port}` : 'Not set'}</dd></div>
            <div><dt>Security</dt><dd>{smtp.security.toUpperCase()}</dd></div>
            <div><dt>Sender</dt><dd>{smtp.sender || 'Not set'}</dd></div>
            <div><dt>Login</dt><dd>{smtp.username || 'None'} · password {smtp.password_set ? 'set' : 'not set'}</dd></div>
          </dl>
          <h3>Environment variables (backend/.env)</h3>
          <Table columns={['Variable', 'Purpose']} rows={c.environment.map(e => ({ id: e.name, cells: [<code>{e.name}</code>, e.purpose] }))} />
          <small style={{ marginTop: 8 }}>Restart the backend after changing these values.</small>
        </Panel>
        <Panel title="Send a test email" sub="Sends one message now through the configured server and records it in the outbox and audit trail.">
          <div className="hub-actions">
            <input type="email" placeholder="you@yourcompany.com" value={to} onChange={e => setTo(e.target.value)} style={{ flex: '1 1 220px' }} />
            <button className="ag07-primary" disabled={!smtp.configured || !to.trim() || testing} onClick={test}>{testing ? 'Sending…' : 'Send test'}</button>
          </div>
          {!smtp.configured && <p className="ag07-note">SMTP is not configured yet, so emails cannot be sent. Notifications still appear in each department's in-app inbox.</p>}
          <h3>What is emailed</h3>
          <ul className="hub-caveats">
            <li>Agent notifications for department inboxes: Quality, Maintenance, Production, Management, Logistics, Procurement and Sales.</li>
            <li>Department addresses get notifications at or above the minimum severity; "Every notification" addresses get all of them.</li>
            <li>Never to customers: customer messages stay drafts that a person sends from the CRM.</li>
            <li>Failed emails retry with backoff (up to 5 attempts) and expire after 24 hours instead of arriving late.</li>
          </ul>
        </Panel>
      </div>
      <RoutingEditor key={JSON.stringify([c.enabled, c.min_severity, c.routes, c.all_to])} config={c} onSaved={setOverride} />
      {can('audit.view') && <Panel title="Email outbox" sub="Every email the hub has queued or sent"
        action={<div className="ag07-chip-row">{['', 'Pending', 'Sent', 'Failed', 'Expired'].map(s =>
          <button key={s || 'all'} aria-pressed={status === s} onClick={() => setStatus(s)}>{s || 'All'}</button>)}</div>}>
        <Loading resource={outbox}>{rows => <Table columns={['Queued', 'To', 'Department', 'Subject', 'Status', 'Attempts', 'Sent', 'Last error', '']}
          rows={rows.map(r => ({ id: r.id, cells: [fmt.time(r.created_at), <span>{r.to_addresses || r.to_address}{r.cc_addresses && <small className="hub-cc"><br />Cc: {r.cc_addresses}</small>}</span>, r.is_test ? 'Test' : r.department, r.subject,
            <Badge tone={OUTBOX_TONES[r.status] || 'neutral'}>{r.status}</Badge>, r.attempts, fmt.time(r.sent_at), r.last_error ? <small>{r.last_error}</small> : '—',
            ['Failed', 'Expired'].includes(r.status) ? <button className="ag07-button" onClick={() => act(`/email/outbox/${r.id}/retry`, {}, 'Retry requested', refresh)}>
              <RotateCcw size={13} />Retry</button> : null] }))}
          empty="No emails yet." />}</Loading>
      </Panel>}
    </>;
  }}</Loading>;
}

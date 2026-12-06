import { useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, Ban, Bot, ClipboardList, Factory, Gauge, Link2, Pause, Play, RefreshCw, ShieldAlert, Timer, Wrench,
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Badge, Metric, Panel, Spinner, Table } from '../QualityIntelligence.jsx';
import {
  DecisionBar, Loading, RISK_COLORS, STATE_COLORS, Simulated, Status, agentName, fmt, useAction, useHub, useResource,
} from './common.jsx';

const short = d => d?.slice(5);

function ChartPanel({ title, sub, children, empty }) {
  return <Panel title={title} sub={sub}>
    {empty ? <p className="ag07-empty">{empty}</p> : <div className="hub-chart"><ResponsiveContainer>{children}</ResponsiveContainer></div>}
  </Panel>;
}

// ------------------------------------------------------------------------------------------- plant signals strip
function PlantSignals({ k }) {
  return <div className="hub-signals">
    <div><label>Machine signals</label><p>{k.running} running · {k.idle} idle · {k.down} down · {k.unknown} without current data · {k.high_risk_machines} high-risk.</p></div>
    <div><label>Quality signals</label><p>{fmt.num(k.inspected)} inspected · {fmt.pct(k.rejection_pct)} rejected · {k.active_spikes} active {k.active_spikes === 1 ? 'spike' : 'spikes'} · {k.blocked_batches} batches not cleared.</p></div>
    <div><label>Human review</label><p>{k.pending_capa} CAPA drafts · {k.incidents_pending_review} correlated incidents · {k.open_tickets} open maintenance tickets.</p></div>
  </div>;
}

// ------------------------------------------------------------------------------------------- Plant overview
export function PlantOverview({ go }) {
  const [filters, setFilters] = useState({ date_from: '', date_to: '', machine: '', product: '', batch: '', shift: '' });
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const resource = useResource(`/overview${query ? `?${query}` : ''}`);
  const set = key => event => setFilters(f => ({ ...f, [key]: event.target.value }));
  return <Loading resource={resource} label="Loading plant overview…">{data => {
    const k = data.kpis;
    const c = data.charts;
    return <>
      <PlantSignals k={k} />
      <Panel title="Filters" sub="Every figure below is computed from stored records for this selection.">
        <div className="hub-filters">
          <label>From<input type="date" value={filters.date_from} onChange={set('date_from')} /></label>
          <label>To<input type="date" value={filters.date_to} onChange={set('date_to')} /></label>
          <label>Machine<select value={filters.machine} onChange={set('machine')}><option value="">All</option>
            {data.options.machines.map(m => <option key={m}>{m}</option>)}</select></label>
          <label>Product<select value={filters.product} onChange={set('product')}><option value="">All</option>
            {data.options.products.map(p => <option key={p}>{p}</option>)}</select></label>
          <label>Batch<input placeholder="e.g. CAST-105" value={filters.batch} onChange={set('batch')} /></label>
          <label>Shift<select value={filters.shift} onChange={set('shift')}><option value="">All</option>
            {data.options.shifts.map(s => <option key={s}>{s}</option>)}</select></label>
          <button className="ag07-button" onClick={() => setFilters({ date_from: '', date_to: '', machine: '', product: '', batch: '', shift: '' })}>Clear</button>
          <small>Window {data.filters.date_from} → {data.filters.date_to}</small>
        </div>
      </Panel>
      <div className="hub-kpis">
        <Metric label="Machines" value={k.total_machines} detail={`${k.running} run · ${k.idle} idle`} Icon={Factory} />
        <Metric label="Down" value={k.down} detail={`${k.unknown} unknown (no current data)`} Icon={Ban} tone={k.down ? 'warning' : undefined} />
        <Metric label="Utilization" value={fmt.pct(k.utilization_pct)} detail="Machines with current data" Icon={Gauge} />
        <Metric label="Unplanned downtime" value={`${k.downtime_hours} h`} detail="In window" Icon={Timer} />
        <Metric label="High-risk machines" value={k.high_risk_machines} detail="High or Critical" Icon={ShieldAlert} tone={k.high_risk_machines ? 'warning' : undefined} />
        <Metric label="Open tickets" value={k.open_tickets} detail="Draft or open in CMMS" Icon={Wrench} />
        <Metric label="Inspected" value={fmt.num(k.inspected)} detail={`${fmt.num(k.rejected)} rejected`} Icon={Activity} />
        <Metric label="Rejection rate" value={fmt.pct(k.rejection_pct)} detail="rejected ÷ inspected × 100" Icon={Gauge} tone="purple" />
        <Metric label="Active spikes" value={k.active_spikes} detail="Open Quality Agent spikes" Icon={AlertTriangle} tone={k.active_spikes ? 'warning' : undefined} />
        <Metric label="CAPA pending review" value={k.pending_capa} detail="Drafts awaiting a human" Icon={ClipboardList} />
        <Metric label="Blocked batches" value={k.blocked_batches} detail="Not cleared or unknown" Icon={Ban} />
        <Metric label="Correlated incidents" value={k.incidents} detail={`${k.incidents_pending_review} pending review`} Icon={Link2} tone={k.incidents_pending_review ? 'warning' : undefined} />
      </div>
      <div className="hub-charts hub-three">
        <ChartPanel title="Machine status" sub="UNKNOWN = no current heartbeat">
          <BarChart data={c.machine_status}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="state" /><YAxis allowDecimals={false} /><Tooltip />
            <Bar dataKey="count">{c.machine_status.map(row => <Cell key={row.state} fill={STATE_COLORS[row.state]} />)}</Bar></BarChart>
        </ChartPanel>
        <ChartPanel title="Machine health trend" sub="Availability % (1 − unplanned downtime share)">
          <LineChart data={c.health_trend}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tickFormatter={short} /><YAxis domain={[min => Math.max(0, Math.floor(min - 2)), 100]} unit="%" allowDecimals={false} /><Tooltip />
            <Line dataKey="availability_pct" name="Availability %" stroke="#142039" dot={false} strokeWidth={2} /></LineChart>
        </ChartPanel>
        <ChartPanel title="Risk distribution" sub="Rule-based score (rules-v1)">
          <BarChart data={c.risk_distribution}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="level" /><YAxis allowDecimals={false} /><Tooltip />
            <Bar dataKey="count">{c.risk_distribution.map(row => <Cell key={row.level} fill={RISK_COLORS[row.level]} />)}</Bar></BarChart>
        </ChartPanel>
        <ChartPanel title="Downtime trend" sub="Hours per day">
          <BarChart data={c.downtime_trend}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" tickFormatter={short} /><YAxis /><Tooltip /><Legend />
            <Bar dataKey="unplanned_h" name="Unplanned" stackId="d" fill="#E0611F" /><Bar dataKey="planned_h" name="Planned" stackId="d" fill="rgba(20, 32, 57,.25)" /></BarChart>
        </ChartPanel>
        <ChartPanel title="Rejection trend" sub="Daily rejection %" empty={c.rejection_trend.every(r => r.rejection_pct == null) && 'No inspections in this window.'}>
          <LineChart data={c.rejection_trend}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tickFormatter={short} /><YAxis unit="%" /><Tooltip />
            <Line dataKey="rejection_pct" name="Rejection %" stroke="#E0611F" strokeWidth={2} connectNulls={false} /></LineChart>
        </ChartPanel>
        <ChartPanel title="Defect Pareto" sub="Lots by defect code" empty={!c.defect_pareto.length && 'No defects recorded.'}>
          <ComposedChart data={c.defect_pareto}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="defect" /><YAxis yAxisId="l" allowDecimals={false} />
            <YAxis yAxisId="r" orientation="right" domain={[0, 100]} unit="%" /><Tooltip />
            <Bar yAxisId="l" dataKey="lots" fill="#142039" /><Line yAxisId="r" dataKey="cumulative_pct" stroke="#E0611F" name="Cumulative %" /></ComposedChart>
        </ChartPanel>
        <ChartPanel title="Cycle-time variation" sub="Last hour, mean vs standard" empty={!c.cycle_variation.length && 'No cycle data in the last hour.'}>
          <BarChart data={c.cycle_variation}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="machine_id" /><YAxis unit="s" /><Tooltip /><Legend />
            <Bar dataKey="standard_s" name="Standard" fill="rgba(20, 32, 57,.25)" /><Bar dataKey="mean_s" name="Mean" fill="#142039" /></BarChart>
        </ChartPanel>
        <ChartPanel title="Quality vs maintenance" sub="Co-occurrence only — not causation" empty={!c.quality_maintenance.length && 'No machine-linked inspections.'}>
          <ComposedChart data={c.quality_maintenance}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="machine_id" /><YAxis yAxisId="l" unit="h" />
            <YAxis yAxisId="r" orientation="right" unit="%" /><Tooltip /><Legend />
            <Bar yAxisId="l" dataKey="downtime_h" name="Unplanned downtime h" fill="#E0611F" /><Line yAxisId="r" dataKey="rejection_pct" name="Rejection %" stroke="#142039" /></ComposedChart>
        </ChartPanel>
        <Panel title="Recent agent activity" action={<button className="ag07-button" onClick={() => go('control')}>Open live feed</button>}>
          <ul className="hub-feed" style={{ maxHeight: 210 }}>{data.activity.slice(0, 12).map(a => <li key={a.id} className={`hub-${a.level}`}>
            <time>{fmt.clock(a.at)}</time><span className={`hub-agent-chip hub-${a.agent_id}`}>{agentName(a.agent_id)}</span><span>{a.step}</span><span>{a.message}</span></li>)}</ul>
        </Panel>
      </div>
      <Panel title="Batches not cleared for dispatch" sub="NOT CLEARED = hold or missing confirmation · UNKNOWN = insufficient data to decide">
        <Table columns={['Batch', 'Status', 'Reasons', 'Source']} rows={data.blocked_batches.map(b => ({
          id: b.batch_id, cells: [b.batch_id, <Status value={b.status} />, b.reason, b.source] }))}
          empty="Every batch in scope is cleared." />
      </Panel>
    </>;
  }}</Loading>;
}

// ------------------------------------------------------------------------------------------- Agent control center
function AgentCard({ agent }) {
  const { can, demo } = useHub();
  const act = useAction();
  const allowed = can(`agent.control.${agent.id}`);
  const control = action => act(`/agents/${agent.id}/${action}`, {}, `${agentName(agent.id)}: ${action} requested`);
  const tone = agent.paused ? 'warning' : agent.status === 'Error' ? 'danger' : agent.online ? 'success' : 'neutral';
  return <Panel title={<span className="hub-agent"><Bot size={17} /> {agent.name}</span>} sub={agent.department}
    action={<Badge tone={tone}>{agent.status}</Badge>}>
    <dl className="ag07-detail-grid">
      <div><dt>Current task</dt><dd>{agent.current_task || 'Idle — waiting for next cycle or event'}</dd></div>
      <div><dt>Reasoning engine</dt><dd>{agent.llm_engine}</dd></div>
      <div><dt>Last run</dt><dd>{fmt.time(agent.last_run_at)}</dd></div>
      <div><dt>Next scheduled run</dt><dd>{agent.paused ? 'Paused' : fmt.time(agent.next_run_at)}</dd></div>
    </dl>
    {agent.last_error && <div className="ag07-error">Last error: {agent.last_error}</div>}
    <div className="hub-counters">
      {[['Processed', agent.records_processed], ['Abnormalities', agent.abnormalities_detected], ['Recommendations', agent.recommendations],
        ['Notifications', agent.notifications_sent], ['Failed tasks', agent.failed_tasks]].map(([l, v]) => <div key={l}><strong>{fmt.num(v)}</strong><span>{l}</span></div>)}
    </div>
    <div className="hub-controls">
      <button className="ag07-button" disabled={!allowed || !agent.paused} onClick={() => control('resume')}><Play size={14} />Resume</button>
      <button className="ag07-button" disabled={!allowed || agent.paused} onClick={() => control('pause')}><Pause size={14} />Pause</button>
      <button className="ag07-button" disabled={!allowed} onClick={() => control('start')}><Play size={14} />Start</button>
      <button className="ag07-primary" disabled={!allowed || agent.paused} onClick={() => control('run-now')}><RefreshCw size={14} />Run now</button>
      {!allowed && <small>Your role cannot control the {agentName(agent.id)}.</small>}
    </div>
    <h3>Data sources</h3>
    <Table columns={['Source', 'Status', 'Last record']} rows={agent.data_sources.map(s => ({
      id: s.name, cells: [s.name, <Badge tone={s.status === 'Live' ? 'success' : 'purple'}>{demo && s.status === 'Simulated' ? 'Simulated' : s.status}</Badge>, fmt.time(s.last_record_at)] }))} />
    <details><summary>Tools and permissions</summary>
      <h3>Tools (read-only or draft-only)</h3><div className="hub-tags">{(agent.tools || []).map(t => <code key={t}>{t}</code>)}</div>
      <h3>Permissions</h3><div className="hub-tags">{Object.entries(agent.permissions || {}).map(([k, v]) => <code key={k}>{k}: {String(v)}</code>)}</div>
    </details>
    <details><summary>System prompt</summary><pre>{agent.system_prompt}</pre></details>
  </Panel>;
}

export function ControlCenter() {
  const agents = useResource('/agents');
  const events = useResource('/events?limit=60');
  return <>
    <Loading resource={agents} label="Loading agents…">{list => <div className="hub-agents">{list.map(a => <AgentCard key={a.id} agent={a} />)}</div>}</Loading>
    <LiveActivity />
    <Panel title="Agent-to-agent communication" sub="Persistent events with dedupe keys, hop counts and retries — agents never call each other directly">
      <Loading resource={events}>{rows => <Table columns={['Time', 'Event', 'From → To', 'Machine / batch', 'Hop', 'Attempts', 'Status']}
        rows={rows.filter(e => e.target_agent).map(e => ({ id: e.id, cells: [fmt.time(e.created_at), <code>{e.event_type}</code>,
          `${agentName(e.source_agent)} → ${agentName(e.target_agent)}`, [e.machine_id, e.batch_id].filter(Boolean).join(' / ') || '—', e.hop, e.attempts,
          <span title={e.error || ''}><Status value={e.status} /></span>] }))} empty="No agent-to-agent events yet." />}</Loading>
    </Panel>
  </>;
}

// ------------------------------------------------------------------------------------------- correlated incidents
function IncidentDetail({ no }) {
  const { can } = useHub();
  const act = useAction();
  const resource = useResource(`/incidents/${encodeURIComponent(no)}`);
  return <Loading resource={resource}>{inc => <>
    <Panel title={`${inc.incident_no} · ${inc.machine_id} ↔ ${inc.batch_id}`} sub={`Production window ${fmt.time(inc.window_start)} → ${fmt.time(inc.window_end)}`}
      action={<><Status value={inc.review_status} /> <Simulated on={inc.is_simulated} /></>}>
      <div className="ag07-review-strip"><strong>Possible relationship:</strong> {inc.possible_relationship}</div>
      <dl className="ag07-capa-grid" style={{ marginTop: 10 }}>
        <div><dt>Machine abnormality</dt><dd>{inc.machine_abnormality}</dd></div>
        <div><dt>Quality spike</dt><dd>{fmt.pct(inc.rejection_rate)} vs baseline {fmt.pct(inc.baseline_rate)}</dd></div>
        <div><dt>Departments</dt><dd>{(inc.departments || []).join(', ')}</dd></div>
        <div><dt>Linked ticket</dt><dd>{inc.linked_ticket ? `${inc.linked_ticket.ticket_no} (${inc.linked_ticket.status})` : '—'}</dd></div>
        <div><dt>Linked CAPA</dt><dd>{inc.linked_capa ? `${inc.linked_capa.capa_id} (${inc.linked_capa.status})` : '—'}</dd></div>
        <div><dt>Reviewed</dt><dd>{inc.reviewed_by ? `${inc.reviewed_by} · ${fmt.time(inc.reviewed_at)}` : 'Not yet'}</dd></div>
      </dl>
      {inc.summary && <p>{inc.summary}</p>}
      <h3>Caveats</h3><ul className="hub-caveats">{(inc.caveats || []).map(c => <li key={c}>{c}</li>)}</ul>
      {!!inc.missing_information?.length && <><h3>Missing information</h3><ul className="hub-caveats">{inc.missing_information.map(c => <li key={c}>{c}</li>)}</ul></>}
      {!!inc.recommended_verification?.length && <><h3>Recommended verification</h3><ul className="hub-caveats">{inc.recommended_verification.map(c => <li key={c}>{c}</li>)}</ul></>}
      {inc.review_status === 'Pending Human Review' && <DecisionBar actions={[
        { label: 'Confirm correlation', primary: true, show: can('incident.review'), run: note => act(`/incidents/${no}/review`, { decision: 'confirm', note }, 'Correlation confirmed', resource.reload) },
        { label: 'Reject correlation', show: can('incident.review'), run: note => act(`/incidents/${no}/review`, { decision: 'reject', note }, 'Correlation rejected', resource.reload) },
      ]} placeholder="Reviewer note — confirming a correlation does not confirm a root cause" />}
    </Panel>
    <Panel title="Evidence" sub="Each item cites its source record">
      <Table columns={['Observed', 'Agent', 'Kind', 'Reference', 'Summary']} rows={inc.evidence.map(e => ({
        id: e.id, cells: [fmt.time(e.observed_at), <span className={`hub-agent-chip hub-${e.source_agent}`}>{agentName(e.source_agent)}</span>, e.kind, <code>{e.reference}</code>, e.summary] }))} />
    </Panel>
    <Panel title="Timeline" sub="Agent execution steps for this correlation">
      <ol className="ag07-timeline">{inc.timeline.map(t => <li key={t.id}><small>{fmt.time(t.created_at)} · {agentName(t.agent_id)} · {t.step}</small>{t.message}</li>)}</ol>
    </Panel>
    <Panel title="Events exchanged">
      <Table columns={['Time', 'Event', 'From → To', 'Hop', 'Status']} rows={inc.events.map(e => ({
        id: e.id, cells: [fmt.time(e.created_at), <code>{e.event_type}</code>, `${agentName(e.source_agent)} → ${agentName(e.target_agent) || 'broadcast'}`, e.hop, <Status value={e.status} />] }))} />
    </Panel>
  </>}</Loading>;
}

export function Incidents() {
  const list = useResource('/incidents');
  const [selected, setSelected] = useState(null);
  return <Loading resource={list}>{rows => {
    const current = selected || rows[0]?.incident_no;
    if (!rows.length) return <Panel title="No correlated incidents"><p className="ag07-empty">An incident is created only when a machine abnormality and a quality spike overlap in the same production window for a linked machine and batch. Try the “Combined incident” scenario in the Demo Simulator.</p></Panel>;
    return <div className="hub-split">
      <Panel title="Incidents" sub={`${rows.length} total`}><div className="hub-list">{rows.map(i => <button key={i.id} aria-pressed={i.incident_no === current} onClick={() => setSelected(i.incident_no)}>
        <div><strong>{i.incident_no}</strong><Status value={i.review_status} /></div>
        <span>{i.machine_id} ↔ {i.batch_id} · {i.product_id}</span><small>{fmt.time(i.created_at)}</small></button>)}</div></Panel>
      <div className="ag07-content"><IncidentDetail key={current} no={current} /></div>
    </div>;
  }}</Loading>;
}

// ------------------------------------------------------------------------------------------- live activity
export function LiveActivity() {
  const { feed, connected } = useHub();
  const history = useResource('/activity?limit=150', { live: false });
  const [agent, setAgent] = useState('');
  const [kind, setKind] = useState('');
  const [paused, setPaused] = useState(false);
  const [frozen, setFrozen] = useState([]);
  const items = useMemo(() => {
    const live = (paused ? frozen : feed).map(m => ({ ...m.data, kind: m.type }));
    const base = (history.data || []).map(l => ({ ...l, kind: 'log' }));
    const seen = new Set();
    return [...live, ...base].filter(item => {
      const key = `${item.kind}:${item.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      const who = item.agent_id || item.source_agent;
      return (!agent || who === agent) && (!kind || item.kind === kind);
    }).slice(0, 400);
  }, [feed, frozen, paused, history.data, agent, kind]);
  return <Panel title="Live agent activity" sub="Streams over WebSocket from the background workers — keeps running with the browser closed"
    action={<span className={`hub-live ${connected ? 'hub-on' : ''}`}>{connected ? 'Live' : 'Reconnecting…'}</span>}>
    <div className="ag07-filter-row">
      <div className="ag07-chip-row">{[['', 'Both agents'], ['AG-06', 'Maintenance Agent'], ['AG-07', 'Quality Agent']].map(([v, l]) =>
        <button key={l} aria-pressed={agent === v} onClick={() => setAgent(v)}>{l}</button>)}</div>
      <div className="ag07-chip-row">{[['', 'Everything'], ['log', 'Steps'], ['event', 'Events'], ['notification', 'Notifications']].map(([v, l]) =>
        <button key={l} aria-pressed={kind === v} onClick={() => setKind(v)}>{l}</button>)}</div>
      <button className="ag07-button" onClick={() => { setFrozen(feed); setPaused(p => !p); }}>{paused ? <><Play size={14} />Resume stream</> : <><Pause size={14} />Pause stream</>}</button>
    </div>
    {!history.data && !history.error && !feed.length && <Spinner label="Loading recent activity…" rows={6} compact />}
    <ul className="hub-feed">{items.map(item => {
      const who = item.agent_id || item.source_agent || '—';
      const text = item.kind === 'event' ? `${item.event_type} → ${agentName(item.target_agent) || 'broadcast'} ${[item.machine_id, item.batch_id].filter(Boolean).join(' / ')} (${item.status})`
        : item.kind === 'notification' ? `To ${item.recipient}: ${item.title}` : item.message;
      return <li key={`${item.kind}-${item.id}`} className={`hub-${item.level || (item.severity === 'critical' ? 'error' : item.severity === 'warning' ? 'warning' : 'info')}`}>
        <time>{fmt.clock(item.created_at)}</time><span className={`hub-agent-chip hub-${who}`}>{agentName(who)}</span>
        <span>{item.kind === 'log' ? item.step : item.kind}</span><span>{text}</span></li>;
    })}</ul>
    {!items.length && <p className="ag07-empty">Waiting for agent activity…</p>}
  </Panel>;
}



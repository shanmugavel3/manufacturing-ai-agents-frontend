import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Ban, Factory, Timer, Wrench } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, Metric, Panel, Table } from '../QualityIntelligence.jsx';
import { DecisionBar, Drawer, Loading, Priority, Risk, Simulated, State, Status, fmt, useAction, useHub, useResource } from './common.jsx';
import {
  AlertPerformance, BreakdownReports, ImportReadingsDrawer, MaintenanceActivityDrawer, MaintenanceRecords, RecordReadingDrawer, RepairProgress,
  ReportBreakdownDrawer, ReturnRequests, ReturnToServiceDrawer, ReviewAlertDrawer, SourceBadge,
} from './Ag06Forms.jsx';
export { AlertPerformance };

const clock = v => v ? new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

function SensorValue({ tag, value }) {
  if (!value) return <span className="hub-na">no reading</span>;
  if (value.stale) return <span className="hub-na">stale — withheld</span>;
  return <span className={value.out_of_limit ? 'hub-sensor-out' : ''}>{value.value} {value.unit}{value.out_of_limit ? ' ⚠' : ''}</span>;
}

// ------------------------------------------------------------------------------------------- machine drawer
export function MachineDrawer({ id, onClose }) {
  const [hours, setHours] = useState(2);
  const { can } = useHub();
  const [form, setForm] = useState('');
  const resource = useResource(`/maintenance/machines/${id}?hours=${hours}`);
  return <Drawer title={id} sub="Live machine detail · read-only view of MES / IoT / CMMS and manual records" onClose={onClose}>
    <Loading resource={resource}>{d => {
      const m = d.machine;
      return <>
        <Panel title={m.name} sub={`${m.process} · line ${m.line || '—'}${m.critical ? ' · critical' : ''}${m.sole_constraint ? ' · sole constraint' : ''}`}
          action={<><SourceBadge source={m.is_simulated ? 'Simulated' : m.data_source} /> <State value={m.state} /> <Risk level={m.risk_level} score={m.risk_score} /></>}>
          <dl className="ag07-capa-grid">
            <div><dt>Since</dt><dd>{fmt.time(m.state_since)}</dd></div>
            <div><dt>Last heartbeat</dt><dd>{fmt.time(m.last_heartbeat)}</dd></div>
            <div><dt>Cycle time</dt><dd>{m.cycle_time_s != null ? `${m.cycle_time_s} s (std ${m.standard_cycle_s} s)` : <span className="hub-na">unavailable</span>}</dd></div>
            <div><dt>Utilization</dt><dd>{fmt.pct(m.utilization_pct)}</dd></div>
            <div><dt>Current batch</dt><dd>{m.current_batch_id || '—'}</dd></div>
            <div><dt>Availability</dt><dd>{m.availability.available ? 'Available' : m.availability.reason}</dd></div>
            <div><dt>State from</dt><dd>{m.state_source || '—'}</dd></div>
            <div><dt>Last updated</dt><dd>{fmt.time(m.last_updated)}</dd></div>
          </dl>
          {!!m.sensors_not_installed.length && <p className="ag07-note">Not installed on this machine: {m.sensors_not_installed.join(', ')}. No values are shown or inferred for them.</p>}
          <div className="hub-actions" style={{ marginTop: 10 }}>
            <label className="ag07-date">Window<select value={hours} onChange={e => setHours(Number(e.target.value))}>{[1, 2, 8, 24, 72].map(h => <option key={h} value={h}>{h} h</option>)}</select></label>
            {can('data.manual') && <button className="ag07-button" onClick={() => setForm('reading')}>Record machine reading</button>}
            {can('breakdown.report') && <button className="ag07-button" onClick={() => setForm('breakdown')}>Report breakdown</button>}
            {can('rts.request') && <button className="ag07-button" onClick={() => setForm('rts')}>Request return to service</button>}
            <small>Start / stop / PLC writes are not possible from the hub.</small>
          </div>
        </Panel>
        <ReturnRequests machineId={id} />
        <div className="hub-charts">
          <Panel title="Cycle time" sub="MES cycle events">{d.cycle_series.length ? <div className="hub-chart"><ResponsiveContainer>
            <LineChart data={d.cycle_series}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="at" tickFormatter={clock} /><YAxis unit="s" /><Tooltip labelFormatter={fmt.time} />
              <ReferenceLine y={m.standard_cycle_s} stroke="rgba(20, 32, 57,.25)" strokeDasharray="4 4" label="std" />
              <Line dataKey="cycle_time_s" stroke="#142039" dot={false} /></LineChart></ResponsiveContainer></div> : <p className="ag07-empty">No cycles in window.</p>}</Panel>
          {Object.entries(d.sensor_series).map(([tag, series]) => <Panel key={tag} title={`Sensor: ${tag}`} sub={`Limits ${JSON.stringify(m.thresholds[tag] || {})}`}>
            {series.length ? <div className="hub-chart"><ResponsiveContainer><LineChart data={series}><CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="at" tickFormatter={clock} /><YAxis domain={['auto', 'auto']} /><Tooltip labelFormatter={fmt.time} />
              {m.thresholds[tag]?.max != null && <ReferenceLine y={m.thresholds[tag].max} stroke="#E0611F" strokeDasharray="4 4" />}
              <Line dataKey="value" stroke="#0E9C86" dot={false} /></LineChart></ResponsiveContainer></div> : <p className="ag07-empty">No readings received in this window.</p>}
          </Panel>)}
        </div>
        <Panel title="Stoppages and downtime" sub={d.evidence.note}>
          <Table columns={['Time', 'Type', 'Failure code', 'Duration']} rows={d.evidence.stoppages.map(s => ({ id: s.id, cells: [fmt.time(s.at), s.type, s.failure_code, fmt.mins(s.duration_s)] }))} empty="No stoppages in window." />
        </Panel>
        <Panel title="Production impact">
          <ImpactBody report={d.impact} />
        </Panel>
        <Panel title="Risk history"><Table columns={['Computed', 'Level', 'Score', 'Completeness']} rows={d.risk_history.map(r => ({ id: r.id, cells: [fmt.time(r.computed_at), <Risk level={r.level} />, r.score, fmt.pct(r.completeness_pct)] }))} /></Panel>
      </>;
    }}</Loading>
    {form === 'reading' && <RecordReadingDrawer machineId={id} onClose={() => setForm('')} onSaved={resource.reload} />}
    {form === 'breakdown' && <ReportBreakdownDrawer machineId={id} onClose={() => setForm('')} onSaved={resource.reload} />}
    {form === 'rts' && <ReturnToServiceDrawer machineId={id} onClose={() => setForm('')} onSaved={resource.reload} />}
  </Drawer>;
}

// ------------------------------------------------------------------------------------------- live feed (every few seconds)
function useLiveFeed() {
  const { send } = useHub();
  const [feed, setFeed] = useState(null);
  const every = useRef(3);
  useEffect(() => {
    let stopped = false;
    let timer;
    const pull = async () => {
      if (!document.hidden) {                                   // no polling while the tab is in the background
        try {
          const data = await send('/maintenance/live');
          if (!stopped) { every.current = data.interval_seconds || 3; setFeed(data); }
        } catch { /* keep the last values; try again next tick */ }
      }
      if (!stopped) timer = setTimeout(pull, every.current * 1000);
    };
    pull();
    return () => { stopped = true; clearTimeout(timer); };
  }, [send]);
  return feed;
}

function Sparkline({ points, field, max }) {
  const values = points.map(p => p[field]).filter(v => v != null);
  if (values.length < 2) return null;
  const peak = Math.max(...values);
  if (max != null && max > peak * 1.15) max = null;      // limit line only when values come near it (keeps the trend readable)
  const all = max != null ? [...values, max] : values;
  const low = Math.min(...all), high = Math.max(...all), span = (high - low) || Math.abs(high) * .02 || 1;
  const xy = points.map((p, i) => p[field] == null ? null : `${(i / (points.length - 1)) * 100},${28 - ((p[field] - low) / span) * 26}`).filter(Boolean);
  return <svg className="hub-spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
    {max != null && <line x1="0" x2="100" y1={28 - ((max - low) / span) * 26} y2={28 - ((max - low) / span) * 26} className="hub-spark-limit" />}
    <polyline points={xy.join(' ')} />
  </svg>;
}

const SPARK_ORDER = ['vibration', 'temperature', 'current', 'pressure', 'cycle_time_s'];

function MachineCard({ m, open, live }) {
  const now = live?.live ? live.latest : null;                 // simulated live sample, or null (stored values only)
  const cycle = now ? now.cycle_time_s : m.cycle_time_s;
  const sensorValue = (tag, v) => {
    if (!now || !v || v.stale || now[tag] == null) return v;
    const limit = live.limits[tag] || {};
    return { ...v, value: now[tag], out_of_limit: (limit.max != null && now[tag] > limit.max) || (limit.min != null && now[tag] < limit.min) };
  };
  const field = live?.live ? SPARK_ORDER.find(f => live.points.some(p => p[f] != null)) : null;
  return <button className={`hub-machine hub-${m.state}`} onClick={() => open(m.id)}>
    <header><strong>{m.id}</strong><State value={m.state} /></header>
    <small>{m.name} · {m.process} <SourceBadge source={m.is_simulated ? 'Simulated' : m.data_source} /></small>
    {field && <div className="hub-spark-wrap"><span>{field === 'cycle_time_s' ? 'cycle' : field} · last {Math.round(live.points.length * (live.step || 3) / 60) || 1} min</span>
      <Sparkline points={live.points} field={field} max={live.limits[field]?.max} /></div>}
    <dl>
      <div><dt>Cycle</dt><dd>{cycle != null ? `${cycle} s` : <span className="hub-na">—</span>}</dd></div>
      <div><dt>Utilization</dt><dd>{fmt.pct(m.utilization_pct)}</dd></div>
      <div><dt>Downtime today</dt><dd>{m.downtime_today_min} min</dd></div>
      <div><dt>Risk</dt><dd><Risk level={m.risk_level} score={m.risk_score} /></dd></div>
      <div><dt>Batch</dt><dd>{m.current_batch_id || '—'}</dd></div>
      <div><dt>{now ? 'Live sample' : 'Last updated'}</dt><dd>{now ? new Date(now.t).toLocaleTimeString() : fmt.clock(m.last_updated)}</dd></div>
      {Object.entries(m.sensor_values).map(([tag, v]) => <div key={tag}><dt>{tag}</dt><dd><SensorValue tag={tag} value={sensorValue(tag, v)} /></dd></div>)}
      {!m.sensors.length && <div><dt>Sensors</dt><dd className="hub-na">none installed</dd></div>}
    </dl>
    {!m.availability.available && <small>⛔ {m.availability.reason}</small>}
  </button>;
}

// ------------------------------------------------------------------------------------------- pages
export function MaintenanceOverview({ go, openMachine }) {
  const resource = useResource('/maintenance/overview');
  return <Loading resource={resource}>{d => <>
    <div className="ag07-metrics ag07-metrics-five">
      <Metric label="Machines" value={d.machines.length} detail={`${d.machines.filter(m => m.state === 'RUN').length} running`} Icon={Factory} />
      <Metric label="Open abnormalities" value={d.open_abnormalities} detail={`${d.p1_open} P1`} Icon={AlertTriangle} tone={d.p1_open ? 'warning' : undefined} />
      <Metric label="Open tickets" value={d.open_tickets} detail={`${d.awaiting_review} awaiting supervisor`} Icon={Wrench} />
      <Metric label="Unplanned downtime 7 d" value={`${d.downtime_7d_h} h`} Icon={Timer} />
      <Metric label="Unavailable" value={d.machines.filter(m => !m.available).length} detail="Down, unknown or blocked by ticket" Icon={Ban} />
    </div>
    <div className="ag07-two-col">
      <Panel title="Fleet" action={<button className="ag07-button" onClick={() => go('m-live')}>Live monitoring</button>}>
        <Table columns={['Machine', 'State', 'Risk', 'Available']} rows={d.machines.map(m => ({ id: m.machine_id, cells: [
          <button className="ag07-button" onClick={() => openMachine(m.machine_id)}>{m.machine_id}</button>, <State value={m.state} />, <Risk level={m.risk} score={m.risk_score} />,
          m.available ? <Badge tone="success">Yes</Badge> : <Badge tone="warning">No</Badge>] }))} />
      </Panel>
      <Panel title="Latest open abnormalities" action={<button className="ag07-button" onClick={() => go('m-abnormalities')}>All</button>}>
        <div className="ag07-records">{d.latest_abnormalities.map(a => <article key={a.id}><div><Priority value={a.priority} /> <strong>{a.machine_id}</strong> · {a.type}
          <small>{a.summary}</small><small>{fmt.time(a.detected_at)}</small></div></article>)}</div>
        {!d.latest_abnormalities.length && <p className="ag07-empty">No open abnormalities.</p>}
      </Panel>
    </div>
  </>}</Loading>;
}

export function LiveMachines({ openMachine }) {
  const { can } = useHub();
  const resource = useResource('/maintenance/machines');
  const feed = useLiveFeed();
  const liveById = Object.fromEntries((feed?.machines || []).map(x => [x.id, { ...x, step: feed.interval_seconds }]));
  const [state, setState] = useState('');
  const [q, setQ] = useState('');
  const [form, setForm] = useState('');
  const close = () => setForm('');
  const match = m => (!state || m.state === state) && (!q || `${m.id} ${m.name} ${m.line} ${m.process}`.toLowerCase().includes(q.toLowerCase()));
  return <>
    <div className="hub-toolbar" role="toolbar" aria-label="Machine data entry">
      {can('data.manual') && <button className="ag07-primary" onClick={() => setForm('reading')}>Record machine reading</button>}
      {can('data.manual') && <button className="ag07-button" onClick={() => setForm('import')}>Import machine data</button>}
      {can('breakdown.report') && <button className="ag07-button" onClick={() => setForm('breakdown')}>Report breakdown</button>}
      {can('rts.request') && <button className="ag07-button" onClick={() => setForm('rts')}>Request return to service</button>}
    </div>
    <Loading resource={resource}>{rows => <Panel title={<>Live machine monitoring {feed && <span className="hub-live-pill"><i />LIVE · every {feed.interval_seconds} s</span>}</>}
      sub={`States come from MES / IoT, or from manual readings for machines without a connection. No current data → UNKNOWN (never assumed RUN).${
        feed?.simulator_running ? ' Demo machines show a simulated live feed between stored readings; alerts use stored readings only.' : ''}`}
      action={<div className="hub-actions"><input type="search" aria-label="Search machines" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />
        <div className="ag07-chip-row">{['', 'RUN', 'IDLE', 'DOWN', 'UNKNOWN'].map(s => <button key={s} aria-pressed={state === s} onClick={() => setState(s)}>
        {s || 'All'} ({s ? rows.filter(m => m.state === s).length : rows.length})</button>)}</div></div>}>
      <div className="hub-machines">{rows.filter(match).map(m => <MachineCard key={m.id} m={m} open={openMachine} live={liveById[m.id]} />)}</div>
      {!rows.filter(match).length && <p className="ag07-empty">No machine matches.</p>}
    </Panel>}</Loading>
    {form === 'reading' && <RecordReadingDrawer onClose={close} onSaved={resource.reload} />}
    {form === 'import' && <ImportReadingsDrawer onClose={close} onSaved={resource.reload} />}
    {form === 'breakdown' && <ReportBreakdownDrawer onClose={close} onSaved={resource.reload} />}
    {form === 'rts' && <ReturnToServiceDrawer onClose={close} onSaved={resource.reload} />}
  </>;
}

export function Abnormalities({ openMachine, go }) {
  const { can } = useHub();
  const [status, setStatus] = useState('Open');
  const [review, setReview] = useState(null);
  const resource = useResource(`/maintenance/abnormalities${status ? `?status=${status}` : ''}`);
  return <Panel title="Machine abnormalities" sub="Detected by Maintenance Agent rules (stoppages, cycle time, sensor limits, heartbeat, downtime, recurring failures, inspections) or reported by a person"
    action={<div className="hub-actions">
      {can('data.manual') && go && <button className="ag07-primary" onClick={() => go('m-live/manual')}>Report abnormality</button>}
      <div className="ag07-chip-row">{['Open', 'Resolved', 'Dismissed', ''].map(s => <button key={s} aria-pressed={status === s} onClick={() => setStatus(s)}>{s || 'All'}</button>)}</div></div>}>
    <Loading resource={resource}>{rows => <Table columns={['Detected', 'Machine', 'Type', 'Priority', 'Source', 'Window', 'Summary', 'Affected batches', 'Status', 'Review']}
      rows={rows.map(a => ({ id: a.id, cells: [fmt.time(a.detected_at), <button className="ag07-button" onClick={() => openMachine(a.machine_id)}>{a.machine_id}</button>,
        a.abnormality_type, <Priority value={a.priority} />, ['Manual report', 'Breakdown report'].includes(a.source) ? <span><Badge tone="warning">Manual</Badge> <small>{a.reported_by}</small></span> : <small>{a.source || 'Maintenance Agent rules'}</small>,
        `${fmt.clock(a.window_start)} → ${fmt.clock(a.window_end)}`, a.summary,
        (a.affected_batches || []).map(b => b.batch_id).join(', ') || '—', <><Status value={a.status} /> <Simulated on={a.is_simulated} /></>,
        <span>{a.review_verdict && <Badge tone={a.review_verdict === 'true_alert' ? 'success' : a.review_verdict === 'false_alarm' ? 'neutral' : 'warning'}>{a.review_verdict.replace('_', ' ')}</Badge>}
          {can('alert.review') && <button className="ag07-button" onClick={() => setReview(a)}>{a.review_verdict ? 'Review again' : 'Review alert'}</button>}</span>] }))} empty="No abnormalities." />}</Loading>
    {review && <ReviewAlertDrawer alert={review} onClose={() => setReview(null)} onSaved={resource.reload} />}
  </Panel>;
}

export function Predictive({ openMachine }) {
  const resource = useResource('/maintenance/risk');
  return <Loading resource={resource}>{rows => <>
    <p className="ag07-note">Risk is a transparent rule-based score (rules-v1: breakdowns 25, downtime trend 15, repeated codes 15, cycle variation 15, sensors 15, PM hours 10, inspection 5).
      Missing inputs lower data completeness instead of being guessed. It is not a failure-time prediction.</p>
    {rows.map(r => <Panel key={r.id} title={`${r.machine_id} · ${r.machine_name}`} sub={`${r.process} · computed ${fmt.time(r.computed_at)} · ${r.model_version}`}
      action={<><Risk level={r.level} score={r.score} /> <Badge>Completeness {fmt.pct(r.completeness_pct)}</Badge> <button className="ag07-button" onClick={() => openMachine(r.machine_id)}>Machine</button></>}>
      <p>{r.explanation}</p>
      <Table columns={['Factor', 'Weight', 'Value', 'Contribution', 'Evidence']} rows={(r.factors || []).map(f => ({ id: f.factor, cells: [f.factor, f.weight, f.value, f.contribution, f.evidence] }))} />
      {!!r.missing_data?.length && <small>Missing data: {r.missing_data.join('; ')}</small>}
    </Panel>)}
  </>}</Loading>;
}

function TicketDrawer({ no, onClose }) {
  const { can } = useHub();
  const act = useAction();
  const resource = useResource(`/maintenance/tickets/${no}`);
  return <Drawer title={no} sub="Maintenance ticket draft" onClose={onClose}>
    <Loading resource={resource}>{t => {
      const draft = ['Draft', 'Pending Review'].includes(t.status);
      const open = !draft && !['Closed', 'Rejected'].includes(t.status);
      return <>
        <Panel title={t.title} sub={`${t.machine_id} · ${t.department}`} action={<><Priority value={t.priority} /> <Status value={t.status} /> <Simulated on={t.is_simulated} /></>}>
          <dl className="ag07-capa-grid">
            <div><dt>Breakdown / first stop</dt><dd>{fmt.time(t.breakdown_at)}</dd></div>
            <div><dt>Known downtime</dt><dd>{fmt.mins(t.known_downtime_s)}</dd></div>
            <div><dt>Blocking production</dt><dd>{t.blocking ? 'Yes' : 'No'}</dd></div>
            <div><dt>Recurring</dt><dd>{t.recurring ? 'Yes' : 'No'}</dd></div>
            <div><dt>Suggested skill</dt><dd>{t.suggested_skill || '—'} <small>Assignment is a supervisor decision</small></dd></div>
            <div><dt>CMMS</dt><dd>{t.cmms_ref ? `${t.cmms_ref} · ${t.cmms_status}` : 'Not yet in CMMS'}</dd></div>
            <div><dt>Repair estimate</dt><dd>{t.estimated_repair_minutes != null ? `${t.estimated_repair_minutes} min (CMMS)` : 'Not provided by CMMS'}</dd></div>
            <div><dt>Engine</dt><dd>{t.engine || '—'}</dd></div>
            <div><dt>Approved by</dt><dd>{t.approved_by || '—'}</dd></div>
          </dl>
          <h3>Recommendation</h3><p>{t.recommendation}</p>
          <h3>Possible causes (unconfirmed)</h3>
          <Table columns={['#', 'Cause', 'Likelihood', 'Rationale', 'Verify by']} rows={(t.possible_causes || []).map(c => ({ id: c.rank, cells: [c.rank, c.cause, c.likelihood, c.rationale, c.verification] }))} />
          <h3>Affected work orders</h3>
          <Table columns={['Work order', 'Product', 'Qty', 'Due']} rows={(t.affected_work_orders || []).map(w => ({ id: w.work_order_id, cells: [w.work_order_id, w.product_id, w.quantity, fmt.time(w.due_date)] }))} empty="None identified." />
          {draft && <DecisionBar actions={[
            { label: 'Approve draft', primary: true, show: can('ticket.review'), run: note => act(`/maintenance/tickets/${no}/review`, { decision: 'approve', note }, 'Ticket approved — sent to CMMS', resource.reload) },
            { label: 'Reject', show: can('ticket.review'), needsNote: true, run: note => act(`/maintenance/tickets/${no}/review`, { decision: 'reject', note }, 'Ticket rejected', resource.reload) },
          ]} />}
          {open && <DecisionBar placeholder="Verification note (required to close)" actions={[
            { label: 'Close ticket', primary: true, show: can('ticket.close'), needsNote: true, run: note => window.confirm(`Close ${no}? Only close after the repair is verified.`) && act(`/maintenance/tickets/${no}/close`, { note }, 'Ticket closed — Quality Agent notified', resource.reload) },
          ]} />}
        </Panel>
        <RepairProgress ticket={t} onChanged={resource.reload} />
        <Panel title="Ticket log" sub="Approvals, CMMS updates and progress notes"><ol className="ag07-timeline">{(t.repair_progress || []).map((p, i) => <li key={i}><small>{fmt.time(p.at)} · {p.by}</small>{p.note}</li>)}</ol>
          {!t.repair_progress?.length && <p className="ag07-empty">Nothing recorded yet.</p>}</Panel>
        <Panel title="Production impact"><ImpactBody report={t.impact} /></Panel>
        <Panel title="Evidence"><pre>{JSON.stringify(t.evidence, null, 2)}</pre></Panel>
      </>;
    }}</Loading>
  </Drawer>;
}

export function Tickets() {
  const { can } = useHub();
  const [filter, setFilter] = useState('open');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [reporting, setReporting] = useState(false);
  const resource = useResource(`/maintenance/tickets${filter ? `?status=${filter}` : ''}`);
  const match = t => !q || `${t.ticket_no} ${t.machine_id} ${t.title} ${t.status}`.toLowerCase().includes(q.toLowerCase());
  return <>
    <Panel title="Breakdown tickets" sub="Maintenance Agent drafts tickets (Draft → Pending Review); a supervisor approves; engineers record repair progress; closure is always a human action"
      action={<div className="hub-actions">
        {can('breakdown.report') && <button className="ag07-primary" onClick={() => setReporting(true)}>Report breakdown</button>}
        <input type="search" aria-label="Search tickets" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />
        <div className="ag07-chip-row">{[['open', 'Open'], ['', 'All']].map(([v, l]) => <button key={l} aria-pressed={filter === v} onClick={() => setFilter(v)}>{l}</button>)}</div></div>}>
      <Loading resource={resource}>{rows => <Table columns={['Ticket', 'Machine', 'Title', 'Priority', 'Status', 'CMMS', 'Created']}
        rows={rows.filter(match).map(t => ({ id: t.id, cells: [<button className="ag07-button" onClick={() => setOpen(t.ticket_no)}>{t.ticket_no}</button>, t.machine_id, t.title,
          <Priority value={t.priority} />, <Status value={t.status} />, t.cmms_ref ? `${t.cmms_ref} · ${t.cmms_status}` : '—', fmt.time(t.created_at)] }))} empty="No tickets." />}</Loading>
      {open && <TicketDrawer no={open} onClose={() => { setOpen(null); resource.reload(); }} />}
    </Panel>
    <BreakdownReports />
    {reporting && <ReportBreakdownDrawer onClose={() => setReporting(false)} onSaved={resource.reload} />}
  </>;
}

export function Preventive() {
  const { can } = useHub();
  const act = useAction();
  const resource = useResource('/maintenance/pm');
  const [recording, setRecording] = useState(false);
  const [round, setRound] = useState(0);
  return <><Panel title="Preventive maintenance recommendations" sub="From PM interval hours, risk, recurring failures, breakdown patterns and maintenance records — approval stays with the supervisor; nothing is scheduled automatically"
    action={can('maintenance.record') && <button className="ag07-primary" onClick={() => setRecording(true)}>Record maintenance activity</button>}>
    <Loading resource={resource}>{rows => <Table columns={['Created', 'Machine', 'Recommendation', 'Basis', 'Source', 'Due', 'Status', 'Decision']}
      rows={rows.map(p => ({ id: p.id, cells: [fmt.time(p.created_at), p.machine_id, p.recommendation, <small>{Array.isArray(p.basis) ? p.basis.join('; ') : JSON.stringify(p.basis)}</small>,
        <small>{p.source || 'Maintenance Agent rules'}{p.maintenance_type ? ` · ${p.maintenance_type}` : ''}</small>, p.recommended_by ? new Date(p.recommended_by).toLocaleDateString() : '—',
        <Status value={p.status} />, p.status === 'Pending Approval' && can('pm.review') ? <div className="hub-actions">
          <button className="ag07-primary" onClick={() => act(`/maintenance/pm/${p.id}/review`, { decision: 'approve' }, 'PM approved', resource.reload)}>Approve</button>
          <button className="ag07-button" onClick={() => act(`/maintenance/pm/${p.id}/review`, { decision: 'reject' }, 'PM rejected', resource.reload)}>Reject</button></div>
          : p.decided_by ? `${p.decided_by} · ${fmt.time(p.decided_at)}` : '—'] }))} empty="No recommendations yet." />}</Loading>
  </Panel>
  <MaintenanceRecords key={round} />
  {recording && <MaintenanceActivityDrawer onClose={() => { setRecording(false); setRound(n => n + 1); resource.reload(); }} onSaved={resource.reload} />}
  </>;
}

export function Downtime() {
  const [days, setDays] = useState(14);
  const resource = useResource(`/maintenance/downtime?days=${days}`);
  return <Loading resource={resource}>{d => <>
    <div className="ag07-filter-row"><div className="ag07-chip-row">{[1, 7, 14, 30, 90].map(n => <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>{n} d</button>)}</div></div>
    <div className="hub-charts">
      <Panel title="Downtime by machine" sub="Minutes"><div className="hub-chart"><ResponsiveContainer><BarChart data={d.by_machine}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="machine_id" /><YAxis /><Tooltip /><Legend />
        <Bar dataKey="unplanned" stackId="a" fill="#E0611F" name="Unplanned" /><Bar dataKey="planned" stackId="a" fill="rgba(20, 32, 57,.25)" name="Planned" /></BarChart></ResponsiveContainer></div></Panel>
      <Panel title="Downtime by reason" sub="Minutes"><div className="hub-chart"><ResponsiveContainer><BarChart data={d.by_reason} layout="vertical">
        <CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" /><YAxis type="category" dataKey="reason" width={140} /><Tooltip />
        <Bar dataKey="minutes" fill="#142039" /></BarChart></ResponsiveContainer></div></Panel>
    </div>
    <DowntimeRecords records={d.records} />
  </>}</Loading>;
}

function DowntimeRecords({ records }) {
  const [shown, setShown] = useState(50);
  const rows = records.slice(0, shown);
  return <Panel title="Downtime records" sub={`Newest first · showing ${rows.length} of ${records.length}`}>
    <Table columns={['Start', 'End', 'Machine', 'Reason', 'Failure code', 'Duration', 'Planned']}
      rows={rows.map(r => ({ id: r.id, cells: [fmt.time(r.started_at), r.ended_at ? fmt.time(r.ended_at) : <Badge tone="danger">Ongoing</Badge>, r.machine_id, r.reason, r.failure_code,
        fmt.mins(r.duration_s), r.planned ? 'Yes' : 'No'] }))} />
    {records.length > shown && <div className="hub-actions"><button className="ag07-button" onClick={() => setShown(n => n + 100)}>Show more</button></div>}
  </Panel>;
}

export function Recurring() {
  const resource = useResource('/maintenance/recurring');
  return <Panel title="Recurring failures" sub="Same machine + failure code: ≥2 breakdowns or ≥3 stop events in 90 days">
    <Loading resource={resource}>{rows => <Table columns={['Machine', 'Failure code', 'Breakdowns', 'Stop events', 'Last', 'Recurring']}
      rows={rows.map(g => ({ id: `${g.machine_id}-${g.failure_code}`, cells: [g.machine_id, <code>{g.failure_code}</code>, g.breakdowns, g.stop_events, fmt.time(g.last_at),
        g.recurring ? <Badge tone="warning">Recurring</Badge> : '—'] }))} empty="No failure history." />}</Loading>
  </Panel>;
}

function ImpactBody({ report }) {
  if (!report) return <p className="ag07-empty">No impact data.</p>;
  return <>
    <dl className="ag07-capa-grid">
      <div><dt>State</dt><dd><State value={report.state} /></dd></div>
      <div><dt>Known downtime</dt><dd>{report.known_downtime_minutes} min ({report.ongoing_downtime_minutes} ongoing)</dd></div>
      <div><dt>Repair estimate</dt><dd>{report.estimated_repair_minutes != null ? `${report.estimated_repair_minutes} min` : '—'} <small>{report.estimated_repair_source}</small></dd></div>
      <div><dt>Availability</dt><dd>{report.availability.available ? 'Available' : report.availability.reason}</dd></div>
      <div><dt>Production loss</dt><dd>{report.production_loss}</dd></div>
      <div><dt>Open tickets</dt><dd>{report.open_tickets.map(t => t.ticket_no).join(', ') || '—'}</dd></div>
    </dl>
    <h3>Affected work orders</h3>
    <Table columns={['Work order', 'Product', 'Qty', 'Due', 'Customer order']} rows={report.affected_work_orders.map(w => ({ id: w.work_order_id,
      cells: [w.work_order_id, w.product_id, w.quantity, fmt.time(w.due_date), w.customer_order] }))} empty="None identified." />
    <h3>Affected batches</h3><p>{report.affected_batches.map(b => b.batch_id).join(', ') || '—'}</p>
  </>;
}

export function ProductionImpact() {
  const resource = useResource('/maintenance/impact');
  return <Loading resource={resource}>{rows => <>
    <p className="ag07-note">Shows only figures available from MES / ERP / CMMS. Loss quantities are not estimated without an approved rate and schedule from Production.</p>
    {rows.map(r => <Panel key={r.machine_id} title={`${r.machine_id} · ${r.machine_name}`} sub={`Generated ${fmt.time(r.generated_at)}`}><ImpactBody report={r} /></Panel>)}
    {!rows.length && <Panel title="No production impact"><p className="ag07-empty">No machine is down, unknown, or blocked by an open ticket.</p></Panel>}
  </>}</Loading>;
}

export function HealthReports({ openMachine }) {
  const resource = useResource('/maintenance/reports/health');
  return <><Loading resource={resource}>{d => <Panel title="Machine health report" sub={`Generated ${fmt.time(d.generated_at)}`}
    action={<button className="ag07-button" onClick={() => window.print()}>Print</button>}>
    <Table columns={['Machine', 'State', 'Risk', 'Completeness', 'Unplanned 7 d', 'Cycle (1 h)', 'Open tickets', 'Data gaps']}
      rows={d.machines.map(m => ({ id: m.machine_id, cells: [<button className="ag07-button" onClick={() => openMachine(m.machine_id)}>{m.machine_id}</button>, <State value={m.state} />,
        <Risk level={m.risk_level} score={m.risk_score} />, fmt.pct(m.data_completeness_pct), `${m.unplanned_downtime_7d_h} h`,
        m.cycle ? `${m.cycle.mean_s} s (${m.cycle.deviation_pct > 0 ? '+' : ''}${m.cycle.deviation_pct}%)` : '—', m.open_tickets.join(', ') || '—',
        <small>{m.data_gaps.join('; ') || 'None'}</small>] }))} />
  </Panel>}</Loading>
  <DailyHealthSummaries openMachine={openMachine} /></>;
}

function DailyHealthSummaries({ openMachine }) {
  const resource = useResource('/maintenance/reports/health/daily');
  const [open, setOpen] = useState(null);
  return <Panel title="Daily health summaries" sub="Made automatically by the Maintenance Agent once a day and sent to Maintenance, Production and Management">
    <Loading resource={resource}>{rows => <>
      <Table columns={['Day', 'Summary', 'Running', 'Down', 'Unknown', 'High / critical risk', 'Need attention', '']}
        rows={rows.map(s => ({ id: s.day, cells: [s.day, <small>{s.headline}</small>, s.states.RUN, s.states.DOWN, s.states.UNKNOWN,
          s.risk_levels.High + s.risk_levels.Critical, s.attention.length ? <Badge tone="warning">{s.attention.length}</Badge> : '0',
          <button className="ag07-button" onClick={() => setOpen(open === s.day ? null : s.day)}>{open === s.day ? 'Hide' : 'Details'}</button>] }))}
        empty="No daily summary yet. The first one is made at the next agent cycle after the configured hour." />
      {open && (() => {
        const s = rows.find(r => r.day === open);
        return <><h3>Machines needing attention · {s.day}</h3>
          <Table columns={['Machine', 'Name', 'Why']} rows={s.attention.map(a => ({ id: a.machine_id, cells: [
            <button className="ag07-button" onClick={() => openMachine(a.machine_id)}>{a.machine_id}</button>, a.name, <small>{a.reasons.join('; ')}</small>] }))}
            empty="No machine needed attention." />
          <p className="ag07-note">Unplanned downtime (7 days) {s.unplanned_downtime_7d_h} h · {s.machines_with_data_gaps} machine(s) with data gaps{s.is_simulated ? ' · includes simulated data' : ''}</p></>;
      })()}
    </>}</Loading>
  </Panel>;
}

export function Utilisation({ openMachine }) {
  const [days, setDays] = useState(7);
  const resource = useResource(`/maintenance/reports/utilisation?days=${days}`);
  return <Loading resource={resource}>{d => {
    const s = d.summary;
    const chart = d.machines.filter(m => m.utilisation_pct != null || m.availability_pct != null);
    return <>
      <div className="ag07-filter-row"><div className="ag07-chip-row">{[1, 7, 14, 30, 90].map(n => <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>{n} d</button>)}</div></div>
      <div className="ag07-metrics">
        <Metric label="Average utilisation" value={s.avg_utilisation_pct != null ? `${s.avg_utilisation_pct}%` : '—'} detail={`${s.measured} of ${s.machines} machines reported`} Icon={Factory} />
        <Metric label="Average availability" value={s.avg_availability_pct != null ? `${s.avg_availability_pct}%` : '—'} detail="Time minus recorded downtime" Icon={Timer} />
        <Metric label={`Below ${d.floor_pct}% floor`} value={s.below_floor} detail="Utilisation under the configured floor" Icon={AlertTriangle} />
        <Metric label="Unplanned downtime" value={`${s.unplanned_downtime_h} h`} detail={`${s.no_data} machine(s) with no data`} Icon={Wrench} />
      </div>
      <Panel title="Utilisation and availability by machine" sub={`Last ${d.days} day(s) · machines without data are left out of the chart, not shown as 0 or 100 %`}>
        <div className="hub-chart" style={{ width: '100%', height: 260 }}><ResponsiveContainer width="100%" height="100%"><BarChart data={chart}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="machine_id" /><YAxis domain={[0, 100]} unit="%" /><Tooltip /><Legend />
          <ReferenceLine y={d.floor_pct} stroke="#E0611F" strokeDasharray="4 4" label={{ value: `Floor ${d.floor_pct}%`, position: 'insideTopLeft', fontSize: 11 }} />
          <Bar dataKey="utilisation_pct" fill="#142039" name="Utilisation %" /><Bar dataKey="availability_pct" fill="rgba(20, 32, 57,.3)" name="Availability %" />
        </BarChart></ResponsiveContainer></div>
      </Panel>
      <Panel title="Utilisation report" sub={`Generated ${fmt.time(d.generated_at)}`} action={<button className="ag07-button" onClick={() => window.print()}>Print</button>}>
        <Table columns={['Machine', 'Line', 'State', 'Utilisation', 'Source', 'Availability', 'Planned down', 'Unplanned down', 'Stops', 'Data gaps']}
          rows={d.machines.map(m => ({ id: m.machine_id, cells: [<button className="ag07-button" onClick={() => openMachine(m.machine_id)}>{m.machine_id}</button>, m.line, <State value={m.state} />,
            m.utilisation_pct != null ? <span className={m.below_floor ? 'hub-sensor-out' : ''}>{m.utilisation_pct}%{m.below_floor ? ' ⚠' : ''}</span> : <span className="hub-na">not reported</span>,
            <small>{m.utilisation_basis || '—'}{m.is_simulated && m.utilisation_basis !== 'Simulated' ? ' · Simulated' : ''}</small>, m.availability_pct != null ? `${m.availability_pct}%` : <span className="hub-na">no data</span>,
            `${m.planned_downtime_h} h`, `${m.unplanned_downtime_h} h`, m.stop_events, <small>{m.data_gaps.join('; ') || 'None'}</small>] }))} />
      </Panel>
    </>;
  }}</Loading>;
}



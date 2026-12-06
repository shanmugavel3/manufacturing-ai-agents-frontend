import { useCallback, useEffect, useState } from 'react';
import {
  Activity, ArrowUpRight, Bell, CalendarDays, ClipboardList, FileSpreadsheet,
  BarChart3, Bot, FileText, LayoutDashboard, MessageSquareText, RefreshCw, ScanSearch, ShieldCheck, TriangleAlert,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import './quality-intelligence.css';
import './hub.css';
import './hub-theme.css';

const configuredApi = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').trim().replace(/\/+$/, '');
const api = `${configuredApi.endsWith('/api') ? configuredApi : `${configuredApi}/api`}/ag07`;
export const number = value => Number(value).toLocaleString();
export const percent = value => value == null ? '—' : `${value.toFixed(2)}%`;
export const moment = value => value ? new Date(value).toLocaleString() : 'Unavailable';
const stateName = value => value.replaceAll('_', ' ');

const pages = [
  ['Overview', LayoutDashboard, 'Overview', 'Quality Command Center'],
  ['AI Agent', Bot, 'AI Agent', 'Quality AI Agent', 'Automation', 'Monitor background runs, investigation jobs, and department notifications'],
  ['Inspections', Activity, 'Live inspection lots', 'Live inspection lots', 'Monitoring', 'Validated inspection records and rejection rates by lot'],
  ['Spikes', TriangleAlert, 'Spikes and alerts', 'Spikes and alerts', 'Monitoring', 'Threshold breaches and the lots behind them'],
  ['Defects', BarChart3, 'Defect trends', 'Defect trends', 'Analysis', 'Which defects recur, and where'],
  ['Root cause', ScanSearch, 'Root cause', 'Root cause intelligence', 'Investigation', 'Source observations and contributing-factor hypotheses'],
  ['Complaints', MessageSquareText, 'Complaints', 'Customer complaints', 'Customer quality', 'Complaint intake from email and customer portals'],
  ['CAPA', ClipboardList, 'CAPA', 'CAPA tracker', 'Corrective actions', 'Drafts, corrective actions, deadlines, and recurrence'],
  ['Clearance', ShieldCheck, 'Hold and dispatch', 'Hold and dispatch clearance', 'Dispatch control', 'Check batch, order, and incoming receipt status'],
  ['Reports', FileText, 'Reports', 'Quality reports', 'Reporting', 'Daily inspection results and quality follow-up'],
  ['Updates', Bell, 'Updates', 'Notification log', 'Monitoring', 'Queued and delivered updates by recipient'],
];

async function request(path, options = {}, token = '') {
  const headers = { ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${api}${path}`, { ...options, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const message = Array.isArray(error.detail) ? error.detail.map(item => item.msg).join('. ') : error.detail;
    const failure = new Error(message || `Request failed (${response.status})`);
    failure.status = response.status;
    throw failure;
  }
  return response.json();
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`ag07-badge ag07-${tone}`}>{children}</span>;
}

const PAGE_SIZES = [10, 25, 50];

/** Page numbers to show: first, last, and two either side of the current page, with gaps as null. */
function pageList(page, pages) {
  const list = [];
  for (let n = 1; n <= pages; n += 1) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) list.push(n);
    else if (list[list.length - 1] !== null) list.push(null);
  }
  return list;
}

/** Data table with compact rows and pagination (10 rows a page by default; the pager is hidden for one page). */
export function Table({ columns, rows, empty = 'No records for this selection.', pageSize = 10 }) {
  const [size, setSize] = useState(pageSize);
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);                 // rows can shrink on a live refresh or a filter
  if (!rows.length) return <p className="ag07-empty">{empty}</p>;
  const start = (current - 1) * size;
  const shown = rows.slice(start, start + size);
  return <div className="ag07-table-block">
    <div className="ag07-table-wrap"><table className="ag07-table">
      <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{shown.map(({ id, cells }) => <tr key={id}>
        {cells.map((cell, index) => <td key={index}>{cell ?? '—'}</td>)}
      </tr>)}</tbody>
    </table></div>
    {rows.length > PAGE_SIZES[0] && <nav className="ag07-pager" aria-label="Table pages">
      <span className="ag07-pager-info">{start + 1}–{start + shown.length} of {rows.length}</span>
      <label className="ag07-pager-size">Rows
        <select value={size} onChange={e => { setSize(Number(e.target.value)); setPage(1); }}>
          {PAGE_SIZES.map(n => <option key={n} value={n}>{n}</option>)}
        </select></label>
      <div className="ag07-pager-pages">
        <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous page">‹</button>
        {pageList(current, pages).map((n, i) => n === null ? <span key={`gap${i}`} className="ag07-pager-gap">…</span>
          : <button type="button" key={n} aria-current={n === current ? 'page' : undefined} onClick={() => setPage(n)}>{n}</button>)}
        <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Next page">›</button>
      </div>
    </nav>}
  </div>;
}

/** Page/section loader: spinner, label and skeleton rows that match the panel layout. */
export function Spinner({ label = 'Loading…', rows = 4, compact = false }) {
  return <div className={`ag07-loader ${compact ? 'ag07-loader-compact' : ''}`} role="status" aria-live="polite">
    <div className="ag07-loader-head"><span className="ag07-spinner" aria-hidden="true" /><span>{label}</span></div>
    {rows > 0 && <div className="ag07-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => <span key={index} style={{ width: `${96 - (index % 4) * 14}%` }} />)}
    </div>}
  </div>;
}

export function Panel({ title, sub, action, children }) {
  return <section className="ag07-panel">
    <div className="ag07-panel-head"><div><h2>{title}</h2>{sub && <small>{sub}</small>}</div>{action}</div>
    {children}
  </section>;
}

export function Metric({ label, value, detail, Icon, tone }) {
   return <div className={`ag07-metric ag07-${tone || 'neutral'}`}>
    <div className="ag07-metric-label"><span>{label}</span>{Icon && <Icon size={17} />}</div>
    <strong>{value}</strong><small>{detail}</small>
  </div>;
}

function Counts({ rows }) {
  return <Table columns={['Group', 'Lots', 'Inspected', 'Rejected', 'Rejection']}
    rows={rows.map(item => ({ id: item.name, cells: [
      item.name, number(item.lots), number(item.inspected), number(item.rejected), percent(item.rejection_pct),
    ] }))} />;
}

function featuredSpike(report) {
  return [...report.spikes].sort((a, b) => b.rate_pct - a.rate_pct ||
    Date.parse(b.lot.source_timestamp) - Date.parse(a.lot.source_timestamp))[0];
}

function SpikeBanner({ spike, navigate, detail = false }) {
  if (!spike) return null;
  const { lot, baseline } = spike;
  return <section className="ag07-spike-banner" aria-label="Featured spike">
    <div className="ag07-spike-number">
      <Badge tone="spike"><TriangleAlert size={12} />{detail && spike.severity ? stateName(spike.severity) : 'Spike detected'}</Badge>
      <strong>{percent(spike.rate_pct)}</strong>
      <small>{number(lot.rejected)} rejected of {number(lot.inspected)} inspected</small>
    </div>
    <dl className="ag07-data-grid">
      <div><dt>Product</dt><dd>{lot.product}</dd></div>
      <div><dt>Batch</dt><dd>{lot.batch}</dd></div>
      <div><dt>Machine · shift</dt><dd>{lot.machine || 'Unknown'} · {lot.shift ? 'Shift ' + lot.shift : 'Unknown'}</dd></div>
      <div><dt>Stage</dt><dd>{lot.stage || 'Unknown'}</dd></div>
      <div><dt>Four-week baseline</dt><dd>{percent(baseline.rejection_pct)}{spike.spike_magnitude != null && ' · ' + spike.spike_magnitude.toFixed(1) + '× baseline'}</dd></div>
      <div><dt>Main defects</dt><dd>{lot.defect_codes.join(', ') || 'Unknown'}</dd></div>
    </dl>
    {!detail && <div className="ag07-spike-actions">
      <button className="ag07-primary ag07-orange-button" onClick={() => navigate('Root cause', lot.source_id)}>Open investigation</button>
      <button className="ag07-button" onClick={() => navigate('CAPA', spike.draft_id)}>Review CAPA draft</button>
      <button className="ag07-banner-link" onClick={() => navigate('Updates')}>Quality, Production and Master notified · view log</button>
    </div>}
  </section>;
}

function RejectionChart({ report, spike }) {
  const baseline = spike?.baseline.rejection_pct;
  const relative = baseline > 0 ? baseline * spike.thresholds.multiplier : null;
  const absolute = spike?.thresholds.absolute_pct;
  const thresholds = [relative, absolute].filter(value => value != null);
  const trigger = thresholds.length ? Math.min(...thresholds) : null;
  return <Panel title="Rejection rate vs baseline" sub="Last 14 days · observed daily rates and the featured lot’s baseline">
    <div className="ag07-chart-key"><span>Plant rejection</span>{baseline != null && <span className="ag07-key-baseline">Lot baseline {percent(baseline)}</span>}
      {trigger != null && <span className="ag07-key-threshold">Lot threshold {percent(trigger)}</span>}</div>
    <div className="ag07-chart"><ResponsiveContainer width="100%" height="100%">
      <AreaChart data={report.rejection_trend.slice(-14)} margin={{ top: 8, right: 12, bottom: 0, left: 1 }}>
        <CartesianGrid vertical={false} stroke="rgba(14, 156, 134, .15)" />
        <XAxis dataKey="date" tickFormatter={value => value.slice(5)} minTickGap={22} tickLine={false} />
        <YAxis unit="%" width={37} tickLine={false} domain={[0, 'auto']} />
        <Tooltip formatter={value => [percent(value), 'Rejection']} />
        {baseline != null && <ReferenceLine y={baseline} stroke="rgba(20, 32, 57,.45)" strokeDasharray="5 4" ifOverflow="extendDomain" />}
        {trigger != null && <ReferenceLine y={trigger} stroke="#E0611F" ifOverflow="extendDomain" />}
        <Area dataKey="rejection_pct" stroke="#142039" fill="rgba(224, 97, 31, .18)" fillOpacity={0.65} type="linear" strokeWidth={2}
          dot={{ r: 3 }} connectNulls isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer></div>
  </Panel>;
}

function MachineShift({ report }) {
  const lots = report.lots.filter(lot => lot.machine && lot.shift);
  const machines = [...new Set(lots.map(lot => lot.machine))].sort();
  const shifts = [...new Set(lots.map(lot => lot.shift))].sort();
  const spikes = new Set(report.spikes.map(spike => spike.lot.source_id));
  return <Panel title="Machine × shift" sub="Rejection by inspected quantity · orange marks a cell with a spike">
    <Table columns={['Machine', ...shifts.map(shift => 'Shift ' + shift)]} rows={machines.map(machine => ({
      id: machine,
      cells: [<strong>{machine}</strong>, ...shifts.map(shift => {
        const matching = lots.filter(lot => lot.machine === machine && lot.shift === shift);
        const inspected = matching.reduce((sum, lot) => sum + lot.inspected, 0);
        const rejected = matching.reduce((sum, lot) => sum + lot.rejected, 0);
        const hot = matching.some(lot => spikes.has(lot.source_id));
        return <span className={'ag07-heat ' + (hot ? 'ag07-heat-hot' : '')}
          title={inspected ? rejected + ' rejected of ' + inspected : 'No lots'}>{inspected ? percent(100 * rejected / inspected) : '—'}</span>;
      })],
    }))} />
  </Panel>;
}

function Overview({ report, navigate, send, automation }) {
  const [group, setGroup] = useState('stage');
  const [supplier, setSupplier] = useState(null);
  const [supplierError, setSupplierError] = useState('');
  const spike = featuredSpike(report);
  const { totals } = report;
  const drafts = report.capa.filter(item => item.human_approval_required);
  const open = report.capa.filter(item => item.status !== 'closed');
  const held = report.dispatch.filter(item => item.status === 'NOT CLEARED');
  const unknown = report.dispatch.filter(item => item.status === 'UNKNOWN');
  const maxDefects = Math.max(1, ...report.defects.map(defect => defect.affected_lots));
  const approvals = [
    ...drafts.map(item => ({ id: item.id, title: 'CAPA draft: ' + ((item.defect_codes || []).join(', ') || 'rejection') + ' on ' + (item.batch || item.id),
      who: 'Quality Manager · human approval required', go: () => navigate('CAPA', item.id) })),
    ...(spike ? [
      { id: 'inspect-' + spike.alert_id, title: 'Extra inspection on batch ' + spike.lot.batch,
        who: 'Quality Manager · ' + (spike.recommended_inspections[0] || 'human approval required'), go: () => navigate('Root cause', spike.lot.source_id) },
      { id: 'share-' + spike.alert_id, title: 'Share spike details with Production Agent',
        who: 'Production head · confirm before sending', go: () => navigate('Updates') },
    ] : []),
  ];
  const loadSuppliers = async () => {
    setSupplierError('');
    try { setSupplier(await send('/procurement/suppliers?day=' + report.date)); }
    catch (error) { setSupplierError(error.message); }
  };
  return <>
    <SpikeBanner spike={spike} navigate={navigate} />
    <div className="ag07-metrics ag07-metrics-five">
      <Metric label="Pieces inspected" value={number(totals.inspected)} detail="IQC · IPQC · FQC" />
      <Metric label="Plant rejection rate" value={percent(totals.rejection_pct)} detail={number(totals.rejected) + ' rejected'} />
      <Metric label="Detected spikes" value={number(report.spikes.length)} detail={spike?.lot.machine || 'Selected report date'} tone="warning" />
      <Metric label="Open CAPA" value={number(open.length)} detail={open.filter(item => item.overdue).length + ' overdue'} tone="purple" />
      <Metric label="Batches not cleared" value={number(held.length)} detail={unknown.length + ' clearance unknown'} tone="purple" />
    </div>
    <div className="ag07-two-col"><RejectionChart report={report} spike={spike} /><MachineShift report={report} /></div>
    <div className="ag07-two-col ag07-balanced">
      <Panel title="Recurring defects" sub="Lots affected in the last 28 days" action={<button className="ag07-button" onClick={() => navigate('Defects')}>View trends</button>}>
        {report.defects.length === 0 && <p className="ag07-empty">No defects recorded in this period.</p>}
        <div className="ag07-defect-ranking">{report.defects.slice(0, 6).map(defect => <div key={defect.code}>
          <div><strong>{defect.code}</strong><small>{defect.affected_lots} lots · {defect.recurring ? 'Recurring' : 'Single lot'}</small></div>
          <div className="ag07-meter"><span className={defect.recurring ? 'ag07-meter-hot' : ''} style={{ width: (100 * defect.affected_lots / maxDefects) + '%' }} /></div>
        </div>)}</div>
      </Panel>
      <Panel title="Awaiting human approval" sub="Quality Agent never decides these alone" action={<Badge tone="warning">{approvals.length} pending</Badge>}>
        <div className="ag07-followups">{approvals.slice(0, 5).map(item => <button key={item.id} onClick={item.go}>
          <span><strong>{item.title}</strong><small>{item.who}</small></span><span className="ag07-button">Review</span>
        </button>)}</div>
        {!approvals.length && <p className="ag07-empty">Nothing waiting for review.</p>}
      </Panel>
    </div>
    <Panel title="AI Agent Activity" sub="Background monitoring, investigations, and delivery" action={<button className="ag07-button" onClick={() => navigate('AI Agent')}>Open AI Agent</button>}>
      {automation && <div className="ag07-filter-row">
        <Badge tone={automation.status === 'Running' ? 'success' : 'warning'}>{automation.status}</Badge>
        <small>Last run {moment(automation.last_monitoring_at)} · Next run {moment(automation.next_monitoring_at)} · {automation.investigations_completed} completed investigations</small>
      </div>}
      <ol className="ag07-timeline">
        {[...report.lots.slice(0, 3).map(lot => ({ id: lot.source_id, at: lot.source_timestamp, text: lot.source_id + ' · ' + (lot.stage || 'Inspection') + ' lot validated' })),
          ...report.spikes.map(item => ({ id: item.alert_id, at: item.detected_at, text: item.lot.batch + ' · Spike detected and CAPA draft prepared', spike: true }))]
          .sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).map(item => <li key={item.id} className={item.spike ? 'ag07-timeline-spike' : ''}>
            <small>{moment(item.at)}</small>{item.text}
          </li>)}
      </ol>
    </Panel>
    <div className="ag07-two-col ag07-balanced">
      <Panel title="CAPA tracker" action={<button className="ag07-button" onClick={() => navigate('CAPA')}>Open tracker</button>}>
        <Table columns={['Batch', 'Owner', 'Status', 'Due']} rows={open.slice(0, 5).map(item => ({ id: item.id, cells: [
          item.batch, item.owner, <Badge tone={item.overdue ? 'warning' : 'neutral'}>{item.overdue ? 'Overdue' : stateName(item.status)}</Badge>, item.due_date || 'Missing',
        ] }))} />
      </Panel>
      <Panel title="Hold and dispatch" action={<button className="ag07-button" onClick={() => navigate('Clearance')}>Check clearance</button>}>
        <Table columns={['Batch', 'Status', 'Reason']} rows={[...held, ...unknown].slice(0, 5).map(item => ({ id: item.batch, cells: [
          item.batch, <Badge tone="warning">{item.status}</Badge>, item.reason,
        ] }))} />
      </Panel>
    </div>
    <Panel title="Complaint intake" action={<button className="ag07-button" onClick={() => navigate('Complaints')}>Open complaints</button>}>
      <TicketTable tickets={report.complaints.tickets} />
    </Panel>
    <div className="ag07-two-col ag07-balanced">
      <Panel title="Rejection comparisons" action={<select aria-label="Compare by" value={group} onChange={event => setGroup(event.target.value)}>
        {['stage', 'machine', 'shift', 'product', 'batch', 'supplier'].map(field => <option key={field} value={field}>{field}</option>)}
      </select>}><Counts rows={report.comparisons[group]} /></Panel>
      <Panel title="Supplier IQC · last 28 days" action={<button className="ag07-button" onClick={loadSuppliers}>Load rates</button>}>
        {supplierError && <p role="alert">{supplierError}</p>}
        {supplier?.through === report.date && <Counts rows={supplier.supplier_iqc} />}
      </Panel>
    </div>
    <section className="ag07-panel ag07-agents" aria-label="Connected agents"><h2>Connected agents</h2>
      {['Production', 'Maintenance', 'Procurement', 'Inventory', 'Logistics', 'Sales', 'Master'].map(name => <span key={name}>{name}</span>)}
    </section>
  </>;
}

function Inspections({ report, send, refresh }) {
  const [file, setFile] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState('');
  const [shift, setShift] = useState('');
  const [spikesOnly, setSpikesOnly] = useState(false);
  const spikeIds = new Set(report.spikes.map(spike => spike.lot.source_id));
  const shifts = [...new Set(report.lots.map(lot => lot.shift).filter(Boolean))].sort();
  const visible = report.lots.filter(lot => (!stage || lot.stage === stage) && (!shift || lot.shift === shift)
    && (!spikesOnly || spikeIds.has(lot.source_id)));
  const noBaseline = report.lots.filter(lot => ['zero', 'missing'].includes(lot.assessment?.baseline.state));
  const sources = [...new Set([...report.lots.map(lot => lot.source).filter(Boolean),
    ...report.spikes.flatMap(spike => spike.data_sources || [])])].sort();
  const missingReadings = [...new Set(report.spikes.filter(spike => spike.missing_information.includes('machine_readings'))
    .map(spike => spike.lot.machine).filter(Boolean))];
  const exportCsv = () => {
    const columns = ['source_id', 'source_timestamp', 'product', 'batch', 'stage', 'machine', 'shift', 'inspected', 'accepted', 'rejected', 'rejection_pct'];
    const csvCell = value => {
      const text = String(value ?? '');
      const safe = typeof value === 'string' && /^[\s]*[=+@-]/.test(text) ? "'" + text : text;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const csv = [columns.join(','), ...visible.map(lot => columns.map(column => csvCell(lot[column])).join(','))];
    const url = URL.createObjectURL(new Blob([csv.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ag07-inspections-' + report.date + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const upload = async event => {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    try {
      const result = await send(`/lots/import?filename=${encodeURIComponent(file.name)}`, {
        method: 'POST', body: file, headers: { 'Content-Type': 'application/octet-stream' },
      });
      setFeedback({ text: `${result.inserted} imported · ${result.duplicates} duplicates · ${result.spikes.length} new spikes` });
      refresh();
    } catch (error) { setFeedback({ text: error.message, error: true }); }
    finally { setBusy(false); }
  };
  return <>
    <div className="ag07-metrics">
      <Metric label="Lots received" value={report.totals.lots} detail={report.comparisons.stage.map(item => item.name + ' ' + item.lots).join(' · ') || 'Selected report date'} />
      <Metric label="Spikes flagged" value={report.spikes.length} detail="Selected report date" tone="warning" />
      <Metric label="Baseline limitations" value={report.lots.filter(lot => ['zero', 'missing'].includes(lot.assessment?.baseline.state)).length} detail="Zero or missing rejection baseline" />
      <Metric label="Latest lot" value={report.lots.length ? new Date(report.lots[0].source_timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'} detail={report.lots[0]?.source_id || 'No lots on this date'} />
    </div>
    <Panel title="Inspection lots" sub="Rejection percentage is rejected quantity divided by inspected quantity."
      action={<button className="ag07-button" onClick={exportCsv} disabled={!visible.length}>Export CSV</button>}>
      <div className="ag07-filter-row ag07-chip-row" role="group" aria-label="Filter inspection lots">
        {['', 'IQC', 'IPQC', 'FQC'].map(item => <button type="button" key={'stage' + item} aria-pressed={stage === item}
          onClick={() => setStage(item)}>{item || 'All stages'}</button>)}
        {['', ...shifts].map(item => <button type="button" key={'shift' + item} aria-pressed={shift === item}
          onClick={() => setShift(item)}>{item ? 'Shift ' + item : 'All shifts'}</button>)}
        <button type="button" aria-pressed={spikesOnly} onClick={() => setSpikesOnly(!spikesOnly)}>Spikes only</button>
      </div>
      <Table columns={['Inspection lot', 'Product / batch', 'Stage', 'Machine / shift', 'Supplier / material', 'Rejected / inspected', 'Accepted', 'Defects', 'Baseline', 'Status']}
        rows={visible.map(lot => ({ id: lot.source_id, cells: [
          <><strong>{lot.source_id}</strong><small>{lot.source} · {moment(lot.source_timestamp)}</small></>,
          <>{lot.product}<small>{lot.batch}</small></>, lot.stage,
          <>{lot.machine || '—'}<small>{lot.shift ? `Shift ${lot.shift}` : '—'}</small></>,
          <>{lot.supplier || '—'}<small>{lot.material_batch || '—'}</small></>,
          <>{number(lot.rejected)} / {number(lot.inspected)}<small>{percent(lot.rejection_pct)}</small></>,
          number(lot.accepted),
          <>{lot.defect_codes.join(', ') || '—'}<small>{[lot.defect_category, lot.severity].filter(Boolean).join(' · ')}</small></>,
          lot.assessment?.baseline.state === 'available' ? percent(lot.assessment.baseline.rejection_pct) : (lot.assessment?.baseline.state || '—'),
          spikeIds.has(lot.source_id) ? <Badge tone="warning">Spike</Badge> :
            <><Badge>{lot.assessment?.classification || 'Validated'}</Badge>
              {lot.assessment?.missing_information?.length > 0 && <small>Missing {lot.assessment.missing_information.map(stateName).join(', ')}</small>}</>,
        ] }))} />
    </Panel>
    <div className="ag07-two-col ag07-balanced">
      <Panel title="Data validation" sub="Checked before any calculation">
        <ul className="ag07-missing">
          <li><Badge tone="danger">Invalid</Badge><span>Records where rejected exceeds inspected, or accepted plus rejected does not equal inspected, are refused at import and excluded from analysis until the inspector corrects them.</span></li>
          {noBaseline.map(lot => <li key={lot.source_id}><Badge>No baseline</Badge><span>Lot {lot.source_id} ({lot.product}) has {lot.assessment.baseline.state === 'zero' ? 'a zero' : 'no'} four-week baseline. Quality Agent reports the limit and does not invent one.</span></li>)}
        </ul>
      </Panel>
      <Panel title="Sources reporting">
        <div className="ag07-chip-row">{sources.map(name => <Badge key={name} tone="purple">{name}</Badge>)}</div>
        {missingReadings.length > 0 && <p className="ag07-empty">Machine operating parameters are not available for {missingReadings.join(', ')}.</p>}
      </Panel>
    </div>
    <Panel title="Import inspection lots" action={<FileSpreadsheet size={20} />}>
      <form className="ag07-form" onSubmit={upload}>
        <label className="ag07-file-drop" onDragOver={event => event.preventDefault()} onDrop={event => {
          event.preventDefault();
          setFile(event.dataTransfer.files[0] || null);
        }}>
          <input type="file" accept=".csv,.xlsx" onChange={event => setFile(event.target.files[0] || null)} />
          <span>{file ? file.name : 'Drop or choose an Excel or CSV file'}</span>
        </label>
        <button className="ag07-primary" disabled={!file || busy}>{busy ? 'Importing…' : 'Import lots'}</button>
      </form>
      {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
    </Panel>
  </>;
}

function Factors({ factors }) {
  return <ul className="ag07-factors">{factors.map(factor => <li key={factor.hypothesis}>
    <strong>{factor.hypothesis}</strong>
    <ul>{factor.evidence.map(evidence => <li key={evidence.source_id}>
      {evidence.detail} <small>{evidence.source} · {evidence.source_id} · {moment(evidence.source_timestamp)}</small>
    </li>)}</ul>
  </li>)}</ul>;
}

function Spikes({ report, navigate }) {
  const gaps = report.lots.filter(lot => ['missing', 'zero'].includes(lot.assessment?.baseline.state));
  return <>
    <div className="ag07-metrics ag07-metrics-three">
      <Metric label="Spikes detected" value={report.spikes.length} detail="Selected report day" />
      <Metric label="Critical spikes" value={report.spikes.filter(spike => spike.severity === 'critical').length} detail="Severity from inspection lots" tone="warning" />
      <Metric label="Baseline limitations" value={gaps.length} detail="Missing or zero historical rejection" />
    </div>
    <div className="ag07-two-col">
      <Panel title="Alerts" sub="Rejection spikes on the selected report date">
        <div className="ag07-records">{[...report.spikes].sort((a, b) => Date.parse(b.detected_at) - Date.parse(a.detected_at)).map(spike => <article key={spike.alert_id}>
          <div><Badge tone="warning">{spike.severity || 'Spike'}</Badge><Badge>{stateName(spike.capa_status)}</Badge>
            <h3>{spike.major_defects.join(', ') || 'Rejection spike'} · {spike.lot.machine || 'Unknown machine'}</h3>
            <small>{spike.lot.product} · {spike.lot.batch} · {percent(spike.rate_pct)} against {percent(spike.baseline.rejection_pct)}</small>
          </div>
          <button className="ag07-button" onClick={() => navigate('Root cause', spike.lot.source_id)}>Open</button>
        </article>)}</div>
        {!report.spikes.length && <p className="ag07-empty">No spikes detected for this date.</p>}
      </Panel>
      <Panel title="Notification recipients" action={<button className="ag07-button" onClick={() => navigate('Updates')}>View log</button>}>
        <p>Quality, Production, and Master receive spike notifications. Open the notification log to verify delivery.</p>
      </Panel>
    </div>
  </>;
}

function Defects({ report }) {
  return <Panel title="Defect trends" sub="Affected lots in the last 28 days, with observed product and process associations">
    <div className="ag07-defect-grid">
      {report.defects.map(defect => {
        const peak = Math.max(1, ...defect.trend.map(item => item.affected_lots));
        return <article className="ag07-defect-card" key={defect.code}>
          <div><strong>{defect.code}</strong><Badge tone={defect.recurring ? 'warning' : 'purple'}>{defect.recurring ? 'Recurring' : 'Single lot'}</Badge></div>
          <div className="ag07-defect-volume"><strong>{defect.affected_lots}</strong><small>Affected lots</small></div>
          <div className="ag07-mini-trend" role="img" aria-label={defect.trend.map(item => item.date + ' ' + item.affected_lots + ' lots').join(', ')}>
            {defect.trend.map(item => <span key={item.date} title={item.date + ' · ' + item.affected_lots + ' lots'}
              style={{ height: Math.max(5, 100 * item.affected_lots / peak) + '%' }} />)}
          </div>
          <dl>{Object.entries(defect.associations).map(([field, values]) => <div key={field}>
            <dt>{stateName(field)}</dt><dd>{values.map(value => value.name + ' (' + value.affected_lots + ')').join(', ')}</dd>
          </div>)}</dl>
        </article>;
      })}
    </div>
    {!report.defects.length && <p className="ag07-empty">No defects recorded in this period.</p>}
  </Panel>;
}

const statusTone = { Observed: 'purple', Hypothesis: 'warning', 'No data': 'neutral' };

function EvidenceAreas({ report, spike, draft }) {
  const { lot, evidence } = spike;
  const hypothesised = source => spike.hypotheses.some(factor => factor.evidence.some(item => item.source === source));
  const area = (items, source) => !items?.length ? 'No data' : hypothesised(source) ? 'Hypothesis' : 'Observed';
  const peers = report.lots.filter(item => item.shift === lot.shift && item.machine && item.machine !== lot.machine);
  const peerInspected = peers.reduce((sum, item) => sum + item.inspected, 0);
  const peerRate = peerInspected ? 100 * peers.reduce((sum, item) => sum + item.rejected, 0) / peerInspected : null;
  const receipt = lot.material_batch && report.receipts.find(item => item.material_batch === lot.material_batch);
  const recurring = report.defects.filter(defect => spike.major_defects.includes(defect.code) && defect.recurring);
  const latest = items => items?.length ? items[items.length - 1].detail || items[items.length - 1].description : null;
  const rows = [
    ['Historical rejection trend', area(evidence.historical_rejections), evidence.historical_rejections?.length
      ? evidence.historical_rejections.length + ' earlier lots reviewed · ' + latest(evidence.historical_rejections) : 'No earlier lots for this product'],
    ['Machine operating conditions', area(evidence.machine_readings, 'Machine monitoring'), latest(evidence.machine_readings) || 'Operating parameters for ' + (lot.machine || 'this machine') + ' are not available'],
    ['Maintenance history', area(evidence.overlapping_maintenance, 'Maintenance'), latest(evidence.overlapping_maintenance) || 'No overlapping maintenance records'],
    ['Material batch changes', area(evidence.material_history, 'Inventory / Procurement'), latest(evidence.material_history) || 'No material changes recorded'],
    ['Supplier inspection results', receipt ? 'Observed' : 'No data', receipt ? receipt.receipt + ' · ' + receipt.reason : 'Incoming result for ' + (lot.material_batch || 'the material lot') + ' has not arrived'],
    ['Shift-wise performance', peerRate == null ? 'No data' : 'Observed', peerRate == null ? 'No other machines on this shift today'
      : 'Other Shift ' + lot.shift + ' machines: ' + percent(peerRate) + ' against ' + percent(spike.rate_pct) + ' on ' + lot.machine],
    ['Previous similar defects', recurring.length ? 'Observed' : 'No data', recurring.length
      ? recurring.map(defect => defect.code + ' in ' + defect.affected_lots + ' lots over 28 days').join(', ') : 'No recurrence of these defects'],
    ['Historical CAPA records', area(evidence.past_capa, 'Historical QMS CAPA'), latest(evidence.past_capa) || 'No earlier CAPA on this defect'],
  ];
  return <>
    <div className="ag07-two-col">
      <Panel title="Lot details">
        <dl className="ag07-detail-grid">
          {[['Product', lot.product], ['Batch ID', lot.batch], ['Machine ID', lot.machine], ['Shift', lot.shift],
            ['Inspection stage', lot.stage], ['Inspected', number(lot.inspected) + ' pcs'], ['Rejected', number(lot.rejected) + ' pcs'],
            ['Spike status', 'Detected' + (spike.spike_magnitude != null ? ', ' + spike.spike_magnitude.toFixed(1) + '× baseline' : '')],
            ['Major defects', spike.major_defects.join(', ')], ['Responsible dept.', spike.responsible_department],
          ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Unavailable'}</dd></div>)}
        </dl>
      </Panel>
      <Panel title="Missing information">
        <ul className="ag07-missing">
          {spike.missing_information.map(item => <li key={item}><TriangleAlert size={15} /><span>{stateName(item)} not available.</span></li>)}
          {!draft?.due_date && <li><TriangleAlert size={15} /><span>CAPA due date must come from the QMS.</span></li>}
        </ul>
        {!spike.missing_information.length && draft?.due_date && <p className="ag07-empty">No gaps flagged.</p>}
      </Panel>
    </div>
    <div className="ag07-two-col">
      <Panel title={'Investigation: ' + (spike.major_defects.join(', ') || 'rejection') + ' on ' + (lot.machine || 'unknown machine') + ', batch ' + lot.batch}
        sub="Quality Agent checks eight evidence areas whenever a spike is detected">
        <Table columns={['Evidence area', 'Finding', 'Status']} rows={rows.map(([name, status, finding]) => ({
          id: name, cells: [<strong>{name}</strong>, finding, <Badge tone={statusTone[status]}>{status}</Badge>],
        }))} />
      </Panel>
      <Panel title="How Quality Agent treats causes">
        <dl className="ag07-legend">
          <div><dt><Badge tone="purple">Observed</Badge></dt><dd>Seen in data, such as a rate or a timestamp.</dd></div>
          <div><dt><Badge tone="warning">Hypothesis</Badge></dt><dd>A possible explanation with evidence behind it. It is never called a root cause.</dd></div>
          <div><dt><Badge tone="success">Confirmed</Badge></dt><dd>Only after a validated CAPA closure.</dd></div>
        </dl>
        <p className="ag07-note">No supplier is blamed without verified evidence and approval.</p>
      </Panel>
    </div>
    {draft && <Panel title="CAPA draft" sub={draft.review_status}>
      <dl className="ag07-capa-grid">
        {[['Problem', draft.problem_description], ['Containment', draft.recommended_containment],
          ['Proposed corrective action', draft.proposed_corrective_action], ['Proposed preventive action', draft.proposed_preventive_action],
          ['Responsible department', draft.responsible_department], ['Verification', (draft.verification_requirements || []).join(' ')],
        ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Unavailable'}</dd></div>)}
      </dl>
      <small>Deadline: {draft.due_date || 'to be set from the QMS on approval'}</small>
    </Panel>}
  </>;
}

function RootCause({ report, navigate, focus }) {
  const spike = report.spikes.find(item => item.lot.source_id === focus) || featuredSpike(report);
  if (!spike) return <Panel title="Investigation"><p className="ag07-empty">Choose a report date with a recorded spike.</p></Panel>;
  return <>
    <SpikeBanner spike={spike} navigate={navigate} detail />
    <div className="ag07-review-strip"><TriangleAlert size={18} /><span><strong>Human approval required</strong>
      <small>Disposition and corrective actions are reviewed by Quality.</small></span>
      <button className="ag07-primary ag07-orange-button" onClick={() => navigate('CAPA', spike.draft_id)}>Review CAPA draft</button>
    </div>
    <EvidenceAreas report={report} spike={spike} draft={report.capa.find(item => item.id === spike.draft_id)} />
    <div className="ag07-two-col ag07-investigation">
    <Panel key={spike.lot.source_id} title={`Investigation · ${spike.lot.batch}`}
      action={<Badge tone="warning">{spike.triggers.join(' + ')} trigger</Badge>}>
    <small>{spike.alert_id} · Detected {moment(spike.detected_at)}</small>
    <p><strong>{percent(spike.rate_pct)}</strong> · {number(spike.lot.rejected)} rejected of {number(spike.lot.inspected)} inspected · {spike.lot.stage || 'Stage unavailable'} · {spike.lot.machine || 'Machine unavailable'} · {spike.lot.shift ? `Shift ${spike.lot.shift}` : 'Shift unavailable'}</p>
    <p>Previous four weeks: {spike.baseline.state === 'available' ? percent(spike.baseline.rejection_pct) : spike.baseline.state} · {number(spike.baseline.rejected)} rejected of {number(spike.baseline.inspected)} inspected</p>
    <p>Deviation: {spike.deviation_pp == null ? 'Unavailable' : `${spike.deviation_pp.toFixed(2)} percentage points`} · Threshold: {spike.thresholds.multiplier}× baseline{spike.thresholds.absolute_pct != null && ` or ${percent(spike.thresholds.absolute_pct)}`}</p>
    <p>Defects: {spike.major_defects.join(', ') || 'Unavailable'} · Severity: {spike.severity_assessment || spike.severity || 'Unavailable'} · CAPA: {stateName(spike.capa_status)} · Clearance: {spike.quality_hold_status.status}</p>
    <h3>Contributing-factor hypotheses</h3>
    <Factors factors={spike.hypotheses} />
    <details className="ag07-evidence"><summary>Source records reviewed</summary>
      <Table columns={['Source', 'Record', 'Timestamp', 'Observation']} rows={[
        ...spike.evidence.historical_rejections,
        ...spike.evidence.overlapping_maintenance.map(item => ({ ...item, source: 'Maintenance', detail: item.description })),
        ...spike.evidence.material_history.map(item => ({ ...item, source: 'Inventory / Procurement', detail: item.description })),
        ...spike.evidence.production, ...spike.evidence.machine_readings, ...spike.evidence.past_capa,
      ].map(item => ({ id: `${item.source}-${item.source_id}`, cells: [
        item.source, item.source_id, moment(item.source_timestamp), item.detail,
      ] }))} />
    </details>
    </Panel>
    <div className="ag07-investigation-aside">
      <Panel title="AI investigation" sub={spike.ai_investigation ? spike.ai_investigation.engine + ' analysis · ' + moment(spike.ai_investigation.completed_at) : 'Queued for background investigation'}>
        {spike.ai_investigation ? <>
          <Factors factors={spike.ai_investigation.hypotheses} />
          <h3>Verification and containment</h3>
          <ul>{[...spike.ai_investigation.verification, ...spike.ai_investigation.containment].map((item, index) => <li key={index}>{item}</li>)}</ul>
        </> : <p>The inspection alert and CAPA draft are available while the agent processes the investigation.</p>}
      </Panel>
      <Panel title="Recommended next steps" sub={spike.responsible_department}>
        <ol className="ag07-next-steps">{spike.recommended_inspections.map(item => <li key={item}>{item}</li>)}</ol>
        <h3>Proposed corrective actions</h3>
        <ul>{spike.recommended_corrective_actions.map(item => <li key={item}>{item}</li>)}</ul>
      </Panel>
      <Panel title="Status and sources">
        <Badge tone={spike.quality_hold_status.clear ? 'success' : 'warning'}>{spike.quality_hold_status.status}</Badge>
        {spike.missing_information.length > 0 && <p>Missing or unconfirmed: {spike.missing_information.map(stateName).join(', ')}.</p>}
        <p>{spike.data_sources.join(' · ')}</p>
        <button className="ag07-button" onClick={() => navigate('CAPA', spike.draft_id)}>Track CAPA <ArrowUpRight size={15} /></button>
      </Panel>
    </div>
    </div>
  </>;
}

function Reports({ report, selectDay }) {
  const open = report.capa.filter(item => item.status !== 'closed');
  const gaps = [...new Set(report.spikes.flatMap(spike => spike.missing_information))];
  const previous = report.rejection_trend.filter(day => day.date !== report.date && day.lots > 0).slice(-5).reverse();
  const lines = [
    ['Summary', number(report.totals.inspected) + ' inspected · ' + number(report.totals.rejected) + ' rejected · ' + percent(report.totals.rejection_pct) + ' rejection'],
    ['Spikes', report.spikes.map(spike => spike.lot.batch + ' · ' + percent(spike.rate_pct)).join(' | ') || 'No spikes recorded'],
    ['Defects', report.defects.slice(0, 4).map(defect => defect.code + ' (' + defect.affected_lots + ' affected lots)').join(', ') || 'No defects recorded'],
    ['CAPA', open.length + ' open · ' + open.filter(item => item.overdue).length + ' overdue'],
    ['Holds', report.dispatch.filter(item => item.status === 'NOT CLEARED').length + ' not cleared · ' + report.dispatch.filter(item => item.status === 'UNKNOWN').length + ' unknown'],
    ['Complaints', report.complaints.total + ' tickets · ' + report.complaints.unmatched_batches + ' batches to match'],
    ['Data gaps', gaps.length ? gaps.map(stateName).join(', ') : 'No gaps flagged in spike reports'],
  ];
  return <div className="ag07-two-col ag07-with-aside">
    <Panel title={'Daily quality report · ' + report.date} sub={'Generated ' + moment(report.generated_at)}>
      <dl className="ag07-report-lines">{lines.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <button className="ag07-primary ag07-no-print" onClick={() => window.print()}>Print / save PDF</button>
    </Panel>
    <Panel title="Earlier inspection dates">
      <div className="ag07-records">{previous.map(day => <article key={day.date}>
        <span>{day.date}<small>{day.lots} lots</small></span><button className="ag07-button" onClick={() => selectDay(day.date)}>Open</button>
      </article>)}</div>
      {!previous.length && <p className="ag07-empty">No earlier lots in this reporting window.</p>}
    </Panel>
  </div>;
}

function Capa({ report, send, focus, navigate }) {
  const [result, setResult] = useState('');
  const ordered = [...report.capa].sort((a, b) => Number(b.id === focus) - Number(a.id === focus));
  const lanes = [
    ['Draft', item => item.human_approval_required],
    ['In progress', item => item.status === 'in_progress' && !item.overdue],
    ['Open', item => item.status === 'open' && !item.overdue],
    ['Overdue', item => item.overdue],
    ['Recurrence', item => item.recurrence_after_implementation.length > 0],
  ];
  const review = async (event, draft) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setResult('');
    try {
      await send('/communications/review', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft_id: draft.id, named_supplier: values.get('supplier'), communication: values.get('communication') }) });
      setResult(`${draft.batch}: queued for Quality Manager approval.`);
      form.reset();
    } catch (error) { setResult(error.message); }
  };
  return <>
    <div className="ag07-metrics">
      <Metric label="Open CAPA" value={report.capa.filter(item => item.status !== 'closed').length} detail="Draft and active cases" />
      <Metric label="Overdue" value={report.capa.filter(item => item.overdue).length} detail="Based on recorded QMS deadlines" tone="warning" />
      <Metric label="Recurrence after action" value={report.capa.filter(item => item.recurrence_after_implementation.length).length} detail="Cases with subsequent matching defects" />
      <Metric label="Drafts to review" value={report.capa.filter(item => item.human_approval_required).length} detail="Awaiting human review" />
    </div>
    <Panel title="Corrective and preventive actions" sub="Select a case to see its evidence, actions, and QMS dates">
      <div className="ag07-kanban">{lanes.map(([label, filter]) => {
        const cases = report.capa.filter(filter);
        return <section key={label} className="ag07-lane"><div><strong>{label}</strong><Badge>{cases.length}</Badge></div>
          {cases.map(item => <button key={item.id} className="ag07-case" onClick={() => navigate('CAPA', item.id)}>
            <strong>{item.batch || item.id}</strong><small>{item.owner || item.responsible_department}</small>
            <small>{item.due_date || 'Due date missing'}</small>
          </button>)}
        </section>;
      })}</div>
    </Panel>
    <Panel title="CAPA details and QMS status">
    {result && <p role="status">{result}</p>}
    <Table columns={['Batch / CAPA', 'Status', 'Owner / due date', 'Findings and review']}
      rows={ordered.map(item => ({ id: item.id, cells: [
        <><strong>{item.batch || item.product || item.id}</strong><small>{item.id}</small></>,
        <><Badge tone={item.status === 'closed' ? 'success' : 'neutral'}>{stateName(item.status)}</Badge>
          {item.human_approval_required && <small>Pending human review</small>}
          {item.pending_actions > 0 && <small>{item.pending_actions} pending actions</small>}</>,
        <>{item.owner || 'Owner unavailable'}<small>{item.due_date || 'Due date missing'}</small>{item.overdue && <Badge tone="warning">Overdue</Badge>}</>,
        <details open={item.id === focus || undefined}><summary>{item.confirmed_finding ? 'Confirmed QMS finding' : 'Hypotheses and recommendation'}</summary>
          {item.confirmed_finding && <p>{item.confirmed_finding}</p>}
          {item.qms_hypothesis && <p><strong>QMS hypothesis</strong> · {item.qms_hypothesis}</p>}
          {item.qms_source_id && <small>{item.qms_source_id} · {moment(item.qms_source_timestamp)}</small>}
          {item.problem_description && <>
            <p>{item.problem_description} {item.product} · {(item.defect_codes || []).join(', ')}</p>
            <Factors factors={item.hypotheses || []} />
            <p><strong>Containment</strong> · {item.recommended_containment}</p>
            <p><strong>Corrective action</strong> · {item.proposed_corrective_action}</p>
            <p><strong>Preventive action</strong> · {item.proposed_preventive_action}</p>
            <p><strong>Responsible department</strong> · {item.responsible_department}</p>
            {item.proposed_completion_date && <p><strong>Proposed completion</strong> · {item.proposed_completion_date} · QMS due date shown separately</p>}
            {item.effectiveness_plan && <p><strong>Effectiveness monitoring</strong> · {item.effectiveness_plan}</p>}
            <ul>{item.verification_requirements.map(check => <li key={check}>{check}</li>)}</ul>
          </>}
          {item.actions.map(action => <p key={action.action_id}><strong>{action.description}</strong> · {stateName(action.status)} · {action.owner || 'Owner unavailable'} · {action.due_date || 'Due date missing'} {action.overdue && <Badge tone="warning">Overdue</Badge>}</p>)}
          {item.recurrence_after_implementation.length > 0 && <p><strong>Recurrence after implementation</strong> · {item.recurrence_after_implementation.map(lot => `${lot.batch} (${lot.source_id})`).join(', ')}</p>}
          {item.lot_id && <form className="ag07-form" onSubmit={event => review(event, item)}>
            <label>Named supplier<input name="supplier" maxLength={120} required /></label>
            <label>Customer communication draft<textarea name="communication" maxLength={4000} required /></label>
            <button className="ag07-button">Request approval</button>
          </form>}
        </details>,
      ] }))} />
  </Panel></>;
}

function TicketTable({ tickets }) {
  return <Table columns={['Ticket', 'Product', 'Batch', 'Status', 'Updated', 'Sales']}
    rows={tickets.map(ticket => ({ id: ticket.id, cells: [
      ticket.id, ticket.product || <Badge tone="warning">Product follow-up</Badge>,
      ticket.batch || <Badge tone="warning">Batch follow-up</Badge>,
      <Badge>{stateName(ticket.status)}</Badge>, moment(ticket.updated_at),
      <a href={ticket.sales_link}>Open status <ArrowUpRight size={13} /></a>,
    ] }))} />;
}

function Complaints({ report, send, refresh }) {
  const [feedback, setFeedback] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState('');
  const [saving, setSaving] = useState(false);
  const [rawFeedback, setRawFeedback] = useState('');
  const queueComplaint = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setRawFeedback('');
    try {
      await send('/complaints/inbox', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, source_timestamp: new Date(values.source_timestamp).toISOString() }),
      });
      form.reset();
      setRawFeedback('Queued for automatic classification and ticketing.');
    } catch (failure) { setRawFeedback(failure.message); }
  };
  const intake = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setFeedback(null);
    setSaving(true);
    try {
      const created = await send('/complaints', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, product: values.product || null, batch: values.batch || null,
          customer_name: values.customer_name || null, customer_contact: values.customer_contact || null,
          complaint_date: values.complaint_date || null, defect_description: values.defect_description || null,
          source_timestamp: new Date(values.source_timestamp).toISOString(),
          classified_at: new Date(values.classified_at).toISOString() }) });
      setFeedback({ created });
      form.reset();
      refresh();
    } catch (error) { setFeedback({ error: error.message }); }
    finally { setSaving(false); }
  };
  const loadDetail = async id => {
    setDetailError('');
    setDetail(null);
    try { setDetail(await send(`/complaints/${encodeURIComponent(id)}`)); }
    catch (error) { setDetailError(error.message); }
  };
  return <>
    <div className="ag07-metrics ag07-metrics-three">
      <Metric label="Complaint tickets" value={report.complaints.total} detail="Classified email and portal submissions" />
      <Metric label="Product follow-up" value={report.complaints.unmatched} detail="Tickets without a matched product" tone="warning" />
      <Metric label="Matched to batch" value={report.complaints.total - report.complaints.unmatched_batches} detail={report.complaints.unmatched_batches + ' awaiting batch match'} />
    </div>
    <div className="ag07-two-col ag07-balanced">
      <Panel title="Inbox" sub="Select a ticket to view its source details">
        <div className="ag07-followups">{report.complaints.tickets.map(ticket => <button key={ticket.id}
          aria-pressed={detail?.id === ticket.id} onClick={() => loadDetail(ticket.id)}>
          <span><strong>{ticket.product || 'Product unavailable'}</strong><small>{ticket.batch || 'Batch unavailable'} · {moment(ticket.updated_at)}</small></span>
          <Badge tone={ticket.needs_product_match || ticket.needs_batch_match ? 'warning' : 'purple'}>
            {ticket.needs_product_match || ticket.needs_batch_match ? 'Follow-up' : stateName(ticket.status)}
          </Badge>
        </button>)}</div>
        {!report.complaints.total && <p className="ag07-empty">No complaint tickets on this date.</p>}
      </Panel>
      <Panel title="Quality details" sub={detail?.id} action={detail && <a className="ag07-button" href={detail.sales_link}>Open Sales status</a>}>
        {detailError && <p role="alert">{detailError}</p>}
        {!detail && !detailError && <p className="ag07-empty">Select a complaint from the inbox.</p>}
        {detail && <>
          <h3>{detail.source.subject}</h3>
          <dl className="ag07-detail-grid">
            <div><dt>Customer</dt><dd>{detail.source.customer_name || 'Unavailable'}</dd></div>
            <div><dt>Contact</dt><dd>{detail.source.customer_contact || 'Unavailable'}</dd></div>
            <div><dt>Product</dt><dd>{detail.product || detail.source.product || 'Unavailable'}</dd></div>
            <div><dt>Batch</dt><dd>{detail.batch || detail.source.batch || 'Unavailable'}</dd></div>
            <div><dt>Channel</dt><dd>{detail.source.channel}</dd></div>
            <div><dt>Complaint date</dt><dd>{detail.source.complaint_date || 'Unavailable'}</dd></div>
          </dl>
          <p>{detail.source.defect_description || detail.source.description}</p>
          {detail.related_spikes?.length > 0 && <p><strong>Related spikes</strong> · {detail.related_spikes.map(item => item.lot_id).join(', ')}</p>}
          {detail.related_capa?.length > 0 && <p><strong>Related CAPA</strong> · {detail.related_capa.join(', ')}</p>}
          {detail.missing_information.length > 0 && <p className="ag07-review-strip">Follow-up: {detail.missing_information.map(stateName).join(', ')}</p>}
          <small>{detail.source.source_id} · {moment(detail.source.source_timestamp)}</small>
        </>}
      </Panel>
    </div>
    <Panel title="Send to the complaint agent" sub="Submit raw email or portal text for background classification">
      <form className="ag07-form ag07-complaint-form" onSubmit={queueComplaint}>
        <label>Message ID<input name="source_id" maxLength={120} required /></label>
        <label>Channel<select name="channel"><option value="email">Email</option><option value="portal">Portal</option></select></label>
        <label>Received<input name="source_timestamp" type="datetime-local" required /></label>
        <label>Subject<input name="subject" maxLength={240} required /></label>
        <label>Message<textarea name="description" maxLength={8000} required /></label>
        <button className="ag07-primary">Queue message</button>
      </form>
      {rawFeedback && <p role="status">{rawFeedback}</p>}
    </Panel>
    <Panel title="Register a classified complaint">
      <form className="ag07-form ag07-complaint-form" onSubmit={intake}>
        <label>Source ID<input name="source_id" required maxLength={120} /></label>
        <label>Channel<select name="channel"><option value="email">Email</option><option value="portal">Portal</option></select></label>
        <label>Received<input name="source_timestamp" type="datetime-local" required /></label>
        <label>Classified<input name="classified_at" type="datetime-local" required /></label>
        <label>Classification<input name="classification" required maxLength={120} /></label>
        <label>Product<input name="product" maxLength={120} /></label>
        <label>Batch<input name="batch" maxLength={120} /></label>
        <label>Customer<input name="customer_name" maxLength={120} /></label>
        <label>Customer contact<input name="customer_contact" maxLength={320} /></label>
        <label>Complaint date<input name="complaint_date" type="date" /></label>
        <label>Defect description<input name="defect_description" maxLength={4000} /></label>
        <label>Subject<input name="subject" required maxLength={240} /></label>
        <label>Complaint details<textarea name="description" required maxLength={8000} /></label>
        <button className="ag07-primary" disabled={saving}>{saving ? 'Registering…' : 'Create ticket'}</button>
      </form>
      {feedback?.error && <p role="alert">{feedback.error}</p>}
      {feedback?.created && <p role="status">Ticket ready. <a href={feedback.created.sales_link}>Open Sales status</a></p>}
    </Panel>
  </>;
}

function Clearance({ report, send }) {
  const [type, setType] = useState('batch');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [atp, setAtp] = useState(null);
  const [busy, setBusy] = useState(false);
  const lookup = async event => {
    event.preventDefault();
    const id = new FormData(event.currentTarget).get('id').trim();
    if (!id) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setResult(await send(type === 'receipt'
        ? `/logistics/grn/${encodeURIComponent(id)}`
        : `/logistics/clearance?${type}=${encodeURIComponent(id)}`));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  const fetchAtp = async () => {
    try { setAtp(await send('/logistics/atp')); }
    catch (failure) { setError(failure.message); }
  };
  const dispatchTable = batches => <Table columns={['Batch', 'Dispatch / ATP', 'QMS reason', 'Source timestamp']}
    rows={batches.map(item => ({ id: item.batch, cells: [
      item.batch, <Badge tone={item.clear ? 'success' : item.status === 'UNKNOWN' ? 'warning' : 'danger'}>{item.status}</Badge>,
      item.reason, moment(item.source_timestamp),
    ] }))} />;
  return <>
    <Panel title="Check current QMS clearance" sub="Returns the latest recorded clearance or verification status">
      <form className="ag07-form" onSubmit={lookup}>
        <label>Look up<select value={type} onChange={event => { setType(event.target.value); setResult(null); }}>
          <option value="batch">Batch</option><option value="order">Order</option><option value="receipt">Incoming receipt / GRN</option>
        </select></label>
        <label>Identifier<input name="id" required maxLength={120} placeholder={report.demo ? { batch: 'X2-060', order: 'SO-7801', receipt: 'GRN-092' }[type] : undefined} /></label>
        <button className="ag07-primary" disabled={busy}>{busy ? 'Checking…' : 'Check status'}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {result && <div className="ag07-result" role="status">
        <Badge tone={(result.clear ?? result.grn_available) ? 'success' : 'warning'}>
          {result.status || (result.grn_available ? 'Confirmed' : 'Blocked')}
        </Badge>
        <p>{result.reason} <small>{moment(result.source_timestamp)}</small></p>
        {result.verification_required && <p>Request Quality to verify the current QMS record.</p>}
        {result.batches && dispatchTable(result.batches)}
      </div>}
    </Panel>
    <div className="ag07-two-col ag07-with-aside">
      <Panel title="Dispatch and ATP" action={<button className="ag07-button" onClick={fetchAtp}>Check ATP list</button>}>
        {!report.qms_available && <p role="alert">QMS unavailable. Dispatch clearance is blocked.</p>}
        {dispatchTable(report.dispatch)}
        {atp && <div className="ag07-result">ATP eligible: {atp.batches.map(batch => batch.batch).join(', ') || 'None'}{!atp.qms_available && ' · QMS unavailable'}</div>}
      </Panel>
      <Panel title="Release authority">
        <div className="ag07-authority"><ShieldCheck size={19} /><p><strong>Quality Agent cannot release a hold.</strong> Only the authorized Quality Manager can release a batch through <strong>AP-QHOLD</strong>.</p></div>
        <p>Releases by Quality Agent: <strong>0</strong> · release and override requests to Quality Agent are refused.</p>
      </Panel>
    </div>
    <Panel title="Incoming inspection and GRN">
      <Table columns={['Receipt', 'Material batch', 'GRN', 'QMS reason', 'Source timestamp']}
        rows={report.receipts.map(item => ({ id: item.receipt, cells: [
          item.receipt, item.material_batch,
          <Badge tone={item.grn_available ? 'success' : 'warning'}>{item.grn_available ? 'Available' : 'Blocked'}</Badge>,
          item.reason, moment(item.source_timestamp),
        ] }))} />
    </Panel>
  </>;
}

function Updates({ send, demo, automation }) {
  const [recipient, setRecipient] = useState('quality');
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    send(`/updates/${recipient}`).then(entries => { if (active) setItems(entries); })
      .catch(failure => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [recipient, send, automation?.revision]);
  const summary = update => update.data.lot?.batch || update.data.batch || update.data.id || update.data.date || update.data.draft_id || update.data.through;
  return <Panel title="Notification log" action={<select aria-label="Notification recipient" value={recipient}
    onChange={event => { setItems(null); setError(''); setRecipient(event.target.value); }}>
    {['quality', 'production', 'master', 'procurement', 'sales'].map(role => <option key={role} value={role}>{role}</option>)}
  </select>}>
    {error && <p role="alert">{error}</p>}
    {!items && !error && <Spinner label="Loading notifications…" rows={3} compact />}
    {items && <Table columns={['Event', 'Reference', 'Queued', 'Status', 'Attempts', demo ? 'Demo inbox' : 'Delivered']}
      rows={items.map(update => ({ id: update.id, cells: [
        stateName(update.event), summary(update), moment(update.created_at),
        <Badge tone={update.delivery_status === 'Failed' ? 'warning' : 'neutral'}>{update.delivery_status || 'Queued'}</Badge>,
        update.attempts || 0, update.delivered_at ? moment(update.delivered_at) : '—',
      ] }))} />}
  </Panel>;
}

function AgentActivity({ automation, control, automationError }) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const runAction = async action => {
    setBusy(true);
    setFeedback('');
    try {
      await control(action);
      setFeedback(action === 'run-now' ? 'Run requested.' : 'Agent control updated.');
    } catch (error) { setFeedback(error.message); }
    finally { setBusy(false); }
  };
  if (!automation) return <Panel title="Agent status">{automationError ? <p>{automationError}</p>
    : <Spinner label="Loading automation history…" rows={3} compact />}</Panel>;
  const metrics = [
    ['Records processed', automation.records_processed], ['Spikes detected', automation.spikes_detected],
    ['Investigations completed', automation.investigations_completed], ['CAPA drafts', automation.capa_drafts],
    ['Notifications sent', automation.notifications_sent], ['Complaints processed', automation.complaints_processed],
    ['Batches blocked', automation.batches_blocked],
  ];
  return <>
    <Panel title="Agent status" action={<Badge tone={automation.status === 'Running' ? 'success' : 'warning'}>{automation.status}</Badge>}>
      <dl className="ag07-detail-grid">
        <div><dt>Last monitoring run</dt><dd>{moment(automation.last_monitoring_at)}</dd></div>
        <div><dt>Next scheduled run</dt><dd>{moment(automation.next_monitoring_at)}</dd></div>
        <div><dt>Data source</dt><dd>{automation.source_status}</dd></div>
        <div><dt>Investigation engine</dt><dd>{automation.analysis_engine}</dd></div>
      </dl>
      {automation.can_control && <div className="ag07-filter-row">
        <button className="ag07-primary" disabled={busy || Boolean(automation.last_monitoring_at) && automation.status !== 'Error'} onClick={() => runAction('start')}>Start Agent</button>
        <button className="ag07-button" disabled={busy || automation.status === 'Paused'} onClick={() => runAction('pause')}>Pause Agent</button>
        <button className="ag07-button" disabled={busy || automation.status !== 'Paused'} onClick={() => runAction('resume')}>Resume Agent</button>
        <button className="ag07-button" disabled={busy} onClick={() => runAction('run-now')}>Run Now</button>
      </div>}
      {(feedback || automation.last_error || automationError) && <p role="status">{feedback || automation.last_error || automationError}</p>}
    </Panel>
    <div className="ag07-metrics">{metrics.map(([label, value]) => <Metric key={label} label={label} value={number(value)} detail="Recorded by the agent" />)}</div>
    <Panel title="Execution history">
      <Table columns={['Started', 'Finished', 'Trigger', 'Status', 'New source lots', 'Simulated lots']} rows={automation.history.map(run => ({
        id: run.id, cells: [moment(run.started_at), moment(run.finished_at), run.trigger, run.status, run.inserted ?? 0, run.simulated_lots ?? 0],
      }))} />
    </Panel>
    <Panel title="Audit log">
      <Table columns={['Time', 'Action', 'Reference']} rows={automation.audit.map((event, index) => ({
        id: index, cells: [moment(event.time), stateName(event.action), event.reference],
      }))} />
    </Panel>
  </>;
}

const components = { Overview, 'AI Agent': AgentActivity, Inspections, Spikes, Defects, 'Root cause': RootCause, CAPA: Capa, Complaints, Clearance, Reports, Updates };

function useQualityWorkspace(ticketId = null) {
  const [day, setDay] = useState('');
  const [token, setToken] = useState(() => sessionStorage.getItem('ag07-token') || '');
  const [tokenRequired, setTokenRequired] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [automation, setAutomation] = useState(null);
  const [automationError, setAutomationError] = useState('');
  const [busy, setBusy] = useState(true);
  const send = useCallback((path, options) => request(path, options, token), [token]);
  const refresh = useCallback(async (signal) => {
    setError('');
    setBusy(true);
    try {
      const path = ticketId ? `/sales/tickets/${encodeURIComponent(ticketId)}` : `/dashboard${day ? `?day=${day}` : ''}`;
      const response = await send(path, { signal });
      if (signal?.aborted) return;
      setData(response);
      setTokenRequired(false);
    } catch (failure) {
      if (signal?.aborted) return;
      setError(failure.message);
      setTokenRequired(failure.status === 403);
    } finally { if (!signal?.aborted) setBusy(false); }
  }, [day, send, ticketId]);
  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);
  useEffect(() => {
    if (ticketId) return;
    const controller = new AbortController();
    let revision;
    let nextCheck;
    const check = async () => {
      try {
        const status = await send('/automation', { signal: controller.signal });
        if (controller.signal.aborted) return;
        setAutomation(status);
        setAutomationError('');
        if (revision !== undefined && status.revision !== revision) refresh(controller.signal);
        revision = status.revision;
      } catch (failure) {
        if (!controller.signal.aborted) setAutomationError(failure.message);
      } finally {
        if (!controller.signal.aborted) nextCheck = setTimeout(check, 3000);
      }
    };
    check();
    return () => { controller.abort(); clearTimeout(nextCheck); };
  }, [refresh, send, ticketId]);
  const authorize = event => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('token').trim();
    sessionStorage.setItem('ag07-token', value);
    if (value === token) refresh();
    else setToken(value);
  };
  const control = async action => setAutomation(await send('/automation/' + action, { method: 'POST' }));
  return { day, setDay, data, error, busy, refresh, send, automation, automationError, control, tokenRequired, authorize };
}

function TokenForm({ authorize }) {
  return <Panel title="Enter your Quality Agent access token">
    <form className="ag07-form" onSubmit={authorize}><label>Access token<input name="token" type="password" required /></label>
      <button className="ag07-primary">Connect</button></form>
  </Panel>;
}

/** Embeds original Quality Agent pages (by Quality Agent page key) inside the Manufacturing AI Hub shell. */
export function QualityPages({ pages: shown, navigate, focus = null, showDate = false }) {
  const q = useQualityWorkspace();
  if (q.tokenRequired) return <TokenForm authorize={q.authorize} />;
  if (q.error) return <div className="ag07-error" role="alert">Quality Agent: {q.error}</div>;
  if (!q.data) return <Spinner label="Loading Quality Agent quality data…" rows={6} />;
  return <>
    {showDate && <div className="ag07-filter-row"><label className="ag07-date"><CalendarDays size={16} />
      <input aria-label="Report date" type="date" value={q.day || q.data?.date || ''} onChange={event => q.setDay(event.target.value)} /></label>
      <button className="ag07-button" onClick={() => q.refresh()} disabled={q.busy}><RefreshCw size={15} />Refresh Quality Agent</button></div>}
    {shown.map(key => {
      const Page = components[key];
      return <Page key={key} report={q.data} send={q.send} refresh={q.refresh} navigate={navigate} selectDay={q.setDay} focus={focus}
        demo={q.data.demo} automation={q.automation} control={q.control} automationError={q.automationError} />;
    })}
  </>;
}

export default function QualityIntelligence() {
  const ticketId = new URLSearchParams(window.location.search).get('ticket');
  const [page, setPage] = useState('Overview');
  const [focus, setFocus] = useState(null);
  const { day, setDay, data, error, busy, refresh, send, automation, automationError, control, tokenRequired, authorize } = useQualityWorkspace(ticketId);
  const navigate = (next, target = null) => {
    setFocus(target);
    setPage(next);
    window.scrollTo(0, 0);
  };
  const Page = components[page];
  const [, , , heading, section, subtitle] = pages.find(([name]) => name === page);
  const counts = {
    Spikes: data?.spikes?.length,
    Complaints: data?.complaints?.total,
    Clearance: data?.dispatch?.filter(item => !item.clear).length,
  };
  return <div className={ticketId ? 'ag07 ag07-sales' : 'ag07 ag07-workspace'} data-page={page}>
    {!ticketId && <aside className="ag07-sidebar">
      <button type="button" className="ag07-brand" onClick={() => navigate('Overview')}>
        <div className="ag07-brand-mark"><ShieldCheck size={21} /></div>
        <div><strong>Q-CORE</strong><span>Quality Intelligence</span></div>
      </button>
      <span className="ag07-nav-caption">Quality workspace</span>
      <nav className="ag07-tabs" aria-label="Quality workflows">
        {pages.map(([key, Icon, label]) => <button type="button" key={key}
          className={page === key ? 'ag07-active' : ''} aria-current={page === key ? 'page' : undefined}
          onClick={() => navigate(key)}><Icon size={15} /><span>{label}</span>
          {counts[key] > 0 && <b className="ag07-nav-count">{counts[key]}</b>}</button>)}
      </nav>
      <div className="ag07-monitor"><strong><span />Quality Agent {automation?.status || 'monitoring'}</strong><small>IQC, IPQC, and FQC · Human review for critical decisions</small></div>
    </aside>}
    <main className="ag07-main">
      <div className="ag07-title-row">
        <div>{!ticketId && <div className="ag07-section-name">{section || 'Manufacturing Quality Intelligence Agent'}</div>}
          <h1>{ticketId ? 'Sales complaint status' : heading}</h1>
          {!ticketId && subtitle && <p>{subtitle}</p>}</div>
        <div className="ag07-tools">
          {data?.demo && <Badge tone="purple">Sample data</Badge>}
          {!ticketId && <label className="ag07-date"><CalendarDays size={16} /><input aria-label="Report date" type="date" value={day || data?.date || ''}
            onChange={event => setDay(event.target.value)} /></label>}
          <button className="ag07-button" onClick={() => refresh()} disabled={busy}><RefreshCw size={15} />Refresh</button>
          {!ticketId && page === 'Overview' && <button className="ag07-primary" onClick={() => navigate('Reports')}>View daily report</button>}
        </div>
      </div>
      {error && <div className="ag07-error" role="alert">{error}</div>}
      {tokenRequired && <TokenForm authorize={authorize} />}
      {busy && !data && <Spinner label="Loading quality data…" rows={6} />}
      {!error && data && (ticketId
        ? <Panel title="Complaint ticket"><TicketTable tickets={[data]} /></Panel>
        : <div className="ag07-content" key={page}>
          <Page report={data} send={send} refresh={refresh} navigate={navigate} selectDay={setDay} focus={focus} demo={data.demo}
            automation={automation} control={control} automationError={automationError} />
        </div>)}
    </main>
  </div>;
}

import { useState } from 'react';
import { Badge, Panel, QualityPages, Table } from '../QualityIntelligence.jsx';
import { DecisionBar, Loading, Simulated, Status, Tabs, fmt, useAction, useHub, useResource } from './common.jsx';
import { SalesComplaintStatus, SupplierQuality } from './IntegrationPages.jsx';

// Quality Agent page keys → hub navigation ids, so links inside the original Quality Agent pages keep working.
export const AG07_ROUTES = {
  Overview: 'plant/quality', Inspections: 'q-inspections', Spikes: 'q-spikes/spikes', Defects: 'q-reports', 'Root cause': 'q-spikes/rca',
  CAPA: 'q-capa', Complaints: 'q-complaints', Clearance: 'q-clearance', Reports: 'q-reports', 'AI Agent': 'a-logs', Updates: 'a-notifications',
};

function Ag07({ pages, go, focus, showDate }) {
  const navigate = (key, target) => go(AG07_ROUTES[key] || 'plant/quality', target);
  return <QualityPages pages={pages} navigate={navigate} focus={focus} showDate={showDate} />;
}

function CrossAgentSpikes({ go }) {
  const spikes = useResource('/quality/spikes');
  return <Panel title="Spikes with machine correlation (Quality Agent ↔ Maintenance Agent)" sub="Quality Agent requests machine history from Maintenance Agent for every spike; overlap is reported, never asserted as cause">
    <Loading resource={spikes}>{rows => <Table columns={['Detected', 'Batch', 'Product', 'Machine', 'Rate vs baseline', 'Triggers', 'CAPA', 'Incident']}
      rows={rows.map(s => ({ id: s.id, cells: [fmt.time(s.detected_at), s.batch_id, s.product_id, s.machine_id,
        `${fmt.pct(s.rejection_rate)} vs ${fmt.pct(s.baseline_rate)}`, (s.triggers || []).join(', '),
        s.capa_id ? <button className="ag07-button" onClick={() => go('q-capa', s.capa_id)}>{s.capa_id}</button> : '—',
        s.incident_no ? <button className="ag07-button" onClick={() => go('incidents')}>{s.incident_no}</button> : <span className="hub-na">No overlapping abnormality</span>] }))}
      empty="No rejection spikes detected." />}</Loading>
  </Panel>;
}

function Investigation({ spikeKey }) {
  const resource = useResource(`/quality/spikes/${encodeURIComponent(spikeKey)}`);
  return <Loading resource={resource}>{spike => {
    const inv = spike.investigation;
    if (!inv) return <p className="ag07-empty">Investigation not started.</p>;
    return <>
      <div className="ag07-review-strip"><strong>{inv.status}</strong><span>Engine: {inv.engine || 'pending'}</span></div>
      {inv.summary && <p>{inv.summary}</p>}
      <h3>Observed facts</h3>
      <ul className="hub-caveats">{(inv.facts || []).map((f, i) => <li key={i}>{f.statement} <small>{(f.evidence_refs || []).join(', ')}</small></li>)}</ul>
      <h3>Ranked hypotheses (unconfirmed)</h3>
      <Table columns={['#', 'Possible cause', 'Stage', 'Likelihood', 'Rationale', 'How to verify']}
        rows={(inv.hypotheses || []).map(h => ({ id: h.rank, cells: [h.rank, h.cause, h.process_stage, <Badge tone={h.likelihood === 'high' ? 'warning' : 'neutral'}>{h.likelihood}</Badge>,
          <>{h.rationale}<small>{(h.evidence_refs || []).join(', ')}</small></>, h.verification] }))} />
      {!!inv.missing_information?.length && <><h3>Missing information</h3><ul className="hub-caveats">{inv.missing_information.map(m => <li key={m}>{m}</li>)}</ul></>}
      {inv.machine_evidence && <details><summary>Machine history returned by Maintenance Agent</summary><pre>{JSON.stringify(inv.machine_evidence, null, 2)}</pre></details>}
    </>;
  }}</Loading>;
}

function HubInvestigations() {
  const spikes = useResource('/quality/spikes');
  const [selected, setSelected] = useState(null);
  return <Loading resource={spikes}>{rows => {
    if (!rows.length) return null;
    const current = selected || rows[0].spike_key;
    return <div className="hub-split">
      <Panel title="Hub investigations" sub="Quality Agent + Maintenance Agent evidence"><div className="hub-list">{rows.map(s => <button key={s.id} aria-pressed={s.spike_key === current} onClick={() => setSelected(s.spike_key)}>
        <div><strong>{s.batch_id}</strong><Status value={s.investigation_status} /></div><span>{s.product_id} · {fmt.pct(s.rejection_rate)}</span></button>)}</div></Panel>
      <Panel title="Root cause analysis" sub="Hypotheses stay hypotheses until a human verifies them"><Investigation key={current} spikeKey={current} /></Panel>
    </div>;
  }}</Loading>;
}

function CapaCard({ capa, reload }) {
  const { can } = useHub();
  const act = useAction();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({});
  const pending = capa.status === 'Pending Human Review';
  const lines = key => (draft[key] ?? (capa[key] || []).join('\n'));
  const save = () => act(`/quality/capa/${capa.capa_id}/edit`, {
    containment: lines('containment').split('\n').filter(Boolean), corrective_actions: lines('corrective_actions').split('\n').filter(Boolean),
    preventive_actions: lines('preventive_actions').split('\n').filter(Boolean), verification_plan: draft.verification_plan ?? capa.verification_plan,
  }, 'CAPA draft updated', () => { setEditing(false); reload(); });
  return <Panel title={`${capa.capa_id} · ${capa.batch_id}`} sub={capa.problem} action={<><Status value={capa.status} /> <Simulated on={capa.is_simulated} /></>}>
    <dl className="ag07-capa-grid">
      <div><dt>Rejection</dt><dd>{fmt.pct(capa.rejection_rate)} vs {fmt.pct(capa.baseline_rate)}</dd></div>
      <div><dt>Department</dt><dd>{capa.department || '—'}</dd></div>
      <div><dt>Proposed due date</dt><dd>{capa.proposed_due_date ? `${capa.proposed_due_date.slice(0, 10)} (${capa.due_date_source})` : '—'}</dd></div>
      <div><dt>Engine</dt><dd>{capa.engine || '—'}</dd></div>
      <div><dt>Linked incident</dt><dd>{capa.incident_id ? `#${capa.incident_id}` : '—'}</dd></div>
      <div><dt>Reviewed</dt><dd>{capa.reviewed_by ? `${capa.reviewed_by} · ${fmt.time(capa.reviewed_at)}` : 'Not yet'}</dd></div>
    </dl>
    <h3>Potential root causes (hypotheses)</h3>
    <ol className="hub-caveats">{(capa.potential_root_causes || []).map((h, i) => <li key={i}><strong>{h.cause}</strong> <Badge>{h.process_stage}</Badge> <Badge tone="warning">{h.status}</Badge><small>{h.verification}</small></li>)}</ol>
    {editing ? <div className="ag07-form" style={{ display: 'grid' }}>
      {['containment', 'corrective_actions', 'preventive_actions'].map(key => <label key={key}>{key.replace('_', ' ')} (one per line)
        <textarea value={lines(key)} onChange={e => setDraft(d => ({ ...d, [key]: e.target.value }))} /></label>)}
      <label>Verification plan<textarea value={draft.verification_plan ?? capa.verification_plan ?? ''} onChange={e => setDraft(d => ({ ...d, verification_plan: e.target.value }))} /></label>
      <div className="hub-actions"><button className="ag07-primary" onClick={save}>Save draft</button><button className="ag07-button" onClick={() => setEditing(false)}>Cancel</button></div>
    </div> : <div className="ag07-two-col ag07-balanced">
      <div><h3>Containment</h3><ul className="hub-caveats">{(capa.containment || []).map(x => <li key={x}>{x}</li>)}</ul>
        <h3>Corrective actions</h3><ul className="hub-caveats">{(capa.corrective_actions || []).map(x => <li key={x}>{x}</li>)}</ul></div>
      <div><h3>Preventive actions</h3><ul className="hub-caveats">{(capa.preventive_actions || []).map(x => <li key={x}>{x}</li>)}</ul>
        <h3>Verification plan</h3><p>{capa.verification_plan || '—'}</p></div>
    </div>}
    {pending && <DecisionBar actions={[
      { label: 'Edit draft', show: can('capa.edit') && !editing, run: () => setEditing(true) },
      { label: 'Approve', primary: true, show: can('capa.review'), run: note => act(`/quality/capa/${capa.capa_id}/review`, { decision: 'approve', note }, 'CAPA approved — link the official QMS record', reload) },
      { label: 'Reject', show: can('capa.review'), needsNote: true, run: note => act(`/quality/capa/${capa.capa_id}/review`, { decision: 'reject', note }, 'CAPA rejected', reload) },
    ]} placeholder="Review note (required to reject). AI drafts are never auto-approved." />}
  </Panel>;
}

function HubCapa({ focus }) {
  const capas = useResource('/quality/capa');
  const [filter, setFilter] = useState('Pending Human Review');
  return <Loading resource={capas}>{rows => {
    const shown = rows.filter(c => !filter || c.status === filter || c.capa_id === focus);
    return <>
      <div className="ag07-chip-row">{[['Pending Human Review', 'Pending review'], ['', 'All hub CAPA drafts']].map(([v, l]) =>
        <button key={l} aria-pressed={filter === v} onClick={() => setFilter(v)}>{l} ({v ? rows.filter(c => c.status === v).length : rows.length})</button>)}</div>
      {shown.map(c => <CapaCard key={c.id} capa={c} reload={capas.reload} />)}
      {!shown.length && <p className="ag07-empty">No CAPA drafts in this view.</p>}
    </>;
  }}</Loading>;
}

function HubClearance() {
  const [batch, setBatch] = useState('');
  const [result, setResult] = useState(null);
  const { send, toast } = useHub();
  const all = useResource('/quality/clearance');
  const check = async event => {
    event.preventDefault();
    try { setResult(await send(`/quality/clearance?batch=${encodeURIComponent(batch.trim())}`)); } catch (e) { toast(e.message, true); }
  };
  return <Panel title="Hub dispatch clearance" sub="CLEARED only with explicit QMS evidence · holds are released only in QMS by a Quality Manager">
    <form className="ag07-form" onSubmit={check}><label>Batch<input value={batch} onChange={e => setBatch(e.target.value)} required placeholder="CAST-105" /></label>
      <button className="ag07-primary">Check</button></form>
    {result && <div className="ag07-result"><Status value={result.status} /> <strong>{result.batch_id}</strong> — {result.reason} <small>Source: {result.source || 'none'} · {fmt.time(result.observed_at)}</small></div>}
    <Loading resource={all}>{rows => <details><summary>All batches ({rows.length})</summary>
      <Table columns={['Batch', 'Status', 'Reason', 'Source']} rows={rows.map(r => ({ id: r.batch_id, cells: [r.batch_id, <Status value={r.status} />, r.reason, r.source] }))} />
    </details>}</Loading>
  </Panel>;
}

export const QualityRoutes = {
  'q-inspections': p => <Tabs page="q-inspections" tabs={[
    { id: 'lots', label: 'Inspection lots (IQC · IPQC · FQC)', render: () => <Ag07 {...p} pages={['Inspections']} /> },
    { id: 'suppliers', label: 'Material & supplier quality', render: () => <SupplierQuality /> },
  ]} />,
  'q-spikes': p => <Tabs page="q-spikes" tabs={[
    { id: 'spikes', label: 'Rejection spikes', render: () => <><Ag07 {...p} pages={['Spikes']} /><CrossAgentSpikes go={p.go} /></> },
    { id: 'rca', label: 'Root cause analysis', render: () => <><Ag07 {...p} pages={['Root cause']} /><HubInvestigations /></> },
  ]} />,
  'q-capa': p => <><HubCapa focus={p.focus} /><Panel title="Quality Agent CAPA tracker" sub="Original Quality Agent drafts and QMS CAPA records"><div className="ag07-content"><Ag07 {...p} pages={['CAPA']} /></div></Panel></>,
  'q-complaints': p => <Tabs page="q-complaints" tabs={[
    { id: 'tickets', label: 'Complaint intake & tickets', render: () => <Ag07 {...p} pages={['Complaints']} /> },
    { id: 'sales', label: 'Status shared with Sales', render: () => <SalesComplaintStatus /> },
  ]} />,
  'q-clearance': p => <><HubClearance /><Ag07 {...p} pages={['Clearance']} /></>,
  'q-reports': p => <Ag07 {...p} pages={['Reports', 'Defects']} showDate />,
};

export const QualityOverview = p => <Ag07 {...p} pages={['Overview']} showDate />;

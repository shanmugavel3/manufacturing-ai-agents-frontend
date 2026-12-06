// Manual records (Live Machine Monitoring > Manual records): everything is saved in the hub database, labelled with who
// entered it and audited. Maintenance Agent treats these records like MES / IoT data. Nothing here starts, stops or changes a machine.
// Readings, imports, breakdowns and return to service open as drawers from the Live status toolbar (Ag06Forms.jsx).
import { cloneElement, isValidElement, useId, useState } from 'react';
import { Badge, Panel, Table } from '../QualityIntelligence.jsx';
import { Loading, fmt, useHub, useResource } from './common.jsx';
import { ReadingRecords, ReturnRequests } from './Ag06Forms.jsx';

const localNow = () => {
  const d = new Date();
  d.setSeconds(0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const toIso = value => (value ? new Date(value).toISOString() : undefined);
const clean = object => Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined && v !== ''));

function useSubmit() {
  const { send, toast } = useHub();
  const [busy, setBusy] = useState(false);
  const submit = async (method, path, body, message, after) => {
    setBusy(true);
    try {
      const result = await send(path, { method, body });
      toast(typeof message === 'function' ? message(result) : message);
      after?.(result);
      return result;
    } catch (error) {
      toast(error.message, true);
      return null;
    } finally {
      setBusy(false);
    }
  };
  return [submit, busy];
}

// Label linked to its control by id, so the control's accessible name is just the label (not the option texts).
function Field({ label, wide, hint, children }) {
  const id = useId();
  const control = isValidElement(children) ? cloneElement(children, { id, 'aria-describedby': hint ? `${id}-hint` : undefined }) : children;
  return <div className={`hub-field${wide ? ' hub-field-wide' : ''}`}>
    <label htmlFor={id}>{label}</label>{control}{hint && <small id={`${id}-hint`}>{hint}</small>}
  </div>;
}

function MachineSelect({ machines, value, onChange, label = 'Machine' }) {
  return <Field label={label}>
    <select value={value} onChange={e => onChange(e.target.value)} required>
      <option value="">Choose a machine…</option>
      {machines.map(m => <option key={m.id} value={m.id}>{m.id} · {m.name} ({m.data_source})</option>)}
    </select>
  </Field>;
}

// ------------------------------------------------------------------------------------------- report abnormality
function ReportAbnormality({ options, machines, go, onSaved }) {
  const { can } = useHub();
  const blank = { machine_id: '', abnormality_type: '', severity: 'medium', description: '', observed_at: localNow(), batch_id: '' };
  const [form, setForm] = useState(blank);
  const [result, setResult] = useState(null);
  const [submit, busy] = useSubmit();
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const selected = machines.find(m => m.id === form.machine_id);
  const allowed = can('data.manual');
  const save = event => {
    event.preventDefault();
    submit('POST', '/manual/abnormalities', clean({ ...form, observed_at: toIso(form.observed_at), batch_id: form.batch_id.trim() || undefined }),
      r => r.message, r => { setResult(r); setForm({ ...blank, observed_at: localNow() }); onSaved(); });
  };
  return <Panel title="Report an abnormality" sub="What you saw, heard or smelt at the machine. Maintenance Agent drafts a ticket for the supervisor and notifies Maintenance and Production.">
    {!allowed && <p className="ag07-note">Your role can read reports but cannot add one. Maintenance, Production and Administrators can report.</p>}
    <form className="hub-form" onSubmit={save}>
      <fieldset disabled={!allowed || busy}>
        <MachineSelect machines={machines} value={form.machine_id} onChange={v => set('machine_id', v)} />
        <Field label="What is wrong">
          <select value={form.abnormality_type} onChange={e => set('abnormality_type', e.target.value)} required>
            <option value="">Choose…</option>
            {options.abnormality_types.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="How serious" hint={form.severity === 'critical' ? 'Critical is always P1' : selected?.critical || selected?.sole_constraint ? 'Critical machine: P1' : undefined}>
          <div className="ag07-chip-row" role="radiogroup" aria-label="Severity">
            {options.severities.map(s => <button type="button" key={s} role="radio" aria-checked={form.severity === s} aria-pressed={form.severity === s}
              onClick={() => set('severity', s)}>{s}</button>)}
          </div>
        </Field>
        <Field label="When"><input type="datetime-local" value={form.observed_at} max={localNow()} onChange={e => set('observed_at', e.target.value)} required /></Field>
        <Field label="Batch (optional)"><input value={form.batch_id} placeholder={selected?.current_batch_id || 'e.g. CAST-105'} onChange={e => set('batch_id', e.target.value)} /></Field>
        <Field label="Describe it" wide>
          <textarea value={form.description} minLength={5} maxLength={2000} required onChange={e => set('description', e.target.value)}
            placeholder="e.g. Grinding noise from the spindle when it runs above 6000 rpm, started after lunch" />
        </Field>
        <div className="hub-field-wide hub-actions">
          <button className="ag07-primary" type="submit" disabled={busy || !form.machine_id || !form.abnormality_type || form.description.trim().length < 5}>
            {busy ? 'Saving…' : 'Report abnormality'}</button>
          <small>Saved with your name. Only a supervisor can approve the ticket.</small>
        </div>
      </fieldset>
    </form>
    {result && <div className="ag07-result" role="status">
      <strong>{result.abnormality.machine_id} · {result.abnormality.priority}</strong> — {result.message}
      <div className="hub-actions" style={{ marginTop: 8 }}>
        <button className="ag07-button" onClick={() => go('m-abnormalities')}>Open abnormalities</button>
        {result.ticket_no && <button className="ag07-button" onClick={() => go('m-tickets')}>Open tickets ({result.ticket_no})</button>}
      </div>
    </div>}
  </Panel>;
}

// ------------------------------------------------------------------------------------------- recent entries
const ACTION_LABEL = {
  'machine.create': 'Machine added', 'machine.update': 'Machine edited', 'machine.deactivate': 'Machine deactivated', 'machine.activate': 'Machine activated',
  'threshold.update': 'Thresholds changed', 'manual.machine_log': 'Machine data', 'manual.abnormality_report': 'Abnormality report',
  'manual.reading': 'Machine reading', 'manual.reading_import': 'Readings imported', 'breakdown.report': 'Breakdown report',
  'repair.update': 'Repair progress', 'maintenance.activity': 'Maintenance record', 'alert.review': 'Alert review',
  'rts.request': 'Return to service requested', 'rts.approve': 'Return to service approved', 'rts.reject': 'Return to service rejected',
};

function entrySummary(e) {
  const d = e.details || {};
  if (e.action === 'manual.machine_log') return (d.stored || []).join(', ');
  if (e.action === 'manual.abnormality_report') return `${d.entry?.abnormality_type?.replaceAll('_', ' ').toLowerCase()} · ${d.entry?.severity}${d.created === false ? ' · joined open report' : ''}${d.ticket ? ` · ticket ${d.ticket}` : ''}`;
  if (e.action === 'machine.update') return `Changed ${Object.keys(d.changes || {}).join(', ')}`;
  if (e.action === 'machine.create') return `${d.new?.name || ''} · ${d.new?.data_source || ''}`;
  if (e.action === 'threshold.update' || e.action === 'machine.deactivate' || e.action === 'machine.activate') return d.reason || '';
  if (e.action === 'manual.reading') return Object.entries(d.entry || {}).filter(([k]) => !['machine_id', 'observed_at', 'operator', 'measurement_source'].includes(k)).map(([k, v]) => `${k.replaceAll('_', ' ')} ${v}`).join(', ');
  if (e.action === 'manual.reading_import') return `${d.filename} · ${d.rows} row(s)`;
  if (e.action === 'breakdown.report') return `${d.report_no} · ${d.entry?.breakdown_type || ''}`;
  if (e.action === 'repair.update') return `${d.previous} → ${d.status}`;
  if (e.action === 'maintenance.activity') return `${d.activity_no} · ${d.type}`;
  if (e.action === 'alert.review') return `${d.verdict?.replace('_', ' ')}`;
  if (e.action?.startsWith('rts.')) return d.request_no || '';
  return '';
}

function RecentEntries({ entries, openMachine }) {
  return <Panel title="Recent manual entries" sub="From the audit trail — who entered what, and when">
    <Loading resource={entries} label="Loading entries…">{rows => <Table columns={['Time', 'By', 'Entry', 'Machine', 'Details']}
      rows={rows.map(e => ({ id: e.id, cells: [fmt.time(e.at), e.by, <Badge tone={['manual.abnormality_report', 'breakdown.report'].includes(e.action) ? 'warning' : 'neutral'}>{ACTION_LABEL[e.action] || e.action}</Badge>,
        e.machine_id ? <button className="ag07-button" onClick={() => openMachine(e.machine_id)}>{e.machine_id}</button> : '—', <small>{entrySummary(e)}</small>] }))}
      empty="No manual entries yet." />}</Loading>
  </Panel>;
}

// ------------------------------------------------------------------------------------------- page
export function ManualEntry({ go, openMachine }) {
  const options = useResource('/manual/options', { live: false });
  const machines = useResource('/maintenance/machines');
  const entries = useResource('/manual/entries?limit=30');
  const saved = () => { machines.reload(); entries.reload(); };
  return <Loading resource={options} label="Loading forms…">{opt => <Loading resource={machines} label="Loading machines…">{list => <>
    <p className="ag07-note">Everything entered by hand or imported is saved in the database with your name, labelled Manual or Imported, and
      checked by Maintenance Agent with the same rules as MES / IoT data. Use the buttons on <strong>Live status</strong> to record a reading, import a file,
      report a breakdown or request return to service.</p>
    <ReportAbnormality options={opt} machines={list} go={go} onSaved={saved} />
    <ReadingRecords openMachine={openMachine} />
    <ReturnRequests />
    <RecentEntries entries={entries} openMachine={openMachine} />
  </>}</Loading>}</Loading>;
}

// Maintenance Agent manual data entry (BRD v1.0). Every form opens in a side drawer, is validated here and again by the server, is
// saved in the hub database with the user's name and data source, and is then processed by Maintenance Agent within seconds.
// Forms show Maintenance Agent's result when it is ready. Nothing here starts, stops or writes to a machine.
import { cloneElement, isValidElement, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Badge, Metric, Panel, Table } from '../QualityIntelligence.jsx';
import { Drawer, HUB, Loading, Priority, State, Status, fmt, useHub, useResource } from './common.jsx';
import { apiFetch } from '../services/api.js';

// ------------------------------------------------------------------------------------------- helpers
export const localNow = (minutesAgo = 0) => {
  const d = new Date(Date.now() - minutesAgo * 60000);
  d.setSeconds(0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const today = () => localNow().slice(0, 10);
export const toIso = value => (value ? new Date(value).toISOString() : undefined);
const num = value => (value === '' || value == null ? undefined : Number(value));
const text = value => (value && String(value).trim() ? String(value).trim() : undefined);
const clean = object => Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined && v !== '' && v !== null));
export const fedByPeople = machine => ['Manual', 'CSV'].includes(machine?.data_source);
const MAX_FILE = 5 * 1024 * 1024;

export function Field({ label, wide, hint, required, children }) {
  const id = useId();
  const control = isValidElement(children) ? cloneElement(children, { id, 'aria-describedby': hint ? `${id}-hint` : undefined }) : children;
  return <div className={`hub-field${wide ? ' hub-field-wide' : ''}`}>
    <label htmlFor={id}>{label}{required && <span aria-hidden="true"> *</span>}</label>{control}{hint && <small id={`${id}-hint`}>{hint}</small>}
  </div>;
}

export function SourceBadge({ source }) {
  if (!source) return null;
  const tone = { Manual: 'warning', Imported: 'purple', Simulated: 'purple', IoT: 'success', MES: 'success', CMMS: 'neutral', CSV: 'warning' }[source] || 'neutral';
  return <Badge tone={tone}>{source}</Badge>;
}

function useSubmit() {
  const { send, toast } = useHub();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (method, path, body, message) => {
    setBusy(true);
    setError('');
    try {
      const result = await send(path, { method, body });
      if (message) toast(typeof message === 'function' ? message(result) : message);
      return result;
    } catch (failure) {
      setError(failure.message);
      toast(failure.message, true);
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { submit, busy, error };
}

/** Poll a record until Maintenance Agent has processed it (status no longer "Received"). */
function useAgentResult() {
  const { send } = useHub();
  const [state, setState] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const watch = (path, first) => {
    clearTimeout(timer.current);
    setState({ data: first, waiting: true });
    let tries = 0;
    const tick = async () => {
      tries += 1;
      try {
        const data = await send(path, { quiet: true });
        if (data.status && data.status !== 'Received') { setState({ data, waiting: false }); return; }
        setState({ data, waiting: true });
      } catch { /* keep trying: the record is saved, only the result is pending */ }
      if (tries < 25) timer.current = setTimeout(tick, 1500);
      else setState(s => ({ ...s, waiting: false, slow: true }));
    };
    timer.current = setTimeout(tick, 700);
  };
  return [state, watch, () => setState(null)];
}

function Waiting({ state, what }) {
  if (!state) return null;
  if (state.waiting) return <p className="ag07-note" role="status">Saved. Maintenance Agent is processing the {what}…</p>;
  if (state.slow) return <p className="ag07-note" role="status">Saved. Maintenance Agent has not finished yet; the result will appear in the list when it is ready.</p>;
  return null;
}

const readFile = file => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
  reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
  reader.readAsDataURL(file);
});

function Attachments({ files, setFiles, label = 'Photos / documents' }) {
  const { toast } = useHub();
  const add = async event => {
    const picked = [...event.target.files];
    event.target.value = '';
    const next = [...files];
    for (const file of picked) {
      if (next.length >= 5) { toast('At most 5 files', true); break; }
      if (file.size > MAX_FILE) { toast(`${file.name} is larger than 5 MB`, true); continue; }
      try {
        next.push({ filename: file.name, content_type: file.type || 'application/octet-stream', data_base64: await readFile(file), size: file.size });
      } catch (error) { toast(error.message, true); }
    }
    setFiles(next);
  };
  return <Field label={label} wide hint="Up to 5 files, 5 MB each: photos, PDF, text, CSV, Word or Excel">
    <div>
      <input type="file" multiple accept="image/*,.pdf,.txt,.csv,.docx,.xlsx" onChange={add} />
      {!!files.length && <ul className="hub-file-list">{files.map((f, i) => <li key={i}>{f.filename} <small>{Math.ceil(f.size / 1024)} KB</small>
        <button type="button" className="ag07-button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.filename}`}>Remove</button></li>)}</ul>}
    </div>
  </Field>;
}
const outgoing = files => files.map(({ filename, content_type, data_base64 }) => ({ filename, content_type, data_base64 }));

export function AttachmentLinks({ files }) {
  const { token, toast } = useHub();
  if (!files?.length) return <span className="hub-na">—</span>;
  const download = async file => {
    try {
      const response = await apiFetch(`${HUB}/attachments/${file.id}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!response.ok) throw new Error(`Download failed (${response.status})`);
      const url = URL.createObjectURL(await response.blob());
      const link = Object.assign(document.createElement('a'), { href: url, download: file.filename });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (error) { toast(error.message, true); }
  };
  return <span className="hub-actions">{files.map(f => <button key={f.id} type="button" className="ag07-button" onClick={() => download(f)}>{f.filename}</button>)}</span>;
}

function MachineSelect({ machines, value, onChange, required = true }) {
  return <Field label="Machine" required={required}>
    <select value={value} onChange={e => onChange(e.target.value)} required={required}>
      <option value="">Choose a machine…</option>
      {machines.map(m => <option key={m.id} value={m.id}>{m.id} · {m.name} ({m.data_source})</option>)}
    </select>
  </Field>;
}

function FormError({ error }) {
  return error ? <p className="ag07-error hub-field-wide" role="alert">{error}</p> : null;
}

export function useOptions() {
  return useResource('/ag06/options', { live: false });
}

// Wraps a drawer body in "options + active machines loaded".
function WithData({ children }) {
  const options = useOptions();
  const machines = useResource('/maintenance/machines', { live: false });
  return <Loading resource={options} label="Loading form…">{opt => <Loading resource={machines} label="Loading machines…">{list => children(opt, list)}</Loading>}</Loading>;
}

// ------------------------------------------------------------------------------------------- record machine reading
function ReadingResult({ reading }) {
  const r = reading.result;
  if (!r?.outcome) return null;
  const tone = r.outcome === 'Normal' ? 'success' : r.outcome === 'Abnormal' ? 'danger' : 'warning';
  return <div className="ag07-result" role="status">
    <p><Badge tone={tone}>{r.outcome}</Badge> <strong>{reading.machine_id}</strong> · reading #{reading.id} · <SourceBadge source={reading.data_source} /></p>
    {!!r.checks?.length && <Table columns={['Check', 'Value', 'Limit', 'Result']} rows={r.checks.map((c, i) => ({ id: i, cells: [c.check, String(c.value),
      c.limit == null ? <span className="hub-na">not set</span> : typeof c.limit === 'object' ? `${c.limit.min ?? '—'} – ${c.limit.max ?? '—'}` : c.limit, c.outcome] }))} />}
    {!!r.abnormalities?.length && <ul>{r.abnormalities.map(a => <li key={a.abnormality_id}><Priority value={a.priority} /> {a.summary}{a.ticket_no ? ` · ticket draft ${a.ticket_no}` : ''}</li>)}</ul>}
    {!!r.joined?.length && <ul>{r.joined.map((j, i) => <li key={i}>Alert #{j.abnormality_id}: {j.note}</li>)}</ul>}
    {!!r.applied?.length && <small>Stored: {r.applied.join(', ')}</small>}
    {(r.notes || []).map((n, i) => <small key={i}>{n}</small>)}
  </div>;
}

export function RecordReadingDrawer({ machineId = '', onClose, onSaved }) {
  const { me } = useHub();
  const blank = { machine_id: machineId, observed_at: localNow(), shift: '', state: '', cycle_time_s: '', operating_minutes: '', downtime_minutes: '',
    stoppage_count: '', temperature: '', vibration: '', current: '', operator: me?.full_name || '', measurement_source: '', observations: '' };
  const [form, setForm] = useState(blank);
  const { submit, busy, error } = useSubmit();
  const [result, watch, reset] = useAgentResult();
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  return <Drawer title="Record machine reading" sub="Saved as Manual data with your name · Maintenance Agent checks it against the machine's thresholds" onClose={onClose}>
    <WithData>{(options, machines) => {
      const machine = machines.find(m => m.id === form.machine_id);
      const sensors = (machine?.sensors || []).filter(t => options.reading_sensors.includes(t));
      const units = Object.fromEntries(options.sensors.map(s => [s.tag, s.unit]));
      const save = async event => {
        event.preventDefault();
        const body = clean({ machine_id: form.machine_id, observed_at: toIso(form.observed_at), shift: form.shift || undefined, state: form.state || undefined,
          cycle_time_s: num(form.cycle_time_s), operating_minutes: num(form.operating_minutes), downtime_minutes: num(form.downtime_minutes),
          stoppage_count: num(form.stoppage_count), operator: text(form.operator), measurement_source: form.measurement_source, observations: text(form.observations),
          ...Object.fromEntries(sensors.map(t => [t, num(form[t])])) });
        const saved = await submit('POST', '/manual/readings', body, r => r.message);
        if (saved) {
          watch(`/manual/readings/${saved.reading.id}`, saved.reading);
          setForm({ ...blank, machine_id: form.machine_id, operator: form.operator, measurement_source: form.measurement_source, observed_at: localNow() });
          onSaved?.();
        }
      };
      return <>
        <form className="hub-form" onSubmit={save}>
          <fieldset disabled={busy}>
            <MachineSelect machines={machines} value={form.machine_id} onChange={v => { reset(); setForm(f => ({ ...f, machine_id: v, temperature: '', vibration: '', current: '' })); }} />
            <Field label="Date and time" required><input type="datetime-local" value={form.observed_at} max={localNow()} min={localNow(7 * 24 * 60)} required onChange={e => set('observed_at', e.target.value)} /></Field>
            <Field label="Shift" hint="Left empty: worked out from the time"><select value={form.shift} onChange={e => set('shift', e.target.value)}>
              <option value="">Auto</option>{options.shifts.map(s => <option key={s}>{s}</option>)}</select></Field>
            {machine && <p className="hub-field-wide ag07-note">{machine.id} · <State value={machine.state} /> · data from <SourceBadge source={machine.data_source} />
              {fedByPeople(machine) ? ` — the state you enter becomes its live state (valid ${options.manual_entry_valid_hours} h).`
                : ` — its live state comes from ${machine.data_source}; a state entered here is kept as history only.`}</p>}
            <Field label="Machine state"><select value={form.state} onChange={e => set('state', e.target.value)}>
              <option value="">Not recorded</option>{options.states.map(s => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Cycle time (s)" hint={machine?.standard_cycle_s ? `Standard ${machine.standard_cycle_s} s` : undefined}>
              <input type="number" min="0.1" step="any" value={form.cycle_time_s} onChange={e => set('cycle_time_s', e.target.value)} /></Field>
            <Field label="Operating duration (min)"><input type="number" min="0" max="1440" step="any" value={form.operating_minutes} onChange={e => set('operating_minutes', e.target.value)} /></Field>
            <Field label="Downtime duration (min)"><input type="number" min="0" max="1440" step="any" value={form.downtime_minutes} onChange={e => set('downtime_minutes', e.target.value)} /></Field>
            <Field label="Stoppage count"><input type="number" min="0" max="1000" step="1" value={form.stoppage_count} onChange={e => set('stoppage_count', e.target.value)} /></Field>
            {machine && sensors.map(tag => {
              const limit = machine.thresholds?.[tag] || {};
              const value = form[tag];
              const out = value !== '' && ((limit.max != null && Number(value) > limit.max) || (limit.min != null && Number(value) < limit.min));
              return <Field key={tag} label={`${tag} (${units[tag]})`} hint={out ? '⚠ outside the approved limit — Maintenance Agent will raise it'
                : limit.min != null || limit.max != null ? `Limit ${limit.min ?? '—'} – ${limit.max ?? '—'}` : 'No limit set'}>
                <input type="number" step="any" value={value} className={out ? 'hub-input-out' : undefined} onChange={e => set(tag, e.target.value)} />
              </Field>;
            })}
            {machine && !sensors.length && <p className="hub-field-wide ag07-note">No temperature, vibration or current sensor is configured on {machine.id}, so no sensor value can be entered.</p>}
            <Field label="Operator" required><input value={form.operator} minLength={2} maxLength={160} required onChange={e => set('operator', e.target.value)} /></Field>
            <Field label="Measurement source" required><select value={form.measurement_source} required onChange={e => set('measurement_source', e.target.value)}>
              <option value="">Choose…</option>{options.measurement_sources.map(s => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Observations" wide><textarea value={form.observations} maxLength={2000} onChange={e => set('observations', e.target.value)} placeholder="Anything you noticed at the machine" /></Field>
            <FormError error={error} />
            <div className="hub-field-wide hub-actions">
              <button className="ag07-primary" type="submit" disabled={busy || !form.machine_id || !form.measurement_source}>{busy ? 'Saving…' : 'Save reading'}</button>
              <small>Empty fields stay empty — nothing is filled in for you.</small>
            </div>
          </fieldset>
        </form>
        <Waiting state={result} what="reading" />
        {result?.data?.result && <ReadingResult reading={result.data} />}
      </>;
    }}</WithData>
  </Drawer>;
}

// ------------------------------------------------------------------------------------------- import machine data
export function ImportReadingsDrawer({ onClose, onSaved }) {
  const { submit, busy, error } = useSubmit();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [done, setDone] = useState(null);
  const options = useOptions();
  const pick = async event => {
    const chosen = event.target.files[0];
    setPreview(null); setDone(null);
    if (!chosen) { setFile(null); return; }
    if (chosen.size > MAX_FILE) { setFile(null); setPreview({ problem: 'Files up to 5 MB can be imported.' }); return; }
    setFile({ filename: chosen.name, content_base64: await readFile(chosen) });
  };
  const body = dryRun => ({ ...file, dry_run: dryRun, timezone_offset_minutes: new Date().getTimezoneOffset() });
  const check = async () => { const r = await submit('POST', '/manual/readings/import', body(true)); if (r) setPreview(r); };
  const store = async () => { const r = await submit('POST', '/manual/readings/import', body(false), x => x.message); if (r) { setDone(r); setPreview(null); onSaved?.(); } };
  const template = () => {
    const columns = options.data?.import_columns || [];
    const sample = ['VMC-01', '2026-12-01 08:30', 'A', 'RUN', '56', '55', '5', '1', '', '2.4', '12.5', 'R. Kumar', 'Normal running', 'Machine HMI / counter'];
    const url = URL.createObjectURL(new Blob([`${columns.join(',')}\n${sample.slice(0, columns.length).join(',')}\n`], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: 'machine-readings-template.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  return <Drawer title="Import machine data" sub="CSV or Excel (.xlsx) · rows are checked first, then stored as Imported data" onClose={onClose}>
    <Panel title="1. Choose a file" sub="Times without a time zone are read as your local time. Only sensors configured on each machine are accepted."
      action={<button type="button" className="ag07-button" onClick={template} disabled={!options.data}>Download template</button>}>
      <div className="hub-actions">
        <input type="file" accept=".csv,.xlsx" aria-label="Machine data file" onChange={pick} />
        <button className="ag07-primary" type="button" disabled={!file || busy} onClick={check}>{busy && !preview ? 'Checking…' : 'Check file'}</button>
      </div>
      <FormError error={error || preview?.problem} />
    </Panel>
    {preview && !preview.problem && <Panel title="2. Check the result" sub={`${preview.rows_total} row(s) · ${preview.rows_valid} new · ${preview.rows_skipped_existing} already stored · ${preview.error_count} with errors`}
      action={<button className="ag07-primary" type="button" disabled={busy || preview.error_count > 0 || !preview.rows_valid} onClick={store}>{busy ? 'Importing…' : `Import ${preview.rows_valid} reading(s)`}</button>}>
      {preview.error_count > 0 && <><p className="ag07-error" role="alert">Fix these rows and check the file again. Nothing is stored while any row has an error.</p>
        <Table columns={['Row', 'Problem']} rows={preview.errors.map(e => ({ id: e.row, cells: [e.row, e.error] }))} /></>}
      {!!preview.preview.length && <Table columns={['Row', 'Machine', 'Time', 'State', 'Cycle s', 'Utilisation', 'Sensors', 'Operator']}
        rows={preview.preview.map(p => ({ id: p.row, cells: [p.row, p.machine_id, fmt.time(p.observed_at), p.state || '—', p.cycle_time_s ?? '—', fmt.pct(p.utilisation_pct),
          ['temperature', 'vibration', 'current'].filter(t => p[t] != null).map(t => `${t} ${p[t]}`).join(', ') || '—', p.operator || '—'] }))} />}
    </Panel>}
    {done && <div className="ag07-result" role="status"><strong>Imported {done.rows_valid} reading(s)</strong> for {done.machines.join(', ')}. {done.message}</div>}
  </Drawer>;
}

// ------------------------------------------------------------------------------------------- report breakdown
function BreakdownResult({ report }) {
  const a = report.analysis || {};
  return <div className="ag07-result" role="status">
    <p><strong>{report.report_no}</strong> · {report.machine_id} · <Status value={report.status} /> <Priority value={report.priority} />
      {report.ticket_no && <> · ticket draft <strong>{report.ticket_no}</strong> (supervisor review)</>}</p>
    {a.duplicate_of && <p>Duplicate of {a.duplicate_of}: added to its ticket, no second ticket or alert.</p>}
    {a.priority && <small>Priority: reporter {a.priority.recommended_by_reporter}, Maintenance Agent rules {a.priority.rules} → {a.priority.final}</small>}
    {a.recurring && <small>Recurring: {a.recurring.recurring ? `yes — ${a.recurring.count}× in ${a.recurring.window_days} days` : 'no'}</small>}
    {!!a.potential_causes?.length && <><h3>Potential causes (not confirmed)</h3>
      <Table columns={['#', 'Cause', 'Likelihood', 'Evidence', 'Check']} rows={a.potential_causes.map(c => ({ id: c.rank, cells: [c.rank, c.cause, c.likelihood, c.rationale, c.verification] }))} /></>}
    {!!a.recommended_checks?.length && <><h3>Recommended inspection</h3><ol>{a.recommended_checks.map((s, i) => <li key={i}>{typeof s === 'string' ? s : s.step || JSON.stringify(s)}</li>)}</ol></>}
    {!!a.affected_work_orders?.length && <small>Affected work orders: {a.affected_work_orders.map(w => w.work_order_id).join(', ')}</small>}
    {!!a.notified?.length && <small>Notified: {a.notified.join(', ')}</small>}
    {a.note && <small>{a.note}</small>}
  </div>;
}

export function ReportBreakdownDrawer({ machineId = '', onClose, onSaved }) {
  const { me } = useHub();
  const blank = { machine_id: machineId, occurred_at: localNow(), breakdown_type: '', failure_code: '', description: '', machine_condition: '', symptoms: [],
    production_interrupted: false, work_order_id: '', priority_recommendation: 'P2', reported_by: me?.full_name || '' };
  const [form, setForm] = useState(blank);
  const [files, setFiles] = useState([]);
  const { submit, busy, error } = useSubmit();
  const [result, watch] = useAgentResult();
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const toggle = symptom => setForm(f => ({ ...f, symptoms: f.symptoms.includes(symptom) ? f.symptoms.filter(s => s !== symptom) : [...f.symptoms, symptom] }));
  return <Drawer title="Report breakdown" sub="Maintenance Agent checks history, recurring patterns and duplicates, ranks potential causes, drafts a ticket and notifies Maintenance, Production and Master" onClose={onClose}>
    <WithData>{(options, machines) => {
      const save = async event => {
        event.preventDefault();
        const body = clean({ ...form, occurred_at: toIso(form.occurred_at), failure_code: text(form.failure_code), work_order_id: text(form.work_order_id),
          description: form.description.trim(), reported_by: text(form.reported_by), attachments: outgoing(files) });
        const saved = await submit('POST', '/maintenance/breakdowns', body, r => r.message);
        if (saved) { watch(`/maintenance/breakdowns/${saved.report.report_no}`, saved.report); setForm({ ...blank, occurred_at: localNow() }); setFiles([]); onSaved?.(); }
      };
      return <>
        <form className="hub-form" onSubmit={save}>
          <fieldset disabled={busy}>
            <MachineSelect machines={machines} value={form.machine_id} onChange={v => set('machine_id', v)} />
            <Field label="Breakdown date and time" required><input type="datetime-local" value={form.occurred_at} max={localNow()} required onChange={e => set('occurred_at', e.target.value)} /></Field>
            <Field label="Breakdown type" required><select value={form.breakdown_type} required onChange={e => set('breakdown_type', e.target.value)}>
              <option value="">Choose…</option>{options.breakdown_types.map(t => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Failure / alarm code" hint="As shown on the HMI, if any"><input value={form.failure_code} maxLength={40} pattern="[A-Za-z0-9][A-Za-z0-9 _.\/\-]{0,39}" onChange={e => set('failure_code', e.target.value)} placeholder="e.g. HYD-LEAK" /></Field>
            <Field label="Machine condition" required><select value={form.machine_condition} required onChange={e => set('machine_condition', e.target.value)}>
              <option value="">Choose…</option>{options.conditions.map(c => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Priority you recommend" hint="Maintenance Agent uses the more urgent of yours and its rules"><select value={form.priority_recommendation} onChange={e => set('priority_recommendation', e.target.value)}>
              {options.priorities.map(p => <option key={p}>{p}</option>)}</select></Field>
            <Field label="Symptoms" wide><div className="ag07-chip-row" role="group" aria-label="Symptoms">
              {options.symptoms.map(s => <button type="button" key={s} aria-pressed={form.symptoms.includes(s)} onClick={() => toggle(s)}>{s}</button>)}</div></Field>
            <Field label="Description" wide required><textarea value={form.description} minLength={10} maxLength={4000} required onChange={e => set('description', e.target.value)}
              placeholder="What happened, what you saw and heard, what was running" /></Field>
            <label className="hub-check"><input type="checkbox" checked={form.production_interrupted} onChange={e => set('production_interrupted', e.target.checked)} /> Production is interrupted</label>
            <Field label="Work order (optional)"><input value={form.work_order_id} maxLength={40} onChange={e => set('work_order_id', e.target.value)} placeholder="e.g. WO-1042" /></Field>
            <Field label="Reported by" required><input value={form.reported_by} minLength={2} maxLength={160} required onChange={e => set('reported_by', e.target.value)} /></Field>
            <Attachments files={files} setFiles={setFiles} />
            <FormError error={error} />
            <div className="hub-field-wide hub-actions">
              <button className="ag07-primary" type="submit" disabled={busy || !form.machine_id || !form.breakdown_type || !form.machine_condition || form.description.trim().length < 10}>
                {busy ? 'Saving…' : 'Report breakdown'}</button>
              <small>Maintenance Agent suggests causes as hypotheses only; a person confirms the root cause after inspection.</small>
            </div>
          </fieldset>
        </form>
        <Waiting state={result} what="breakdown" />
        {result?.data && !result.waiting && result.data.status !== 'Received' && <BreakdownResult report={result.data} />}
      </>;
    }}</WithData>
  </Drawer>;
}

export function BreakdownReports() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const resource = useResource(`/maintenance/breakdowns?limit=200${q ? `&q=${encodeURIComponent(q)}` : ''}`);
  return <Panel title="Breakdown reports" sub="Reported by people · Maintenance Agent analysis attached" action={<input type="search" aria-label="Search breakdown reports" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />}>
    <Loading resource={resource}>{rows => <Table columns={['Report', 'Occurred', 'Machine', 'Type', 'Condition', 'Reported by', 'Priority', 'Status', 'Ticket', 'Files']}
      rows={rows.map(r => ({ id: r.id, cells: [<button className="ag07-button" onClick={() => setOpen(r)}>{r.report_no}</button>, fmt.time(r.occurred_at), r.machine_id, r.breakdown_type,
        r.machine_condition, r.reported_by, <Priority value={r.priority || r.priority_recommended} />, <><Status value={r.status} /> <SourceBadge source="Manual" /></>, r.ticket_no || '—',
        <AttachmentLinks files={r.attachments} />] }))} empty="No breakdown reports yet." />}</Loading>
    {open && <Drawer title={open.report_no} sub={`${open.machine_id} · ${open.breakdown_type} · reported by ${open.reported_by}`} onClose={() => setOpen(null)}>
      <Panel title="Report"><p>{open.description}</p><small>Symptoms: {open.symptoms.join(', ') || '—'} · Production interrupted: {open.production_interrupted ? 'yes' : 'no'}
        {open.work_order_id ? ` · Work order ${open.work_order_id}` : ''}</small><AttachmentLinks files={open.attachments} /></Panel>
      {open.status === 'Received' ? <p className="ag07-note">Maintenance Agent has not processed this report yet.</p> : <BreakdownResult report={open} />}
    </Drawer>}
  </Panel>;
}

// ------------------------------------------------------------------------------------------- repair progress (ticket drawer)
const blankPart = { part: '', qty: 1 };
function PartsEditor({ parts, setParts, label }) {
  const update = (i, key, value) => setParts(parts.map((p, j) => (j === i ? { ...p, [key]: value } : p)));
  return <div className="hub-field-wide"><span className="hub-field-title">{label}</span>
    {parts.map((p, i) => <div className="hub-limit-pair hub-part-row" key={i}>
      <input aria-label={`Part ${i + 1}`} placeholder="Part / component" value={p.part} maxLength={120} onChange={e => update(i, 'part', e.target.value)} />
      <span className="hub-actions"><input aria-label={`Quantity ${i + 1}`} type="number" min="0.01" step="any" value={p.qty} onChange={e => update(i, 'qty', e.target.value)} />
        <button type="button" className="ag07-button" onClick={() => setParts(parts.filter((_, j) => j !== i))}>Remove</button></span>
    </div>)}
    <button type="button" className="ag07-button" onClick={() => setParts([...parts, { ...blankPart }])}>+ Add part</button>
  </div>;
}
const partsOut = parts => parts.filter(p => p.part.trim()).map(p => ({ part: p.part.trim(), qty: Number(p.qty) || 1 }));

export function RepairProgress({ ticket, onChanged }) {
  const { can, me } = useHub();
  const resource = useResource(`/maintenance/tickets/${ticket.ticket_no}/repair-updates`);
  const options = useOptions();
  const blank = { status: 'In Progress', inspection_findings: '', verified_cause: '', repair_action: '', technician: me?.full_name || '', repair_started_at: '',
    estimated_completion_at: '', actual_completion_at: '', remarks: '' };
  const [form, setForm] = useState(blank);
  const [parts, setParts] = useState([]);
  const [files, setFiles] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const { submit, busy, error } = useSubmit();
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const openWork = ['Approved', 'In Progress', 'Awaiting Spare Parts', 'Repair Completed', 'Verification Pending'].includes(ticket.status);
  const save = async event => {
    event.preventDefault();
    const body = clean({ status: form.status, inspection_findings: text(form.inspection_findings), verified_cause: text(form.verified_cause), repair_action: text(form.repair_action),
      technician: text(form.technician), repair_started_at: toIso(form.repair_started_at), estimated_completion_at: toIso(form.estimated_completion_at),
      actual_completion_at: toIso(form.actual_completion_at), remarks: text(form.remarks), spare_parts: partsOut(parts), attachments: outgoing(files) });
    const saved = await submit('POST', `/maintenance/tickets/${ticket.ticket_no}/repair-updates`, body, `Repair progress saved (${form.status})`);
    if (saved) { setForm(blank); setParts([]); setFiles([]); setShowForm(false); resource.reload(); onChanged?.(); }
  };
  return <Panel title="Repair progress" sub="Recorded by Maintenance · only a supervisor approves and closes the ticket"
    action={can('ticket.progress') && openWork && !showForm && <button className="ag07-primary" onClick={() => setShowForm(true)}
      disabled={resource.data?.cmms_sync_enabled && !!resource.data?.cmms_ref}>Update repair progress</button>}>
    {!openWork && ['Draft', 'Pending Review'].includes(ticket.status) && <p className="ag07-note">Repair progress can be recorded after a Maintenance Supervisor approves the ticket.</p>}
    {resource.data?.cmms_sync_enabled && resource.data?.cmms_ref && <p className="ag07-note">This ticket is synchronised from CMMS ({resource.data.cmms_ref}); progress comes from CMMS.</p>}
    {showForm && options.data && <form className="hub-form" onSubmit={save}>
      <fieldset disabled={busy}>
        <Field label="Repair status" required><select value={form.status} onChange={e => set('status', e.target.value)}>{options.data.repair_statuses.map(s => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Technician"><input value={form.technician} maxLength={160} onChange={e => set('technician', e.target.value)} /></Field>
        <Field label="Repair start"><input type="datetime-local" value={form.repair_started_at} max={localNow()} onChange={e => set('repair_started_at', e.target.value)} /></Field>
        <Field label="Estimated completion"><input type="datetime-local" value={form.estimated_completion_at} onChange={e => set('estimated_completion_at', e.target.value)} /></Field>
        <Field label="Actual completion" required={['Repair Completed', 'Verification Pending'].includes(form.status)}>
          <input type="datetime-local" value={form.actual_completion_at} max={localNow()} required={['Repair Completed', 'Verification Pending'].includes(form.status)} onChange={e => set('actual_completion_at', e.target.value)} /></Field>
        <Field label="Inspection findings" wide><textarea value={form.inspection_findings} maxLength={4000} onChange={e => set('inspection_findings', e.target.value)} /></Field>
        <Field label="Verified cause" wide hint="Only what the inspection showed — Maintenance Agent's causes stay hypotheses"><input value={form.verified_cause} maxLength={2000} onChange={e => set('verified_cause', e.target.value)} /></Field>
        <Field label="Repair action performed" wide required={['Repair Completed', 'Verification Pending'].includes(form.status)}><textarea value={form.repair_action} maxLength={4000} onChange={e => set('repair_action', e.target.value)} /></Field>
        <PartsEditor parts={parts} setParts={setParts} label={form.status === 'Awaiting Spare Parts' ? 'Spare parts waited for *' : 'Spare parts used'} />
        <Field label="Remarks" wide><textarea value={form.remarks} maxLength={4000} onChange={e => set('remarks', e.target.value)} /></Field>
        <Attachments files={files} setFiles={setFiles} label="Evidence (photos / documents)" />
        <FormError error={error} />
        <div className="hub-field-wide hub-actions">
          <button className="ag07-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save progress'}</button>
          <button type="button" className="ag07-button" onClick={() => setShowForm(false)}>Cancel</button>
        </div>
      </fieldset>
    </form>}
    <Loading resource={resource} rows={2}>{d => <Table columns={['Time', 'Status', 'Findings / action', 'Verified cause', 'Parts', 'Technician', 'Completion', 'Source', 'Evidence']}
      rows={d.updates.slice().reverse().map(u => ({ id: u.id, cells: [fmt.time(u.created_at), <Status value={u.status} />,
        <small>{[u.inspection_findings, u.repair_action, u.remarks].filter(Boolean).join(' · ') || '—'}</small>, u.verified_cause || '—',
        u.spare_parts.map(p => `${p.part} ×${p.qty}`).join(', ') || '—', u.technician || u.entered_by,
        u.actual_completion_at ? fmt.time(u.actual_completion_at) : u.estimated_completion_at ? `est. ${fmt.time(u.estimated_completion_at)}` : '—',
        <SourceBadge source={u.source} />, <AttachmentLinks files={u.attachments} />] }))} empty="No repair progress recorded yet." />}</Loading>
  </Panel>;
}

// ------------------------------------------------------------------------------------------- maintenance activity
export function MaintenanceActivityDrawer({ onClose, onSaved }) {
  const { me } = useHub();
  const [form, setForm] = useState(null);
  const [parts, setParts] = useState([]);
  const [files, setFiles] = useState([]);
  const { submit, busy, error } = useSubmit();
  const [result, watch] = useAgentResult();
  const pms = useResource('/maintenance/pm', { live: false });
  return <Drawer title="Record maintenance activity" sub="Maintenance Agent analyses the record and recommends future maintenance for supervisor approval — nothing is scheduled automatically" onClose={onClose}>
    <WithData>{(options, machines) => {
      const current = form || { machine_id: '', maintenance_type: 'Preventive', scheduled_date: '', actual_date: today(), lubrication: '', observed_abnormalities: '',
        engineer: me?.full_name || '', next_recommended_date: '', remarks: '', components_inspected: '', pm_id: '',
        checklist: options.default_checklist.map(item => ({ item, result: '', note: '' })) };
      const f = current;
      const setItem = (i, key, value) => setForm({ ...f, checklist: f.checklist.map((c, j) => (j === i ? { ...c, [key]: value } : c)) });
      const approved = (pms.data || []).filter(p => p.machine_id === f.machine_id && p.status === 'Approved');
      const save = async event => {
        event.preventDefault();
        const body = clean({ machine_id: f.machine_id, maintenance_type: f.maintenance_type, scheduled_date: f.scheduled_date || undefined, actual_date: f.actual_date,
          checklist: f.checklist.filter(c => c.result).map(c => clean({ item: c.item, result: c.result, note: text(c.note) })),
          components_inspected: f.components_inspected.split(',').map(s => s.trim()).filter(Boolean), components_replaced: partsOut(parts),
          lubrication: text(f.lubrication), observed_abnormalities: text(f.observed_abnormalities), engineer: text(f.engineer),
          next_recommended_date: f.next_recommended_date || undefined, remarks: text(f.remarks), pm_id: f.pm_id ? Number(f.pm_id) : undefined, attachments: outgoing(files) });
        const saved = await submit('POST', '/maintenance/activities', body, r => r.message);
        if (saved) { watch(`/maintenance/activities/${saved.activity.activity_no}`, saved.activity); setForm(null); setParts([]); setFiles([]); onSaved?.(); }
      };
      return <>
        <form className="hub-form" onSubmit={save}>
          <fieldset disabled={busy}>
            <MachineSelect machines={machines} value={f.machine_id} onChange={v => setForm({ ...f, machine_id: v, pm_id: '' })} />
            <Field label="Maintenance type" required><select value={f.maintenance_type} onChange={e => setForm({ ...f, maintenance_type: e.target.value })}>{options.maintenance_types.map(t => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Scheduled date"><input type="date" value={f.scheduled_date} onChange={e => setForm({ ...f, scheduled_date: e.target.value })} /></Field>
            <Field label="Actual date" required><input type="date" value={f.actual_date} max={today()} required onChange={e => setForm({ ...f, actual_date: e.target.value })} /></Field>
            {!!approved.length && <Field label="Completes approved recommendation"><select value={f.pm_id} onChange={e => setForm({ ...f, pm_id: e.target.value })}>
              <option value="">None</option>{approved.map(p => <option key={p.id} value={p.id}>#{p.id} · {p.recommendation.slice(0, 60)}</option>)}</select></Field>}
            <div className="hub-field-wide"><span className="hub-field-title">Checklist</span>
              <div className="hub-checklist">{f.checklist.map((c, i) => <div key={c.item} className="hub-checklist-row">
                <span>{c.item}</span>
                <div className="ag07-chip-row" role="radiogroup" aria-label={c.item}>{['OK', 'Not OK', 'N/A'].map(r => <button type="button" key={r} role="radio"
                  aria-checked={c.result === r} aria-pressed={c.result === r} onClick={() => setItem(i, 'result', c.result === r ? '' : r)}>{r}</button>)}</div>
                {c.result === 'Not OK' && <input aria-label={`${c.item} note`} placeholder="What was wrong?" value={c.note} maxLength={500} onChange={e => setItem(i, 'note', e.target.value)} />}
              </div>)}</div>
            </div>
            <Field label="Components inspected" wide hint="Separate with commas"><input value={f.components_inspected} onChange={e => setForm({ ...f, components_inspected: e.target.value })} /></Field>
            <PartsEditor parts={parts} setParts={setParts} label="Components replaced" />
            <Field label="Lubrication" wide><input value={f.lubrication} maxLength={2000} onChange={e => setForm({ ...f, lubrication: e.target.value })} placeholder="e.g. Way lube topped up, spindle grease 20 g" /></Field>
            <Field label="Abnormal conditions observed" wide><textarea value={f.observed_abnormalities} maxLength={4000} onChange={e => setForm({ ...f, observed_abnormalities: e.target.value })} /></Field>
            <Field label="Engineer" required><input value={f.engineer} minLength={2} maxLength={160} required onChange={e => setForm({ ...f, engineer: e.target.value })} /></Field>
            <Field label="Next recommended date"><input type="date" value={f.next_recommended_date} min={f.actual_date} onChange={e => setForm({ ...f, next_recommended_date: e.target.value })} /></Field>
            <Field label="Remarks" wide><textarea value={f.remarks} maxLength={4000} onChange={e => setForm({ ...f, remarks: e.target.value })} /></Field>
            <Attachments files={files} setFiles={setFiles} label="Documents (job card, photos)" />
            <FormError error={error} />
            <div className="hub-field-wide hub-actions"><button className="ag07-primary" type="submit" disabled={busy || !f.machine_id}>{busy ? 'Saving…' : 'Save maintenance record'}</button></div>
          </fieldset>
        </form>
        <Waiting state={result} what="maintenance record" />
        {result?.data?.analysis?.steps && <div className="ag07-result" role="status">
          <strong>{result.data.activity_no}</strong> · {(result.data.analysis.steps || []).join('; ')}
          {result.data.analysis.recommendations?.length ? <ul>{result.data.analysis.recommendations.map(r => <li key={r.id}>{r.recommendation} <small>({r.basis.join('; ')})</small></li>)}</ul>
            : <p>No new recommendation.</p>}
          <small>{result.data.analysis.note}</small>
        </div>}
      </>;
    }}</WithData>
  </Drawer>;
}

export function MaintenanceRecords() {
  const [q, setQ] = useState('');
  const resource = useResource(`/maintenance/activities?limit=200${q ? `&q=${encodeURIComponent(q)}` : ''}`);
  return <Panel title="Maintenance records" sub="Entered by engineers · source of Maintenance Agent's 'Maintenance record analysis' recommendations"
    action={<input type="search" aria-label="Search maintenance records" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />}>
    <Loading resource={resource}>{rows => <Table columns={['Record', 'Date', 'Machine', 'Type', 'Checklist', 'Replaced', 'Engineer', 'Recommendations', 'Status', 'Files']}
      rows={rows.map(a => ({ id: a.id, cells: [a.activity_no, fmt.time(a.actual_date).split(',')[0], a.machine_id, a.maintenance_type,
        `${a.checklist.filter(c => c.result === 'Not OK').length} not OK / ${a.checklist.length}`, a.components_replaced.map(p => `${p.part} ×${p.qty}`).join(', ') || '—',
        a.engineer, a.analysis?.recommendations?.length ?? '—', <><Status value={a.status} /> <SourceBadge source="Manual" /></>, <AttachmentLinks files={a.attachments} />] }))}
      empty="No maintenance records yet." />}</Loading>
  </Panel>;
}

// ------------------------------------------------------------------------------------------- review alert
export function ReviewAlertDrawer({ alert, onClose, onSaved }) {
  const [form, setForm] = useState({ verdict: '', findings: '', actual_cause: '', recommended_action: '', remarks: '' });
  const { submit, busy, error } = useSubmit();
  const reviews = useResource(`/maintenance/abnormalities/${alert.id}/reviews`, { live: false });
  const options = useOptions();
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const save = async event => {
    event.preventDefault();
    const body = clean({ verdict: form.verdict, findings: form.findings.trim(), actual_cause: form.verdict === 'true_alert' ? text(form.actual_cause) : undefined,
      recommended_action: text(form.recommended_action), remarks: text(form.remarks) });
    if (await submit('POST', `/maintenance/abnormalities/${alert.id}/review`, body, r => r.note)) { onSaved?.(); onClose(); }
  };
  return <Drawer title={`Review alert #${alert.id}`} sub={`${alert.machine_id} · ${alert.abnormality_type} · ${fmt.time(alert.detected_at)}`} onClose={onClose}>
    <Panel title="Alert" action={<><Priority value={alert.priority} /> <Status value={alert.status} /></>}><p>{alert.summary}</p></Panel>
    <form className="hub-form" onSubmit={save}>
      <fieldset disabled={busy || !options.data}>
        <Field label="Your verdict" wide required><div className="ag07-chip-row" role="radiogroup" aria-label="Verdict">
          {(options.data?.verdicts || []).map(v => <button type="button" key={v.id} role="radio" aria-checked={form.verdict === v.id} aria-pressed={form.verdict === v.id} onClick={() => set('verdict', v.id)}>{v.label}</button>)}
        </div></Field>
        <Field label="Findings" wide required><textarea value={form.findings} minLength={5} maxLength={4000} required onChange={e => set('findings', e.target.value)} /></Field>
        {form.verdict === 'true_alert' && <Field label="Actual cause" wide><input value={form.actual_cause} maxLength={2000} onChange={e => set('actual_cause', e.target.value)} /></Field>}
        <Field label="Recommended action" wide><input value={form.recommended_action} maxLength={2000} onChange={e => set('recommended_action', e.target.value)} /></Field>
        <Field label="Remarks" wide><input value={form.remarks} maxLength={2000} onChange={e => set('remarks', e.target.value)} /></Field>
        <FormError error={error} />
        <div className="hub-field-wide hub-actions">
          <button className="ag07-primary" type="submit" disabled={busy || !form.verdict || form.findings.trim().length < 5}>{busy ? 'Saving…' : 'Save review'}</button>
          <small>Feedback improves the alert performance figures. Thresholds are never changed automatically.</small>
        </div>
      </fieldset>
    </form>
    <Panel title="Earlier reviews"><Loading resource={reviews} rows={1}>{rows => <Table columns={['Time', 'By', 'Verdict', 'Findings', 'Actual cause']}
      rows={rows.map(r => ({ id: r.id, cells: [fmt.time(r.created_at), r.reviewed_by, r.verdict.replace('_', ' '), r.findings, r.actual_cause || '—'] }))} empty="Not reviewed yet." />}</Loading></Panel>
  </Drawer>;
}

export function AlertPerformance() {
  const [months, setMonths] = useState(6);
  const resource = useResource(`/maintenance/alert-performance?months=${months}`);
  return <Loading resource={resource}>{d => <>
    <div className="ag07-filter-row"><div className="ag07-chip-row">{[3, 6, 12].map(n => <button key={n} aria-pressed={months === n} onClick={() => setMonths(n)}>{n} months</button>)}</div></div>
    <div className="ag07-metrics ag07-metrics-five">
      <Metric label="Alerts" value={d.overall.alerts} detail={`${d.overall.reviewed} reviewed`} />
      <Metric label="Precision" value={fmt.pct(d.overall.precision_pct)} detail="True alerts ÷ decided reviews" />
      <Metric label="False-alarm rate" value={fmt.pct(d.overall.false_alarm_rate_pct)} detail={`${d.overall.false_alarms} false alarm(s)`} tone={d.overall.false_alarm_rate_pct > 30 ? 'warning' : undefined} />
      <Metric label="Under investigation" value={d.overall.investigating} />
      <Metric label="Not reviewed" value={d.overall.unreviewed} />
    </div>
    <div className="ag07-two-col hub-align-start">
      <Panel title="Monthly performance"><Table columns={['Month', 'Alerts', 'True', 'False', 'Precision', 'False-alarm rate']}
        rows={d.monthly.map(m => ({ id: m.month, cells: [m.month, m.alerts, m.true_alerts, m.false_alarms, fmt.pct(m.precision_pct), fmt.pct(m.false_alarm_rate_pct)] }))} /></Panel>
      <Panel title="By alert type"><Table columns={['Type', 'Alerts', 'True', 'False', 'Precision']}
        rows={Object.entries(d.by_type).map(([k, v]) => ({ id: k, cells: [k, v.alerts, v.true_alerts, v.false_alarms, fmt.pct(v.precision_pct)] }))} /></Panel>
    </div>
    <Panel title="Recurring abnormalities" sub="Same machine and type 3 or more times in 30 days"><Table columns={['Machine', 'Type', 'Count', 'Last']}
      rows={d.recurring_abnormalities.map(r => ({ id: `${r.machine_id}-${r.type}`, cells: [r.machine_id, r.type, r.count, fmt.time(r.last)] }))} empty="No recurring abnormalities." /></Panel>
    {!!d.threshold_review_hints.length && <Panel title="Thresholds worth reviewing" sub="Suggestions only — an authorised user decides"><ul>{d.threshold_review_hints.map(h => <li key={h}>{h}</li>)}</ul></Panel>}
  </>}</Loading>;
}

// ------------------------------------------------------------------------------------------- return to service
export function ReturnToServiceDrawer({ machineId = '', onClose, onSaved }) {
  const [form, setForm] = useState({ machine_id: machineId, ticket_no: '', repair_completed: false, inspection_results: '', test_run_results: '', safety_verified: false, remarks: '' });
  const { submit, busy, error } = useSubmit();
  const [saved, setSaved] = useState(null);
  const tickets = useResource('/maintenance/tickets', { live: false });
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  return <Drawer title="Request return to service" sub="A Maintenance Supervisor confirms it. It is refused while a blocking ticket is open." onClose={onClose}>
    <WithData>{(options, machines) => {
      const ofMachine = (tickets.data || []).filter(t => t.machine_id === form.machine_id);
      const save = async event => {
        event.preventDefault();
        const r = await submit('POST', '/maintenance/return-to-service', clean({ ...form, ticket_no: form.ticket_no || undefined, remarks: text(form.remarks) }),
          x => `${x.request_no} sent to the Maintenance Supervisor`);
        if (r) { setSaved(r); onSaved?.(); }
      };
      return <>
        <form className="hub-form" onSubmit={save}>
          <fieldset disabled={busy || !!saved}>
            <MachineSelect machines={machines} value={form.machine_id} onChange={v => setForm(f => ({ ...f, machine_id: v, ticket_no: '' }))} />
            <Field label="Related ticket"><select value={form.ticket_no} onChange={e => set('ticket_no', e.target.value)}>
              <option value="">None</option>{ofMachine.map(t => <option key={t.ticket_no} value={t.ticket_no}>{t.ticket_no} · {t.status}</option>)}</select></Field>
            <label className="hub-check hub-field-wide"><input type="checkbox" checked={form.repair_completed} onChange={e => set('repair_completed', e.target.checked)} /> I confirm the repair is completed</label>
            <Field label="Inspection results" wide required><textarea value={form.inspection_results} minLength={3} required onChange={e => set('inspection_results', e.target.value)} /></Field>
            <Field label="Test-run results" wide required><textarea value={form.test_run_results} minLength={3} required onChange={e => set('test_run_results', e.target.value)} /></Field>
            <label className="hub-check hub-field-wide"><input type="checkbox" checked={form.safety_verified} onChange={e => set('safety_verified', e.target.checked)} /> Safety verification done (guards, interlocks, emergency stop)</label>
            <Field label="Remarks" wide><input value={form.remarks} maxLength={2000} onChange={e => set('remarks', e.target.value)} /></Field>
            <FormError error={error} />
            <div className="hub-field-wide hub-actions">
              <button className="ag07-primary" type="submit" disabled={busy || !form.machine_id || !form.repair_completed || !form.safety_verified}>{busy ? 'Sending…' : 'Request return to service'}</button>
              <small>The hub never starts a machine; this records the decision only.</small>
            </div>
          </fieldset>
        </form>
        {saved && <div className="ag07-result" role="status"><strong>{saved.request_no}</strong> is waiting for a Maintenance Supervisor.
          {saved.blocking_tickets.length ? ` It cannot be approved until ${saved.blocking_tickets.join(', ')} is closed.` : ''}</div>}
      </>;
    }}</WithData>
  </Drawer>;
}

export function ReturnRequests({ machineId }) {
  const { can, send, toast } = useHub();
  const resource = useResource(`/maintenance/return-to-service${machineId ? `?machine=${machineId}` : ''}`);
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState('');
  const decide = async (no, decision) => {
    setBusy(no);
    try {
      await send(`/maintenance/return-to-service/${no}/decide`, { method: 'POST', body: clean({ decision, note: text(notes[no]) }) });
      toast(decision === 'approve' ? `${no} approved — machine returned to service` : `${no} rejected`);
      resource.reload();
    } catch (error) { toast(error.message, true); } finally { setBusy(''); }
  };
  return <Panel title="Return-to-service requests" sub="Confirmed only by a Maintenance Supervisor; blocked while a blocking ticket is open">
    <Loading resource={resource} rows={2}>{rows => <Table columns={['Request', 'Machine', 'Ticket', 'Inspection / test run', 'Requested', 'Status', 'Decision']}
      rows={rows.map(r => ({ id: r.id, cells: [r.request_no, r.machine_id, r.ticket_no || '—', <small>{r.inspection_results} · {r.test_run_results}</small>,
        `${r.requested_by} · ${fmt.time(r.created_at)}`, <Status value={r.status} />,
        r.status === 'Pending' && can('machine.availability') ? <div className="hub-actions">
          {!!r.blocking_tickets.length && <small>⛔ Blocked by {r.blocking_tickets.join(', ')}</small>}
          <input aria-label={`Note for ${r.request_no}`} placeholder="Note (needed to reject)" value={notes[r.request_no] || ''} onChange={e => setNotes(n => ({ ...n, [r.request_no]: e.target.value }))} />
          <button className="ag07-primary" disabled={busy === r.request_no || !!r.blocking_tickets.length} onClick={() => window.confirm(`Confirm ${r.machine_id} is back in service?`) && decide(r.request_no, 'approve')}>Approve</button>
          <button className="ag07-button" disabled={busy === r.request_no || !text(notes[r.request_no])} onClick={() => decide(r.request_no, 'reject')}>Reject</button>
        </div> : r.decided_by ? `${r.decided_by} · ${fmt.time(r.decided_at)}${r.decision_note ? ` · ${r.decision_note}` : ''}` : r.blocking_tickets.length ? `Blocked by ${r.blocking_tickets.join(', ')}` : '—'] }))}
      empty="No return-to-service requests." />}</Loading>
  </Panel>;
}

// ------------------------------------------------------------------------------------------- manual readings list
export function ReadingRecords({ openMachine }) {
  const [q, setQ] = useState('');
  const [source, setSource] = useState('');
  const [open, setOpen] = useState(null);
  const resource = useResource(`/manual/readings?limit=300${source ? `&source=${source}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`);
  const imports = useResource('/manual/imports');
  return <>
    <Panel title="Machine readings" sub="Entered by hand or imported · labelled by source · Maintenance Agent result per reading"
      action={<div className="hub-actions"><input type="search" aria-label="Search readings" placeholder="Machine, operator, note…" value={q} onChange={e => setQ(e.target.value)} />
        <div className="ag07-chip-row">{[['', 'All'], ['Manual', 'Manual'], ['Imported', 'Imported']].map(([v, l]) => <button key={l} aria-pressed={source === v} onClick={() => setSource(v)}>{l}</button>)}</div></div>}>
      <Loading resource={resource}>{rows => <Table columns={['Time', 'Machine', 'Shift', 'State', 'Cycle s', 'Utilisation', 'Stops', 'Sensors', 'Operator', 'Source', 'Maintenance Agent result']}
        rows={rows.map(r => ({ id: r.id, cells: [fmt.time(r.observed_at), <button className="ag07-button" onClick={() => openMachine?.(r.machine_id)}>{r.machine_id}</button>, r.shift || '—',
          r.state ? <State value={r.state} /> : '—', r.cycle_time_s ?? '—', fmt.pct(r.utilisation_pct), r.stoppage_count ?? '—',
          ['temperature', 'vibration', 'current'].filter(t => r[t] != null).map(t => `${t} ${r[t]}`).join(', ') || '—', r.operator || r.entered_by, <SourceBadge source={r.data_source} />,
          r.result?.outcome ? <button className="ag07-button" onClick={() => setOpen(r)}><Badge tone={r.result.outcome === 'Normal' ? 'success' : r.result.outcome === 'Abnormal' ? 'danger' : 'warning'}>{r.result.outcome}</Badge></button>
            : <Status value={r.status} />] }))} empty="No manual or imported readings yet." />}</Loading>
    </Panel>
    <Panel title="Imports" sub="Files imported as machine readings"><Loading resource={imports} rows={2}>{rows => <Table columns={['Time', 'File', 'Rows', 'Stored', 'Skipped', 'Machines', 'By', 'Status']}
      rows={rows.map(i => ({ id: i.id, cells: [fmt.time(i.created_at), i.filename, i.rows_total, i.rows_stored, i.rows_skipped, i.machines.join(', '), i.imported_by, <Status value={i.status} />] }))}
      empty="No files imported yet." />}</Loading></Panel>
    {open && <Drawer title={`Reading #${open.id}`} sub={`${open.machine_id} · ${fmt.time(open.observed_at)} · ${open.measurement_source || ''}`} onClose={() => setOpen(null)}>
      {open.observations && <Panel title="Observations"><p>{open.observations}</p></Panel>}
      <ReadingResult reading={open} />
    </Drawer>}
  </>;
}

// ------------------------------------------------------------------------------------------- machine master (Settings)
const EMPTY_MACHINE = { id: '', name: '', machine_type: '', plant: 'Plant 1', line: '', location: '', manufacturer: '', model_number: '', installed_on: '',
  standard_cycle_s: '', planned_hours_per_day: '', criticality: 'Medium', critical: false, sole_constraint: false, sensors: [], thresholds: {},
  data_source: 'Manual', pm_interval_hours: '', last_maintenance_at: '', next_inspection_due: '', notes: '' };
const dateOnly = value => (value ? String(value).slice(0, 10) : '');

function MachineFormDrawer({ machine, options, onClose, onSaved }) {
  const editing = !!machine;
  const [form, setForm] = useState(() => (machine ? {
    ...EMPTY_MACHINE, ...Object.fromEntries(Object.keys(EMPTY_MACHINE).map(k => [k, machine[k] ?? EMPTY_MACHINE[k]])),
    installed_on: dateOnly(machine.installed_on), last_maintenance_at: dateOnly(machine.last_maintenance_at), next_inspection_due: dateOnly(machine.next_inspection_due),
    sensors: [...machine.sensors], thresholds: Object.fromEntries(Object.entries(machine.thresholds || {}).map(([t, l]) => [t, { min: l.min ?? '', max: l.max ?? '' }])),
  } : EMPTY_MACHINE));
  const { submit, busy, error } = useSubmit();
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const toggleSensor = tag => setForm(f => {
    const on = f.sensors.includes(tag);
    const thresholds = { ...f.thresholds };
    if (on) delete thresholds[tag];
    return { ...f, sensors: on ? f.sensors.filter(t => t !== tag) : [...f.sensors, tag], thresholds };
  });
  const setLimit = (tag, key, value) => setForm(f => ({ ...f, thresholds: { ...f.thresholds, [tag]: { ...(f.thresholds[tag] || {}), [key]: value } } }));
  const save = async event => {
    event.preventDefault();
    const thresholds = Object.fromEntries(Object.entries(form.thresholds).map(([t, l]) => [t, clean({ min: num(l.min), max: num(l.max) })]).filter(([, l]) => Object.keys(l).length));
    const body = clean({ name: text(form.name), machine_type: form.machine_type, plant: text(form.plant), line: text(form.line), location: text(form.location),
      manufacturer: text(form.manufacturer), model_number: text(form.model_number), installed_on: form.installed_on || undefined,
      standard_cycle_s: num(form.standard_cycle_s), planned_hours_per_day: num(form.planned_hours_per_day), criticality: form.criticality, critical: form.critical,
      sole_constraint: form.sole_constraint, sensors: form.sensors, thresholds, data_source: form.data_source, pm_interval_hours: num(form.pm_interval_hours),
      last_maintenance_at: form.last_maintenance_at || undefined, next_inspection_due: form.next_inspection_due || undefined, notes: text(form.notes) });
    const r = editing
      ? await submit('PUT', `/machines/${encodeURIComponent(machine.id)}`, body, x => (x.changed.length ? `${machine.id} updated: ${x.changed.join(', ')}` : 'Nothing changed'))
      : await submit('POST', '/machines', { ...body, id: form.id.trim().toUpperCase() }, x => `${x.id} added — UNKNOWN until its first data`);
    if (r) { onSaved(); onClose(); }
  };
  return <Drawer title={editing ? `Edit ${machine.id}` : 'Add machine'} sub="Machine master · every change is audited · machines are deactivated, never deleted" onClose={onClose}>
    <form className="hub-form" onSubmit={save}>
      <fieldset disabled={busy}>
        <Field label="Machine ID" required hint="Capitals, digits and '-', e.g. VMC-05">
          <input value={form.id} disabled={editing} pattern="[A-Z0-9][A-Z0-9\-]{1,23}" required maxLength={24} onChange={e => set('id', e.target.value.toUpperCase())} /></Field>
        <Field label="Machine name" required><input value={form.name} required maxLength={160} onChange={e => set('name', e.target.value)} /></Field>
        <Field label="Machine type" required><select value={form.machine_type} required onChange={e => set('machine_type', e.target.value)}>
          <option value="">Choose…</option>{options.machine_types.map(t => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Plant" required><input value={form.plant} required maxLength={80} onChange={e => set('plant', e.target.value)} /></Field>
        <Field label="Production line" required><input value={form.line} required maxLength={60} onChange={e => set('line', e.target.value)} /></Field>
        <Field label="Location"><input value={form.location} maxLength={120} onChange={e => set('location', e.target.value)} /></Field>
        <Field label="Manufacturer"><input value={form.manufacturer} maxLength={120} onChange={e => set('manufacturer', e.target.value)} /></Field>
        <Field label="Model number"><input value={form.model_number} maxLength={80} onChange={e => set('model_number', e.target.value)} /></Field>
        <Field label="Installation date"><input type="date" value={form.installed_on} max={today()} onChange={e => set('installed_on', e.target.value)} /></Field>
        <Field label="Standard cycle time (s)" required><input type="number" min="0.1" step="any" required value={form.standard_cycle_s} onChange={e => set('standard_cycle_s', e.target.value)} /></Field>
        <Field label="Planned operating hours / day" required><input type="number" min="0.5" max="24" step="any" required value={form.planned_hours_per_day} onChange={e => set('planned_hours_per_day', e.target.value)} /></Field>
        <Field label="Criticality" required><select value={form.criticality} onChange={e => set('criticality', e.target.value)}>{options.criticality.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Data source" required hint={['Manual', 'CSV'].includes(form.data_source) ? 'People enter or import its readings' : `${form.data_source} sends its state automatically`}>
          <select value={form.data_source} onChange={e => set('data_source', e.target.value)}>{options.data_sources.map(s => <option key={s}>{s}</option>)}</select></Field>
        <Field label="PM interval (h)"><input type="number" min="1" step="any" value={form.pm_interval_hours} onChange={e => set('pm_interval_hours', e.target.value)} /></Field>
        <Field label="Last maintenance date"><input type="date" value={form.last_maintenance_at} max={today()} onChange={e => set('last_maintenance_at', e.target.value)} /></Field>
        <Field label="Next statutory inspection"><input type="date" value={form.next_inspection_due} onChange={e => set('next_inspection_due', e.target.value)} /></Field>
        <label className="hub-check"><input type="checkbox" checked={form.critical} onChange={e => set('critical', e.target.checked)} /> Safety-critical machine</label>
        <label className="hub-check"><input type="checkbox" checked={form.sole_constraint} onChange={e => set('sole_constraint', e.target.checked)} /> Sole production constraint</label>
        <div className="hub-field-wide">
          <span className="hub-field-title">Sensor tags fitted and approved limits</span>
          <div className="hub-sensor-grid">{options.sensors.map(({ tag, unit }) => {
            const on = form.sensors.includes(tag);
            return <div key={tag} className={`hub-sensor-pick ${on ? 'hub-on' : ''}`}>
              <label className="hub-check"><input type="checkbox" checked={on} onChange={() => toggleSensor(tag)} /> {tag} ({unit})</label>
              {on && <div className="hub-limit-pair">
                <input type="number" step="any" aria-label={`${tag} minimum`} placeholder="min" value={form.thresholds[tag]?.min ?? ''} onChange={e => setLimit(tag, 'min', e.target.value)} />
                <input type="number" step="any" aria-label={`${tag} maximum`} placeholder="max" value={form.thresholds[tag]?.max ?? ''} onChange={e => setLimit(tag, 'max', e.target.value)} />
              </div>}
            </div>;
          })}</div>
          <small>Tick only sensors that are physically fitted. Values for other sensors are refused.</small>
        </div>
        <Field label="Notes" wide><input value={form.notes} maxLength={2000} onChange={e => set('notes', e.target.value)} /></Field>
        <FormError error={error} />
        <div className="hub-field-wide hub-actions">
          <button className="ag07-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? `Save ${machine.id}` : 'Add machine'}</button>
          <button type="button" className="ag07-button" onClick={onClose}>Cancel</button>
        </div>
      </fieldset>
    </form>
  </Drawer>;
}

function ThresholdsDrawer({ machineId, onClose, onSaved }) {
  const { can } = useHub();
  const resource = useResource(`/machines/${machineId}/thresholds`, { live: false });
  const [form, setForm] = useState(null);
  const { submit, busy, error } = useSubmit();
  const fromView = d => ({
    limits: Object.fromEntries(d.sensors.map(t => [t, { min: d.sensor_limits?.[t]?.min ?? '', max: d.sensor_limits?.[t]?.max ?? '' }])),
    rules: Object.fromEntries(Object.entries(d.rules).map(([k, r]) => [k, r.machine ?? ''])),
    risk: { medium: d.risk_levels.machine?.medium ?? '', high: d.risk_levels.machine?.high ?? '', critical: d.risk_levels.machine?.critical ?? '' },
    reason: '',
  });
  useEffect(() => { if (resource.data && !form) setForm(fromView(resource.data)); }, [resource.data, form]); // eslint-disable-line react-hooks/exhaustive-deps
  const editable = can('threshold.edit');
  const save = async event => {
    event.preventDefault();
    const riskSet = Object.values(form.risk).some(v => v !== '');
    const body = {
      sensor_limits: Object.fromEntries(Object.entries(form.limits).map(([t, l]) => [t, clean({ min: num(l.min), max: num(l.max) })]).filter(([, l]) => Object.keys(l).length)),
      rules: Object.fromEntries(Object.entries(form.rules).map(([k, v]) => [k, v === '' ? null : Number(v)])),
      risk_levels: riskSet ? { medium: Number(form.risk.medium), high: Number(form.risk.high), critical: Number(form.risk.critical) } : null,
      reason: form.reason.trim(),
    };
    const r = await submit('PUT', `/machines/${machineId}/thresholds`, body, x => (x.changed.length ? `Thresholds saved — Maintenance Agent uses them from its next check` : 'Nothing changed'));
    if (r) { setForm(fromView(r)); resource.reload(); onSaved?.(); }
  };
  return <Drawer title={`Configure thresholds · ${machineId}`} sub="Machine-specific limits. Empty = use the plant-wide setting. Every change is kept in the history." onClose={onClose}>
    <Loading resource={resource}>{d => form && <>
      <form className="hub-form" onSubmit={save}>
        <fieldset disabled={busy || !editable}>
          {!editable && <p className="hub-field-wide ag07-note">Only Administrators and Maintenance Supervisors can change thresholds.</p>}
          <div className="hub-field-wide"><span className="hub-field-title">Sensor limits (only sensors configured on {machineId})</span>
            {d.sensors.length ? <div className="hub-sensor-grid">{d.sensors.map(t => <div key={t} className="hub-sensor-pick hub-on"><span>{t} ({d.units[t]})</span>
              <div className="hub-limit-pair">
                <input type="number" step="any" aria-label={`${t} minimum`} placeholder="min" value={form.limits[t].min} onChange={e => setForm(f => ({ ...f, limits: { ...f.limits, [t]: { ...f.limits[t], min: e.target.value } } }))} />
                <input type="number" step="any" aria-label={`${t} maximum`} placeholder="max" value={form.limits[t].max} onChange={e => setForm(f => ({ ...f, limits: { ...f.limits, [t]: { ...f.limits[t], max: e.target.value } } }))} />
              </div></div>)}</div> : <p className="ag07-note">No sensors configured, so no sensor thresholds can be set.</p>}
          </div>
          {Object.entries(d.rules).map(([key, r]) => <Field key={key} label={r.label} hint={r.plant_default != null ? `Plant-wide: ${r.plant_default}` : 'Off unless set here'}>
            <input type="number" step="any" value={form.rules[key]} placeholder={r.plant_default != null ? String(r.plant_default) : 'off'} onChange={e => setForm(f => ({ ...f, rules: { ...f.rules, [key]: e.target.value } }))} />
          </Field>)}
          <div className="hub-field-wide"><span className="hub-field-title">Predictive risk thresholds (score 1–100)</span>
            <div className="hub-sensor-grid">{['medium', 'high', 'critical'].map(level => <Field key={level} label={level} hint={`Plant-wide: ${d.risk_levels.plant_default?.[level] ?? '—'}`}>
              <input type="number" min="1" max="100" step="any" value={form.risk[level]} placeholder={String(d.risk_levels.plant_default?.[level] ?? '')}
                onChange={e => setForm(f => ({ ...f, risk: { ...f.risk, [level]: e.target.value } }))} /></Field>)}</div></div>
          <Field label="Reason for the change" wide required><input value={form.reason} minLength={3} maxLength={500} required onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="e.g. OEM service bulletin 12/2026" /></Field>
          <FormError error={error} />
          {editable && <div className="hub-field-wide hub-actions"><button className="ag07-primary" type="submit" disabled={busy || form.reason.trim().length < 3}>{busy ? 'Saving…' : 'Save thresholds'}</button></div>}
        </fieldset>
      </form>
      <Panel title="Change history"><Table columns={['Time', 'By', 'Reason', 'Changes']} rows={d.history.map(h => ({ id: h.id, cells: [fmt.time(h.created_at), `${h.changed_by} (${h.role || '—'})`, h.reason,
        <small>{Object.entries(h.changes).map(([k, v]) => `${k}: ${JSON.stringify(v.old)} → ${JSON.stringify(v.new)}`).join('; ')}</small>] }))} empty="No changes yet." /></Panel>
    </>}</Loading>
  </Drawer>;
}

function ReasonDrawer({ title, sub, action, onConfirm, onClose }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  return <Drawer title={title} sub={sub} onClose={onClose}>
    <form className="hub-form" onSubmit={async e => { e.preventDefault(); setBusy(true); const ok = await onConfirm(reason.trim()); setBusy(false); if (ok) onClose(); }}>
      <fieldset disabled={busy}>
        <Field label="Reason" wide required><textarea value={reason} minLength={3} maxLength={500} required onChange={e => setReason(e.target.value)} /></Field>
        <div className="hub-field-wide hub-actions"><button className="ag07-primary" type="submit" disabled={busy || reason.trim().length < 3}>{busy ? 'Saving…' : action}</button>
          <button type="button" className="ag07-button" onClick={onClose}>Cancel</button></div>
      </fieldset>
    </form>
  </Drawer>;
}

export function MachineMaster() {
  const { can, send, toast } = useHub();
  const [q, setQ] = useState('');
  const [showInactive, setShowInactive] = useState(true);
  const [drawer, setDrawer] = useState(null);
  const options = useOptions();
  const resource = useResource(`/machines?include_inactive=${showInactive}`);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (resource.data || []).filter(m => !needle || [m.id, m.name, m.machine_type, m.plant, m.line, m.location, m.manufacturer].join(' ').toLowerCase().includes(needle));
  }, [resource.data, q]);
  const manage = can('machine.manage');
  const status = async (machine, action, reason) => {
    try {
      await send(`/machines/${machine.id}/${action}`, { method: 'POST', body: { reason } });
      toast(`${machine.id} ${action}d`);
      resource.reload();
      return true;
    } catch (error) { toast(error.message, true); return false; }
  };
  return <Panel title="Machine master" sub="Add, edit and deactivate machines · sensor tags · data source · Maintenance Agent thresholds"
    action={<div className="hub-actions">
      <input type="search" aria-label="Search machines" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />
      <label className="hub-check"><input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} /> Show deactivated</label>
      {manage && <button className="ag07-primary" disabled={!options.data} onClick={() => setDrawer({ kind: 'form' })}>Add machine</button>}
    </div>}>
    <Loading resource={resource}>{() => <Table columns={['Machine', 'Type', 'Plant / line', 'Data source', 'Criticality', 'Sensors', 'Std cycle', 'PM interval', 'State', 'Status', '']}
      rows={rows.map(m => ({ id: m.id, cells: [<span><strong>{m.id}</strong><br /><small>{m.name}</small></span>, m.machine_type, `${m.plant || '—'} · ${m.line || '—'}`,
        <SourceBadge source={m.data_source_label} />, <span>{m.criticality}{m.critical ? ' · safety-critical' : ''}{m.sole_constraint ? ' · sole constraint' : ''}</span>,
        m.sensors.join(', ') || <span className="hub-na">none</span>, `${m.standard_cycle_s} s`, m.pm_interval_hours ? `${m.pm_interval_hours} h` : '—',
        <span><State value={m.state} /><br /><small>{m.last_data_at ? fmt.time(m.last_data_at) : 'no data yet'}</small></span>,
        m.active ? <Badge tone="success">Active</Badge> : <span><Badge tone="warning">Deactivated</Badge><br /><small>{m.deactivated_reason}</small></span>,
        <div className="hub-actions">
          {manage && <button className="ag07-button" disabled={!options.data} onClick={() => setDrawer({ kind: 'form', machine: m })}>Edit</button>}
          <button className="ag07-button" onClick={() => setDrawer({ kind: 'thresholds', machine: m })}>{can('threshold.edit') ? 'Configure thresholds' : 'Thresholds'}</button>
          {manage && (m.active ? <button className="ag07-button" onClick={() => setDrawer({ kind: 'deactivate', machine: m })}>Deactivate</button>
            : <button className="ag07-button" onClick={() => setDrawer({ kind: 'activate', machine: m })}>Activate</button>)}
        </div>] }))} empty={q ? 'No machine matches the search.' : 'No machines yet.'} />}</Loading>
    {drawer?.kind === 'form' && options.data && <MachineFormDrawer machine={drawer.machine} options={options.data} onClose={() => setDrawer(null)} onSaved={resource.reload} />}
    {drawer?.kind === 'thresholds' && <ThresholdsDrawer machineId={drawer.machine.id} onClose={() => setDrawer(null)} onSaved={resource.reload} />}
    {(drawer?.kind === 'deactivate' || drawer?.kind === 'activate') && <ReasonDrawer
      title={`${drawer.kind === 'deactivate' ? 'Deactivate' : 'Activate'} ${drawer.machine.id}`}
      sub={drawer.kind === 'deactivate' ? 'History is kept. Maintenance Agent stops monitoring it and no new data is accepted. Refused while a ticket is open.' : 'Maintenance Agent monitors it again and data is accepted.'}
      action={drawer.kind === 'deactivate' ? 'Deactivate' : 'Activate'} onClose={() => setDrawer(null)}
      onConfirm={reason => status(drawer.machine, drawer.kind, reason)} />}
  </Panel>;
}

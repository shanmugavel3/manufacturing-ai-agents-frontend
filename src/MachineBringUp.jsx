/* OT AI - Machine Bring-Up & Commissioning agent (MACHINE_BRINGUP).
   Guides a machine through 7 stages from "powered on" to "released to production". */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LineChart, Line, AreaChart, Area, ResponsiveContainer, ReferenceArea, ReferenceLine, XAxis, YAxis, Tooltip } from 'recharts';
import {
  Factory, Cable, ListChecks, Activity, SlidersHorizontal, ScanSearch, ShieldCheck, Bot, CheckCircle2,
  AlertTriangle, X, Check, LoaderCircle, RotateCcw, Play, Sparkles, Wrench, User, History, FileText,
  TriangleAlert, Lock, Radio, Plus, Clock3, ChevronLeft, ChevronRight
} from 'lucide-react';

const STAGE_ICONS = { 1: Factory, 2: Cable, 3: ListChecks, 4: Activity, 5: SlidersHorizontal, 6: ScanSearch, 7: ShieldCheck };
const STATUS_TEXT = { IN_PROGRESS: 'Commissioning', RELEASED: 'Released', CANCELLED: 'Cancelled' };
const fmtTs = s => (s ? s.slice(0, 16).replace('T', ' ') : '');
const readName = () => { try { return localStorage.getItem('bu-by') || ''; } catch { return ''; } };

export default function MachineBringUp({ api, machineIdHint, compareImages, loadImage, onOpenInspection }) {
  const libBase = `${import.meta.env.BASE_URL || '/'}inspection-samples/`;
  const [machines, setMachines] = useState([]);
  const [reasons, setReasons] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedId, setSelectedId] = useState(machineIdHint || null);
  const [run, setRun] = useState(null);
  const [viewStage, setViewStage] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [by, setBy] = useState(readName);
  const [users, setUsers] = useState([]);
  const [newRun, setNewRun] = useState(false);
  const [form, setForm] = useState({ reason: '', recipe: '', notes: '' });

  useEffect(() => { try { localStorage.setItem('bu-by', by); } catch { /* ignore */ } }, [by]);
  useEffect(() => { if (machineIdHint) setSelectedId(machineIdHint); }, [machineIdHint]);

  const loadMachines = useCallback(async () => {
    try {
      const [m, s] = await Promise.all([fetch(`${api}/bringup/machines`).then(r => r.json()), fetch(`${api}/bringup/summary`).then(r => r.json())]);
      setMachines(m.machines || []);
      setReasons(m.reasons || []);
      setUsers(m.users || []);
      if (m.users?.length) setBy(cur => (m.users.some(u => u.name === cur) ? cur : ''));
      setSummary(s);
      setSelectedId(cur => cur || (m.machines.find(x => x.latest_run?.status === 'IN_PROGRESS') || m.machines[0])?.id);
    } catch (e) { setErr('Could not load machines: ' + e.message); }
  }, [api]);
  useEffect(() => { loadMachines(); }, [loadMachines]);

  const machine = machines.find(m => m.id === selectedId);
  const me = users.find(u => u.name === by) || null;
  const latest = machine?.latest_run;

  useEffect(() => {
    setErr(''); setNewRun(false);
    if (!latest || latest.status === 'CANCELLED') { setRun(null); return; }
    let live = true;
    fetch(`${api}/bringup/runs/${latest.run_id}`).then(r => r.json()).then(d => { if (live) { setRun(d); setViewStage(d.stage); } });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, latest?.run_id, latest?.status === 'CANCELLED']);

  useEffect(() => { if (machine) setForm(f => ({ ...f, recipe: machine.recipe, reason: f.reason || reasons[0] || '' })); }, [machine?.id, reasons]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = useCallback(async (body, label = body.action) => {
    if (!run) return null;
    setBusy(label); setErr('');
    try {
      const r = await fetch(`${api}/bringup/runs/${run.run_id}/action`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ by, ...body }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.detail || 'Action failed');
      setRun(d);
      if (body.action === 'complete_stage' || body.action === 'release') { setViewStage(d.stage); loadMachines(); }
      return d;
    } catch (e) { setErr(e.message); return null; } finally { setBusy(''); }
  }, [api, run, by, loadMachines]);

  const start = async () => {
    setBusy('create'); setErr('');
    try {
      const r = await fetch(`${api}/bringup/runs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ machine_id: selectedId, reason: form.reason, requested_by: by, recipe: form.recipe, notes: form.notes }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.detail || 'Could not start');
      setRun(d); setViewStage(d.stage); setNewRun(false); loadMachines();
    } catch (e) { setErr(e.message); } finally { setBusy(''); }
  };

  // ---- first-article visual inspection reuses the vision comparison engine
  const [faiImgs, setFaiImgs] = useState({});
  const faiBusy = useRef(new Set());
  const fai = run?.fai_runs?.[run.fai_runs.length - 1];
  useEffect(() => {
    if (!fai || !run || run.status !== 'IN_PROGRESS') return;
    const todo = fai.articles.filter(a => a.verdict == null && !faiBusy.current.has(a.serial));
    if (!todo.length) return;
    todo.forEach(a => faiBusy.current.add(a.serial));
    (async () => {
      try {
        const ref = await loadImage(`${libBase}${run.machine.reference}_golden.png`);
        const results = [];
        for (const a of todo) {
          const img = await loadImage(`${libBase}${a.image}`);
          const res = compareImages(ref, img, 60, 4);
          const top = res.regions[0];
          setFaiImgs(m => ({ ...m, [a.serial]: res.annotatedUrl }));
          results.push({ no: a.no, verdict: res.verdict, similarity: Number(res.similarity.toFixed(1)), regions: res.regions.length,
            top_defect: top ? `${top.type} (${String(top.severity).toLowerCase()})` : null });
        }
        await act({ action: 'fai_visual', results }, 'fai_visual');
      } catch (e) { setErr('Visual inspection failed: ' + e.message); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fai?.attempt, run?.run_id]);

  const vs = viewStage || run?.stage;
  const isCurrent = run && run.status === 'IN_PROGRESS' && vs === run.stage;
  const ag = run?.agent;
  const stageGap = !run ? '' : run.stage === 4 && !run.dryruns?.length ? 'Run the dry run first.'
    : run.stage === 6 && run.fai_status !== 'PASS' ? (run.fai_status === 'FAIL' ? 'First articles failed - fix and re-run.' : 'Run the first articles first.') : '';
  const canComplete = !ag?.blocking?.length && !stageGap;
  const kpis = [
    { icon: Wrench, label: 'In commissioning', value: summary?.in_commissioning ?? '—', sub: 'Machines being brought up' },
    { icon: TriangleAlert, label: 'Blocked', value: summary?.blocked ?? '—', sub: 'Waiting on a fix or a check' },
    { icon: Radio, label: 'Early-life watch', value: summary?.early_life_watch ?? '—', sub: 'Released in the last 72 h' },
    { icon: ShieldCheck, label: 'Released', value: summary?.released_total ?? '—', sub: 'Bring-ups signed off' },
  ];

  return (
    <div className="qo bu">
      <section className="sfx-kpis bu-kpis" aria-label="Bring-up summary">
        {kpis.map(c => {
          const Icon = c.icon;
          return (
            <div className="sfx-kpi" key={c.label}>
              <div className="sfx-kpi-head"><span className="sfx-kpi-icon"><Icon size={16} /></span><span className="sfx-kpi-label">{c.label}</span></div>
              <div className="sfx-kpi-val">{c.value}</div>
              <div className="sfx-kpi-sub">{c.sub}</div>
            </div>
          );
        })}
      </section>

      <section className="qo-card bu-machines">
        <header className="bu-row-head">
          <div>
            <h2>Machines</h2>
            <p>Select a machine to commission it after installation, relocation, repair or changeover.</p>
          </div>
          <label className={`bu-name ${by ? 'is-set' : ''}`}>
            <User size={14} />
            <select value={by} onChange={e => setBy(e.target.value)} aria-label="Acting as">
              <option value="">Select user (for checks and sign-off)…</option>
              {[...new Set(users.map(u => u.dept))].map(d => (
                <optgroup key={d} label={d}>
                  {users.filter(u => u.dept === d).map(u => <option key={u.name} value={u.name}>{u.name} - {u.role}</option>)}
                </optgroup>
              ))}
            </select>
            {me && <span className={`bu-role is-${me.signs || 'none'}`}>{me.signs ? `Signs: ${me.signs}` : 'No sign-off'}</span>}
          </label>
        </header>
        <div className="bu-mlist" role="tablist" aria-label="Machines">
          {machines.map(m => {
            const lr = m.latest_run;
            const st = lr?.status === 'IN_PROGRESS' ? (lr.blocked ? 'is-blocked' : 'is-comm') : lr?.status === 'RELEASED' ? 'is-rel' : '';
            return (
              <button key={m.id} type="button" role="tab" aria-selected={selectedId === m.id} className={`bu-m ${selectedId === m.id ? 'is-on' : ''} ${st}`} onClick={() => setSelectedId(m.id)}>
                <img src={`${libBase}${({ CNC: 'midframe', IMM: m.part.includes('lens') ? 'lens' : 'backcover', AOI: 'pcb', TST: 'antenna' })[m.type]}_golden.png`} alt="" />
                <span className="bu-m-txt">
                  <b>{m.name}</b>
                  <small>{m.type_label} · {m.part}</small>
                  <i>{lr ? (lr.status === 'IN_PROGRESS' ? `Stage ${lr.stage}/7 · ${lr.stage_label}` : `${STATUS_TEXT[lr.status]} ${fmtTs(lr.released_at || lr.created_at).slice(0, 10)}`) : 'In production'}</i>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {err && <div className="bu-err" role="alert"><AlertTriangle size={15} /> <span>{err}</span><button type="button" onClick={() => setErr('')} aria-label="Dismiss"><X size={14} /></button></div>}

      {machine && (!run || newRun) && (
        <RegisterPanel machine={machine} reasons={reasons} form={form} setForm={setForm} by={by} busy={busy === 'create'} onStart={start} onCancel={run ? () => setNewRun(false) : null} />
      )}

      {run && !newRun && (
        <>
          <section className="qo-card bu-head">
            <div className="bu-head-id">
              <span className="bu-head-ico"><Wrench size={18} /></span>
              <div>
                <h2>{run.machine.name} bring-up <small>{run.run_id}</small></h2>
                <p>{run.reason} · {run.machine.part} · recipe {run.register.recipe} · requested by {run.register.requested_by} on {fmtTs(run.created_at)} UTC</p>
              </div>
              <span className={`bu-status is-${run.status.toLowerCase()}`}>{STATUS_TEXT[run.status]}</span>
              {run.status === 'IN_PROGRESS' ? (
                <button type="button" className="bu-btn is-ghost" onClick={() => { const note = window.prompt('Reason for cancelling this bring-up?'); if (note !== null) act({ action: 'cancel', note }).then(loadMachines); }}>Cancel bring-up</button>
              ) : (
                <button type="button" className="bu-btn is-ghost" onClick={() => setNewRun(true)}><Plus size={14} /> New bring-up</button>
              )}
            </div>
            <ol className="bu-steps">
              {run.stages.map(s => {
                const Icon = STAGE_ICONS[s.no];
                const clickable = s.state !== 'todo' || s.no === 1;
                return (
                  <li key={s.no} className={`is-${s.state} ${vs === s.no ? 'is-view' : ''}`}>
                    <button type="button" disabled={!clickable} onClick={() => setViewStage(s.no)} aria-current={vs === s.no ? 'step' : undefined}>
                      <span className="bu-step-dot">{s.state === 'done' ? <Check size={14} /> : <Icon size={14} />}</span>
                      <span className="bu-step-txt"><small>Stage {s.no}</small><b>{s.label}</b></span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="bu-grid">
            <section className="qo-card bu-work">
              {vs === 1 && <RegisterSummary run={run} />}
              {vs === 2 && <SignalsStage run={run} act={act} busy={busy} editable={isCurrent} />}
              {vs === 3 && <ChecklistStage run={run} act={act} busy={busy} editable={isCurrent} by={by} />}
              {vs === 4 && <DryRunStage run={run} act={act} busy={busy} editable={isCurrent} />}
              {vs === 5 && <BaselineStage run={run} act={act} busy={busy} editable={isCurrent} />}
              {vs === 6 && <FaiStage run={run} act={act} busy={busy} editable={isCurrent} imgs={faiImgs} libBase={libBase} onOpenInspection={onOpenInspection} />}
              {vs === 7 && <ReleaseStage run={run} act={act} busy={busy} by={by} me={me} users={users} api={api} setRun={setRun} />}

              <footer className="bu-work-foot">
                <button type="button" className="bu-btn is-ghost" disabled={vs <= 1} onClick={() => setViewStage(vs - 1)}>
                  <ChevronLeft size={14} /> {vs > 1 ? `Stage ${vs - 1}` : 'Previous'}
                </button>
                <span className={`bu-foot-msg ${isCurrent && !canComplete ? 'is-warn' : ''}`}>
                  {isCurrent && run.stage < 7 && vs > 1
                    ? (ag?.blocking?.length ? `${ag.blocking.length} item(s) must be resolved before this stage can be completed.` : stageGap || 'Nothing blocking - this stage can be completed.')
                    : isCurrent ? 'Current stage.' : vs < run.stage || run.status === 'RELEASED' ? 'Completed stage - shown read-only.' : 'This stage opens when the earlier stages are complete.'}
                </span>
                {isCurrent && run.stage < 7 && vs > 1 ? (
                  <button type="button" className="bu-btn" disabled={!!busy || !canComplete} onClick={() => act({ action: 'complete_stage' }, 'complete')}>
                    {busy === 'complete' ? <LoaderCircle size={14} className="spin" /> : <CheckCircle2 size={14} />} Complete stage {run.stage}
                  </button>
                ) : (
                  <button type="button" className="bu-btn is-ghost" disabled={vs >= 7 || run.stages.find(s => s.no === vs + 1)?.state === 'todo'} onClick={() => setViewStage(vs + 1)}>
                    {vs < 7 ? `Stage ${vs + 1}` : 'Next'} <ChevronRight size={14} />
                  </button>
                )}
              </footer>
            </section>

            <aside className="bu-side">
              <AgentPanel ag={ag} stageNo={run.stage} stageLabel={run.stages.find(s => s.no === run.stage)?.label} />
              <section className="qo-card bu-log">
                <h3><History size={14} /> Activity log</h3>
                <ul>
                  {(run.log || []).slice(0, 7).map((l, i) => (
                    <li key={i}><time>{fmtTs(l.ts).slice(5)}</time><span>{l.event}</span><em>{l.by}</em></li>
                  ))}
                </ul>
              </section>
            </aside>
          </div>

          <section className="qo-card bu-gate" aria-label="Release gate">
            <span className="bu-gate-title"><Lock size={14} /> Release gate</span>
            <div className="bu-gate-list">
              {run.gate_criteria.map(c => (
                <span key={c.id} className={`bu-chip ${c.ok ? 'is-ok' : 'is-no'}`} title={c.label}>
                  {c.ok ? <Check size={12} /> : <X size={12} />} {c.label.replace(/ \(.*\)$/, '')} <b>{c.value}</b>
                </span>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function RegisterPanel({ machine, reasons, form, setForm, by, busy, onStart, onCancel }) {
  return (
    <section className="qo-card bu-reg">
      <header className="bu-row-head">
        <div>
          <h2><Factory size={16} /> Stage 1 · Register {machine.name} for bring-up</h2>
          <p>The agent pre-fills the part, recipe and OT connection{machine.sister ? ` from sister machine ${machine.sister}` : ' from the approved recipe'}. Starting the bring-up connects to the machine and discovers its signals.</p>
        </div>
      </header>
      <div className="bu-reg-grid">
        <dl className="bu-facts">
          <div><dt>Machine</dt><dd>{machine.name} · {machine.type_label}</dd></div>
          <div><dt>Line</dt><dd>{machine.line}</dd></div>
          <div><dt>Part it will run</dt><dd>{machine.part}</dd></div>
          <div><dt>OT connection</dt><dd>{machine.protocol}</dd></div>
          <div><dt>Sister machine</dt><dd>{machine.sister || '— (uses golden recipe)'}</dd></div>
        </dl>
        <div className="bu-form">
          <label>Reason for bring-up
            <select value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}>
              {reasons.map(r => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label>Recipe
            <input value={form.recipe} onChange={e => setForm(f => ({ ...f, recipe: e.target.value }))} />
          </label>
          <label className="is-wide">Notes
            <input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="e.g. spindle bearing replaced, mould M-114 installed" />
          </label>
          <div className="bu-form-foot is-wide">
            {!by && <span className="bu-hint"><User size={13} /> Select a user at the top first.</span>}
            {onCancel && <button type="button" className="bu-btn is-ghost" onClick={onCancel}>Back</button>}
            <button type="button" className="bu-btn" disabled={busy || !by || !form.reason} onClick={onStart}>
              {busy ? <LoaderCircle size={14} className="spin" /> : <Play size={14} />} Start bring-up
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function RegisterSummary({ run }) {
  const r = run.register;
  const m = run.machine;
  const tags = run.signals?.tags?.length || 0;
  return (
    <>
      <StageHead run={run} no={1} title="Register machine" sub="The machine is identified, linked to the part and recipe it will run, and connected to the OT gateway." />
      <Stats items={[
        { label: 'Machine', value: m.name, sub: m.type_label },
        { label: 'Reason', value: run.reason, sub: `Requested by ${r.requested_by}` },
        { label: 'Pre-filled from', value: m.sister || 'Golden recipe', sub: r.prefilled_from },
        { label: 'OT tags discovered', value: tags, sub: m.protocol, tone: 'ok' },
      ]} />
      <AgentDid items={[
        `Pre-filled the part, recipe and connection settings from ${r.prefilled_from}.`,
        `Connected to the machine over ${m.protocol} (read-only subscription).`,
        `Discovered ${tags} PLC tags and passed them to stage 2 for mapping.`,
      ]} />
      <div className="bu-cols">
        <div>
          <h4 className="bu-sub">Machine &amp; connection</h4>
          <dl className="bu-facts">
            <div><dt>Machine</dt><dd>{m.name} · {m.type_label}</dd></div>
            <div><dt>Line</dt><dd>{m.line}</dd></div>
            <div><dt>Sister machine</dt><dd>{m.sister || '— (uses golden recipe)'}</dd></div>
            <div><dt>Protocol</dt><dd>{m.protocol}</dd></div>
            <div><dt>Endpoint</dt><dd><code>{m.endpoint}</code></dd></div>
          </dl>
        </div>
        <div>
          <h4 className="bu-sub">Bring-up request</h4>
          <dl className="bu-facts">
            <div><dt>Part</dt><dd>{r.part}</dd></div>
            <div><dt>Recipe</dt><dd>{r.recipe}</dd></div>
            <div><dt>Reason</dt><dd>{run.reason}</dd></div>
            <div><dt>Requested by</dt><dd>{r.requested_by} · {fmtTs(run.created_at)} UTC</dd></div>
            <div><dt>Notes</dt><dd>{r.notes || '—'}</dd></div>
          </dl>
        </div>
      </div>
    </>
  );
}

const STAGE_DONE_EVT = n => (n === 1 ? 'Bring-up registered' : n === 7 ? 'Released to production' : `Stage ${n} complete`);

function StageHead({ run, no, title, sub, children }) {
  const Icon = STAGE_ICONS[no];
  const st = run.stages.find(s => s.no === no)?.state;
  const ev = (run.log || []).find(l => l.event.startsWith(STAGE_DONE_EVT(no)));
  const blocked = st === 'current' && run.agent?.blocking?.length > 0;
  return (
    <header className="bu-stage-head">
      <span className="bu-stage-ico"><Icon size={18} /></span>
      <div>
        <small className="bu-stage-no">Stage {no} of 7</small>
        <h3>{title}</h3>
        {sub && <p>{sub}</p>}
      </div>
      <div className="bu-stage-actions">
        {children}
        <span className={`bu-stage-state is-${blocked ? 'blocked' : st}`}>
          {st === 'done' ? <><CheckCircle2 size={13} /> Completed{ev ? ` · ${ev.by} · ${fmtTs(ev.ts).slice(5)}` : ''}</>
            : st === 'current' ? (blocked ? <><AlertTriangle size={13} /> Blocked</> : <><Clock3 size={13} /> In progress</>)
            : 'Not started'}
        </span>
      </div>
    </header>
  );
}

function Stats({ items }) {
  return (
    <div className="bu-stats">
      {items.map(s => (
        <div key={s.label} className={`bu-stat ${s.tone ? `is-${s.tone}` : ''}`}>
          <small>{s.label}</small>
          <b>{s.value}</b>
          {s.sub && <span>{s.sub}</span>}
        </div>
      ))}
    </div>
  );
}

function AgentDid({ items }) {
  const list = items.filter(Boolean);
  if (!list.length) return null;
  return (
    <div className="bu-did">
      <span className="bu-did-title"><Bot size={14} /> What the agent did</span>
      <ul>{list.map((x, i) => <li key={i}>{x}</li>)}</ul>
    </div>
  );
}

function SignalsStage({ run, act, busy, editable }) {
  const s = run.signals;
  const exp = s.expected;
  const mapped = new Set(s.tags.map(t => t.mapped_to).filter(Boolean));
  const auto = s.tags.filter(t => t.status === 'auto-mapped').length;
  const open = s.tags.filter(t => !t.mapped_to && t.status !== 'ignored').length;
  const covered = exp.filter(x => mapped.has(x.name)).length;
  return (
    <>
      <StageHead run={run} no={2} title="Connect OT signals" sub={`${s.protocol} · ${s.endpoint} · read-only subscription, connected ${fmtTs(s.connected_at)} UTC.`}>
        {editable && <button type="button" className="bu-btn is-ghost" disabled={!!busy} onClick={() => act({ action: 'reconnect' })}><RotateCcw size={14} /> Re-discover tags</button>}
      </StageHead>
      <Stats items={[
        { label: 'Tags discovered', value: s.tags.length, sub: s.protocol },
        { label: 'Auto-mapped', value: auto, sub: 'by the agent from tag names' },
        { label: 'Expected signals', value: `${covered}/${exp.length}`, sub: 'covered', tone: covered === exp.length ? 'ok' : 'warn' },
        { label: 'Needs a person', value: open, sub: open ? 'map or ignore' : 'all resolved', tone: open ? 'warn' : 'ok' },
      ]} />
      <AgentDid items={[
        <>Read each PLC tag name (for example <code>CLNT_TMP_PV</code>) and mapped {auto} of {s.tags.length} tags to standard signals with a confidence score.</>,
        s.tags.some(t => t.status === 'unknown' || t.status === 'ignored' || t.status === 'manual') && 'Flagged tags it could not place so a person maps or ignores them.',
        `Checked that every signal the dry run needs is covered (${covered}/${exp.length}).`,
      ]} />
      <h4 className="bu-sub">Tag mapping</h4>
      <div className="bu-table-wrap">
        <table className="bu-table">
          <thead><tr><th>PLC tag</th><th>Mapped to</th><th>Confidence</th><th>Status</th></tr></thead>
          <tbody>
            {s.tags.map(t => (
              <tr key={t.raw_tag} className={!t.mapped_to && t.status !== 'ignored' ? 'is-warn' : ''}>
                <td><code>{t.raw_tag}</code></td>
                <td>
                  <select disabled={!editable || !!busy} value={t.status === 'ignored' ? '__ignore__' : (t.mapped_to || '')}
                    onChange={e => act({ action: 'map_tag', raw_tag: t.raw_tag, mapped_to: e.target.value }, 'map')}>
                    <option value="" disabled>Choose signal…</option>
                    {exp.map(x => <option key={x.name} value={x.name}>{x.label} ({x.unit})</option>)}
                    <option value="__ignore__">Ignore this tag</option>
                  </select>
                </td>
                <td>{t.confidence ? `${Math.round(t.confidence * 100)}%` : '—'}</td>
                <td><span className={`bu-tag is-${t.status.replace(' ', '-')}`}>{t.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="bu-expected">
        <span>Expected signals</span>
        {exp.map(x => <i key={x.name} className={mapped.has(x.name) ? 'is-ok' : 'is-no'}>{mapped.has(x.name) ? <Check size={11} /> : <X size={11} />} {x.label}</i>)}
      </div>
    </>
  );
}

function ChecklistStage({ run, act, busy, editable, by }) {
  const groups = useMemo(() => {
    const g = {};
    run.checklist.forEach(i => { (g[i.category] = g[i.category] || []).push(i); });
    return Object.entries(g);
  }, [run.checklist]);
  const done = run.checklist.filter(i => i.status === 'ok' || i.status === 'na').length;
  const safety = run.checklist.filter(i => i.safety);
  const safetyDone = safety.filter(i => i.status === 'ok').length;
  const learned = run.checklist.filter(i => i.category === 'AI-learned').length;
  const failed = run.checklist.filter(i => i.status === 'fail').length;
  return (
    <>
      <StageHead run={run} no={3} title="Pre-start checklist" sub="Physical checks before the machine runs. Safety checks need a named person and cannot be skipped; the agent cannot tick them." />
      <Stats items={[
        { label: 'Checks done', value: `${done}/${run.checklist.length}`, tone: done === run.checklist.length ? 'ok' : 'warn' },
        { label: 'Safety checks', value: `${safetyDone}/${safety.length}`, sub: 'named person only', tone: safetyDone === safety.length ? 'ok' : 'warn' },
        { label: 'Learned from NCRs', value: learned, sub: 'added by the agent' },
        { label: 'Failed', value: failed, tone: failed ? 'bad' : 'ok' },
      ]} />
      <AgentDid items={[
        `Built the checklist for the ${run.machine.type_label}: general safety, utilities and machine-specific checks.`,
        learned > 0 && `Searched the last 90 days of NCRs for ${run.machine.part.toLowerCase()} and added ${learned} check(s) for the most frequent root causes.`,
        'Blocks the stage until every check is OK (or N/A where allowed) and records who confirmed each one.',
      ]} />
      {!by && editable && <p className="bu-hint"><User size={13} /> Select a user at the top to confirm checks.</p>}
      {groups.map(([cat, items]) => (
        <div key={cat} className="bu-cl-group">
          <h4 className={cat === 'Safety' ? 'is-safety' : cat === 'AI-learned' ? 'is-ai' : ''}>
            {cat === 'Safety' ? <ShieldCheck size={13} /> : cat === 'AI-learned' ? <Sparkles size={13} /> : <ListChecks size={13} />} {cat === 'AI-learned' ? 'Added by the agent from NCR history' : cat}
          </h4>
          <ul className="bu-cl">
            {items.map(i => (
              <li key={i.id} className={`is-${i.status}`}>
                <span className="bu-cl-txt">
                  {i.text}
                  {i.confirmed_by && <small>{i.status === 'fail' ? 'Failed' : i.status === 'na' ? 'Not applicable' : 'Confirmed'} by {i.confirmed_by} · {fmtTs(i.confirmed_at).slice(5)}</small>}
                </span>
                <span className="bu-cl-btns">
                  {[['ok', 'OK'], ['fail', 'Fail'], ...(i.safety ? [] : [['na', 'N/A']])].map(([k, l]) => (
                    <button key={k} type="button" className={`is-${k} ${i.status === k ? 'is-on' : ''}`} disabled={!editable || !by || !!busy}
                      onClick={() => act({ action: 'check', item_id: i.id, status: i.status === k ? 'pending' : k }, 'check')}>{l}</button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

function Spark({ sig }) {
  const data = sig.points.map((v, i) => ({ i, v }));
  const lo = Math.min(sig.low, sig.min), hi = Math.max(sig.high, sig.max);
  const pad = (hi - lo) * 0.12 || 1;
  const color = sig.status === 'OK' ? 'var(--green)' : sig.status === 'CRITICAL' ? 'var(--red)' : '#d97706';
  return (
    <div className={`bu-sig is-${sig.status.toLowerCase()}`}>
      <div className="bu-sig-head"><b>{sig.label}</b><span>{sig.mean} {sig.unit}</span></div>
      <div className="bu-sig-chart">
        <ResponsiveContainer width="100%" height={54}>
          <LineChart data={data} margin={{ top: 4, right: 2, bottom: 2, left: 2 }}>
            <YAxis hide domain={[lo - pad, hi + pad]} />
            <ReferenceArea y1={sig.low} y2={sig.high} fill="var(--green)" fillOpacity={0.09} stroke="none" />
            <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.6} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <small>Range {sig.low} – {sig.high} {sig.unit}{sig.status !== 'OK' ? ` · ${sig.status.toLowerCase()}` : ''}</small>
    </div>
  );
}

function DryRunStage({ run, act, busy, editable }) {
  const runs = run.dryruns || [];
  const [pick, setPick] = useState(null);
  const dr = runs.find(d => d.attempt === pick) || runs[runs.length - 1];
  const last = runs[runs.length - 1];
  const crit = last ? last.anomalies.filter(a => a.severity === 'CRITICAL').length : 0;
  return (
    <>
      <StageHead run={run} no={4} title="Dry-run signal check" sub="The machine runs without parts for 60 s while the agent watches every signal.">
        {editable && (
          <button type="button" className="bu-btn" disabled={!!busy} onClick={() => { setPick(null); act({ action: 'dryrun' }, 'dryrun'); }}>
            {busy === 'dryrun' ? <LoaderCircle size={14} className="spin" /> : <Play size={14} />} {runs.length ? 'Run again' : 'Start dry run'}
          </button>
        )}
      </StageHead>
      <Stats items={[
        { label: 'Dry runs', value: runs.length, sub: '60 s each' },
        { label: 'Signals checked', value: last ? last.signals.length : '—' },
        { label: 'Issues in last run', value: last ? last.anomalies.length : '—', sub: crit ? `${crit} critical` : undefined, tone: !last ? undefined : last.anomalies.length ? 'bad' : 'ok' },
        { label: 'Result', value: !last ? 'Not run' : last.anomalies.length ? 'Fix needed' : 'Clean', tone: !last ? undefined : last.anomalies.length ? 'bad' : 'ok' },
      ]} />
      <AgentDid items={[
        'Checked each signal for frozen sensors, values outside the allowed band, excessive noise and drift.',
        runs.length > 0 && runs.map(d => `Run ${d.attempt}: ${d.anomalies.length ? d.anomalies.map(a => `${a.label} ${a.type === 'high' ? 'above range' : a.type === 'low' ? 'below range' : a.type}`).join(', ') : 'all signals clean'}`).join(' · ') + '.',
        runs.some(d => d.anomalies.length) && 'Gave the likely cause and fix for each issue and blocked the stage until a clean run.',
      ]} />
      {!dr && <div className="bu-empty"><Activity size={22} /><p>No dry run yet.</p></div>}
      {dr && (
        <>
          <h4 className="bu-sub">Signals · run {dr.attempt}</h4>
          {runs.length > 1 && (
            <div className="bu-attempts">{runs.map(d => (
              <button key={d.attempt} type="button" className={d.attempt === dr.attempt ? 'is-on' : ''} onClick={() => setPick(d.attempt)}>
                Run {d.attempt} · {d.anomalies.length ? `${d.anomalies.length} issue(s)` : 'clean'}
              </button>
            ))}</div>
          )}
          <div className="bu-sigs">{dr.signals.map(s => <Spark key={s.name} sig={s} />)}</div>
          {dr.anomalies.length > 0 && (
            <ul className="bu-anoms">
              {dr.anomalies.map(a => (
                <li key={a.signal} className={`is-${a.severity.toLowerCase()}`}>
                  <b><AlertTriangle size={13} /> {a.label}: {a.type === 'high' ? 'above range' : a.type === 'low' ? 'below range' : a.type} <em>{a.severity}</em></b>
                  <span><strong>Likely cause:</strong> {a.likely_cause}</span>
                  <span><strong>Fix:</strong> {a.fix}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

function BaselineStage({ run, act, busy, editable }) {
  const [justify, setJustify] = useState({});
  const b = run.baseline;
  const drift = b.params.filter(p => p.status === 'DRIFT' || p.resolution);
  const openDrift = b.params.filter(p => p.status === 'DRIFT' && !p.resolution).length;
  const kept = b.params.filter(p => p.resolution === 'justified').length;
  return (
    <>
      <StageHead run={run} no={5} title="Parameter baseline" sub={`Recipe on the machine compared with ${b.source}.`} />
      <Stats items={[
        { label: 'Parameters compared', value: b.params.length },
        { label: 'In tolerance', value: b.params.length - openDrift - kept, tone: 'ok' },
        { label: 'Drift found', value: drift.length, sub: openDrift ? `${openDrift} open` : 'all resolved', tone: openDrift ? 'warn' : drift.length ? undefined : 'ok' },
        { label: 'Deviations kept', value: kept, sub: kept ? 'with written reason' : undefined, tone: kept ? 'warn' : undefined },
      ]} />
      <AgentDid items={[
        `Compared ${b.params.length} recipe parameters on the machine with ${b.source} and their tolerances.`,
        drift.length > 0 && `Flagged ${drift.map(p => p.label).join(', ')} and explained the quality risk.`,
        kept > 0 && 'Carried the kept deviation forward so first-article results can be traced back to it.',
      ]} />
      <h4 className="bu-sub">Recipe parameters</h4>
      <p className="bu-note"><Lock size={13} /> The agent does not write to the PLC. Set the value on the machine HMI, then record it here, or keep the value with a written reason.</p>
      <div className="bu-table-wrap">
        <table className="bu-table">
          <thead><tr><th>Parameter</th><th>Golden</th><th>On machine</th><th>Tolerance</th><th>Status</th><th /></tr></thead>
          <tbody>
            {b.params.map(p => (
              <tr key={p.name} className={p.status === 'DRIFT' && !p.resolution ? 'is-warn' : ''}>
                <td><b>{p.label}</b></td>
                <td>{p.golden} {p.unit}</td>
                <td>{p.actual} {p.unit}{p.deviation_pct ? <small className="bu-dev"> ({p.deviation_pct > 0 ? '+' : ''}{p.deviation_pct}%)</small> : null}</td>
                <td>± {p.tolerance} {p.unit}</td>
                <td><span className={`bu-tag is-${p.resolution || p.status.toLowerCase()}`}>{p.resolution === 'justified' ? 'deviation kept' : p.resolution || p.status.toLowerCase()}</span>
                  {p.resolution && <small className="bu-by">{p.resolved_by}{p.note ? ` · ${p.note}` : ''}</small>}</td>
                <td className="bu-td-act">
                  {editable && p.status === 'DRIFT' && !p.resolution && (
                    justify[p.name] !== undefined ? (
                      <span className="bu-inline">
                        <input autoFocus placeholder="Reason for keeping it" value={justify[p.name]} onChange={e => setJustify(j => ({ ...j, [p.name]: e.target.value }))} />
                        <button type="button" className="bu-btn is-ghost" disabled={!justify[p.name] || !!busy} onClick={() => act({ action: 'baseline', param: p.name, resolution: 'justified', note: justify[p.name] })}>Save</button>
                      </span>
                    ) : (
                      <>
                        <button type="button" className="bu-btn" disabled={!!busy} onClick={() => act({ action: 'baseline', param: p.name, resolution: 'corrected' })}>Set to golden</button>
                        <button type="button" className="bu-btn is-ghost" onClick={() => setJustify(j => ({ ...j, [p.name]: '' }))}>Keep…</button>
                      </>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function FaiStage({ run, act, busy, editable, imgs, libBase, onOpenInspection }) {
  const f = run.fai_runs?.[run.fai_runs.length - 1];
  const d = f?.dimension;
  const pts = d ? d.values.map((v, i) => ({ i: i + 1, v })) : [];
  const status = run.fai_status;
  const vPass = f ? f.articles.filter(a => a.verdict === 'PASS').length : 0;
  const nFai = run.fai_runs?.length || 0;
  return (
    <>
      <StageHead run={run} no={6} title="First-article inspection" sub={`First ${run.gate.fai_samples} parts checked by the vision agent against the standard ${run.machine.part.toLowerCase()}; 30 parts measured for process capability.`}>
        {editable && !f && <button type="button" className="bu-btn" disabled={!!busy} onClick={() => act({ action: 'fai_start' }, 'fai')}><Play size={14} /> Run first articles</button>}
        {editable && status === 'FAIL' && (f.linked_deviation?.length
          ? <button type="button" className="bu-btn" disabled={!!busy} onClick={() => act({ action: 'fai_fix_rerun' }, 'fai')}><RotateCcw size={14} /> Correct deviation &amp; re-run</button>
          : <button type="button" className="bu-btn" disabled={!!busy} onClick={() => act({ action: 'fai_start' }, 'fai')}><RotateCcw size={14} /> Re-run first articles</button>)}
        {onOpenInspection && <button type="button" className="bu-btn is-ghost" onClick={() => onOpenInspection(run.machine_id)}><ScanSearch size={14} /> Open vision inspection</button>}
      </StageHead>
      <Stats items={[
        { label: 'Cpk', value: d ? d.cpk.toFixed(2) : '—', sub: `target ≥ ${run.gate.cpk_min}`, tone: !d ? undefined : d.cpk >= run.gate.cpk_min ? 'ok' : 'bad' },
        { label: 'Visual pass', value: f ? `${vPass}/${f.articles.length}` : '—', sub: 'vs standard part', tone: !f || status === 'VISUAL_PENDING' ? undefined : vPass === f.articles.length ? 'ok' : 'bad' },
        { label: 'Attempts', value: nFai },
        { label: 'Result', value: !f ? 'Not run' : status === 'PASS' ? 'Passed' : status === 'FAIL' ? 'Failed' : 'Inspecting', tone: status === 'PASS' ? 'ok' : status === 'FAIL' ? 'bad' : undefined },
      ]} />
      <AgentDid items={[
        `Compared ${run.gate.fai_samples} first parts with the standard ${run.machine.part.toLowerCase()} image using the vision inspection engine.`,
        d && `Measured ${d.label.toLowerCase()} on 30 parts: mean ${d.mean} ${d.unit}, σ ${d.sd}, Cpk ${d.cpk.toFixed(2)}.`,
        run.fai_runs?.some(x => x.linked_deviation?.length) && `Traced the earlier failure to the deviation kept at stage 5 (${run.fai_runs.find(x => x.linked_deviation?.length).linked_deviation.join(', ')}) and recommended correcting it.`,
      ]} />
      {!f && <div className="bu-empty"><ScanSearch size={22} /><p>First-article inspection not started.</p></div>}
      {f && (
        <>
          <h4 className="bu-sub">Process capability · run {f.attempt}</h4>
          <div className="bu-fai-top">
            <div className={`bu-cpk ${d.cpk >= run.gate.cpk_min ? 'is-ok' : 'is-no'}`}>
              <small>Cpk · {d.label}</small>
              <b>{d.cpk.toFixed(2)}</b>
              <span>mean {d.mean} {d.unit} · σ {d.sd} · spec {d.lsl}–{d.usl}</span>
              <em>Run {f.attempt} · {status === 'PASS' ? 'passed' : status === 'FAIL' ? 'failed' : 'inspecting…'}</em>
            </div>
            <div className="bu-cpk-chart">
              <ResponsiveContainer width="100%" height={150}>
                <LineChart data={pts} margin={{ top: 10, right: 58, bottom: 4, left: 4 }}>
                  <XAxis dataKey="i" tick={{ fontSize: 10 }} stroke="var(--muted)" />
                  <YAxis domain={[d.lsl - (d.usl - d.lsl) * 0.15, d.usl + (d.usl - d.lsl) * 0.15]} tick={{ fontSize: 10 }} width={52} stroke="var(--muted)" tickFormatter={v => Number(v.toFixed(3))} />
                  <Tooltip formatter={v => [`${v} ${d.unit}`, d.label]} labelFormatter={l => `Part ${l}`} />
                  <ReferenceLine y={d.usl} stroke="var(--red)" strokeDasharray="4 3" label={{ value: 'USL', position: 'right', fontSize: 10, fill: 'var(--red)' }} />
                  <ReferenceLine y={d.lsl} stroke="var(--red)" strokeDasharray="4 3" label={{ value: 'LSL', position: 'right', fontSize: 10, fill: 'var(--red)' }} />
                  <ReferenceLine y={d.nominal} stroke="var(--muted)" strokeDasharray="2 3" label={{ value: 'Nominal', position: 'right', fontSize: 10, fill: 'var(--muted)' }} />
                  <Line dataKey="v" stroke="var(--brand-purple)" strokeOpacity={0.35} dot={{ r: 2.5, fill: 'var(--brand-purple)' }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bu-arts">
            {f.articles.map(a => (
              <figure key={a.serial} className={`bu-art is-${(a.verdict || 'pending').toLowerCase()}`}>
                <img src={imgs[a.serial] || `${libBase}${a.image}`} alt={`First article ${a.no}`} />
                <figcaption>
                  <b>Part {a.no}</b>
                  <span>{a.serial}</span>
                  <i>{a.verdict ? (a.verdict === 'PASS' ? `Pass · ${a.similarity}% match` : `${a.verdict} · ${a.top_defect || `${a.regions} region(s)`}`) : <><LoaderCircle size={11} className="spin" /> inspecting</>}</i>
                </figcaption>
              </figure>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function ReleaseStage({ run, act, busy, by, me, users, api, setRun }) {
  const [aiBusy, setAiBusy] = useState(false);
  const [rep, setRep] = useState(run.report || null);
  useEffect(() => { setRep(run.report || null); }, [run.report]);
  const others = run.gate_criteria.filter(c => c.id !== 'signoff');
  const ready = others.every(c => c.ok);
  const so = run.signoff || {};
  const released = run.status === 'RELEASED';
  const genAi = async () => {
    setAiBusy(true);
    try {
      const r = await fetch(`${api}/bringup/runs/${run.run_id}/report/ai`, { method: 'POST' });
      const d = await r.json();
      if (r.ok) { setRep(d); setRun(x => ({ ...x, report: d })); }
    } finally { setAiBusy(false); }
  };
  const roleOf = n => users.find(u => u.name === n)?.role;
  const el = run.early_life;
  const passed = run.gate_criteria.filter(c => c.ok).length;
  const signs = ['maintenance', 'quality'].filter(r => so[r]).length;
  return (
    <>
      <StageHead run={run} no={7} title={released ? 'Released to production' : 'Release gate & sign-off'}
        sub={released ? `Released ${fmtTs(run.released_at)} UTC · early-life watch until ${fmtTs(run.watch_until)} UTC.` : 'All criteria must pass, then maintenance and quality sign off as two different people.'} />
      <Stats items={[
        { label: 'Gate criteria', value: `${passed}/${run.gate_criteria.length}`, sub: 'passed', tone: passed === run.gate_criteria.length ? 'ok' : 'warn' },
        { label: 'Sign-offs', value: `${signs}/2`, sub: 'maintenance + quality', tone: signs === 2 ? 'ok' : 'warn' },
        { label: 'Status', value: released ? 'Released' : ready ? 'Ready to sign' : 'On hold', tone: released ? 'ok' : ready ? undefined : 'warn' },
        { label: 'Early-life watch', value: released && el ? `${el.hours_elapsed} / 72 h` : '—', sub: released && el ? (el.alert ? 'scrap alert' : 'scrap normal') : 'starts at release', tone: released && el ? (el.alert ? 'bad' : 'ok') : undefined },
      ]} />
      <AgentDid items={[
        `Checked all ${run.gate_criteria.length} release criteria from the earlier stages.`,
        'Required two different people to sign (maintenance and quality); the same name cannot sign both.',
        released && 'Wrote the commissioning report and started a 72-hour early-life watch on scrap rate.',
      ]} />
      <h4 className="bu-sub">Release criteria</h4>
      <ul className="bu-crit">
        {run.gate_criteria.map(c => (
          <li key={c.id} className={c.ok ? 'is-ok' : 'is-no'}>{c.ok ? <CheckCircle2 size={15} /> : <X size={15} />}<span>{c.label}</span><b>{c.value}</b></li>
        ))}
      </ul>
      <h4 className="bu-sub">Sign-off</h4>
      {(
        <div className="bu-sign">
          {[['maintenance', 'Maintenance', Wrench], ['quality', 'Quality', ShieldCheck]].map(([role, label, Icon]) => (
            <div key={role} className={`bu-sign-box ${so[role] ? 'is-done' : ''}`}>
              <Icon size={16} />
              <div>
                <b>{label} sign-off</b>
                {so[role] ? <small>Signed by {so[role].by}{roleOf(so[role].by) ? ` (${roleOf(so[role].by)})` : ''} · {fmtTs(so[role].ts).slice(5)}</small>
                  : <small>{!ready ? 'Opens when the criteria above pass' : !me ? 'Select a user at the top' : me.signs === role ? `Sign as ${me.name} (${me.role})` : `Needs a ${role} user - ${users.filter(u => u.signs === role).map(u => u.name).join(' or ')}`}</small>}
              </div>
              {!so[role] && <button type="button" className="bu-btn is-ghost" disabled={!ready || !me || me.signs !== role || !!busy} onClick={() => act({ action: 'signoff', role }, 'signoff')}>Sign</button>}
            </div>
          ))}
          {!released && (
            <button type="button" className="bu-btn is-release" disabled={!run.gate_criteria.every(c => c.ok) || !!busy} onClick={() => act({ action: 'release' }, 'release')}>
              {busy === 'release' ? <LoaderCircle size={14} className="spin" /> : <ShieldCheck size={14} />} Release to production
            </button>
          )}
        </div>
      )}
      {released && rep && (
        <div className="bu-report">
          <header>
            <h4><FileText size={14} /> Commissioning report <span className={`bu-status is-${rep.recommendation === 'RELEASE' ? 'released' : 'cancelled'}`}>{rep.recommendation}</span></h4>
            <button type="button" className="bu-btn is-ghost" disabled={aiBusy} onClick={genAi}>{aiBusy ? <LoaderCircle size={14} className="spin" /> : <Sparkles size={14} />} {rep.narrative ? 'Regenerate AI summary' : 'AI summary'}</button>
          </header>
          {rep.narrative && <p className="bu-narr"><Sparkles size={13} /> {rep.narrative}</p>}
          {rep.note && <p className="bu-hint">{rep.note}</p>}
          <ul>{rep.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </div>
      )}
      {released && el && (
        <div className="bu-watch">
          <h4><Radio size={14} /> Early-life watch · scrap rate per hour since release {el.alert ? <span className="bu-status is-cancelled">ALERT</span> : <span className="bu-status is-released">Normal</span>}</h4>
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart data={el.points} margin={{ top: 8, right: 60, bottom: 4, left: 0 }}>
              <XAxis dataKey="hour" tick={{ fontSize: 10 }} stroke="var(--muted)" />
              <YAxis tick={{ fontSize: 10 }} width={44} stroke="var(--muted)" unit="%" tickFormatter={v => Number(v.toFixed(2))} />
              <Tooltip formatter={v => [`${v}%`, 'Scrap']} labelFormatter={l => `Hour ${l}`} />
              <ReferenceLine y={el.baseline_scrap_pct} stroke="var(--green)" strokeDasharray="4 3" label={{ value: 'Baseline', position: 'right', fontSize: 10, fill: 'var(--green)' }} />
              <ReferenceLine y={el.baseline_scrap_pct * 2} stroke="var(--red)" strokeDasharray="4 3" label={{ value: 'Alert 2×', position: 'right', fontSize: 10, fill: 'var(--red)' }} />
              <Area dataKey="scrap_pct" stroke="var(--brand-purple)" fill="var(--brand-purple)" fillOpacity={0.12} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
          <p className="bu-hint"><Clock3 size={12} /> {el.hours_elapsed} of 72 h elapsed. Alerts when the last 3 hours average more than twice the commissioning baseline.</p>
        </div>
      )}
    </>
  );
}

const REC_META = {
  HOLD: { cls: 'is-hold', icon: AlertTriangle, text: 'Hold - do not proceed' },
  CONTINUE: { cls: 'is-go', icon: Clock3, text: 'Continue with this stage' },
  READY: { cls: 'is-ready', icon: CheckCircle2, text: 'Ready for release' },
  RELEASED: { cls: 'is-ready', icon: ShieldCheck, text: 'Released to production' },
};

function AgentPanel({ ag, stageNo, stageLabel }) {
  if (!ag) return null;
  const meta = REC_META[ag.recommendation] || REC_META.CONTINUE;
  const RecIcon = meta.icon;
  const sections = [
    { key: 'block', title: 'Blocking', icon: AlertTriangle, items: ag.blocking, cls: 'is-block' },
    { key: 'find', title: 'Findings', icon: Sparkles, items: ag.findings, cls: 'is-find' },
    { key: 'next', title: 'Next steps', icon: ChevronRight, items: ag.next, cls: 'is-next', ordered: true },
  ].filter(s => s.items?.length);
  return (
    <section className="qo-card bu-agent">
      <header className="bu-agent-top">
        <span className="bu-agent-ico"><Bot size={18} /></span>
        <div className="bu-agent-id">
          <b>Commissioning agent</b>
          <small>MACHINE_BRINGUP</small>
        </div>
        <span className={`bu-rec ${meta.cls}`}>{ag.recommendation}</span>
      </header>
      <div className="bu-agent-stage">
        <span>Stage {stageNo} of 7</span>
        <b>{stageLabel}</b>
      </div>
      <div className={`bu-agent-verdict ${meta.cls}`}>
        <RecIcon size={18} />
        <div>
          <small>{meta.text}</small>
          <p>{ag.headline}</p>
        </div>
      </div>
      {sections.map(s => {
        const Icon = s.icon;
        const List = s.ordered ? 'ol' : 'ul';
        return (
          <div key={s.key} className={`bu-agent-sec ${s.cls}`}>
            <h4><Icon size={13} /> {s.title} <i>{s.items.length}</i></h4>
            <List>{s.items.map((x, i) => <li key={i}>{x}</li>)}</List>
          </div>
        );
      })}
      <p className="bu-agent-foot"><Lock size={12} /> Read-only to the machine. People make every change and sign-off.</p>
    </section>
  );
}

export function BringupRunsPanel({ api, onOpen }) {
  const [runs, setRuns] = useState(null);
  useEffect(() => { fetch(`${api}/bringup/runs?limit=8`).then(r => r.json()).then(setRuns).catch(() => setRuns([])); }, [api]);
  if (!runs) return null;
  return (
    <section className="qo-card bu-runs">
      <header className="qo-card-head">
        <div>
          <h2><Wrench size={16} /> Machine bring-up agent runs</h2>
          <p>OT AI · MACHINE_BRINGUP - commissioning runs and their release reports</p>
        </div>
        <button type="button" className="bu-btn is-ghost" onClick={() => onOpen(null)}>Open Machine Bring-Up</button>
      </header>
      {runs.length === 0 ? <p className="bu-hint">No bring-up runs yet.</p> : (
        <div className="bu-table-wrap">
          <table className="bu-table">
            <thead><tr><th>Run</th><th>Machine</th><th>Reason</th><th>Stage</th><th>Status</th><th>Started</th></tr></thead>
            <tbody>
              {runs.map(r => (
                <tr key={r.run_id} className="is-click" onClick={() => onOpen(r.machine_id)}>
                  <td><code>{r.run_id}</code></td><td><b>{r.machine}</b> · {r.part}</td><td>{r.reason}</td>
                  <td>{r.status === 'IN_PROGRESS' ? `${r.stage}/7 · ${r.stage_label}` : '—'}</td>
                  <td><span className={`bu-status is-${r.status.toLowerCase()} ${r.blocked ? 'is-blocked' : ''}`}>{r.blocked ? 'Blocked' : STATUS_TEXT[r.status]}</span></td>
                  <td>{fmtTs(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

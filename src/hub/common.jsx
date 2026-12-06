import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { Badge, Spinner } from '../QualityIntelligence.jsx';

const configured = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').trim().replace(/\/+$/, '');
export const API_ROOT = configured.endsWith('/api') ? configured : `${configured}/api`;
export const HUB = `${API_ROOT}/hub`;
export const WS_URL = `${HUB.replace(/^http/, 'ws')}/ws`;

// In-flight request counter behind the top progress bar. Background live refreshes pass `quiet: true`
// so the bar does not flash every few seconds; first loads, filter changes, actions and manual refreshes show it.
const activity = { count: 0, loudUntil: 0, listeners: new Set() };
const emit = () => activity.listeners.forEach(listener => listener());
const subscribe = listener => { activity.listeners.add(listener); return () => activity.listeners.delete(listener); };
/** Show the progress bar for requests started in the next moment (used by the Refresh button). */
export const markLoud = () => { activity.loudUntil = Date.now() + 1500; };

export function TopProgress() {
  const busy = useSyncExternalStore(subscribe, () => activity.count > 0);
  return <div className={`hub-progress ${busy ? 'hub-progress-on' : ''}`} role="progressbar" aria-label="Loading"
    aria-hidden={!busy} aria-busy={busy} />;
}

const AGENT_NAMES = { 'AG-06': 'Maintenance Agent', 'AG-07': 'Quality Agent' };
/** Display name of an agent id ('AG-06' -> 'Maintenance Agent'); other ids are shown as they are. */
export const agentName = id => AGENT_NAMES[id] || id;
/** Replace agent codes inside server text with plain names. Exact ids (used as values) are kept as they are. */
export function plainNames(value) {
  if (typeof value === 'string') return value.length > 5 && /AG-0[67]/.test(value) ? value.replace(/AG-0[67]/g, m => AGENT_NAMES[m]) : value;
  if (Array.isArray(value)) return value.map(plainNames);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plainNames(v)]));
  return value;
}

export function hubRequest(path, { quiet = false, ...options } = {}, token = '') {
  const tracked = !quiet || Date.now() < activity.loudUntil;
  if (!tracked) return rawRequest(path, options, token);
  activity.count += 1;
  emit();
  return rawRequest(path, options, token).finally(() => { activity.count -= 1; emit(); });
}

async function rawRequest(path, options, token) {
  const headers = { ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && typeof options.body !== 'string') {
    headers['Content-Type'] = 'application/json';
    options = { ...options, body: JSON.stringify(options.body) };
  }
  const response = await fetch(`${HUB}${path}`, { ...options, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const message = Array.isArray(error.detail) ? error.detail.map(item => item.msg).join('. ') : error.detail;
    const failure = new Error(plainNames(message) || `Request failed (${response.status})`);
    failure.status = response.status;
    throw failure;
  }
  return plainNames(await response.json());
}

export const HubContext = createContext(null);
export const useHub = () => useContext(HubContext);

/** Fetch a hub resource; refetches when live updates arrive (throttled by the shell's `version`). */
export function useResource(path, { live = true } = {}) {
  const { send, version } = useHub();
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const [nonce, setNonce] = useState(0);
  const tick = live ? version : 0;
  const lastKey = useRef(null);
  useEffect(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    const key = `${path}|${nonce}`;
    const quiet = lastKey.current === key;          // only the live tick changed: refresh in the background
    lastKey.current = key;
    if (!quiet) setState(s => ({ ...s, loading: true }));
    send(path, { signal: controller.signal, quiet })
      .then(data => setState({ data, error: '', loading: false }))
      .catch(error => { if (!controller.signal.aborted) setState(s => ({ ...s, error: error.message, loading: false })); });
    return () => controller.abort();
  }, [path, send, tick, nonce]);
  return { ...state, reload: useCallback(() => setNonce(n => n + 1), []) };
}

/** Run a mutating action with toast feedback. */
export function useAction() {
  const { send, toast } = useHub();
  return useCallback(async (path, body, success, after) => {
    try {
      const result = await send(path, { method: 'POST', body: body ?? {} });
      if (success) toast(success);
      after?.(result);
      return result;
    } catch (error) {
      toast(error.message, true);
      return null;
    }
  }, [send, toast]);
}

export const fmt = {
  time: v => v ? new Date(v).toLocaleString() : '—',
  clock: v => v ? new Date(v).toLocaleTimeString() : '—',
  num: (v, digits = 0) => v == null ? '—' : Number(v).toLocaleString(undefined, { maximumFractionDigits: digits }),
  pct: v => v == null ? '—' : `${Number(v).toFixed(1)}%`,
  mins: s => s == null ? '—' : `${(s / 60).toFixed(1)} min`,
};

export function State({ value }) {
  const v = value || 'UNKNOWN';
  return <span className={`hub-state hub-state-${v}`} title={v === 'UNKNOWN' ? 'No current data from the source — not assumed running' : v}>{v}</span>;
}

export function Risk({ level, score }) {
  if (!level) return <span className="hub-na">Not scored</span>;
  return <span className={`hub-state hub-risk-${level}`}>{level}{score != null ? ` · ${Math.round(score)}` : ''}</span>;
}

const statusTones = [
  [/pending|draft|awaiting/i, 'warning'], [/approved|confirmed|cleared|closed|done|processed|resolved|delivered/i, 'success'],
  [/reject|not cleared|dead|failed|error|down/i, 'danger'], [/open|in progress|running|queued/i, 'purple'],
];
export function Status({ value }) {
  if (!value) return <span className="hub-na">—</span>;
  const tone = statusTones.find(([re]) => re.test(value))?.[1] || 'neutral';
  return <Badge tone={tone === 'danger' && !/not cleared|dead|down/i.test(value) ? 'warning' : tone}>{value}</Badge>;
}

export function Priority({ value }) {
  return value ? <Badge tone={value === 'P1' ? 'danger' : value === 'P2' ? 'warning' : 'neutral'}>{value}</Badge> : null;
}

export function Simulated({ on }) {
  return on ? <Badge tone="purple">Simulated</Badge> : null;
}

const openDrawers = [];
export function Drawer({ title, sub, onClose, children }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const token = {};
    openDrawers.push(token);           // drawers can open on top of drawers: Escape closes only the top one
    const key = event => event.key === 'Escape' && openDrawers[openDrawers.length - 1] === token && close.current();
    window.addEventListener('keydown', key);
    ref.current?.focus();
    return () => { window.removeEventListener('keydown', key); openDrawers.splice(openDrawers.indexOf(token), 1); };
  }, []);
  return <div className="hub-drawer-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="hub-drawer" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
      <header><div><h1>{title}</h1>{sub && <small>{sub}</small>}</div>
        <button className="ag07-button" onClick={onClose} aria-label="Close"><X size={15} /></button></header>
      {children}
    </section>
  </div>;
}

export function Loading({ resource, children, label = 'Loading…', rows = 4 }) {
  if (resource.error && !resource.data) return <div className="ag07-error hub-retry" role="alert"><span>{resource.error}</span>
    {resource.reload && <button className="ag07-button" onClick={resource.reload}>Retry</button>}</div>;
  if (!resource.data) return <Spinner label={label} rows={rows} />;
  return children(resource.data);
}

export function DecisionBar({ actions, placeholder = 'Review note (optional)' }) {
  const [note, setNote] = useState('');
  const visible = actions.filter(a => a.show !== false);
  if (!visible.length) return null;
  return <div className="hub-actions">
    <textarea aria-label="Note" placeholder={placeholder} value={note} onChange={e => setNote(e.target.value)} />
    {visible.map(a => <button key={a.label} className={a.primary ? 'ag07-primary' : 'ag07-button'} disabled={a.disabled || (a.needsNote && !note.trim())}
      onClick={() => a.run(note.trim() || null)}>{a.label}</button>)}
  </div>;
}

export const STATE_COLORS = { RUN: '#0E9C86', IDLE: 'rgba(20, 32, 57,.25)', DOWN: '#E0611F', UNKNOWN: 'rgba(20, 32, 57,.14)' };
export const RISK_COLORS = { Low: '#0E9C86', Medium: '#142039', High: '#E0611F', Critical: '#E0611F' };

// ------------------------------------------------------------------------------------------- tabs (merged pages)
// The active tab lives in the URL hash as  #page/tab  so merged pages stay linkable and old links can redirect.
export const ROUTE_EVENT = 'hub-route';
const tabFromHash = (tabs, page) => {
  const [current, tab] = window.location.hash.slice(1).split('/');
  return current === page && tabs.some(t => t.id === tab) ? tab : tabs[0].id;
};

export function Tabs({ page, tabs }) {
  const [active, setActive] = useState(() => tabFromHash(tabs, page));
  useEffect(() => {
    const sync = () => setActive(tabFromHash(tabs, page));
    window.addEventListener('hashchange', sync);
    window.addEventListener(ROUTE_EVENT, sync);
    return () => { window.removeEventListener('hashchange', sync); window.removeEventListener(ROUTE_EVENT, sync); };
  }, [page, tabs]);
  const pick = id => {
    setActive(id);
    window.history.replaceState(null, '', `#${page}/${id}`);
  };
  const current = tabs.find(t => t.id === active) || tabs[0];
  return <>
    <div className="hub-tabs" role="tablist" aria-label="Page sections">
      {tabs.map(t => <button key={t.id} type="button" role="tab" id={`tab-${page}-${t.id}`} aria-selected={t.id === current.id}
        aria-controls={`panel-${page}`} onClick={() => pick(t.id)}>{t.label}</button>)}
    </div>
    <div role="tabpanel" id={`panel-${page}`} aria-labelledby={`tab-${page}-${current.id}`} key={current.id}>{current.render()}</div>
  </>;
}

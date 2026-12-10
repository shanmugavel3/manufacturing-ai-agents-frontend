import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock, BarChart3, Bell, Bot, CalendarCheck, ClipboardList, FileText, LayoutDashboard, Link2, MessageSquareText, Monitor,
  PlayCircle, RefreshCw, ScanSearch, Settings as SettingsIcon, ShieldCheck, Ticket, TrendingDown, TriangleAlert,
  Users as UsersIcon, ScrollText, Search, Pin, PinOff, CornerDownLeft, LogOut,
} from 'lucide-react';
import './quality-intelligence.css';
import './hub.css';
import './hub-theme.css';
import { Spinner } from './QualityIntelligence.jsx';
import { HubContext, ROUTE_EVENT, Tabs, TopProgress, WS_URL, hubRequest, markLoud, plainNames } from './hub/common.jsx';
import { ControlCenter, Incidents, PlantOverview } from './hub/GeneralPages.jsx';
import { QualityOverview, QualityRoutes } from './hub/QualityHubPages.jsx';
import {
  AlertPerformance, Abnormalities, Downtime, HealthReports, LiveMachines, MachineDrawer, MaintenanceOverview, Predictive, Preventive, ProductionImpact, Recurring, Tickets, Utilisation,
} from './hub/MaintenancePages.jsx';
import { AutomationLogs, DataSources, EmailSettings, Notifications, Settings, Simulator, Users } from './hub/AdminPages.jsx';
import { IntegrationsPanel, ProductionImpactQuery, UnderperformingMachines } from './hub/IntegrationPages.jsx';
import { ManualEntry } from './hub/ManualEntry.jsx';
import { LoginPage } from './hub/Login.jsx';

// Scope: two internal AI agents (Maintenance Agent Maintenance, Quality Agent Quality) on one platform - 20 pages.
// Production, Master, Logistics, Procurement and Sales are external departments reached through events,
// notifications and read-only integration endpoints; their views live inside the Maintenance Agent / Quality Agent pages.
const NAV = [
  ['General', null, [
    ['plant', 'Plant Overview', LayoutDashboard, 'Plant, quality and maintenance at a glance'],
    ['control', 'AI Agent Control Center', Bot, 'Maintenance Agent and Quality Agent run independently and talk only through persistent events', 'Agent Control Center'],
    ['incidents', 'Correlated Incidents', Link2, 'Machine abnormalities overlapping quality spikes — possible relationships for human review'],
  ]],
  ['Quality Intelligence', '', [
    ['q-inspections', 'Inspections', ScanSearch, 'IQC, IPQC and FQC lots, rejection rates and supplier quality'],
    ['q-spikes', 'Rejection Spikes & Root Cause Analysis', TriangleAlert, 'Spikes vs the 4-week baseline, evidence and ranked hypotheses — never confirmed causes', 'Spikes & Root Cause'],
    ['q-capa', 'CAPA Management', ClipboardList, 'AI drafts pending human review, tracked until closure'],
    ['q-complaints', 'Customer Complaints', MessageSquareText, 'Complaint intake, ticketing and filtered status for Sales'],
    ['q-clearance', 'Quality Clearance', ShieldCheck, 'CLEARED / NOT CLEARED / UNKNOWN dispatch decisions for Logistics'],
    ['q-reports', 'Quality Reports', FileText, 'Daily quality report and defect trends'],
  ]],
  ['Maintenance Intelligence', '', [
    ['m-live', 'Live Machine Monitoring', Monitor, 'RUN / IDLE / DOWN / UNKNOWN from MES, IoT or manual entry; add machines and report abnormalities'],
    ['m-abnormalities', 'Machine Abnormalities & Predictive Risk', AlarmClock, 'Detected machine conditions and rule-based risk with data completeness', 'Abnormalities & Risk'],
    ['m-tickets', 'Breakdown Tickets', Ticket, 'Ticket drafts and CMMS repair progress'],
    ['m-pm', 'Preventive Maintenance', CalendarCheck, 'PM recommendations for approval'],
    ['m-impact', 'Production Impact', TrendingDown, 'Affected work orders and batches for Production — no invented estimates'],
    ['m-analytics', 'Machine Analytics & Reports', BarChart3, 'Health reports, downtime, recurring failures and underperforming machines', 'Machine Analytics'],
  ]],
  ['Administration', null, [
    ['a-notifications', 'Notifications', Bell, 'Department inboxes'],
    ['a-logs', 'Automation & Audit Logs', ScrollText, 'Jobs, events, steps and the audit trail'],
    ['a-simulator', 'Demo Simulator', PlayCircle, 'Drive realistic plant scenarios'],
    ['a-users', 'User Management', UsersIcon, 'Users, roles and permissions'],
    ['a-settings', 'Settings', SettingsIcon, 'Thresholds, machine master, email, data sources and integrations'],
  ]],
];

const PlantPage = p => <Tabs page="plant" tabs={[
  { id: 'plant', label: 'Plant', render: () => <PlantOverview {...p} /> },
  { id: 'quality', label: 'Quality', render: () => <QualityOverview {...p} /> },
  { id: 'maintenance', label: 'Maintenance', render: () => <MaintenanceOverview {...p} /> },
]} />;
const LivePage = p => <Tabs page="m-live" tabs={[
  { id: 'live', label: 'Live status', render: () => <LiveMachines {...p} /> },
  { id: 'manual', label: 'Manual records', render: () => <ManualEntry {...p} /> },
]} />;
const AbnormalitiesPage = p => <Tabs page="m-abnormalities" tabs={[
  { id: 'abnormalities', label: 'Abnormalities', render: () => <Abnormalities {...p} /> },
  { id: 'risk', label: 'Predictive risk', render: () => <Predictive {...p} /> },
  { id: 'performance', label: 'Alert performance', render: () => <AlertPerformance {...p} /> },
]} />;
const ImpactPage = p => <><ProductionImpact {...p} /><ProductionImpactQuery /></>;
const AnalyticsPage = p => <Tabs page="m-analytics" tabs={[
  { id: 'health', label: 'Machine health report', render: () => <HealthReports {...p} /> },
  { id: 'utilisation', label: 'Utilisation report', render: () => <Utilisation {...p} /> },
  { id: 'downtime', label: 'Downtime analysis', render: () => <Downtime {...p} /> },
  { id: 'recurring', label: 'Recurring failures', render: () => <Recurring {...p} /> },
  { id: 'underperforming', label: 'Underperforming machines', render: () => <UnderperformingMachines openMachine={p.openMachine} /> },
]} />;
const SettingsPage = p => <Tabs page="a-settings" tabs={[
  { id: 'thresholds', label: 'Thresholds & machines', render: () => <Settings {...p} /> },
  { id: 'email', label: 'Email', render: () => <EmailSettings {...p} /> },
  { id: 'sources', label: 'Data sources', render: () => <DataSources {...p} /> },
  { id: 'integrations', label: 'Integrations', render: () => <IntegrationsPanel /> },
]} />;

const ROUTES = {
  plant: PlantPage, control: ControlCenter, incidents: Incidents,
  ...QualityRoutes,
  'm-live': LivePage, 'm-abnormalities': AbnormalitiesPage, 'm-tickets': Tickets, 'm-pm': Preventive,
  'm-impact': ImpactPage, 'm-analytics': AnalyticsPage,
  'a-notifications': Notifications, 'a-logs': AutomationLogs, 'a-simulator': Simulator, 'a-users': Users,
  'a-settings': SettingsPage,
};

// Old addresses (merged or removed pages) redirect to where that content lives now.
const ALIASES = {
  live: 'control', 'q-overview': 'plant/quality', 'm-overview': 'plant/maintenance', 'q-rca': 'q-spikes/rca',
  'm-predictive': 'm-abnormalities/risk', 'm-downtime': 'm-analytics/downtime', 'm-recurring': 'm-analytics/recurring',
  'm-health': 'm-analytics/health', 'a-email': 'a-settings/email', 'a-sources': 'a-settings/sources',
  'e-master': 'm-analytics/underperforming', 'e-production': 'm-impact', 'e-logistics': 'q-clearance',
  'e-procurement': 'q-inspections/suppliers', 'e-sales': 'q-complaints/sales',
};
// Pages each role sees (in menu order of importance; the first is the role's home page). Keeps every menu short.
const ALL_PAGES = NAV.flatMap(([, , items]) => items.map(([id]) => id));
const ROLE_PAGES = {
  administrator: ALL_PAGES,
  management: ALL_PAGES.filter(id => !['a-simulator', 'a-users', 'a-settings'].includes(id)),
  maintenance_supervisor: ['m-live', 'm-abnormalities', 'm-tickets', 'm-pm', 'm-impact', 'm-analytics', 'plant', 'control', 'incidents', 'a-notifications', 'a-logs', 'a-settings'],
  maintenance_engineer: ['m-live', 'm-tickets', 'm-pm', 'm-abnormalities', 'm-analytics', 'plant', 'incidents', 'a-notifications'],
  operator: ['m-live', 'm-tickets', 'm-abnormalities', 'a-notifications'],
  production_manager: ['plant', 'm-live', 'm-tickets', 'm-impact', 'm-analytics', 'q-clearance', 'incidents', 'a-notifications'],
  quality_engineer: ['q-inspections', 'q-spikes', 'q-capa', 'q-complaints', 'q-clearance', 'q-reports', 'plant', 'incidents', 'a-notifications'],
  quality_manager: ['q-capa', 'q-spikes', 'q-inspections', 'q-complaints', 'q-clearance', 'q-reports', 'plant', 'incidents', 'a-notifications', 'a-logs'],
  logistics: ['q-clearance', 'a-notifications'],
  procurement: ['q-inspections', 'a-notifications'],
  sales: ['q-complaints', 'a-notifications'],
};
const PAGE_PERMISSION = { 'a-notifications': 'notifications.read', 'a-logs': 'audit.view', 'a-simulator': 'simulator.control', 'a-users': 'users.manage' };
const pagesFor = me => {
  if (!me) return [];
  const list = ROLE_PAGES[me.role] || (me.permissions.includes('view') ? ALL_PAGES.filter(id => !id.startsWith('a-')) : ['q-complaints']);
  return list.filter(id => ROUTES[id] && (!PAGE_PERMISSION[id] || me.permissions.includes(PAGE_PERMISSION[id])));
};
const pageFromHash = () => {
  let raw = window.location.hash.slice(1);
  if (ALIASES[raw]) {
    raw = ALIASES[raw];
    window.history.replaceState(null, '', `#${raw}`);
  }
  const id = raw.split('/')[0];
  return ROUTES[id] ? id : 'plant';
};

export default function ManufacturingHub() {
  const [page, setPage] = useState(pageFromHash);
  const [focus, setFocus] = useState(null);
  const [token, setToken] = useState(() => sessionStorage.getItem('hub-token') || localStorage.getItem('hub-token') || '');
  const [me, setMe] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');
  const [feed, setFeed] = useState([]);
  const [connected, setConnected] = useState(false);
  const [version, setVersion] = useState(0);
  const [unread, setUnread] = useState(0);
  const [toastState, setToastState] = useState(null);
  const [machine, setMachine] = useState(null);
  const pendingBump = useRef(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pinned, setPinned] = useState(() => localStorage.getItem('hub-rail-pinned') === '1');
  const togglePin = () => setPinned(value => { localStorage.setItem('hub-rail-pinned', value ? '0' : '1'); return !value; });

  useEffect(() => {                                // Ctrl/Cmd+K opens the page palette, Esc closes it
    const onKey = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setPaletteOpen(open => !open); }
      if (event.key === 'Escape') setPaletteOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const send = useCallback((path, options) => hubRequest(path, options, token), [token]);
  const toast = useCallback((message, bad = false) => {
    setToastState({ message, bad });
    setTimeout(() => setToastState(current => (current?.message === message ? null : current)), 4500);
  }, []);
  const can = useCallback(permission => !!me?.permissions?.includes(permission), [me]);

  useEffect(() => {
    let cancelled = false;
    setError('');
    if (!token) return undefined;                  // the sign-in page shows until there is a token
    Promise.all([send('/meta'), send('/me')]).then(([m, who]) => {
      if (cancelled) return;
      setMeta(m);
      setMe(who);
    }).catch(failure => {
      if (cancelled) return;
      setError(failure.message);
      if (failure.status === 401 && token) { sessionStorage.removeItem('hub-token'); localStorage.removeItem('hub-token'); setToken(''); }
    });
    return () => { cancelled = true; };
  }, [send, token]);

  // Live updates: WebSocket stream of agent steps, events and notifications; pages refetch (throttled).
  useEffect(() => {
    if (!token) return undefined;
    let socket;
    let retry;
    let closed = false;
    const connect = () => {
      socket = new WebSocket(`${WS_URL}${token ? `?token=${encodeURIComponent(token)}` : ''}`);
      socket.onopen = () => setConnected(true);
      socket.onclose = () => { setConnected(false); if (!closed) retry = setTimeout(connect, 3000); };
      socket.onmessage = message => {
        const data = plainNames(JSON.parse(message.data));
        if (data.type === 'hello') return;
        setFeed(items => [data, ...items].slice(0, 500));
        if (data.type === 'notification') setUnread(n => n + 1);
        if (!pendingBump.current) pendingBump.current = setTimeout(() => { pendingBump.current = null; setVersion(v => v + 1); }, 2500);
      };
    };
    connect();
    return () => { closed = true; clearTimeout(retry); socket?.close(); };
  }, [token]);

  useEffect(() => {
    if (!me?.permissions?.includes('notifications.read')) return;
    send('/notifications?unread=true&limit=1').then(d => setUnread(d.unread)).catch(() => {});
  }, [me, send, version]);

  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = useCallback((next, target = null) => {      // next = 'page' or 'page/tab'
    const resolved = ALIASES[next] || next;
    setFocus(target);
    setPage(resolved.split('/')[0]);
    if (window.location.hash.slice(1) !== resolved) window.history.pushState(null, '', `#${resolved}`);
    window.dispatchEvent(new Event(ROUTE_EVENT));
    window.scrollTo(0, 0);
  }, []);

  const switchUser = value => {
    if (value) sessionStorage.setItem('hub-token', value); else { sessionStorage.removeItem('hub-token'); localStorage.removeItem('hub-token'); }
    setMe(null);            // forget the old user's permissions until /me answers for the new one
    setToken(value);
    setFeed([]);
    setUnread(0);
  };
  const signIn = (value, remember = false) => {      // remember = keep signed in after the browser closes
    sessionStorage.setItem('hub-fresh', '1');
    if (remember) localStorage.setItem('hub-token', value);
    switchUser(value);
  };
  const signOut = () => {
    send('/logout', { method: 'POST' }).catch(() => {});
    window.history.replaceState(null, '', '#');
    switchUser('');
  };

  const allowed = useMemo(() => pagesFor(me), [me]);
  const home = allowed[0] || 'plant';
  useEffect(() => {                                // after signing in, open the role's home page
    if (me && sessionStorage.getItem('hub-fresh')) { sessionStorage.removeItem('hub-fresh'); go(home); }
  }, [me, home, go]);
  const allowedPage = !me || allowed.includes(page) ? page : home;
  const entry = NAV.flatMap(([, , items]) => items).find(([id]) => id === allowedPage);
  const section = NAV.find(([, , items]) => items.some(([id]) => id === allowedPage));
  const Page = ROUTES[allowedPage];
  const context = useMemo(() => ({ send, version, toast, can, me, token, demo: !!meta?.demo, feed, connected }),
    [send, version, toast, can, me, token, meta, feed, connected]);

  const visibleNav = NAV.map(([title, badge, items]) => [title, badge, items.filter(([id]) => allowed.includes(id))])
    .filter(([, , items]) => items.length);
  const paletteItems = visibleNav.flatMap(([title, badge, items]) => items.map(([id, label, , description]) => ({
    id, label, description, section: badge ? `${title} · ${badge}` : title })));
  const sectionLabel = section ? `${section[0]}${section[1] ? ` · ${section[1]}` : ''}` : '';

  if (!token) return <LoginPage onLogin={signIn} />;

  return <HubContext.Provider value={context}>
    <div className={`ag07 ag07-workspace hub ${pinned ? 'hub-pinned' : ''}`}>
      <aside className={`hub-rail ${pinned ? 'hub-rail-pinned' : ''}`} aria-label="Primary">
        <button type="button" className="ag07-brand" onClick={() => go('plant')} title="Plant Overview">
          <div className="hub-mark" aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="hub-rail-label"><strong>MANUFACTURING AI HUB</strong><span>Maintenance · Quality</span></div>
        </button>
        {visibleNav.map(([title, badge, items]) => <div key={title}>
          <span className="ag07-nav-caption"><span className="hub-rail-label">{title.toUpperCase()}</span>{badge && <em className="hub-rail-label">{badge}</em>}</span>
          <nav className="ag07-tabs" aria-label={title}>{items.map(([id, label, Icon, , menu]) => <button type="button" key={id} title={label}
            className={allowedPage === id ? 'ag07-active' : ''} aria-current={allowedPage === id ? 'page' : undefined} onClick={() => go(id)}>
            <span className="hub-nav-icon"><Icon size={17} /></span><span className="hub-rail-label">{menu || label}</span>
            {id === 'a-notifications' && unread > 0 && <b className="ag07-nav-count">{unread}</b>}</button>)}</nav>
        </div>)}
        <div className="hub-rail-foot">
          <button type="button" onClick={togglePin} aria-pressed={pinned} title={pinned ? 'Unpin menu' : 'Pin menu open'}>
            {pinned ? <PinOff /> : <Pin />}<span className="hub-rail-label">{pinned ? 'Unpin menu' : 'Pin menu'}</span></button>
        </div>
      </aside>

      <main className="ag07-main">
        <header className="hub-header">
          <div className="hub-crumb">{sectionLabel} / <b>{entry?.[1]}</b></div>
          <button type="button" className="hub-search" onClick={() => setPaletteOpen(true)} aria-label="Search pages (Ctrl+K)">
            <Search size={14} /><span>Jump to a page or agent…</span><kbd>Ctrl K</kbd></button>
          <span className={`hub-live ${connected ? 'hub-on' : ''}`}>{connected ? 'LIVE' : 'OFFLINE'}</span>
          {me && <span className="hub-me" title={me.username}><b>{me.full_name || me.username}</b></span>}
          <button className="ag07-button hub-icon-button" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={15} /></button>
          <button className="ag07-button hub-bell hub-icon-button" onClick={() => go('a-notifications')} aria-label={`Notifications, ${unread} unread`}>
            <Bell size={15} />{unread > 0 && <b>{unread}</b>}</button>
          <button className="ag07-button hub-ink-button" onClick={() => { markLoud(); setVersion(v => v + 1); }}><RefreshCw size={14} />Refresh</button>
        </header>
        <TopProgress />
        {!Page.hero && <div className="hub-page-head">
          <div><div className="hub-eyebrow">{sectionLabel}</div><h1>{entry?.[1]}</h1><p>{entry?.[3]}</p></div>
        </div>}
        {error && <div className="ag07-error" role="alert">{error}</div>}
        {me ? <div className="ag07-content" key={`${allowedPage}-${token}`}>
            <Page go={go} focus={focus} openMachine={setMachine} meta={meta} />
          </div> : !error && <Spinner label="Connecting to the hub…" rows={6} />}
      </main>
      {paletteOpen && <CommandPalette items={paletteItems} onClose={() => setPaletteOpen(false)}
        onPick={id => { setPaletteOpen(false); go(id); }} />}
      {machine && <MachineDrawer id={machine} onClose={() => setMachine(null)} />}
      {toastState && <div className={`hub-toast ${toastState.bad ? 'hub-bad' : ''}`} role="status">{toastState.message}</div>}
    </div>
  </HubContext.Provider>;
}

/** Ctrl/⌘+K page palette: jump to any page the signed-in role can open. */
function CommandPalette({ items, onPick, onClose }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const terms = query.trim().toLowerCase();
  const results = items.filter(item => !terms || `${item.label} ${item.section} ${item.description}`.toLowerCase().includes(terms));
  const pick = item => item && onPick(item.id);
  const onKey = event => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setIndex(i => Math.min(i + 1, results.length - 1)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setIndex(i => Math.max(i - 1, 0)); }
    if (event.key === 'Enter') { event.preventDefault(); pick(results[index]); }
  };
  return <div className="hub-palette-backdrop" onClick={onClose}>
    <div className="hub-palette" role="dialog" aria-modal="true" aria-label="Go to page" onClick={event => event.stopPropagation()}>
      <div className="hub-palette-input"><span className="hub-pulse" />
        <input autoFocus value={query} placeholder="Jump to a page, agent or report…" aria-label="Search pages"
          onChange={event => { setQuery(event.target.value); setIndex(0); }} onKeyDown={onKey} /><kbd>ESC</kbd></div>
      {results.length ? <ul role="listbox">{results.map((item, i) => <li key={item.id}>
        <button type="button" role="option" aria-selected={i === index} onMouseEnter={() => setIndex(i)} onClick={() => pick(item)}>
          <span>{i === index ? <CornerDownLeft size={13} /> : '>'}</span>
          <span>{item.label}<small>{item.description}</small></span><em>{item.section}</em></button></li>)}</ul>
        : <p className="hub-palette-empty">No page matches “{query}”.</p>}
    </div>
  </div>;
}

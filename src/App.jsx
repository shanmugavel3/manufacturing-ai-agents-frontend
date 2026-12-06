import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, ComposedChart, Line, LabelList } from 'recharts';
import MachineBringUp, { BringupRunsPanel } from './MachineBringUp';
import gwcLogoLight from './assets/gwc-logo.svg';
import gwcLogoDark from './assets/gwc-logo-dark.svg';
import {
  Activity, AlertTriangle, ArrowLeft, ArrowRight, BarChart3, CheckCircle2, ChevronRight,
  ClipboardCheck, Factory, FileWarning, FlaskConical, Layers3, Menu,
  MessageSquareText, Moon, PackageSearch, RefreshCw, RotateCcw, Search, ShieldCheck,
  Smartphone, Sun, Target, Workflow, X, Send, LoaderCircle, ScanSearch,
  Clock3, Boxes, TriangleAlert, Cpu, Play, Check, ChevronDown, Zap, Eye, Database,
  Radio, Camera, Maximize2, Tv, Building2, FileText, Crosshair, LayoutDashboard, Sparkles,
  LogOut, Lock, Plus, Trash2, Edit3, Server, HardDrive, Cable, Calendar, User,
  Cloud, Settings, Wrench, Users, Monitor, Clock,
  Layers, ArrowDown, FileSearch, UserCheck, Laptop, GitFork, LineChart, CalendarClock,
  Flame, LayoutGrid, Bot, ShieldAlert,
  TrendingUp, Bell, FileSpreadsheet, Share2, Table, SlidersHorizontal,
  ChevronsLeft, ChevronsRight,
  Package, ListChecks, Ruler, Thermometer, TrendingDown, Minus, PieChart as PieChartIcon, Upload, PencilLine,
  MousePointer2, Square, Circle, ArrowUpRight, Pencil, MapPin, Undo2, Download, History
} from 'lucide-react';

const getApiBase = () => {
  const envUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
  const clean = envUrl.trim().replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
};

const API = getApiBase();
const nav = [
  ['Quality overview', Activity],
  ['Live Shop-Floor', Radio],
  ['Machine Bring-Up', Wrench],
  ['Inspection results', ClipboardCheck],
  ['NCR & CAPA', FileWarning],
  ['Root-cause investigation', ScanSearch],
  ['Product traceability', PackageSearch],
  ['Agent workflow', Cpu],
  ['Data connectors', Database]
];
const NAV_ICONS = Object.fromEntries(nav);
const NAV_GROUPS = [
  { title: 'Overview', items: ['Quality overview', 'Live Shop-Floor'] },
  { title: 'OT AI', items: ['Machine Bring-Up'] },
  { title: 'Quality operations', items: ['Inspection results', 'NCR & CAPA'] },
  { title: 'Investigation', items: ['Root-cause investigation', 'Product traceability'] },
  { title: 'AI & data', items: ['Agent workflow', 'Data connectors'] }
];
// Data requests each sidebar page waits on before it can show real data.
// Keys match the names passed to track() inside App.
const PAGE_DEPS = {
  'Home page': ['dashboard', 'agent', 'capa', 'connectors'],
  'Quality overview': ['dashboard', 'capa'],
  'Live Shop-Floor': ['shopfloor'],
  'Machine Bring-Up': [],
  'Defect entry': ['catalog', 'recentDefects'],
  'Inspection results': ['dashboard', 'inspections'],
  'NCR & CAPA': ['dashboard', 'capa'],
  'Root-cause investigation': ['dashboard', 'investigation'],
  'Product traceability': ['trace'],
  'Agent workflow': ['agent', 'report'],
  'Data connectors': ['connectors'],
  'Quality agent': []
};
// Requests that only run once the backend reports datasets_loaded
const DATASET_KEYS = new Set(['inspections', 'capa', 'investigation', 'agent', 'trace']);
// Initials without honorifics: "Dr. Ananya Sharma" -> "AS"
const initialsOf = name => String(name || '').split(' ').filter(w => w && !w.endsWith('.')).map(w => w[0]).slice(0, 2).join('').toUpperCase();
// GWC purple family first; teal kept as a contrasting accent for 6+ series
const colors = ['#7030B1', '#B56DD3', '#43145E', '#9D50BB', '#D8B4FE', '#0E9C86'];
const fmt = n => Number(n || 0).toLocaleString('en-IN');
const pct = n => `${Number(n || 0).toFixed(2)}%`;
const fmtINR = (val) => {
  if (val === null || val === undefined || val === '') return '₹0';
  const clean = String(val).replace(/[^0-9.-]/g, '');
  const n = Number(clean);
  if (isNaN(n)) return String(val);
  return (n < 0 ? '-₹' : '₹') + Math.abs(Math.round(n)).toLocaleString('en-IN');
};

const ROLES = [
  { id: 'dir', name: 'Dr. Ananya Sharma', role: 'Quality Assurance Director', badge: 'Director', canSignOff: true },
  { id: 'qe', name: 'Rajesh Kumar', role: 'Lead Quality Engineer', badge: 'QE Lead', canSignOff: true },
  { id: 'op', name: 'Suresh Patel', role: 'FAL-L1 Assembly Inspector', badge: 'Operator', canSignOff: false },
  { id: 'vp', name: 'Vikram Malhotra', role: 'VP of Smartphone Manufacturing', badge: 'Executive', canSignOff: true }
];

function LoginPage({ onLogin, dark, setDark }) {
  const [mode, setMode] = useState('quick'); // 'quick' | 'credentials'
  const [email, setEmail] = useState('ananya.sharma@qma.local');
  const [password, setPassword] = useState('••••••••••••');
  const [plant, setPlant] = useState('IN-KA-01');
  const [loadingRole, setLoadingRole] = useState(null);

  const handleQuickLogin = (role) => {
    setLoadingRole(role.id);
    setTimeout(() => {
      onLogin(role);
    }, 300);
  };

  const handleFormLogin = (e) => {
    e.preventDefault();
    setLoadingRole('form');
    const matched = ROLES.find(r => email.toLowerCase().includes(r.id)) || ROLES[0];
    setTimeout(() => {
      onLogin({ ...matched, plant });
    }, 400);
  };

  return (
    <div className="login-screen">
      <div className="login-container">
        {/* Left Hero Sidebar */}
        <div className="login-sidebar-hero">
          <div className="login-hero-glow" />

          <div className="login-brand-head">
            <div className="login-brand-icon">
              <ShieldCheck size={24} />
            </div>
            <div className="login-brand-title">
              <b>QUALITY MANAGEMENT AGENT</b>
              <small>Quality Management System</small>
            </div>
          </div>

          <div className="login-hero-body">
            <h2>Next-Gen Smartphone Quality Intelligence</h2>
            <p>
              Autonomous real-time telemetry ingestion, 4K optical computer vision defect detection,
              9-station genealogy traceability, and role-based CAPA governance.
            </p>

            <div className="login-feature-list">
              <div className="login-feature-item">
                <CheckCircle2 size={15} />
                <span>24/7 Neon Serverless Real-Time Telemetry</span>
              </div>
              <div className="login-feature-item">
                <CheckCircle2 size={15} />
                <span>Sub-Millimeter Edge AI Vision Inspection</span>
              </div>
              <div className="login-feature-item">
                <CheckCircle2 size={15} />
                <span>Full-Chain Genealogy & Lot Risk Hotspotting</span>
              </div>
              <div className="login-feature-item">
                <CheckCircle2 size={15} />
                <span>Role-Gated Effectiveness Sign-Off</span>
              </div>
            </div>
          </div>

          <div className="login-hero-foot">
            <span>Plant: Smartphone Assembly Megafactory</span>
            <button className="icon-btn" onClick={() => setDark(!dark)} style={{ color: '#ffffff' }} title="Toggle Theme">
              {dark ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </div>

        {/* Right Form Pane */}
        <div className="login-form-pane">
          <div className="login-pane-header">
            <h3>Enterprise Sign In</h3>
            <p>Authenticate with your verified plant profile to access real-time factory intelligence.</p>
          </div>

          <div className="login-mode-tabs">
            <button
              className={`login-mode-tab ${mode === 'quick' ? 'active' : ''}`}
              onClick={() => setMode('quick')}
            >
              Verified Plant Profiles
            </button>
            <button
              className={`login-mode-tab ${mode === 'credentials' ? 'active' : ''}`}
              onClick={() => setMode('credentials')}
            >
              Corporate SSO / Credentials
            </button>
          </div>

          {mode === 'quick' ? (
            <div className="quick-roles-grid">
              {ROLES.map(r => (
                <button
                  key={r.id}
                  className="role-login-card"
                  onClick={() => handleQuickLogin(r)}
                  disabled={loadingRole !== null}
                >
                  <div className="role-login-user">
                    <div className="role-login-avatar">
                      {loadingRole === r.id ? <LoaderCircle className="spin" size={16} /> : r.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                    </div>
                    <div className="role-login-meta">
                      <b>{r.name}</b>
                      <small>{r.role}</small>
                    </div>
                  </div>
                  <span className="role-login-badge">{r.badge}</span>
                </button>
              ))}
            </div>
          ) : (
            <form className="login-form" onSubmit={handleFormLogin}>
              <div className="login-field">
                <label>Corporate Email / Employee ID</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="name@qma.local"
                  required
                />
              </div>

              <div className="login-field">
                <label>Password / Security Token </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />
              </div>

              <div className="login-field">
                <label>Manufacturing Facility</label>
                <select value={plant} onChange={e => setPlant(e.target.value)}>
                  <option value="IN-KA-01">IN-KA-01 · Bengaluru Smartphone Facility</option>
                  <option value="IN-TN-01">IN-TN-01 · Chennai FAL Assembly Megaplant</option>
                </select>
              </div>

              <button className="btn-login-submit" type="submit" disabled={loadingRole !== null}>
                {loadingRole ? <LoaderCircle className="spin" size={15} /> : <Lock size={15} />}
                <span>{loadingRole ? 'Authenticating...' : 'Sign In to Quality Cockpit'}</span>
              </button>
            </form>
          )}

          <div style={{ marginTop: '18px', textAlign: 'center', fontSize: '12px', color: 'var(--muted)' }}>
            Protected by End-to-End Enterprise Role-Based Access Control (RBAC)
          </div>
        </div>
      </div>
    </div>
  );
}

const STAGE_SUB_TABS = {
  '1': [
    { id: '1-all', label: 'All Data Integration' },
    { id: '1-erp', label: 'ERP & MES (SAP / Oracle)' },
    { id: '1-excel', label: 'Excel & Files (CSV / XLSX)' },
    { id: '1-api', label: 'APIs & ETL (REST / OData)' }
  ],
  '2': [
    { id: '2-all', label: 'All Prepare & Load' },
    { id: '2-extract', label: 'Extract Engine' },
    { id: '2-transform', label: 'Transform & Normalize' },
    { id: '2-load', label: 'ACID Lakehouse Load' },
    { id: '2-tools', label: 'ETL Tools (SSIS / ADF / RPA)' }
  ],
  '3': [
    { id: '3-all', label: 'All Warehouse & Semantic' },
    { id: '3-cleaned', label: 'Cleaned & Integrated Data' },
    { id: '3-semantic', label: 'Business & Semantic Model' },
    { id: '3-aggregated', label: 'Aggregated & Optimized Data' }
  ],
  '4': [
    { id: '4-all', label: 'All Consumption' },
    { id: '4-reports', label: 'Reports & Dashboards' },
    { id: '4-pbi', label: 'Power BI DirectQuery' },
    { id: '4-tableau', label: 'Tableau Online' },
    { id: '4-apps', label: 'Custom Apps & Claude AI' }
  ],
  '5': [
    { id: '5-all', label: 'All Business Outcomes' },
    { id: '5-decisions', label: 'Data-Driven Decisions' },
    { id: '5-alerts', label: 'Alerts & Early Actions' },
    { id: '5-impact', label: 'Operational & Yield Impact' }
  ]
};

const ARCH_STAGE_DETAILS = {
  // STAGE 1: SOURCE SYSTEM (DATA INTEGRATION)
  '1-all': {
    title: '1. Source System & Data Integration (ERP, MES, Files & APIs)',
    badge: 'STAGE 1 · DATA INTEGRATION',
    desc: 'Connects distributed enterprise manufacturing systems across ERP (SAP / Oracle), MES (Siemens Opcenter), shop-floor spreadsheets (CSV / XLSX), and live REST/OData APIs into unified streaming pipelines.',
    sources: 'SAP S/4HANA, Oracle MES, Excel XLSX, CSV Logs, REST / OData Endpoints',
    tables: 'fact_inspection_event, dim_station, dim_manufacturing_line',
    steps: [
      {
        num: '1',
        title: 'Enterprise ERP & MES Connectors:',
        text: 'Ingests live production work orders, PCBA batch numbers, and equipment status from SAP, Oracle, and Siemens MES.',
        technicalDetail: {
          protocol: 'SAP RFC (BAPI_PRODORD_GET_DETAIL) / OData v4',
          latency: '<250ms sync cycle',
          verification: 'Work order ID uniqueness & timestamp monotonicity check',
          action: 'Staged into staging_erp_workorders and mapped to active shift traveler.'
        }
      },
      {
        num: '2',
        title: 'Multi-Format File Ingestion:',
        text: 'Automated background parsers process shop-floor inspection logs, calibration sheets, and supplier certificates (CSV, XLSX, XML).',
        technicalDetail: {
          protocol: 'Python OpenPyXL / Polars multi-sheet parser',
          latency: '<120ms per 5,000 rows',
          verification: 'Header schema matching & CRC-32 file hash verification',
          action: 'Normalized and converted into structured relational records.'
        }
      },
      {
        num: '3',
        title: 'Live REST & OData Endpoints:',
        text: 'Continuous HTTP/2 webhooks pull high-frequency optical inspection and PLC readings in real-time.',
        technicalDetail: {
          protocol: 'HTTP/2 REST Webhook / OData v4 streaming',
          latency: '<35ms socket latency',
          verification: 'HMAC-SHA256 signature verification & payload health ping',
          action: 'Direct ingestion into real-time bronze telemetry buffer.'
        }
      },
      {
        num: '4',
        title: 'Genealogy & Serial Tagging:',
        text: 'Maps incoming raw components and lot identifiers to serialized PCBA units (dim_pcba_serial).',
        technicalDetail: {
          protocol: '2D DataMatrix ECC200 scanner / RFID reader',
          latency: '<15ms serial decode',
          verification: 'Barcode deduplication against dim_pcba_serial index',
          action: 'Assigned unique board serial key for full cradle-to-grave traceability.'
        }
      },
      {
        num: '5',
        title: 'Feed Validation & Schema Check:',
        text: 'Verifies packet health, timestamps, and deduplication rules before passing to preparation pipelines.',
        technicalDetail: {
          protocol: 'Pydantic v2 strict schema enforcement',
          latency: '<4ms validation time',
          verification: 'Rejects out-of-bounds metrics, null lot numbers, or NaN sensors',
          action: 'Dispatches validated payloads to Silver preparation queue.'
        }
      }
    ]
  },
  '1-erp': {
    title: '1.1 ERP & MES Ingestion (SAP S/4HANA, Oracle MES & Siemens Opcenter)',
    badge: 'STAGE 1.1 · ERP & MES INTEGRATION',
    desc: 'Binds transactional shop-floor production orders, work-in-progress (WIP) travelers, and automated pick-and-place equipment states from enterprise ERP and manufacturing execution systems.',
    sources: 'SAP S/4HANA (BOM / 261 Goods Issue), Oracle MES, Siemens Opcenter, Polling SLA: 10s',
    tables: 'fact_inspection_event, dim_station, dim_manufacturing_line, staging_erp_workorders',
    steps: [
      {
        num: '1',
        title: 'SAP S/4HANA Production Orders:',
        text: 'Ingests live production work orders, movement type 261 (goods issue), and operator assignments via RFC / OData.',
        technicalDetail: {
          protocol: 'SAP S/4HANA OData / RFC BAPI_PRODORD_GET_DETAIL',
          latency: '<180ms round-trip',
          verification: 'Movement type 261 validation & batch reservation verification',
          action: 'Synchronizes production orders with active shop-floor scheduling table.'
        }
      },
      {
        num: '2',
        title: 'Siemens Opcenter MES Feed:',
        text: 'Captures real-time SMT station heartbeat, feeder slot IDs, and recipe versions directly from line PLCs.',
        technicalDetail: {
          protocol: 'Siemens Opcenter OPC-UA / S7 Comm interface',
          latency: '<25ms polling rate',
          verification: 'Feeder slot alignment & recipe revision checksum match',
          action: 'Locks pick-and-place recipe parameters to current board serial range.'
        }
      },
      {
        num: '3',
        title: 'Oracle Shopfloor Tracking:',
        text: 'Reconciles work-in-progress (WIP) traveler tracking and serial numbers across Bangalore and Chennai facilities.',
        technicalDetail: {
          protocol: 'Oracle Fusion ERP REST API endpoint',
          latency: '<320ms query cycle',
          verification: 'Multi-site traveler sequence check (Bangalore vs Chennai)',
          action: 'Binds operational route status across multi-plant assembly line.'
        }
      },
      {
        num: '4',
        title: 'Serialized PCBA Linkage:',
        text: 'Binds physical barcode scans (dim_pcba_serial) directly with SAP material reservation records.',
        technicalDetail: {
          protocol: 'Direct relational mapping (PostgreSQL Foreign Table)',
          latency: '<10ms record bind',
          verification: 'Cross-reference SAP reservation ID with physical laser etch serial',
          action: 'Constructs unified component-to-board genealogy tree.'
        }
      },
      {
        num: '5',
        title: 'Transaction Rollback Gate:',
        text: 'Enforces atomic database commits with zero packet drop across all high-frequency MES connectors.',
        technicalDetail: {
          protocol: 'ACID Two-Phase Commit transaction manager',
          latency: '<8ms commit time',
          verification: 'Zero data loss guarantee; auto-rollback on connection drop',
          action: 'Commits verified records to Neon PostgreSQL staging layer.'
        }
      }
    ]
  },
  '1-excel': {
    title: '1.2 Excel & Files Ingestion (Shop-Floor CSV, XLSX & Supplier Calibration Logs)',
    badge: 'STAGE 1.2 · EXCEL / CSV / FILE INGESTION',
    desc: 'Automated background ingestion and normalization of ad-hoc shop-floor spreadsheets, machine inspection CSV dumps, offline CMM logs, and supplier quality calibration certificates.',
    sources: 'SMB/NFS Drop Watcher, Python OpenPyXL & Pandas, Multi-sheet Excel Parsers, Watch Interval: 15s',
    tables: 'fact_spc_reading, staging_file_records, dim_station, dim_supplier_lot',
    steps: [
      {
        num: '1',
        title: 'Shop-Floor File Drop Watcher:',
        text: 'Automated directory daemons poll /data/shopfloor_drops/ for newly dropped .xlsx, .csv, and .tsv files every 15 seconds.',
        technicalDetail: {
          protocol: 'SMB 3.0 / NFS v4.1 network drop folder watcher',
          latency: '<50ms event detection',
          verification: 'File size stability and write-lock release check',
          action: 'Triggers asynchronous worker thread to parse newly dropped file.'
        }
      },
      {
        num: '2',
        title: 'Multi-Format Header & Schema Validation:',
        text: 'Validates columnar headers, date encodings, and numerical units (e.g., solder paste height in μm, torque in N·m).',
        technicalDetail: {
          protocol: 'Python OpenPyXL / Polars chunked parsing engine',
          latency: '<85ms parse duration',
          verification: 'Validates column schemas across historical formats (XLSX, CSV, TSV)',
          action: 'Transforms heterogeneous tabular structures into standardized data frames.'
        }
      },
      {
        num: '3',
        title: 'Automated Sanitization & Missing Data Imputation:',
        text: 'Cleans corrupted nulls, strips trailing whitespace, and normalizes floating-point tolerances via pandas.',
        technicalDetail: {
          protocol: 'Heuristic regex parser for non-standard lab formats',
          latency: '<30ms extraction time',
          verification: 'Cross-checks tolerance bounds against engineering master limits',
          action: 'Extracts micrometers, tolerances, and calibration offsets into fact_spc_reading.'
        }
      },
      {
        num: '4',
        title: 'Supplier Calibration & COA Parsing:',
        text: 'Ingests external vendor incoming quality certificates (COA) and offline measurement test reports.',
        technicalDetail: {
          protocol: 'Supplier lot ID foreign key cross-referencer',
          latency: '<12ms database lookup',
          verification: 'Verifies supplier certificate of analysis (CoA) against dim_supplier_lot',
          action: 'Links vendor component batches to PCB assembly lot genealogy.'
        }
      },
      {
        num: '5',
        title: 'Dead-Letter Quarantine & Audit Archival:',
        text: 'Moves invalid or malformed spreadsheets to /quarantine/ with instant Slack/Email notification to the line engineer.',
        technicalDetail: {
          protocol: 'Atomic micro-batch SQL upsert (ON CONFLICT DO UPDATE)',
          latency: '<15ms execution time',
          verification: 'Deduplication against composite key (station_id, timestamp, serial)',
          action: 'Persists sanitized readings into fact_spc_reading.'
        }
      }
    ]
  },
  '1-api': {
    title: '1.3 Industrial APIs & ETL Endpoints (REST, OData, MQTT & Webhooks)',
    badge: 'STAGE 1.3 · INDUSTRIAL API GATEWAY',
    desc: 'High-throughput edge API gateway accepting real-time automated optical inspection (AOI) JSON payloads, MQTT telemetry feeds, and cloud webhooks with strict authentication.',
    sources: 'REST Webhooks, OData v4, MQTT Industrial Brokers, HTTP/2 Fast Endpoints, HMAC Auth',
    tables: 'fact_inspection_event, staging_api_telemetry, user_audit_log',
    steps: [
      {
        num: '1',
        title: 'High-Frequency REST Webhooks:',
        text: 'Ingests instant AOI / SPI inspection triggers via secure HMAC-authenticated HTTP/2 webhooks.',
        technicalDetail: {
          protocol: 'HTTP/2 TLS 1.3 Async Webhook Receiver (FastAPI / Uvicorn)',
          latency: '<20ms ingress latency',
          verification: 'Bearer token authentication and rate limit enforcement',
          action: 'Buffers incoming high-rate inspection payloads in Redis queue.'
        }
      },
      {
        num: '2',
        title: 'OData Integration with Enterprise Data Lakes:',
        text: 'Streams relational enterprise master data and equipment calibration certificates.',
        technicalDetail: {
          protocol: 'IPC-CFX-2591 / Hermes Protocol (IPC-HERMES-9852)',
          latency: '<10ms stream ingestion',
          verification: 'SMT machine heartbeat, conveyor status, and line speed telemetry',
          action: 'Feeds real-time machine telemetry into anomaly detection engine.'
        }
      },
      {
        num: '3',
        title: 'MQTT Sensor Broker Subscription:',
        text: 'Listens to real-time temperature, humidity, and vibration sensor feeds from plant edge gateways.',
        technicalDetail: {
          protocol: 'OData v4 delta link polling connector',
          latency: '<150ms incremental sync',
          verification: 'Tracks changes via delta tokens to prevent full-table rescans',
          action: 'Appends delta inventory transactions to warehouse staging.'
        }
      },
      {
        num: '4',
        title: 'Rate-Limiting & Token-Bucket Throttling:',
        text: 'Safeguards backend Neon database against burst traffic up to 10,000 req/sec during shift changes.',
        technicalDetail: {
          protocol: 'Pydantic v2 JSON schema validator',
          latency: '<3ms per inspection record',
          verification: 'Strict type-checking on solder volume, coplanarity, and temperature',
          action: 'Filters corrupt frames and notifies monitoring sentinel.'
        }
      },
      {
        num: '5',
        title: 'Payload Serialization & Fast Normalization:',
        text: 'Converts binary and heterogeneous JSON payloads into standardized relational schemas.',
        technicalDetail: {
          protocol: 'Direct Redis stream to PostgreSQL worker push',
          latency: '<12ms queue pop & write',
          verification: 'Guaranteed at-least-once delivery with idempotency deduplication',
          action: 'Populates fact_inspection_event table.'
        }
      }
    ]
  },

  // STAGE 2: DATA PREPARATION (ETL / DATA PIPELINE)
  '2-all': {
    title: '2. Data Preparation & ETL Pipeline (Prepare & Load)',
    badge: 'STAGE 2 · ETL PIPELINE',
    desc: 'High-throughput Extract, Transform, and Load (ETL) pipeline normalizing disparate operational streams, computing statistical limits, and populating the lakehouse.',
    sources: 'SSIS, Azure Data Factory (ADF), Python Micro-Loaders, RPA Automation',
    tables: 'fact_spc_reading, fact_inspection_event, dim_pcba_serial',
    steps: [
      {
        num: '1',
        title: 'Extract Engine:',
        text: 'Asynchronous ingestion workers pull raw sensor telemetry, torque measurements, and AOI inspection frames under 15ms latency.',
        technicalDetail: {
          protocol: 'Async pipeline orchestrator (FastAPI Task Engine)',
          latency: '<40ms trigger latency',
          verification: 'Source data readiness and hash validation check',
          action: 'Initiates distributed ETL extraction from all staging buffers.'
        }
      },
      {
        num: '2',
        title: 'Transform & Normalization:',
        text: 'Cleans nulls, aligns timestamps, normalizes units of measure, and computes 3-sigma statistical control limits.',
        technicalDetail: {
          protocol: 'Polars & Apache Arrow columnar memory kernel',
          latency: '<65ms per 25k records',
          verification: 'Zero-copy memory transform and vectorization check',
          action: 'Normalizes data types, timestamps, and measurement units across feeds.'
        }
      },
      {
        num: '3',
        title: 'Batch Deduplication & ACID Load:',
        text: 'Lands atomic transaction batches into Neon PostgreSQL with strict relational integrity safeguards.',
        technicalDetail: {
          protocol: 'Automated outlier & anomaly scrubber',
          latency: '<20ms processing time',
          verification: 'Flagged values outside 4-sigma engineering design bounds',
          action: 'Isolates corrupt sensor readings into dead-letter quarantine table.'
        }
      },
      {
        num: '4',
        title: 'Automated Pipeline Monitoring:',
        text: 'Tracks throughput, latency, and row ingestion counts across active manufacturing shifts.',
        technicalDetail: {
          protocol: 'Star-schema dimensional surrogate key generator',
          latency: '<15ms key resolution',
          verification: 'Integrity check across dim_station, dim_operator, dim_line',
          action: 'Enriches fact rows with foreign key surrogate references.'
        }
      },
      {
        num: '5',
        title: 'Dead-Letter Queue & Retry:',
        text: 'Isolates malformed payloads into quarantine queues with automated retry policies.',
        technicalDetail: {
          protocol: 'PostgreSQL 16 COPY binary stream buffer',
          latency: '<80ms commit latency',
          verification: 'Table constraint enforcement and WAL journal write confirmation',
          action: 'Loads pristine records into Gold fact and dimension tables.'
        }
      }
    ]
  },
  '2-prep': {
    title: '2.1 Prepare & Load Orchestration Engine (SSIS, ADF & Pipeline Workers)',
    badge: 'STAGE 2.1 · PREPARE & LOAD ENGINE',
    desc: 'Central orchestrator governing end-to-end data pipelines from industrial shop-floor edges to relational analytical data stores.',
    sources: 'Celery Distributed Task Queue, Redis In-Memory Bus, Python 3.12 Engine',
    tables: 'staging_pipeline_runs, fact_inspection_event, dim_station',
    steps: [
      {
        num: '1',
        title: 'Pipeline Scheduling & Triggering:',
        text: 'Coordinates micro-batch pipeline executions every 5 seconds to guarantee sub-minute operational analytics.',
        technicalDetail: {
          protocol: 'Event-driven streaming pipeline trigger',
          latency: '<15ms trigger loop',
          verification: 'Micro-batch threshold counter (1,000 events or 10s window)',
          action: 'Fires batch transformation job across available worker pool.'
        }
      },
      {
        num: '2',
        title: 'Worker Pool Auto-Scaling:',
        text: 'Scales asynchronous Python workers up or down based on incoming equipment telemetry queue depths.',
        technicalDetail: {
          protocol: 'Python Pandas / Polars in-memory buffer',
          latency: '<45ms batch allocation',
          verification: 'RAM budget cap (<512MB per worker thread)',
          action: 'Batches raw stage records for vectorized calculation.'
        }
      },
      {
        num: '3',
        title: 'Distributed Deadlock Avoidance:',
        text: 'Employs optimistic locking and pg_advisory_lock to prevent concurrent write collisions on serial tables.',
        technicalDetail: {
          protocol: 'Heuristic calibration offset adjuster',
          latency: '<10ms execution',
          verification: 'Verifies daily laser probe zero-calibration factor',
          action: 'Applies dynamic drift offsets to raw optical measurements.'
        }
      },
      {
        num: '4',
        title: 'End-to-End Latency Tracking:',
        text: 'Monitors total elapsed time from sensor emission to dashboard availability (<1.8s end-to-end).',
        technicalDetail: {
          protocol: 'Automated schema migration sentinel',
          latency: '<5ms schema validation',
          verification: 'Detects unmapped columns and logs schema drift warnings',
          action: 'Ensures backward compatibility with legacy machine formats.'
        }
      },
      {
        num: '5',
        title: 'Graceful Error Isolation:',
        text: 'Prevents single-sensor packet corruption from stalling downstream production line processing.',
        technicalDetail: {
          protocol: 'Write-Ahead Log (WAL) synchronous replication',
          latency: '<22ms disk sync',
          verification: 'Cluster node consistency check across active-replica pair',
          action: 'Guarantees zero data loss on plant power disruptions.'
        }
      }
    ]
  },
  '2-extract': {
    title: '2.2 Data Extraction Engine (High-Throughput Raw Telemetry Pull)',
    badge: 'STAGE 2.2 · EXTRACTION ENGINE',
    desc: 'Non-blocking high-frequency pull daemons extracting raw analog and digital telemetry from automated optical inspection machines, screwdrivers, and PLCs.',
    sources: 'OPC-UA Daemons, Modbus TCP, Beckhoff TwinCAT, S7 Comm Protocol',
    tables: 'staging_raw_telemetry, staging_inspection_frames, dim_station',
    steps: [
      {
        num: '1',
        title: 'Asynchronous Polling Daemons:',
        text: 'Non-blocking asynchronous workers query factory equipment caches every 10ms.',
        technicalDetail: {
          protocol: 'Database Change Data Capture (PostgreSQL Debezium / WAL)',
          latency: '<12ms CDC event capture',
          verification: 'LSN sequence continuity check',
          action: 'Captures insert and update events without locking source tables.'
        }
      },
      {
        num: '2',
        title: 'Change Data Capture (CDC):',
        text: 'Captures incremental inserts and updates from MES and SAP transaction logs without table locking.',
        technicalDetail: {
          protocol: 'SMB file system inotify event hook',
          latency: '<25ms detection',
          verification: 'MD5 hash comparison against parsed file registry',
          action: 'Pulls newly saved inspection spreadsheets immediately on save.'
        }
      },
      {
        num: '3',
        title: 'Edge Buffer & Redis In-Memory Queuing:',
        text: 'Temporarily buffers high-velocity AOI high-resolution optical frames.',
        technicalDetail: {
          protocol: 'High-frequency OPC-UA subscription listener',
          latency: '<8ms packet receive',
          verification: 'Station online status and packet heartbeat flag',
          action: 'Streams live SPI solder paste volume readings continuously.'
        }
      },
      {
        num: '4',
        title: 'Network Partition Resiliency:',
        text: 'Stores offline telemetry locally on edge industrial PCs during plant WAN interruptions.',
        technicalDetail: {
          protocol: 'HTTP/2 REST poll fallback worker',
          latency: '<100ms fallback cycle',
          verification: 'HTTP 200 OK and valid JSON envelope validation',
          action: 'Extracts offline batch data when primary push webhook fails.'
        }
      },
      {
        num: '5',
        title: 'Backpressure Flow Control:',
        text: 'Regulates extraction throughput based on downstream database write saturation.',
        technicalDetail: {
          protocol: 'Dead-letter extraction queue monitor',
          latency: '<50ms re-try loop',
          verification: 'Exponential backoff retry with max 3 attempts',
          action: 'Alerts data engineering team if extraction endpoint unreachable.'
        }
      }
    ]
  },
  '2-transform': {
    title: '2.3 Transformation & Normalization Engine (Schema Aligner & SPC Logic)',
    badge: 'STAGE 2.3 · DATA TRANSFORMATION',
    desc: 'Mathematical and schema transformation engine calculating real-time 3-sigma statistical process control (SPC) boundaries, Cpk, and defect severity levels.',
    sources: 'Python Polars / NumPy DataFrames, Statistical SPC Math Kernel, ISO 2859-1 Rules',
    tables: 'fact_spc_reading, fact_inspection_event, dim_defect_code',
    steps: [
      {
        num: '1',
        title: 'Measurement Unit Standardization:',
        text: 'Converts Imperial/Metric sensor readings into standardized SI units (μm, mm, N·m, °C).',
        technicalDetail: {
          protocol: 'Columnar vectorized unit conversion engine',
          latency: '<18ms transform cycle',
          verification: 'Translates mils to micrometers and Fahrenheit to Celsius',
          action: 'Guarantees ISO standard dimensional units across all lines.'
        }
      },
      {
        num: '2',
        title: 'Real-Time 3-Sigma Statistical Computation:',
        text: 'Computes rolling mean, standard deviation, Cp, and Cpk across 50-sample moving windows.',
        technicalDetail: {
          protocol: 'Automated deduplication hash algorithm (MurmurHash3)',
          latency: '<6ms hash compute',
          verification: 'Eliminates duplicate board scan events from retry bursts',
          action: 'Maintains exact 1:1 parity between physical board and database event.'
        }
      },
      {
        num: '3',
        title: 'Defect Code Categorization:',
        text: 'Normalizes vendor-specific error codes into standardized IPC-A-610 Class 3 defect taxonomies.',
        technicalDetail: {
          protocol: 'Nelson Rule statistical scoring kernel',
          latency: '<35ms per lot sample',
          verification: 'Calculates rolling standard deviation and Cp/Cpk indices',
          action: 'Tags each inspection event with immediate statistical drift score.'
        }
      },
      {
        num: '4',
        title: 'Outlier Filtering & Noise Suppression:',
        text: 'Detects and scrubs transient electrical noise spikes using Savitzky-Golay filtering.',
        technicalDetail: {
          protocol: 'Cross-system component genealogy stitcher',
          latency: '<28ms SQL join',
          verification: 'Validates supplier reel ID with SMT feeder assignment',
          action: 'Enriches defect record with exact reel lot number and vendor identity.'
        }
      },
      {
        num: '5',
        title: 'Line & Shift Correlation:',
        text: 'Enriches raw measurements with active shift roster, line ID, and supervisor ID metadata.',
        technicalDetail: {
          protocol: 'Data cleansing quarantine router',
          latency: '<10ms route evaluation',
          verification: 'Catches negative solder heights and impossible temperatures',
          action: 'Redirects erroneous rows to staging_quarantine for audit.'
        }
      }
    ]
  },
  '2-load': {
    title: '2.4 Atomic Lakehouse Loading (ACID Ingestion & Deduplication)',
    badge: 'STAGE 2.4 · LAKEHOUSE LOADING',
    desc: 'Bulk loader streaming high-volume transaction records into PostgreSQL with zero duplicate entries and guaranteed relational integrity.',
    sources: 'PostgreSQL COPY Streams, PgBouncer Session Pools, WAL Replication',
    tables: 'fact_inspection_event, fact_spc_reading, dim_pcba_serial',
    steps: [
      {
        num: '1',
        title: 'High-Speed Batch Ingestion:',
        text: 'Utilizes binary streaming COPY protocol to ingest up to 25,000 rows/second with minimal CPU overhead.',
        technicalDetail: {
          protocol: 'PostgreSQL binary COPY protocol streaming',
          latency: '<55ms per 10k rows',
          verification: 'Foreign key reference validation against dimension tables',
          action: 'Bulk-loads processed records directly into fact_inspection_event.'
        }
      },
      {
        num: '2',
        title: 'Strict ACID Relational Enforcement:',
        text: 'Wraps multi-table insertions inside atomic transactions to eliminate partial or corrupted writes.',
        technicalDetail: {
          protocol: 'Partitioned table router (Monthly / Facility)',
          latency: '<8ms partition select',
          verification: 'Timestamp boundary constraint verification',
          action: 'Directs records to correct partition (e.g., fact_inspection_2026_11).'
        }
      },
      {
        num: '3',
        title: 'Duplicate Record Deduplication:',
        text: 'Resolves duplicate serial transmissions using composite primary key upsert conflict logic.',
        technicalDetail: {
          protocol: 'Asynchronous index maintenance updater',
          latency: '<30ms index refresh',
          verification: 'B-tree index balance and BRIN block range integrity',
          action: 'Ensures sub-second dashboard query speeds on live analytical views.'
        }
      },
      {
        num: '4',
        title: 'Table Partitioning & Index Maintenance:',
        text: 'Routes inspection timestamps into monthly partitioned tables for lightning-fast range queries.',
        technicalDetail: {
          protocol: 'Materialized view fast refresh trigger',
          latency: '<90ms view update',
          verification: 'Recomputes rolling 24-hour yield summary statistics',
          action: 'Updates executive cockpit KPIs and line-level yield gauges.'
        }
      },
      {
        num: '5',
        title: 'Real-Time Replication to Read Replicas:',
        text: 'Synchronizes transactions to hot analytical replicas for zero-lag dashboard reporting.',
        technicalDetail: {
          protocol: 'Audit trail transaction logger',
          latency: '<5ms append time',
          verification: 'Cryptographic transaction ID generation',
          action: 'Logs batch load metrics into audit_pipeline_execution_log.'
        }
      }
    ]
  },
  '2-tools': {
    title: '2.5 Industrial ETL Orchestrators (SSIS, ADF & Python Micro-Loaders)',
    badge: 'STAGE 2.5 · ETL ORCHESTRATION',
    desc: 'Enterprise ETL workflow engines orchestrating bulk data transfers between legacy on-premise test racks and modern cloud analytics.',
    sources: 'SQL Server Integration Services (SSIS), Azure Data Factory (ADF), Prefect, RPA Robots',
    tables: 'etl_pipeline_runs, pipeline_watermarks, staging_job_status',
    steps: [
      {
        num: '1',
        title: 'Hybrid Cloud Orchestration:',
        text: 'Triggers scheduled bulk syncs between on-premise factory servers and cloud data warehouses.',
        technicalDetail: {
          protocol: 'SSIS / Azure Data Factory (ADF) REST trigger',
          latency: '<250ms job trigger',
          verification: 'Pipeline execution token and run ID verification',
          action: 'Coordinates enterprise data flows between on-prem and cloud lakehouse.'
        }
      },
      {
        num: '2',
        title: 'RPA Screen Scraping for Legacy Test Benches:',
        text: 'Deploys robotic process automation to extract test results from legacy Windows XP testing rigs.',
        technicalDetail: {
          protocol: 'Automated RPA extraction bot (UiPath / Playwright)',
          latency: '<1.8s web scrape cycle',
          verification: 'OCR visual verification of legacy machine displays',
          action: 'Automates data harvest from legacy non-networked testing stations.'
        }
      },
      {
        num: '3',
        title: 'Pipeline DAG Scheduling:',
        text: 'Orchestrates directed acyclic graphs (DAGs) coordinating extraction, transformation, and validation phases.',
        technicalDetail: {
          protocol: 'FastAPI Async Background Task Engine',
          latency: '<5ms process dispatch',
          verification: 'Worker process concurrency and health telemetry',
          action: 'Dispatches non-blocking transform tasks to background worker pool.'
        }
      },
      {
        num: '4',
        title: 'SLA Monitoring & Failure Alerts:',
        text: 'Emits immediate alerts if data pipeline latency exceeds 30 seconds from line execution.',
        technicalDetail: {
          protocol: 'Redis Pub/Sub message broker',
          latency: '<3ms message dispatch',
          verification: 'Consumer group acknowledgment check',
          action: 'Broadcasts pipeline completion events to downstream microservices.'
        }
      },
      {
        num: '5',
        title: 'Automated Retry & Self-Healing:',
        text: 'Reruns failed micro-batches with exponential backoff on network timeout.',
        technicalDetail: {
          protocol: 'Prometheus / Grafana pipeline health telemetry',
          latency: '<1s metric scrape',
          verification: 'Monitors pipeline latency, throughput, and error rates',
          action: 'Triggers DevOps alert if ingestion pipeline latency exceeds 500ms.'
        }
      }
    ]
  },

  // STAGE 3: DATA & BUSINESS LAYER (DATA WAREHOUSE / SEMANTIC MODEL)
  '3-all': {
    title: '3. Data & Business Layer (Warehouse & Semantic Model)',
    badge: 'STAGE 3 · SEMANTIC MODEL',
    desc: 'Centralized Single Source of Truth hosting star schema facts, dimensions, and semantic business logic for real-time quality and operational metrics.',
    sources: 'Neon Cloud PostgreSQL 16, PgBouncer Pooling, Star Schema Views',
    tables: 'fact_inspection_event, dim_station, dim_pcba_serial, fact_spc_reading',
    steps: [
      {
        num: '1',
        title: 'Cleaned & Integrated Lakehouse:',
        text: 'Unifies 75,000+ inspection events and genealogy traces into an atomic relational model.',
        technicalDetail: {
          protocol: 'Star-schema dimensional modeling architecture',
          latency: '<10ms query execution',
          verification: '100% referential integrity with zero orphan fact records',
          action: 'Forms unified analytical single source of truth across all plants.'
        }
      },
      {
        num: '2',
        title: 'Semantic Metric Logic:',
        text: 'Computes First-Pass Yield (FPY), Station Cpk, defect rejection rates, and scrap costs on demand.',
        technicalDetail: {
          protocol: 'Automated schema conformance engine',
          latency: '<15ms verification',
          verification: 'Enforces consistent column data types and dimension keys',
          action: 'Unifies disparate plant nomenclatures into standardized ontology.'
        }
      },
      {
        num: '3',
        title: 'Star Schema Architecture:',
        text: 'Optimized dimension tables (dim_station, dim_manufacturing_line, dim_pcba_serial) mapped to transaction fact tables.',
        technicalDetail: {
          protocol: 'Neon PostgreSQL 16 serverless compute engine',
          latency: '<25ms p95 response',
          verification: 'Automatic compute scaling up to 16 vCPUs during peak shifts',
          action: 'Maintains blazing performance under heavy multi-engineer querying.'
        }
      },
      {
        num: '4',
        title: 'Real-Time Materialization:',
        text: 'Cached analytical views deliver sub-second query execution for dashboards and AI agents.',
        technicalDetail: {
          protocol: 'Materialized rolling window aggregate engine',
          latency: '<45ms aggregation refresh',
          verification: 'Precomputes hourly yield, scrap rates, and FPY metrics',
          action: 'Supplies instant metrics to Power BI, Tableau, and executive dashboards.'
        }
      },
      {
        num: '5',
        title: 'Data Lineage & Governance:',
        text: 'Enforces auditability and traceability from raw sensor telemetry to executive KPI reporting.',
        technicalDetail: {
          protocol: 'Role-Based Access Control (RBAC) security layer',
          latency: '<2ms authorization check',
          verification: 'Row-Level Security (RLS) filtering by facility and user role',
          action: 'Guarantees plant data isolation and compliance with ISO 27001.'
        }
      }
    ]
  },
  '3-cleaned': {
    title: '3.1 Cleaned & Integrated Data Lakehouse (Single Source of Truth)',
    badge: 'STAGE 3.1 · INTEGRATED LAKEHOUSE',
    desc: 'Certified single source of truth containing reconciled inspection results, verified component genealogies, and calibrated test records.',
    sources: 'Neon PostgreSQL 16 Enterprise, 75,000+ Unified Serials, ACID Star Schema',
    tables: 'fact_inspection_event, dim_station, dim_manufacturing_line, dim_pcba_serial',
    steps: [
      {
        num: '1',
        title: 'Unified Enterprise Lakehouse:',
        text: 'Reconciles disparate manufacturing, quality, and supply-chain streams into one source of truth.',
        technicalDetail: {
          protocol: 'Single Source of Truth (SSOT) data consolidation',
          latency: '<12ms view query',
          verification: 'Deduplication across ERP, MES, and AOI feeds complete',
          action: 'Presents unified view of quality data across all production stages.'
        }
      },
      {
        num: '2',
        title: 'Complete Serial Genealogy:',
        text: 'Tracks each PCB serial from bare board laser etch, solder stencil, SMT pick-and-place, reflow, to final box-build.',
        technicalDetail: {
          protocol: 'Historical versioning (SCD Type 2)',
          latency: '<15ms record update',
          verification: 'Maintains start_date, end_date, and is_current flags for stations',
          action: 'Preserves historical line configuration snapshots during station retools.'
        }
      },
      {
        num: '3',
        title: 'Immutable Quality Records:',
        text: 'Protects test results and inspection images with cryptographic hashes for aerospace & medical regulatory compliance.',
        technicalDetail: {
          protocol: 'Defect taxonomy standardizer (IPC-A-610 Class 3)',
          latency: '<8ms taxonomy map',
          verification: 'Maps vendor defect descriptions to standardized defect codes',
          action: 'Enables uniform Pareto analysis across disparate machine brands.'
        }
      },
      {
        num: '4',
        title: 'High-Concurrency PgBouncer Pooling:',
        text: 'Serves concurrent analytical queries from dashboards and AI agents without database locks.',
        technicalDetail: {
          protocol: 'Data lineage graph tracking (OpenLineage)',
          latency: '<20ms lineage emit',
          verification: 'Traces data transformations from raw ingest to final KPI',
          action: 'Provides audit-proof lineage for regulatory compliance.'
        }
      },
      {
        num: '5',
        title: 'Continuous Data Quality Profiling:',
        text: 'Automatically audits row counts, foreign key constraints, and null percentages every hour.',
        technicalDetail: {
          protocol: 'Automated data freshness heartbeat watcher',
          latency: '<1s polling interval',
          verification: 'Verifies latest record timestamp is within 30 seconds of real-time',
          action: 'Alerts operations if data ingestion pipeline becomes stale.'
        }
      }
    ]
  },
  '3-semantic': {
    title: '3.2 Business & Semantic Model (Quality KPIs, First-Pass Yield & Cpk)',
    badge: 'STAGE 3.2 · SEMANTIC MODEL',
    desc: 'Centralized semantic layer standardizing manufacturing KPI equations, First-Pass Yield (FPY), Process Capability (Cpk), and Scrap Costs.',
    sources: 'dbt Semantic Layer, Dynamic SQL Views, Formula Engine (FPY, DPMO, OEE)',
    tables: 'fact_inspection_event, fact_spc_reading, dim_defect_code, dim_station',
    steps: [
      {
        num: '1',
        title: 'Standardized KPI Calculation Engine:',
        text: 'Houses centralized business logic for First-Pass Yield (FPY), Defect Parts Per Million (DPMO), and Scrap Cost.',
        technicalDetail: {
          protocol: 'Calculated metric definition engine',
          latency: '<5ms calculation',
          verification: 'Formulas verified against corporate quality engineering standards',
          action: 'Computes FPY = (Total_Passed / Total_Inspected) * 100 dynamically.'
        }
      },
      {
        num: '2',
        title: 'Six Sigma Statistical Formulas:',
        text: 'Dynamically calculates process capability indices (Cp, Cpk, Pp, Ppk) based on USL/LSL tolerance bands.',
        technicalDetail: {
          protocol: 'Cpk / Ppk statistical capability modeling kernel',
          latency: '<30ms calculation',
          verification: 'Validates minimum 30-sample subgroup size before computation',
          action: 'Computes real-time process capability index for critical dimensions.'
        }
      },
      {
        num: '3',
        title: 'Multi-Plant Hierarchy Modeling:',
        text: 'Aggregates metrics hierarchically: Plant > Production Line > Station > Component Lot > Serial.',
        technicalDetail: {
          protocol: 'Customer SLA contract threshold mapper',
          latency: '<10ms evaluation',
          verification: 'Links customer account ID with contract yield and scrap thresholds',
          action: 'Tags production orders with customized customer quality risk ratings.'
        }
      },
      {
        num: '4',
        title: 'Cost-of-Poor-Quality (COPQ) Modeling:',
        text: 'Maps component rejection codes to unit scrap costs and rework labor hours.',
        technicalDetail: {
          protocol: 'Shift & operator performance normalization model',
          latency: '<15ms query execution',
          verification: 'Adjusts metrics for shift duration and station complexity',
          action: 'Delivers fair, objective productivity and quality benchmarks across shifts.'
        }
      },
      {
        num: '5',
        title: 'Consistent Business Definition Enforcement:',
        text: 'Guarantees that Power BI, Tableau, and Claude AI reports report 100% identical numbers.',
        technicalDetail: {
          protocol: 'Semantic layer metadata dictionary service',
          latency: '<4ms metadata lookup',
          verification: 'Serves column descriptions and business definitions to BI tools',
          action: 'Powers natural language text-to-SQL copilot with rich business context.'
        }
      }
    ]
  },
  '3-aggregated': {
    title: '3.3 Aggregated & Optimized Data Marts (Facts, Dimensions & Rollups)',
    badge: 'STAGE 3.3 · OPTIMIZED DATA MARTS',
    desc: 'Pre-computed rollups and partitioned star schema views providing lightning-fast sub-50ms query responses for operational cockpits.',
    sources: 'PostgreSQL Materialized Views, BRIN & B-Tree Indexes, Columnar Aggregates',
    tables: 'fact_quality_daily_rollup, dim_supplier_lot, dim_product_catalog, fact_spc_reading',
    steps: [
      {
        num: '1',
        title: 'Star Schema Dimension Tables:',
        text: 'Houses fast-lookup dimensions (dim_station, dim_pcba_serial, dim_defect_code, dim_manufacturing_line).',
        technicalDetail: {
          protocol: 'Pre-aggregated rollup cube engine',
          latency: '<20ms slice-and-dice',
          verification: 'Cross-sums match raw transactional totals exactly',
          action: 'Provides instant sub-second response for multi-year trend queries.'
        }
      },
      {
        num: '2',
        title: 'Hourly & Shift Rollup Aggregations:',
        text: 'Pre-aggregates millions of inspection ticks into shift-level yield summaries for instant UI rendering.',
        technicalDetail: {
          protocol: 'Hourly line yield & throughput snapshotter',
          latency: '<35ms snapshot capture',
          verification: 'Calculates hourly deltas against scheduled shift targets',
          action: 'Populates executive dashboard gauges and line monitoring displays.'
        }
      },
      {
        num: '3',
        title: 'Optimized Multi-Column Indexing:',
        text: 'Indexes high-cardinality filters (serial_number, created_at, defect_severity) for <50ms response times.',
        technicalDetail: {
          protocol: 'Supplier component defect Pareto aggregator',
          latency: '<40ms aggregation',
          verification: 'Ranks top 5 defect categories and contributing supplier lots',
          action: 'Feeds automated supplier quality scorecards and containment workflows.'
        }
      },
      {
        num: '4',
        title: 'Materialized View Auto-Refresh:',
        text: 'Incrementally refreshes analytical summary tables every 60 seconds as new inspection events arrive.',
        technicalDetail: {
          protocol: 'Root-cause correlation matrix pre-computer',
          latency: '<60ms matrix build',
          verification: 'Computes Pearson correlation coefficients across station variables',
          action: 'Enables immediate root-cause isolation without runtime table scans.'
        }
      },
      {
        num: '5',
        title: 'Storage Optimization & Archival:',
        text: 'Compresses historical facts older than 90 days into columnar archives while keeping real-time metrics hot.',
        technicalDetail: {
          protocol: 'Automated cache invalidation controller',
          latency: '<5ms cache purge',
          verification: 'Purges cached aggregates immediately upon new batch ingestion',
          action: 'Guarantees reports and dashboards always reflect the freshest data.'
        }
      }
    ]
  },

  // STAGE 4: CONSUMPTION (BI / REPORTING / APPS)
  '4-all': {
    title: '4. Consumption Layer (BI, Reporting & Custom Apps)',
    badge: 'STAGE 4 · BI & REPORTING',
    desc: 'Delivers real-time executive reports, interactive Power BI / Tableau dashboards, custom web applications, and autonomous AI agent interfaces.',
    sources: 'Power BI, Tableau, React 18 Executive Web App, Anthropic Claude 3.5 Sonnet Q&A',
    tables: 'email_notification_logs, user_audit_log, fact_inspection_event',
    steps: [
      {
        num: '1',
        title: 'Executive Dashboards:',
        text: 'Powers interactive Power BI and Tableau operational cockpits for plant directors and engineering leads.',
        technicalDetail: {
          protocol: 'Multi-channel consumption gateway (BI / REST / Web)',
          latency: '<15ms gateway route',
          verification: 'Token authentication and CORS origin validation',
          action: 'Serves optimized quality intelligence across dashboards and apps.'
        }
      },
      {
        num: '2',
        title: 'Live Shop-Floor Web Apps:',
        text: 'Renders responsive React portals for real-time station monitoring, defect logging, and SPC charts.',
        technicalDetail: {
          protocol: 'DirectQuery / Live Connection streaming interface',
          latency: '<80ms query execution',
          verification: 'Bypasses client-side data extraction; runs directly on warehouse',
          action: 'Keeps BI dashboards synchronized with shop-floor reality.'
        }
      },
      {
        num: '3',
        title: 'Autonomous Quality Agent:',
        text: 'Claude 3.5 Sonnet cognitive engine translates natural language quality inquiries into verified SQL queries in <1.2s.',
        technicalDetail: {
          protocol: 'Embedded analytical widgets & web components',
          latency: '<50ms widget render',
          verification: 'Responsive layout adapts across desktop, tablet, and mobile',
          action: 'Delivers interactive quality telemetry directly into plant intranet.'
        }
      },
      {
        num: '4',
        title: 'Pareto & Anomaly Visualizations:',
        text: 'Dynamically highlights top defect drivers (solder bridges, missing components) across production lines.',
        technicalDetail: {
          protocol: 'Automated report scheduling & email burst service',
          latency: '<2.5s report generation',
          verification: 'Validates report recipient lists and attachment PDF integrity',
          action: 'Dispatches daily shift summaries to plant management every morning.'
        }
      },
      {
        num: '5',
        title: 'Role-Based Access Control:',
        text: 'Strict RBAC controls data visibility and export capabilities for inspectors, engineers, and executives.',
        technicalDetail: {
          protocol: 'Executive KPI alerting broadcast channel',
          latency: '<100ms broadcast',
          verification: 'Pushes alerts when FPY drops below target threshold (>95%)',
          action: 'Pushes instant notifications to Plant Managers and Quality Directors.'
        }
      }
    ]
  },
  '4-reports': {
    title: '4.1 Enterprise Reports & Operational Dashboards (Cross-Line Cockpits)',
    badge: 'STAGE 4.1 · REPORTING & DASHBOARDS',
    desc: 'Unified operational reporting portal providing cross-facility yield benchmarking, Pareto defect rankings, and automated shift handover reports.',
    sources: 'DirectQuery Connectors, Real-Time WebSockets, Embedded Iframes, Executive Cockpits',
    tables: 'fact_inspection_event, fact_spc_reading, email_notification_logs, user_audit_log',
    steps: [
      {
        num: '1',
        title: 'Live Executive Cockpits:',
        text: 'Displays real-time plant throughput, line yield gauges, and scrap financial metrics on large factory monitors.',
        technicalDetail: {
          protocol: 'Interactive executive dashboard engine',
          latency: '<120ms initial render',
          verification: 'Real-time WebSocket connection to backend event stream',
          action: 'Visualizes overall plant yield, scrap cost, and defect Pareto live.'
        }
      },
      {
        num: '2',
        title: 'Shift Supervisor Drilldowns:',
        text: 'Allows production supervisors to click into specific stations (e.g. SMT-L2 AOI) to inspect live failure causes.',
        technicalDetail: {
          protocol: 'Drill-through operational report explorer',
          latency: '<60ms drill query',
          verification: 'Preserves filter context from plant level down to board serial',
          action: 'Allows engineers to click any chart bar to see underlying serial numbers.'
        }
      },
      {
        num: '3',
        title: 'Automated Shift End Reports:',
        text: 'Generates PDF and CSV shift summary reports delivered automatically to engineering leadership at shift end.',
        technicalDetail: {
          protocol: 'Automated weekly management deck generator',
          latency: '<3.0s deck compilation',
          verification: 'Compiles PowerPoint and PDF decks with verified metrics',
          action: 'Sends weekly quality performance review decks to executive leadership.'
        }
      },
      {
        num: '4',
        title: 'Defect Pareto Visualizations:',
        text: 'Highlights top defect classifications (solder bridging, component tombstoning) in real-time rank order.',
        technicalDetail: {
          protocol: 'Cross-facility benchmarking dashboard',
          latency: '<95ms comparative query',
          verification: 'Normalizes metrics across Bangalore and Chennai production lines',
          action: 'Highlights best-performing lines to standardize manufacturing practices.'
        }
      },
      {
        num: '5',
        title: 'Cross-Line Benchmarking:',
        text: 'Compares performance and yield metrics between identical production lines in Bangalore vs Chennai.',
        technicalDetail: {
          protocol: 'Export-to-Excel / CSV compliance engine',
          latency: '<200ms export generation',
          verification: 'Applies watermarking and audit logging to exported spreadsheets',
          action: 'Ensures data security and compliance during customer audit inspections.'
        }
      }
    ]
  },
  '4-pbi': {
    title: '4.2 Microsoft Power BI DirectQuery Integration (DAX Semantics & RLS)',
    badge: 'STAGE 4.2 · MICROSOFT POWER BI',
    desc: 'Native Power BI dataset connected via DirectQuery to Neon PostgreSQL with pre-built DAX measures and row-level security.',
    sources: 'Power BI Service, DirectQuery Gateway, DAX Semantic Measure Library',
    tables: 'fact_inspection_event, dim_station, dim_pcba_serial, dim_defect_code',
    steps: [
      {
        num: '1',
        title: 'DirectQuery Zero-Latency Connection:',
        text: 'Connects Power BI directly to Neon PostgreSQL lakehouse without caching or data delays.',
        technicalDetail: {
          protocol: 'Microsoft Power BI DirectQuery / Power BI REST API',
          latency: '<100ms visual query',
          verification: 'Optimized DAX measures running directly against Neon PostgreSQL',
          action: 'Powers corporate Power BI reports with live zero-latency data.'
        }
      },
      {
        num: '2',
        title: 'Pre-Built DAX Measures:',
        text: 'Standardizes yield, rolling Cpk, and scrap value measures across corporate workspace reports.',
        technicalDetail: {
          protocol: 'Automated Power BI semantic model scheduled refresh',
          latency: '<45s incremental refresh',
          verification: 'Validates partition boundaries and row count parity',
          action: 'Refreshes historical trend models on scheduled 15-minute intervals.'
        }
      },
      {
        num: '3',
        title: 'Row-Level Security (RLS):',
        text: 'Enforces plant-level and department-level data filtering based on the signed-in Microsoft Entra ID.',
        technicalDetail: {
          protocol: 'Row-Level Security (RLS) in Power BI Service',
          latency: '<5ms identity check',
          verification: 'Restricts plant view access based on user Azure AD security groups',
          action: 'Ensures contract manufacturing clients only see their own PCB batches.'
        }
      },
      {
        num: '4',
        title: 'Scheduled & Push Data Refresh:',
        text: 'Triggers instant tile refreshes whenever significant quality anomalies or line stoppages occur.',
        technicalDetail: {
          protocol: 'Power BI Embedded iframe / REST SDK integration',
          latency: '<80ms embed load',
          verification: 'Generates secure embed tokens with 1-hour expiry',
          action: 'Embeds Power BI visuals directly into custom plant intranet portals.'
        }
      },
      {
        num: '5',
        title: 'Executive Mobile BI App:',
        text: 'Provides responsive executive dashboards formatted for mobile phones and tablets.',
        technicalDetail: {
          protocol: 'Mobile Power BI app optimization layout',
          latency: '<50ms card render',
          verification: 'Renders portrait KPI cards for executive mobile inspection',
          action: 'Enables executives to monitor Bengaluru and Chennai lines from anywhere.'
        }
      }
    ]
  },
  '4-tableau': {
    title: '4.3 Tableau Server & Online Analytics Integration (LODs & Hyper Engine)',
    badge: 'STAGE 4.3 · TABLEAU ANALYTICS',
    desc: 'Enterprise Tableau dashboards delivering visual exploratory analysis, multi-dimensional scatter plots, and process drift distributions.',
    sources: 'Tableau Hyper Engine, Live PostgreSQL JDBC Driver, Custom Tableau LOD Calculations',
    tables: 'fact_inspection_event, fact_spc_reading, dim_manufacturing_line',
    steps: [
      {
        num: '1',
        title: 'High-Dimensional Visual Exploration:',
        text: 'Enables quality engineers to perform multi-variable scatter plots, box plots, and heatmaps.',
        technicalDetail: {
          protocol: 'Tableau Server REST API / Hyper Data Extract API',
          latency: '<110ms viz update',
          verification: 'Validates Tableau live connection credentials and SSL handshake',
          action: 'Supplies live quality metrics to Tableau Server and Tableau Cloud.'
        }
      },
      {
        num: '2',
        title: 'Level of Detail (LOD) Calculations:',
        text: 'Computes complex fixed-station baseline comparisons and supplier lot variability across months.',
        technicalDetail: {
          protocol: 'Tableau workbook parameter driven drilldowns',
          latency: '<40ms parameter eval',
          verification: 'Filters inspection events by date range, station, and defect code',
          action: 'Enables statistical engineers to conduct deep exploratory data analysis.'
        }
      },
      {
        num: '3',
        title: 'Tableau Data Storytelling:',
        text: 'Automatically generates weekly quality governance review slides with annotated anomalies.',
        technicalDetail: {
          protocol: 'Tableau Server automated alert subscriptions',
          latency: '<500ms trigger check',
          verification: 'Evaluates user-configured alert thresholds on Cpk metrics',
          action: 'Dispatches email alerts to quality engineers when process Cpk < 1.33.'
        }
      },
      {
        num: '4',
        title: 'Embedded Quality Visuals:',
        text: 'Embeds interactive Tableau viz frames directly into the factory operations management portal.',
        technicalDetail: {
          protocol: 'Tableau JavaScript API embedded dashboard',
          latency: '<75ms viz render',
          verification: 'Bi-directional filter communication between web app and viz',
          action: 'Synchronizes web UI selections with embedded Tableau worksheets.'
        }
      },
      {
        num: '5',
        title: 'Automated Subscriptions & PDF Bursting:',
        text: 'Dispatches weekly executive PDF digests to plant directors every Monday at 07:00 AM.',
        technicalDetail: {
          protocol: 'Optimized Tableau workbook performance profiling',
          latency: '<15ms query plan',
          verification: 'Ensures all Tableau queries leverage database indexes efficiently',
          action: 'Eliminates slow report load times across enterprise user base.'
        }
      }
    ]
  },
  '4-apps': {
    title: '4.4 Custom Quality Web Applications & AI Agent Portals (React & Claude 3.5)',
    badge: 'STAGE 4.4 · CUSTOM WEB APPS & AI',
    desc: 'High-performance React 18 single page application coupled with an autonomous Claude 3.5 Sonnet agent for conversational shop-floor SQL query generation.',
    sources: 'React 18 SPA, Vite 5, Tailwind/Custom CSS, FastAPI REST, Claude 3.5 Sonnet Agent',
    tables: 'fact_inspection_event, quality_containment_orders, risk_alerts, user_audit_log',
    steps: [
      {
        num: '1',
        title: 'Ultra-Fast Shop-Floor React App:',
        text: 'Sub-millisecond responsive UI for station operators to record manual inspections and review live tolerances.',
        technicalDetail: {
          protocol: 'React 18 / Vite high-performance web frontend',
          latency: '<16ms 60fps render loop',
          verification: 'Optimized virtualized lists for smooth scrolling of 10k records',
          action: 'Delivers lightning-fast, responsive user experience for shop-floor ops.'
        }
      },
      {
        num: '2',
        title: 'Autonomous AI Quality Assistant:',
        text: 'Claude 3.5 Sonnet cognitive engine converts natural language inquiries into verified PostgreSQL queries.',
        technicalDetail: {
          protocol: 'FastAPI asynchronous REST & Server-Sent Events (SSE)',
          latency: '<10ms stream push',
          verification: 'Persistent HTTP/2 connection with automated client reconnect',
          action: 'Streams live inspection events and anomaly alerts in real-time.'
        }
      },
      {
        num: '3',
        title: 'Interactive Defect Simulator:',
        text: 'Allows quality directors to simulate scrap cost reductions and yield improvements under different CAPA actions.',
        technicalDetail: {
          protocol: 'Natural language Text-to-SQL Copilot UI widget',
          latency: '<850ms query cycle',
          verification: 'Schema-aware SQL generation with safe read-only execution gate',
          action: 'Enables non-technical managers to ask questions in plain English.'
        }
      },
      {
        num: '4',
        title: 'Real-Time Sound & Visual Alerts:',
        text: 'Emits immediate audible and visual chimes on shop-floor terminals when 3 consecutive defects occur.',
        technicalDetail: {
          protocol: 'Interactive quality containment action portal',
          latency: '<25ms action commit',
          verification: 'Requires two-engineer digital sign-off before releasing holds',
          action: 'Enforces closed-loop governance for quarantine releases.'
        }
      },
      {
        num: '5',
        title: 'Zero-Trust Audit Logging:',
        text: 'Records every operator action, filter change, and manual override into user_audit_log with timestamp and IP.',
        technicalDetail: {
          protocol: 'Progressive Web App (PWA) offline cache support',
          latency: '<5ms local cache hit',
          verification: 'Service worker syncs offline audits when connectivity restores',
          action: 'Allows quality auditors to conduct line audits on handheld tablets.'
        }
      }
    ]
  },

  // STAGE 5: BUSINESS OUTCOME (INSIGHTS & ACTIONS)
  '5-all': {
    title: '5. Business Outcome (Insights, Alerts & Operational Yield)',
    badge: 'STAGE 5 · INSIGHTS & ACTIONS',
    desc: 'Translates analytical intelligence into closed-loop business outcomes: real-time data-driven decisions, automated threshold alerts, and high yield impact.',
    sources: 'Business Impact Protocols, Automated Email Escalations, Webhook Triggers, ISO 9001 / IATF 16949 Audits',
    tables: 'quality_containment_orders, capa_investigations, risk_alerts',
    steps: [
      {
        num: '1',
        title: 'Data-Driven Strategic Decisions:',
        text: 'Plant leadership leverages historical and real-time yield trends to optimize line scheduling and equipment allocation.',
        technicalDetail: {
          protocol: 'Closed-loop business outcome orchestration engine',
          latency: '<50ms orchestration cycle',
          verification: 'Validates business rules and approval thresholds before dispatch',
          action: 'Translates quality intelligence into autonomous operational actions.'
        }
      },
      {
        num: '2',
        title: 'Automated Anomaly & Threshold Alerts:',
        text: 'Dispatches instant P1 alerts to engineering leads when solder paste drift or coplanarity exceeds 3σ thresholds.',
        technicalDetail: {
          protocol: 'Autonomous lot quarantine & line pause triggers',
          latency: '<120ms line interlock',
          verification: 'Integrates with PLC safety gates and MES lot hold tables',
          action: 'Halts defective material propagation before assembly into final product.'
        }
      },
      {
        num: '3',
        title: 'Autonomous Containment Directives:',
        text: 'Triggers rapid lot quarantine and CAPA investigations to halt defective material propagation.',
        technicalDetail: {
          protocol: 'Automated CAPA (Corrective Action) generator',
          latency: '<180ms CAPA creation',
          verification: 'Conforms to ISO 9001 and IATF 16949 8D problem-solving standards',
          action: 'Automatically opens 8D investigation with pre-filled defect telemetry.'
        }
      },
      {
        num: '4',
        title: 'Scrap Loss Mitigation:',
        text: 'Prevents high-cost production scrap, saving >₹2,32,320 in autonomous containment interventions.',
        technicalDetail: {
          protocol: 'Real-time scrap cost avoidance calculator',
          latency: '<20ms calculation',
          verification: 'Multiplies intercepted defective units by BOM unit cost',
          action: 'Tracks cumulative financial savings achieved through early intervention.'
        }
      },
      {
        num: '5',
        title: 'Continuous Quality & Efficiency Gains:',
        text: 'Elevates First-Pass Yield (FPY) toward >95.00% benchmark compliance across Bangalore and Chennai facilities.',
        technicalDetail: {
          protocol: 'Executive OTIF (On-Time In-Full) delivery protector',
          latency: '<45ms impact projection',
          verification: 'Simulates delivery schedule impact and recommends buffer stock',
          action: 'Protects customer delivery commitments and prevents SLA penalties.'
        }
      }
    ]
  },
  '5-decisions': {
    title: '5.1 Data-Driven Strategic Decisions (Real-time Scheduling & Capacity)',
    badge: 'STAGE 5.1 · DATA-DRIVEN DECISIONS',
    desc: 'Data-informed operational decisions utilizing historical yield analytics, station Cpk trends, and supplier quality scorecards to drive production planning.',
    sources: 'Historical Yield Trend Models, Capacity Allocation Algorithms, Real-Time OEE Feeds',
    tables: 'fact_quality_daily_rollup, fact_customer_order, dim_manufacturing_line',
    steps: [
      {
        num: '1',
        title: 'Real-Time Line Scheduling Optimization:',
        text: 'Dynamically reallocates high-mix production lots to the lines with the highest verified Cpk capabilities.',
        technicalDetail: {
          protocol: 'Strategic capacity & line allocation optimizer',
          latency: '<250ms optimization run',
          verification: 'Simulates throughput and yield across Bangalore & Chennai lines',
          action: 'Recommends optimal line scheduling to maximize first-pass yield.'
        }
      },
      {
        num: '2',
        title: 'Predictive Tooling & Nozzle Maintenance:',
        text: 'Recommends proactive SMT placement nozzle changes before feeder mispick rates exceed 0.5%.',
        technicalDetail: {
          protocol: 'Predictive equipment maintenance scheduler',
          latency: '<60ms wear model run',
          verification: 'Calculates squeegee blade wear and nozzle clogging probabilities',
          action: 'Schedules maintenance during shift changeovers before failures occur.'
        }
      },
      {
        num: '3',
        title: 'Supplier Quality Scorecards:',
        text: 'Evaluates incoming component vendor defect rates to negotiate pricing and supplier chargebacks.',
        technicalDetail: {
          protocol: 'Supplier quality rating & allocation engine',
          latency: '<40ms score computation',
          verification: 'Evaluates lot defect rates against agreed AQL tolerance levels',
          action: 'Routes high-reliability aerospace orders to top-performing suppliers.'
        }
      },
      {
        num: '4',
        title: 'Engineering Change Order (ECO) Validation:',
        text: 'Verifies the yield impact of new firmware and solder paste chemistries with statistical A/B testing.',
        technicalDetail: {
          protocol: 'Dynamic inspection sampling frequency controller',
          latency: '<15ms rate adjustment',
          verification: 'Tightens sampling frequency when process drift detected (Skip-lot)',
          action: 'Optimizes inspection labor without compromising quality standards.'
        }
      },
      {
        num: '5',
        title: 'Executive Capital Allocation:',
        text: 'Guides multimillion-dollar SMT line equipment investments using verifiable historical yield bottlenecks.',
        technicalDetail: {
          protocol: 'Continuous improvement ROI tracker',
          latency: '<30ms financial model',
          verification: 'Correlates engineering design changes with long-term yield gains',
          action: 'Validates financial return on capital equipment investments.'
        }
      }
    ]
  },
  '5-alerts': {
    title: '5.2 Automated Quality Alerts & Early Action Dispatch (Threshold & Anomaly)',
    badge: 'STAGE 5.2 · QUALITY ALERTS & ACTIONS',
    desc: 'Autonomous anomaly detection algorithms dispatching multi-channel alerts and initiating containment actions before defects propagate.',
    sources: 'Dynamic Threshold Engine, Gmail / SMTP Relays, Webhook Dispatches, SMS Gateways',
    tables: 'risk_alerts, email_notification_logs, quality_containment_orders',
    steps: [
      {
        num: '1',
        title: 'Sub-Second 3-Sigma Anomaly Detection:',
        text: 'Detects solder paste thickness drift or placement coplanarity outliers in <500ms.',
        technicalDetail: {
          protocol: 'Multi-channel anomaly alerting dispatcher',
          latency: '<800ms alert dispatch',
          verification: 'Prevents alert storms via intelligent deduplication and throttling',
          action: 'Dispatches P1 alerts to on-duty SMT engineers via SMS and email.'
        }
      },
      {
        num: '2',
        title: 'Tier-1 Escalation Dispatch:',
        text: 'Sends instant actionable technical email notifications with root causes to line supervisors and process engineers.',
        technicalDetail: {
          protocol: 'Statistical Process Control (SPC) threshold trigger',
          latency: '<25ms threshold check',
          verification: 'Fires when 3 consecutive points exceed 2-sigma warning limit',
          action: 'Warns technicians of emerging process drift before out-of-spec defects.'
        }
      },
      {
        num: '3',
        title: 'Automated Station Interlock Gate:',
        text: 'Sends an automated signal to line PLCs to halt feeder advancement if 3 consecutive critical defects occur.',
        technicalDetail: {
          protocol: 'Automated customer support early-warning webhook',
          latency: '<1.2s webhook call',
          verification: 'Checks if affected production order impacts delivery commit date',
          action: 'Preemptively notifies CS team with verified delivery impact brief.'
        }
      },
      {
        num: '4',
        title: 'Containment Order Generation:',
        text: 'Instantly creates serialized quarantine containment orders (quality_containment_orders) in the database.',
        technicalDetail: {
          protocol: 'Escalation timer & resolution SLA tracker',
          latency: '<1s timer tick',
          verification: 'Escalates to Quality Director if P1 alert unacknowledged >30 mins',
          action: 'Guarantees rapid response and strict adherence to resolution SLAs.'
        }
      },
      {
        num: '5',
        title: 'Escalation SLA Monitoring:',
        text: 'Tracks resolution SLAs and automatically escalates unresolved alerts to plant quality directors after 30 minutes.',
        technicalDetail: {
          protocol: 'Audit-logged alert acknowledgment recorder',
          latency: '<15ms audit write',
          verification: 'Captures engineer ID, timestamp, and initial containment comment',
          action: 'Records complete resolution history for ISO compliance audits.'
        }
      }
    ]
  },
  '5-impact': {
    title: '5.3 Operational & Business Impact (First-Pass Yield, Scrap Reduction & ROI)',
    badge: 'STAGE 5.3 · OPERATIONAL IMPACT',
    desc: 'Tangible financial and manufacturing yield outcomes delivered by closed-loop AI quality surveillance and human-in-the-loop CAPA governance.',
    sources: 'Autonomous Containment Savings Engine, First-Pass Yield (FPY) Tracker, ISO/IATF Compliance',
    tables: 'fact_inspection_event, fact_spc_reading, quality_containment_orders, capa_investigations',
    steps: [
      {
        num: '1',
        title: 'First-Pass Yield (FPY) Uplift:',
        text: 'Elevates line First-Pass Yield from 87.92% toward >95.00% benchmark compliance across facilities.',
        technicalDetail: {
          protocol: 'First-Pass Yield (FPY) optimization kernel',
          latency: '<35ms metric compute',
          verification: 'Tracks yield progression toward >95% world-class benchmark',
          action: 'Elevates Bengaluru and Chennai line efficiency to top industry decile.'
        }
      },
      {
        num: '2',
        title: 'Scrap Loss Elimination:',
        text: 'Prevents high-cost production scrap and rework cycles, delivering verified savings exceeding ₹2,32,320+.',
        technicalDetail: {
          protocol: 'Scrap reduction & financial savings tracker',
          latency: '<20ms savings calc',
          verification: 'Validates autonomous containment savings against financial ledger',
          action: 'Quantifies exact dollar savings from early defect interception.'
        }
      },
      {
        num: '3',
        title: 'Customer Delivery (OTIF) Protection:',
        text: 'Guarantees on-time, in-full shipment delivery by eliminating late-stage end-of-line containment holds.',
        technicalDetail: {
          protocol: 'Customer return (RMA) prevention sentinel',
          latency: '<40ms risk scoring',
          verification: 'Screens outbound shipments for suspect component lot serials',
          action: 'Prevents defective PCBA units from escaping to customer facilities.'
        }
      },
      {
        num: '4',
        title: 'ISO 9001 / IATF 16949 Audit Readiness:',
        text: 'Provides one-click serialized electronic birth certificates and traceability for audit compliance.',
        technicalDetail: {
          protocol: 'IATF 16949 / ISO 9001 compliance verification',
          latency: '<50ms audit package',
          verification: '100% digital traceability across materials, machines, and tests',
          action: 'Provides instant, error-free compliance packages for customer audits.'
        }
      },
      {
        num: '5',
        title: 'Continuous Quality Kaizen:',
        text: 'Closes the loop from inspection detection to permanent root-cause elimination and operational excellence.',
        technicalDetail: {
          protocol: 'Plant operational excellence KPI leaderboard',
          latency: '<60ms leaderboard update',
          verification: 'Compares OEE, FPY, and MTBF across manufacturing facilities',
          action: 'Drives competitive operational excellence and continuous improvement.'
        }
      }
    ]
  }
};


const PROBLEMS_DETAILS = {
  'prob-1': {
    title: 'Problem 01 · Delays: Stop Production Delays in Real Time',
    badge: '01 · STOP DEFECT DELAYS',
    desc: 'How the AI agent continuously monitors assembly machines, catches defect trends early, and prevents bad parts before they cause production delays.',
    sources: 'Live Machine Cameras, SMT Placement Sensors & Line Telemetry',
    tables: 'Factory Quality Inspections, Machine Health & Defect Records',
    steps: [
      {
        num: '1',
        title: 'Continuous Machine Monitoring:',
        text: 'Constantly checks inspection cameras and machine sensors as circuit boards move down the line.',
        technicalDetail: {
          protocol: 'Direct live connection to production line cameras and equipment sensors',
          latency: 'Real-time (<1 second)',
          verification: 'Confirms sensor accuracy and board serial numbers',
          action: 'Captures every measurement so nothing slips through unnoticed'
        }
      },
      {
        num: '2',
        title: 'Early Error Detection:',
        text: 'Spots tiny measurement drifts early before they turn into actual defective parts.',
        technicalDetail: {
          protocol: 'Compares live readings against standard quality tolerance limits',
          latency: 'Instant analysis in milliseconds',
          verification: 'Verifies multiple consecutive boards before raising a warning',
          action: 'Highlights the exact machine station that is starting to drift'
        }
      },
      {
        num: '3',
        title: 'Instant Operator Warning:',
        text: 'Alerts the machine operator on their screen so they can quickly adjust machine settings.',
        technicalDetail: {
          protocol: 'Visual warning sent directly to the shop-floor terminal',
          latency: 'Under 2 seconds',
          verification: 'Distinguishes between minor variations and critical defects',
          action: 'Shows operator exactly which feeder or nozzle needs attention'
        }
      },
      {
        num: '4',
        title: 'Automatic Line Protection:',
        text: 'Pauses the board feeder if the defect repeats, stopping bad parts from continuing downstream.',
        technicalDetail: {
          protocol: 'Safe electrical signal to pause the conveyor belt feed',
          latency: 'Instant safety interlock',
          verification: 'Confirms machine is safely paused',
          action: 'Prevents defective boards from entering the heating oven'
        }
      },
      {
        num: '5',
        title: 'Quick Maintenance Alert:',
        text: 'Sends a direct alert to maintenance with the exact nozzle or calibration fix needed.',
        technicalDetail: {
          protocol: 'Mobile alert and dashboard task sent to maintenance lead',
          latency: 'Dispatched immediately',
          verification: 'Confirms maintenance lead received the ticket',
          action: 'Tracks the repair so the line restarts quickly with zero scrap'
        }
      }
    ]
  },
  'prob-2': {
    title: 'Problem 02 · Blindspots: Connect All Factory Systems & Files',
    badge: '02 · ALL DATA IN ONE PLACE',
    desc: 'How the AI agent brings together scattered machine sensors, daily Excel spreadsheets, and ERP orders into one single source of truth.',
    sources: 'Factory Machines, Shop-Floor Spreadsheets (CSV/XLSX), ERP & Order Systems',
    tables: 'Unified Manufacturing Database & Component Genealogy',
    steps: [
      {
        num: '1',
        title: 'Automatic File & Data Ingestion:',
        text: 'Automatically reads inspection spreadsheets and machine logs the moment they are saved.',
        technicalDetail: {
          protocol: 'Folder watcher and automatic file parser',
          latency: 'Picks up new files in seconds',
          verification: 'Checks for missing columns or corrupt data',
          action: 'Converts messy spreadsheets into clean, organized tables'
        }
      },
      {
        num: '2',
        title: 'Connects Machine Test Data:',
        text: 'Pulls live test results from optical inspection cameras and circuit testers across lines.',
        technicalDetail: {
          protocol: 'Direct network connectors to factory test equipment',
          latency: 'Live continuous data stream',
          verification: 'Validates test timestamps and machine IDs',
          action: 'Replaces manual paper logs with automatic digital records'
        }
      },
      {
        num: '3',
        title: 'Links Components to Finished Products:',
        text: 'Matches every supplier component lot to the exact finished board barcode.',
        technicalDetail: {
          protocol: 'Barcode and QR code scanning at every workstation',
          latency: 'Instant serial lookup',
          verification: 'Verifies unique serial number for every board',
          action: 'Gives complete end-to-end traceability for every product'
        }
      },
      {
        num: '4',
        title: 'Links Customer Sales Orders:',
        text: 'Connects production progress directly to customer purchase orders and ship dates.',
        technicalDetail: {
          protocol: 'Secure connection to enterprise order management (SAP/ERP)',
          latency: 'Hourly order status updates',
          verification: 'Matches work order quantities with completed units',
          action: 'Shows which customer shipments are affected by any quality issue'
        }
      },
      {
        num: '5',
        title: 'Single Live Dashboard:',
        text: 'Displays all factory quality and production metrics on one shared screen for all teams.',
        technicalDetail: {
          protocol: 'Modern web-based quality management dashboard',
          latency: 'Updates continuously',
          verification: 'Verifies all plants and lines are reporting live data',
          action: 'Eliminates blindspots so plant managers see everything in real time'
        }
      }
    ]
  },
  'prob-3': {
    title: 'Problem 03 · Disruptions: Instant Root Cause Identification',
    badge: '03 · INSTANT ROOT CAUSE',
    desc: 'How the AI agent analyzes quality drops in seconds and pinpoints whether the issue was caused by machine calibration, operator error, or a faulty supplier batch.',
    sources: 'Historical Yield Data, Machine Sensor Logs & Component Supplier Batches',
    tables: 'Defect Investigation Records & Containment Orders',
    steps: [
      {
        num: '1',
        title: 'Quality Dip Detection:',
        text: 'Automatically spots when line yield drops below target in real time.',
        technicalDetail: {
          protocol: 'Continuous calculation of first-pass yield across all lines',
          latency: 'Detects drops within 3 seconds',
          verification: 'Confirms yield trend against historical baselines',
          action: 'Triggers an immediate automated root-cause investigation'
        }
      },
      {
        num: '2',
        title: 'Multi-Factor Comparison:',
        text: 'Simultaneously checks machine temperature, operator shift, component lot, and station ID.',
        technicalDetail: {
          protocol: 'Automated comparison across all production variables',
          latency: 'Runs in less than 1 second',
          verification: 'Calculates correlation scores to find the strongest link',
          action: 'Filters out coincidence to find the real source of the defect'
        }
      },
      {
        num: '3',
        title: 'Pinpoints Exact Source:',
        text: 'Identifies whether the issue is a faulty reel of parts or a worn machine nozzle.',
        technicalDetail: {
          protocol: 'AI reasoning engine evaluates top contributing factors',
          latency: 'Delivers diagnosis in 2 seconds',
          verification: 'Cross-checks against supplier quality history',
          action: 'Names the exact supplier lot number or machine station responsible'
        }
      },
      {
        num: '4',
        title: 'Instant Lot Quarantine:',
        text: 'Automatically flags and pauses all remaining units using the suspected bad component batch.',
        technicalDetail: {
          protocol: 'Automated warehouse hold order generated in the database',
          latency: 'Quarantines suspect batch in seconds',
          verification: 'Validates lot barcode against warehouse inventory',
          action: 'Prevents defective components from being loaded onto other lines'
        }
      },
      {
        num: '5',
        title: 'Clear Action Plan:',
        text: 'Recommends the exact fix needed—such as swapping a component reel or recalibrating a machine head.',
        technicalDetail: {
          protocol: 'Generates a simple, step-by-step corrective action checklist',
          latency: 'Ready immediately for engineering team',
          verification: 'Aligns with standard factory quality procedures',
          action: 'Cuts troubleshooting time from days to under 3 minutes'
        }
      }
    ]
  },
  'prob-4': {
    title: 'Problem 04 · Bottlenecks: Ask Quality Questions in Plain English',
    badge: '04 · AI QUALITY COPILOT',
    desc: 'How engineers and managers can type or speak questions in plain English to get immediate charts, counts, and answers without waiting hours for manual reports.',
    sources: 'Natural Language Chat, Quality Database & KPI Aggregates',
    tables: 'Live Quality Database Tables & Analytical Views',
    steps: [
      {
        num: '1',
        title: 'Plain-English Input:',
        text: 'Users can ask questions like "What was Line 2 yield today?" or "Which supplier had the most defects?".',
        technicalDetail: {
          protocol: 'Natural language AI interface designed for factory terms',
          latency: 'Interprets questions in milliseconds',
          verification: 'Clarifies ambiguous questions if needed',
          action: 'Lets anyone get data without knowing SQL or programming'
        }
      },
      {
        num: '2',
        title: 'Understands Manufacturing Terms:',
        text: 'AI recognizes terms like FPY, scrap rate, solder bridging, tombstoning, and line shifts.',
        technicalDetail: {
          protocol: 'Factory-trained AI vocabulary and domain understanding',
          latency: 'Instant phrase matching',
          verification: 'Accurately maps terms to database columns',
          action: 'Guarantees correct answers even for specialized factory terms'
        }
      },
      {
        num: '3',
        title: 'Safe Database Search:',
        text: 'Translates the question into a secure search and pulls the exact numbers.',
        technicalDetail: {
          protocol: 'Automatic read-only query builder with built-in security',
          latency: 'Returns database results in under 50 milliseconds',
          verification: 'Blocks unauthorized data modifications or deletions',
          action: 'Fetches accurate numbers directly from the live database'
        }
      },
      {
        num: '4',
        title: 'Visual Chart & Summary:',
        text: 'Automatically presents the answer as a clean chart, trend line, or summary table.',
        technicalDetail: {
          protocol: 'Dynamic interactive charts and visual cards',
          latency: 'Renders results immediately on screen',
          verification: 'Formats numbers with clear labels and units',
          action: 'Makes complex quality trends easy to understand at a glance'
        }
      },
      {
        num: '5',
        title: 'One-Click Export:',
        text: 'Users can copy the summary, share it with teammates, or download it as a report with one click.',
        technicalDetail: {
          protocol: 'Instant export to PDF, Excel, or team chat',
          latency: 'Instant file download',
          verification: 'Includes data timestamp and source reference',
          action: 'Saves engineers 48 to 72 hours of manual spreadsheet reporting'
        }
      }
    ]
  },
  'prob-5': {
    title: 'Problem 05 · SLA-Breaches: Fast Issue Alerts & On-Time Delivery',
    badge: '05 · ON-TIME ACTIONS & ALERTS',
    desc: 'How the AI agent sends immediate alerts when quality targets are missed, tracks fixes to completion, and ensures customer orders ship on schedule.',
    sources: 'Factory Alerts, Email & Webhook Dispatch, Order Delivery Schedules',
    tables: 'Action Tickets, Resolution Tracking & Order Commitments',
    steps: [
      {
        num: '1',
        title: 'Instant Team Alerts:',
        text: 'Immediately sends an alert to shop-floor engineers and customer support when quality drops.',
        technicalDetail: {
          protocol: 'Automated email, mobile notification, and dashboard alert',
          latency: 'Dispatched in under 1 second',
          verification: 'Confirms message delivery to on-duty staff',
          action: 'Informs both operations (to fix it) and customer service (to manage deliveries)'
        }
      },
      {
        num: '2',
        title: 'Automated Follow-Up Reminders:',
        text: 'Tracks issue resolution and sends gentle reminders if a fix takes longer than expected.',
        technicalDetail: {
          protocol: 'Automatic resolution timer with reminder schedules',
          latency: 'Checks status every hour',
          verification: 'Flags unresolved issues before delivery deadlines are missed',
          action: 'Prevents quality tickets from being forgotten or ignored'
        }
      },
      {
        num: '3',
        title: 'Step-by-Step Fix Checklist:',
        text: 'Provides the engineering team with a simple, standard checklist to document the fix.',
        technicalDetail: {
          protocol: 'Built-in standard problem-solving template',
          latency: 'Pre-fills defect details automatically',
          verification: 'Requires root-cause verification before closing',
          action: 'Ensures thorough, permanent fixes rather than quick temporary patches'
        }
      },
      {
        num: '4',
        title: 'Manager Approval Gate:',
        text: 'Requires the quality manager review and sign-off before closing the containment order.',
        technicalDetail: {
          protocol: 'Secure digital sign-off button in the My Work portal',
          latency: 'One-click approval',
          verification: 'Checks that all required inspection checks passed',
          action: 'Guarantees high quality standards and accountability'
        }
      },
      {
        num: '5',
        title: 'Protects Customer Delivery:',
        text: 'Updates customer order status and delivery forecasts so customers are never caught by surprise.',
        technicalDetail: {
          protocol: 'Automatic order milestone update',
          latency: 'Instant sync with customer order portal',
          verification: 'Verifies completed units against order quantity',
          action: 'Protects delivery schedules and customer trust'
        }
      }
    ]
  }
};

function App() {
  const [authUser, setAuthUser] = useState(() => {
    try {
      const saved = localStorage.getItem('qcore_auth_user');
      return saved ? JSON.parse(saved) : ROLES[0];
    } catch {
      return ROLES[0];
    }
  });
  const [currentUser, setCurrentUser] = useState(() => authUser || ROLES[0]);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const roleMenuRef = useRef(null);
  const [lastSynced, setLastSynced] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Close the account menu on outside click or Escape
  useEffect(() => {
    if (!roleMenuOpen) return undefined;
    const onDown = e => { if (roleMenuRef.current && !roleMenuRef.current.contains(e.target)) setRoleMenuOpen(false); };
    const onKey = e => { if (e.key === 'Escape') setRoleMenuOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [roleMenuOpen]);
  const [page, setPage] = useState(() => (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('page') : null)?.replace(/^Home page$/, 'Quality overview') || 'Quality overview');
  const [bringupMachineId, setBringupMachineId] = useState(null);
  const [bringupSummary, setBringupSummary] = useState(null);
  useEffect(() => {
    if (page !== 'Quality overview') return;
    fetch(`${API}/bringup/summary`).then(r => (r.ok ? r.json() : null)).then(setBringupSummary).catch(() => {});
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps
  const [dark, setDark] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(() => {
    try { return localStorage.getItem('qcore_nav_collapsed') === '1'; } catch { return false; }
  });
  const toggleNavCollapsed = () => setNavCollapsed(c => {
    try { localStorage.setItem('qcore_nav_collapsed', c ? '0' : '1'); } catch { /* storage unavailable */ }
    return !c;
  });
  const [status, setStatus] = useState(null);
  const [data, setData] = useState(null);
  const [inspections, setInspections] = useState([]);
  const [inspPage, setInspPage] = useState(1);
  const [inspPageSize, setInspPageSize] = useState(25);
  const [capaPage, setCapaPage] = useState(1);
  const [capaPageSize, setCapaPageSize] = useState(25);
  const [capa, setCapa] = useState([]);
  const [investigation, setInvestigation] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedDefect, setSelectedDefect] = useState('');
  const [busy, setBusy] = useState(false);
  // Loading status: in-flight request counts per key, and keys that have completed at least once
  const [loadingKeys, setLoadingKeys] = useState({});
  const [fetchedKeys, setFetchedKeys] = useState({});
  const track = useCallback((key, promise) => {
    setLoadingKeys(st => ({ ...st, [key]: (st[key] || 0) + 1 }));
    return Promise.resolve(promise).finally(() => {
      setLoadingKeys(st => ({ ...st, [key]: Math.max(0, (st[key] || 1) - 1) }));
      setFetchedKeys(st => (st[key] ? st : { ...st, [key]: true }));
    });
  }, []);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleSignOut = () => {
    localStorage.removeItem('qcore_auth_user');
    setAuthUser(null);
  };

  // ---------------------------------------------------------
  // DYNAMIC DATE AND FILTERS STATE
  // ---------------------------------------------------------
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const thirtyDaysAgo = useMemo(() => new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10), []);

  const [filterOpts, setFilterOpts] = useState({
    lines: ['FAL-L1', 'FAL-L2', 'SMT-L1', 'SMT-L2'],
    machines: [],
    products: [],
    min_date: '2026-08-01',
    max_date: todayStr
  });
  const [datePreset, setDatePreset] = useState('all_30');
  const [startDate, setStartDate] = useState(thirtyDaysAgo);
  const [endDate, setEndDate] = useState(todayStr);
  const [shifts, setShifts] = useState(['Shift A', 'Shift B', 'Shift C']);
  const [lineId, setLineId] = useState('All lines'); // Uses line_id as requested
  const [machineId, setMachineId] = useState('All machines'); // station_id
  const [productId, setProductId] = useState('All products');
  const [plantId, setPlantId] = useState('All plants');
  const [fromHour, setFromHour] = useState('');
  const [toHour, setToHour] = useState('');

  // ---------------------------------------------------------
  // INSPECTION PERFORMANCE DRILL-DOWN GRANULARITY
  // ---------------------------------------------------------
  const [trendGranularity, setTrendGranularity] = useState('week'); // 'day' | 'week' | 'month'

  // ---------------------------------------------------------
  // IMAGE 2 PRODUCT TRACEABILITY STATE
  // ---------------------------------------------------------
  const [serial, setSerial] = useState('SN260878639924');
  const [traceResult, setTraceResult] = useState(null);
  const [sampleSerials, setSampleSerials] = useState(['SN260878639924', 'SN261057787820', 'SN260848717520', 'SN260988493322']);

  // ---------------------------------------------------------
  // AGENT WORKFLOW & DETAILED ANALYSIS STATE
  // ---------------------------------------------------------
  const [agentRun, setAgentRun] = useState(null);
  const [agentRunning, setAgentRunning] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState(-1);
  const [departmentReport, setDepartmentReport] = useState(null);
  const [reportDate, setReportDate] = useState(todayStr);
  const [availableDates, setAvailableDates] = useState([]);
  const [sendingReport, setSendingReport] = useState(false);
  const [showReportLetterModal, setShowReportLetterModal] = useState(false);

  // ---------------------------------------------------------
  // LIVE REAL-TIME STREAMER STATE
  // ---------------------------------------------------------
  const [liveStatus, setLiveStatus] = useState(null);

  // ---------------------------------------------------------
  // DATA CONNECTORS & MULTI-DATABASE STATE (Matching Image)
  // ---------------------------------------------------------
  const [connectors, setConnectors] = useState([]);
  const [connectingConnId, setConnectingConnId] = useState(null);
  const [syncingConnId, setSyncingConnId] = useState(null);
  const [testingConnId, setTestingConnId] = useState(null);
  const [showAddConnectorModal, setShowAddConnectorModal] = useState(false);
  const [editingConnector, setEditingConnector] = useState(null);
  const [connectorForm, setConnectorForm] = useState({
    name: '',
    source_type: 'SAP S/4HANA',
    endpoint: '',
    database_name: '',
    entities_str: 'BOM, material issues (261), returns (262), production order confirmations',
    schedule: 'Every 15 min',
    auth_type: 'OAuth 2.0 / X.509'
  });

  // Architecture Page Controls & Selected Stage (matching reference image)
  const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const initProblem = urlParams?.get('problem') || null;
  const initStage = urlParams?.get('stage') || '1';
  const initSubItem = urlParams?.get('sub') || (initProblem ? null : '1-excel');
  const initStep = urlParams?.get('step') || null;

  const [activeArchTab, setActiveArchTab] = useState('architecture'); // 'architecture' | 'executive'
  const [selectedArchStage, setSelectedArchStage] = useState(initStage);
  const [selectedArchSubItem, setSelectedArchSubItem] = useState(initSubItem);
  const [selectedProblem, setSelectedProblem] = useState(initProblem);
  const [expandedStep, setExpandedStep] = useState(initStep);
  const [highlightedHeatmapCell, setHighlightedHeatmapCell] = useState(null);
  const [heatmapMode, setHeatmapMode] = useState('accounts'); // 'accounts' | 'lines'

  // Unified Database Total Live Rows Calculation
  const totalDbRows = useMemo(() => {
    const c = status?.counts;
    if (!c) return 52960;
    return (c.fact_quality_inspection || 0) + (c.fact_product_genealogy_event || 0) + (c.fact_ncr_capa || 0) + (c.dim_defect_code || 0);
  }, [status]);

  // Human-in-the-Loop Approved CAPAs Count
  const approvedCapaCount = useMemo(() => {
    return (capa || []).filter(c => String(c.effectiveness_check).toUpperCase() === 'EFFECTIVE' || String(c.capa_status).toUpperCase() === 'CLOSED').length;
  }, [capa]);

  // ---------------------------------------------------------
  // MANUAL USER DEFECT ENTRY STATE & PRESETS
  // ---------------------------------------------------------
  const makeRandomSerial = () => 'SN' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + Math.floor(100000 + Math.random() * 900000);

  const DEFECT_PRESETS = [
    {
      label: 'SMT Tombstoning (ST-SMT-030)',
      data: {
        line_id: 'SMT-L2',
        station_id: 'ST-SMT-030',
        inspection_stage: 'SMT',
        product_id: 'SPH-A15-256',
        defect_code: 'D003',
        defect_name: 'Tombstoning',
        result: 'FAIL',
        severity: 'MAJOR',
        disposition: 'REWORK',
        measurement_value: 78.4,
        notes: '0402 chip capacitor C104 standing on end post-reflow zone 4.',
        create_ncr: true,
        root_cause_category: 'MACHINE',
        containment_action: 'REWORK_INVENTORY'
      }
    },
    {
      label: 'OLED Display Delamination (ST-QA-010)',
      data: {
        line_id: 'FAL-L1',
        station_id: 'ST-QA-010',
        inspection_stage: 'FAL',
        product_id: 'SPH-PRO-256',
        defect_code: 'D014',
        defect_name: 'OLED Display Delamination',
        result: 'FAIL',
        severity: 'CRITICAL',
        disposition: 'SCRAP',
        measurement_value: 62.0,
        notes: 'OCA optical adhesive bubbling and lifting at top notch margin.',
        create_ncr: true,
        root_cause_category: 'MATERIAL',
        containment_action: 'QUARANTINE_LOT'
      }
    },
    {
      label: 'Battery Flex Tear (Critical)',
      data: {
        line_id: 'FAL-L2',
        station_id: 'ST-TST-010',
        inspection_stage: 'FAL',
        product_id: 'SPH-A15-128',
        defect_code: 'D010',
        defect_name: 'Battery Flex Tear',
        result: 'FAIL',
        severity: 'CRITICAL',
        disposition: 'SCRAP',
        measurement_value: 0.0,
        notes: 'Pinch damage on anode power ribbon during housing closure.',
        create_ncr: true,
        root_cause_category: 'MANPOWER',
        containment_action: 'QUARANTINE_LOT'
      }
    },
    {
      label: 'Camera Module Blur (ST-TST-020)',
      data: {
        line_id: 'FAL-L1',
        station_id: 'ST-TST-020',
        inspection_stage: 'FAL',
        product_id: 'SPH-PRO-256',
        defect_code: 'D005',
        defect_name: 'Camera Blur',
        result: 'FAIL',
        severity: 'MAJOR',
        disposition: 'REWORK',
        measurement_value: 84.8,
        notes: 'MTF 50 chart test failure, primary wide sensor out of alignment.',
        create_ncr: true,
        root_cause_category: 'MACHINE',
        containment_action: 'REWORK_INVENTORY'
      }
    },
    {
      label: '100% Clean Pass (Nominal)',
      data: {
        line_id: 'FAL-L1',
        station_id: 'ST-QA-010',
        inspection_stage: 'OQC',
        product_id: 'SPH-A15-128',
        defect_code: 'NONE',
        defect_name: 'None (Clean Pass)',
        result: 'PASS',
        severity: 'NONE',
        disposition: 'RELEASE',
        measurement_value: 99.4,
        notes: 'All optical, mechanical, and functional inspection checks passed.',
        create_ncr: false,
        root_cause_category: 'MACHINE',
        containment_action: 'REWORK_INVENTORY'
      }
    }
  ];

  const [defectCatalog, setDefectCatalog] = useState([]);
  const [recentDefects, setRecentDefects] = useState([]);
  const [submittingDefect, setSubmittingDefect] = useState(false);
  const [defectSuccessNotice, setDefectSuccessNotice] = useState(null);

  const [manualForm, setManualForm] = useState({
    plant_id: 'IN-KA-01',
    line_id: 'FAL-L1',
    station_id: 'ST-QA-010',
    product_id: 'SPH-A15-128',
    serial_number: makeRandomSerial(),
    production_order_id: 'PO-000214',
    inspection_stage: 'FAL',
    defect_code: 'D001',
    defect_name: 'Solder Bridge',
    result: 'FAIL',
    severity: 'MAJOR',
    measurement_value: 82.5,
    spec_min: 95.0,
    spec_max: 100.0,
    inspector_id: 'EMP-0042 (Operator Entry)',
    disposition: 'REWORK',
    spec_revision: 'QC-REV-08',
    notes: 'Bridging observed across lead pins 3 and 4 during optical gate.',
    create_ncr: true,
    root_cause_category: 'MACHINE',
    containment_action: 'REWORK_INVENTORY'
  });

  const [defectModalOpen, setDefectModalOpen] = useState(false);
  useEffect(() => { setDefectModalOpen(false); }, [page]);
  useEffect(() => {
    if (page === 'Defect entry') { setPage('Quality overview'); setTimeout(() => setDefectModalOpen(true), 0); }
    if (page === 'Quality agent') setPage('Quality overview');
  }, [page]);
  useEffect(() => {
    if (!defectModalOpen) return undefined;
    const onKey = e => { if (e.key === 'Escape') setDefectModalOpen(false); };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('dx-modal-lock');
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('dx-modal-lock'); };
  }, [defectModalOpen]);

  const fetchRecentDefects = () => track('recentDefects',
    fetch(API + '/defects/recent')
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setRecentDefects(d); })
      .catch(() => { }));

  const applyPreset = (presetData) => {
    setManualForm(prev => ({
      ...prev,
      serial_number: makeRandomSerial(),
      ...presetData
    }));
  };

  const handleManualDefectSubmit = async (e) => {
    e.preventDefault();
    setSubmittingDefect(true);
    setDefectSuccessNotice(null);
    try {
      const resp = await fetch(API + '/defects/manual-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(manualForm)
      });
      const res = await resp.json();
      if (!resp.ok) throw new Error(res.detail || 'Failed to submit defect record');
      setDefectSuccessNotice(res);
      fetchRecentDefects();
      setManualForm(prev => ({
        ...prev,
        serial_number: makeRandomSerial(),
        notes: ''
      }));
      refresh();
    } catch (err) {
      alert('Defect recording error: ' + err.message);
    } finally {
      setSubmittingDefect(false);
    }
  };

  useEffect(() => {
    track('catalog', fetch(API + '/defects/catalog')
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setDefectCatalog(d); })
      .catch(() => { }));
    fetchRecentDefects();
  }, []);


  // ---------------------------------------------------------
  // LIVE SHOP-FLOOR & INSPECTION CAMERA STATE
  // ---------------------------------------------------------
  const [shopfloor, setShopfloor] = useState(null);
  const [sfSubTab, setSfSubTab] = useState('shopfloor'); // 'shopfloor' | 'inspection'
  const [selectedMachineId, setSelectedMachineId] = useState('cnc-01');
  const [currentTime, setCurrentTime] = useState('');
  const [showAiBoxes, setShowAiBoxes] = useState(true);

  // Live digital clock timer ticking every second
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      const ampm = hours >= 12 ? 'pm' : 'am';
      hours = hours % 12;
      hours = hours ? hours : 12;
      setCurrentTime(`${hours}:${minutes}:${seconds} ${ampm}`);
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  // Poll live shopfloor telemetry every 5 seconds
  useEffect(() => {
    const fetchShopfloor = () => fetch(API + '/shopfloor/live')
      .then(r => r.json())
      .then(d => setShopfloor(d))
      .catch(() => { });
    track('shopfloor', fetchShopfloor());
    const interval = setInterval(fetchShopfloor, 5000);
    return () => clearInterval(interval);
  }, []);

  // Chat copilot state
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'I am your Quality Management Agent for smartphone manufacturing. I can investigate inspection failures, defect patterns, station/line correlations, material-lot exposure, and product genealogy. What would you like to investigate?' }
  ]);
  const [prompt, setPrompt] = useState('');
  const chatHistoryRef = useRef(null);

  // Keep the newest chat message in view (only when the conversation changes, not on data polling)
  useEffect(() => {
    const el = chatHistoryRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, busy, page]);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  // Load filter options on boot
  useEffect(() => {
    fetch(API + '/filters/options')
      .then(r => r.json())
      .then(opts => {
        setFilterOpts(opts);
        if (opts.default_start_date && !startDate) setStartDate(opts.default_start_date);
        if (opts.default_end_date && !endDate) setEndDate(opts.default_end_date);
      })
      .catch(() => { });
  }, []);

  // Compute active filters object
  const currentFilters = useMemo(() => {
    const f = {};
    if (datePreset && datePreset !== 'custom') {
      f.date_preset = datePreset;
    } else {
      if (startDate) f.start_date = startDate;
      if (endDate) f.end_date = endDate;
    }
    if (shifts && shifts.length < 3) f.shifts = shifts;
    if (lineId && lineId !== 'All lines') f.line_id = lineId;
    if (machineId && machineId !== 'All machines') f.station_id = machineId;
    if (productId && productId !== 'All products') f.product_id = productId;
    if (plantId && plantId !== 'All plants') f.plant_id = plantId;
    if (fromHour !== '') f.from_hour = Number(fromHour);
    if (toHour !== '') f.to_hour = Number(toHour);
    f.granularity = trendGranularity;
    return f;
  }, [datePreset, startDate, endDate, shifts, lineId, machineId, productId, plantId, fromHour, toHour, trendGranularity]);

  // Inspection register: return to the first page whenever the result set changes
  useEffect(() => { setInspPage(1); }, [search, currentFilters]);

  // Active Trend Data for Inspection Performance Drill-Down
  const activeTrendData = useMemo(() => {
    if (!data) return [];
    if (trendGranularity === 'day') {
      return (data.trend_day && data.trend_day.length > 0) ? data.trend_day : (data.trend || []);
    }
    if (trendGranularity === 'month') {
      return (data.trend_month && data.trend_month.length > 0) ? data.trend_month : (data.trend || []);
    }
    return (data.trend_week && data.trend_week.length > 0) ? data.trend_week : (data.trend || []);
  }, [data, trendGranularity]);

  // Refresh data function
  const refresh = async () => {
    try {
      setError('');
      const s = await fetch(API + '/system/status').then(r => r.json());
      setStatus(s);
      if (s.live_streamer) setLiveStatus(s.live_streamer);

      if (s.datasets_loaded) {
        const [d, a] = await Promise.all([
          fetch(API + '/dashboard', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(currentFilters)
          }).then(r => r.json()),
          fetch(API + '/alerts').then(r => r.json())
        ]);
        setData(d);
        setAlerts(a);
        setLastSynced(new Date());
      } else {
        setData(null);
        setAlerts([]);
      }
    } catch (e) {
      setError('Quality API is not reachable. Start the backend service and refresh this page.');
    }
  };

  const manualRefresh = async () => {
    setRefreshing(true);
    try { await track('dashboard', refresh()); } finally { setRefreshing(false); }
  };

  // Real-time periodic auto-poll every 8 seconds for live dashboard updates
  useEffect(() => {
    track('dashboard', refresh());
    const iv = setInterval(refresh, 8000);
    return () => clearInterval(iv);
  }, [currentFilters]);

  // Fetch page-specific data when page or filter changes
  useEffect(() => {
    if (!status?.datasets_loaded) return;
    if (page === 'Inspection results') {
      track('inspections', fetch(API + '/inspections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 500, search, ...currentFilters })
      })
        .then(r => r.json())
        .then(setInspections)
        .catch(() => { }));
    }
    if (page === 'NCR & CAPA') {
      track('capa', fetch(API + '/capa')
        .then(r => r.json())
        .then(setCapa)
        .catch(() => { }));
    }
    if (page === 'Root-cause investigation') {
      track('investigation', fetch(API + '/investigation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defect_code: selectedDefect || null, filters: currentFilters })
      })
        .then(r => r.json())
        .then(setInvestigation)
        .catch(() => { }));
    }
    if (page === 'Quality overview') {
      if (!agentRun) {
        track('agent', fetch(API + '/agent/latest')
          .then(r => r.json())
          .then(d => { setAgentRun(d); if (d.report) setDepartmentReport(d.report); })
          .catch(() => { }));
      }
      if (!capa || capa.length === 0) {
        track('capa', fetch(API + '/capa').then(r => r.json()).then(setCapa).catch(() => { }));
      }
    }
    if (page === 'Home page') {
      if (!connectors || connectors.length === 0) fetchConnectors();
      if (!agentRun) {
        track('agent', fetch(API + '/agent/latest')
          .then(r => r.json())
          .then(d => { setAgentRun(d); if (d.report) setDepartmentReport(d.report); })
          .catch(() => { }));
      }
      if (!capa || capa.length === 0) {
        track('capa', fetch(API + '/capa').then(r => r.json()).then(setCapa).catch(() => { }));
      }
    }
    if (page === 'Agent workflow') {
      if (!agentRun) {
        track('agent', fetch(API + '/agent/latest')
          .then(r => r.json())
          .then(d => {
            setAgentRun(d);
            if (d.report) setDepartmentReport(d.report);
          })
          .catch(() => { }));
      }
      if (!departmentReport) {
        track('report', fetch(API + '/agent/report')
          .then(r => r.json())
          .then(setDepartmentReport)
          .catch(() => { }));
      }
    }
    if (page === 'Product traceability' && !traceResult && serial) {
      doTrace(serial);
    }
    if (page === 'Data connectors') {
      fetchConnectors();
    }
  }, [page, search, status?.datasets_loaded, selectedDefect, currentFilters]);

  // Fetch available production dates on mount
  useEffect(() => {
    fetch(API + '/agent/dates')
      .then(r => r.json())
      .then(dates => {
        if (Array.isArray(dates) && dates.length > 0) {
          setAvailableDates(dates);
          const hasToday = dates.find(d => d.is_today);
          if (hasToday) {
            setReportDate(hasToday.date_iso);
          } else {
            setReportDate(dates[0].date_iso);
          }
        }
      })
      .catch(() => { });
  }, []);

  // Fetch report whenever reportDate changes
  useEffect(() => {
    if (!reportDate) return;
    track('report', fetch(API + `/agent/report?target_date=${reportDate}`)
      .then(r => r.json())
      .then(rep => {
        if (rep && !rep.error) {
          setDepartmentReport(rep);
        }
      })
      .catch(() => { }));
  }, [reportDate]);

  // Execute Product Trace (Fixing Image 2)
  const doTrace = async (customSerial) => {
    const s = (customSerial || serial || '').trim();
    if (!s) return;
    setBusy(true);
    setLoadingKeys(st => ({ ...st, trace: (st.trace || 0) + 1 }));
    try {
      const res = await fetch(API + '/trace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serial_number: s })
      }).then(r => r.json());
      setTraceResult(res);
      if (res.sample_serials?.length) {
        setSampleSerials(res.sample_serials);
      }
      setSerial(s);
    } catch (e) {
      setNotice('Trace query error: ' + e.message);
    } finally {
      setBusy(false);
      setLoadingKeys(st => ({ ...st, trace: Math.max(0, (st.trace || 1) - 1) }));
      setFetchedKeys(st => (st.trace ? st : { ...st, trace: true }));
    }
  };

  // Run Agent Workflow Execution (Step-by-Step with Solution Highlighting for respective date)
  const runAgentWorkflow = async (dateParam) => {
    const targetDate = (typeof dateParam === 'string' && dateParam) ? dateParam : (reportDate || todayStr);
    setAgentRunning(true);
    setNotice(`Initiating autonomous Quality Engineering Agent workflow for ${targetDate} across 6 sequential stages…`);
    setActiveStageIdx(0);

    const defaultStages = [
      { id: 'STAGE_1_INGESTION', title: 'Data Telemetry Ingestion', description: `Acquiring real-time inspection records & line streams for ${targetDate}.`, status: 'PENDING' },
      { id: 'STAGE_2_ANOMALY', title: 'Defect Anomaly Detection', description: 'Evaluating 3-sigma thresholds and top Pareto failure contributors.', status: 'PENDING' },
      { id: 'STAGE_3_CORRELATION', title: 'Station & Line Correlation', description: 'Isolating high-risk manufacturing lines (line_id) and machines.', status: 'PENDING' },
      { id: 'STAGE_4_GENEALOGY', title: 'Genealogy & Lot Cross-Trace', description: 'Traversing MES genealogy to flag component lots and suppliers.', status: 'PENDING' },
      { id: 'STAGE_5_ROOT_CAUSE', title: '5-Why & Fishbone Synthesis', description: 'Performing automated 5-Why root-cause derivation and Ishikawa matrix.', status: 'PENDING' },
      { id: 'STAGE_6_CAPA', title: 'Containment Advisory & CAPA', description: 'Formulating containment protocols and auditing overdue CAPAs.', status: 'PENDING' }
    ];

    setAgentRun({
      run_id: 'RUN-INITIALIZING',
      status: 'RUNNING',
      target_date: targetDate,
      stages: defaultStages.map(s => ({ ...s, status: 'PENDING' })),
      duration_seconds: 0
    });

    try {
      // 1. Fetch analysis results from backend for targetDate
      const res = await fetch(API + '/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target_date: targetDate })
      }).then(r => r.json());
      const stagesData = res.stages || defaultStages;

      // 2. Sequential Step-by-Step highlighting with real-time solutions
      for (let i = 0; i < stagesData.length; i++) {
        setActiveStageIdx(i);
        setAgentRun(prev => ({
          ...prev,
          run_id: res.run_id,
          target_date: targetDate,
          stages: stagesData.map((s, idx) => {
            if (idx < i) return { ...s, status: 'COMPLETED' };
            if (idx === i) return { ...s, status: 'RUNNING' };
            return { ...s, status: 'PENDING' };
          })
        }));

        setNotice(`Step ${i + 1} of 6 in progress: ${stagesData[i].title}…`);
        await new Promise(r => setTimeout(r, 1100));

        // Mark stage as completed and reveal solution provided
        setAgentRun(prev => ({
          ...prev,
          stages: stagesData.map((s, idx) => {
            if (idx <= i) return { ...s, status: 'COMPLETED' };
            return { ...s, status: 'PENDING' };
          })
        }));
        await new Promise(r => setTimeout(r, 300));
      }

      // 3. Complete workflow and populate full report for department head
      setActiveStageIdx(-1);
      setAgentRun(res);
      if (res.report) {
        setDepartmentReport(res.report);
      }
      setNotice(`✓ Autonomous Agent run ${res.run_id} completed for ${targetDate}. Generated Incident & Containment Report for Department Head.`);
      await refresh();
    } catch (e) {
      setNotice('Agent workflow error: ' + e.message);
    } finally {
      setAgentRunning(false);
    }
  };

  // Dispatch Report to Department Head
  const handleSendDepartmentReport = async () => {
    if (!departmentReport) return;
    setSendingReport(true);
    try {
      const res = await fetch(API + '/agent/report/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          report_id: departmentReport.report_id,
          sender_name: `${currentUser.name} (${currentUser.role})`
        })
      }).then(r => r.json());

      if (res.ok) {
        setDepartmentReport(res.report);
        setNotice(`✓ ${res.message}`);
      } else {
        setError(res.error || 'Failed to dispatch report');
      }
    } catch (e) {
      setError('Dispatch report error: ' + e.message);
    } finally {
      setSendingReport(false);
    }
  };

  // Trigger manual live streaming tick
  const triggerLiveTick = async () => {
    setBusy(true);
    try {
      const res = await fetch(API + '/live/tick', { method: 'POST' }).then(r => r.json());
      if (res.ok) {
        setNotice(`Streamed live tick: ${res.result.inspections} inspections, ${res.result.genealogy} genealogy, ${res.result.ncrs} NCRs into Neon DB.`);
        await refresh();
      }
    } catch (e) {
      setNotice('Live tick failed: ' + e.message);
    } finally {
      setBusy(false);
    }
  };

  // Accept CAPA effectiveness with role permission check
  const handleAcceptEffectiveness = async (ncrId) => {
    if (!currentUser.canSignOff) {
      setError(`Access Restricted: Only '${ROLES[0].role}' or '${ROLES[1].role}' can verify CAPA effectiveness. Please switch user role.`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${API}/capa/${ncrId}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_name: currentUser.name, user_role: currentUser.role })
      }).then(r => r.json());
      if (res.success) {
        setCapa(prev => prev.map(c => c.ncr_id === ncrId ? { ...c, effectiveness_check: 'EFFECTIVE', capa_status: 'CLOSED' } : c));
        setNotice(`✓ Effectiveness signed off for ${ncrId} by ${currentUser.name} (${currentUser.role}). Record marked CLOSED.`);
      }
    } catch (e) {
      setError('CAPA sign-off error: ' + e.message);
    } finally {
      setBusy(false);
    }
  };

  // Batch accept pending CAPAs
  const handleBatchAccept = async () => {
    if (!currentUser.canSignOff) {
      setError(`Access Restricted: Only '${ROLES[0].role}' or '${ROLES[1].role}' can verify CAPA effectiveness.`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${API}/capa/batch-accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: 5, user_name: currentUser.name, user_role: currentUser.role })
      }).then(r => r.json());
      if (res.success) {
        let updated = 0;
        setCapa(prev => prev.map(c => {
          if (String(c.effectiveness_check).toUpperCase() === 'PENDING' && updated < 5) {
            updated++;
            return { ...c, effectiveness_check: 'EFFECTIVE', capa_status: 'CLOSED' };
          }
          return c;
        }));
        setNotice(`✓ 5 pending CAPA effectiveness checks verified and signed off by ${currentUser.name} (${currentUser.role}).`);
      }
    } catch (e) {
      setError('Batch accept error: ' + e.message);
    } finally {
      setBusy(false);
    }
  };

  // ---------------------------------------------------------
  // MULTI-DATABASE CONNECTORS ACTIONS (Image Replica)
  // ---------------------------------------------------------
  const fetchConnectors = () => track('connectors', (async () => {
    try {
      const res = await fetch(API + '/connectors');
      const data = await res.json();
      if (Array.isArray(data)) setConnectors(data);
    } catch (e) {
      console.error('Failed to load connectors:', e);
    }
  })());

  useEffect(() => {
    fetchConnectors();
  }, []);

  const handleSyncConnector = async (connId) => {
    setSyncingConnId(connId);
    try {
      const res = await fetch(`${API}/connectors/${connId}/sync`, { method: 'POST' });
      const data = await res.json();
      if (data.ok) {
        setConnectors(prev => prev.map(c => c.id === connId ? data.connector : c));
        setNotice(`✓ ${data.message}`);
      } else {
        setError(data.error || 'Sync failed');
      }
    } catch (e) {
      setError('Sync failed: ' + e.message);
    } finally {
      setSyncingConnId(null);
    }
  };

  const handleTestConnector = async (connId) => {
    setTestingConnId(connId);
    try {
      const res = await fetch(`${API}/connectors/${connId}/test`, { method: 'POST' });
      const data = await res.json();
      if (data.ok) {
        setNotice(`✓ ${data.message}`);
      } else {
        setError(data.error || 'Connection test failed');
      }
    } catch (e) {
      setError('Connection test error: ' + e.message);
    } finally {
      setTestingConnId(null);
    }
  };

  const handleConnectConnector = async (connId) => {
    setConnectingConnId(connId);
    try {
      const res = await fetch(`${API}/connectors/${connId}/connect`, { method: 'POST' });
      const data = await res.json();
      if (data.ok) {
        setConnectors(prev => prev.map(c => c.id === connId ? data.connector : c));
        setNotice(`✓ ${data.message}`);
      } else {
        setError(data.error || 'Connection toggle failed');
      }
    } catch (e) {
      setError('Connection error: ' + e.message);
    } finally {
      setConnectingConnId(null);
    }
  };

  const handleRemoveConnector = async (connId) => {
    const target = connectors.find(c => c.id === connId);
    if (!target) return;
    if (target.is_system) {
      setError('Cannot remove primary production Neon QMS lakehouse.');
      return;
    }
    if (!window.confirm(`Are you sure you want to remove connector '${target.name}'?`)) return;
    try {
      const res = await fetch(`${API}/connectors/${connId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.ok) {
        setConnectors(prev => prev.filter(c => c.id !== connId));
        setNotice(`✓ Connector '${target.name}' removed.`);
      } else {
        setError(data.error || 'Removal failed');
      }
    } catch (e) {
      setError('Removal error: ' + e.message);
    }
  };

  const openAddConnectorModal = () => {
    setEditingConnector(null);
    setConnectorForm({
      name: '',
      source_type: 'SAP S/4HANA',
      endpoint: '',
      database_name: '',
      entities_str: 'BOM, material issues (261), returns (262), production order confirmations',
      schedule: 'Every 15 min',
      auth_type: 'OAuth 2.0 / X.509'
    });
    setShowAddConnectorModal(true);
  };

  const openEditConnectorModal = (conn) => {
    setEditingConnector(conn);
    setConnectorForm({
      name: conn.name || '',
      source_type: conn.source_type || 'Custom Database',
      endpoint: conn.endpoint || '',
      database_name: conn.database_name || '',
      entities_str: (conn.entities || []).join(', ') || 'Core tables',
      schedule: conn.schedule || 'Every 15 min',
      auth_type: conn.auth_type || 'Standard Credentials'
    });
    setShowAddConnectorModal(true);
  };

  const handleSaveConnector = async (e) => {
    e.preventDefault();
    if (!connectorForm.name.trim() || !connectorForm.endpoint.trim()) {
      setError('Please provide a connector name and connection endpoint.');
      return;
    }
    try {
      if (editingConnector) {
        const res = await fetch(`${API}/connectors/${editingConnector.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(connectorForm)
        });
        const data = await res.json();
        if (data.ok) {
          setConnectors(prev => prev.map(c => c.id === editingConnector.id ? data.connector : c));
          setNotice(`✓ Connector '${data.connector.name}' updated.`);
          setShowAddConnectorModal(false);
          setEditingConnector(null);
        } else {
          setError(data.error || 'Update failed');
        }
      } else {
        const res = await fetch(`${API}/connectors`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(connectorForm)
        });
        const data = await res.json();
        if (data.ok) {
          setConnectors(prev => [data.connector, ...prev]);
          setNotice(`✓ New connector '${data.connector.name}' configured.`);
          setShowAddConnectorModal(false);
        } else {
          setError(data.error || 'Creation failed');
        }
      }
    } catch (e) {
      setError('Save connector error: ' + e.message);
    }
  };

  // Ask the quality copilot
  const ask = async () => {
    if (!prompt.trim()) return;
    const q = prompt;
    setPrompt('');
    setMessages(m => [...m, { role: 'user', content: q }]);
    setBusy(true);
    try {
      const r = await fetch(API + '/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q, history: messages })
      });
      const j = await r.json();
      if (!r.ok) throw Error(j.detail);
      setMessages(m => [...m, { role: 'assistant', content: j.answer, steps: j.steps }]);
    } catch (e) {
      setMessages(m => [...m, { role: 'assistant', content: 'Unable to complete investigation: ' + e.message }]);
    } finally {
      setBusy(false);
    }
  };

  // Filter handlers
  const handlePreset = (preset) => {
    let code = 'all_30';
    let days = 30;
    if (preset === 'Today (24h)' || preset === 'Last day') {
      code = 'last_day';
      days = 1;
    } else if (preset === 'Last 7 Days' || preset === '7 days') {
      code = '7d';
      days = 7;
    } else if (preset === 'Last 14 Days' || preset === '14 days') {
      code = '14d';
      days = 14;
    } else {
      code = '30d';
      days = 30;
    }
    setDatePreset(code);
    const start = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    setStartDate(start);
    setEndDate(todayStr);
  };

  const toggleShift = (shiftName) => {
    if (shifts.includes(shiftName)) {
      if (shifts.length > 1) setShifts(shifts.filter(s => s !== shiftName));
    } else {
      setShifts([...shifts, shiftName]);
    }
  };

  const resetFilters = () => {
    setDatePreset('all_30');
    setStartDate(thirtyDaysAgo);
    setEndDate(todayStr);
    setShifts(['Shift A', 'Shift B', 'Shift C']);
    setLineId('All lines');
    setMachineId('All machines');
    setProductId('All products');
    setPlantId('All plants');
    setFromHour('');
    setToHour('');
    setSearch('');
  };

  if (!authUser) {
    return (
      <LoginPage
        onLogin={(user) => {
          setAuthUser(user);
          setCurrentUser(user);
          setPage('Quality overview');
          localStorage.setItem('qcore_auth_user', JSON.stringify(user));
        }}
        dark={dark}
        setDark={setDark}
      />
    );
  }

  const k = data?.kpi || {};
  const loaded = status?.datasets_loaded;
  const pageGroup = NAV_GROUPS.find(g => g.items.includes(page))?.title;

  // A dataset-gated request is never sent when the backend has no datasets, so don't wait on it
  const isKeySettled = key => fetchedKeys[key] || !!error || (DATASET_KEYS.has(key) && status && !status.datasets_loaded);
  const pageLoadState = name => {
    const deps = PAGE_DEPS[name] || [];
    const initial = deps.some(key => !isKeySettled(key));
    const updating = !initial && deps.some(key => loadingKeys[key] > 0);
    return { initial, updating, busy: initial || updating };
  };
  const currentLoad = pageLoadState(page);
  // While the first load of a page is in flight, render a skeleton instead of the empty page
  const viewPage = currentLoad.initial ? null : page;

  return (
    <div className={`app-shell ${navCollapsed ? 'nav-collapsed' : ''}`}>
      {mobile && <div className="sidebar-scrim" onClick={() => setMobile(false)} aria-hidden="true" />}

      {/* SIDEBAR NAVIGATION */}
      <aside className={`sidebar ${mobile ? 'show' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand-header">
          <button
            type="button"
            className="gwc-logo-container"
            onClick={() => { setPage('Quality overview'); setMobile(false); }}
            title="GWC DATA.AI · Quality Management System"
          >
            <img
              src={dark ? gwcLogoDark : gwcLogoLight}
              alt="GWC DATA.AI"
              className="gwc-sidebar-logo"
            />
          </button>
          <button type="button" className="icon-btn close-mobile" onClick={() => setMobile(false)} aria-label="Close menu">
            <X size={17} />
          </button>
        </div>

        <nav className="sb-nav">
          {NAV_GROUPS.map(group => (
            <div className="sb-group" key={group.title}>
              <div className="sb-group-title">{group.title}</div>
              {group.items.map(name => {
                const Icon = NAV_ICONS[name];
                const active = page === name;
                return (
                  <button
                    key={name}
                    type="button"
                    className={`nav-link ${active ? 'selected' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    title={navCollapsed ? name : undefined}
                    onClick={() => { setPage(name); setMobile(false); }}
                  >
                    <span className="nav-icon"><Icon size={19} strokeWidth={active ? 2.2 : 1.9} /></span>
                    <span className="nav-label">{name}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sb-account">
                <div className="tb-profile" ref={roleMenuRef}>
                  <button
                    type="button"
                    className={`tb-profile-btn ${roleMenuOpen ? 'is-open' : ''}`}
                    onClick={() => setRoleMenuOpen(o => !o)}
                    aria-haspopup="menu"
                    aria-expanded={roleMenuOpen}
                  >
                    <span className="tb-avatar">{initialsOf(currentUser.name)}</span>
                    <span className="tb-profile-text">
                      <b>{currentUser.name}</b>
                      <small>{currentUser.role}</small>
                    </span>
                    <ChevronDown size={15} className="tb-caret" aria-hidden="true" />
                  </button>

                  {roleMenuOpen && (
                    <div className="tb-menu" role="menu">
                      <div className="tb-menu-head">
                        <span className="tb-avatar tb-avatar--lg">{initialsOf(currentUser.name)}</span>
                        <div className="tb-menu-head-text">
                          <b>{currentUser.name}</b>
                          <small>{currentUser.role}</small>
                          <span className={`tb-perm ${currentUser.canSignOff ? 'is-ok' : ''}`}>
                            {currentUser.canSignOff ? <ShieldCheck size={12} /> : <Lock size={12} />}
                            {currentUser.canSignOff ? 'Sign-off authorized' : 'Read-only access'}
                          </span>
                        </div>
                      </div>

                      <div className="tb-menu-label">Switch role</div>
                      {ROLES.map(r => {
                        const active = currentUser.id === r.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={active}
                            className={`tb-menu-item ${active ? 'is-active' : ''}`}
                            onClick={() => {
                              setCurrentUser(r);
                              setRoleMenuOpen(false);
                              setNotice(`Active user role switched to ${r.name} · ${r.role} (${r.canSignOff ? 'Sign-off Authorized' : 'Read-only'})`);
                            }}
                          >
                            <span className="tb-avatar tb-avatar--sm">{initialsOf(r.name)}</span>
                            <span className="tb-menu-text">
                              <b>{r.name}</b>
                              <small>{r.role}</small>
                            </span>
                            {active && <Check size={15} className="tb-check" aria-hidden="true" />}
                          </button>
                        );
                      })}

                      <div className="tb-menu-sep" />
                      <button type="button" role="menuitem" className="tb-menu-item tb-menu-item--danger" onClick={handleSignOut}>
                        <LogOut size={15} />
                        <span>Sign out</span>
                      </button>
                    </div>
                  )}
                </div>
          </div>
          <button
            type="button"
            className="sb-collapse"
            onClick={toggleNavCollapsed}
            title={navCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={navCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {navCollapsed ? <ChevronsRight size={17} /> : <ChevronsLeft size={17} />}
            <span className="nav-label">Collapse</span>
          </button>
        </div>
      </aside>

      {/* MAIN VIEWPORT */}
      <main className="main">
        {/* TOPBAR */}
        <header className="topbar">
          <div className="tb-left">
            <button type="button" className="tb-icon menu-btn" onClick={() => setMobile(true)} aria-label="Open navigation">
              <Menu size={18} />
            </button>
          </div>

          <div className="tb-center">
            <span className="tb-app-mark"><ShieldCheck size={16} /></span>
            <b className="tb-app-name">Quality Management Agent</b>
          </div>

          <div className="tb-right">
            <div className="tb-actions">
              <button
                type="button"
                className="tb-icon"
                onClick={() => setDark(!dark)}
                title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
                aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              >
                {dark ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button type="button" className="tb-icon" onClick={manualRefresh} title="Refresh data" aria-label="Refresh data" disabled={refreshing}>
                <RefreshCw size={16} className={refreshing ? 'tb-spin' : ''} />
              </button>
              <button type="button" className="tb-signout" onClick={handleSignOut} title="Sign out">
                <LogOut size={15} />
                <span>Sign out</span>
              </button>
            </div>

          </div>
        </header>

        {/* WORKSPACE CONTENT */}
        <div className={`workspace ${page === 'Home page' ? 'arch-workspace' : ''}`} aria-busy={currentLoad.initial || undefined}>
          {error && <div className="notice error">{error}</div>}
          {notice && <div className="notice success">{notice}<button onClick={() => setNotice('')}>Dismiss</button></div>}

          {/* ========================================================================= */}
          {/* IMAGE 1 FILTERS COMPONENT (Available across analytic views) */}
          {/* ========================================================================= */}
          {['Quality overview', 'Inspection results', 'Root-cause investigation'].includes(page) && (
            <FilterBar
              filterOpts={filterOpts}
              datePreset={datePreset}
              setDatePreset={setDatePreset}
              startDate={startDate}
              setStartDate={setStartDate}
              endDate={endDate}
              setEndDate={setEndDate}
              shifts={shifts}
              setShifts={setShifts}
              toggleShift={toggleShift}
              lineId={lineId}
              setLineId={setLineId}
              machineId={machineId}
              setMachineId={setMachineId}
              productId={productId}
              plantId={plantId}
              setPlantId={setPlantId}
              setProductId={setProductId}
              onPreset={handlePreset}
              onReset={resetFilters}
            />
          )}

          {currentLoad.initial && <PageSkeleton page={page} />}

          {/* ========================================================================= */}
          {/* PAGE: LIVE SHOP-FLOOR (EXACT USER SCREENSHOT REPLICA) */}
          {/* ========================================================================= */}
          {viewPage === 'Machine Bring-Up' && (
            <MachineBringUp
              api={API}
              machineIdHint={bringupMachineId}
              compareImages={dicCompare}
              loadImage={dicLoadImage}
              onOpenInspection={id => { setSelectedMachineId(id); setSfSubTab('inspection'); setPage('Live Shop-Floor'); }}
            />
          )}
          {viewPage === 'Live Shop-Floor' && (
            <div className="shopfloor-container sfx">
              {/* View switcher */}
              <div className="sfx-tabs" role="tablist" aria-label="Shop-floor views">
                <button
                  type="button"
                  role="tab"
                  aria-selected={sfSubTab === 'loss'}
                  className={`sfx-tab ${sfSubTab === 'loss' ? 'is-active' : ''}`}
                  onClick={() => setPage('Quality overview')}
                >
                  <BarChart3 size={15} />
                  Loss Dashboard
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sfSubTab === 'shopfloor'}
                  className={`sfx-tab ${sfSubTab === 'shopfloor' ? 'is-active' : ''}`}
                  onClick={() => setSfSubTab('shopfloor')}
                >
                  <Radio size={15} />
                  Live Shop-Floor
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sfSubTab === 'inspection'}
                  className={`sfx-tab ${sfSubTab === 'inspection' ? 'is-active' : ''}`}
                  onClick={() => setSfSubTab(sfSubTab === 'inspection' ? 'shopfloor' : 'inspection')}
                >
                  <Camera size={15} />
                  {sfSubTab === 'inspection' ? 'Exit Camera View' : 'Visual Inspection Feed'}
                </button>
              </div>

              {/* Day summary */}
              <div className="sfx-kpis">
                {[
                  { icon: Calendar, label: 'Production day', value: shopfloor?.production_day || '12 Nov', sub: shopfloor?.shift || 'Shift A running now' },
                  { icon: Boxes, label: 'Parts made today', value: fmt(shopfloor?.parts_made_today || 6411), sub: `${fmt(shopfloor?.first_pass_good || 6234)} first-pass good` },
                  { icon: Layers3, label: 'Material gap today', value: shopfloor?.material_gap || '1.93%', sub: shopfloor?.material_gap_detail || '4.4 kg over BOM' },
                  { icon: Flame, label: 'Loss so far', value: shopfloor?.loss_so_far || '₹3,403', sub: shopfloor?.loss_detail || 'at current material prices' },
                  { icon: Trash2, label: 'Scrap pieces', value: shopfloor?.scrap_pieces || 98, sub: shopfloor?.scrap_detail || 'incl. start-up after changeover' }
                ].map(card => {
                  const Icon = card.icon;
                  return (
                    <div className="sfx-kpi" key={card.label}>
                      <div className="sfx-kpi-head">
                        <span className="sfx-kpi-icon"><Icon size={16} /></span>
                        <span className="sfx-kpi-label">{card.label}</span>
                      </div>
                      <Icon className="kpi-wm" aria-hidden="true" />
                      <div className="sfx-kpi-val">{card.value}</div>
                      <div className="sfx-kpi-sub">{card.sub}</div>
                    </div>
                  );
                })}
              </div>

              {/* SUB-VIEW 1: FULL-PAGE VISUAL INSPECTION VIEW */}
              {sfSubTab === 'inspection' ? (
                <div className="inspection-fullpage-wrap">
                  <DefectImageCompare
                    machineName={((shopfloor?.machines || []).find(x => x.id === selectedMachineId) || (shopfloor?.machines || [])[0])?.name}
                    machines={shopfloor?.machines || []}
                    machineId={selectedMachineId}
                    onMachineChange={setSelectedMachineId}
                    onRaiseDefect={() => setDefectModalOpen(true)}
                  />
                </div>
              ) : (
                /* SUB-VIEW 2: MAIN SHOP-FLOOR OVERVIEW */
                <div className="sfx-layout">
                  {/* Machines */}
                  <section className="sfx-machines">
                    <header className="sfx-section-head">
                      <h2>Machines</h2>
                    </header>

                    <div className="sfx-machine-grid">
                      {(shopfloor?.machines || []).map(m => {
                        const edge = m.edge === 'red' ? 'red' : m.edge === 'amber' ? 'amber' : 'green';
                        return (
                          <article key={m.id} className={`sfx-machine is-${edge}`}>
                            <header className="sfx-m-head">
                              <div className="sfx-m-icon">
                                {m.image_type === 'cnc' ? <CncMachineSvg /> :
                                  m.image_type === 'imm' ? <ImmMachineSvg /> :
                                    m.image_type === 'aoi' ? <AoiMachineSvg /> :
                                      <TstMachineSvg />}
                              </div>
                              <div className="sfx-m-name">
                                <b>{m.name}</b>
                                <span>{m.line}</span>
                              </div>
                              {MACHINE_PARTS[m.id] && (
                                <span className="sfx-m-part" title={`Inspects: ${MACHINE_PARTS[m.id]}`}>
                                  <ScanSearch size={12} /> {MACHINE_PARTS[m.id]}
                                </span>
                              )}
                            </header>

                            <div className="sfx-m-metrics">
                              <div>
                                <strong>{m.parts_this_hour}</strong>
                                <span>parts this hour</span>
                              </div>
                              <div>
                                <strong>{m.scrap_this_hour}</strong>
                                <span>scrap this hour</span>
                              </div>
                              <div>
                                <strong>{m.loss_today}</strong>
                                <span>loss today</span>
                              </div>
                            </div>

                            <div className="sfx-m-bars">
                              <div className="sfx-m-bar">
                                <span>{m.load_label || 'Load'}</span>
                                <div className="sfx-m-track"><i className="is-load" style={{ width: `${m.load_pct}%` }} /></div>
                                <b>{m.load_display}</b>
                              </div>
                              <div className="sfx-m-bar">
                                <span>{m.power_label || 'Power'}</span>
                                <div className="sfx-m-track"><i className="is-power" style={{ width: `${m.power_pct}%` }} /></div>
                                <b>{m.power_display}</b>
                              </div>
                            </div>

                            <footer className="sfx-m-foot">
                              {m.footer_color ? (
                                <div className={`sfx-m-note is-${m.footer_color}`} title={m.footer_note}>
                                  <Clock3 size={13} />
                                  <span>{m.footer_note}</span>
                                </div>
                              ) : (
                                <div className="sfx-m-note is-ok">
                                  <CheckCircle2 size={13} />
                                  <span>Running normally</span>
                                </div>
                              )}
                              <button
                                type="button"
                                className="sfx-m-cam is-bu"
                                title={m.bringup ? `Open the ${m.name} bring-up (stage ${m.bringup.stage || 'done'})` : `Commission ${m.name} after installation, repair or changeover`}
                                onClick={() => { setBringupMachineId(m.id); setPage('Machine Bring-Up'); }}
                              >
                                <Wrench size={13} /> Bring-up
                              </button>
                              <button
                                type="button"
                                className="sfx-m-cam"
                                title={`Inspect the ${(MACHINE_PARTS[m.id] || 'part').toLowerCase()} from ${m.name}`}
                                onClick={() => {
                                  setSelectedMachineId(m.id);
                                  setSfSubTab('inspection');
                                }}
                              >
                                <Camera size={13} /> Inspect part
                              </button>
                            </footer>
                          </article>
                        );
                      })}
                    </div>
                  </section>

                  {/* Events */}
                  <aside className="sfx-events-col">
                  <header className="sfx-section-head">
                    <h2>Shop-floor events</h2>
                  </header>
                  <div className="sfx-events">
                    <p className="sfx-events-sub">Changeovers and alerts as they happen</p>

                    <div className="sfx-clock">
                      <span>{currentTime || '12:01:36 pm'}</span>
                      <i className="sfx-clock-dot" aria-hidden="true" />
                    </div>

                    <ol className="sfx-timeline">
                      {(shopfloor?.events || []).map((ev, i) => {
                        const title = String(ev.title || '');
                        const cut = title.indexOf(' - Containment: ');
                        const main = cut >= 0 ? title.slice(0, cut) : title;
                        const containment = cut >= 0 ? title.slice(cut + 16) : '';
                        const colon = main.indexOf(': ');
                        const kind = colon > 0 && colon < 28 ? main.slice(0, colon) : '';
                        const detail = kind ? main.slice(colon + 2) : main;
                        return (
                          <li key={i} className={`sfx-ev sfx-ev--${ev.category || 'process'}`}>
                            <span className="sfx-ev-dot" aria-hidden="true" />
                            <div className="sfx-ev-body">
                              <div className="sfx-ev-meta">
                                <time>{ev.time}</time>
                                {kind && <span className="sfx-ev-kind">{kind}</span>}
                              </div>
                              <p>{detail}</p>
                              {containment && <span className="sfx-ev-chip">Containment: {containment}</span>}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                  </aside>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* PAGE 1: QUALITY OVERVIEW */}
          {/* ========================================================================= */}
          {viewPage === 'Quality overview' && (() => {
            const kpi = data?.kpi || {};
            const daily = (data?.trend_day && data.trend_day.length ? data.trend_day : activeTrendData) || [];
            const fpy = kpi.rejection_rate == null ? null : 100 - Number(kpi.rejection_rate);
            const FPY_TARGET = 95;
            const fpyOk = fpy != null && fpy >= FPY_TARGET;

            const defects = [...(data?.defects || [])].sort((a, b) => Number(b.count) - Number(a.count));
            const defectTotal = defects.reduce((s, d) => s + Number(d.count || 0), 0);
            const defectMax = Math.max(1, ...defects.map(d => Number(d.count || 0)));
            let running = 0;

            const SEV_ORDER = ['CRITICAL', 'MAJOR', 'MINOR'];
            const sevRank = s => { const i = SEV_ORDER.indexOf(String(s).toUpperCase()); return i < 0 ? 99 : i; };
            const severity = [...(data?.severity || [])].sort((a, b) => sevRank(a.severity) - sevRank(b.severity));
            const sevTotal = severity.reduce((s, x) => s + Number(x.count || 0), 0);
            const SEV_COLORS = { critical: '#dc2626', major: '#d97706', minor: '#9d50bb' };


            const plants = data?.plants || [];
            const avgRate = Number(kpi.rejection_rate || 0);
            const plantMax = Math.max(1, ...plants.map(p => Number(p.rejection_rate || 0)));

            const periodLabel = trendGranularity === 'day' ? 'Daily' : trendGranularity === 'month' ? 'Monthly' : 'Weekly';

            return (
              <div className="qo qo-overview">
                {/* KPI tiles — same card style as Live Shop-Floor */}
                {(() => {
                  const crit = severity.find(s => String(s.severity).toUpperCase() === 'CRITICAL');
                  const critCount = Number(crit?.count || 0);
                  const cards = [
                    { icon: ClipboardCheck, label: 'Inspections monitored', value: fmt(kpi.inspections), sub: 'Live inspection records' },
                    { icon: TriangleAlert, label: 'Rejected inspections', value: fmt(kpi.failed), sub: <><b>{pct(kpi.rejection_rate)}</b> rejection rate</> },
                    {
                      icon: Target, label: 'First-pass yield', value: fpy == null ? '—' : pct(fpy),
                      sub: fpy == null ? 'Target 95%' : (
                        <span className={fpyOk ? 'qo-kpi-ok' : 'qo-kpi-warn'}>
                          Target {FPY_TARGET}% · {fpy >= FPY_TARGET ? '+' : '−'}{Math.abs(fpy - FPY_TARGET).toFixed(2)} pts
                        </span>
                      )
                    },
                    { icon: ShieldAlert, label: 'Critical defects', value: fmt(critCount), sub: <><b>{sevTotal ? ((100 * critCount) / sevTotal).toFixed(1) : '0.0'}%</b> of failed inspections</> },
                    { icon: Smartphone, label: 'Products / plants', value: <>{fmt(kpi.products)} <small>/</small> {fmt(kpi.plants)}</>, sub: <><b>{fmt(kpi.units)}</b> unique serial numbers</> },
                    { icon: Wrench, label: 'In commissioning', value: fmt(bringupSummary?.in_commissioning ?? 0), sub: <><b>{fmt(bringupSummary?.blocked ?? 0)}</b> blocked · {fmt(bringupSummary?.early_life_watch ?? 0)} on early-life watch</>, onClick: () => setPage('Machine Bring-Up') }
                  ];
                  return (
                    <section className="sfx-kpis qo-kpis-sf" aria-label="Key quality indicators">
                      {cards.map(card => {
                        const Icon = card.icon;
                        return (
                          <div className="sfx-kpi" key={card.label}>
                            <div className="sfx-kpi-head">
                              <span className="sfx-kpi-icon"><Icon size={16} /></span>
                              <span className="sfx-kpi-label">{card.label}</span>
                            </div>
                            <Icon className="kpi-wm" aria-hidden="true" />
                            <div className="sfx-kpi-val">{card.value}</div>
                            <div className="sfx-kpi-sub">{card.sub}</div>
                          </div>
                        );
                      })}
                    </section>
                  );
                })()}

                {/* Trend + severity */}
                <div className="qo-grid">
                  <section className="qo-card qo-span-2">
                    <header className="qo-card-head">
                      <div>
                        <h2>Inspection performance</h2>
                        <p>{periodLabel} inspected volume and rejected units for the active filters</p>
                      </div>
                      <div className="qo-seg" role="group" aria-label="Trend granularity">
                        {['day', 'week', 'month'].map(g => (
                          <button
                            key={g}
                            type="button"
                            aria-pressed={trendGranularity === g}
                            className={`qo-seg-btn ${trendGranularity === g ? 'is-active' : ''}`}
                            onClick={() => setTrendGranularity(g)}
                          >
                            {g[0].toUpperCase() + g.slice(1)}
                          </button>
                        ))}
                      </div>
                    </header>
                    <div className="qo-legend">
                      <span><i style={{ background: 'var(--brand-purple)' }} />Inspected</span>
                      <span><i style={{ background: 'var(--red)' }} />Rejected</span>
                    </div>
                    <div className="qo-chart">
                      {activeTrendData.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={activeTrendData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                            <defs>
                              <linearGradient id="qoInspected" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#7030b1" stopOpacity={0.22} />
                                <stop offset="100%" stopColor="#7030b1" stopOpacity={0} />
                              </linearGradient>
                              <linearGradient id="qoRejected" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#df5264" stopOpacity={0.16} />
                                <stop offset="100%" stopColor="#df5264" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid vertical={false} stroke="var(--grid)" strokeOpacity={0.35} strokeDasharray="3 4" />
                            <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--muted)' }} dy={6} />
                            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--muted)' }} tickFormatter={v => (v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : v)} width={48} />
                            <Tooltip content={<QoTrendTooltip />} cursor={{ stroke: 'var(--muted)', strokeDasharray: '3 3' }} />
                            <Area type="monotone" dataKey="inspected" name="Inspected" stroke="#7030b1" strokeWidth={2} fill="url(#qoInspected)" isAnimationActive={false} activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--panel)' }} />
                            <Area type="monotone" dataKey="rejected" name="Rejected" stroke="#df5264" strokeWidth={2} fill="url(#qoRejected)" isAnimationActive={false} activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--panel)' }} />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : <Empty text="No inspection trend for the selected filters." />}
                    </div>
                  </section>

                  <section className="qo-card">
                    <header className="qo-card-head">
                      <div>
                        <h2>Defect severity mix</h2>
                        <p>Failed inspections by severity</p>
                      </div>
                    </header>
                    {sevTotal ? (
                      <>
                        <div className="qo-sev-total">
                          <b>{fmt(sevTotal)}</b>
                          <span>failed inspections</span>
                        </div>
                        <div className="qo-sev-pie-wrap">
                          <div className="qo-sev-pie" role="img" aria-label={severity.map(s => `${s.severity} ${s.count}`).join(', ')}>
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={severity.map(s => ({ name: s.severity[0] + s.severity.slice(1).toLowerCase(), value: Number(s.count), key: String(s.severity).toLowerCase() }))}
                                  dataKey="value" nameKey="name" outerRadius="96%" stroke="var(--panel)" strokeWidth={2}
                                  labelLine={false}
                                  label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                                    const r = innerRadius + (outerRadius - innerRadius) * 0.58;
                                    const x = cx + r * Math.cos(-midAngle * Math.PI / 180);
                                    const y = cy + r * Math.sin(-midAngle * Math.PI / 180);
                                    return <text x={x} y={y} fill="#fff" fontSize={12} fontWeight={700} textAnchor="middle" dominantBaseline="central">{`${(percent * 100).toFixed(0)}%`}</text>;
                                  }}
                                >
                                  {severity.map(s => <Cell key={s.severity} fill={SEV_COLORS[String(s.severity).toLowerCase()] || '#94a3b8'} />)}
                                </Pie>
                                <Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} formatter={(v, n) => [fmt(v), n]} />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                          <ul className="qo-sev-legend">
                            {severity.map(s => {
                              const share = (100 * Number(s.count)) / sevTotal;
                              const key = String(s.severity).toLowerCase();
                              return (
                                <li key={s.severity}>
                                  <i style={{ background: SEV_COLORS[key] || '#94a3b8' }} />
                                  <span>{s.severity[0] + s.severity.slice(1).toLowerCase()}</span>
                                  <b>{fmt(s.count)}</b>
                                  <em>{share.toFixed(1)}%</em>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                        <button type="button" className="qo-link qo-card-foot" onClick={() => setPage('Root-cause investigation')}>
                          Investigate critical defects <ArrowRight size={14} />
                        </button>
                      </>
                    ) : <Empty text="No severity data for the selected filters." />}
                  </section>
                </div>

                {/* Pareto + plants */}
                <div className="qo-grid">
                  <section className="qo-card qo-span-2">
                    <header className="qo-card-head">
                      <div>
                        <h2>Defect Pareto</h2>
                        <p>Highest-volume defect categories with share and cumulative contribution</p>
                      </div>
                      <button type="button" className="qo-link" onClick={() => setPage('Root-cause investigation')}>
                        Root-cause analysis <ArrowRight size={14} />
                      </button>
                    </header>
                    {defects.length ? (
                      <div className="qo-pareto" role="table" aria-label="Defect Pareto">
                        <div className="qo-pareto-row qo-pareto-row--head" role="row">
                          <span role="columnheader">Defect</span>
                          <span role="columnheader" aria-hidden="true" />
                          <span role="columnheader">Count</span>
                          <span role="columnheader">Share</span>
                          <span role="columnheader">Cum.</span>
                        </div>
                        {defects.map((d, i) => {
                          const c = Number(d.count || 0);
                          running += c;
                          const share = defectTotal ? (100 * c) / defectTotal : 0;
                          const cum = defectTotal ? (100 * running) / defectTotal : 0;
                          return (
                            <div className="qo-pareto-row" role="row" key={d.defect_code || d.defect} title={`${d.defect}: ${fmt(c)} failed inspections`}>
                              <span className="qo-pareto-name" role="cell">
                                <em>{String(i + 1).padStart(2, '0')}</em>
                                {d.defect}
                                {d.defect_code && <small>{d.defect_code}</small>}
                              </span>
                              <span className="qo-pareto-bar" role="cell"><i style={{ width: `${(100 * c) / defectMax}%` }} /></span>
                              <span className="qo-num" role="cell">{fmt(c)}</span>
                              <span className="qo-num qo-muted" role="cell">{share.toFixed(1)}%</span>
                              <span className="qo-num qo-muted" role="cell">{cum.toFixed(0)}%</span>
                            </div>
                          );
                        })}
                      </div>
                    ) : <Empty text="No defects recorded for the selected filters." />}
                  </section>

                  <section className="qo-card">
                    <header className="qo-card-head">
                      <div>
                        <h2>Plant comparison</h2>
                        <p>Rejection rate vs overall average ({pct(avgRate)})</p>
                      </div>
                    </header>
                    {plants.length ? (
                      <ul className="qo-plants">
                        {plants.map(p => {
                          const rate = Number(p.rejection_rate || 0);
                          const diff = rate - avgRate;
                          const worse = diff > 0.005;
                          return (
                            <li className="qo-plant" key={p.plant}>
                              <div className="qo-plant-head">
                                <span className="qo-plant-icon"><Factory size={16} /></span>
                                <b>{p.plant}</b>
                                <span className={`qo-delta ${worse ? 'is-bad' : 'is-good'}`}>
                                  {diff >= 0 ? '+' : '−'}{Math.abs(diff).toFixed(2)} pts
                                </span>
                              </div>
                              <div className="qo-plant-rate">
                                <b>{pct(rate)}</b>
                                <span>rejection rate</span>
                              </div>
                              <div className="qo-plant-bar"><i style={{ width: `${(100 * rate) / plantMax}%` }} /></div>
                              <div className="qo-plant-meta">
                                <span><b>{fmt(p.inspected)}</b> inspected</span>
                                <span><b>{fmt(p.rejected)}</b> rejected</span>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    ) : <Empty text="No plant data for the selected filters." />}
                  </section>
                </div>

              </div>
            );
          })()}

          {/* ========================================================================= */}
          {/* PAGE: ARCHITECTURE OVERVIEW (MATCHING REFERENCE SYSTEM ARCHITECTURE IMAGE) */}
          {/* ========================================================================= */}
          {viewPage === 'Home page' && (
            <div className="arch-overview-page">


              {/* 4-QUADRANT COCKPIT GRID */}
              <div className="arch-cockpit-grid">
                {/* LEFT COLUMN: PIPELINE (TOP) & STAGE DETAILS (BOTTOM) */}
                <div className="arch-cockpit-col">
                  {/* 1. TOP-LEFT: SYSTEM ARCHITECTURE PIPELINE (5 STAGES) */}
                  <div className="arch-cockpit-panel arch-pipeline-panel">
                    <div className="arch-panel-head">
                      <div className="arch-panel-title-wrap">
                        <div className="arch-panel-title-icon" style={{ background: '#f3e8ff', color: '#7c3aed' }}>
                          <GitFork size={13} />
                        </div>
                        <h3>System Architecture Pipeline</h3>
                      </div>
                      <span className="arch-panel-sub" onClick={() => setSelectedArchStage('5')}>
                        Click any card to inspect details ⌵
                      </span>
                    </div>

                    <div className="arch-pipeline-container">
                      {/* Card 1: 1. SOURCE SYSTEM (DATA INTEGRATION) */}
                      <div
                        className={`arch-pipeline-card card-1 ${selectedArchStage === '1' ? 'is-active' : ''}`}
                        onClick={() => { setSelectedArchStage('1'); setSelectedArchSubItem('1-all'); setSelectedProblem(null); setExpandedStep(null); }}
                        title="Click to inspect Stage 1 Source Systems (Data Integration)"
                      >
                        <div className="arch-card-banner banner-card-1">
                          <div className="arch-banner-vertical">
                            <Factory size={15} className="arch-banner-top-icon" />
                            <b className="banner-title">1. SOURCE SYSTEM</b>
                            <span className="banner-sub">(DATA INTEGRATION)</span>
                          </div>
                        </div>
                        <div className="arch-card-body">
                          <div className="arch-source-pill-list">
                            <div
                              className={`arch-source-pill pill-blue ${selectedArchSubItem === '1-erp' ? 'is-sub-active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setSelectedArchStage('1'); setSelectedArchSubItem('1-erp'); setSelectedProblem(null); setExpandedStep(null); }}
                              title="Click to inspect ERP & MES Ingestion details"
                            >
                              <span className="arch-ico is-blue"><Server size={18} /></span>
                              <div className="pill-text-wrap">
                                <b>ERP &amp; MES</b>
                                <small>(SAP / Oracle / Etc.)</small>
                              </div>
                            </div>
                            <div
                              className={`arch-source-pill pill-green ${selectedArchSubItem === '1-excel' ? 'is-sub-active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setSelectedArchStage('1'); setSelectedArchSubItem('1-excel'); setSelectedProblem(null); setExpandedStep(null); }}
                              title="Click to inspect Excel & Files Ingestion details"
                            >
                              <span className="arch-ico is-green"><FileSpreadsheet size={18} /></span>
                              <div className="pill-text-wrap">
                                <b>Excel &amp; Files</b>
                                <small>(CSV / XLSX / Etc.)</small>
                              </div>
                            </div>
                            <div
                              className={`arch-source-pill pill-purple ${selectedArchSubItem === '1-api' ? 'is-sub-active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setSelectedArchStage('1'); setSelectedArchSubItem('1-api'); setSelectedProblem(null); setExpandedStep(null); }}
                              title="Click to inspect APIs & ETL Ingestion details"
                            >
                              <span className="arch-ico is-purple"><Cable size={18} /></span>
                              <div className="pill-text-wrap">
                                <b>APIs &amp; ETL</b>
                                <small>(REST / OData / Etc.)</small>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="arch-flow-arrow">&rarr;</div>

                      {/* Card 2: 2. DATA PREPARATION (ETL / DATA PIPELINE) */}
                      <div
                        className={`arch-pipeline-card card-2 ${selectedArchStage === '2' ? 'is-active' : ''}`}
                        onClick={() => { setSelectedArchStage('2'); setSelectedArchSubItem('2-all'); setSelectedProblem(null); setExpandedStep(null); }}
                        title="Click to inspect Stage 2 Data Preparation (ETL / Data Pipeline)"
                      >
                        <div className="arch-card-banner banner-card-2">
                          <div className="arch-banner-vertical">
                            <Database size={15} className="arch-banner-top-icon" />
                            <b className="banner-title banner-title-multiline">
                              <span>2. DATA</span>
                              <span>PREPARATION</span>
                            </b>
                            <span className="banner-sub">(ETL / DATA PIPELINE)</span>
                          </div>
                        </div>
                        <div className="arch-card-body">
                          <div
                            className="arch-prep-stack"
                            onClick={(e) => { e.stopPropagation(); setSelectedArchStage('2'); setSelectedArchSubItem('2-prep'); setSelectedProblem(null); setExpandedStep(null); }}
                            title="Click to inspect Prepare & Load Orchestration"
                          >
                            <span className="arch-ico arch-ico--lg is-blue"><Database size={28} /></span>
                            <b className="arch-prep-title">PREPARE &amp; LOAD</b>
                            <div className="arch-prep-pills-col">
                              <span
                                className={`arch-prep-pill pill-extract ${selectedArchSubItem === '2-extract' ? 'is-sub-active' : ''}`}
                                onClick={(e) => { e.stopPropagation(); setSelectedArchStage('2'); setSelectedArchSubItem('2-extract'); setSelectedProblem(null); setExpandedStep(null); }}
                                title="Click to inspect Data Extraction details"
                              >
                                Extract
                              </span>
                              <span
                                className={`arch-prep-pill pill-transform ${selectedArchSubItem === '2-transform' ? 'is-sub-active' : ''}`}
                                onClick={(e) => { e.stopPropagation(); setSelectedArchStage('2'); setSelectedArchSubItem('2-transform'); setSelectedProblem(null); setExpandedStep(null); }}
                                title="Click to inspect Data Transformation details"
                              >
                                Transform
                              </span>
                              <span
                                className={`arch-prep-pill pill-load ${selectedArchSubItem === '2-load' ? 'is-sub-active' : ''}`}
                                onClick={(e) => { e.stopPropagation(); setSelectedArchStage('2'); setSelectedArchSubItem('2-load'); setSelectedProblem(null); setExpandedStep(null); }}
                                title="Click to inspect Lakehouse Load details"
                              >
                                Load
                              </span>
                            </div>
                            <span
                              className={`arch-prep-sub ${selectedArchSubItem === '2-tools' ? 'is-sub-active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setSelectedArchStage('2'); setSelectedArchSubItem('2-tools'); setSelectedProblem(null); setExpandedStep(null); }}
                              title="Click to inspect SSIS / ADF / ETL Tools details"
                            >
                              (SSIS / ADF / ETL / RPA)
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="arch-flow-arrow">&rarr;</div>

                      {/* Card 3: 3. DATA & BUSINESS LAYER (DATA WAREHOUSE / SEMANTIC MODEL) */}
                      <div
                        className={`arch-pipeline-card card-3 ${selectedArchStage === '3' ? 'is-active' : ''}`}
                        onClick={() => { setSelectedArchStage('3'); setSelectedArchSubItem('3-all'); setSelectedProblem(null); setExpandedStep(null); }}
                        title="Click to inspect Stage 3 Data & Business Layer"
                      >
                        <div className="arch-card-banner banner-card-3">
                          <div className="arch-banner-vertical">
                            <Database size={15} className="arch-banner-top-icon" />
                            <b className="banner-title">3. DATA &amp; BUSINESS LAYER</b>
                            <span className="banner-sub">(DATA WAREHOUSE / SEMANTIC MODEL)</span>
                          </div>
                        </div>
                        <div className="arch-card-body">
                          <div className="arch-source-pill-list">
                            <div
                              className={`arch-source-pill pill-purple ${selectedArchSubItem === '3-cleaned' ? 'is-sub-active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setSelectedArchStage('3'); setSelectedArchSubItem('3-cleaned'); setSelectedProblem(null); setExpandedStep(null); }}
                              title="Click to inspect Cleaned & Integrated Lakehouse details"
                            >
                              <span className="arch-ico is-purple"><Boxes size={18} /></span>
                              <div className="pill-text-wrap">
                                <b>Cleaned &amp; Integrated Data</b>
                                <small>(Single Source of Truth)</small>
                              </div>
                            </div>
                            <div
                              className={`arch-source-pill pill-cyan ${selectedArchSubItem === '3-semantic' ? 'is-sub-active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setSelectedArchStage('3'); setSelectedArchSubItem('3-semantic'); setSelectedProblem(null); setExpandedStep(null); }}
                              title="Click to inspect Business & Semantic Model details"
                            >
                              <span className="arch-ico is-cyan"><Share2 size={18} /></span>
                              <div className="pill-text-wrap">
                                <b>Business / Semantic Model</b>
                                <small>(Metrics / KPIs / Logic)</small>
                              </div>
                            </div>
                            <div
                              className={`arch-source-pill pill-green ${selectedArchSubItem === '3-aggregated' ? 'is-sub-active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setSelectedArchStage('3'); setSelectedArchSubItem('3-aggregated'); setSelectedProblem(null); setExpandedStep(null); }}
                              title="Click to inspect Aggregated & Optimized Data Marts details"
                            >
                              <span className="arch-ico is-green"><Table size={18} /></span>
                              <div className="pill-text-wrap">
                                <b>Aggregated &amp; Optimized Data</b>
                                <small>(Facts / Dimensions / Views)</small>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="arch-flow-arrow">&rarr;</div>

                      {/* Card 4: 4. CONSUMPTION (BI / REPORTING / APPS) */}
                      <div
                        className={`arch-pipeline-card card-4 ${selectedArchStage === '4' ? 'is-active' : ''}`}
                        onClick={() => { setSelectedArchStage('4'); setSelectedArchSubItem('4-all'); setSelectedProblem(null); setExpandedStep(null); }}
                        title="Click to inspect Stage 4 Consumption (BI / Reporting / Apps)"
                      >
                        <div className="arch-card-banner banner-card-4">
                          <div className="arch-banner-vertical">
                            <BarChart3 size={15} className="arch-banner-top-icon" />
                            <b className="banner-title">4. CONSUMPTION</b>
                            <span className="banner-sub">(BI / REPORTING / APPS)</span>
                          </div>
                        </div>
                        <div className="arch-card-body">
                          <div
                            className="arch-consumption-stack"
                            onClick={(e) => { e.stopPropagation(); setSelectedArchStage('4'); setSelectedArchSubItem('4-reports'); setSelectedProblem(null); setExpandedStep(null); }}
                            title="Click to inspect Reports & Dashboards details"
                          >
                            <span className="arch-ico arch-ico--lg is-navy"><LineChart size={28} /></span>
                            <b className="arch-consumption-title">Reports &amp; Dashboards</b>
                            <span className="arch-consumption-sub">(Power BI / Tableau / Custom Apps)</span>
                            <div className="arch-bi-logos-row">
                              <div
                                className={`arch-bi-chip pbi ${selectedArchSubItem === '4-pbi' ? 'is-sub-active' : ''}`}
                                onClick={(e) => { e.stopPropagation(); setSelectedArchStage('4'); setSelectedArchSubItem('4-pbi'); setSelectedProblem(null); setExpandedStep(null); }}
                                title="Click to inspect Microsoft Power BI integration"
                              >
                                <BarChart3 size={15} />
                              </div>
                              <div
                                className={`arch-bi-chip tableau ${selectedArchSubItem === '4-tableau' ? 'is-sub-active' : ''}`}
                                onClick={(e) => { e.stopPropagation(); setSelectedArchStage('4'); setSelectedArchSubItem('4-tableau'); setSelectedProblem(null); setExpandedStep(null); }}
                                title="Click to inspect Tableau Analytics integration"
                              >
                                <PieChartIcon size={15} />
                              </div>
                              <div
                                className={`arch-bi-chip apps ${selectedArchSubItem === '4-apps' ? 'is-sub-active' : ''}`}
                                onClick={(e) => { e.stopPropagation(); setSelectedArchStage('4'); setSelectedArchSubItem('4-apps'); setSelectedProblem(null); setExpandedStep(null); }}
                                title="Click to inspect Custom Web Apps & AI Agent details"
                              >
                                <LayoutGrid size={15} />
                              </div>
                            </div>
                            <span className="arch-consumption-footer">(Power BI / Tableau / Etc.)</span>
                          </div>
                        </div>
                      </div>

                      <div className="arch-flow-arrow">&rarr;</div>

                      {/* Card 5: 5. BUSINESS OUTCOME (INSIGHTS & ACTIONS) */}
                      <div
                        className={`arch-pipeline-card card-5 ${selectedArchStage === '5' ? 'is-active' : ''}`}
                        onClick={() => { setSelectedArchStage('5'); setSelectedArchSubItem('5-all'); setSelectedProblem(null); setExpandedStep(null); }}
                        title="Click to inspect Stage 5 Business Outcome (Insights & Actions)"
                      >
                        <div className="arch-card-banner banner-card-5">
                          <div className="arch-banner-vertical">
                            <Users size={16} className="arch-banner-top-icon" />
                            <b className="banner-title">5. BUSINESS OUTCOME</b>
                            <span className="banner-sub">(INSIGHTS &amp; ACTIONS)</span>
                          </div>
                        </div>
                        <div className="arch-card-body">
                          <div className="arch-source-pill-list">
                            <div
                              className={`arch-source-pill pill-amber ${selectedArchSubItem === '5-decisions' ? 'is-sub-active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setSelectedArchStage('5'); setSelectedArchSubItem('5-decisions'); setSelectedProblem(null); setExpandedStep(null); }}
                              title="Click to inspect Data-Driven Decisions details"
                            >
                              <span className="arch-ico is-amber"><TrendingUp size={18} /></span>
                              <div className="pill-text-wrap">
                                <b>Data-Driven Decisions</b>
                                <small>(Real-time / Historical)</small>
                              </div>
                            </div>
                            <div
                              className={`arch-source-pill pill-lime ${selectedArchSubItem === '5-alerts' ? 'is-sub-active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setSelectedArchStage('5'); setSelectedArchSubItem('5-alerts'); setSelectedProblem(null); setExpandedStep(null); }}
                              title="Click to inspect Alerts & Early Actions details"
                            >
                              <span className="arch-ico is-yellow"><Bell size={18} /></span>
                              <div className="pill-text-wrap">
                                <b>Alerts &amp; Early Actions</b>
                                <small>(Threshold / Anomaly)</small>
                              </div>
                            </div>
                            <div
                              className={`arch-source-pill pill-blue ${selectedArchSubItem === '5-impact' ? 'is-sub-active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setSelectedArchStage('5'); setSelectedArchSubItem('5-impact'); setSelectedProblem(null); setExpandedStep(null); }}
                              title="Click to inspect Operational & Business Impact details"
                            >
                              <span className="arch-ico is-blue"><Target size={18} /></span>
                              <div className="pill-text-wrap">
                                <b>Operational &amp; Business Impact</b>
                                <small>(Efficiency / Quality / Yield)</small>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3. BOTTOM-LEFT: STAGE DETAILS (DYNAMIC INTERACTIVE DEEP DIVE WITH SUB-ITEM & PROBLEM DRILLDOWN) */}
                  {(() => {
                    const isProblemMode = Boolean(selectedProblem);
                    const currentDetail = isProblemMode
                      ? (PROBLEMS_DETAILS[selectedProblem] || PROBLEMS_DETAILS['prob-1'])
                      : (ARCH_STAGE_DETAILS[selectedArchSubItem] || ARCH_STAGE_DETAILS[`${selectedArchStage}-all`] || ARCH_STAGE_DETAILS['1-all']);
                    const stageSubTabs = !isProblemMode ? (STAGE_SUB_TABS[selectedArchStage] || []) : [];
                    const problemTabs = [
                      { id: 'prob-1', label: '01 Delays' },
                      { id: 'prob-2', label: '02 Blindspots' },
                      { id: 'prob-3', label: '03 Disruptions' },
                      { id: 'prob-4', label: '04 Bottlenecks' },
                      { id: 'prob-5', label: '05 SLA-Breaches' }
                    ];

                    const fullTitle = String(currentDetail.title || '');
                    const cut = fullTitle.indexOf(' (');
                    const mainTitle = cut > 0 ? fullTitle.slice(0, cut) : fullTitle;
                    const subTitle = cut > 0 ? fullTitle.slice(cut + 2).replace(/\)\s*$/, '') : '';
                    const tableList = String(currentDetail.tables || '').split(',').map(t => t.trim()).filter(Boolean);
                    const tabs = isProblemMode
                      ? problemTabs.map(pt => ({ id: pt.id, label: pt.label, active: selectedProblem === pt.id, pick: () => { setSelectedProblem(pt.id); setExpandedStep(null); } }))
                      : stageSubTabs.map(tab => ({ id: tab.id, label: tab.label, active: selectedArchSubItem === tab.id, pick: () => { setSelectedArchSubItem(tab.id); setExpandedStep(null); } }));

                    return (
                      <div className="arch-cockpit-panel arch-details-panel dp">
                        <header className="dp-head">
                          <span className="dp-icon"><Zap size={15} /></span>
                          <div className="dp-title">
                            <h3 title={fullTitle}>{mainTitle}</h3>
                            {subTitle && <span>{subTitle}</span>}
                          </div>
                          <div className="dp-head-actions">
                            {isProblemMode && (
                              <button
                                type="button"
                                className="dp-back"
                                onClick={() => { setSelectedProblem(null); setExpandedStep(null); }}
                                title="Return to the architecture pipeline"
                              >
                                <ArrowLeft size={13} /> Pipeline
                              </button>
                            )}
                            {currentDetail.badge && <span className="dp-badge">{currentDetail.badge}</span>}
                          </div>
                        </header>

                        <div className="dp-body">
                          {tabs.length > 0 && (
                            <div className="dp-tabs" role="tablist" aria-label={isProblemMode ? 'Agent problems' : 'Pipeline components'}>
                              <span className="dp-tabs-label">{isProblemMode ? 'Problem' : 'Inspect'}</span>
                              {tabs.map(t => (
                                <button
                                  key={t.id}
                                  type="button"
                                  role="tab"
                                  aria-selected={t.active}
                                  className={`dp-tab ${t.active ? 'is-active' : ''}`}
                                  onClick={t.pick}
                                >
                                  {t.label}
                                </button>
                              ))}
                            </div>
                          )}

                          <p className="dp-desc">{currentDetail.desc}</p>

                          <div className="dp-meta">
                            <div className="dp-meta-card">
                              <small>Sources &amp; protocols</small>
                              <p>{currentDetail.sources}</p>
                            </div>
                            <div className="dp-meta-card">
                              <small>Database tables</small>
                              <div className="dp-chips">
                                {tableList.map(t => <code key={t}>{t}</code>)}
                              </div>
                            </div>
                          </div>

                          <div className="dp-steps-head">
                            <b>Execution logic &amp; operational flow</b>
                            <span>Select a step for technical detail</span>
                          </div>

                          <ol className="dp-steps">
                            {currentDetail.steps.map(st => {
                              const open = expandedStep === st.num;
                              return (
                                <li key={st.num} className={`dp-step ${open ? 'is-open' : ''}`}>
                                  <button
                                    type="button"
                                    className="dp-step-btn"
                                    aria-expanded={open}
                                    onClick={() => setExpandedStep(open ? null : st.num)}
                                  >
                                    <span className="dp-step-num">{st.num}</span>
                                    <span className="dp-step-text">
                                      <b>{String(st.title).replace(/:\s*$/, '')}</b>
                                      <span>{st.text}</span>
                                    </span>
                                    <ChevronDown size={15} className="dp-step-chev" aria-hidden="true" />
                                  </button>
                                  {open && st.technicalDetail && (
                                    <dl className="dp-tech">
                                      <div><dt>How it works</dt><dd><code>{st.technicalDetail.protocol}</code></dd></div>
                                      <div><dt>Speed</dt><dd className="dp-speed">{st.technicalDetail.latency}</dd></div>
                                      <div><dt>Quality check</dt><dd>{st.technicalDetail.verification}</dd></div>
                                      <div><dt>What happens</dt><dd>{st.technicalDetail.action}</dd></div>
                                    </dl>
                                  )}
                                </li>
                              );
                            })}
                          </ol>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* RIGHT COLUMN: PROBLEMS SOLVED (TOP) & CORE QUALITY KPIS (BOTTOM) */}
                <div className="arch-cockpit-col">
                  {/* 2. TOP-RIGHT: PROBLEMS SOLVED BY AGENTS (5 COLOR BANNERS) */}
                  <div className="arch-cockpit-panel arch-problems-panel">
                    <div className="arch-panel-head">
                      <div className="arch-panel-title-wrap">
                        <Flame size={13} color="#ef4444" />
                        <h3>Problems Solved by Agents</h3>
                      </div>
                      <span className="badge" style={{ background: '#fee2e2', color: '#991b1b', fontSize: '6.8px', fontWeight: 800 }}>
                        5 CORE PROBLEMS
                      </span>
                    </div>

                    <div className="arch-problems-list">
                      {/* Problem 01 */}
                      <div
                        className={`arch-problem-row delays ${selectedProblem === 'prob-1' ? 'is-problem-active' : ''}`}
                        onClick={() => { setSelectedProblem('prob-1'); setExpandedStep(null); }}
                        title="Click to view details for Problem 01 in the details card below"
                      >
                        <div className="arch-problem-left">
                          <span className="arch-problem-num">01</span>
                          <span className="arch-problem-title">DELAYS &bull; STOP PRODUCTION DELAYS</span>
                        </div>
                        <Clock size={13} />
                      </div>

                      {/* Problem 02 */}
                      <div
                        className={`arch-problem-row blindspots ${selectedProblem === 'prob-2' ? 'is-problem-active' : ''}`}
                        onClick={() => { setSelectedProblem('prob-2'); setExpandedStep(null); }}
                        title="Click to view details for Problem 02 in the details card below"
                      >
                        <div className="arch-problem-left">
                          <span className="arch-problem-num">02</span>
                          <span className="arch-problem-title">BLINDSPOTS &bull; ALL FACTORY DATA IN ONE PLACE</span>
                        </div>
                        <AlertTriangle size={13} />
                      </div>

                      {/* Problem 03 */}
                      <div
                        className={`arch-problem-row disruptions ${selectedProblem === 'prob-3' ? 'is-problem-active' : ''}`}
                        onClick={() => { setSelectedProblem('prob-3'); setExpandedStep(null); }}
                        title="Click to view details for Problem 03 in the details card below"
                      >
                        <div className="arch-problem-left">
                          <span className="arch-problem-num">03</span>
                          <span className="arch-problem-title">DISRUPTIONS &bull; FAST ROOT CAUSE FINDER</span>
                        </div>
                        <Flame size={13} />
                      </div>

                      {/* Problem 04 */}
                      <div
                        className={`arch-problem-row bottlenecks ${selectedProblem === 'prob-4' ? 'is-problem-active' : ''}`}
                        onClick={() => { setSelectedProblem('prob-4'); setExpandedStep(null); }}
                        title="Click to view details for Problem 04 in the details card below"
                      >
                        <div className="arch-problem-left">
                          <span className="arch-problem-num">04</span>
                          <span className="arch-problem-title">BOTTLENECKS &bull; AI QUALITY ASSISTANT</span>
                        </div>
                        <Layers size={13} />
                      </div>

                      {/* Problem 05 */}
                      <div
                        className={`arch-problem-row slabreaches ${selectedProblem === 'prob-5' ? 'is-problem-active' : ''}`}
                        onClick={() => { setSelectedProblem('prob-5'); setExpandedStep(null); }}
                        title="Click to view details for Problem 05 in the details card below"
                      >
                        <div className="arch-problem-left">
                          <span className="arch-problem-num">05</span>
                          <span className="arch-problem-title">SLA-BREACHES &bull; ON-TIME ACTIONS &amp; ALERTS</span>
                        </div>
                        <ShieldAlert size={13} />
                      </div>
                    </div>
                  </div>

                  {/* 4. BOTTOM-RIGHT: CORE QUALITY KPIS (REPLACING HEATMAP) */}
                  <div className="arch-cockpit-panel arch-kpi-panel">
                    <div className="arch-panel-head">
                      <div className="arch-panel-title-wrap">
                        <div className="arch-panel-title-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                          <BarChart3 size={13} />
                        </div>
                        <h3>Core Quality KPIs</h3>
                      </div>
                      <span className="badge" style={{ background: '#dcfce7', color: '#15803d', fontSize: '6.8px', fontWeight: 800 }}>
                        LIVE METRICS &bull; STAR SCHEMA
                      </span>
                    </div>

                    <div className="arch-kpis-grid">
                      {/* KPI 1: Total Inspections */}
                      <div className="arch-kpi-tile blue">
                        <div className="arch-kpi-tile-top">
                          <span className="arch-kpi-tile-label">Total Inspections Monitored</span>
                          <div className="arch-kpi-tile-icon"><ClipboardCheck size={13} /></div>
                        </div>
                        <div className="arch-kpi-tile-value">{fmt(k.inspections)}</div>
                        <div className="arch-kpi-tile-sub">Continuous stream across lines</div>
                      </div>

                      {/* KPI 2: Rejected Units (NCRs) */}
                      <div className="arch-kpi-tile orange">
                        <div className="arch-kpi-tile-top">
                          <span className="arch-kpi-tile-label">Rejected Units (NCRs)</span>
                          <div className="arch-kpi-tile-icon"><TriangleAlert size={13} /></div>
                        </div>
                        <div className="arch-kpi-tile-value">{fmt(k.failed)}</div>
                        <div className="arch-kpi-tile-sub">{pct(k.rejection_rate)} rejection rate</div>
                      </div>

                      {/* KPI 3: First-Pass Yield (FPY) */}
                      <div className="arch-kpi-tile green">
                        <div className="arch-kpi-tile-top">
                          <span className="arch-kpi-tile-label">First-Pass Yield (FPY)</span>
                          <div className="arch-kpi-tile-icon"><Target size={13} /></div>
                        </div>
                        <div className="arch-kpi-tile-value">
                          {k.rejection_rate == null ? '—' : pct(100 - Number(k.rejection_rate))}
                        </div>
                        <div className="arch-kpi-tile-sub">Target &gt; 95.00% &bull; Compliance</div>
                      </div>

                      {/* KPI 4: Scrap Loss Prevented */}
                      <div className="arch-kpi-tile purple">
                        <div className="arch-kpi-tile-top">
                          <span className="arch-kpi-tile-label">Scrap Loss Prevented</span>
                          <div className="arch-kpi-tile-icon"><ShieldCheck size={13} /></div>
                        </div>
                        <div className="arch-kpi-tile-value">
                          {fmtINR(agentRun?.report?.financial_risk_mitigation?.loss_prevented || 290400)}
                        </div>
                        <div className="arch-kpi-tile-sub">Autonomous P1 containment savings</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}




          {/* ========================================================================= */}
          {/* PAGE: DEFECT ENTRY */}
          {/* ========================================================================= */}
          {defectModalOpen && (
            <div
              className="dx-modal"
              role="dialog" aria-modal="true" aria-label="Manual defect entry"
              onMouseDown={e => { if (e.target === e.currentTarget) setDefectModalOpen(false); }}
            >
            <div className="dx-modal-box">
            <div className="manual-entry-page dx">
              <header className="dx-head dx-modal-head">
                <div>
                  <h1>Manual defect entry</h1>
                  <p>Record an inspection result or defect — it is saved to the live database and appears on the dashboards.</p>
                </div>
                <button type="button" className="dx-modal-close" onClick={() => setDefectModalOpen(false)} aria-label="Close">
                  <X size={18} />
                </button>
              </header>

              {/* SUCCESS TOAST BANNER */}
              {defectSuccessNotice && (
                <div className="defect-success-banner">
                  <div className="defect-success-icon"><CheckCircle2 size={22} /></div>
                  <div className="defect-success-content">
                    <b>Inspection Recorded Successfully!</b>
                    <p>
                      Assigned Inspection ID: <code>{defectSuccessNotice.inspection_id}</code> ·
                      Serial Number: <code>{defectSuccessNotice.serial_number}</code> ·
                      Result: <b>{defectSuccessNotice.result}</b>
                      {defectSuccessNotice.ncr_id && (
                        <span> · Linked High-Priority NCR: <code>{defectSuccessNotice.ncr_id}</code></span>
                      )}
                    </p>
                  </div>
                  <div className="defect-success-actions">
                    <button
                      className="btn outline"
                      style={{ fontSize: '12px', padding: '6px 10px' }}
                      onClick={() => {
                        setSerial(defectSuccessNotice.serial_number);
                        setPage('Product traceability');
                      }}
                    >
                      <PackageSearch size={13} />
                      <span>Trace Unit</span>
                    </button>
                    {defectSuccessNotice.ncr_id && (
                      <button
                        className="btn primary"
                        style={{ fontSize: '12px', padding: '6px 10px' }}
                        onClick={() => setPage('NCR & CAPA')}
                      >
                        <FileWarning size={13} />
                        <span>View NCR</span>
                      </button>
                    )}
                    <button
                      className="icon-btn"
                      onClick={() => setDefectSuccessNotice(null)}
                      title="Dismiss"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
              )}

              {/* MAIN FORM & LIVE TICKET PREVIEW GRID */}
              <div className="manual-grid">
                {/* LEFT: DEFECT ENTRY FORM */}
                <div className="panel defect-form-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Shop-Floor Defect Logging Form</h3>
                      <p>Enter physical inspection observation parameters. Live ingestion syncs to Neon PostgreSQL immediately.</p>
                    </div>
                  </div>

                  <form onSubmit={handleManualDefectSubmit} className="manual-defect-form">
                    <section className="dx-sec">
                      <header className="dx-sec-head"><span>1</span><h4>Production context</h4></header>
                    <div className="form-row-2">
                      <div className="form-field">
                        <label>Plant / Manufacturing Facility</label>
                        <select
                          value={manualForm.plant_id}
                          onChange={e => setManualForm({ ...manualForm, plant_id: e.target.value })}
                        >
                          <option value="IN-KA-01">IN-KA-01 (Bengaluru Plant)</option>
                          <option value="IN-TN-01">IN-TN-01 (Chennai Plant)</option>
                        </select>
                      </div>

                      <div className="form-field">
                        <label>Production Assembly Line</label>
                        <select
                          value={manualForm.line_id}
                          onChange={e => setManualForm({ ...manualForm, line_id: e.target.value })}
                        >
                          <option value="FAL-L1">FAL-L1 (Final Assembly Line 1)</option>
                          <option value="FAL-L2">FAL-L2 (Final Assembly Line 2 - High Risk)</option>
                          <option value="SMT-L1">SMT-L1 (Surface Mount Line 1)</option>
                          <option value="SMT-L2">SMT-L2 (Surface Mount Line 2)</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-row-2">
                      <div className="form-field">
                        <label>Inspection Station ID</label>
                        <select
                          value={manualForm.station_id}
                          onChange={e => setManualForm({ ...manualForm, station_id: e.target.value })}
                        >
                          <option value="ST-QA-010">ST-QA-010 (Final OQC Inspection)</option>
                          <option value="ST-SMT-030">ST-SMT-030 (High-Speed Chip Mount)</option>
                          <option value="ST-SMT-010">ST-SMT-010 (Solder Paste Printing)</option>
                          <option value="ST-SMT-020">ST-SMT-020 (Spi 3D Paste Inspection)</option>
                          <option value="ST-SMT-060">ST-SMT-060 (Reflow Oven Zone 4)</option>
                          <option value="ST-TST-010">ST-TST-010 (Battery &amp; Power Boot Test)</option>
                          <option value="ST-TST-020">ST-TST-020 (RF 5G / Camera Lens Test)</option>
                          <option value="ST-TST-030">ST-TST-030 (Acoustic &amp; Vibration Test)</option>
                          <option value="ST-FAL-010">ST-FAL-010 (Display &amp; Housing Mount)</option>
                        </select>
                      </div>

                      <div className="form-field">
                        <label>Inspection Stage / Gate</label>
                        <select
                          value={manualForm.inspection_stage}
                          onChange={e => setManualForm({ ...manualForm, inspection_stage: e.target.value })}
                        >
                          <option value="FAL">FAL (Final Assembly Line)</option>
                          <option value="SMT">SMT (Surface Mount Technology)</option>
                          <option value="IQC">IQC (Incoming Quality Control)</option>
                          <option value="OQC">OQC (Outgoing Quality Control)</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-row-2">
                      <div className="form-field">
                        <label>Smartphone Product Model</label>
                        <select
                          value={manualForm.product_id}
                          onChange={e => setManualForm({ ...manualForm, product_id: e.target.value })}
                        >
                          <option value="SPH-A15-128">SPH-A15-128 (Standard 128GB)</option>
                          <option value="SPH-A15-256">SPH-A15-256 (High-Tier 256GB)</option>
                          <option value="SPH-PRO-256">SPH-PRO-256 (Flagship Pro 256GB)</option>
                        </select>
                      </div>

                      <div className="form-field">
                        <label>Production Order (SAP Mvt)</label>
                        <input
                          type="text"
                          value={manualForm.production_order_id}
                          onChange={e => setManualForm({ ...manualForm, production_order_id: e.target.value })}
                          placeholder="e.g. PO-000214"
                          required
                        />
                      </div>
                    </div>

                    </section>

                    <section className="dx-sec">
                      <header className="dx-sec-head"><span>2</span><h4>Unit identification</h4></header>
                    <div className="form-field">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <label style={{ margin: 0 }}>Unit Serial Number (MES Barcode Scan)</label>
                        <button
                          type="button"
                          className="text-action"
                          style={{ fontSize: '11px', padding: 0 }}
                          onClick={() => setManualForm({ ...manualForm, serial_number: makeRandomSerial() })}
                        >
                          <RefreshCw size={11} />
                          <span>Generate Next Barcode</span>
                        </button>
                      </div>
                      <div className="serial-input-wrap">
                        <ScanSearch size={15} style={{ color: 'var(--muted)' }} />
                        <input
                          type="text"
                          className="mono"
                          value={manualForm.serial_number}
                          onChange={e => setManualForm({ ...manualForm, serial_number: e.target.value.toUpperCase() })}
                          placeholder="SN261118XXXXXX"
                          required
                        />
                      </div>
                    </div>

                    </section>

                    <section className="dx-sec">
                      <header className="dx-sec-head"><span>3</span><h4>Inspection result</h4></header>
                    <div className="form-field">
                      <label>Inspection Gate Result</label>
                      <div className="result-toggle-group">
                        <button
                          type="button"
                          className={`result-toggle-btn fail ${manualForm.result === 'FAIL' ? 'active' : ''}`}
                          onClick={() => {
                            setManualForm({
                              ...manualForm,
                              result: 'FAIL',
                              defect_code: manualForm.defect_code === 'NONE' ? 'D001' : manualForm.defect_code,
                              severity: manualForm.severity === 'NONE' ? 'MAJOR' : manualForm.severity,
                              disposition: manualForm.disposition === 'RELEASE' ? 'REWORK' : manualForm.disposition
                            });
                          }}
                        >
                          <AlertTriangle size={14} />
                          <span>FAIL (Defect Detected)</span>
                        </button>

                        <button
                          type="button"
                          className={`result-toggle-btn pass ${manualForm.result === 'PASS' ? 'active' : ''}`}
                          onClick={() => {
                            setManualForm({
                              ...manualForm,
                              result: 'PASS',
                              defect_code: 'NONE',
                              defect_name: 'None (Clean Pass)',
                              severity: 'NONE',
                              disposition: 'RELEASE',
                              measurement_value: 99.4,
                              create_ncr: false
                            });
                          }}
                        >
                          <CheckCircle2 size={14} />
                          <span>PASS (100% Nominal)</span>
                        </button>
                      </div>
                    </div>

                    {manualForm.result === 'FAIL' && (
                      <>
                        <div className="form-row-2">
                          <div className="form-field">
                            <label>Defect Code &amp; Failure Mode</label>
                            <select
                              value={manualForm.defect_code}
                              onChange={e => {
                                const code = e.target.value;
                                const matched = defectCatalog.find(d => d.defect_code === code);
                                setManualForm({
                                  ...manualForm,
                                  defect_code: code,
                                  defect_name: matched ? matched.defect_name : code,
                                  severity: matched ? matched.severity : 'MAJOR',
                                  disposition: matched ? matched.disposition_default : 'REWORK'
                                });
                              }}
                            >
                              {defectCatalog.length > 0 ? (
                                defectCatalog.map(d => (
                                  <option key={d.defect_code} value={d.defect_code}>
                                    {d.defect_code} · {d.defect_name} ({d.defect_category})
                                  </option>
                                ))
                              ) : (
                                <>
                                  <option value="D001">D001 · Solder Bridge (SMT)</option>
                                  <option value="D002">D002 · Missing Component (SMT)</option>
                                  <option value="D003">D003 · Tombstoning (SMT)</option>
                                  <option value="D004">D004 · Display Dead Pixel (DISPLAY)</option>
                                  <option value="D005">D005 · Camera Blur (CAMERA)</option>
                                  <option value="D006">D006 · Battery Swell (FUNCTIONAL)</option>
                                  <option value="D010">D010 · Battery Flex Tear (FUNCTIONAL)</option>
                                  <option value="D014">D014 · OLED Display Delamination (DISPLAY)</option>
                                  <option value="D017">D017 · Vapor Chamber Paste Void (THERMAL)</option>
                                </>
                              )}
                            </select>
                          </div>

                          <div className="form-field">
                            <label>Defect Severity Classification</label>
                            <select
                              value={manualForm.severity}
                              onChange={e => setManualForm({ ...manualForm, severity: e.target.value })}
                            >
                              <option value="CRITICAL">CRITICAL (Direct Safety / Scrap Risk)</option>
                              <option value="MAJOR">MAJOR (Functional / Handover Rework)</option>
                              <option value="MINOR">MINOR (Cosmetic / Line Side Touch-up)</option>
                            </select>
                          </div>
                        </div>

                        <div className="form-row-2">
                          <div className="form-field">
                            <label>Target Material Disposition</label>
                            <select
                              value={manualForm.disposition}
                              onChange={e => setManualForm({ ...manualForm, disposition: e.target.value })}
                            >
                              <option value="REWORK">REWORK (Line-side Rework Station)</option>
                              <option value="SCRAP">SCRAP (Terminal Material Loss)</option>
                              <option value="HOLD">HOLD (Engineering MRB Review)</option>
                              <option value="RELEASE">RELEASE (Concession Acceptance)</option>
                            </select>
                          </div>

                          <div className="form-field">
                            <label>Measured Value (Nominal: 95.0 - 100.0)</label>
                            <input
                              type="number"
                              step="0.1"
                              value={manualForm.measurement_value}
                              onChange={e => setManualForm({ ...manualForm, measurement_value: parseFloat(e.target.value) || 0 })}
                              placeholder="e.g. 82.5"
                              required
                            />
                          </div>
                        </div>

                        {/* NCR GOVERNANCE ACCORDION */}
                        <div className="ncr-trigger-box">
                          <label className="checkbox-label">
                            <input
                              type="checkbox"
                              checked={manualForm.create_ncr}
                              onChange={e => setManualForm({ ...manualForm, create_ncr: e.target.checked })}
                            />
                            <span><b>Automatically raise High-Priority NCR in Quality QMS</b> (Requires Lead QE Sign-Off)</span>
                          </label>

                          {manualForm.create_ncr && (
                            <div className="form-row-2" style={{ marginTop: '10px' }}>
                              <div className="form-field">
                                <label>Root Cause 5M Category</label>
                                <select
                                  value={manualForm.root_cause_category}
                                  onChange={e => setManualForm({ ...manualForm, root_cause_category: e.target.value })}
                                >
                                  <option value="MACHINE">MACHINE (Nozzle Vacuum, Feeder, Oven)</option>
                                  <option value="MATERIAL">MATERIAL (Vendor Component Lot Variance)</option>
                                  <option value="METHOD">METHOD (Thermal Profile, Solder Squeegee Angle)</option>
                                  <option value="MANPOWER">MANPOWER (Operator Handover, Torque Technique)</option>
                                  <option value="ENVIRONMENT">ENVIRONMENT (Cleanroom Humidity &amp; Temp)</option>
                                </select>
                              </div>

                              <div className="form-field">
                                <label>Immediate Containment Order</label>
                                <select
                                  value={manualForm.containment_action}
                                  onChange={e => setManualForm({ ...manualForm, containment_action: e.target.value })}
                                >
                                  <option value="REWORK_INVENTORY">REWORK_INVENTORY (100% Station Routing)</option>
                                  <option value="QUARANTINE_LOT">QUARANTINE_LOT (Lock Raw Batch in SAP)</option>
                                  <option value="100_PERCENT_SORT">100_PERCENT_SORT (Manual Teardown Audit)</option>
                                  <option value="LINE_STOP">LINE_STOP (Halt Feeder for Recalibration)</option>
                                </select>
                              </div>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    </section>

                    <section className="dx-sec">
                      <header className="dx-sec-head"><span>4</span><h4>Observation notes</h4></header>
                    <div className="form-field">
                      <label>Physical Observation &amp; Defect Location Notes</label>
                      <textarea
                        rows="2"
                        value={manualForm.notes}
                        onChange={e => setManualForm({ ...manualForm, notes: e.target.value })}
                        placeholder="Detail visual inspection, pin numbers, component coordinates, or specific anomalies..."
                      />
                    </div>

                    </section>

                    <div className="form-actions dx-actions">
                      <button
                        type="submit"
                        className="btn primary"
                        disabled={submittingDefect}
                      >
                        {submittingDefect ? <LoaderCircle className="spin" size={16} /> : <CheckCircle2 size={16} />}
                        <span>Submit</span>
                      </button>

                      <button
                        type="button"
                        className="btn outline"
                        onClick={() => {
                          setManualForm({
                            plant_id: 'IN-KA-01',
                            line_id: 'FAL-L1',
                            station_id: 'ST-QA-010',
                            inspection_stage: 'FAL',
                            product_id: 'SPH-A15-128',
                            serial_number: makeRandomSerial(),
                            production_order_id: 'PO-000214',
                            defect_code: 'NONE',
                            defect_name: 'None (Clean Pass)',
                            result: 'PASS',
                            severity: 'NONE',
                            measurement_value: 99.4,
                            inspector_id: currentUser.badge || 'EMP-0049',
                            disposition: 'RELEASE',
                            notes: '',
                            create_ncr: false,
                            root_cause_category: 'MACHINE',
                            containment_action: 'REWORK_INVENTORY'
                          });
                        }}
                      >
                        Reset Form
                      </button>
                    </div>
                  </form>
                </div>

                {/* RIGHT: LIVE INSPECTION TICKET PREVIEW */}
                <div className="manual-preview-col">
                  <div className="panel defect-ticket-card">
                    <div className="ticket-header">
                      <div className="ticket-badge">SHOP-FLOOR INSPECTION TICKET</div>
                      <span className="ticket-time">{currentTime}</span>
                    </div>

                    <div className="ticket-barcode-wrap">
                      <div className="ticket-barcode-bars" />
                      <b className="ticket-serial-text">{manualForm.serial_number || 'SN261118XXXXXX'}</b>
                      <small>PO: {manualForm.production_order_id} · Product: {manualForm.product_id}</small>
                    </div>

                    <div className="ticket-divider" />

                    <div className="ticket-meta-grid">
                      <div className="ticket-meta-item">
                        <small>LINE / STATION</small>
                        <b>{manualForm.line_id} · {manualForm.station_id}</b>
                      </div>
                      <div className="ticket-meta-item">
                        <small>GATE RESULT</small>
                        <b>{manualForm.result}</b>
                      </div>
                      <div className="ticket-meta-item">
                        <small>DEFECT MODE</small>
                        <b>{manualForm.defect_code}: {manualForm.defect_name || manualForm.defect_code}</b>
                      </div>
                      <div className="ticket-meta-item">
                        <small>SEVERITY</small>
                        <b>{manualForm.severity}</b>
                      </div>
                      <div className="ticket-meta-item">
                        <small>MEASURED VALUE</small>
                        <b>{manualForm.measurement_value} <small>(Spec: 95.0-100.0)</small></b>
                      </div>
                      <div className="ticket-meta-item">
                        <small>DISPOSITION</small>
                        <b>{manualForm.disposition}</b>
                      </div>
                    </div>

                    {manualForm.notes && (
                      <div className="ticket-notes-box">
                        <small>INSPECTION REMARKS:</small>
                        <p>{manualForm.notes}</p>
                      </div>
                    )}

                    <div className="ticket-footer">
                      <div>
                        <small>INSPECTOR SIGN-OFF</small>
                        <b>{currentUser.name} ({currentUser.badge})</b>
                      </div>
                      <div className="ticket-stamp">
                        <span>QMS VERIFIED</span>
                      </div>
                    </div>
                  </div>

                  {/* SHOP-FLOOR RULES GUIDE */}
                  <div className="panel defect-guidelines-box">
                    <div className="panel-head">
                      <h3>Inspection Governance Rules</h3>
                      <p>Standard operating procedures for operator logging</p>
                    </div>
                    <div className="guideline-list">
                      <div className="guideline-item">
                        <CheckCircle2 size={14} style={{ color: 'var(--brand-purple)' }} />
                        <span><b>Rule Q-01:</b> All measurements below 95.0 require immediate REWORK routing.</span>
                      </div>
                      <div className="guideline-item">
                        <CheckCircle2 size={14} style={{ color: 'var(--brand-purple)' }} />
                        <span><b>Rule Q-02:</b> Critical defects automatically lock the serial number in MES.</span>
                      </div>
                      <div className="guideline-item">
                        <CheckCircle2 size={14} style={{ color: 'var(--brand-purple)' }} />
                        <span><b>Rule Q-03:</b> 3 consecutive defects at station ST-SMT-030 trigger P1 Line-Stop.</span>
                      </div>
                      <div className="guideline-item">
                        <CheckCircle2 size={14} style={{ color: 'var(--brand-purple)' }} />
                        <span><b>Rule Q-04:</b> Every logged unit is immediately traceable in genealogy.</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* PAGE 2: INSPECTION RESULTS */}
          {/* ========================================================================= */}
          {viewPage === 'Inspection results' && (() => {
            const total = inspections.length;
            const pageCount = Math.max(1, Math.ceil(total / inspPageSize));
            const current = Math.min(inspPage, pageCount);
            const startIdx = (current - 1) * inspPageSize;
            const rows = inspections.slice(startIdx, startIdx + inspPageSize);

            return (
              <div className="ir">
                <header className="ir-head">
                  <h1>Inspection results</h1>
                </header>

                <section className="ir-card">
                  <div className="ir-toolbar">
                    <div className="ir-title">
                      <h2>Inspection register</h2>
                      <p>Source inspection records from Neon database</p>
                    </div>
                    <div className="ir-tools">
                      <label className="ir-search">
                        <Search size={15} />
                        <input
                          value={search}
                          onChange={e => setSearch(e.target.value)}
                          placeholder="Search serial, product, plant, line_id, station, or defect..."
                          aria-label="Search inspections"
                        />
                        {search && (
                          <button type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={14} /></button>
                        )}
                      </label>
                      <span className="ir-count">{fmt(total)} records displayed</span>
                    </div>
                  </div>

                  <div className="ir-table-wrap">
                    <table className="ir-table">
                      <thead>
                        <tr>
                          {['Inspection ID', 'Timestamp', 'Plant / Line', 'Station', 'Product', 'Serial Number', 'Stage', 'Defect', 'Result', 'Severity', 'Measurement', 'Disposition'].map(x => (
                            <th key={x} className={x === 'Measurement' ? 'is-num' : ''}>{x}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map(x => (
                          <tr key={x.inspection_id}>
                            <td className="ir-id">{x.inspection_id}</td>
                            <td className="ir-time">{date(x.inspection_ts)}</td>
                            <td><span className="ir-stack"><b>{x.plant_id}</b><small>{x.line_id}</small></span></td>
                            <td><b>{x.station_id}</b></td>
                            <td>{x.product_id}</td>
                            <td>
                              <button
                                type="button"
                                className="ir-serial"
                                onClick={() => { setSerial(x.serial_number); setPage('Product traceability'); doTrace(x.serial_number); }}
                                title="Click to trace this serial number"
                              >
                                {x.serial_number}
                              </button>
                            </td>
                            <td>{x.inspection_stage}</td>
                            <td>{x.defect_code !== 'NONE' ? <span className="ir-code">{x.defect_code}</span> : <span className="ir-muted">NONE</span>}</td>
                            <td><Pill value={x.result} /></td>
                            <td>{x.severity}</td>
                            <td className="is-num">{x.measurement_value ? `${x.measurement_value}` : '—'}</td>
                            <td><Pill value={x.disposition} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!total && <Empty text="No inspection records match the current search and filters." />}
                  </div>

                  <Pager
                    page={current}
                    pageCount={pageCount}
                    total={total}
                    pageSize={inspPageSize}
                    onPage={setInspPage}
                    onPageSize={n => { setInspPageSize(n); setInspPage(1); }}
                  />
                </section>
              </div>
            );
          })()}

          {/* ========================================================================= */}
          {/* PAGE: NCR & CAPA */}
          {/* ========================================================================= */}
          {viewPage === 'NCR & CAPA' && (() => {
            const total = capa.length;
            const closed = capa.filter(x => String(x.capa_status).toUpperCase() === 'CLOSED').length;
            const open = total - closed;
            const pendingEff = capa.filter(x => String(x.effectiveness_check).toUpperCase() === 'PENDING').length;
            const pageCount = Math.max(1, Math.ceil(total / capaPageSize));
            const current = Math.min(capaPage, pageCount);
            const startIdx = (current - 1) * capaPageSize;
            const rows = capa.slice(startIdx, startIdx + capaPageSize);
            const canSign = currentUser.canSignOff;

            return (
              <div className="qo ir nc">
                <header className="ir-head">
                  <h1>Non-conformance &amp; CAPA</h1>
                </header>

                <section className="sfx-kpis nc-kpis-sf" aria-label="CAPA summary">
                  {[
                    { label: 'NCR records', value: total, sub: <><b>{fmt(open)}</b> open · <b>{fmt(closed)}</b> closed</>, icon: FileWarning },
                    { label: 'Open actions', value: open, sub: <>In progress or open · <b>{total ? ((100 * open) / total).toFixed(1) : '0.0'}%</b> of NCRs</>, icon: Clock3 },
                    { label: 'Closed actions', value: closed, sub: <>Closed in source records · <b>{total ? ((100 * closed) / total).toFixed(1) : '0.0'}%</b></>, icon: CheckCircle2 },
                    { label: 'Effectiveness pending', value: pendingEff, sub: <>Requires verification · <b>{total ? ((100 * pendingEff) / total).toFixed(1) : '0.0'}%</b></>, icon: AlertTriangle }
                  ].map(card => {
                    const Icon = card.icon;
                    return (
                      <div className="sfx-kpi" key={card.label}>
                        <div className="sfx-kpi-head">
                          <span className="sfx-kpi-icon"><Icon size={16} /></span>
                          <span className="sfx-kpi-label">{card.label}</span>
                        </div>
                        <Icon className="kpi-wm" aria-hidden="true" />
                        <div className="sfx-kpi-val">{fmt(card.value)}</div>
                        <div className="sfx-kpi-sub">{card.sub}</div>
                      </div>
                    );
                  })}
                </section>

                <section className="ir-card">
                  <div className="ir-toolbar">
                    <div className="ir-title">
                      <h2>NCR / CAPA action register</h2>
                      <p>Source non-conformance records from Neon database</p>
                    </div>
                    <div className="ir-tools">
                      <span className={`nc-perm ${canSign ? 'is-ok' : 'is-ro'}`}>
                        {canSign ? <ShieldCheck size={14} /> : <Lock size={14} />}
                        {canSign ? 'Sign-off permission granted' : 'Read-only · switch role to sign off'}
                      </span>
                      <button
                        type="button"
                        className="nc-btn"
                        onClick={handleBatchAccept}
                        disabled={busy || !canSign || open === 0}
                        title="Verify and sign off top 5 pending effectiveness checks"
                      >
                        <CheckCircle2 size={14} /> Accept top 5 pending
                      </button>
                    </div>
                  </div>

                  <div className="ir-table-wrap">
                    <table className="ir-table">
                      <thead>
                        <tr>
                          {['NCR ID', 'Opened', 'Inspection', 'Defect', 'Root Cause', 'Containment Action', 'Owner', 'Due Date', 'Effectiveness'].map(x => (
                            <th key={x}>{x}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map(x => {
                          const pending = String(x.effectiveness_check).toUpperCase() === 'PENDING';
                          return (
                            <tr key={x.ncr_id}>
                              <td className="ir-id">{x.ncr_id}</td>
                              <td className="ir-time">{date(x.opened_ts)}</td>
                              <td className="ir-time">{x.inspection_id}</td>
                              <td>
                                <span className="ir-stack">
                                  <b>{x.defect_name || x.defect_code}</b>
                                  {x.defect_name && <small>{x.defect_code}</small>}
                                </span>
                              </td>
                              <td><b>{x.root_cause_category}</b></td>
                              <td><span className="ir-code">{String(x.containment_action || '—').replaceAll('_', ' ')}</span></td>
                              <td className="ir-time">{x.owner_id}</td>
                              <td className="ir-time">{date(x.capa_due_date)}</td>
                              <td>
                                {pending ? (
                                  <button
                                    type="button"
                                    className="nc-accept"
                                    onClick={() => handleAcceptEffectiveness(x.ncr_id)}
                                    disabled={busy || !canSign}
                                    title={canSign ? `Accept and sign off effectiveness for ${x.ncr_id}` : 'Switch to a sign-off role to accept'}
                                  >
                                    <Check size={13} /> Accept
                                  </button>
                                ) : (
                                  <span className="nc-done"><CheckCircle2 size={14} /> {x.effectiveness_check || 'EFFECTIVE'}</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {!total && <Empty text="No NCR / CAPA records in the source register." />}
                  </div>

                  <Pager
                    page={current}
                    pageCount={pageCount}
                    total={total}
                    pageSize={capaPageSize}
                    onPage={setCapaPage}
                    onPageSize={n => { setCapaPageSize(n); setCapaPage(1); }}
                  />
                </section>
              </div>
            );
          })()}

          {/* ========================================================================= */}
          {/* PAGE 5: ROOT-CAUSE INVESTIGATION */}
          {/* ========================================================================= */}
          {viewPage === 'Root-cause investigation' && (() => {
            const evidence = (investigation?.summary || []).slice(0, 5);
            const evidenceMax = Math.max(1, ...evidence.map(x => Number(x.failed_inspections || 0)));
            const causes = investigation?.root_causes || [];
            const causeTotal = causes.reduce((a, b) => a + Number(b.ncr_count || 0), 0);
            const stations = (investigation?.stations || []).slice(0, 12);
            const stationMax = Math.max(1, ...stations.map(x => Number(x.failures || 0)));
            const lots = (investigation?.lots || []).slice(0, 12);
            const lotMax = Math.max(1, ...lots.map(x => Number(x.affected_units || 0)));
            const funnel = investigation?.funnel || [];
            const funnelMax = Math.max(1, ...funnel.map(x => Number(x.value || 0)));
            const funnelColors = ['#43145E', '#7030B1', '#9D50BB', '#B56DD3', '#0E9C86'];
            const trend = investigation?.trend || [];
            const trendIns = trend.reduce((a, b) => a + Number(b.inspected || 0), 0);
            const trendFail = trend.reduce((a, b) => a + Number(b.failures || 0), 0);
            const trendAvg = trendIns ? (100 * trendFail) / trendIns : null;
            const severity = investigation?.severity || [];
            const sevTotal = severity.reduce((a, b) => a + Number(b.failures || 0), 0);
            const sevColor = s => ({ CRITICAL: '#dc2626', MAJOR: '#f59e0b', MINOR: '#7030B1' }[String(s).toUpperCase()] || '#94a3b8');

            return (
              <div className="qo ir rc">
                <header className="ir-head">
                  <h1>Root-cause investigation</h1>
                </header>

                {/* Scope */}
                <section className="rc-scope">
                  <span className="rc-scope-icon"><Crosshair size={18} /></span>
                  <div className="rc-scope-text">
                    <b>Investigation scope</b>
                    <p>Select a defect code to isolate correlated manufacturing evidence.</p>
                  </div>
                  <label className="rc-select">
                    <select value={selectedDefect} onChange={e => setSelectedDefect(e.target.value)} aria-label="Investigation scope">
                      <option value="">All defect categories</option>
                      {(data?.defects || []).map(x => (
                        <option key={x.defect_code || x.defect} value={x.defect_code}>{x.defect}</option>
                      ))}
                    </select>
                    <ChevronDown size={16} />
                  </label>
                </section>

                {investigation && (
                  <>
                    <div className="qo-grid rc-grid">
                      {/* Defect evidence */}
                      <section className="qo-card">
                        <header className="qo-card-head">
                          <div>
                            <h2>Defect evidence</h2>
                            <p>Top 5 affected inspection populations</p>
                          </div>
                        </header>
                        {evidence.length ? (
                          <div className="rc-ev-chart">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={evidence.map(x => ({ ...x, failures: Number(x.failed_inspections || 0), units: Number(x.affected_units || 0) }))}
                                layout="vertical"
                                margin={{ top: 4, right: 48, bottom: 4, left: 8 }}
                                barCategoryGap="22%"
                              >
                                <defs>
                                  <linearGradient id="rcEvGrad" x1="0" y1="0" x2="1" y2="0">
                                    <stop offset="0%" stopColor="#7030B1" />
                                    <stop offset="100%" stopColor="#C054D6" />
                                  </linearGradient>
                                </defs>
                                <CartesianGrid horizontal={false} stroke="var(--grid)" strokeOpacity={0.35} strokeDasharray="3 4" />
                                <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                                <YAxis
                                  type="category" dataKey="defect_name" width={205} tickLine={false} axisLine={false}
                                  tick={({ x, y, payload, index }) => {
                                    const row = evidence[index] || {};
                                    return (
                                      <g transform={`translate(${x},${y})`}>
                                        <text x={-8} y={-3} textAnchor="end" fontSize={12} fontWeight={700} fill="var(--text)">{payload.value}</text>
                                        <text x={-8} y={12} textAnchor="end" fontSize={10.5} fill="var(--muted)">{row.defect_code} · {row.defect_category}</text>
                                      </g>
                                    );
                                  }}
                                />
                                <Tooltip
                                  cursor={{ fill: 'color-mix(in srgb, var(--brand-purple) 7%, transparent)' }}
                                  contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                                  formatter={(v, n, item) => [`${fmt(v)} failures · ${fmt(item?.payload?.units)} units`, item?.payload?.defect_code]}
                                />
                                <Bar dataKey="failures" fill="url(#rcEvGrad)" radius={[0, 6, 6, 0]} maxBarSize={30}>
                                  <LabelList dataKey="failures" position="right" formatter={v => fmt(v)} style={{ fontSize: 12, fontWeight: 800, fill: 'var(--text)' }} />
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        ) : <Empty text="No failed inspection evidence found for this selection." />}
                      </section>

                      {/* Root-cause categories */}
                      <section className="qo-card">
                        <header className="qo-card-head">
                          <div>
                            <h2>Recorded root-cause categories</h2>
                            <p>Based on linked NCR/CAPA source records</p>
                          </div>
                        </header>
                        {causes.length ? (
                          <>
                            <div className="rc-cause-legend">
                              <span><i style={{ background: '#7030B1' }} />NCRs raised</span>
                              <span><i style={{ background: '#f59e0b' }} />Open actions</span>
                            </div>
                            <div className="rc-cause-chart">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                  data={causes.map(x => ({
                                    name: String(x.root_cause_category || 'Unspecified'),
                                    ncrs: Number(x.ncr_count || 0),
                                    open: Number(x.open_count || 0),
                                    share: causeTotal ? (100 * Number(x.ncr_count || 0)) / causeTotal : 0
                                  }))}
                                  margin={{ top: 22, right: 8, bottom: 4, left: -8 }}
                                  barCategoryGap="24%"
                                  barGap={3}
                                >
                                  <CartesianGrid vertical={false} stroke="var(--grid)" strokeOpacity={0.35} strokeDasharray="3 4" />
                                  <XAxis
                                    dataKey="name" tickLine={false} axisLine={false} interval={0}
                                    tick={({ x, y, payload }) => (
                                      <text x={x} y={y + 12} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--text)">
                                        {payload.value.charAt(0) + payload.value.slice(1).toLowerCase()}
                                      </text>
                                    )}
                                  />
                                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                                  <Tooltip
                                    cursor={{ fill: 'color-mix(in srgb, var(--brand-purple) 7%, transparent)' }}
                                    contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                                    formatter={(v, n, item) => n === 'ncrs'
                                      ? [`${fmt(v)} (${item.payload.share.toFixed(1)}% of NCRs)`, 'NCRs raised']
                                      : [fmt(v), 'Open actions']}
                                  />
                                  <Bar dataKey="ncrs" fill="#7030B1" radius={[5, 5, 0, 0]} maxBarSize={34}>
                                    <LabelList dataKey="share" position="top" formatter={v => `${Number(v).toFixed(1)}%`} style={{ fontSize: 10.5, fontWeight: 700, fill: 'var(--secondary)' }} />
                                  </Bar>
                                  <Bar dataKey="open" fill="#f59e0b" radius={[5, 5, 0, 0]} maxBarSize={34} />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </>
                        ) : <Empty text="No root-cause records for this selection." />}
                      </section>
                    </div>

                    <div className="qo-grid rc-grid">
                      {/* Stations */}
                      <section className="ir-card">
                        <div className="ir-toolbar">
                          <div className="ir-title">
                            <h2>Station / process correlation</h2>
                            <p>Stations with highest linked failure counts</p>
                          </div>
                        </div>
                        <div className="ir-table-wrap">
                          <table className="ir-table rc-table">
                            <thead>
                              <tr><th>Station</th><th>Line</th><th>Plant</th><th className="is-num">Failures</th><th className="is-num">Affected units</th></tr>
                            </thead>
                            <tbody>
                              {stations.map((r, i) => (
                                <tr key={`${r.station_id}-${r.line_id}-${r.plant_id}-${i}`}>
                                  <td><b>{r.station_id ?? '—'}</b></td>
                                  <td>{r.line_id ?? '—'}</td>
                                  <td className="ir-time">{r.plant_id ?? '—'}</td>
                                  <td className="is-num">
                                    <span className="rc-cell-bar">
                                      <span className="rc-cell-track"><i style={{ width: `${(100 * Number(r.failures || 0)) / stationMax}%` }} /></span>
                                      <b>{fmt(r.failures)}</b>
                                    </span>
                                  </td>
                                  <td className="is-num">{fmt(r.affected_units)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {!stations.length && <Empty text="No linked evidence is available in source records." />}
                        </div>
                      </section>

                      {/* Material lots */}
                      <section className="ir-card">
                        <div className="ir-toolbar">
                          <div className="ir-title">
                            <h2>Material-lot exposure</h2>
                            <p>Lots and suppliers linked to failed serial numbers</p>
                          </div>
                        </div>
                        <div className="ir-table-wrap">
                          <table className="ir-table rc-table">
                            <thead>
                              <tr><th>Material lot</th><th>Material</th><th>Supplier</th><th>Plant</th><th className="is-num">Affected units</th></tr>
                            </thead>
                            <tbody>
                              {lots.map((r, i) => (
                                <tr key={`${r.material_lot_id}-${i}`}>
                                  <td><b>{r.material_lot_id ?? '—'}</b></td>
                                  <td><span className="ir-code">{r.material_id ?? '—'}</span></td>
                                  <td>{r.supplier_id ?? '—'}</td>
                                  <td className="ir-time">{r.plant_id ?? '—'}</td>
                                  <td className="is-num">
                                    <span className="rc-cell-bar">
                                      <span className="rc-cell-track"><i style={{ width: `${(100 * Number(r.affected_units || 0)) / lotMax}%` }} /></span>
                                      <b>{fmt(r.affected_units)}</b>
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {!lots.length && <Empty text="No linked evidence is available in source records." />}
                        </div>
                      </section>
                    </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* ========================================================================= */}
          {/* PAGE 6: PRODUCT TRACEABILITY (FIXING IMAGE 2) */}
          {/* ========================================================================= */}
          {viewPage === 'Product traceability' && (
            <div className="qo ir pt">
              <header className="ir-head">
                <h1>Product &amp; material traceability</h1>
              </header>

              {/* Search */}
              <section className="pt-search">
                <div className="pt-search-head">
                  <span className="pt-search-icon"><Boxes size={20} /></span>
                  <div>
                    <h2>Serial-number investigation</h2>
                    <p>Search product genealogy for component and material traceability</p>
                  </div>
                </div>
                <label className="pt-field-label" htmlFor="pt-serial">Finished product serial number</label>
                <div className="pt-field">
                  <Search size={16} />
                  <input
                    id="pt-serial"
                    value={serial}
                    onChange={e => setSerial(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && doTrace()}
                    placeholder="Example: SN260878639924"
                  />
                  <button type="button" className="pt-trace-btn" onClick={() => doTrace()} disabled={busy}>
                    {busy ? <LoaderCircle className="spin" size={14} /> : <>Trace product <ArrowRight size={14} /></>}
                  </button>
                </div>
                <p className="pt-hint">Enter a serial number from the inspection or genealogy dataset.</p>
                <div className="pt-samples">
                  <span>Quick trace samples</span>
                  {sampleSerials.slice(0, 6).map(s => (
                    <button
                      key={s}
                      type="button"
                      className={`pt-sample ${traceResult?.serial_number === s ? 'is-active' : ''}`}
                      onClick={() => { setSerial(s); doTrace(s); }}
                      title={`Click to trace ${s}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </section>

              {traceResult?.found ? (
                <>
                  {/* Unit summary */}
                  <section className="pt-unit">
                    <div className="pt-unit-main">
                      <span className="pt-unit-avatar"><Smartphone size={22} /></span>
                      <div>
                        <h3>{traceResult.serial_number}</h3>
                        <p>{traceResult.unit_summary?.product_id || 'Smartphone Finished Unit'} · Plant {traceResult.unit_summary?.plant_id || 'IN-TN-01'} · Line {traceResult.unit_summary?.line_id || 'SMT-L1'}</p>
                      </div>
                    </div>
                    <div className="pt-unit-stats">
                      <div>
                        <small>Inspection outcome</small>
                        <Pill value={traceResult.unit_summary?.latest_result || 'PASS'} />
                      </div>
                      <div>
                        <small>Disposition</small>
                        <Pill value={traceResult.unit_summary?.latest_disposition || 'RELEASE'} />
                      </div>
                      <div>
                        <small>Production order</small>
                        <b>{traceResult.unit_summary?.production_order_id || 'PO-000148'}</b>
                      </div>
                      <div>
                        <small>Logged records</small>
                        <b>{traceResult.inspections.length + traceResult.genealogy_events.length} events</b>
                      </div>
                    </div>
                  </section>

                  {/* Manufacturing journey */}
                  {traceResult.journey_steps?.length > 0 && (
                    <section className="qo-card">
                      <header className="qo-card-head">
                        <div>
                          <h2>Product Manufacturing Journey · Machines, Stations &amp; Line Routing</h2>
                          <p>Chronological step-by-step factory route showing where the product traveled, which machine processed it, and detailed process telemetry</p>
                        </div>
                      </header>
                      <ol className="pt-journey">
                        {traceResult.journey_steps.map((step, idx) => {
                          const fail = step.status !== 'PASS';
                          return (
                            <li key={idx} className={`pt-step ${fail ? 'is-fail' : 'is-pass'}`}>
                              <span className="pt-step-node">{step.step_number}</span>
                              <div className="pt-step-card">
                                <div className="pt-step-head">
                                  <div>
                                    <span className="pt-step-label">Step {step.step_number}</span>
                                    <h4>{step.station_name}</h4>
                                    <p>Station Code: <b>{step.station_id}</b> · Stage: {step.stage}</p>
                                  </div>
                                  <div className="pt-step-pills">
                                    <Pill value={step.status} />
                                    {step.disposition && step.disposition !== 'RELEASE' && <Pill value={step.disposition} />}
                                  </div>
                                </div>

                                <div className="pt-machine">
                                  <span className="pt-machine-icon"><Factory size={16} /></span>
                                  <div className="pt-machine-name">
                                    <b>{step.machine_name}</b>
                                    <small>Machine ID: <b>{step.machine_id}</b> · Cycle Time: {step.cycle_time}</small>
                                  </div>
                                  <div className="pt-machine-time">
                                    <span>Entered <b>{step.entry_ts}</b></span>
                                    <span>Exited <b>{step.exit_ts}</b></span>
                                  </div>
                                </div>

                                <div className="pt-params">
                                  <div>
                                    <small>Quality measurement</small>
                                    <b className={fail ? 'is-bad' : ''}>{step.measurement}</b>
                                  </div>
                                  <div>
                                    <small>Machine process telemetry</small>
                                    <b className={fail ? 'is-bad' : ''}>{step.telemetry}</b>
                                  </div>
                                  <div>
                                    <small>Component lot consumed</small>
                                    <b className="is-link">{step.lot}</b>
                                  </div>
                                  <div>
                                    <small>Operator / inspector</small>
                                    <b>{step.operator}</b>
                                  </div>
                                </div>

                                {step.terminal_note && (
                                  <div className="pt-terminal">
                                    <AlertTriangle size={15} />
                                    <span>{step.terminal_note}</span>
                                  </div>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    </section>
                  )}

                  {/* Inspection history */}
                  {traceResult.inspections.length > 0 && (
                    <section className="ir-card">
                      <div className="ir-toolbar">
                        <div className="ir-title">
                          <h2>Inspection history &amp; measurements</h2>
                          <p>Logged quality control checks for this serial number</p>
                        </div>
                      </div>
                      <div className="ir-table-wrap">
                        <table className="ir-table pt-table">
                          <thead>
                            <tr>
                              <th>Inspection ID</th>
                              <th>Timestamp</th>
                              <th>Plant / Line</th>
                              <th>Station</th>
                              <th>Stage</th>
                              <th>Result</th>
                              <th className="is-num">Measurement</th>
                              <th>Spec Range</th>
                              <th>Inspector</th>
                              <th>Disposition</th>
                            </tr>
                          </thead>
                          <tbody>
                            {traceResult.inspections.map(i => (
                              <tr key={i.inspection_id}>
                                <td className="ir-id">{i.inspection_id}</td>
                                <td className="ir-time">{date(i.inspection_ts)}</td>
                                <td><span className="ir-stack"><b>{i.plant_id}</b><small>{i.line_id}</small></span></td>
                                <td><b>{i.station_id}</b></td>
                                <td>{i.inspection_stage}</td>
                                <td><Pill value={i.result} /></td>
                                <td className="is-num"><b>{i.measurement_value ?? '—'}</b></td>
                                <td className="ir-time">{i.spec_min && i.spec_max ? `${i.spec_min} - ${i.spec_max}` : '—'}</td>
                                <td className="ir-time">{i.inspector_id}</td>
                                <td><Pill value={i.disposition} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* BOM lots */}
                  {(traceResult.related_lots?.length > 0 || traceResult.genealogy_events?.length > 0) && (
                    <section className="ir-card">
                      <div className="ir-toolbar">
                        <div className="ir-title">
                          <h2>Component &amp; material lot traceability (BOM)</h2>
                          <p>Material lots, suppliers, and consumption stations linked to this unit</p>
                        </div>
                      </div>
                      <div className="ir-table-wrap">
                        <table className="ir-table pt-table">
                          <thead>
                            <tr>
                              <th>Material ID</th>
                              <th>Material Lot ID</th>
                              <th>Supplier ID</th>
                              <th>Station ID</th>
                              <th>Manufacturing Step / Event</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(traceResult.genealogy_events?.length ? traceResult.genealogy_events : traceResult.related_lots).map((g, idx) => (
                              <tr key={idx}>
                                <td><b>{g.material_id}</b></td>
                                <td><span className="pt-lot">{g.material_lot_id}</span></td>
                                <td className="ir-time">{g.supplier_id}</td>
                                <td>{g.station_id}</td>
                                <td><Pill value={g.event_type} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* Genealogy timeline */}
                  {traceResult.genealogy_events?.length > 0 && (
                    <section className="qo-card">
                      <header className="qo-card-head">
                        <div>
                          <h2>Genealogy event timeline · {traceResult.serial_number}</h2>
                          <p>{traceResult.genealogy_events.length} manufacturing events recorded</p>
                        </div>
                      </header>
                      <ol className="pt-events">
                        {traceResult.genealogy_events.map((x, i) => (
                          <li key={x.genealogy_event_id || i}>
                            <span className="pt-event-index">{i + 1}</span>
                            <div className="pt-event-card">
                              <div className="pt-event-head">
                                <b>{x.event_type}</b>
                                <time>{date(x.event_ts)}</time>
                              </div>
                              <p>{x.station_id} · Step {x.operation_sequence} · Plant {x.plant_id}</p>
                              <div className="pt-event-chips">
                                <span>Material: <b>{x.material_id}</b></span>
                                <span>Lot: <b>{x.material_lot_id}</b></span>
                                <span>Supplier: <b>{x.supplier_id}</b></span>
                                <span className={x.genealogy_complete ? 'is-ok' : 'is-warn'}>{x.genealogy_complete ? 'Genealogy Complete' : 'Incomplete'}</span>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </section>
                  )}
                </>
              ) : traceResult && !traceResult.found ? (
                <section className="pt-empty">
                  <span className="pt-empty-icon"><PackageSearch size={26} /></span>
                  <b>No records found for serial number "{serial}"</b>
                  <p>The serial number is not in the active database. Click one of the verified sample serials below to view full traceability:</p>
                  <div className="pt-samples is-center">
                    {sampleSerials.map(s => (
                      <button key={s} type="button" className="pt-sample" onClick={() => { setSerial(s); doTrace(s); }}>
                        {s}
                      </button>
                    ))}
                  </div>
                </section>
              ) : (
                <section className="pt-empty">
                  <span className="pt-empty-icon"><Boxes size={26} /></span>
                  <b>Enter a serial number or select a sample above</b>
                  <p>Retrieve end-to-end quality inspection records, linked component lots, and MES assembly timeline.</p>
                </section>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* PAGE 7: AGENT WORKFLOW & REAL-TIME DETAILED ANALYSIS (REQUESTED NEW PAGE) */}
          {/* ========================================================================= */}
          {viewPage === 'Agent workflow' && (
            <div className="qo ir aw">
              <header className="ir-head aw-head">
                <h1>Agent execution workflow &amp; detailed analysis</h1>
                <div className="aw-hero-actions">
                  <label className="aw-date">
                    <Calendar size={14} />
                    <span>Production date</span>
                    <select
                      value={reportDate}
                      onChange={(e) => setReportDate(e.target.value)}
                      title="Select production date to investigate"
                    >
                      {availableDates.map(d => (
                        <option key={d.date_iso} value={d.date_iso}>
                          {d.date_str}{d.is_today ? ' (Today)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className={`aw-run ${agentRunning ? 'is-running' : ''}`}
                    onClick={() => runAgentWorkflow(reportDate)}
                    disabled={agentRunning}
                  >
                    {agentRunning ? <LoaderCircle className="spin" size={15} /> : <Zap size={15} />}
                    <span>{agentRunning ? 'Agent Running...' : 'Run Quality Agent'}</span>
                  </button>
                </div>
              </header>

              <BringupRunsPanel api={API} onOpen={id => { if (id) setBringupMachineId(id); setPage('Machine Bring-Up'); }} />

              {/* Pipeline */}
              <section className="qo-card aw-pipeline">
                <header className="qo-card-head">
                  <div>
                    <h2>Autonomous investigation pipeline</h2>
                    <p>{agentRun ? `Run ID: ${agentRun.run_id} · Total Duration: ${agentRun.duration_seconds}s · Status: ${agentRun.status}` : 'Agent pipeline ready for execution'}</p>
                  </div>
                </header>
                <ol className="aw-stages">
                  {(agentRun?.stages || [
                    { id: '1', title: 'Data Telemetry Ingestion', description: 'Acquiring real-time inspection records & line streams from Neon DB.', status: 'PENDING' },
                    { id: '2', title: 'Defect Anomaly Detection', description: 'Evaluating 3-sigma thresholds and top Pareto failure contributors.', status: 'PENDING' },
                    { id: '3', title: 'Station & Line Correlation', description: 'Isolating high-risk manufacturing lines (line_id) and machines.', status: 'PENDING' },
                    { id: '4', title: 'Genealogy & Lot Cross-Trace', description: 'Traversing MES genealogy to flag component lots and suppliers.', status: 'PENDING' },
                    { id: '5', title: '5-Why & Fishbone Synthesis', description: 'Performing automated 5-Why root-cause derivation and Ishikawa matrix.', status: 'PENDING' },
                    { id: '6', title: 'Containment Advisory & CAPA', description: 'Formulating containment protocols and auditing overdue CAPAs.', status: 'PENDING' }
                  ]).map((stage, idx) => {
                    const isStepRunning = activeStageIdx === idx || stage.status === 'RUNNING';
                    const isStepDone = stage.status === 'COMPLETED';
                    const state = isStepRunning ? 'running' : isStepDone ? 'done' : 'waiting';
                    return (
                      <li key={stage.id} className={`aw-stage is-${state}`}>
                        <div className="aw-stage-head">
                          <span className="aw-stage-num">{idx + 1}</span>
                          <span className={`aw-stage-status is-${state}`}>
                            {isStepRunning ? 'ACTIVE NOW' : stage.status}
                          </span>
                        </div>
                        <h4>{stage.title}</h4>
                        <p>{stage.description}</p>

                        {isStepRunning && (
                          <div className="aw-stage-running">
                            <LoaderCircle size={13} className="spin" />
                            <span>Executing Step {idx + 1} telemetry analysis...</span>
                          </div>
                        )}

                        {isStepDone && stage.solution_provided && (
                          <div className="aw-stage-solution">
                            <b><CheckCircle2 size={13} /> Solution &amp; Finding:</b>
                            <span>{stage.solution_provided}</span>
                          </div>
                        )}

                        <div className="aw-stage-foot">
                          <span>{isStepDone ? '✓ Completed' : isStepRunning ? 'Investigating...' : 'Waiting'}</span>
                          <span className="aw-stage-ms">{stage.duration_ms ? `${stage.duration_ms}ms` : '—'}</span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>

              {/* Department head report */}
              {departmentReport && (
                <section className="aw-report">
                  <header className="aw-report-head">
                    <div className="aw-report-title">
                      <div className="aw-badges">
                        <span className="aw-badge is-critical"><AlertTriangle size={12} /> Critical quality containment directive</span>
                        <span className="aw-badge"><Calendar size={12} /> {departmentReport.is_today ? `Today: ${departmentReport.date_str}` : `Date: ${departmentReport.date_str}`}</span>
                        <span className="aw-badge is-muted">Report ID: {departmentReport.report_id}</span>
                      </div>
                      <h2>{departmentReport.report_title}</h2>
                      <p>Autonomous Multi-Stage Quality Investigation Report Grounded in Neon Live Telemetry</p>
                    </div>
                    <div className="aw-report-tools">
                      <label className="aw-date is-compact">
                        <Calendar size={13} />
                        <select
                          value={reportDate}
                          onChange={(e) => setReportDate(e.target.value)}
                          title="Switch date to dynamically view report"
                        >
                          {availableDates.map(d => (
                            <option key={d.date_iso} value={d.date_iso}>
                              {d.date_str} {d.is_today ? '(Today)' : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button type="button" className="aw-btn" onClick={() => setShowReportLetterModal(true)} title="View formal dispatch letterhead">
                        <FileText size={14} /> View Official Letter
                      </button>
                    </div>
                  </header>

                  <div className="aw-report-body">
                    {/* Recipients */}
                    <div className="aw-meta">
                      <div>
                        <small>To (Department Head)</small>
                        <b>{departmentReport.department_head?.name}</b>
                        <span>{departmentReport.department_head?.role}</span>
                        <span className="is-link">{departmentReport.department_head?.email}</span>
                      </div>
                      <div>
                        <small>Division / Plant</small>
                        <b>{departmentReport.plant_id || 'IN-KA-01 (Bengaluru Plant)'}</b>
                        <span>{departmentReport.department_head?.department}</span>
                        <span className="is-muted">Production Shift: {departmentReport.shift || 'Shift A'}</span>
                      </div>
                      <div>
                        <small>Carbon Copy (CC)</small>
                        <b>Vikram Malhotra <em>(VP of Smartphone Manufacturing)</em></b>
                        <span>Rajesh Kumar (Lead Quality Engineer)</span>
                      </div>
                    </div>

                    {/* Executive summary */}
                    <div className="aw-summary">
                      <b>Executive Problem Statement</b>
                      <p>{departmentReport.executive_summary}</p>
                    </div>

                    {/* Key metrics */}
                    <div className="aw-metrics">
                      {(departmentReport.key_metrics || []).map((m, i) => {
                        const tone = m.status === 'CRITICAL' || m.status === 'QUARANTINED' ? 'bad' : m.status === 'BELOW_TARGET' ? 'warn' : 'ok';
                        return (
                          <div className={`aw-metric is-${tone}`} key={i}>
                            <small>{m.label}</small>
                            <b>{m.value}</b>
                            <span>Target: {m.target}</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Containment orders */}
                    <div className="aw-orders">
                      <h4>Autonomous Immediate Containment Orders (Enforced by Agent)</h4>
                      {(departmentReport.containment_orders || []).map(ord => (
                        <div className="aw-order" key={ord.order_id}>
                          <span className="aw-order-id">{ord.order_id}</span>
                          <span className="aw-order-text">{ord.action}</span>
                          <span className="aw-order-owner">Assigned: <b>{ord.owner}</b></span>
                          <span className="pill bad">{ord.priority}</span>
                        </div>
                      ))}
                    </div>

                    {/* Loss prevented */}
                    <div className="aw-savings">
                      <span className="aw-savings-icon"><CheckCircle2 size={18} /></span>
                      <div className="aw-savings-copy">
                        <b>Projected Loss Prevented by Agent Containment</b>
                        <span>Early isolation of {departmentReport.quarantined_lot || 'suspect component lot'} avoids cascading line failure on {departmentReport.date_str}.</span>
                      </div>
                      <div className="aw-savings-value">
                        <b>{fmtINR(departmentReport.financial_risk_mitigation?.loss_prevented || 375000)}</b>
                        <small>Estimated scrap avoidance</small>
                      </div>
                    </div>
                  </div>

                  {/* Action bar */}
                  <footer className="aw-report-foot">
                    {departmentReport.status === 'SENT' ? (
                      <>
                        <div className="aw-sent">
                          <CheckCircle2 size={20} />
                          <div>
                            <b>Official Report Dispatched to Department Head</b>
                            <small>Delivered to {departmentReport.department_head?.name} ({departmentReport.department_head?.email}) on {departmentReport.date_str} at {departmentReport.sent_at}</small>
                            <small>Audit Token: {departmentReport.delivery_receipt} · Dispatched by {departmentReport.sent_by || currentUser.name}</small>
                          </div>
                        </div>
                        <button type="button" className="aw-btn" onClick={() => setShowReportLetterModal(true)}>
                          <FileText size={14} /> View Signed Dispatch
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="aw-prepared">
                          Prepared for: <b>{departmentReport.department_head?.name}</b> ({departmentReport.department_head?.role})
                        </span>
                        <button type="button" className="aw-send" onClick={handleSendDepartmentReport} disabled={sendingReport}>
                          {sendingReport ? <LoaderCircle className="spin" size={14} /> : <Send size={14} />}
                          <span>{sendingReport ? 'Transmitting Report to Department Head...' : `Send Report to Department Head (${departmentReport.date_str})`}</span>
                        </button>
                      </>
                    )}
                  </footer>
                </section>
              )}

            </div>
          )}

          {/* ========================================================================= */}
          {/* PAGE: DATA CONNECTORS & MULTI-DATABASE SOURCES (EXACT USER IMAGE REPLICA) */}
          {/* ========================================================================= */}
          {viewPage === 'Data connectors' && (
            <div className="connectors-deck qo ir dc">
              <header className="ir-head">
                <h1>Data connectors &amp; multiple database sources</h1>
              </header>

              {/* TOP 4 SUMMARY METRICS */}
              <div className="connectors-metrics-grid">
                {[
                  { icon: Database, label: 'Configured sources', value: connectors.length, sub: 'Active multi-database bridges', tone: '' },
                  { icon: CheckCircle2, label: 'Healthy & connected', value: connectors.filter(c => c.status === 'Connected').length, sub: '100% active status', tone: 'qo-kpi-icon--green' },
                  { icon: Server, label: 'Total federated records', value: fmt(connectors.reduce((acc, c) => acc + (c.records_count || 0), 0) || 52400), sub: 'Cross-database lakehouse', tone: '' },
                  { icon: Zap, label: 'Query latency', value: '18 ms', sub: 'Sub-second distributed ping', tone: 'dc-icon-amber' }
                ].map(kp => {
                  const Icon = kp.icon;
                  return (
                    <article className="qo-kpi" key={kp.label}>
                      <div className="qo-kpi-head">
                        <span className={`qo-kpi-icon ${kp.tone}`}><Icon size={17} /></span>
                        <span className="qo-kpi-label">{kp.label}</span>
                      </div>
                      <Icon className="kpi-wm" aria-hidden="true" />
                      <div className="qo-kpi-value">{kp.value}</div>
                      <div className="qo-kpi-foot"><span>{kp.sub}</span></div>
                    </article>
                  );
                })}
              </div>

              {/* CONFIGURED SOURCES PANEL - EXACT USER SCREENSHOT REPLICA */}
              {/* CONFIGURED SOURCES BAR */}
              <div className="connectors-section-bar">
                <div className="connectors-panel-title">
                  <h3>Available Data Connectors</h3>
                  <small>{connectors.length} connectors ({connectors.filter(c => c.status === 'Connected').length} connected)</small>
                </div>
                <div className="dc-bar-actions">
                  <button
                    type="button"
                    className="dc-add"
                    onClick={openAddConnectorModal}
                  >
                    <Plus size={13} />
                    <span>Add Connector</span>
                  </button>
                  <button
                    type="button"
                    className="dc-icon-btn"
                    onClick={fetchConnectors}
                    title="Reload connectors from backend"
                  >
                    <RefreshCw size={15} />
                  </button>
                </div>
              </div>

              {/* EXACT USER IMAGE REPLICA: 10 CONNECTOR CARDS IN 2x5 GRID */}
              <div className="connectors-cards-grid">
                {connectors.map(conn => {
                  const isConnecting = connectingConnId === conn.id;
                  const isConnected = conn.status === 'Connected';
                  const isTesting = testingConnId === conn.id;
                  const isSyncing = syncingConnId === conn.id;

                  return (
                    <div className={`connector-card ${isConnected ? 'is-connected' : ''}`} key={conn.id}>
                      <div className="connector-card-body">
                        {/* Top: Icon Badge Square + Name */}
                        <div className="connector-card-head">
                          <div
                            className="connector-badge-square"
                            style={{ background: conn.badge_color || '#7030B1' }}
                          >
                            {conn.badge}
                          </div>
                          <h3 className="connector-card-title">{conn.name}</h3>
                        </div>

                        {/* Status Pill: "Not connected" / "Connected" */}
                        <div className="connector-status-pill-wrap">
                          <span className={`connector-status-pill ${isConnected ? 'connected' : ''}`}>
                            {isConnected ? 'Connected' : 'Not connected'}
                          </span>
                        </div>

                        {/* Subtitle / Category */}
                        <div className="connector-card-subtitle" title={conn.subtitle || conn.category}>
                          {conn.subtitle || conn.category}
                        </div>

                        {/* Events available line */}
                        <div className="connector-card-events">
                          {conn.events_text || `${conn.events_count || 4} events available`}
                        </div>
                      </div>

                      {/* Connect Button (Purple pill like image) + Secondary Options */}
                      <div className="connector-card-footer">
                        <button
                          className={`btn-card-connect ${isConnected ? 'connected' : ''}`}
                          onClick={() => handleConnectConnector(conn.id)}
                          disabled={isConnecting || isSyncing || isTesting}
                          title={isConnected ? 'Click to disconnect' : 'Click to connect'}
                        >
                          {isConnecting ? (
                            <>
                              <LoaderCircle size={12} className="spin" />
                              <span>{isConnected ? 'Disconnecting...' : 'Connecting...'}</span>
                            </>
                          ) : (
                            <span>{isConnected ? 'Disconnect' : 'Connect'}</span>
                          )}
                        </button>

                        {isConnected && (
                          <div className="connector-card-quick-actions">
                            <button
                              className="btn-icon-subtle"
                              onClick={() => handleTestConnector(conn.id)}
                              disabled={isTesting}
                              title="Test Connection Latency"
                            >
                              {isTesting ? <LoaderCircle size={11} className="spin" /> : <Zap size={11} />}
                            </button>
                            <button
                              className="btn-icon-subtle"
                              onClick={() => handleSyncConnector(conn.id)}
                              disabled={isSyncing}
                              title="Trigger Sync Now"
                            >
                              {isSyncing ? <LoaderCircle size={11} className="spin" /> : <RefreshCw size={11} />}
                            </button>
                            <button
                              className="btn-icon-subtle"
                              onClick={() => openEditConnectorModal(conn)}
                              title="Edit Connector"
                            >
                              <FileText size={11} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* CROSS-DATABASE FEDERATION ARCHITECTURE DIAGRAM */}
              <section className="qo-card">
                <header className="qo-card-head">
                  <div>
                    <h2>Cross-Database Federation Pipeline</h2>
                    <p>How the Quality Management Agent harmonizes distributed data sources into unified quality intelligence</p>
                  </div>
                </header>
                <div className="dc-fed">
                  <div className="dc-fed-tile">
                    <div className="dc-fed-head">
                      <span className="dc-fed-icon"><Server size={16} /></span>
                      <b>1. Enterprise ERP (SAP S/4HANA)</b>
                    </div>
                    <p>Extracts engineering Bill of Materials (BOM), production order releases, material issue movements (261), and scrap returns (262) for accurate financial loss calculation.</p>
                  </div>
                  <div className="dc-fed-tile">
                    <div className="dc-fed-head">
                      <span className="dc-fed-icon"><HardDrive size={16} /></span>
                      <b>2. Shop-Floor MES (SQL Server)</b>
                    </div>
                    <p>Ingests line routing events, station cycle times, parametric torque specs, and WIP queue levels to correlate machine bottlenecks with defect spikes.</p>
                  </div>
                  <div className="dc-fed-tile">
                    <div className="dc-fed-head">
                      <span className="dc-fed-icon"><Radio size={16} /></span>
                      <b>3. Industrial PLCs &amp; CNCs (OPC UA)</b>
                    </div>
                    <p>Streams real-time spindle load (kW), clamp injection pressure, barrel temperature zones, and machine vibration for early predictive failure detection.</p>
                  </div>
                  <div className="dc-fed-tile">
                    <div className="dc-fed-head">
                      <span className="dc-fed-icon"><Database size={16} /></span>
                      <b>4. Neon Serverless Lakehouse</b>
                    </div>
                    <p>Primary PostgreSQL lakehouse unifying 44,000+ quality inspection records, MES genealogy lineages, and CAPA governance actions with continuous 60s synchronization.</p>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ========================================================================= */}
          {/* PAGE 8: QUALITY AGENT CHAT COPILOT */}
          {/* ========================================================================= */}
          {viewPage === 'Quality agent' && (() => {
            const SUGGESTIONS = [
              'Which defects occur most frequently, and on which lines?',
              'Compare rejection rates across manufacturing plants.',
              'Show open CAPA and pending effectiveness checks.',
              'Find material lots linked to failed smartphone inspections.',
              'Explain the inspection and genealogy evidence for defect D001.'
            ];
            const welcomeOnly = messages.length <= 1 && !busy;
            const userInitials = initialsOf(currentUser.name) || 'QE';

            return (
              <section className="qa">
                {/* Header only on a fresh conversation; hidden once chatting to give messages full height */}
                {messages.length <= 1 && (
                  <header className="qa-head">
                    <span className="qa-avatar"><ShieldCheck size={18} /></span>
                    <div className="qa-head-text">
                      <b>Quality Management Agent</b>
                    </div>
                  </header>
                )}

                <div className="qa-history" ref={chatHistoryRef}>
                  {messages.map((m, i) => (
                    <div className={`qa-row is-${m.role}`} key={i}>
                      <span className="qa-mark">{m.role === 'assistant' ? <ShieldCheck size={15} /> : userInitials}</span>
                      <div className="qa-bubble">
                        {m.role === 'assistant'
                          ? <MarkdownText text={m.content} />
                          : <div className="qa-text">{m.content}</div>}
                      </div>
                    </div>
                  ))}

                  {busy && (
                    <div className="qa-row is-assistant">
                      <span className="qa-mark"><ShieldCheck size={15} /></span>
                      <div className="qa-bubble qa-thinking">
                        <span className="qa-typing"><i /><i /><i /></span>
                        Analysing quality evidence…
                      </div>
                    </div>
                  )}

                  {welcomeOnly && (
                    <div className="qa-starters">
                      <span className="qa-starters-label"><Sparkles size={13} /> Try asking</span>
                      <div className="qa-starter-grid">
                        {SUGGESTIONS.map(x => (
                          <button key={x} type="button" className="qa-starter" onClick={() => setPrompt(x)}>
                            <MessageSquareText size={15} />
                            <span>{x}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <footer className="qa-foot">
                  <div className="qa-compose">
                    <input
                      value={prompt}
                      onChange={e => setPrompt(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && ask()}
                      placeholder="Ask about defects, process shifts, material lots, line_id, or CAPA..."
                      aria-label="Message the quality agent"
                    />
                    <button type="button" onClick={ask} disabled={busy || !prompt.trim()} aria-label="Send message">
                      {busy ? <LoaderCircle size={16} className="spin" /> : <Send size={16} />}
                    </button>
                  </div>
                  <p className="qa-disclaimer">Recommendations support structured investigation only. Product disposition, release, and CAPA closure require authorized human QE approval.</p>
                </footer>
              </section>
            );
          })()}

          {/* ADD / EDIT CONNECTOR MODAL */}
          {showAddConnectorModal && (
            <div className="modal-overlay" onClick={() => setShowAddConnectorModal(false)}>
              <div className="modal-box" onClick={e => e.stopPropagation()}>
                <div className="modal-head">
                  <h3>{editingConnector ? `Edit Connector: ${editingConnector.name}` : 'Configure New Database Connector'}</h3>
                  <button className="icon-btn" onClick={() => setShowAddConnectorModal(false)}><X size={16} /></button>
                </div>
                <form onSubmit={handleSaveConnector}>
                  <div className="modal-body">
                    <div className="modal-row">
                      <label>Connector Type</label>
                      <select
                        className="modal-select"
                        value={connectorForm.source_type}
                        onChange={e => setConnectorForm({ ...connectorForm, source_type: e.target.value })}
                      >
                        <option value="SAP S/4HANA">SAP S/4HANA / ECC</option>
                        <option value="Microsoft SQL Server">Microsoft SQL Server (MES / Historian)</option>
                        <option value="OPC UA (machines / PLC)">OPC UA (Machines / CNC / PLCs)</option>
                        <option value="REST API (MES / QMS)">REST API (MES / QMS / LIMS)</option>
                        <option value="SharePoint / OneDrive Excel">SharePoint / OneDrive Excel Tracker</option>
                        <option value="PostgreSQL">PostgreSQL / Neon Database</option>
                        <option value="Oracle Database">Oracle Manufacturing Cloud</option>
                        <option value="Snowflake / Databricks">Snowflake / Databricks Lakehouse</option>
                        <option value="Custom Database">Custom Database / JDBC</option>
                      </select>
                    </div>

                    <div className="modal-row">
                      <label>Connector Display Name</label>
                      <input
                        className="modal-input"
                        placeholder="e.g. Oracle MES Assembly Line 2"
                        value={connectorForm.name}
                        onChange={e => setConnectorForm({ ...connectorForm, name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="modal-row">
                      <label>Connection Endpoint / Host URL / JDBC</label>
                      <input
                        className="modal-input"
                        placeholder="e.g. tcp://mes-oracle.plant-in01.internal:1521/PROD"
                        value={connectorForm.endpoint}
                        onChange={e => setConnectorForm({ ...connectorForm, endpoint: e.target.value })}
                        required
                      />
                    </div>

                    <div className="modal-row">
                      <label>Database / Schema / Namespace</label>
                      <input
                        className="modal-input"
                        placeholder="e.g. MES_HISTORIAN_PROD"
                        value={connectorForm.database_name}
                        onChange={e => setConnectorForm({ ...connectorForm, database_name: e.target.value })}
                      />
                    </div>

                    <div className="modal-row">
                      <label>Extraction Entities / Tables (Comma separated)</label>
                      <input
                        className="modal-input"
                        placeholder="e.g. Station WIP, Torque specs, Cycle times"
                        value={connectorForm.entities_str}
                        onChange={e => setConnectorForm({ ...connectorForm, entities_str: e.target.value })}
                      />
                    </div>

                    <div className="modal-row">
                      <label>Sync Schedule Frequency</label>
                      <select
                        className="modal-select"
                        value={connectorForm.schedule}
                        onChange={e => setConnectorForm({ ...connectorForm, schedule: e.target.value })}
                      >
                        <option value="Streaming">Streaming (Real-Time Sub-second)</option>
                        <option value="Every 5 min">Every 5 minutes</option>
                        <option value="Every 15 min">Every 15 minutes</option>
                        <option value="Hourly">Hourly</option>
                        <option value="Daily 06:30">Daily (Start of Shift A - 06:30)</option>
                      </select>
                    </div>

                    <div className="modal-row">
                      <label>Authentication & Security Protocol</label>
                      <input
                        className="modal-input"
                        placeholder="e.g. OAuth 2.0 / X.509 Certificate / Basic Auth"
                        value={connectorForm.auth_type}
                        onChange={e => setConnectorForm({ ...connectorForm, auth_type: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="modal-foot">
                    <button type="button" className="btn secondary" onClick={() => setShowAddConnectorModal(false)}>Cancel</button>
                    <button type="submit" className="btn primary">
                      <Check size={14} />
                      <span>{editingConnector ? 'Save Changes' : 'Add Connector'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* OFFICIAL EXECUTIVE DISPATCH LETTER MODAL */}
          {showReportLetterModal && departmentReport && (
            <div className="lt-overlay" onClick={() => setShowReportLetterModal(false)}>
              <div className="lt-modal" role="dialog" aria-modal="true" aria-labelledby="lt-title" onClick={e => e.stopPropagation()}>
                <header className="lt-head">
                  <span className="lt-head-icon"><ShieldCheck size={18} /></span>
                  <h3 id="lt-title">Executive Incident &amp; Containment Dispatch Letter</h3>
                  <button type="button" className="lt-close" onClick={() => setShowReportLetterModal(false)} aria-label="Close letter"><X size={16} /></button>
                </header>

                <div className="lt-body">
                  {/* Letterhead */}
                  <div className="lt-letterhead">
                    <div>
                      <b>QUALITY ASSURANCE DIVISION</b>
                      <span>Smartphone Manufacturing Plant IN-KA-01 · Quality Management Agent</span>
                    </div>
                    <div className="lt-doc">
                      <span className="lt-confidential">CONFIDENTIAL · LEVEL 1 QUALITY ESCALATION</span>
                      <small>DATE: <b>{departmentReport.date_str}</b></small>
                      <small>DOC ID: <b>{departmentReport.report_id}</b></small>
                    </div>
                  </div>

                  {/* Addressee */}
                  <dl className="lt-address">
                    <div><dt>To</dt><dd>{departmentReport.department_head?.name}, {departmentReport.department_head?.role}</dd></div>
                    <div><dt>Email</dt><dd className="is-link">{departmentReport.department_head?.email}</dd></div>
                    <div><dt>CC</dt><dd>Vikram Malhotra (VP of Smartphone Manufacturing), Rajesh Kumar (Lead Quality Engineer)</dd></div>
                    <div><dt>Subject</dt><dd className="is-strong">{departmentReport.subject_line}</dd></div>
                  </dl>

                  {/* Letter */}
                  <div className="lt-prose">
                    <p>Dear {departmentReport.department_head?.name},</p>
                    <p>
                      This official engineering containment directive has been generated by the <b>Autonomous Quality Management Agent</b> following real-time 3-sigma telemetry surveillance of assembly lines at Plant <b>{departmentReport.plant_id}</b> for production date <b>{departmentReport.date_str}</b>.
                    </p>
                    <p>{departmentReport.executive_summary}</p>

                    <div className="lt-orders">
                      <b>Mandatory Immediate Containment Orders</b>
                      <ol>
                        {(departmentReport.containment_orders || []).map(o => (
                          <li key={o.order_id}>
                            <span className="lt-priority">{o.priority}</span>
                            <span>{o.action} <em>(Assigned Owner: <b>{o.owner}</b>)</em></span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <p>
                      Early automated isolation of suspect component lot <b>{departmentReport.quarantined_lot || 'suspect component lot'}</b> prevents an estimated <b className="lt-money">{fmtINR(departmentReport.financial_risk_mitigation?.loss_prevented || 375000)}</b> in downstream smartphone scrap across {departmentReport.date_str} shifts.
                    </p>
                  </div>

                  {/* Sign-off */}
                  <div className="lt-sign">
                    <div>
                      <small>Generated &amp; Verified By</small>
                      <b>Quality Management Agent · Autonomous Quality Intelligence</b>
                      <span>Telemetry Engine 2.0 · Verified on Neon DB</span>
                    </div>
                    <div className="lt-sign-right">
                      <small>Department Head Governance</small>
                      <b className="is-brand">{departmentReport.department_head?.name}</b>
                      <span className={departmentReport.status === 'SENT' ? 'is-sent' : 'is-waiting'}>
                        {departmentReport.status === 'SENT' ? `✓ SIGNED & DISPATCHED (${departmentReport.sent_at})` : 'AWAITING TRANSMISSION'}
                      </span>
                    </div>
                  </div>
                </div>

                <footer className="lt-foot">
                  <button type="button" className="aw-btn" onClick={() => setShowReportLetterModal(false)}>Close Letter</button>
                  {departmentReport.status !== 'SENT' ? (
                    <button
                      type="button"
                      className="aw-send"
                      onClick={() => { setShowReportLetterModal(false); handleSendDepartmentReport(); }}
                      disabled={sendingReport}
                    >
                      <Send size={13} />
                      <span>{sendingReport ? 'Sending...' : 'Send to Department Head'}</span>
                    </button>
                  ) : (
                    <span className="lt-auth"><CheckCircle2 size={14} /> Dispatch Authenticated: {departmentReport.delivery_receipt}</span>
                  )}
                </footer>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function PageSkeleton({ page }) {
  const Icon = NAV_ICONS[page] || Activity;
  return (
    <section className="page-skeleton" role="status" aria-live="polite">
      <div className="ps-head">
        <span className="ps-icon"><Icon size={18} /></span>
        <div>
          <b>Loading {page}…</b>
          <small><LoaderCircle size={12} className="nav-load-spin" /> Fetching the latest quality data</small>
        </div>
      </div>
      <div className="ps-kpis">
        {[0, 1, 2, 3].map(i => (
          <div className="ps-card" key={i}>
            <span className="ps-line ps-line--sm" />
            <span className="ps-line ps-line--lg" />
            <span className="ps-line ps-line--md" />
          </div>
        ))}
      </div>
      <div className="ps-panels">
        <div className="ps-card ps-card--tall"><span className="ps-line ps-line--md" /><span className="ps-block" /></div>
        <div className="ps-card ps-card--tall"><span className="ps-line ps-line--md" /><span className="ps-block" /></div>
      </div>
    </section>
  );
}

function PageHead({ eyebrow, title, desc }) {
  return (
    <div className="page-head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      <div className="agent-tag"><ShieldCheck size={15} /> QUALITY_MGMT</div>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub, tone }) {
  return (
    <div className="kpi-card">
      <div className={`kpi-icon ${tone}`}><Icon size={18} /></div>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-sub">{sub}</div>
    </div>
  );
}

function Panel({ title, sub, action, children }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h3>{title}</h3>
          <p>{sub}</p>
        </div>
        {action && <div className="panel-actions">{action}</div>}
      </div>
      {children}
    </section>
  );
}

function Pill({ value }) {
  const v = String(value || '—');
  const s = v.toUpperCase();
  let c = 'neutral';
  if (['PASS', 'RELEASE', 'CLOSED', 'COMPLETE', 'COMPLETED', 'EFFECTIVE'].includes(s)) c = 'good';
  else if (['FAIL', 'REJECT', 'CRITICAL', 'OVERDUE', 'P1 - IMMEDIATE'].includes(s)) c = 'bad';
  else if (['PENDING', 'OPEN', 'HOLD', 'REWORK', 'IN_PROGRESS', 'PENDING_EFFECTIVENESS', 'P2 - VERIFICATION'].includes(s)) c = 'warn';
  return <span className={`pill ${c}`}>{v.replaceAll('_', ' ')}</span>;
}

function Empty({ text }) {
  return (
    <div className="empty">
      <PackageSearch size={24} />
      <p>{text}</p>
    </div>
  );
}

function EvidenceTable({ rows, cols }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {cols.map(c => <th key={c}>{c.replaceAll('_', ' ')}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 12).map((r, i) => (
            <tr key={i}>
              {cols.map(c => <td key={c}>{r[c] ?? '—'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <Empty text="No linked evidence is available in source records." />}
    </div>
  );
}

function date(v) {
  if (!v) return '—';
  const s = String(v);
  return s.length > 10 ? s.replace('T', ' ').slice(0, 16) : s;
}

/* ==========================================================================
   LIVE SHOP-FLOOR & INSPECTION CAMERA HELPER COMPONENTS
   ========================================================================== */
function CncMachineSvg() {
  return (
    <svg width="42" height="32" viewBox="0 0 44 34" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="40" height="30" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
      <rect x="8" y="6" width="28" height="18" rx="2" fill="#0f172a" stroke="#334155" strokeWidth="1" />
      <line x1="10" y1="8" x2="34" y2="8" stroke="#64748b" strokeWidth="1" />
      <rect x="20" y="8" width="4" height="7" fill="#c084fc" rx="0.5" />
      <polygon points="21,15 23,15 22,18" fill="#e2e8f0" />
      <rect x="14" y="20" width="16" height="3" fill="#7030b1" rx="0.5" />
      <line x1="10" y1="23" x2="34" y2="23" stroke="#64748b" strokeWidth="1" />
      <circle cx="37" cy="5" r="1.5" fill="#10b981" />
      <line x1="8" y1="28" x2="36" y2="28" stroke="#475569" strokeWidth="1" strokeDasharray="2 1" />
    </svg>
  );
}

function ImmMachineSvg() {
  return (
    <svg width="42" height="32" viewBox="0 0 44 34" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="40" height="30" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
      <rect x="6" y="9" width="4" height="15" fill="#475569" rx="0.5" />
      <rect x="13" y="10" width="4" height="13" fill="#c084fc" rx="0.5" />
      <line x1="6" y1="11" x2="22" y2="11" stroke="#94a3b8" strokeWidth="1" />
      <line x1="6" y1="22" x2="22" y2="22" stroke="#94a3b8" strokeWidth="1" />
      <rect x="22" y="14" width="12" height="5" fill="#7030b1" rx="0.5" />
      <polygon points="22,15 18,16.5 22,18" fill="#e2e8f0" />
      <polygon points="30,7 36,7 34,14 32,14" fill="#fbbf24" />
      <circle cx="37" cy="5" r="1.5" fill="#10b981" />
      <rect x="5" y="26" width="34" height="3" fill="#334155" rx="0.5" />
    </svg>
  );
}

function AoiMachineSvg() {
  return (
    <svg width="42" height="32" viewBox="0 0 44 34" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="40" height="30" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
      <rect x="8" y="5" width="28" height="4" fill="#475569" rx="1" />
      <rect x="19" y="9" width="6" height="6" fill="#c084fc" rx="1" />
      <circle cx="22" cy="15" r="2.5" stroke="#f43f5e" strokeWidth="1" fill="#0f172a" />
      <line x1="17" y1="18" x2="13" y2="24" stroke="#f43f5e" strokeWidth="0.8" strokeDasharray="1 1" />
      <line x1="27" y1="18" x2="31" y2="24" stroke="#f43f5e" strokeWidth="0.8" strokeDasharray="1 1" />
      <rect x="12" y="23" width="20" height="3" fill="#10b981" rx="0.5" />
      <line x1="5" y1="26" x2="39" y2="26" stroke="#64748b" strokeWidth="1.2" />
      <circle cx="37" cy="5" r="1.5" fill="#10b981" />
    </svg>
  );
}

function TstMachineSvg() {
  return (
    <svg width="42" height="32" viewBox="0 0 44 34" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="40" height="30" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
      <rect x="8" y="7" width="28" height="17" fill="#0f172a" stroke="#d97706" strokeWidth="1" rx="1" />
      <path d="M 12 15 Q 16 11 20 15 T 28 15" stroke="#c084fc" strokeWidth="1.2" fill="none" />
      <path d="M 12 19 Q 16 16 20 19 T 28 19" stroke="#fbbf24" strokeWidth="1" fill="none" opacity="0.7" />
      <rect x="20" y="21" width="4" height="3" fill="#e2e8f0" rx="0.5" />
      <line x1="7" y1="27" x2="37" y2="27" stroke="#475569" strokeWidth="1.5" />
      <circle cx="37" cy="5" r="1.5" fill="#f59e0b" />
    </svg>
  );
}

function Sparkline({ data = [], color = '#0d9488', width = 160, height = 28 }) {
  if (!data || data.length === 0) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const step = width / (data.length - 1);
  const points = data.map((val, i) => {
    const x = i * step;
    const y = height - ((val - min) / range) * (height - 6) - 3;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ overflow: 'visible' }}>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

function InspectionCameraCanvas({ machine, showAiBoxes }) {
  const isCnc = machine?.image_type === 'cnc';
  const isAlert = machine?.edge === 'red';

  return (
    <div className="camera-screen-box">
      <div className="scanning-laser" />
      <div className="camera-crosshair" style={{ top: '35%', left: '42%' }} />
      <div className="camera-crosshair" style={{ top: '65%', left: '68%' }} />

      <svg className="camera-svg-canvas" viewBox="0 0 800 500" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="800" height="500" fill="#020617" />
        <defs>
          <pattern id="camgrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.8" />
          </pattern>
          <linearGradient id="pcbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#064e3b" />
            <stop offset="100%" stopColor="#022c22" />
          </linearGradient>
          <linearGradient id="cncGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>
        <rect width="800" height="500" fill="url(#camgrid)" />

        <circle cx="400" cy="250" r="230" fill="#0f172a" stroke="#1e293b" strokeWidth="2" strokeDasharray="6 4" opacity="0.6" />
        <circle cx="400" cy="250" r="210" fill="none" stroke="#334155" strokeWidth="1" opacity="0.4" />

        {isCnc ? (
          <g transform="translate(180, 50)">
            <rect x="0" y="0" width="440" height="400" rx="36" fill="url(#cncGrad)" stroke="#64748b" strokeWidth="3" />
            <rect x="25" y="25" width="390" height="350" rx="20" fill="#090d16" stroke="#475569" strokeWidth="2" />
            <rect x="45" y="45" width="180" height="310" rx="12" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            <text x="75" y="200" fill="#475569" fontSize="12" fontFamily="Montserrat, sans-serif" letterSpacing="1">BATTERY CAVITY</text>
            <rect x="245" y="45" width="150" height="230" rx="10" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            <text x="270" y="160" fill="#475569" fontSize="11" fontFamily="Montserrat, sans-serif" letterSpacing="1">LOGIC BAY</text>
            <rect x="255" y="60" width="130" height="85" rx="16" fill="#020617" stroke="#c084fc" strokeWidth="1.5" />
            <circle cx="295" cy="102" r="22" fill="#0b1120" stroke="#c084fc" strokeWidth="2" />
            <circle cx="345" cy="102" r="18" fill="#0b1120" stroke="#c084fc" strokeWidth="2" />

            <line x1="0" y1="90" x2="25" y2="90" stroke="#c084fc" strokeWidth="3" />
            <line x1="415" y1="90" x2="440" y2="90" stroke="#c084fc" strokeWidth="3" />
            <line x1="0" y1="310" x2="25" y2="310" stroke="#c084fc" strokeWidth="3" />
            <line x1="415" y1="310" x2="440" y2="310" stroke="#c084fc" strokeWidth="3" />

            <circle cx="50" cy="50" r="7" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
            <circle cx="390" cy="50" r="7" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
            <circle cx="50" cy="350" r="7" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
            <circle cx="390" cy="350" r="7" fill={isAlert ? "#ef4444" : "#1e293b"} stroke={isAlert ? "#f87171" : "#94a3b8"} strokeWidth="2.5" />
          </g>
        ) : (
          <g transform="translate(180, 50)">
            <rect x="0" y="0" width="440" height="400" rx="16" fill="url(#pcbGrad)" stroke="#10b981" strokeWidth="2" />
            <path d="M 20 80 H 120 V 160 H 220 V 220" stroke="#059669" strokeWidth="2" fill="none" />
            <path d="M 50 20 V 100 H 150 V 180" stroke="#059669" strokeWidth="1.5" fill="none" />
            <path d="M 280 20 V 80 H 380 V 160" stroke="#059669" strokeWidth="2" fill="none" />
            <path d="M 300 380 V 300 H 200 V 240" stroke="#059669" strokeWidth="2" fill="none" />

            <rect x="140" y="80" width="120" height="110" rx="4" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.5" />
            <text x="160" y="140" fill="#f8fafc" fontSize="12" fontWeight="800" fontFamily="Montserrat, sans-serif">SoC A15</text>
            <text x="175" y="160" fill="#94a3b8" fontSize="8" fontFamily="Montserrat, sans-serif">BGA-840P</text>

            <rect x="290" y="90" width="80" height="70" rx="3" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.5" />
            <text x="310" y="130" fill="#f8fafc" fontSize="10" fontWeight="700" fontFamily="Montserrat, sans-serif">PMIC U401</text>

            {machine?.id === 'aoi-01' && (
              <g>
                <circle cx="372" cy="120" r="5" fill="#ef4444" stroke="#fecaca" strokeWidth="1.5" />
                <line x1="369" y1="117" x2="375" y2="123" stroke="#ffffff" strokeWidth="2" />
              </g>
            )}

            <rect x="160" y="360" width="120" height="40" rx="6" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2" />
            <rect x="180" y="375" width="80" height="15" rx="3" fill="#020617" stroke="#c084fc" strokeWidth="1" />
          </g>
        )}

        {/* added comment */}

        {showAiBoxes && (
          <g>
            {isCnc && isAlert ? (
              <g>
                <rect x="545" y="375" width="70" height="60" rx="4" fill="rgba(239, 68, 68, 0.15)" stroke="#ef4444" strokeWidth="2" strokeDasharray="4 2" />
                <rect x="545" y="352" width="195" height="22" rx="4" fill="#ef4444" />
                <text x="552" y="367" fill="#ffffff" fontSize="9.5" fontWeight="800" fontFamily="Montserrat, sans-serif">
                  DEFECT D007: Excess Burr (+0.14mm)
                </text>
                <path d="M 545 385 V 375 H 555" stroke="#ef4444" strokeWidth="3" fill="none" />
                <path d="M 605 375 H 615 V 385" stroke="#ef4444" strokeWidth="3" fill="none" />
                <path d="M 615 425 V 435 H 605" stroke="#ef4444" strokeWidth="3" fill="none" />
                <path d="M 555 435 H 545 V 425" stroke="#ef4444" strokeWidth="3" fill="none" />

                <rect x="200" y="80" width="170" height="90" rx="4" fill="rgba(245, 158, 11, 0.1)" stroke="#f59e0b" strokeWidth="1.5" />
                <rect x="200" y="60" width="160" height="19" rx="3" fill="#f59e0b" />
                <text x="206" y="73" fill="#ffffff" fontSize="8.5" fontWeight="800" fontFamily="Montserrat, sans-serif">
                  ALERT: Spindle Vibration Ra 1.42µm
                </text>
              </g>
            ) : isCnc ? (
              <g>
                <rect x="200" y="80" width="200" height="120" rx="4" fill="rgba(16, 185, 129, 0.1)" stroke="#10b981" strokeWidth="2" />
                <rect x="200" y="60" width="150" height="19" rx="3" fill="#10b981" />
                <text x="206" y="73" fill="#ffffff" fontSize="8.5" fontWeight="800" fontFamily="Montserrat, sans-serif">
                  PASS: Chassis Wall 7.82mm
                </text>
              </g>
            ) : machine?.id === 'aoi-01' ? (
              <g>
                <rect x="525" y="145" width="95" height="55" rx="4" fill="rgba(239, 68, 68, 0.15)" stroke="#ef4444" strokeWidth="2" />
                <rect x="525" y="125" width="175" height="19" rx="3" fill="#ef4444" />
                <text x="531" y="138" fill="#ffffff" fontSize="8.5" fontWeight="800" fontFamily="Montserrat, sans-serif">
                  DEFECT D001: Solder Bridge (Pin 14)
                </text>
                <rect x="310" y="120" width="140" height="130" rx="4" fill="rgba(16, 185, 129, 0.08)" stroke="#10b981" strokeWidth="1.5" />
                <rect x="310" y="100" width="150" height="19" rx="3" fill="#10b981" />
                <text x="316" y="113" fill="#ffffff" fontSize="8.5" fontWeight="800" fontFamily="Montserrat, sans-serif">
                  PASS: AP Alignment 99.8%
                </text>
              </g>
            ) : (
              <g>
                <rect x="250" y="150" width="300" height="200" rx="6" fill="rgba(16, 185, 129, 0.08)" stroke="#10b981" strokeWidth="2" />
                <rect x="250" y="128" width="170" height="20" rx="3" fill="#10b981" />
                <text x="256" y="142" fill="#ffffff" fontSize="9" fontWeight="800" fontFamily="Montserrat, sans-serif">
                  PASS: Optical Clear 99.8%
                </text>
              </g>
            )}
          </g>
        )}
      </svg>

      <div className="camera-hud-top-left">
        <div><b>CAM:</b> {machine?.inspection?.camera_name || 'CAM-01-OPTICAL'}</div>
        <div><b>RES:</b> {machine?.inspection?.resolution || '4K 60FPS'}</div>
      </div>

      <div className="camera-hud-top-right">
        {machine?.inspection?.result === 'PASS' ? (
          <span style={{ color: '#10b981' }}>● PASS (CONFIDENCE {machine?.inspection?.ai_confidence || '99.8%'})</span>
        ) : (
          <span style={{ color: '#ef4444' }}>▲ {machine?.inspection?.result || 'DEFECT DETECTED'}</span>
        )}
      </div>

      <div className="camera-hud-bottom">
        <div><b>STAGE:</b> {machine?.inspection?.station_title || machine?.name}</div>
        <div><b>SPEC:</b> {machine?.inspection?.spec || 'Nominal ± 0.05'}</div>
        <div><b>MEASURED:</b> <span style={{ color: isAlert ? '#ef4444' : '#10b981', fontWeight: 700 }}>{machine?.inspection?.measured}</span></div>
      </div>
    </div>
  );
}

/* ==========================================================================
   QUALITY DATA FILTER BAR
   Compact toolbar shared by Quality overview, Inspection results and
   Root-cause investigation: period, shift, line, product.
   ========================================================================== */
const ALL_SHIFTS = ['Shift A', 'Shift B', 'Shift C'];

// Part inspected at each shop-floor machine (matches ui/public/inspection-samples/manifest.json)
const MACHINE_PARTS = {
  'cnc-01': 'Middle frame',
  'cnc-02': 'Middle frame',
  'imm-03': 'Back cover',
  'imm-04': 'Camera lens cover',
  'aoi-01': 'Logic board (PCBA)',
  'tst-01': '5G antenna module'
};

const PERIOD_OPTIONS = [
  { code: 'last_day', label: '24h', preset: 'Today (24h)', title: 'Last 24 hours' },
  { code: '7d', label: '7D', preset: 'Last 7 Days', title: 'Last 7 days' },
  { code: '14d', label: '14D', preset: 'Last 14 Days', title: 'Last 14 days' },
  { code: '30d', label: '30D', preset: 'Last 30 Days', title: 'Last 30 days' },
  { code: 'custom', label: 'Custom', title: 'Pick a custom date range' }
];

const SHIFT_OPTIONS = [
  { id: 'Shift A', short: 'A', title: 'Shift A · Morning' },
  { id: 'Shift B', short: 'B', title: 'Shift B · Evening' },
  { id: 'Shift C', short: 'C', title: 'Shift C · Night' }
];

const SHIFT_HINTS = {
  'Shift A': 'Morning · 06:00–14:00',
  'Shift B': 'Evening · 14:00–22:00',
  'Shift C': 'Night · 22:00–06:00'
};

const fmtDay = v => {
  if (!v) return '—';
  const d = new Date(`${v}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

/* ==========================================================================
   DEFECT IMAGE COMPARISON — golden reference vs inspected image.
   Runs fully in the browser: both images are scaled to the same frame,
   exposure-normalised, compared cell by cell, and the changed cells are
   grouped into defect regions with bounding boxes.
   ========================================================================== */
const DIC_CELL = 6;

function dicLoadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function dicReadFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

/* Synthetic PCB sample: the reference board, and the same board with defects */
function dicDrawBoard(withDefects) {
  const W = 640, H = 400;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#0f5132'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#1f7a4d'; g.lineWidth = 3;
  for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(30, 40 + i * 40); g.lineTo(610, 40 + i * 40 + (i % 2 ? 12 : -12)); g.stroke(); }
  g.strokeStyle = '#c9a227'; g.lineWidth = 2;
  [[90, 60, 90, 340], [250, 60, 250, 340], [420, 60, 420, 340], [560, 60, 560, 340]].forEach(([a, b, x, y]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); });
  const chip = (x, y, w, h, label) => {
    g.fillStyle = '#111827'; g.fillRect(x, y, w, h);
    g.fillStyle = '#d1d5db';
    for (let i = 6; i < w - 4; i += 10) { g.fillRect(x + i, y - 5, 4, 5); g.fillRect(x + i, y + h, 4, 5); }
    g.fillStyle = '#9ca3af'; g.font = 'bold 13px sans-serif'; g.fillText(label, x + 10, y + h / 2 + 5);
  };
  chip(60, 70, 150, 100, 'SoC A15');
  chip(300, 80, 110, 70, 'PMIC U401');
  if (!withDefects) chip(470, 90, 120, 60, 'RF U7');
  chip(80, 240, 120, 80, 'DRAM');
  chip(300, 250, 90, 60, 'NAND');
  g.fillStyle = '#e5e7eb';
  for (let i = 0; i < 12; i++) { g.fillRect(440 + (i % 6) * 26, 250 + Math.floor(i / 6) * 40, 14, 8); }
  g.fillStyle = '#facc15';
  [[40, 30], [600, 30], [40, 370], [600, 370]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); });
  if (withDefects) {
    // missing RF component -> exposed pads
    g.fillStyle = '#d1d5db';
    for (let i = 0; i < 4; i++) g.fillRect(480 + i * 28, 110, 12, 18);
    // scratch across the SoC
    g.strokeStyle = '#e5e7eb'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(70, 160); g.lineTo(200, 85); g.stroke();
    // solder bridge between two passives
    g.fillStyle = '#cbd5e1'; g.fillRect(492, 248, 26, 12);
    // contamination blob
    g.fillStyle = '#3f2a14'; g.beginPath(); g.ellipse(330, 345, 18, 11, 0.3, 0, Math.PI * 2); g.fill();
  }
  return c.toDataURL('image/png');
}

/* Bounding box of the part: pixels that differ clearly from the background colour
   sampled at the four corners. Lets photos with different margins line up. */
function dicPartBox(img) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const sc = Math.min(1, 400 / Math.max(iw, ih));
  const w = Math.max(1, Math.round(iw * sc)), h = Math.max(1, Math.round(ih * sc));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const px = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  const corners = [px(1, 1), px(w - 2, 1), px(1, h - 2), px(w - 2, h - 2)];
  const bg = [0, 1, 2].map(k => corners.reduce((a, c2) => a + c2[k], 0) / 4);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, gg, b] = px(x, y);
    if (Math.abs(r - bg[0]) + Math.abs(gg - bg[1]) + Math.abs(b - bg[2]) > 60) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (x1 < 0 || (x1 - x0) < w * 0.2 || (y1 - y0) < h * 0.2) return { sx: 0, sy: 0, sw: iw, sh: ih };
  return { sx: x0 / sc, sy: y0 / sc, sw: (x1 - x0 + 1) / sc, sh: (y1 - y0 + 1) / sc };
}

function dicCompare(refImg, testImg, sensitivity, minCells, align = true) {
  const rb = align ? dicPartBox(refImg) : { sx: 0, sy: 0, sw: refImg.naturalWidth || refImg.width, sh: refImg.naturalHeight || refImg.height };
  const tb = align ? dicPartBox(testImg) : { sx: 0, sy: 0, sw: testImg.naturalWidth || testImg.width, sh: testImg.naturalHeight || testImg.height };
  const W = Math.round(Math.min(640, rb.sw));
  const H = Math.max(1, Math.round(rb.sh * W / rb.sw));
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const rc = mk(), tc = mk();
  const rg = rc.getContext('2d', { willReadFrequently: true });
  const tg = tc.getContext('2d', { willReadFrequently: true });
  rg.drawImage(refImg, rb.sx, rb.sy, rb.sw, rb.sh, 0, 0, W, H);
  tg.drawImage(testImg, tb.sx, tb.sy, tb.sw, tb.sh, 0, 0, W, H);
  const r = rg.getImageData(0, 0, W, H).data;
  const t = tg.getImageData(0, 0, W, H).data;

  // exposure normalisation: shift the inspected image to the reference mean
  let rs = 0, ts = 0;
  for (let i = 0; i < r.length; i += 4) { rs += r[i] + r[i + 1] + r[i + 2]; ts += t[i] + t[i + 1] + t[i + 2]; }
  const shift = (rs - ts) / (r.length / 4) / 3;

  const cols = Math.ceil(W / DIC_CELL), rows = Math.ceil(H / DIC_CELL);
  const diff = new Float32Array(cols * rows);
  const sign = new Float32Array(cols * rows);
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      let sum = 0, sg = 0, n = 0, mx = 0;
      for (let y = cy * DIC_CELL; y < Math.min(H, (cy + 1) * DIC_CELL); y++) {
        for (let x = cx * DIC_CELL; x < Math.min(W, (cx + 1) * DIC_CELL); x++) {
          const i = (y * W + x) * 4;
          const d0 = t[i] + shift - r[i], d1 = t[i + 1] + shift - r[i + 1], d2 = t[i + 2] + shift - r[i + 2];
          const ad = (Math.abs(d0) + Math.abs(d1) + Math.abs(d2)) / 3;
          sum += ad; if (ad > mx) mx = ad;
          sg += (d0 + d1 + d2) / 3;
          n++;
        }
      }
      // thin features (scratches, cracks) are kept visible by blending in the cell's peak
      diff[cy * cols + cx] = n ? Math.max(sum / n, mx * 0.45) : 0;
      sign[cy * cols + cx] = n ? sg / n : 0;
    }
  }

  const T = 6 + (100 - sensitivity) * 0.45;
  const hot = new Uint8Array(cols * rows);
  let hotCount = 0;
  for (let i = 0; i < diff.length; i++) if (diff[i] > T) { hot[i] = 1; hotCount++; }

  // group neighbouring changed cells (8-connected, 1-cell gap tolerance) into regions
  const seen = new Uint8Array(cols * rows);
  const regions = [];
  for (let i = 0; i < hot.length; i++) {
    if (!hot[i] || seen[i]) continue;
    const stack = [i]; seen[i] = 1;
    let x0 = cols, y0 = rows, x1 = 0, y1 = 0, cells = 0, dsum = 0, ssum = 0, peak = 0;
    while (stack.length) {
      const k = stack.pop();
      const kx = k % cols, ky = (k - kx) / cols;
      x0 = Math.min(x0, kx); y0 = Math.min(y0, ky); x1 = Math.max(x1, kx); y1 = Math.max(y1, ky);
      cells++; dsum += diff[k]; ssum += sign[k]; peak = Math.max(peak, diff[k]);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = kx + dx, ny = ky + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const j = ny * cols + nx;
        if (hot[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
      }
    }
    if (cells < minCells) continue;
    const mean = dsum / cells;
    const box = { x: x0 * DIC_CELL, y: y0 * DIC_CELL, w: Math.min(W, (x1 + 1) * DIC_CELL) - x0 * DIC_CELL, h: Math.min(H, (y1 + 1) * DIC_CELL) - y0 * DIC_CELL };
    const areaPct = Math.min(100, (100 * cells * DIC_CELL * DIC_CELL) / (W * H));
    const severity = areaPct > 1.5 || peak > 140 ? 'CRITICAL' : areaPct > 0.4 || mean > 60 ? 'MAJOR' : 'MINOR';
    const brighter = ssum / cells > 0;
    const fill = cells / Math.max(1, (x1 - x0 + 1) * (y1 - y0 + 1));
    const elongated = Math.max(box.w, box.h) / Math.max(1, Math.min(box.w, box.h)) > 3.2 || (fill < 0.4 && cells >= 8);
    const type = elongated
      ? 'Scratch / line defect'
      : brighter
        ? (areaPct > 0.8 ? 'Missing component / exposed area' : 'Bright anomaly (dent / burr / excess solder)')
        : 'Dark anomaly (stain / contamination / burn)';
    const cxp = (box.x + box.w / 2) / W, cyp = (box.y + box.h / 2) / H;
    const where = `${cyp < 0.34 ? 'top' : cyp > 0.66 ? 'bottom' : 'middle'}-${cxp < 0.34 ? 'left' : cxp > 0.66 ? 'right' : 'centre'}`;
    regions.push({ box, cells, mean, peak, areaPct, severity, type, where });
  }
  const sevRank = { CRITICAL: 0, MAJOR: 1, MINOR: 2 };
  regions.sort((a, b) => sevRank[a.severity] - sevRank[b.severity] || b.areaPct - a.areaPct);
  regions.forEach((rg2, i) => { rg2.id = `D${i + 1}`; });

  // close-up crops of every defect: inspected spot + same spot on the reference
  const crop = (src, b, mark) => {
    const pad = Math.max(14, Math.round(Math.max(b.w, b.h) * 0.35));
    const side = Math.max(56, Math.max(b.w, b.h) + pad * 2);
    let x = Math.round(b.x + b.w / 2 - side / 2), y = Math.round(b.y + b.h / 2 - side / 2);
    x = Math.max(0, Math.min(W - side, x)); y = Math.max(0, Math.min(H - side, y));
    const sw = Math.min(side, W), sh = Math.min(side, H);
    const c = document.createElement('canvas'); c.width = 160; c.height = Math.round(160 * sh / sw);
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, x, y, sw, sh, 0, 0, c.width, c.height);
    if (mark) {
      const k = c.width / sw;
      g.strokeStyle = mark; g.lineWidth = 2;
      g.strokeRect((b.x - x - 3) * k, (b.y - y - 3) * k, (b.w + 6) * k, (b.h + 6) * k);
    }
    return c.toDataURL('image/png');
  };
  const sevStroke = { CRITICAL: '#ef4444', MAJOR: '#f59e0b', MINOR: '#a855f7' };
  regions.forEach(rg2 => {
    rg2.cropTest = crop(tc, rg2.box, sevStroke[rg2.severity]);
    rg2.cropRef = crop(rc, rg2.box, null);
  });

  const sevColor = { CRITICAL: '#ef4444', MAJOR: '#f59e0b', MINOR: '#a855f7' };

  // annotated inspected image
  const ac = mk(); const ag = ac.getContext('2d');
  ag.drawImage(tc, 0, 0);
  ag.font = 'bold 12px sans-serif';
  regions.forEach(rg2 => {
    const { x, y, w, h } = rg2.box; const col = sevColor[rg2.severity];
    ag.strokeStyle = col; ag.lineWidth = 2.5; ag.strokeRect(x - 3, y - 3, w + 6, h + 6);
    const lbl = `${rg2.id} · ${rg2.severity}`;
    const tw = ag.measureText(lbl).width + 10;
    const ly = y - 3 - 18 < 0 ? y + h + 4 : y - 3 - 18;
    ag.fillStyle = col; ag.fillRect(x - 3, ly, tw, 18);
    ag.fillStyle = '#fff'; ag.fillText(lbl, x + 2, ly + 13);
  });

  // heatmap: greyscale reference + red intensity where the images differ
  const hc = mk(); const hg = hc.getContext('2d');
  hg.filter = 'grayscale(1) brightness(0.55)'; hg.drawImage(rc, 0, 0); hg.filter = 'none';
  for (let i = 0; i < diff.length; i++) {
    const v = Math.min(1, diff[i] / 120);
    if (v < 0.04) continue;
    const cx = i % cols, cy = (i - cx) / cols;
    hg.fillStyle = `rgba(${Math.round(255 * Math.min(1, v * 2))}, ${Math.round(200 * Math.max(0, 1 - v * 1.6))}, 40, ${0.25 + 0.6 * v})`;
    hg.fillRect(cx * DIC_CELL, cy * DIC_CELL, DIC_CELL, DIC_CELL);
  }

  const changedPct = (100 * hotCount) / (cols * rows);
  const similarity = Math.max(0, 100 - (diff.reduce((a, b) => a + b, 0) / diff.length) / 2.55);
  return {
    W, H,
    refUrl: rc.toDataURL('image/png'),
    testUrl: tc.toDataURL('image/png'),
    annotatedUrl: ac.toDataURL('image/png'),
    heatmapUrl: hc.toDataURL('image/png'),
    regions, changedPct, similarity,
    verdict: regions.length ? (regions.some(x => x.severity === 'CRITICAL') ? 'FAIL' : 'REVIEW') : 'PASS',
  };
}

function DicDrop({ which, src, name, title, hint, onFile }) {
  const [over, setOver] = useState(false);
  const inputId = `dic-${which}`;
  return (
    <label
      htmlFor={inputId}
      className={`dic-drop ${src ? 'has-img' : ''} ${over ? 'is-over' : ''}`}
      onDragOver={e => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); onFile(e.dataTransfer.files?.[0], which); }}
    >
      <input id={inputId} type="file" accept="image/*" hidden onChange={e => { onFile(e.target.files?.[0], which); e.target.value = ''; }} />
      {src ? (
        <>
          <img src={src} alt={title} />
          <span className="dic-drop-cap"><b>{title}</b><small>{name}</small></span>
          <span className="dic-drop-swap">Replace</span>
        </>
      ) : (
        <span className="dic-drop-empty">
          <span className="dic-drop-ico"><Upload size={20} /></span>
          <b>{title}</b>
          <small>{hint}</small>
          <em>Drop an image here or click to browse</em>
        </span>
      )}
    </label>
  );
}

/* Live camera capture for the defect comparison: streams the device camera,
   shows the golden reference as a ghost overlay to line the part up, and
   returns a PNG snapshot. */
function DicCamera({ refSrc, title, onCapture, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [devices, setDevices] = useState([]);
  const [deviceId, setDeviceId] = useState('');
  const [ghost, setGhost] = useState(true);
  const [ghostOpacity, setGhostOpacity] = useState(35);
  const [status, setStatus] = useState('starting');
  const [msg, setMsg] = useState('');
  const [flash, setFlash] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const stop = () => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      stop();
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setMsg(window.isSecureContext ? 'This browser does not support camera access.' : 'Camera access needs HTTPS or localhost.');
        return;
      }
      setStatus('starting');
      try {
        const constraints = deviceId
          ? { video: { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }
          : { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (!alive) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play().catch(() => {}); }
        const list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
        if (alive) {
          setDevices(list);
          if (!deviceId) setDeviceId(stream.getVideoTracks()[0]?.getSettings?.().deviceId || '');
          setStatus('live');
        }
      } catch (e) {
        if (!alive) return;
        setStatus('error');
        setMsg(e?.name === 'NotAllowedError'
          ? 'Camera permission was blocked. Allow camera access in the browser address bar and try again.'
          : e?.name === 'NotFoundError' ? 'No camera was found on this device.' : `Could not start the camera (${e?.name || 'error'}).`);
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceId]);

  useEffect(() => () => stop(), []);
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') { stop(); onClose(); } if (e.key === ' ' && status === 'live') { e.preventDefault(); snap(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const snap = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    setFlash(true);
    setTimeout(() => {
      const ts = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
      stop();
      onCapture(c.toDataURL('image/png'), `camera_capture_${ts}.png`);
    }, 180);
  };

  const timed = () => {
    let n = 3; setCountdown(n);
    const t = setInterval(() => { n -= 1; if (n <= 0) { clearInterval(t); setCountdown(0); snap(); } else setCountdown(n); }, 1000);
  };

  return (
    <div className="dic-cam" role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => { if (e.target === e.currentTarget) { stop(); onClose(); } }}>
      <div className="dic-cam-box">
        <header className="dic-cam-head">
          <div>
            <h4><Camera size={16} /> {title}</h4>
            <p>Line the part up with the reference outline, then capture. <kbd>Space</kbd> captures · <kbd>Esc</kbd> closes.</p>
          </div>
          <button type="button" className="dx-modal-close" onClick={() => { stop(); onClose(); }} aria-label="Close camera"><X size={18} /></button>
        </header>

        <div className="dic-cam-view">
          <video ref={videoRef} playsInline muted />
          {ghost && refSrc && status === 'live' && <img className="dic-cam-ghost" src={refSrc} alt="" style={{ opacity: ghostOpacity / 100 }} />}
          {status === 'live' && <div className="dic-cam-guides" aria-hidden="true"><i /><i /><i /><i /></div>}
          {status === 'live' && <span className="dic-cam-live"><i /> LIVE</span>}
          {countdown > 0 && <span className="dic-cam-count">{countdown}</span>}
          {flash && <span className="dic-cam-flash" />}
          {status === 'starting' && <div className="dic-cam-msg"><LoaderCircle size={22} className="spin" /> Starting camera…</div>}
          {status === 'error' && <div className="dic-cam-msg is-err"><AlertTriangle size={22} /> {msg}</div>}
        </div>

        <div className="dic-cam-bar">
          <label className="dic-cam-field">
            <span>Camera</span>
            <select value={deviceId} onChange={e => setDeviceId(e.target.value)} disabled={!devices.length}>
              {!devices.length && <option value="">Default camera</option>}
              {devices.map((d, i) => <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>)}
            </select>
          </label>
          {refSrc && (
            <label className="dic-cam-ghostctl">
              <input type="checkbox" checked={ghost} onChange={e => setGhost(e.target.checked)} />
              <span>Reference outline</span>
              <input type="range" min="10" max="70" value={ghostOpacity} disabled={!ghost} onChange={e => setGhostOpacity(Number(e.target.value))} aria-label="Outline opacity" />
            </label>
          )}
          <div className="dic-cam-actions">
            <button type="button" className="dic-btn" onClick={timed} disabled={status !== 'live' || countdown > 0}><Clock size={14} /> 3s timer</button>
            <button type="button" className="dic-cam-shoot" onClick={snap} disabled={status !== 'live'}><Camera size={16} /> Capture image</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   DEFECT MARKING TOOL — manual annotation on the inspected image, in the
   style of manufacturing defect-review tools: box, ellipse, arrow, freehand,
   measure and pin, each tagged with a defect type and severity.
   ========================================================================== */
const MARK_TYPES = ['Scratch', 'Dent', 'Crack', 'Burr', 'Stain / contamination', 'Missing component', 'Misalignment', 'Solder bridge', 'Gap / flush', 'Other'];
const MARK_SEV = { CRITICAL: '#ef4444', MAJOR: '#f59e0b', MINOR: '#a855f7' };
const MARK_TOOLS = [
  { id: 'select', label: 'Select / move', icon: MousePointer2, key: 'V' },
  { id: 'box', label: 'Box', icon: Square, key: 'B' },
  { id: 'ellipse', label: 'Ellipse', icon: Circle, key: 'E' },
  { id: 'arrow', label: 'Arrow', icon: ArrowUpRight, key: 'A' },
  { id: 'pen', label: 'Freehand', icon: Pencil, key: 'P' },
  { id: 'ruler', label: 'Measure', icon: Ruler, key: 'M' },
  { id: 'pin', label: 'Pin', icon: MapPin, key: 'N' }
];

function markBounds(m) {
  if (m.tool === 'box' || m.tool === 'ellipse') return { x: m.x, y: m.y, w: m.w, h: m.h };
  if (m.tool === 'pin') return { x: m.x - 8, y: m.y - 24, w: 16, h: 24 };
  const pts = m.tool === 'pen' ? m.pts : [[m.x1, m.y1], [m.x2, m.y2]];
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

function moveMark(m, dx, dy) {
  if (m.tool === 'box' || m.tool === 'ellipse' || m.tool === 'pin') return { ...m, x: m.x + dx, y: m.y + dy };
  if (m.tool === 'pen') return { ...m, pts: m.pts.map(([x, y]) => [x + dx, y + dy]) };
  return { ...m, x1: m.x1 + dx, y1: m.y1 + dy, x2: m.x2 + dx, y2: m.y2 + dy };
}

/* Draw marks onto a 2D canvas (used for the downloadable image) */
function drawMarks(g, marks, scale = 1) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  marks.forEach(m => {
    const c = MARK_SEV[m.severity] || '#ef4444';
    g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 3 * scale;
    if (m.tool === 'box') g.strokeRect(m.x, m.y, m.w, m.h);
    if (m.tool === 'ellipse') { g.beginPath(); g.ellipse(m.x + m.w / 2, m.y + m.h / 2, Math.abs(m.w / 2), Math.abs(m.h / 2), 0, 0, Math.PI * 2); g.stroke(); }
    if (m.tool === 'pen') { g.beginPath(); m.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
    if (m.tool === 'arrow' || m.tool === 'ruler') {
      g.beginPath(); g.moveTo(m.x1, m.y1); g.lineTo(m.x2, m.y2); g.stroke();
      const ang = Math.atan2(m.y2 - m.y1, m.x2 - m.x1), L = 12 * scale;
      if (m.tool === 'arrow') {
        g.beginPath(); g.moveTo(m.x2, m.y2);
        g.lineTo(m.x2 - L * Math.cos(ang - 0.45), m.y2 - L * Math.sin(ang - 0.45));
        g.lineTo(m.x2 - L * Math.cos(ang + 0.45), m.y2 - L * Math.sin(ang + 0.45)); g.closePath(); g.fill();
      } else {
        [[m.x1, m.y1], [m.x2, m.y2]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x - 7 * Math.sin(ang), y + 7 * Math.cos(ang)); g.lineTo(x + 7 * Math.sin(ang), y - 7 * Math.cos(ang)); g.stroke(); });
      }
    }
    if (m.tool === 'pin') { g.beginPath(); g.arc(m.x, m.y - 12, 8 * scale, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(m.x - 5, m.y - 7); g.lineTo(m.x, m.y); g.lineTo(m.x + 5, m.y - 7); g.fill(); }
    const b = markBounds(m);
    const txt = `${m.id} · ${m.type}${m.tool === 'ruler' ? ` · ${Math.round(Math.hypot(m.x2 - m.x1, m.y2 - m.y1))} px` : ''}`;
    g.font = `bold ${12 * scale}px sans-serif`;
    const tw = g.measureText(txt).width + 10;
    const ly = b.y - 20 < 0 ? b.y + b.h + 4 : b.y - 20;
    g.fillStyle = c; g.fillRect(b.x, ly, tw, 17 * scale);
    g.fillStyle = '#fff'; g.fillText(txt, b.x + 5, ly + 12.5 * scale);
  });
}

function DicMarker({ imageUrl, W, H, aiRegions, marks, setMarks, fileName }) {
  const svgRef = useRef(null);
  const [tool, setTool] = useState('box');
  const [type, setType] = useState('Scratch');
  const [sev, setSev] = useState('MAJOR');
  const [sel, setSel] = useState(null);
  const [draft, setDraft] = useState(null);
  const [showAi, setShowAi] = useState(true);
  const [history, setHistory] = useState([]);
  const drag = useRef(null);
  const [k, setK] = useState(1); // image units per screen pixel, keeps labels readable at any zoom
  useEffect(() => {
    const el = svgRef.current; if (!el) return undefined;
    const upd = () => { const w = el.getBoundingClientRect().width; if (w) setK(W / w); };
    upd();
    const ro = new ResizeObserver(upd); ro.observe(el);
    return () => ro.disconnect();
  }, [W]);

  const commit = next => { setHistory(h => [...h.slice(-30), marks]); setMarks(next); };
  const nextId = () => `M${(marks.reduce((a, m) => Math.max(a, Number(String(m.id).slice(1)) || 0), 0)) + 1}`;
  const toImg = e => {
    const svg = svgRef.current; const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [Math.max(0, Math.min(W, p.x)), Math.max(0, Math.min(H, p.y))];
  };

  const down = e => {
    if (e.button !== 0) return;
    const [x, y] = toImg(e);
    if (tool === 'select') { setSel(null); return; }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const base = { id: nextId(), tool, type, severity: sev, note: '' };
    if (tool === 'pin') { const m = { ...base, x, y }; commit([...marks, m]); setSel(m.id); return; }
    if (tool === 'pen') setDraft({ ...base, pts: [[x, y]] });
    else if (tool === 'arrow' || tool === 'ruler') setDraft({ ...base, x1: x, y1: y, x2: x, y2: y });
    else setDraft({ ...base, ox: x, oy: y, x, y, w: 0, h: 0 });
  };
  const move = e => {
    if (drag.current) {
      const [x, y] = toImg(e); const d = drag.current;
      setMarks(ms => ms.map(m => (m.id === d.id ? moveMark(d.orig, x - d.sx, y - d.sy) : m)));
      return;
    }
    if (!draft) return;
    const [x, y] = toImg(e);
    if (draft.tool === 'pen') setDraft(d => ({ ...d, pts: [...d.pts, [x, y]] }));
    else if (draft.tool === 'arrow' || draft.tool === 'ruler') setDraft(d => ({ ...d, x2: x, y2: y }));
    else setDraft(d => ({ ...d, x: Math.min(d.ox, x), y: Math.min(d.oy, y), w: Math.abs(x - d.ox), h: Math.abs(y - d.oy) }));
  };
  const up = () => {
    if (drag.current) { drag.current = null; return; }
    if (!draft) return;
    const b = markBounds(draft);
    if (Math.max(b.w, b.h) >= 6) {
      const { ox, oy, ...m } = draft;
      commit([...marks, m]); setSel(m.id);
    }
    setDraft(null);
  };
  const grab = (e, m) => {
    if (tool !== 'select') return;
    e.stopPropagation();
    const [x, y] = toImg(e);
    setSel(m.id);
    setHistory(h => [...h.slice(-30), marks]);
    drag.current = { id: m.id, sx: x, sy: y, orig: m };
    svgRef.current.setPointerCapture?.(e.pointerId);
  };

  const undo = () => { setHistory(h => { if (!h.length) return h; setMarks(h[h.length - 1]); return h.slice(0, -1); }); setSel(null); };
  const remove = idv => { commit(marks.filter(m => m.id !== idv)); setSel(null); };
  const update = (idv, patch) => setMarks(ms => ms.map(m => (m.id === idv ? { ...m, ...patch } : m)));

  const importAi = () => {
    let n = marks.reduce((a, m) => Math.max(a, Number(String(m.id).slice(1)) || 0), 0);
    const add = (aiRegions || []).map(r => ({
      id: `M${++n}`, tool: 'box', x: r.box.x - 3, y: r.box.y - 3, w: r.box.w + 6, h: r.box.h + 6,
      type: /scratch|line/i.test(r.type) ? 'Scratch' : /missing/i.test(r.type) ? 'Missing component' : /dark|stain/i.test(r.type) ? 'Stain / contamination' : 'Dent',
      severity: r.severity, note: `Auto-detected ${r.id} · ${r.type}`
    }));
    if (add.length) { commit([...marks, ...add]); setShowAi(false); }
  };

  const download = async () => {
    const img = await dicLoadImage(imageUrl);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H); drawMarks(g, marks);
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${String(fileName || 'inspection').replace(/\.[a-z]+$/i, '')}_marked.png`;
    a.click();
  };

  useEffect(() => {
    const onKey = e => {
      if (/input|textarea|select/i.test(e.target.tagName)) return;
      const t = MARK_TOOLS.find(x => x.key === e.key.toUpperCase());
      if (t && !e.ctrlKey && !e.metaKey) { setTool(t.id); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); remove(sel); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const selMark = marks.find(m => m.id === sel);
  const sw = 2;

  const shape = (m, isDraft) => {
    const c = MARK_SEV[m.severity] || '#ef4444';
    const common = { stroke: c, strokeWidth: sw * (m.id === sel ? 1.5 : 1), fill: 'none', vectorEffect: 'non-scaling-stroke' };
    const hit = isDraft ? {} : { onPointerDown: e => grab(e, m), style: { cursor: tool === 'select' ? 'move' : 'inherit' } };
    let el = null;
    if (m.tool === 'box') el = <rect x={m.x} y={m.y} width={m.w} height={m.h} {...common} fill={`${c}14`} {...hit} />;
    if (m.tool === 'ellipse') el = <ellipse cx={m.x + m.w / 2} cy={m.y + m.h / 2} rx={m.w / 2} ry={m.h / 2} {...common} fill={`${c}14`} {...hit} />;
    if (m.tool === 'pen') el = <polyline points={m.pts.map(p => p.join(',')).join(' ')} {...common} strokeLinecap="round" strokeLinejoin="round" {...hit} />;
    if (m.tool === 'arrow') el = <line x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} {...common} markerEnd={`url(#mk-arrow-${m.severity})`} {...hit} />;
    if (m.tool === 'ruler') el = <line x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} {...common} strokeDasharray="6 4" markerStart={`url(#mk-tick-${m.severity})`} markerEnd={`url(#mk-tick-${m.severity})`} {...hit} />;
    if (m.tool === 'pin') el = (
      <g {...hit}>
        <path d={`M${m.x},${m.y} l${-7 * k},${-11 * k} a${9 * k},${9 * k} 0 1,1 ${14 * k},0 z`} fill={c} stroke="#fff" strokeWidth={1.5 * k} />
        <circle cx={m.x} cy={m.y - 15 * k} r={3.2 * k} fill="#fff" />
      </g>
    );
    const b = markBounds(m);
    const len = m.tool === 'ruler' ? ` · ${Math.round(Math.hypot(m.x2 - m.x1, m.y2 - m.y1))} px` : '';
    const label = `${m.id} · ${m.type}${len}`;
    const ly = b.y - 18 * k < 0 ? b.y + b.h + 2 * k : b.y - 18 * k;
    return (
      <g key={m.id + (isDraft ? '-d' : '')} className={m.id === sel ? 'is-sel' : ''}>
        {el}
        {!isDraft && (
          <g pointerEvents="none">
            <rect x={b.x} y={ly} width={(label.length * 6.4 + 10) * k} height={16 * k} rx={3 * k} fill={c} />
            <text x={b.x + 5 * k} y={ly + 11.5 * k} fontSize={11 * k} fontWeight={700} fill="#fff">{label}</text>
          </g>
        )}
        {m.id === sel && !isDraft && <rect x={b.x - 5 * k} y={b.y - 5 * k} width={b.w + 10 * k} height={b.h + 10 * k} fill="none" stroke="#fff" strokeDasharray={`${4 * k} ${3 * k}`} strokeWidth={1.2 * k} pointerEvents="none" />}
      </g>
    );
  };

  return (
    <div className="mk">
      <div className="mk-toolbar">
        <div className="mk-tools" role="toolbar" aria-label="Marking tools">
          {MARK_TOOLS.map(t => {
            const Icon = t.icon;
            return (
              <button key={t.id} type="button" className={tool === t.id ? 'is-on' : ''} onClick={() => setTool(t.id)} title={`${t.label} (${t.key})`} aria-pressed={tool === t.id}>
                <Icon size={16} />
              </button>
            );
          })}
        </div>
        <span className="mk-sep" />
        <label className="mk-field">
          <span>Defect</span>
          <select value={selMark ? selMark.type : type} onChange={e => { setType(e.target.value); if (selMark) update(selMark.id, { type: e.target.value }); }}>
            {MARK_TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
        </label>
        <div className="mk-sev" role="radiogroup" aria-label="Severity">
          {Object.entries(MARK_SEV).map(([k, c]) => {
            const on = (selMark ? selMark.severity : sev) === k;
            return (
              <button key={k} type="button" role="radio" aria-checked={on} className={on ? 'is-on' : ''} style={{ '--c': c }}
                onClick={() => { setSev(k); if (selMark) update(selMark.id, { severity: k }); }}>
                <i />{k.charAt(0) + k.slice(1).toLowerCase()}
              </button>
            );
          })}
        </div>
        <span className="mk-sep" />
        <button type="button" className="mk-icon" onClick={undo} disabled={!history.length} title="Undo (Ctrl+Z)"><Undo2 size={16} /></button>
        <button type="button" className="mk-icon" onClick={() => sel && remove(sel)} disabled={!sel} title="Delete selected (Del)"><Trash2 size={16} /></button>
        <div className="mk-right">
          <label className="mk-check"><input type="checkbox" checked={showAi} onChange={e => setShowAi(e.target.checked)} /> Show auto-detected</label>
          <button type="button" className="mk-btn" onClick={importAi} disabled={!aiRegions?.length} title="Turn the automatic detections into editable marks"><Sparkles size={14} /> Use auto-detections</button>
          <button type="button" className="mk-btn is-primary" onClick={download} disabled={!marks.length}><Download size={14} /> Download marked image</button>
        </div>
      </div>

      <div className={`mk-canvas tool-${tool}`}>
        <img src={imageUrl} alt="Inspected" draggable={false} />
        <svg
          ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}
        >
          <defs>
            {Object.entries(MARK_SEV).map(([k, c]) => (
              <g key={k}>
                <marker id={`mk-arrow-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={c} /></marker>
                <marker id={`mk-tick-${k}`} viewBox="0 0 4 12" refX="2" refY="6" markerWidth="3" markerHeight="8" orient="auto"><rect x="1" y="0" width="2" height="12" fill={c} /></marker>
              </g>
            ))}
          </defs>
          {showAi && (aiRegions || []).map(r => (
            <g key={r.id} pointerEvents="none" opacity="0.55">
              <rect x={r.box.x - 3} y={r.box.y - 3} width={r.box.w + 6} height={r.box.h + 6} fill="none" stroke={MARK_SEV[r.severity]} strokeWidth={sw * 0.8} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
              <text x={r.box.x} y={r.box.y - 6 * k} fontSize={10 * k} fontWeight={700} fill={MARK_SEV[r.severity]}>auto {r.id}</text>
            </g>
          ))}
          {marks.map(m => shape(m, false))}
          {draft && shape(draft, true)}
        </svg>
      </div>

      <div className="mk-foot">
        <span className="mk-hint">
          {tool === 'select' ? 'Click a mark to select it, drag to move. Delete removes it.'
            : tool === 'pin' ? 'Click on the image to drop a numbered pin.'
              : tool === 'pen' ? 'Hold and draw around the defect.'
                : tool === 'ruler' ? 'Drag across the defect to measure its length in pixels.'
                  : 'Drag on the image to draw. The mark takes the defect type and severity selected above.'}
          {' '}Shortcuts: V B E A P M N · Ctrl+Z undo
        </span>
      </div>

      <div className="mk-list">
        <div className="mk-list-head">
          <b>Manual marks</b> <span>{marks.length}</span>
          {marks.length > 0 && <button type="button" className="mk-link" onClick={() => { commit([]); setSel(null); }}>Clear all</button>}
        </div>
        {marks.length ? (
          <ul>
            {marks.map(m => {
              const toolName = (MARK_TOOLS.find(t => t.id === m.tool) || MARK_TOOLS[1]).label;
              return (
                <li key={m.id} className={m.id === sel ? 'is-sel' : ''} style={{ '--c': MARK_SEV[m.severity] }} onClick={() => { setSel(m.id); setTool('select'); }}>
                  <span className="mk-id">{m.id}</span>
                  <span className="mk-li-main">
                    <b>{m.type}{m.tool === 'ruler' ? ` · ${Math.round(Math.hypot(m.x2 - m.x1, m.y2 - m.y1))} px` : ''} <em>{toolName}</em></b>
                    <input
                      value={m.note} placeholder="Add a note (location, cause, action)…"
                      onClick={e => e.stopPropagation()} onChange={e => update(m.id, { note: e.target.value })}
                    />
                  </span>
                  <span className="mk-li-sev">{m.severity}</span>
                  <button type="button" className="mk-x" onClick={e => { e.stopPropagation(); remove(m.id); }} aria-label={`Delete ${m.id}`}><X size={13} /></button>
                </li>
              );
            })}
          </ul>
        ) : <p className="mk-empty">No marks yet — pick a tool and draw on the image, or use the auto-detections as a starting point.</p>}
      </div>
    </div>
  );
}

/* AI quality agent for the image comparison: identifies each defect and
   recommends a disposition plus containment / correction / prevention actions. */
function DicAgent({ result, marks, machineName, partName, onReady }) {
  const [state, setState] = useState({ loading: false, data: null, error: '' });
  const reqRef = useRef(0);
  const payload = useMemo(() => result && ({
    machine: machineName || null,
    part: partName || null,
    verdict: result.verdict,
    similarity: Number(result.similarity.toFixed(1)),
    changed_pct: Number(result.changedPct.toFixed(2)),
    regions: result.regions.map(r => ({ id: r.id, type: r.type, severity: r.severity, where: r.where, areaPct: Number(r.areaPct.toFixed(2)) })),
    marks: (marks || []).map(m => ({ id: m.id, type: m.type, severity: m.severity, note: m.note }))
  }), [result, marks, machineName, partName]);
  const key = payload ? JSON.stringify([payload.regions, payload.marks.map(m => [m.id, m.type, m.severity]), payload.part]) : '';

  const run = useCallback(async () => {
    if (!payload) return;
    const my = ++reqRef.current;
    setState(s => ({ ...s, loading: true, error: '' }));
    try {
      const r = await fetch(`${API}/vision/advise`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.detail || 'Agent request failed');
      if (my === reqRef.current) setState({ loading: false, data: d, error: '' });
    } catch (e) {
      if (my === reqRef.current) setState({ loading: false, data: null, error: e.message });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!payload) return undefined;
    const t = setTimeout(run, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const d = state.data;
  useEffect(() => { onReady?.(Boolean(d)); }, [d, onReady]);
  const phases = ['Containment', 'Correction', 'Prevention'];

  return (
    <div className="dag">
      <div className="dag-head">
        <span className="dag-ico"><Bot size={16} /></span>
        <div>
          <b>AI quality agent</b>
          <small>{state.loading ? 'Analysing the defects…' : d ? (d.source === 'ai' ? 'AI analysis' : 'Rule-based analysis') : 'Identifies the defect and the actions to take'}</small>
        </div>
        <button type="button" className="dag-rerun" onClick={run} disabled={state.loading} title="Run the agent again">
          {state.loading ? <LoaderCircle size={14} className="spin" /> : <RotateCcw size={14} />}
        </button>
      </div>

      {state.loading && !d && (
        <div className="dag-thinking"><i /><i /><i /><span>Matching defects to the catalogue and NCR history…</span></div>
      )}
      {state.error && <div className="dag-note is-err"><AlertTriangle size={13} /> {state.error}</div>}

      {d && (
        <div className={`dag-body ${state.loading ? 'is-stale' : ''}`}>
          {d.summary && <p className="dag-summary">{d.summary}</p>}

          {d.identified?.length > 0 && (
            <div className="dag-sec">
              <span className="dag-sec-title">Defects identified{d.history?.length ? <small title={d.history.map(h => `${h.defect_code}: ${h.ncrs_30d} NCRs, ${h.open_capas} open CAPAs in 30 days`).join(' | ')}> · NCR history ⓘ</small> : null}</span>
              <ul className="dag-ident">
                {d.identified.map(i => (
                  <li key={i.id} style={{ '--c': { CRITICAL: '#ef4444', MAJOR: '#f59e0b', MINOR: '#a855f7' }[String(i.severity).toUpperCase()] || '#7030B1' }}>
                    <span className="dag-id">{i.id}</span>
                    <div>
                      {(() => {
                        const rg = result?.regions?.find(r => r.id === i.id);
                        return rg?.cropTest ? (
                          <div className="dag-shots">
                            <figure><img src={rg.cropRef} alt="Reference spot" /><figcaption>Standard</figcaption></figure>
                            <figure><img src={rg.cropTest} alt={`${i.id} defect close-up`} /><figcaption title={rg.where}>Defect</figcaption></figure>
                          </div>
                        ) : null;
                      })()}
                      <b>{i.defect}{i.defect_code ? <em>{i.defect_code}{i.catalogue_name ? ` · ${i.catalogue_name}` : ''}</em> : null}</b>
                      <small><span className="dag-5m">{i.root_cause_category}</span> {i.likely_cause}</small>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {d.actions?.length > 0 && (
            <div className="dag-sec">
              <span className="dag-sec-title">Actions to take</span>
              <ul className="dag-acts">
                {[...d.actions].sort((x, y) => phases.indexOf(x.phase) - phases.indexOf(y.phase)).slice(0, 3).map((a, k) => (
                  <li key={k} className={`is-${String(a.phase || 'correction').toLowerCase()}`} title={a.detail || ''}>
                    <span className="dag-act-phase">{a.phase || 'Action'}{a.owner && <em title={a.owner}>{a.owner}</em>}</span>
                    <div>
                      <b>{a.title}</b>
                      {a.detail && <span>{a.detail}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {d.note && <div className="dag-note">{d.note}</div>}
        </div>
      )}
    </div>
  );
}

function DefectImageCompare({ machineName, onRaiseDefect, machines = [], machineId, onMachineChange }) {
  const [refSrc, setRefSrc] = useState(null);
  const [testSrc, setTestSrc] = useState(null);
  const [refName, setRefName] = useState('');
  const [testName, setTestName] = useState('');
  const [sensitivity, setSensitivity] = useState(60);
  const [minSize, setMinSize] = useState(4);
  const [view, setView] = useState('side');
  const [wipe, setWipe] = useState(50);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [focus, setFocus] = useState(null);
  const [library, setLibrary] = useState({ references: [], defects: [] });
  const [refId, setRefId] = useState('');
  const [align, setAlign] = useState(true);
  const [camFor, setCamFor] = useState(null);
  const [marks, setMarks] = useState([]);
  const [agentReady, setAgentReady] = useState(false);
  useEffect(() => { setMarks([]); }, [testSrc]);
  const libBase = `${import.meta.env.BASE_URL || '/'}inspection-samples/`;

  useEffect(() => {
    fetch(`${libBase}manifest.json`)
      .then(r => r.json())
      .then(m => {
        setLibrary({ references: m.references || [], defects: m.defects || [] });
        const first = (m.references || []).find(r => (r.machines || []).includes(machineId)) || (m.references || [])[0];
        if (first) { setRefId(first.id); setRefSrc(`${libBase}${first.file}`); setRefName(first.file); }
      })
      .catch(() => setErr('Could not load the stored reference images.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the part this station inspects
  const stationRef = library.references.find(r => (r.machines || []).includes(machineId)) || null;
  const partRefId = stationRef ? stationRef.id : refId;
  const stationSamples = library.defects.filter(d => !stationRef || d.reference === stationRef.id);
  useEffect(() => {
    if (!stationRef) return;
    setRefId(stationRef.id); setRefSrc(`${libBase}${stationRef.file}`); setRefName(stationRef.file);
    setTestSrc(null); setTestName(''); setResult(null); setFocus(null); setErr('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [machineId, stationRef?.id]);

  const pickReference = idv => {
    setRefId(idv);
    const r = library.references.find(x => x.id === idv);
    if (r) { setRefSrc(`${libBase}${r.file}`); setRefName(r.file); }
  };

  const pickSample = d => {
    pickReference(d.reference);
    setTestSrc(`${libBase}${d.file}`); setTestName(d.file); setErr(''); setFocus(null);
  };

  const take = async (file, which) => {
    if (!file) return;
    if (!/^image\//.test(file.type)) { setErr('Please choose an image file (PNG, JPG, BMP or WebP).'); return; }
    setErr('');
    const url = await dicReadFile(file);
    if (which === 'ref') { setRefSrc(url); setRefName(file.name); setRefId('custom'); } else { setTestSrc(url); setTestName(file.name); }
  };

  const loadSample = () => {
    const list = stationSamples;
    if (!list.length) return;
    const cur = list.findIndex(d => `${libBase}${d.file}` === testSrc);
    pickSample(list[(cur + 1) % list.length]);
  };

  const clearAll = () => { setTestSrc(null); setTestName(''); setResult(null); setErr(''); setFocus(null); if (refId === 'custom' || !refId) pickReference(partRefId || (library.references[0] || {}).id); };

  useEffect(() => {
    if (!refSrc || !testSrc) { setResult(null); return undefined; }
    let alive = true;
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        const [a, b] = await Promise.all([dicLoadImage(refSrc), dicLoadImage(testSrc)]);
        if (!alive) return;
        setResult(dicCompare(a, b, sensitivity, minSize, align));
        setErr('');
      } catch {
        if (alive) setErr('Could not read one of the images.');
      } finally {
        if (alive) setBusy(false);
      }
    }, 120);
    return () => { alive = false; clearTimeout(t); };
  }, [refSrc, testSrc, sensitivity, minSize, align]);

  const sevColor = { CRITICAL: '#ef4444', MAJOR: '#f59e0b', MINOR: '#a855f7' };
  const counts = result ? ['CRITICAL', 'MAJOR', 'MINOR'].map(s => [s, result.regions.filter(r => r.severity === s).length]) : [];

  return (
    <section className="dic">
      <header className="dic-head">
        <div className="dic-title">
          <span className="dic-title-ico"><ScanSearch size={18} /></span>
          <div>
            <h3>Defect image comparison</h3>
            <p>Upload the inspected image — it is compared with the stored golden reference and every defect is highlighted.</p>
          </div>
        </div>
        <div className="dic-actions">
          <button type="button" className="dic-btn" onClick={loadSample} disabled={!stationSamples.length}><Sparkles size={14} /> Next sample defect</button>
          {testSrc && <button type="button" className="dic-btn" onClick={clearAll}><RotateCcw size={14} /> Clear</button>}
        </div>
      </header>

      {machines.length > 0 && (
        <div className="dic-station">
          <span className="dic-refbar-label"><Factory size={14} /> Inspection station</span>
          <div className="dic-station-row" role="tablist" aria-label="Inspection station">
            {machines.map(m => {
              const part = library.references.find(r => (r.machines || []).includes(m.id));
              return (
                <button
                  key={m.id} type="button" role="tab" aria-selected={machineId === m.id}
                  className={`${machineId === m.id ? 'is-on' : ''} ${m.edge === 'red' ? 'is-alert' : ''}`}
                  onClick={() => onMachineChange?.(m.id)}
                  title={part ? `${m.name} inspects: ${part.label}` : m.name}
                >
                  {part && <img src={`${libBase}${part.file}`} alt="" />}
                  <span><b>{m.name.replace(/\s*\(.*\)$/, '')}</b><small>{part ? part.label : 'No part assigned'}</small></span>
                </button>
              );
            })}
          </div>
          {stationRef && (
            <div className="dic-station-info">
              <b>{machineName}</b> inspects the <b>{stationRef.label.toLowerCase()}</b> · {stationRef.process}
              {stationRef.checks?.length > 0 && <span className="dic-checks">{stationRef.checks.map(c => <i key={c}>{c}</i>)}</span>}
            </div>
          )}
        </div>
      )}

      <div className="dic-refbar">
        <span className="dic-refbar-label"><ShieldCheck size={14} /> Golden reference</span>
        <div className="dic-refchips">
          {library.references.filter(r => !stationRef || r.id === stationRef.id).map(r => (
            <button key={r.id} type="button" className={refId === r.id ? 'is-on' : ''} onClick={() => pickReference(r.id)} title={`Stored reference · ${r.station}`}>
              <img src={`${libBase}${r.file}`} alt="" /> <span><b>{r.label}</b><small>{r.station}</small></span>
            </button>
          ))}
          <label className={`dic-ref-own ${refId === 'custom' ? 'is-on' : ''}`} title="Use your own golden reference image">
            <input type="file" accept="image/*" hidden onChange={e => { take(e.target.files?.[0], 'ref'); e.target.value = ''; }} />
            <Upload size={13} /> {refId === 'custom' ? refName : 'Own reference'}
          </label>
        </div>
        <label className="dic-align">
          <input type="checkbox" checked={align} onChange={e => setAlign(e.target.checked)} />
          <span>Auto-align part</span>
        </label>
      </div>

      <div className="dic-inputs">
        <div className="dic-col">
          <h4 className="dic-col-title is-std"><ShieldCheck size={15} /> Standard Part</h4>
          <div className="dic-refview">
            {refSrc ? <img src={refSrc} alt="Standard part" /> : <span>No standard part selected</span>}
            <span className="dic-drop-cap"><b>Standard Part</b><small>{refName}</small></span>
          </div>
        </div>
        <span className="dic-vs">VS</span>
        <div className="dic-test-col dic-col">
          <h4 className="dic-col-title is-insp"><ScanSearch size={15} /> Inspected Part</h4>
          <DicDrop onFile={take} which="test" src={testSrc} name={testName} title="Inspected Part" hint={`Upload the image from ${machineName || 'the station camera'}`} />
        </div>
      </div>

      {camFor && (
        <DicCamera
          refSrc={camFor === 'test' ? refSrc : null}
          title={camFor === 'test' ? `Capture inspected image · ${machineName || 'station camera'}` : 'Capture golden reference'}
          onClose={() => setCamFor(null)}
          onCapture={(url, name) => {
            if (camFor === 'test') { setTestSrc(url); setTestName(name); }
            else { setRefSrc(url); setRefName(name); setRefId('custom'); }
            setErr(''); setFocus(null); setCamFor(null);
          }}
        />
      )}

      {stationSamples.length > 0 && (
        <div className="dic-lib">
          <span className="dic-lib-label">Sample defect images{stationRef ? ` · ${stationRef.label}` : ''} <small>stored in /inspection-samples — click one to compare</small></span>
          <div className="dic-lib-row">
            {stationSamples.map(d => (
              <button
                key={d.file} type="button"
                className={testSrc === `${libBase}${d.file}` ? 'is-on' : ''}
                onClick={() => pickSample(d)}
                title={d.expected.join(', ')}
              >
                <img src={`${libBase}${d.file}`} alt={d.label} />
                <span>{d.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {err && <div className="dic-err dic-err-row"><AlertTriangle size={14} /> {err}</div>}

      {busy && !result && <div className="dic-placeholder"><LoaderCircle size={20} className="spin" /> <span>Comparing images…</span></div>}

      {result && (
        <div className="dic-result">
          <div className="dic-stage">
            <div className="dic-tabs" role="tablist">
              {[['side', 'Side by side'], ['boxes', 'Defects marked'], ['heat', 'Difference heatmap'], ['wipe', 'Slider compare'], ['mark', 'Mark defects']].map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={view === k} className={`${view === k ? 'is-on' : ''} ${k === 'mark' ? 'is-mark' : ''}`} onClick={() => setView(k)}>
                  {k === 'mark' && <PencilLine size={13} />} {l}{k === 'mark' && marks.length ? ` (${marks.length})` : ''}
                </button>
              ))}
              {busy && <LoaderCircle size={14} className="spin dic-tabs-busy" />}
              <div className="dic-tune">
                <label title="How big a colour / brightness change counts as a defect">
                  <SlidersHorizontal size={13} />
                  <span>Sensitivity</span>
                  <select value={sensitivity} onChange={e => setSensitivity(Number(e.target.value))}>
                    <option value={35}>Low</option><option value={60}>Medium</option><option value={80}>High</option><option value={92}>Very high</option>
                  </select>
                </label>
                <label title="Spots smaller than this are ignored as dust or noise">
                  <Ruler size={13} />
                  <span>Min. size</span>
                  <select value={minSize} onChange={e => setMinSize(Number(e.target.value))}>
                    <option value={1}>Tiny</option><option value={4}>Small</option><option value={10}>Medium</option><option value={20}>Large</option>
                  </select>
                </label>
              </div>
            </div>

            {view === 'side' && (
              <div className="dic-side">
                <figure><img src={result.refUrl} alt="Standard part" /><figcaption>Standard Part</figcaption></figure>
                <figure>
                  <div className="dic-boxwrap">
                    <img src={result.annotatedUrl} alt="Inspected with defects marked" />
                    {focus && (() => { const r = result.regions.find(x => x.id === focus); if (!r) return null; return <i className="dic-focus" style={{ left: `${100 * (r.box.x - 6) / result.W}%`, top: `${100 * (r.box.y - 6) / result.H}%`, width: `${100 * (r.box.w + 12) / result.W}%`, height: `${100 * (r.box.h + 12) / result.H}%` }} />; })()}
                  </div>
                  <figcaption>Inspected Part · {result.regions.length} defect region{result.regions.length === 1 ? '' : 's'}</figcaption>
                </figure>
              </div>
            )}
            {view === 'boxes' && (
              <figure className="dic-single">
                <div className="dic-boxwrap">
                  <img src={result.annotatedUrl} alt="Inspected with defects marked" />
                  {focus && (() => { const r = result.regions.find(x => x.id === focus); if (!r) return null; return <i className="dic-focus" style={{ left: `${100 * (r.box.x - 6) / result.W}%`, top: `${100 * (r.box.y - 6) / result.H}%`, width: `${100 * (r.box.w + 12) / result.W}%`, height: `${100 * (r.box.h + 12) / result.H}%` }} />; })()}
                </div>
              </figure>
            )}
            {view === 'heat' && (
              <figure className="dic-single">
                <img src={result.heatmapUrl} alt="Difference heatmap" />
                <figcaption className="dic-heat-legend"><span>Same</span><i /><span>Very different</span></figcaption>
              </figure>
            )}
            {view === 'mark' && (
              <DicMarker
                imageUrl={result.testUrl} W={result.W} H={result.H}
                aiRegions={result.regions} marks={marks} setMarks={setMarks} fileName={testName}
              />
            )}
            {view === 'wipe' && (
              <figure className="dic-single">
                <div className="dic-wipe">
                  <img src={result.annotatedUrl} alt="Inspected" />
                  <img src={result.refUrl} alt="Reference" className="dic-wipe-top" style={{ clipPath: `inset(0 ${100 - wipe}% 0 0)` }} />
                  <i className="dic-wipe-bar" style={{ left: `${wipe}%` }} />
                  <span className="dic-wipe-tag is-l">Standard Part</span>
                  <span className="dic-wipe-tag is-r">Inspected Part</span>
                  <input type="range" min="0" max="100" value={wipe} onChange={e => setWipe(Number(e.target.value))} aria-label="Slide between reference and inspected" />
                </div>
              </figure>
            )}
          </div>

          <aside className="dic-summary">
            <div className={`dic-verdict is-${result.verdict.toLowerCase()}`}>
              <small title="Images are compared in your browser and are not uploaded. Use the same camera position and lighting for both images. Defect types are estimated from shape and brightness.">Comparison result ⓘ</small>
              <b>{result.verdict === 'PASS' ? 'No defects found' : result.verdict === 'FAIL' ? 'Defects found — reject' : 'Defects found — review'}</b>
              <span className="dic-verdict-badge">{result.verdict}</span>
            </div>
            <div className="dic-stats">
              <div><small>Similarity</small><b>{result.similarity.toFixed(1)}%</b></div>
              <div><small>Area changed</small><b>{result.changedPct.toFixed(2)}%</b></div>
              <div><small>Regions</small><b>{result.regions.length}</b></div>
              <div><small>Manual marks</small><b>{marks.length}</b></div>
            </div>
            {result.regions.length > 0 && (
              <div className="dic-sevrow">
                {counts.map(([s, n]) => (
                  <span key={s} style={{ '--c': sevColor[s] }}><i />{s.charAt(0) + s.slice(1).toLowerCase()} <b>{n}</b></span>
                ))}
              </div>
            )}
            <ul className={`dic-list ${agentReady ? 'is-agent' : ''}`}>
              {result.regions.slice(0, 8).map(r => (
                <li
                  key={r.id}
                  className={focus === r.id ? 'is-focus' : ''}
                  style={{ '--c': sevColor[r.severity] }}
                  onMouseEnter={() => setFocus(r.id)}
                  onMouseLeave={() => setFocus(null)}
                >
                  <span className="dic-id">{r.id}</span>
                  {r.cropTest && <img className="dic-thumb" src={r.cropTest} alt={`${r.id} close-up`} />}
                  <span className="dic-li-main">
                    <b>{r.type}</b>
                    <small>{r.where} · {r.box.w}×{r.box.h}px · {r.areaPct.toFixed(2)}% of image</small>
                  </span>
                  <span className="dic-sev">{r.severity}</span>
                </li>
              ))}
              {result.regions.length > 8 && <li className="dic-more">+{result.regions.length - 8} smaller regions</li>}
              {!result.regions.length && <li className="dic-more">The inspected image matches the reference at this sensitivity.</li>}
            </ul>
            <DicAgent
              result={result} marks={marks} machineName={machineName}
              partName={refId === 'custom' ? 'Custom part' : (library.references.find(r => r.id === refId) || {}).label}
              onReady={setAgentReady}
            />
            {result.regions.length > 0 && onRaiseDefect && (
              <button type="button" className="dic-raise" onClick={() => onRaiseDefect(result)}>
                <AlertTriangle size={14} /> Log defect for {machineName || 'this station'}
              </button>
            )}
            
          </aside>
        </div>
      )}
    </section>
  );
}

function FilterSelect({ id, label, icon: Icon, value, onChange, allValue, allLabel, options, searchable }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const ref = useRef(null);
  const searchRef = useRef(null);

  const items = useMemo(() => {
    const base = options.map(o => (typeof o === 'object' ? o : { value: o, label: o }));
    return [
      ...(allLabel != null ? [{ value: allValue, label: allLabel === 'All' ? `All ${label.toLowerCase()}s` : allLabel, isAll: true }] : []),
      ...base
    ];
  }, [options, allValue, allLabel, label]);
  const visible = items.filter(o => !o.hidden && (!q || String(o.label).toLowerCase().includes(q.toLowerCase())));
  const current = items.find(o => o.value === value);
  const isSet = value !== allValue;
  const shown = current ? (current.isAll ? 'All' : current.short || current.label) : 'All';

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    const i = visible.findIndex(o => o.value === value);
    setHi(i < 0 ? 0 : i);
    if (searchable) setTimeout(() => searchRef.current?.focus(), 0);
    return () => document.removeEventListener('mousedown', onDoc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pick = v => { onChange(v); setOpen(false); setQ(''); };
  const onKey = e => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setOpen(true); return; }
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(visible.length - 1, h + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(0, h - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (visible[hi]) pick(visible[hi].value); }
  };

  return (
    <div className={`qf-dd ${isSet ? 'is-set' : ''} ${open ? 'is-open' : ''}`} ref={ref} onKeyDown={onKey}>
      <button
        type="button" id={id} className="qf-dd-btn"
        aria-haspopup="listbox" aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        title={`${label}: ${current?.label || 'All'}`}
      >
        {Icon && <span className="qf-dd-ico"><Icon size={14} /></span>}
        <span className="qf-dd-text">
          <small>{label}</small>
          <b>{shown}</b>
        </span>
        {isSet && allLabel != null ? (
          <span
            role="button" tabIndex={-1} className="qf-dd-clear" aria-label={`Clear ${label}`}
            onClick={e => { e.stopPropagation(); pick(allValue); }}
          >
            <X size={12} />
          </span>
        ) : (
          <ChevronDown size={14} className="qf-dd-caret" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="qf-dd-menu" role="listbox" aria-labelledby={id}>
          {searchable && (
            <label className="qf-dd-search">
              <Search size={13} />
              <input
                ref={searchRef} value={q} placeholder={`Search ${label.toLowerCase()}s…`}
                onChange={e => { setQ(e.target.value); setHi(0); }}
              />
            </label>
          )}
          <ul>
            {visible.map((o, i) => {
              const sel = o.value === value;
              return (
                <li
                  key={o.value}
                  role="option" aria-selected={sel}
                  className={`${sel ? 'is-sel' : ''} ${i === hi ? 'is-hi' : ''} ${o.isAll ? 'is-all' : ''}`}
                  onMouseEnter={() => setHi(i)}
                  onMouseDown={e => { e.preventDefault(); pick(o.value); }}
                >
                  <span className="qf-dd-opt">
                    <span>{o.label}</span>
                    {o.hint && <small>{o.hint}</small>}
                  </span>
                  {sel && <Check size={14} className="qf-dd-check" />}
                </li>
              );
            })}
            {!visible.length && <li className="qf-dd-empty">No matches</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

function FilterBar({
  filterOpts, datePreset, setDatePreset, startDate, setStartDate, endDate, setEndDate,
  shifts, setShifts, toggleShift, lineId, setLineId, machineId, setMachineId, productId, setProductId, plantId, setPlantId,
  onPreset, onReset, extra
}) {
  const activePeriod = datePreset === 'all_30' ? '30d' : datePreset;
  const isCustom = activePeriod === 'custom';
  const allShifts = shifts.length === ALL_SHIFTS.length;
  const lines = filterOpts?.lines?.length ? filterOpts.lines : ['FAL-L1', 'FAL-L2', 'SMT-L1', 'SMT-L2'];
  const isFiltered = activePeriod !== '30d' || !allShifts || lineId !== 'All lines' || machineId !== 'All machines' || productId !== 'All products' || plantId !== 'All plants';


  return (
    <div className="qf" role="toolbar" aria-label="Quality data filters">
      <div className="qf-group">
        <FilterSelect
          id="qf-period" label="Period" icon={Clock} value={activePeriod} allValue="30d"
          onChange={code => {
            const p = PERIOD_OPTIONS.find(x => x.code === code);
            if (!p) return;
            if (p.code === 'custom') setDatePreset('custom'); else onPreset(p.preset);
          }}
          options={PERIOD_OPTIONS.map(p => ({ value: p.code, label: p.title, short: p.code === 'custom' ? 'Custom' : p.title.replace('Last ', '') }))}
        />

        {isCustom ? (
          <div className="qf-dates">
            <Calendar size={13} aria-hidden="true" />
            <input
              type="date"
              aria-label="Start date"
              value={startDate}
              min={filterOpts?.min_date || undefined}
              max={endDate || undefined}
              onChange={e => setStartDate(e.target.value)}
            />
            <ArrowRight size={12} aria-hidden="true" />
            <input
              type="date"
              aria-label="End date"
              value={endDate}
              min={startDate || undefined}
              max={filterOpts?.max_date || undefined}
              onChange={e => setEndDate(e.target.value)}
            />
          </div>
        ) : (
          <button
            type="button"
            className="qf-daterange"
            onClick={() => setDatePreset('custom')}
            title="Change date range"
          >
            <Calendar size={13} aria-hidden="true" />
            {fmtDay(startDate)} – {fmtDay(endDate)}
          </button>
        )}
      </div>

      <span className="qf-divider" aria-hidden="true" />

      <div className="qf-group">
        <FilterSelect
          id="qf-shift" label="Shift" icon={Users} allValue="all" allLabel="All"
          value={allShifts ? 'all' : shifts.length === 1 ? shifts[0] : 'multi'}
          onChange={v => (v === 'all' ? setShifts(ALL_SHIFTS) : setShifts([v]))}
          options={[
            ...SHIFT_OPTIONS.map(s => ({ value: s.id, label: s.id, hint: SHIFT_HINTS[s.id] })),
            { value: 'multi', label: 'Multiple', hidden: true }
          ]}
        />
        <FilterSelect
          id="qf-plant" label="Plant" icon={Factory} value={plantId} onChange={setPlantId}
          allValue="All plants" allLabel="All" options={filterOpts?.plants || ['IN-KA-01', 'IN-TN-01']}
        />
        <FilterSelect
          id="qf-line" label="Line" icon={Workflow} value={lineId} onChange={setLineId}
          allValue="All lines" allLabel="All" options={lines}
        />
        <FilterSelect
          id="qf-machine" label="Machine" icon={Cpu} value={machineId} onChange={setMachineId}
          allValue="All machines" allLabel="All" options={filterOpts?.machines || []} searchable
        />
        <FilterSelect
          id="qf-product" label="Product" icon={Package} value={productId} onChange={setProductId}
          allValue="All products" allLabel="All" options={filterOpts?.products || []}
        />
      </div>

      {isFiltered && (
        <button type="button" className="qf-reset" onClick={onReset} title="Reset all filters">
          <RotateCcw size={13} /> Reset
        </button>
      )}
      {extra}
    </div>
  );
}

/* ==========================================================================
   QUALITY OVERVIEW HELPERS
   ========================================================================== */
/* ==========================================================================
   ROOT-CAUSE ADVISOR — live 5M evidence + agent suggestions per category
   ========================================================================== */
const RCA_META = {
  MANPOWER: { label: 'Manpower', icon: Users, hint: 'Operator skill, training, fatigue, inspector judgement' },
  MACHINE: { label: 'Machine', icon: Wrench, hint: 'Equipment wear, maintenance, calibration, capability' },
  MATERIAL: { label: 'Material', icon: Package, hint: 'Supplier quality, component lots, storage' },
  METHOD: { label: 'Method', icon: ListChecks, hint: 'SOPs, process parameters, work sequence' },
  ENVIRONMENT: { label: 'Environment', icon: Thermometer, hint: 'Temperature, humidity, ESD, contamination' }
};
const RCA_REFRESH_MS = 30000;

function RootCauseAdvisor({ defects, defect, setDefect, onAskAgent }) {
  const [adv, setAdv] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(null);   // category picked by the user; agent runs on click
  const [live, setLive] = useState(true);
  const [runs, setRuns] = useState({});         // `${defect}|${cat}` -> { loading, data, error }
  const [flash, setFlash] = useState(false);
  const prevTotal = useRef(null);
  const inFlight = useRef(new Set());

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const r = await fetch(`${API}/rootcause/advisor${defect ? `?defect_code=${encodeURIComponent(defect)}` : ''}`);
      const j = await r.json();
      if (!r.ok) throw Error(j.detail || 'Request failed');
      if (prevTotal.current != null && j.total_ncrs !== prevTotal.current) {
        setFlash(true);
        setTimeout(() => setFlash(false), 1600);
      }
      prevTotal.current = j.total_ncrs;
      setAdv(j);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [defect]);

  useEffect(() => { prevTotal.current = null; load(); }, [load]);
  useEffect(() => {
    if (!live) return undefined;
    const iv = setInterval(() => load(true), RCA_REFRESH_MS);
    return () => clearInterval(iv);
  }, [live, load]);

  const runAgent = useCallback(async (cat, force = false) => {
    const key = `${defect}|${cat}`;
    if (inFlight.current.has(key)) return;
    if (!force && runs[key]?.data) return;
    inFlight.current.add(key);
    setRuns(s => ({ ...s, [key]: { ...(s[key] || {}), loading: true, error: '' } }));
    try {
      const r = await fetch(`${API}/rootcause/advisor/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defect_code: defect || null, category: cat })
      });
      const j = await r.json();
      if (!r.ok) throw Error(j.detail || 'Request failed');
      setRuns(s => ({ ...s, [key]: { loading: false, data: j } }));
    } catch (e) {
      setRuns(s => ({ ...s, [key]: { ...(s[key] || {}), loading: false, error: e.message } }));
    } finally {
      inFlight.current.delete(key);
    }
  }, [defect, runs]);

  // Clicking a tile (or changing the defect while a tile is selected) runs the agent automatically.
  useEffect(() => {
    if (active) runAgent(active);
  }, [active, defect]); // eslint-disable-line react-hooks/exhaustive-deps

  const cats = adv?.categories || [];
  const meta = active ? RCA_META[active] : null;
  const run = active ? runs[`${defect}|${active}`] : null;
  const res = run?.data;
  const scopeName = adv?.defect_name || 'all defects';
  const updated = adv?.generated_at ? new Date(adv.generated_at).toLocaleTimeString() : '—';

  return (
    <section className="qo-card rca">
      <header className="qo-card-head rca-head">
        <div>
          <h2>Root-cause advisor · 5M analysis</h2>
          <p>Click a category — the AI agent analyses the live NCR/CAPA data and lists the major issues and the steps to take</p>
        </div>
        <div className="rca-controls">
          <label className="rca-select">
            <select value={defect} onChange={e => setDefect(e.target.value)} aria-label="Defect scope">
              <option value="">All defects</option>
              {(defects || []).map(x => (
                <option key={x.defect_code || x.defect} value={x.defect_code}>{x.defect}{x.defect_code ? ` (${x.defect_code})` : ''}</option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <button type="button" className={`rca-live ${live ? 'is-on' : ''}`} onClick={() => setLive(v => !v)} aria-pressed={live} title={live ? 'Pause live refresh' : 'Resume live refresh'}>
            <i /> {live ? 'Live' : 'Paused'}
          </button>
          <button type="button" className="rca-icon-btn" onClick={() => load()} title="Refresh now" aria-label="Refresh now">
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
          </button>
        </div>
      </header>

      <div className={`rca-status ${flash ? 'is-flash' : ''}`}>
        <span><b>{fmt(adv?.total_ncrs)}</b> NCRs in scope · {scopeName}</span>
        <span>Updated {updated}{live ? ` · refreshes every ${RCA_REFRESH_MS / 1000}s` : ''}</span>
      </div>

      {error && <div className="rca-error"><AlertTriangle size={14} /> {error}</div>}
      {!adv && !error && <div className="rca-loading"><LoaderCircle size={16} className="spin" /> Loading root-cause evidence…</div>}

      {adv && (
        <div className="rca-tiles" role="tablist" aria-label="Root-cause categories">
          {cats.map(c => {
            const m = RCA_META[c.category] || { label: c.category, icon: Activity };
            const Icon = m.icon;
            const isActive = active === c.category;
            const TrendIcon = c.trend > 0 ? TrendingUp : c.trend < 0 ? TrendingDown : Minus;
            const busy = runs[`${defect}|${c.category}`]?.loading;
            return (
              <button
                key={c.category}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`rca-tile is-${c.risk_level.toLowerCase()} ${isActive ? 'is-active' : ''}`}
                onClick={() => setActive(c.category)}
                title={`Run the AI agent on ${m.label.toLowerCase()} root causes`}
              >
                <span className="rca-tile-top">
                  <span className="rca-tile-icon">{busy ? <LoaderCircle size={15} className="spin" /> : <Icon size={15} />}</span>
                  <span className={`rca-risk is-${c.risk_level.toLowerCase()}`}>{c.risk_level}</span>
                </span>
                <span className="rca-tile-name">{m.label}</span>
                <span className="rca-tile-val"><b>{fmt(c.ncr_count)}</b> NCRs · {c.share_pct}%</span>
                <span className="rca-tile-bar"><i style={{ width: `${c.share_pct}%` }} /></span>
                <span className="rca-tile-foot">
                  <span>{fmt(c.open_count)} open</span>
                  <span className={`rca-trend ${c.trend > 0 ? 'is-up' : c.trend < 0 ? 'is-down' : ''}`} title="NCRs in the last 24 h vs the 24 h before">
                    <TrendIcon size={12} /> {c.last_24h} / 24h
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {adv && !active && (
        <div className="rca-empty">
          <span className="rca-tile-icon is-ai"><Sparkles size={16} /></span>
          <div>
            <b>Select a root-cause category to run the agent</b>
            <small>The agent reads the live NCR/CAPA evidence for that category and tells you the major issues and the steps to take.</small>
          </div>
        </div>
      )}

      {adv && active && (
        <div className="rca-agent">
          <header className="rca-agent-head">
            <div className="rca-sec-title">
              <span className="rca-tile-icon is-ai"><Sparkles size={15} /></span>
              <div>
                <b>AI agent · {meta?.label} analysis</b>
                <small>
                  {run?.loading ? 'Analysing live evidence…'
                    : res ? `${res.source === 'ai' ? 'Generated by AI' : 'Rule-based analysis'} · ${scopeName}${res.generated_at ? ` · ${new Date(res.generated_at).toLocaleTimeString()}` : ''}`
                      : 'Ready'}
                </small>
              </div>
            </div>
            <div className="rca-agent-actions">
              <button type="button" className="rca-icon-btn rca-rerun" onClick={() => runAgent(active, true)} disabled={run?.loading} title="Run the agent again on the latest data">
                <RotateCcw size={14} /> <span>Re-run</span>
              </button>
              {onAskAgent && <button
                type="button"
                className="qo-link"
                onClick={() => onAskAgent(`Investigate ${meta?.label.toLowerCase()} root causes for ${scopeName}: which stations, lines and recent NCRs drive it, and what should we do to reduce the defect?`)}
              >
                Ask quality agent <ArrowRight size={14} />
              </button>}
            </div>
          </header>

          {run?.loading && !res && (
            <div className="rca-thinking">
              <LoaderCircle size={18} className="spin" />
              <div>
                <b>Agent is analysing {meta?.label.toLowerCase()} root causes…</b>
                <small>Reading NCRs, CAPA status, stations, lines{active === 'MATERIAL' ? ', suppliers and lots' : active === 'MANPOWER' ? ' and inspectors' : ''}. This takes about 15 seconds.</small>
              </div>
            </div>
          )}

          {run?.error && <div className="rca-error"><AlertTriangle size={14} /> {run.error}</div>}

          {res && (
            <div className={`rca-result ${run?.loading ? 'is-stale' : ''}`}>
              {res.summary && <p className="rca-summary">{res.summary}</p>}
              {res.note && <p className="rca-ai-note">{res.note}</p>}

              {(() => {
                const issues = (res.issues || []).slice(0, 3).map(x => (typeof x === 'string' ? { title: null, detail: x } : x));
                const steps = (res.steps || res.suggestions || []).slice(0, 3);
                if (!issues.length && !steps.length) return <Empty text="No issues found for this category." />;
                return (
                  <div className="rca-cards">
                    <h3 className="rca-row-title is-issue"><AlertTriangle size={15} /> Major issues</h3>
                    {[0, 1, 2].map(i => {
                      const it = issues[i];
                      return it ? (
                        <article key={`i${i}`} className="rca-card is-issue">
                          <header><span className="rca-card-num">{i + 1}</span><b>{it.title || `Issue ${i + 1}`}</b></header>
                          <p>{it.detail}</p>
                        </article>
                      ) : <div key={`i${i}`} className="rca-card is-blank" aria-hidden="true" />;
                    })}

                    <h3 className="rca-row-title is-fix"><CheckCircle2 size={15} /> Solutions to reduce the defect</h3>
                    {[0, 1, 2].map(i => {
                      const s = steps[i];
                      if (!s) return <div key={`s${i}`} className="rca-card is-blank" aria-hidden="true" />;
                      const pr = String(s.priority || 'MEDIUM').toLowerCase();
                      return (
                        <article key={`s${i}`} className={`rca-card is-fix is-${pr}`}>
                          <header>
                            <span className="rca-card-num">{i + 1}</span>
                            <b>{s.title}</b>
                            <span className={`rca-pri is-${pr}`}>{s.priority}</span>
                          </header>
                          <p>{s.detail}</p>
                          {s.owner && <footer className="rca-owner"><User size={12} /> {s.owner}</footer>}
                        </article>
                      );
                    })}
                  </div>
                );
              })()}
              <p className="rca-disclaimer">Advisory only — recorded categories come from NCR/CAPA records and are not verified causes. Authorised quality staff own disposition and CAPA decisions.</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function QoSpark({ values, color, label }) {
  const pts = (values || []).filter(v => Number.isFinite(v));
  if (pts.length < 2) return null;
  const w = 96;
  const h = 30;
  const max = Math.max(...pts);
  const min = Math.min(...pts);
  const span = max - min || 1;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${line} L${w} ${h} L0 ${h} Z`;
  const [lx, ly] = xy[xy.length - 1];
  return (
    <svg className="qo-spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={`${label} trend`}>
      <path d={area} fill={color} opacity="0.14" />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r="3" fill={color} stroke="var(--panel)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function QoTrendTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload || {};
  const inspected = Number(row.inspected || 0);
  const rejected = Number(row.rejected || 0);
  const rate = inspected ? (100 * rejected) / inspected : 0;
  return (
    <div className="qo-tip">
      <div className="qo-tip-title">{label}</div>
      <div className="qo-tip-row"><i style={{ background: '#7030b1' }} />Inspected<b>{fmt(inspected)}</b></div>
      <div className="qo-tip-row"><i style={{ background: '#df5264' }} />Rejected<b>{fmt(rejected)}</b></div>
      <div className="qo-tip-row qo-tip-row--muted">Rejection rate<b>{pct(rate)}</b></div>
    </div>
  );
}


/* ==========================================================================
   TABLE PAGINATION (shared by Inspection results and NCR & CAPA)
   ========================================================================== */
function Pager({ page, pageCount, total, pageSize, onPage, onPageSize, sizes = [10, 25, 50, 100] }) {
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, total);
  const go = p => onPage(Math.min(pageCount, Math.max(1, p)));

  // Compact page list, e.g. 1 … 4 5 6 … 20
  const pages = [];
  for (let p = 1; p <= pageCount; p++) {
    if (p === 1 || p === pageCount || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }

  return (
    <footer className="ir-pager">
      <div className="ir-pager-info">
        Showing <b>{fmt(from)}–{fmt(to)}</b> of <b>{fmt(total)}</b>
        <label className="ir-size">
          Rows per page
          <select value={pageSize} onChange={e => onPageSize(Number(e.target.value))}>
            {sizes.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>
      <nav className="ir-pages" aria-label="Pagination">
        <button type="button" className="ir-page" onClick={() => go(page - 1)} disabled={page === 1} aria-label="Previous page">
          <ChevronRight size={14} style={{ transform: 'rotate(180deg)' }} />
        </button>
        {pages.map((p, i) => (p === '…'
          ? <span key={`gap-${i}`} className="ir-gap">…</span>
          : (
            <button
              key={p}
              type="button"
              className={`ir-page ${p === page ? 'is-active' : ''}`}
              onClick={() => go(p)}
              aria-current={p === page ? 'page' : undefined}
            >
              {p}
            </button>
          )))}
        <button type="button" className="ir-page" onClick={() => go(page + 1)} disabled={page === pageCount} aria-label="Next page">
          <ChevronRight size={14} />
        </button>
      </nav>
    </footer>
  );
}


/* ==========================================================================
   LIGHTWEIGHT MARKDOWN RENDERER (agent answers)
   Builds React elements only — no HTML injection. Supports headings, bold,
   *italic*, inline code, ordered/unordered lists, tables, rules and paragraphs.
   ========================================================================== */
function mdInline(text, keyBase = 'i') {
  const out = [];
  // Only * based emphasis: underscores appear inside codes like REWORK_INVENTORY
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;
  let last = 0;
  let m;
  let n = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const k = `${keyBase}-${n++}`;
    if (tok.startsWith('**')) out.push(<strong key={k}>{mdInline(tok.slice(2, -2), k)}</strong>);
    else if (tok.startsWith('`')) out.push(<code key={k}>{tok.slice(1, -1)}</code>);
    else out.push(<em key={k}>{mdInline(tok.slice(1, -1), k)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function MarkdownText({ text }) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  const isTableRow = l => /^\s*\|.*\|\s*$/.test(l);
  const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) { i++; continue; }

    // Heading
    const h = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = Math.min(h[1].length, 3);
      const Tag = `h${level + 2}`; // # -> h3, ## -> h4, ### -> h5
      blocks.push(<Tag key={`h${i}`} className={`md-h md-h${level}`}>{mdInline(h[2], `h${i}`)}</Tag>);
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr${i}`} className="md-hr" />);
      i++;
      continue;
    }

    // Table
    if (isTableRow(line) && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      const head = cells(line);
      const rows = [];
      i += 2;
      while (i < lines.length && isTableRow(lines[i])) { rows.push(cells(lines[i])); i++; }
      blocks.push(
        <div className="md-table-wrap" key={`t${i}`}>
          <table className="md-table">
            <thead><tr>{head.map((c, j) => <th key={j}>{mdInline(c, `th${i}-${j}`)}</th>)}</tr></thead>
            <tbody>{rows.map((r, ri) => <tr key={ri}>{r.map((c, j) => <td key={j}>{mdInline(c, `td${i}-${ri}-${j}`)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
      continue;
    }

    // Lists (consecutive items of the same kind)
    const ul = /^\s*[-*•]\s+(.*)$/;
    const ol = /^\s*(\d+)[.)]\s+(.*)$/;
    if (ul.test(line) || ol.test(line)) {
      const ordered = ol.test(line);
      const start = ordered ? Number(line.match(ol)[1]) : undefined;
      const items = [];
      while (i < lines.length && (ordered ? ol.test(lines[i]) : ul.test(lines[i]))) {
        const raw = lines[i];
        const indent = raw.match(/^\s*/)[0].length >= 2;
        const content = ordered ? raw.match(ol)[2] : raw.match(ul)[1];
        items.push(<li key={i} className={indent ? 'md-indent' : undefined}>{mdInline(content, `li${i}`)}</li>);
        i++;
      }
      blocks.push(ordered
        ? <ol key={`ol${i}`} className="md-list" start={start} style={{ counterReset: `md-ol ${(start || 1) - 1}` }}>{items}</ol>
        : <ul key={`ul${i}`} className="md-list">{items}</ul>);
      continue;
    }

    // Paragraph (merge following plain lines)
    const para = [trimmed];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*[-*•]\s|\s*\d+[.)]\s|\s*\|)/.test(lines[i]) && !/^(-{3,}|\*{3,})$/.test(lines[i].trim())) {
      para.push(lines[i].trim());
      i++;
    }
    const joined = para.join(' ');
    const callout = /^\*\*(caveat|note|warning|important)\b/i.test(joined);
    blocks.push(<p key={`p${i}`} className={callout ? 'md-callout' : undefined}>{mdInline(joined, `p${i}`)}</p>);
  }

  return <div className="md">{blocks}</div>;
}


export default App;

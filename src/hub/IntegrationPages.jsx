// External department integrations served by Maintenance Agent and Quality Agent (no extra internal agents).
// These panels live inside the Maintenance Agent / Quality Agent pages: supplier quality (to Procurement), underperforming machines
// (to the Master), production impact per machine (to Production), filtered complaint status (to Sales) and the
// integration contracts with the outbound event feed (Settings).
import { useEffect, useState } from 'react';
import { Badge, Panel, Table } from '../QualityIntelligence.jsx';
import { DecisionBar, Loading, Risk, Simulated, State, Status, agentName, fmt, useAction, useHub, useResource } from './common.jsx';

const pct = value => (value === null || value === undefined ? '—' : `${Number(value).toFixed(1)}%`);

// ------------------------------------------------------------------------------------------- Quality Agent -> Procurement
export function SupplierQuality() {
  const { can } = useHub();
  const act = useAction();
  const data = useResource('/integrations/procurement/suppliers');
  const [selected, setSelected] = useState(null);
  return <Loading resource={data} label="Loading supplier quality…">{d => <>
    <Panel title="Supplier incoming inspection (IQC), last 28 days"
      sub={`Quality Agent material and supplier quality analysis, shared with Procurement. ${d.note} Review threshold ${d.threshold_pct}% with at least ${d.min_inspected} parts inspected.`}>
      <Table columns={['Supplier', 'Lots', 'Inspected', 'Rejected', 'Rejection %', 'vs threshold']}
        rows={(d.statistics?.supplier_iqc || []).map(s => ({ id: s.name, cells: [s.name, s.lots, fmt.num(s.inspected), fmt.num(s.rejected),
          pct(s.rejection_pct), s.rejection_pct >= d.threshold_pct && s.inspected >= d.min_inspected
            ? <Badge tone="warning">Above</Badge> : <Badge tone="success">Below</Badge>] }))}
        empty={d.statistics ? 'No IQC lots in the period.' : 'Quality Agent quality store not connected.'} />
    </Panel>
    <Panel title="Supplier review recommendations" sub="Raised by Quality Agent and sent to Procurement (event quality.supplier.flagged + notification). A buyer reviews; suppliers and POs are changed only in ERP.">
      <Table columns={['Raised', 'Supplier', 'Period', 'Lots', 'Rejection %', 'Threshold', 'Status', '']}
        rows={d.flags.map(f => ({ id: f.id, cells: [fmt.time(f.created_at), f.supplier, `${f.period_from} → ${f.period_to}`, f.lots,
          pct(f.rejection_pct), pct(f.threshold_pct), <span><Status value={f.status} />{f.reviewed_by && <small> · {f.reviewed_by}</small>}<Simulated on={f.is_simulated} /></span>,
          f.status !== 'Reviewed' && can('supplier.review') ? <button className="ag07-button" onClick={() => setSelected(f)}>Mark reviewed</button> : null] }))}
        empty="No supplier is above the review threshold." />
      {selected && <div className="hub-actions-panel">
        <strong>Review {selected.supplier}</strong>
        <DecisionBar placeholder="Buyer note (required)" actions={[
          { label: 'Mark reviewed', primary: true, needsNote: true,
            run: note => act(`/integrations/procurement/suppliers/flags/${selected.id}/review`, { note }, 'Marked reviewed', () => { setSelected(null); data.reload(); }) },
          { label: 'Cancel', run: () => setSelected(null) }]} />
      </div>}
    </Panel>
  </>}</Loading>;
}

// ------------------------------------------------------------------------------------------- Maintenance Agent -> Master
export function UnderperformingMachines({ openMachine }) {
  const under = useResource('/master/underperforming');
  return <Loading resource={under} label="Loading underperforming machines…">{u => <Panel title="Underperforming machines (UAT-MN-05)"
    sub={`Answer to the external Master's query (GET /master/underperforming), from ${u.source}. Criteria: utilisation < ${u.criteria.utilisation_floor_pct}%, cycle deviation ≥ ${u.criteria.cycle_deviation_pct}%, unplanned downtime ≥ ${u.criteria.downtime_hours_7d} h in 7 days, Maintenance Agent risk High/Critical, or DOWN.`}>
    <Table columns={['Machine', 'State', 'Utilisation', 'Cycle vs std', 'Downtime 7 d', 'Maintenance Agent risk', 'Open tickets', 'Why', 'Data missing']}
      rows={u.machines.map(m => ({ id: m.machine_id, cells: [
        <button className="ag07-button" onClick={() => openMachine?.(m.machine_id)}>{m.machine_id}{m.critical ? ' ★' : ''}</button>,
        <State value={m.state} />, pct(m.utilisation_pct),
        m.cycle_deviation_pct === null ? '—' : `${m.cycle_deviation_pct > 0 ? '+' : ''}${m.cycle_deviation_pct.toFixed(0)}%`,
        `${m.unplanned_downtime_h_7d} h`, <Risk level={m.risk_level} score={m.risk_score} />, m.open_tickets.join(', ') || '—',
        m.reasons.join('; '), m.data_missing.join(', ') || '—'] }))}
      empty="No machine meets an underperformance criterion." />
  </Panel>}</Loading>;
}

// ------------------------------------------------------------------------------------------- Maintenance Agent -> Production
export function ProductionImpactQuery() {
  const { send } = useHub();
  const machines = useResource('/maintenance/machines', { live: false });
  const [machine, setMachine] = useState('');
  const [report, setReport] = useState(null);
  const [state, setState] = useState({ loading: false, error: '' });
  useEffect(() => {
    if (!machine && machines.data?.length) setMachine(machines.data[0].id);
  }, [machine, machines.data]);
  const ask = async () => {
    setState({ loading: true, error: '' });
    try { setReport(await send(`/integrations/production/impact/${encodeURIComponent(machine)}`)); setState({ loading: false, error: '' }); }
    catch (error) { setState({ loading: false, error: error.message }); }
  };
  return <Panel title="Which work orders depend on a machine?"
    sub="Answered directly by Maintenance Agent for Production (GET /integrations/production/impact/{machine}). Repair estimate only from CMMS; nothing is rescheduled.">
    <div className="ag07-filter-row">
      <select aria-label="Machine" value={machine} onChange={e => setMachine(e.target.value)}>
        {(machines.data || []).map(m => <option key={m.id} value={m.id}>{m.id}</option>)}
      </select>
      <button className="ag07-primary" disabled={!machine || state.loading} onClick={ask}>{state.loading ? 'Checking…' : 'Check impact'}</button>
    </div>
    {state.error && <p className="ag07-error" role="alert">{state.error}</p>}
    {report && <>
      <dl className="ag07-detail-grid">
        <div><dt>Machine</dt><dd>{report.machine_id} · <State value={report.state} /></dd></div>
        <div><dt>Available</dt><dd>{report.availability.available ? 'Yes' : 'No'} — {report.availability.reason}</dd></div>
        <div><dt>Repair estimate</dt><dd>{report.estimated_repair_minutes !== null ? `${report.estimated_repair_minutes} min (CMMS)` : report.estimated_repair_source}</dd></div>
        <div><dt>Known downtime today</dt><dd>{report.known_downtime_minutes} min</dd></div>
      </dl>
      <Table columns={['Work order', 'Product', 'Quantity', 'Due', 'Customer order']} rows={report.affected_work_orders.map(w => ({
        id: w.work_order_id, cells: [w.work_order_id, w.product_id, fmt.num(w.quantity), fmt.time(w.due_date), w.customer_order] }))}
        empty="No work orders depend on this machine." />
    </>}
  </Panel>;
}

// ------------------------------------------------------------------------------------------- Quality Agent -> Sales
export function SalesComplaintStatus() {
  const rows = useResource('/integrations/sales/complaints');
  return <Panel title="Complaint status shared with Sales"
    sub="Filtered view that Quality Agent sends to Sales: no defect details, causes, CAPA or supplier names. Customers are never contacted by the hub.">
    <Loading resource={rows} label="Loading complaint status…">{list => <Table columns={['Ticket', 'Channel', 'Product', 'Batch', 'Status', 'Received']}
      rows={list.map(c => ({ id: c.ticket_id, cells: [c.ticket_id, c.channel, c.product_id || '—',
        c.batch_id || (c.needs_product_match ? 'Product match needed' : 'Not identified'),
        <span><Status value={c.status} /><Simulated on={c.is_simulated} /></span>, fmt.time(c.received_at)] }))}
      empty="No complaint tickets." />}</Loading>
  </Panel>;
}

// ------------------------------------------------------------------------------------------- Settings > Integrations
export function IntegrationsPanel() {
  const contracts = useResource('/integrations', { live: false });
  const events = useResource('/integrations/events?limit=1000');
  return <>
    <Loading resource={contracts} label="Loading integration contracts…">{c => <Panel title="External department integrations" sub={c.note}>
      <Table columns={['Department', 'From', 'Information shared', 'Events', 'Endpoint']}
        rows={c.contracts.map((x, i) => ({ id: i, cells: [x.department, <code>{x.from}</code>, x.information,
          <small>{x.events.join(', ')}</small>, <code>{x.endpoint}</code>] }))} />
      <small style={{ marginTop: 8 }}>Event feed for external systems: <code>{c.event_feed}</code></small>
    </Panel>}</Loading>
    <Loading resource={events} label="Loading outbound events…">{e => <Panel title="Latest outbound events" sub="Persistent Maintenance Agent / Quality Agent events with dedupe keys and correlation ids, as external systems read them">
      <Table columns={['Time', 'Event', 'From', 'Machine / batch', 'Correlation', 'Status']}
        rows={[...e.events].reverse().slice(0, 40).map(ev => ({ id: ev.id, cells: [fmt.time(ev.created_at), <code>{ev.type}</code>, agentName(ev.source_agent),
          ev.machine_id || ev.batch_id || '—', <small>{ev.correlation_id?.slice(0, 12)}</small>, <Status value={ev.status} />] }))}
        empty="No events yet." />
    </Panel>}</Loading>
  </>;
}

import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { HorizontalMoney, MoneyBars, ShareDonut } from "../../components/Charts";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { inr, prettyDate } from "../../data/platform";
import { BILLING_MONEY, BILLING_MONTHS, OUTSTANDING_CLIENTS, billingContracts, billingMilestones, creditNotes } from "../../data/workspace";
import { usePlatform } from "../../platform";

const TABS = ["Invoices", "Payment Milestones", "Client Payments", "Contracts & Agreements", "Credit Notes", "Billing Reports"];
const VIEW_TAB = {
  Invoices: "Invoices",
  "Payment Milestones": "Payment Milestones",
  "Contracts & Agreements": "Contracts & Agreements",
  "Billing Reports": "Billing Reports",
};
const empty = { client: "", project: "", amount: "", issued: "", due: "", description: "" };

function invoiceStatus(status) {
  if (status === "Paid" || status === "Active" || status === "Adjusted") return "status status-read";
  if (status === "Pending") return "status status-planning";
  if (status === "Overdue" || status === "Open") return "status status-unread";
  return "status status-pending";
}

export default function TenantBilling() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addClientInvoice, updateWorkProject } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState("Invoices");
  const [query, setQuery] = useState("");
  const [client, setClient] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState("inv-1");
  const [detailTab, setDetailTab] = useState("Payment History");
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [form, setForm] = useState(empty);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);
  useEffect(() => {
    const next = VIEW_TAB[params.get("view")];
    if (next) setTab(next);
  }, [params]);

  const project = projects.find((item) => item.id === projectId) || projects[0] || null;
  const invoices = state.clientInvoices || [];
  const receipts = (state.clientPayments || []).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totals = {
    invoiced: invoices.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    received: receipts,
    outstanding: invoices.reduce((sum, item) => sum + Number(item.balance || 0), 0),
    overdue: invoices.filter((item) => item.status === "Overdue").reduce((sum, item) => sum + Number(item.balance || item.amount || 0), 0),
  };
  const counts = {
    paid: invoices.filter((item) => item.status === "Paid").length,
    partial: invoices.filter((item) => item.status === "Partially Paid").length,
    pending: invoices.filter((item) => item.status === "Pending").length,
    overdue: invoices.filter((item) => item.status === "Overdue").length,
  };
  const clients = useMemo(() => [...new Set(invoices.map((item) => item.client))], [invoices]);
  const projectNames = useMemo(() => [...new Set(invoices.map((item) => item.project))], [invoices]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((item) => `${item.code} ${item.client} ${item.project}`.toLowerCase().includes(q)
      && (client === "all" || item.client === client)
      && (projectFilter === "all" || item.project === projectFilter)
      && (status === "all" || item.status === status));
  }, [client, invoices, projectFilter, query, status]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = invoices.find((item) => item.id === selectedId) || invoices[0] || null;
  useEffect(() => { setPage(1); }, [query, client, projectFilter, status, pageSize]);

  function exportRows() {
    const lines = ["invoice,client,project,issued,due,amount,received,status", ...rows.map((item) => [item.code, item.client, item.project, item.issued, item.due, item.amount, item.received, item.status].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "invoices.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function submit(event) {
    event.preventDefault();
    const id = `inv-${Date.now()}`;
    addClientInvoice({ ...form, id });
    setSelectedId(id);
    setForm(empty);
    setCreating(false);
    setTab("Invoices");
    setNote(`Invoice created for ${form.client}.`);
  }

  if (!project) return <section className="page"><h1>Client Billing</h1><p className="empty">Add a project before raising invoices.</p></section>;

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Client Billing</h1>
          <p>Create invoices, manage payment milestones, track client payments, and monitor outstanding balances</p>
        </div>
        <div className="row-actions">
          <label className="project-pick">
            <select aria-label="Project" value={project.id} onChange={(event) => setProjectId(event.target.value)}>
              {projects.map((item) => <option key={item.id} value={item.id}>{item.name} {item.code}</option>)}
            </select>
            <select aria-label="Project status" value={project.status} onChange={(event) => updateWorkProject(project.id, { status: event.target.value })}>
              {["Active", "On Hold", "Planning", "Completed"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <button type="button" className="primary" onClick={() => setCreating(true)}>+ Create Invoice</button>
          <button type="button" className="ghost" onClick={() => { addClientInvoice({ ...empty, id: `inv-${Date.now()}`, client: project.client || "", project: project.name, amount: "", description: "" }); setNote(`Invoice started for ${project.name}.`); setTab("Invoices"); setCreating(true); }}>Generate Billing</button>
          <button type="button" className="ghost" onClick={exportRows}>Export</button>
        </div>
      </header>
      <section className="stat-grid">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="doc" /></span><div><p>Total Invoiced</p><strong>{inr(totals.invoiced)}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="card" /></span><div><p>Received Payments</p><strong>{inr(totals.received)}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="rupee" /></span><div><p>Outstanding Amount</p><strong>{inr(totals.outstanding)}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="rupee" /></span><div><p>Overdue Amount</p><strong>{inr(totals.overdue)}</strong></div></div></article>
      </section>
      <div className="section-tabs">{TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
      {note ? <p className="banner">{note}</p> : null}

      {tab === "Invoices" ? (
        <>
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search invoices by number, client, project..." />
            <select aria-label="All Clients" value={client} onChange={(event) => setClient(event.target.value)}><option value="all">All Clients</option>{clients.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Projects" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">All Projects</option>{projectNames.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All Status</option>{["Paid", "Partially Paid", "Pending", "Overdue"].map((item) => <option key={item}>{item}</option>)}</select>
            <span className="chip">Live</span>
            <button type="button" className="ghost" onClick={() => { setQuery(""); setClient("all"); setProjectFilter("all"); setStatus("all"); }}>Filter</button>
            <button type="button" className="ghost" onClick={exportRows}>Export</button>
          </div>
          <div className="plan-layout wide">
            <article className="card">
              <div className="table-tools"><h3>Invoices ({rows.length})</h3><button type="button" className="primary" onClick={() => setCreating(true)}>+ Create Invoice</button></div>
              <div className="table-scroll">
                <table className="dense">
                  <thead><tr><th /><th>#</th><th>Invoice No.</th><th>Client</th><th>Project</th><th>Invoice Date</th><th>Due Date</th><th>Invoice Amount</th><th>Received Amount</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {visible.map((item, index) => (
                      <tr key={item.id} className={selected?.id === item.id ? "picked" : ""} onClick={() => navigate(`/workspace/billing/${item.id}`)}>
                        <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.code}`} /></td>
                        <td>{(current - 1) * pageSize + index + 1}</td>
                        <td><strong>{item.code}</strong></td>
                        <td>{item.client}</td>
                        <td>{item.project}</td>
                        <td>{prettyDate(item.issued)}</td>
                        <td>{prettyDate(item.due)}</td>
                        <td>{inr(item.amount)}</td>
                        <td>{inr(item.received)}</td>
                        <td><span className={invoiceStatus(item.status)}>{item.status}</span></td>
                        <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.code}`}>⋮</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="invoices" onPage={setPage} onPageSize={setPageSize} />
            </article>
          </div>
          <div className="boq-charts three">
            <article className="card boq-card">
              <h3>Billing Status</h3>
              <ShareDonut centerValue={String(invoices.length)} centerLabel="Total Invoices" total={invoices.length} slices={[
                { key: "paid", label: "Paid", value: counts.paid, color: "#22c55e" },
                { key: "partial", label: "Partially Paid", value: counts.partial, color: "#f59e0b" },
                { key: "pending", label: "Pending", value: counts.pending, color: "#3b82f6" },
                { key: "overdue", label: "Overdue", value: counts.overdue, color: "#ef4444" },
              ]} />
            </article>
            <article className="card"><h3>Monthly Invoice vs Payment</h3><MoneyBars points={BILLING_MONTHS} bars={[{ key: "invoiced", name: "Invoiced", color: "#3b82f6" }, { key: "received", name: "Received", color: "#22c55e" }]} /></article>
            <article className="card"><h3>Outstanding Amount by Client</h3><HorizontalMoney points={OUTSTANDING_CLIENTS} /></article>
          </div>
        </>
      ) : null}

      {tab === "Payment Milestones" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>#</th><th>Milestone</th><th>Due Date</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>{billingMilestones.map((item, index) => <tr key={item.name}><td>{index + 1}</td><td><strong>{item.name}</strong></td><td>{prettyDate(item.due)}</td><td>{inr(item.amount)}</td><td><span className={invoiceStatus(item.status)}>{item.status}</span></td></tr>)}</tbody>
        </table></article>
      ) : null}
      {tab === "Client Payments" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Date</th><th>Invoice</th><th>Amount</th><th>Mode</th><th>Reference</th></tr></thead>
          <tbody>{(selected?.payments?.length ? selected.payments : state.clientPayments.slice(0, 6)).map((item) => <tr key={item.reference || item.id}><td>{prettyDate(item.date)}</td><td>{item.invoice || selected?.code}</td><td>{inr(item.amount)}</td><td>{item.mode}</td><td>{item.reference}</td></tr>)}</tbody>
        </table></article>
      ) : null}
      {tab === "Contracts & Agreements" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Contract</th><th>Client</th><th>Project</th><th>Value</th><th>Status</th></tr></thead>
          <tbody>{billingContracts.map((item) => <tr key={item.code}><td>{item.code}</td><td>{item.client}</td><td>{item.project}</td><td>{inr(item.value)}</td><td><span className={invoiceStatus(item.status)}>{item.status}</span></td></tr>)}</tbody>
        </table></article>
      ) : null}
      {tab === "Credit Notes" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Note</th><th>Invoice</th><th>Client</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>{creditNotes.map((item) => <tr key={item.code}><td>{item.code}</td><td>{item.invoice}</td><td>{item.client}</td><td>{inr(item.amount)}</td><td><span className={invoiceStatus(item.status)}>{item.status}</span></td></tr>)}</tbody>
        </table></article>
      ) : null}
      {tab === "Billing Reports" ? (
        <div className="boq-charts reports">
          <article className="card"><h3>Monthly Invoice vs Payment</h3><MoneyBars points={BILLING_MONTHS} bars={[{ key: "invoiced", name: "Invoiced", color: "#3b82f6" }, { key: "received", name: "Received", color: "#22c55e" }]} /></article>
          <article className="card"><h3>Outstanding Amount by Client</h3><HorizontalMoney points={OUTSTANDING_CLIENTS} /></article>
        </div>
      ) : null}

      {creating ? (
        <Modal title="Create Invoice" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Client<select value={form.client} onChange={(event) => setForm({ ...form, client: event.target.value })}><option value="">Select client</option>{[...new Set((state.workProjects || []).map((item) => item.client).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Project<input value={form.project} onChange={(event) => setForm({ ...form, project: event.target.value })} required /></label>
            <label>Amount (₹)<input type="number" min="1" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
            <label>Invoice date<input type="date" value={form.issued} onChange={(event) => setForm({ ...form, issued: event.target.value })} /></label>
            <label>Due date<input type="date" value={form.due} onChange={(event) => setForm({ ...form, due: event.target.value })} /></label>
            <label>Description<textarea rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">Create Invoice</button></div>
          </form>
        </Modal>
      ) : null}
      {viewing && selected ? (
        <Modal title={selected.code} onClose={() => setViewing(false)}>
          <p>{selected.projectTitle || selected.project}</p>
          <p>{selected.client} · {inr(selected.amount)} · {selected.status}</p>
          <p className="desc-box">{selected.description}</p>
          <div className="form-actions"><button type="button" className="primary" onClick={() => setViewing(false)}>Close</button></div>
        </Modal>
      ) : null}
    </section>
  );
}

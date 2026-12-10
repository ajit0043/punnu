import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { HorizontalMoney, MoneyBars, ShareDonut } from "../../components/Charts";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { inr, prettyDate } from "../../data/platform";
import { PAYMENT_MONEY, PAYMENT_MONTHS, TOP_PAY_CLIENTS, paymentRefunds } from "../../data/workspace";
import { usePlatform } from "../../platform";

const TABS = ["All Payments", "Receipt Allocation", "Unallocated Payments", "Refunds", "Payment Reports"];
const MODES = ["Bank Transfer", "RTGS", "UPI", "NEFT", "Cheque", "Cash"];
const empty = { client: "", project: "", invoice: "", amount: "", mode: "Bank Transfer", reference: "", date: "", status: "Allocated", notes: "" };

function paymentStatus(status) {
  if (status === "Allocated" || status === "Processed") return "status status-read";
  if (status === "Partially Allocated") return "status status-soft";
  if (status === "Failed") return "status status-unread";
  return "status status-pending";
}

export default function TenantPayments() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addClientPayment, updateClientPayment, updateWorkProject } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState("All Payments");
  const [query, setQuery] = useState("");
  const [client, setClient] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [mode, setMode] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState("pay-1");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const project = projects.find((item) => item.id === projectId) || projects[0] || null;
  const payments = state.clientPayments || [];
  const totals = {
    received: payments.filter((item) => item.status === "Allocated" || item.status === "Partially Allocated").reduce((sum, item) => sum + Number(item.amount), 0),
    count: payments.length,
    pending: payments.filter((item) => item.status === "Pending" || item.status === "Unallocated").reduce((sum, item) => sum + Number(item.amount || 0), 0),
    overdue: payments.filter((item) => item.status === "Overdue" || item.status === "Failed").reduce((sum, item) => sum + Number(item.amount || 0), 0),
  };
  const slices = [
    { key: "allocated", label: "Allocated", value: payments.filter((item) => item.status === "Allocated").length, color: "#22c55e" },
    { key: "partial", label: "Partially Allocated", value: payments.filter((item) => item.status === "Partially Allocated").length, color: "#86efac" },
    { key: "pending", label: "Pending", value: payments.filter((item) => item.status === "Pending" || item.status === "Unallocated").length, color: "#f59e0b" },
    { key: "failed", label: "Failed", value: payments.filter((item) => item.status === "Failed" || item.status === "Overdue").length, color: "#ef4444" },
  ];
  const clients = useMemo(() => [...new Set(payments.map((item) => item.client))], [payments]);
  const projectNames = useMemo(() => [...new Set(payments.map((item) => item.project))], [payments]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return payments.filter((item) => {
      const scope = tab === "Unallocated Payments" ? item.status === "Unallocated" : tab === "Receipt Allocation" ? item.status === "Allocated" || item.status === "Partially Allocated" : true;
      return scope && `${item.client} ${item.reference} ${item.invoice}`.toLowerCase().includes(q)
        && (client === "all" || item.client === client)
        && (projectFilter === "all" || item.project === projectFilter)
        && (mode === "all" || item.mode === mode);
    });
  }, [client, mode, payments, projectFilter, query, tab]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = payments.find((item) => item.id === selectedId) || payments[0] || null;
  useEffect(() => { setPage(1); }, [query, client, projectFilter, mode, pageSize, tab]);

  function exportRows() {
    const lines = ["date,client,project,invoice,amount,mode,reference,status", ...rows.map((item) => [item.date, item.client, item.project, item.invoice, item.amount, item.mode, item.reference, item.status].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "receipts.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function submit(event) {
    event.preventDefault();
    const id = `pay-${Date.now()}`;
    addClientPayment({ ...form, id, receipt: `RCP-${Date.now().toString().slice(-4)}` });
    setSelectedId(id);
    setForm(empty);
    setCreating(false);
    setTab("All Payments");
    setNote(`Payment recorded for ${form.client}.`);
  }

  function saveEdit(event) {
    event.preventDefault();
    updateClientPayment(selected.id, { ...draft, amount: Number(draft.amount) || 0 });
    setEditing(false);
  }

  if (!project) return <section className="page"><h1>Client Payments</h1><p className="empty">Add a project before recording payments.</p></section>;

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Client Payments</h1>
          <p>Track client payments, manage receipts, allocate against invoices, and monitor outstanding balances</p>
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
          <button type="button" className="primary" onClick={() => setCreating(true)}>+ Record Payment</button>
          <button type="button" className="ghost" onClick={exportRows}>Download Receipts</button>
        </div>
      </header>
      <section className="stat-grid">
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="card" /></span><div><p>Total Payments Received</p><strong>{inr(totals.received)}</strong></div></div></article>
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="doc" /></span><div><p>Total Transactions</p><strong>{totals.count}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="rupee" /></span><div><p>Pending Allocations</p><strong>{inr(totals.pending)}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="rupee" /></span><div><p>Overdue Receivables</p><strong>{inr(totals.overdue)}</strong></div></div></article>
      </section>
      <div className="section-tabs">{TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
      {note ? <p className="banner">{note}</p> : null}

      {tab !== "Refunds" && tab !== "Payment Reports" ? (
        <>
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search payments by client, reference, or invoice..." />
            <select aria-label="All Clients" value={client} onChange={(event) => setClient(event.target.value)}><option value="all">All Clients</option>{clients.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Projects" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">All Projects</option>{projectNames.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Payment Modes" value={mode} onChange={(event) => setMode(event.target.value)}><option value="all">All Payment Modes</option>{MODES.map((item) => <option key={item}>{item}</option>)}</select>
            <span className="chip">Live</span>
            <button type="button" className="ghost" onClick={() => { setQuery(""); setClient("all"); setProjectFilter("all"); setMode("all"); }}>Filter</button>
            <button type="button" className="ghost" onClick={exportRows}>Export</button>
          </div>
          <div className="plan-layout wide">
            <article className="card">
              <div className="table-tools"><h3>Client Payments ({rows.length})</h3><button type="button" className="primary" onClick={() => setCreating(true)}>+ Record Payment</button></div>
              <div className="table-scroll">
                <table className="dense">
                  <thead><tr><th /><th>#</th><th>Payment Date</th><th>Client</th><th>Project</th><th>Invoice No.</th><th>Amount (₹)</th><th>Payment Mode</th><th>Reference No.</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {visible.map((item, index) => (
                      <tr key={item.id} className={selected?.id === item.id ? "picked" : ""} onClick={() => navigate(`/workspace/payments/${item.id}`)}>
                        <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.reference}`} /></td>
                        <td>{(current - 1) * pageSize + index + 1}</td>
                        <td>{prettyDate(item.date)}</td>
                        <td>{item.client}</td>
                        <td>{item.project}</td>
                        <td><strong>{item.invoice}</strong></td>
                        <td>{Number(item.amount).toLocaleString("en-IN")}</td>
                        <td>{item.mode}</td>
                        <td>{item.reference}</td>
                        <td><span className={paymentStatus(item.status)}>{item.status}</span></td>
                        <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.reference}`}>⋮</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="payments" onPage={setPage} onPageSize={setPageSize} />
            </article>
          </div>
          {tab === "All Payments" ? (
            <div className="boq-charts three">
              <article className="card boq-card">
                <h3>Payment Status</h3>
                <ShareDonut centerValue={String(payments.length)} centerLabel="Total Payments" total={slices.reduce((sum, item) => sum + item.value, 0)} slices={slices} />
              </article>
              <article className="card"><h3>Monthly Payments Received</h3><MoneyBars points={PAYMENT_MONTHS} bars={[{ key: "received", name: "Received Amount", color: "#3b82f6" }]} /></article>
              <article className="card"><h3>Top Clients by Payments</h3><HorizontalMoney points={TOP_PAY_CLIENTS} /></article>
            </div>
          ) : null}
        </>
      ) : null}

      {tab === "Refunds" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Refund</th><th>Client</th><th>Invoice</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>{paymentRefunds.map((item) => <tr key={item.code}><td>{item.code}</td><td>{item.client}</td><td>{item.invoice}</td><td>{inr(item.amount)}</td><td><span className={paymentStatus(item.status)}>{item.status}</span></td></tr>)}</tbody>
        </table></article>
      ) : null}
      {tab === "Payment Reports" ? (
        <div className="boq-charts reports">
          <article className="card"><h3>Monthly Payments Received</h3><MoneyBars points={PAYMENT_MONTHS} bars={[{ key: "received", name: "Received Amount", color: "#3b82f6" }]} /></article>
          <article className="card"><h3>Top Clients by Payments</h3><HorizontalMoney points={TOP_PAY_CLIENTS} /></article>
        </div>
      ) : null}

      {creating ? (
        <Modal title="Record Payment" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Client<select value={form.client} onChange={(event) => setForm({ ...form, client: event.target.value })}><option value="">Select client</option>{[...new Set((state.workProjects || []).map((item) => item.client).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Project<input value={form.project} onChange={(event) => setForm({ ...form, project: event.target.value })} required /></label>
            <label>Invoice<input value={form.invoice} onChange={(event) => setForm({ ...form, invoice: event.target.value })} required /></label>
            <label>Amount (₹)<input type="number" min="1" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
            <label>Mode<select value={form.mode} onChange={(event) => setForm({ ...form, mode: event.target.value })}>{MODES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Reference<input value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} required /></label>
            <label>Date<input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></label>
            <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{["Allocated", "Partially Allocated", "Unallocated", "Pending"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">Record Payment</button></div>
          </form>
        </Modal>
      ) : null}
      {editing && selected && draft ? (
        <Modal title="Edit Payment" onClose={() => setEditing(false)}>
          <form className="form" onSubmit={saveEdit}>
            <label>Reference<input value={draft.reference} onChange={(event) => setDraft({ ...draft, reference: event.target.value })} required /></label>
            <label>Amount<input type="number" min="1" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} /></label>
            <label>Mode<select value={draft.mode} onChange={(event) => setDraft({ ...draft, mode: event.target.value })}>{MODES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>{["Allocated", "Partially Allocated", "Unallocated", "Pending", "Failed"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Notes<textarea rows={3} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
      {printing && selected ? (
        <Modal title={`Receipt ${selected.receipt}`} onClose={() => setPrinting(false)}>
          <p>{selected.client} paid {inr(selected.amount)} for {selected.invoice}.</p>
          <p>Reference {selected.reference} · {prettyDate(selected.date)}</p>
          <div className="form-actions"><button type="button" className="ghost" onClick={() => setPrinting(false)}>Close</button><button type="button" className="primary" onClick={() => window.print()}>Print</button></div>
        </Modal>
      ) : null}
    </section>
  );
}

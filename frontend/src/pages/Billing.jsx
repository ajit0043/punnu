import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BillingTrend, ShareDonut } from "../components/Charts";
import Drawer from "../components/Drawer";
import { Icon } from "../components/Logo";
import Modal from "../components/Modal";
import Pager from "../components/Pager";
import { PLAN_LABEL, inr, metrics, monthlyHubSeries, prettyDate } from "../data/platform";
import { usePlatform } from "../platform";

const STATUS_LABEL = { paid: "Paid", pending: "Pending", overdue: "Overdue", cancelled: "Cancelled", refunded: "Refunded" };
const PLAN_COLORS = { enterprise: "#2563eb", professional: "#38bdf8", starter: "#93c5fd", custom: "#1e3a8a" };
const INVOICE_COLORS = { paid: "#22c55e", pending: "#f59e0b", overdue: "#ef4444", cancelled: "#94a3b8" };
const MARKS = ["#2563eb", "#7c3aed", "#0891b2", "#16a34a", "#d97706", "#dc2626", "#4f46e5", "#0f766e"];

function markColor(name) {
  const total = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return MARKS[total % MARKS.length];
}

function gstOf(amount) {
  return Math.round((amount || 0) * 0.18);
}

const blank = { tenant: "", plan: "enterprise", amount: "", issued: "", due: "" };

export default function Billing() {
  const navigate = useNavigate();
  const { state, addInvoice, updateInvoice } = usePlatform();
  const stats = metrics(state);
  const invoices = state.invoices || [];
  const [section, setSection] = useState("overview");
  const [query, setQuery] = useState("");
  const [plan, setPlan] = useState("all");
  const [status, setStatus] = useState("all");
  const [tenant, setTenant] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState("Overview");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(blank);
  const [notice, setNotice] = useState("");

  const revenue = invoices.filter((invoice) => invoice.status === "paid").reduce((sum, invoice) => sum + invoice.amount, 0);
  const outstanding = invoices.filter((invoice) => invoice.status === "pending" || invoice.status === "overdue").reduce((sum, invoice) => sum + invoice.amount, 0);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((invoice) => {
      const hay = `${invoice.number} ${invoice.tenant} ${PLAN_LABEL[invoice.plan] || invoice.plan}`.toLowerCase();
      const inSection = section === "refunds" ? invoice.status === "refunded" : section === "dunning" ? invoice.status === "overdue" : true;
      return inSection && hay.includes(q) && (plan === "all" || invoice.plan === plan) && (status === "all" || invoice.status === status) && (tenant === "all" || invoice.tenant === tenant);
    });
  }, [invoices, plan, query, section, status, tenant]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = invoices.find((invoice) => invoice.id === selectedId) || null;
  const planSlices = ["enterprise", "professional", "starter", "custom"].map((key) => ({
    key,
    label: PLAN_LABEL[key],
    color: PLAN_COLORS[key],
    value: invoices.filter((invoice) => invoice.status === "paid" && invoice.plan === key).reduce((sum, invoice) => sum + invoice.amount, 0),
  }));
  const statusSlices = ["paid", "pending", "overdue", "cancelled"].map((key) => ({
    key,
    label: STATUS_LABEL[key],
    color: INVOICE_COLORS[key],
    value: invoices.filter((invoice) => invoice.status === key).length,
  }));

  useEffect(() => {
    setPage(1);
  }, [query, plan, status, tenant, section, pageSize]);

  function openInvoice(invoice) {
    setSelectedId(invoice.id);
    setTab("Overview");
    setNotice("");
  }

  function download(invoice) {
    const gst = gstOf(invoice.amount);
    const text = [
      "Project Hub",
      invoice.number,
      `Tenant: ${invoice.tenant}`,
      `Plan: ${PLAN_LABEL[invoice.plan] || invoice.plan}`,
      `Amount: ${inr(invoice.amount)}`,
      `GST 18%: ${inr(gst)}`,
      `Total: ${inr(invoice.amount + gst)}`,
      `Status: ${STATUS_LABEL[invoice.status] || invoice.status}`,
      `Issued: ${prettyDate(invoice.issued)}`,
      `Due: ${prettyDate(invoice.due)}`,
    ].join("\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${invoice.number}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportCsv() {
    const header = ["Invoice", "Tenant", "Plan", "Amount", "Status", "Issued", "Due"];
    const lines = rows.map((invoice) => [invoice.number, invoice.tenant, PLAN_LABEL[invoice.plan] || invoice.plan, invoice.amount, invoice.status, invoice.issued, invoice.due]);
    const csv = [header, ...lines].map((line) => line.map((cell) => `"${cell}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "invoices.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function submit(event) {
    event.preventDefault();
    addInvoice(form);
    setForm(blank);
    setCreating(false);
    setSection("invoices");
  }

  const showTable = section === "overview" || section === "invoices" || section === "refunds" || section === "dunning";

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Billing & Revenue</h1>
          <p>Manage invoices, payments, subscriptions and track SaaS revenue</p>
        </div>
        <div className="row-actions">
          <button type="button" className="ghost" onClick={exportCsv}>↓ Export Report</button>
          <button type="button" className="primary" onClick={() => setCreating(true)}>+ Create Invoice</button>
        </div>
      </header>

      <section className="stat-grid">
        <article className="stat tint-blue">
          <div className="stat-top">
            <span className="stat-icon blue"><Icon name="rupee" /></span>
            <div><p>Total Revenue (YTD)</p><strong>{inr(revenue)}</strong></div>
          </div>
        </article>
        <article className="stat tint-green">
          <div className="stat-top">
            <span className="stat-icon green"><Icon name="card" /></span>
            <div><p>Monthly Recurring Revenue (MRR)</p><strong>{inr(stats.mrr)}</strong></div>
          </div>
        </article>
        <article className="stat tint-purple">
          <div className="stat-top">
            <span className="stat-icon purple"><Icon name="doc" /></span>
            <div><p>Total Invoices</p><strong>{invoices.length}</strong></div>
          </div>
        </article>
        <article className="stat tint-orange">
          <div className="stat-top">
            <span className="stat-icon orange"><Icon name="rupee" /></span>
            <div><p>Outstanding Amount</p><strong>{inr(outstanding)}</strong></div>
          </div>
        </article>
      </section>

      <div className="section-tabs">
        {[
          ["overview", "Overview"],
          ["invoices", "Invoices"],
          ["payments", "Payments"],
          ["subscriptions", "Subscriptions"],
          ["refunds", "Refunds"],
          ["dunning", "Dunning & Reminders"],
        ].map(([id, label]) => (
          <button key={id} type="button" className={section === id ? "on" : ""} onClick={() => setSection(id)}>{label}</button>
        ))}
      </div>

      {section === "overview" ? (
        <>
          <div className="filters">
            <span className="chip">Live</span>
          </div>
          <section className="triple">
            <article className="card">
              <header className="card-head"><h2>Revenue Trend (₹ in Lakhs)</h2><span className="chip">This Year</span></header>
              <BillingTrend points={monthlyHubSeries(state)} />
            </article>
            <article className="card">
              <header className="card-head"><h2>Revenue by Plan</h2></header>
              <ShareDonut slices={planSlices} total={revenue} centerValue={`₹${(revenue / 10000000).toFixed(2)}Cr`} centerLabel="Total Revenue" legend="percent" />
            </article>
            <article className="card">
              <header className="card-head"><h2>Invoice Status</h2></header>
              <ShareDonut slices={statusSlices} total={statusSlices.reduce((sum, slice) => sum + slice.value, 0)} centerLabel="Total Invoices" />
            </article>
          </section>
        </>
      ) : null}

      {section === "payments" ? (
        <article className="card">
          <header className="card-head"><h2>Payments</h2></header>
          <div className="table-scroll">
            <table className="dense">
              <thead><tr><th>Invoice</th><th>Tenant</th><th>Amount</th><th>Method</th><th>Paid on</th></tr></thead>
              <tbody>
                {invoices.filter((invoice) => invoice.status === "paid" || invoice.status === "refunded").slice(0, 20).map((invoice) => (
                  <tr key={invoice.id} onClick={() => openInvoice(invoice)}>
                    <td>{invoice.number}</td>
                    <td>{invoice.tenant}</td>
                    <td>{inr(invoice.amount)}</td>
                    <td>{invoice.method || "—"}</td>
                    <td>{prettyDate(invoice.paidOn)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ) : null}

      {section === "subscriptions" ? (
        <article className="card">
          <header className="card-head"><h2>Subscriptions</h2></header>
          <div className="table-scroll">
            <table className="dense">
              <thead><tr><th>Tenant</th><th>Plan</th><th>Cycle</th><th>Amount</th><th>Next billing</th></tr></thead>
              <tbody>
                {state.tenants.slice(0, 12).map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{PLAN_LABEL[item.plan] || item.plan}</td>
                    <td>{item.billingCycle}</td>
                    <td>{inr(item.amount)}</td>
                    <td>{prettyDate(item.nextBilling)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ) : null}

      {showTable ? (
        <>
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by tenant name, invoice no, plan..." />
            <select value={plan} aria-label="All Plans" onChange={(event) => setPlan(event.target.value)}>
              <option value="all">All Plans</option>
              {Object.entries(PLAN_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <select value={status} aria-label="All Status" onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All Status</option>
              {Object.entries(STATUS_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <select value={tenant} aria-label="All Tenants" onChange={(event) => setTenant(event.target.value)}>
              <option value="all">All Tenants</option>
              {state.tenants.map((item) => <option key={item.id}>{item.name}</option>)}
            </select>
            <button type="button" className="ghost" onClick={() => { setQuery(""); setPlan("all"); setStatus("all"); setTenant("all"); }}>Clear</button>
          </div>
          <article className="card">
            <header className="card-head">
              <h2>{section === "dunning" ? "Overdue invoices" : section === "refunds" ? "Refunds" : `Invoices (${rows.length})`}</h2>
              <button type="button" className="ghost" onClick={exportCsv}>↓ Export</button>
            </header>
            <div className="table-scroll">
              <table className="dense">
                <thead>
                  <tr>
                    <th>#</th><th>Invoice No</th><th>Tenant Name</th><th>Plan</th><th>Amount</th><th>Status</th><th>Issue Date</th><th>Due Date</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((invoice, index) => (
                    <tr key={invoice.id} className={invoice.id === selectedId ? "picked" : ""} onClick={() => openInvoice(invoice)}>
                      <td>{(current - 1) * pageSize + index + 1}</td>
                      <td>{invoice.number}</td>
                      <td>
                        <span className="name-cell">
                          <i className="mark" style={{ background: markColor(invoice.tenant) }}>{invoice.tenant.slice(0, 1)}</i>
                          {invoice.tenant}
                        </span>
                      </td>
                      <td><span className={`plan-pill plan-${invoice.plan}`}>{PLAN_LABEL[invoice.plan] || invoice.plan}</span></td>
                      <td>{inr(invoice.amount)}</td>
                      <td><span className={`status status-${invoice.status}`}>{STATUS_LABEL[invoice.status] || invoice.status}</span></td>
                      <td>{prettyDate(invoice.issued)}</td>
                      <td>{prettyDate(invoice.due)}</td>
                      <td>
                        {section === "dunning" ? (
                          <button type="button" className="ghost" onClick={(event) => { event.stopPropagation(); updateInvoice(invoice.id, { reminded: true }); }}>{invoice.reminded ? "Reminded" : "Remind"}</button>
                        ) : (
                          <button type="button" className="icon-btn tiny" aria-label={`Open ${invoice.number}`} onClick={(event) => { event.stopPropagation(); openInvoice(invoice); }}>⋮</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length === 0 ? <p className="empty">No invoices in this view.</p> : null}
            <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="invoices" onPage={setPage} onPageSize={setPageSize} />
          </article>
        </>
      ) : null}

      {creating ? (
        <Modal title="Create Invoice" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Tenant
              <select value={form.tenant} onChange={(event) => setForm({ ...form, tenant: event.target.value })}>
                {state.tenants.map((item) => <option key={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label>Plan
              <select value={form.plan} onChange={(event) => setForm({ ...form, plan: event.target.value })}>
                {Object.entries(PLAN_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label>Amount (₹)<input type="number" min="1" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required /></label>
            <label>Issue date<input type="date" value={form.issued} onChange={(event) => setForm({ ...form, issued: event.target.value })} /></label>
            <label>Due date<input type="date" value={form.due} onChange={(event) => setForm({ ...form, due: event.target.value })} /></label>
            <div className="form-actions">
              <button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button>
              <button className="primary" type="submit">Create invoice</button>
            </div>
          </form>
        </Modal>
      ) : null}

      {selected ? (
        <Drawer title={selected.number} onClose={() => setSelectedId(null)}>
          <header className="drawer-head">
            <i className="mark lg" style={{ background: markColor(selected.tenant) }}>{selected.tenant.slice(0, 1)}</i>
            <div>
              <strong>{selected.number}</strong>
              <span className={`status status-${selected.status}`}>{STATUS_LABEL[selected.status]}</span>
              <p>{selected.tenant} · {PLAN_LABEL[selected.plan] || selected.plan} Plan</p>
            </div>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setSelectedId(null)}>×</button>
          </header>
          <div className="tabs">
            {["Overview", "Payments", "Subscription", "History"].map((item) => (
              <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>
            ))}
          </div>
          {tab === "Overview" ? (
            <dl className="facts">
              <div><dt>Tenant Name</dt><dd>{selected.tenant}</dd></div>
              <div><dt>Invoice Number</dt><dd>{selected.number}</dd></div>
              <div><dt>Plan</dt><dd>{PLAN_LABEL[selected.plan] || selected.plan}</dd></div>
              <div><dt>Invoice Amount</dt><dd>{inr(selected.amount)}</dd></div>
              <div><dt>GST (18%)</dt><dd>{inr(gstOf(selected.amount))}</dd></div>
              <div><dt>Total Amount</dt><dd>{inr(selected.amount + gstOf(selected.amount))}</dd></div>
              <div><dt>Status</dt><dd><span className={`status status-${selected.status}`}>{STATUS_LABEL[selected.status]}</span></dd></div>
              <div><dt>Issue Date</dt><dd>{prettyDate(selected.issued)}</dd></div>
              <div><dt>Due Date</dt><dd>{prettyDate(selected.due)}</dd></div>
              <div><dt>Paid On</dt><dd>{prettyDate(selected.paidOn)}</dd></div>
              <div><dt>Payment Method</dt><dd>{selected.method ? `${selected.method}${selected.utr ? ` (UTR: ${selected.utr})` : ""}` : "—"}</dd></div>
            </dl>
          ) : null}
          {tab === "Payments" ? (
            <ul className="plain-list">
              {selected.paidOn ? <li><strong>{inr(selected.amount + gstOf(selected.amount))}</strong><span>{selected.method || "Recorded"} · {prettyDate(selected.paidOn)}</span></li> : <li><strong>No payment recorded</strong><span>This invoice is still {STATUS_LABEL[selected.status]?.toLowerCase()}.</span></li>}
            </ul>
          ) : null}
          {tab === "Subscription" ? (
            <dl className="facts">
              <div><dt>Tenant</dt><dd>{selected.tenant}</dd></div>
              <div><dt>Plan</dt><dd>{PLAN_LABEL[selected.plan] || selected.plan}</dd></div>
              <div><dt>Invoice</dt><dd>{selected.number}</dd></div>
            </dl>
          ) : null}
          {tab === "History" ? (
            <ul className="plain-list">
              <li><strong>Invoice issued</strong><span>{prettyDate(selected.issued)}</span></li>
              {selected.paidOn ? <li><strong>Payment received</strong><span>{prettyDate(selected.paidOn)}</span></li> : null}
              {selected.emailed ? <li><strong>Invoice emailed</strong><span>Just now</span></li> : null}
              {selected.reminded ? <li><strong>Reminder sent</strong><span>Just now</span></li> : null}
              {selected.status === "refunded" ? <li><strong>Payment refunded</strong><span>Just now</span></li> : null}
            </ul>
          ) : null}
          {notice ? <p className="saved">{notice}</p> : null}
          <footer className="drawer-actions">
            <button type="button" className="ghost" onClick={() => download(selected)}>Download Invoice</button>
            <button type="button" className="ghost" onClick={() => { updateInvoice(selected.id, { emailed: true }); setNotice(`Email queued for ${selected.tenant}.`); }}>Send Email</button>
            <button type="button" className="ghost" onClick={() => navigate(`/tenants?tenant=${encodeURIComponent(selected.tenant)}`)}>View Tenant</button>
            {selected.status === "paid" ? <button type="button" className="warn" onClick={() => updateInvoice(selected.id, { status: "refunded" })}>Refund Payment</button> : null}
          </footer>
        </Drawer>
      ) : null}
    </section>
  );
}

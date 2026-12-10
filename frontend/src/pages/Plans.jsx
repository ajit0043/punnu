import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Drawer from "../components/Drawer";
import { RevenueChart, ShareDonut } from "../components/Charts";
import { Icon } from "../components/Logo";
import Modal from "../components/Modal";
import { CYCLES, PLAN_LABEL, SUB_STATUS, inr, metrics, monthlyHubSeries, prettyDate, subscriptionStatus } from "../data/platform";
import { usePlatform } from "../platform";

const MARKS = ["#2563eb", "#7c3aed", "#0891b2", "#16a34a", "#d97706", "#dc2626", "#4f46e5", "#0f766e"];
const PLAN_COLORS = { enterprise: "#2563eb", professional: "#38bdf8", starter: "#93c5fd", custom: "#1e3a8a" };
const SUB_COLORS = { active: "#22c55e", trial: "#3b82f6", past_due: "#f59e0b", cancelled: "#ef4444" };

function markColor(name) {
  const total = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return MARKS[total % MARKS.length];
}

function storagePercent(used, limit) {
  if (!limit) return 0;
  return Math.round((used / limit) * 100);
}

const blankPlan = { name: "", price: "", cycle: "monthly", description: "" };

export default function Plans() {
  const navigate = useNavigate();
  const { state, updateSubscription, setTenantStatus, addPlan, updatePlan, setViewingTenant } = usePlatform();
  const stats = metrics(state);
  const [section, setSection] = useState("subscriptions");
  const [query, setQuery] = useState("");
  const [plan, setPlan] = useState("all");
  const [status, setStatus] = useState("all");
  const [cycle, setCycle] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState("Overview");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [creating, setCreating] = useState(false);
  const [planForm, setPlanForm] = useState(blankPlan);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.tenants
      .filter((tenant) => {
        const sub = subscriptionStatus(tenant);
        const hay = `${tenant.name} ${tenant.domain} ${PLAN_LABEL[tenant.plan] || tenant.plan}`.toLowerCase();
        return hay.includes(q)
          && (plan === "all" || tenant.plan === plan)
          && (status === "all" || sub === status)
          && (cycle === "all" || tenant.billingCycle === cycle);
      })
      .sort((a, b) => a.registered.localeCompare(b.registered) || a.name.localeCompare(b.name));
  }, [cycle, plan, query, state.tenants, status]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = state.tenants.find((tenant) => tenant.id === selectedId) || null;
  const activePlans = (state.plans || []).filter((item) => item.active).length;

  const planSlices = (state.plans || []).map((item) => ({
    key: item.id,
    label: item.name,
    value: state.tenants.filter((tenant) => tenant.plan === item.id).length,
    color: PLAN_COLORS[item.id] || "#64748b",
  }));
  const statusSlices = Object.keys(SUB_STATUS).map((key) => ({
    key,
    label: SUB_STATUS[key],
    value: state.tenants.filter((tenant) => subscriptionStatus(tenant) === key).length,
    color: SUB_COLORS[key],
  }));

  useEffect(() => {
    setPage(1);
  }, [query, plan, status, cycle, pageSize]);

  function openTenant(tenant) {
    setSelectedId(tenant.id);
    setTab("Overview");
    setEditing(false);
    setDraft({
      plan: tenant.plan,
      billingCycle: tenant.billingCycle,
      amount: tenant.amount,
      nextBilling: tenant.nextBilling || "",
      autoRenew: tenant.autoRenew,
    });
  }

  function saveSubscription(event) {
    event.preventDefault();
    const amount = Number(draft.amount) || 0;
    const monthlyFee = selected.status === "active" ? (draft.billingCycle === "yearly" ? Math.round(amount / 12) : amount) : 0;
    updateSubscription(selected.id, { ...draft, amount, monthlyFee, nextBilling: draft.nextBilling || null });
    setEditing(false);
  }

  function exportCsv() {
    const header = ["Tenant", "Domain", "Plan", "Status", "Billing Cycle", "Next Billing", "Amount"];
    const lines = rows.map((tenant) => [
      tenant.name,
      tenant.domain,
      PLAN_LABEL[tenant.plan] || tenant.plan,
      SUB_STATUS[subscriptionStatus(tenant)],
      CYCLES[tenant.billingCycle],
      prettyDate(tenant.nextBilling),
      tenant.amount,
    ]);
    const csv = [header, ...lines].map((line) => line.map((cell) => `"${cell}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "subscriptions.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function submitPlan(event) {
    event.preventDefault();
    if (!planForm.name.trim()) return;
    addPlan(planForm);
    setPlanForm(blankPlan);
    setCreating(false);
    setSection("plans");
  }

  const from = rows.length ? (current - 1) * pageSize + 1 : 0;
  const to = Math.min(current * pageSize, rows.length);
  const sub = selected ? subscriptionStatus(selected) : null;

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Plans & Subscriptions</h1>
          <p>Manage subscription plans, pricing, and tenant subscriptions</p>
        </div>
        <button type="button" className="primary" onClick={() => setCreating(true)}>+ Create New Plan</button>
      </header>

      <section className="stat-grid">
        <article className="stat tint-purple">
          <div className="stat-top">
            <span className="stat-icon purple"><Icon name="layers" /></span>
            <div>
              <p>Total Plans</p>
              <strong>{state.plans.length}</strong>
              <em className="muted">{activePlans} Active · {state.plans.length - activePlans} Inactive</em>
            </div>
          </div>
        </article>
        <article className="stat tint-green">
          <div className="stat-top">
            <span className="stat-icon green"><Icon name="card" /></span>
            <div>
              <p>Total Subscriptions</p>
              <strong>{stats.total}</strong>
              
            </div>
          </div>
        </article>
        <article className="stat tint-orange">
          <div className="stat-top">
            <span className="stat-icon orange"><Icon name="rupee" /></span>
            <div>
              <p>Monthly Recurring Revenue</p>
              <strong>{inr(stats.mrr)}</strong>
              
            </div>
          </div>
        </article>
        <article className="stat tint-blue">
          <div className="stat-top">
            <span className="stat-icon blue"><Icon name="chart" /></span>
            <div>
              <p>Annual Recurring Revenue</p>
              <strong>{inr(stats.arr)}</strong>
              
            </div>
          </div>
        </article>
      </section>

      <div className="section-tabs">
        <button type="button" className={section === "subscriptions" ? "on" : ""} onClick={() => setSection("subscriptions")}>Subscription Overview</button>
        <button type="button" className={section === "plans" ? "on" : ""} onClick={() => setSection("plans")}>Plan Management</button>
      </div>

      {section === "plans" ? (
        <article className="card">
          <header className="card-head"><h2>Plan catalog</h2></header>
          <div className="table-scroll">
            <table className="dense">
              <thead>
                <tr><th>Plan</th><th>Price</th><th>Billing</th><th>Tenants</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {state.plans.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong><p className="muted">{item.description}</p></td>
                    <td>{inr(item.price)}</td>
                    <td>{CYCLES[item.cycle] || item.cycle}</td>
                    <td>{state.tenants.filter((tenant) => tenant.plan === item.id).length}</td>
                    <td><span className={`status ${item.active ? "status-active" : "status-expired"}`}>{item.active ? "Active" : "Inactive"}</span></td>
                    <td><button type="button" className="ghost" onClick={() => updatePlan(item.id, { active: !item.active })}>{item.active ? "Deactivate" : "Activate"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ) : (
        <>
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by tenant name, domain or plan..." />
            <select value={plan} aria-label="All Plans" onChange={(event) => setPlan(event.target.value)}>
              <option value="all">All Plans</option>
              {state.plans.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <select value={status} aria-label="All Status" onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All Status</option>
              {Object.entries(SUB_STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <select value={cycle} aria-label="All Billing Cycles" onChange={(event) => setCycle(event.target.value)}>
              <option value="all">All Billing Cycles</option>
              {Object.entries(CYCLES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <span className="chip">Live</span>
          </div>

          <section className="triple">
            <article className="card">
              <header className="card-head"><h2>Revenue Trend (MRR)</h2><span className="chip">This Year</span></header>
              <RevenueChart points={monthlyHubSeries(state)} />
            </article>
            <article className="card">
              <header className="card-head"><h2>Subscriptions by Plan</h2></header>
              <ShareDonut slices={planSlices} total={stats.total} centerLabel="Total" />
            </article>
            <article className="card">
              <header className="card-head"><h2>Subscription Status</h2></header>
              <ShareDonut slices={statusSlices} total={stats.total} centerLabel="Total" />
            </article>
          </section>

          <article className="card">
            <header className="card-head">
              <h2>Tenant Subscriptions</h2>
              <button type="button" className="ghost" onClick={exportCsv}>↓ Export</button>
            </header>
            <div className="table-scroll">
              <table className="dense">
                <thead>
                  <tr>
                    <th>#</th><th>Tenant Name</th><th>Plan</th><th>Status</th><th>Billing Cycle</th><th>Next Billing Date</th><th>Amount</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((tenant, index) => {
                    const tenantStatus = subscriptionStatus(tenant);
                    return (
                      <tr key={tenant.id} className={tenant.id === selectedId ? "picked" : ""} onClick={() => openTenant(tenant)}>
                        <td>{from + index}</td>
                        <td>
                          <span className="name-cell">
                            <i className="mark" style={{ background: markColor(tenant.name) }}>{tenant.name.slice(0, 1)}</i>
                            {tenant.name}
                          </span>
                        </td>
                        <td><span className={`plan-pill plan-${tenant.plan}`}>{PLAN_LABEL[tenant.plan] || tenant.plan}</span></td>
                        <td><span className={`status status-${tenantStatus}`}>{SUB_STATUS[tenantStatus]}</span></td>
                        <td>{CYCLES[tenant.billingCycle]}</td>
                        <td>{prettyDate(tenant.nextBilling)}</td>
                        <td>{inr(tenant.amount)}</td>
                        <td><button type="button" className="icon-btn tiny" aria-label={`Open ${tenant.name}`} onClick={(event) => { event.stopPropagation(); openTenant(tenant); }}>⋮</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {rows.length === 0 ? <p className="empty">No subscriptions match these filters.</p> : null}
            <footer className="pager">
              <div className="pages">
                <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}>‹</button>
                {Array.from({ length: pages }, (_, index) => index + 1).slice(0, 3).map((number) => (
                  <button key={number} type="button" className={number === current ? "on" : ""} onClick={() => setPage(number)}>{number}</button>
                ))}
                {pages > 3 ? <span>…</span> : null}
              </div>
              <span>Showing {from} to {to} of {rows.length} subscriptions</span>
              <label>
                <select value={pageSize} aria-label="Rows per page" onChange={(event) => setPageSize(Number(event.target.value))}>
                  <option value={10}>10 / page</option>
                  <option value={20}>20 / page</option>
                  <option value={50}>50 / page</option>
                </select>
              </label>
            </footer>
          </article>
        </>
      )}

      {creating ? (
        <Modal title="Create New Plan" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submitPlan}>
            <label>Plan name<input value={planForm.name} onChange={(event) => setPlanForm({ ...planForm, name: event.target.value })} required /></label>
            <label>Price (₹ / month)<input type="number" min="0" value={planForm.price} onChange={(event) => setPlanForm({ ...planForm, price: event.target.value })} required /></label>
            <label>Billing cycle
              <select value={planForm.cycle} onChange={(event) => setPlanForm({ ...planForm, cycle: event.target.value })}>
                {Object.entries(CYCLES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label>Description<input value={planForm.description} onChange={(event) => setPlanForm({ ...planForm, description: event.target.value })} /></label>
            <div className="form-actions">
              <button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button>
              <button className="primary" type="submit">Create plan</button>
            </div>
          </form>
        </Modal>
      ) : null}

      {selected ? (
        <Drawer title={selected.name} onClose={() => setSelectedId(null)}>
          <header className="drawer-head">
            <i className="mark lg" style={{ background: markColor(selected.name) }}>{selected.name.slice(0, 1)}</i>
            <div>
              <strong>{selected.name}</strong>
              <span className={`status status-${sub}`}>{SUB_STATUS[sub]}</span>
              <p>{PLAN_LABEL[selected.plan] || selected.plan} Plan · Since {prettyDate(selected.registered)}</p>
            </div>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setSelectedId(null)}>×</button>
          </header>
          <div className="tabs">
            {["Overview", "Subscription", "Billing History", "Usage", "Settings"].map((item) => (
              <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>
            ))}
          </div>
          {tab === "Overview" || tab === "Subscription" ? (
            <div className="drawer-body">
              {editing ? (
                <form className="form" onSubmit={saveSubscription}>
                  <label>Plan
                    <select value={draft.plan} onChange={(event) => setDraft({ ...draft, plan: event.target.value })}>
                      {state.plans.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                  <label>Billing cycle
                    <select value={draft.billingCycle} onChange={(event) => setDraft({ ...draft, billingCycle: event.target.value })}>
                      {Object.entries(CYCLES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                  </label>
                  <label>Amount (₹)<input type="number" min="0" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} /></label>
                  <label>Next billing date<input type="date" value={draft.nextBilling || ""} onChange={(event) => setDraft({ ...draft, nextBilling: event.target.value })} /></label>
                  <label className="check"><input type="checkbox" checked={draft.autoRenew} onChange={(event) => setDraft({ ...draft, autoRenew: event.target.checked })} /> Auto renewal</label>
                  <div className="form-actions">
                    <button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button>
                    <button className="primary" type="submit">Save subscription</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="mini-tiles">
                    <div><span>Monthly Plan Amount</span><strong>{inr(selected.monthlyFee || selected.amount)}</strong></div>
                    <div><span>Next Billing Date</span><strong>{prettyDate(selected.nextBilling)}</strong></div>
                    <div><span>Contract Period</span><strong>{CYCLES[selected.billingCycle]}</strong></div>
                    <div><span>Auto Renewal</span><strong>{selected.autoRenew ? "On" : "Off"}</strong></div>
                  </div>
                  <div className="mini-tiles">
                    <div><span>Total Users</span><strong>{selected.users}</strong></div>
                    <div><span>Total Projects</span><strong>{selected.projects}</strong></div>
                    <div><span>Storage Usage</span><strong>{selected.usageStorageGb} GB / {selected.storageLimitGb} GB</strong><em>{storagePercent(selected.usageStorageGb, selected.storageLimitGb)}%</em></div>
                    <div><span>API Usage</span><strong>{(selected.apiCalls / 1000000).toFixed(1)}M / {(selected.apiLimit / 1000000).toFixed(0)}M Calls</strong><em>{storagePercent(selected.apiCalls, selected.apiLimit)}%</em></div>
                  </div>
                </>
              )}
            </div>
          ) : null}
          {tab === "Billing History" ? (
            <ul className="plain-list">
              {state.payments.filter((payment) => payment.tenant === selected.name).map((payment) => (
                <li key={payment.id}><strong>{inr(payment.amount)}</strong><span>{payment.method} · {payment.when}</span><em>{payment.status}</em></li>
              ))}
              {state.payments.some((payment) => payment.tenant === selected.name) ? null : <li><strong>No invoices yet</strong><span>Billing history appears after the first charge.</span></li>}
            </ul>
          ) : null}
          {tab === "Usage" ? (
            <dl className="facts">
              <div><dt>Users</dt><dd>{selected.users}</dd></div>
              <div><dt>Projects</dt><dd>{selected.projects}</dd></div>
              <div><dt>Storage</dt><dd>{selected.usageStorageGb} GB of {selected.storageLimitGb} GB ({storagePercent(selected.usageStorageGb, selected.storageLimitGb)}%)</dd></div>
              <div><dt>API calls</dt><dd>{selected.apiCalls.toLocaleString("en-IN")} of {selected.apiLimit.toLocaleString("en-IN")} ({storagePercent(selected.apiCalls, selected.apiLimit)}%)</dd></div>
            </dl>
          ) : null}
          {tab === "Settings" ? (
            <form className="form" onSubmit={(event) => event.preventDefault()}>
              <label className="check"><input type="checkbox" checked={selected.autoRenew} onChange={(event) => updateSubscription(selected.id, { autoRenew: event.target.checked })} /> Auto renewal</label>
              <p className="muted">Renewal applies on {prettyDate(selected.nextBilling)}.</p>
            </form>
          ) : null}
          <footer className="drawer-actions">
            <button type="button" className="ghost" onClick={() => { setViewingTenant(selected.id); setSelectedId(null); navigate("/workspace"); }}>Switch to Tenant</button>
            <button type="button" className="ghost" onClick={() => setEditing(true)}>Edit Subscription</button>
            {selected.status === "suspended" ? (
              <button type="button" className="warn" onClick={() => setTenantStatus(selected.id, "active")}>Reactivate</button>
            ) : (
              <button type="button" className="warn" onClick={() => updateSubscription(selected.id, { status: "suspended" })}>Suspend Subscription</button>
            )}
            <button type="button" className="danger" onClick={() => updateSubscription(selected.id, { status: "expired", autoRenew: false })}>Cancel Subscription</button>
          </footer>
        </Drawer>
      ) : null}
    </section>
  );
}

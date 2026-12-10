import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Drawer from "../components/Drawer";
import { Icon } from "../components/Logo";
import Modal from "../components/Modal";
import { CYCLES, INDUSTRIES, PLAN_LABEL, PLAN_PRICE, REGIONS, STATUS_LABEL, SUB_STATUS, inr, metrics, prettyDate, subscriptionStatus } from "../data/platform";
import { usePlatform } from "../platform";

const empty = {
  name: "",
  domain: "",
  adminName: "",
  adminEmail: "",
  industry: "Construction & Real Estate",
  region: "India",
  plan: "starter",
  status: "trial",
};

const MARKS = ["#2563eb", "#7c3aed", "#0891b2", "#16a34a", "#d97706", "#dc2626", "#4f46e5", "#0f766e"];

function markColor(name) {
  const total = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return MARKS[total % MARKS.length];
}

function storagePercent(used, limit) {
  if (!limit) return 0;
  return Math.round((used / limit) * 100);
}

export default function Tenants() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, addTenant, setTenantStatus, updateTenant, deleteTenant, setViewingTenant } = usePlatform();
  const stats = metrics(state);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [plan, setPlan] = useState("all");
  const [industry, setIndustry] = useState("all");
  const [region, setRegion] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState("Overview");
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.tenants
      .filter((tenant) => {
        const hay = `${tenant.name} ${tenant.domain} ${tenant.adminName} ${tenant.adminEmail}`.toLowerCase();
        return hay.includes(q)
          && (status === "all" || tenant.status === status)
          && (plan === "all" || tenant.plan === plan)
          && (industry === "all" || tenant.industry === industry)
          && (region === "all" || tenant.region === region);
      })
      .sort((a, b) => a.registered.localeCompare(b.registered) || a.name.localeCompare(b.name));
  }, [industry, plan, query, region, state.tenants, status]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = state.tenants.find((tenant) => tenant.id === selectedId) || null;

  useEffect(() => {
    setPage(1);
  }, [query, status, plan, industry, region, pageSize]);

  useEffect(() => {
    const name = params.get("tenant");
    if (!name) return;
    const found = state.tenants.find((tenant) => tenant.name === name);
    if (found) {
      setSelectedId(found.id);
      setTab("Overview");
    }
  }, [params, state.tenants]);

  function clearFilters() {
    setQuery("");
    setStatus("all");
    setPlan("all");
    setIndustry("all");
    setRegion("all");
  }

  function openTenant(tenant) {
    setSelectedId(tenant.id);
    setTab("Overview");
    setEditing(false);
    setConfirmDelete(false);
  }

  function submit(event) {
    event.preventDefault();
    if (!form.name.trim() || !form.adminEmail.trim()) {
      setError("Tenant name and owner email are required.");
      return;
    }
    addTenant(form);
    setForm(empty);
    setCreating(false);
  }

  function saveEdit(event) {
    event.preventDefault();
    updateTenant(selected.id, {
      name: selected.name,
      domain: selected.domain,
      industry: selected.industry,
      region: selected.region,
      timezone: selected.timezone,
      adminName: selected.adminName,
    });
    setEditing(false);
  }

  const from = rows.length ? (current - 1) * pageSize + 1 : 0;
  const to = Math.min(current * pageSize, rows.length);

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Tenant Management</h1>
          <p>Create, manage and monitor all your SaaS tenants</p>
        </div>
        <button type="button" className="primary" onClick={() => { setError(""); setCreating(true); }}>+ Create New Tenant</button>
      </header>

      <section className="stat-grid">
        <article className="stat tint-blue">
          <div className="stat-top">
            <span className="stat-icon blue"><Icon name="building" /></span>
            <div>
              <p>Total Tenants</p>
              <strong>{stats.total}</strong>
              
            </div>
          </div>
        </article>
        <article className="stat tint-green">
          <div className="stat-top">
            <span className="stat-icon green"><Icon name="card" /></span>
            <div>
              <p>Active Tenants</p>
              <strong>{stats.active}</strong>
              
            </div>
          </div>
        </article>
        <article className="stat tint-orange">
          <div className="stat-top">
            <span className="stat-icon orange"><Icon name="users" /></span>
            <div>
              <p>Trial Tenants</p>
              <strong>{stats.trial}</strong>
              
            </div>
          </div>
        </article>
        <article className="stat tint-red">
          <div className="stat-top">
            <span className="stat-icon red"><Icon name="users" /></span>
            <div>
              <p>Suspended Tenants</p>
              <strong>{stats.suspended}</strong>
              
            </div>
          </div>
        </article>
      </section>

      <div className="filters">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by tenant name, domain, owner or email..." />
        <select value={status} aria-label="All Status" onChange={(event) => setStatus(event.target.value)}>
          <option value="all">All Status</option>
          {Object.entries(STATUS_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select value={plan} aria-label="All Plans" onChange={(event) => setPlan(event.target.value)}>
          <option value="all">All Plans</option>
          {(state.plans || []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select value={industry} aria-label="All Industries" onChange={(event) => setIndustry(event.target.value)}>
          <option value="all">All Industries</option>
          {INDUSTRIES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={region} aria-label="All Regions" onChange={(event) => setRegion(event.target.value)}>
          <option value="all">All Regions</option>
          {REGIONS.map((item) => <option key={item}>{item}</option>)}
        </select>
        <button type="button" className="ghost" onClick={clearFilters}>Clear</button>
      </div>

      <article className="card">
        <div className="table-scroll">
          <table className="dense">
            <thead>
              <tr>
                <th>#</th>
                <th>Tenant Name</th>
                <th>Domain</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Users</th>
                <th>Projects</th>
                <th>Revenue (YTD)</th>
                <th>Created On</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((tenant, index) => (
                <tr key={tenant.id} className={tenant.id === selectedId ? "picked" : ""} onClick={() => openTenant(tenant)}>
                  <td>{from + index}</td>
                  <td>
                    <span className="name-cell">
                      <i className="mark" style={{ background: markColor(tenant.name) }}>{tenant.name.slice(0, 1)}</i>
                      {tenant.name}
                    </span>
                  </td>
                  <td className="linkish">{tenant.domain}</td>
                  <td><span className={`plan-pill plan-${tenant.plan}`}>{PLAN_LABEL[tenant.plan] || tenant.plan}</span></td>
                  <td><span className={`status status-${tenant.status}`}>{STATUS_LABEL[tenant.status]}</span></td>
                  <td>{tenant.users}</td>
                  <td>{tenant.projects}</td>
                  <td>{inr(tenant.revenueYtd)}</td>
                  <td>{prettyDate(tenant.registered)}</td>
                  <td>
                    <button type="button" className="icon-btn tiny" aria-label={`Open ${tenant.name}`} onClick={(event) => { event.stopPropagation(); openTenant(tenant); }}>⋮</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 ? <p className="empty">No tenants match these filters.</p> : null}
        <footer className="pager">
          <div className="pages">
            <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}>‹</button>
            {Array.from({ length: pages }, (_, index) => index + 1).slice(0, 3).map((number) => (
              <button key={number} type="button" className={number === current ? "on" : ""} onClick={() => setPage(number)}>{number}</button>
            ))}
            {pages > 3 ? <span>…</span> : null}
          </div>
          <span>Showing {from} to {to} of {rows.length} tenants</span>
          <label>
            <select value={pageSize} aria-label="Rows per page" onChange={(event) => setPageSize(Number(event.target.value))}>
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </label>
        </footer>
      </article>

      {creating ? (
        <Modal
          className="tenant-modal"
          title="Create New Tenant"
          lead="Add a company workspace. The owner can sign in with this email."
          onClose={() => setCreating(false)}
        >
          <form className="tenant-form" onSubmit={submit}>
            <div className="tenant-form-body">
              <section>
                <h3>Company</h3>
                <div className="tenant-fields">
                  <label className="span-2">Tenant name
                    <input value={form.name} autoComplete="organization" placeholder="Acme Infra Pvt Ltd" onChange={(event) => setForm({ ...form, name: event.target.value })} required />
                  </label>
                  <label>Domain
                    <input value={form.domain} inputMode="url" placeholder="company.com" onChange={(event) => setForm({ ...form, domain: event.target.value })} />
                  </label>
                  <label>Industry
                    <select value={form.industry} onChange={(event) => setForm({ ...form, industry: event.target.value })}>
                      {INDUSTRIES.map((item) => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                  <label className="span-2">Region
                    <select value={form.region} onChange={(event) => setForm({ ...form, region: event.target.value })}>
                      {REGIONS.map((item) => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                </div>
              </section>
              <section>
                <h3>Owner</h3>
                <div className="tenant-fields">
                  <label>Owner name
                    <input value={form.adminName} autoComplete="name" placeholder="Full name" onChange={(event) => setForm({ ...form, adminName: event.target.value })} />
                  </label>
                  <label>Owner email
                    <input type="email" value={form.adminEmail} autoComplete="email" placeholder="owner@company.com" onChange={(event) => setForm({ ...form, adminEmail: event.target.value })} required />
                  </label>
                </div>
              </section>
              <section>
                <h3>Subscription</h3>
                <div className="plan-pick" role="group" aria-label="Plan">
                  {(state.plans || []).filter((item) => item.active).map((item) => (
                    <button key={item.id} type="button" className={form.plan === item.id ? "on" : ""} onClick={() => setForm({ ...form, plan: item.id })}>
                      <strong>{item.name}</strong>
                      <small>{inr(item.price ?? PLAN_PRICE[item.id] ?? 0)} / {item.cycle}</small>
                    </button>
                  ))}
                </div>
                <div className="tenant-fields">
                  <label>Status
                    <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                      {Object.entries(STATUS_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                  </label>
                </div>
              </section>
            </div>
            {error ? <p className="form-error tenant-form-error">{error}</p> : null}
            <div className="form-actions tenant-form-actions">
              <button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button>
              <button className="primary" type="submit">Create tenant</button>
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
              <span className={`status status-${selected.status}`}>{STATUS_LABEL[selected.status]}</span>
              <p>{PLAN_LABEL[selected.plan] || selected.plan} Plan · Since {prettyDate(selected.registered)}</p>
            </div>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setSelectedId(null)}>×</button>
          </header>
          <div className="tabs">
            {["Overview", "Users", "Subscription", "Projects", "Settings"].map((item) => (
              <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>
            ))}
          </div>
          {tab === "Overview" ? (
            <div className="drawer-body">
              <div className="section-head">
                <h3>Basic Information</h3>
                <button type="button" className="ghost" onClick={() => setEditing((value) => !value)}>Edit</button>
              </div>
              {editing ? (
                <form className="form" onSubmit={saveEdit}>
                  <label>Tenant name<input value={selected.name} onChange={(event) => updateTenant(selected.id, { name: event.target.value })} /></label>
                  <label>Domain<input value={selected.domain} onChange={(event) => updateTenant(selected.id, { domain: event.target.value })} /></label>
                  <label>Industry
                    <select value={selected.industry} onChange={(event) => updateTenant(selected.id, { industry: event.target.value })}>
                      {INDUSTRIES.map((item) => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                  <label>Region
                    <select value={selected.region} onChange={(event) => updateTenant(selected.id, { region: event.target.value })}>
                      {REGIONS.map((item) => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                  <div className="form-actions"><button className="primary" type="submit">Save</button></div>
                </form>
              ) : (
                <dl className="facts">
                  <div><dt>Tenant Name</dt><dd>{selected.name}</dd></div>
                  <div><dt>Domain</dt><dd className="linkish">{selected.domain}</dd></div>
                  <div><dt>Industry</dt><dd>{selected.industry}</dd></div>
                  <div><dt>Region</dt><dd>{selected.region}</dd></div>
                  <div><dt>Timezone</dt><dd>{selected.timezone}</dd></div>
                  <div><dt>Status</dt><dd><span className={`status status-${selected.status}`}>{STATUS_LABEL[selected.status]}</span></dd></div>
                  <div><dt>Created On</dt><dd>{prettyDate(selected.registered)}</dd></div>
                  <div><dt>Created By</dt><dd>{selected.createdBy}</dd></div>
                </dl>
              )}
              <div className="mini-tiles">
                <button type="button" onClick={() => setTab("Users")}><span>Total Users</span><strong>{selected.users}</strong><em>View Users →</em></button>
                <button type="button" onClick={() => setTab("Projects")}><span>Total Projects</span><strong>{selected.projects}</strong><em>View Projects →</em></button>
                <button type="button" onClick={() => navigate("/billing")}><span>Revenue (YTD)</span><strong>{inr(selected.revenueYtd)}</strong><em>View Billing →</em></button>
                <div><span>Storage Usage</span><strong>{selected.storageGb} GB / {selected.storageLimitGb} GB</strong><em>{storagePercent(selected.storageGb, selected.storageLimitGb)}%</em></div>
              </div>
            </div>
          ) : null}
          {tab === "Users" ? (
            <ul className="plain-list">
              {state.people.filter((person) => person.tenant === selected.name).map((person) => (
                <li key={person.id}><strong>{person.name}</strong><span>{person.email}</span><em>{person.role}</em></li>
              ))}
              {state.people.some((person) => person.tenant === selected.name) ? null : (
                <li><strong>{selected.adminName}</strong><span>{selected.adminEmail}</span><em>Tenant Admin</em></li>
              )}
            </ul>
          ) : null}
          {tab === "Subscription" ? (
            <dl className="facts">
              <div><dt>Plan</dt><dd>{PLAN_LABEL[selected.plan] || selected.plan}</dd></div>
              <div><dt>Status</dt><dd>{SUB_STATUS[subscriptionStatus(selected)]}</dd></div>
              <div><dt>Billing Cycle</dt><dd>{CYCLES[selected.billingCycle]}</dd></div>
              <div><dt>Amount</dt><dd>{inr(selected.amount)}</dd></div>
              <div><dt>Next Billing</dt><dd>{prettyDate(selected.nextBilling)}</dd></div>
              <div><dt>Auto Renewal</dt><dd>{selected.autoRenew ? "On" : "Off"}</dd></div>
            </dl>
          ) : null}
          {tab === "Projects" ? (
            <ul className="plain-list">
              {(selected.projectList || []).length ? selected.projectList.map((name) => (
                <li key={name}><strong>{name}</strong><em>Active</em></li>
              )) : <li><strong>No projects yet</strong><span>This tenant has not opened a project.</span></li>}
            </ul>
          ) : null}
          {tab === "Settings" ? (
            <form className="form" onSubmit={(event) => { event.preventDefault(); setTab("Overview"); }}>
              <label>Timezone
                <select value={selected.timezone} onChange={(event) => updateTenant(selected.id, { timezone: event.target.value })}>
                  <option>Asia/Kolkata</option>
                  <option>Asia/Dubai</option>
                  <option>Asia/Singapore</option>
                </select>
              </label>
              <label className="check"><input type="checkbox" checked={selected.autoRenew} onChange={(event) => updateTenant(selected.id, { autoRenew: event.target.checked })} /> Auto renewal</label>
              <p className="muted">Settings save as you change them.</p>
            </form>
          ) : null}
          <footer className="drawer-actions">
            <button type="button" className="ghost" onClick={() => { setViewingTenant(selected.id); setSelectedId(null); navigate("/workspace"); }}>Login as Tenant</button>
            {selected.status === "suspended" ? (
              <button type="button" className="ghost" onClick={() => setTenantStatus(selected.id, "active")}>Reactivate</button>
            ) : (
              <button type="button" className="warn" onClick={() => setTenantStatus(selected.id, "suspended")}>Suspend</button>
            )}
            {confirmDelete ? (
              <button type="button" className="danger" onClick={() => { deleteTenant(selected.id); setSelectedId(null); }}>Confirm delete</button>
            ) : (
              <button type="button" className="danger" onClick={() => setConfirmDelete(true)}>Delete</button>
            )}
          </footer>
        </Drawer>
      ) : null}
    </section>
  );
}

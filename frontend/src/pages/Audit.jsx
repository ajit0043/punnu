import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Drawer from "../components/Drawer";
import { Icon } from "../components/Logo";
import Pager from "../components/Pager";
import { usePlatform } from "../platform";

const TABS = [
  ["all", "All Logs"],
  ["admin", "Admin Actions"],
  ["tenant", "Tenant Management"],
  ["user", "User Management"],
  ["billing", "Subscription & Billing"],
  ["system", "System Events"],
  ["security", "Security Events"],
];

const ACTION_CLASS = {
  "Tenant Created": "role-project",
  "Plan Updated": "role-tenant",
  "Payment Received": "role-finance",
  "User Role Changed": "role-sales",
  "Subscription Cancelled": "role-super",
  "Failed Login": "role-super",
  "Invoice Generated": "role-finance",
  "Settings Updated": "role-project",
  "Backup Completed": "role-finance",
  "API Access Created": "role-project",
};

function initials(name) {
  return String(name || "?").split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function normalizeLog(item) {
  const action = item.action || "";
  const user = item.user || item.actor || "System";
  return {
    ...item,
    user,
    role: item.role || (user === "System" ? "System" : "Operator"),
    details: item.details || item.target || "",
    description: item.description || item.target || action,
    tenant: item.tenant || "—",
    ip: item.ip || "—",
    when: item.when || item.time || "",
    status: item.status || (item.failed ? "Failed" : "Success"),
    tab: item.tab || (/login|security/i.test(action) ? "security" : /invoice|payment|subscription|plan/i.test(action) ? "billing" : /user/i.test(action) ? "user" : /tenant/i.test(action) ? "tenant" : "admin"),
    admin: item.admin ?? true,
    security: item.security ?? /login|security/i.test(action),
    dataChange: item.dataChange ?? /created|added|updated|deleted|recorded|generated/i.test(action),
    failed: item.failed ?? /failed/i.test(action),
    agent: item.agent || "—",
  };
}

function download(rows) {
  const header = ["when", "user", "role", "action", "details", "tenant", "ip", "status"];
  const lines = [header.join(",")];
  rows.forEach((row) => {
    lines.push(header.map((key) => `"${String(row[key] ?? "").replaceAll('"', '""')}"`).join(","));
  });
  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "audit-logs.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function AuditLogs() {
  const navigate = useNavigate();
  const { state } = usePlatform();
  const logs = useMemo(
    () => [...(state.auditExtra || []), ...(state.audit || [])].map(normalizeLog),
    [state.audit, state.auditExtra],
  );
  const [section, setSection] = useState("all");
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("all");
  const [user, setUser] = useState("all");
  const [tenant, setTenant] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState("Details");
  const [picked, setPicked] = useState([]);

  const counts = useMemo(() => ({
    total: logs.length,
    admin: logs.filter((item) => item.admin).length,
    security: logs.filter((item) => item.security).length,
    data: logs.filter((item) => item.dataChange).length,
    failed: logs.filter((item) => item.failed).length,
  }), [logs]);

  const actions = useMemo(() => [...new Set(logs.map((item) => item.action))].sort(), [logs]);
  const users = useMemo(() => [...new Set(logs.map((item) => item.user))].sort(), [logs]);
  const tenants = useMemo(() => [...new Set(logs.map((item) => item.tenant))].sort(), [logs]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((item) => {
      const hay = `${item.user} ${item.action} ${item.details} ${item.tenant} ${item.ip}`.toLowerCase();
      return (section === "all" || item.tab === section)
        && hay.includes(q)
        && (action === "all" || item.action === action)
        && (user === "all" || item.user === user)
        && (tenant === "all" || item.tenant === tenant)
        && (status === "all" || item.status === status);
    });
  }, [action, logs, query, section, status, tenant, user]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = logs.find((item) => item.id === selectedId) || null;
  const related = selected ? logs.filter((item) => item.id !== selected.id && item.tenant === selected.tenant && selected.tenant !== "—").slice(0, 4) : [];

  useEffect(() => {
    setPage(1);
  }, [query, section, action, user, tenant, status, pageSize]);

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Audit Logs</h1>
          <p>Track and monitor all platform activities, administrative actions and security events</p>
        </div>
        <div className="row-actions">
          <button type="button" className="ghost" onClick={() => download(rows)}>Export Logs</button>
          <span className="chip">Live</span>
        </div>
      </header>

      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="doc" /></span><div><p>Total Logs</p><strong>{counts.total.toLocaleString("en-IN")}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="users" /></span><div><p>Admin Actions</p><strong>{counts.admin.toLocaleString("en-IN")}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon blue"><Icon name="doc" /></span><div><p>Security Events</p><strong>{counts.security.toLocaleString("en-IN")}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="database" /></span><div><p>Data Changes</p><strong>{counts.data.toLocaleString("en-IN")}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="bell" /></span><div><p>Failed Attempts</p><strong>{counts.failed.toLocaleString("en-IN")}</strong></div></div></article>
      </section>

      <div className="section-tabs">
        {TABS.map(([id, label]) => <button key={id} type="button" className={section === id ? "on" : ""} onClick={() => setSection(id)}>{label}</button>)}
      </div>

      <div className="filters">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by user, action, tenant, IP address..." />
        <select aria-label="All Actions" value={action} onChange={(event) => setAction(event.target.value)}>
          <option value="all">All Actions</option>
          {actions.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="All Users" value={user} onChange={(event) => setUser(event.target.value)}>
          <option value="all">All Users</option>
          {users.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="All Tenants" value={tenant} onChange={(event) => setTenant(event.target.value)}>
          <option value="all">All Tenants</option>
          {tenants.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">All Status</option>
          <option>Success</option>
          <option>Failed</option>
        </select>
        <button type="button" className="ghost" onClick={() => { setQuery(""); setAction("all"); setUser("all"); setTenant("all"); setStatus("all"); }}>Clear</button>
      </div>

      <div className="audit-layout">
        <article className="card">
          <header className="card-head"><h2>Audit Logs ({rows.length.toLocaleString("en-IN")})</h2><button type="button" className="ghost" onClick={() => download(picked.length ? logs.filter((item) => picked.includes(item.id)) : rows)}>Export</button></header>
          <div className="table-scroll">
            <table className="dense">
              <thead>
                <tr>
                  <th><input type="checkbox" aria-label="Select page" checked={visible.length > 0 && visible.every((item) => picked.includes(item.id))} onChange={() => {
                    const ids = visible.map((item) => item.id);
                    const allOn = ids.every((id) => picked.includes(id));
                    setPicked(allOn ? picked.filter((id) => !ids.includes(id)) : [...new Set([...picked, ...ids])]);
                  }} /></th>
                  <th>#</th><th>Date & Time</th><th>User</th><th>Action</th><th>Details</th><th>Tenant</th><th>IP Address</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item, index) => (
                  <tr key={item.id} className={item.id === selectedId ? "picked" : ""} onClick={() => { setSelectedId(item.id); setTab("Details"); }}>
                    <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.action}`} checked={picked.includes(item.id)} onChange={() => setPicked((ids) => (ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id]))} /></td>
                    <td>{(current - 1) * pageSize + index + 1}</td>
                    <td><span className="name-cell"><span><strong>{(item.when || "—").split(",")[0]}</strong><small>{(item.when || "").split(",")[1] || ""}</small></span></span></td>
                    <td>
                      <span className="name-cell">
                        {item.user === "System" ? <i className="mark type-system"><Icon name="gear" /></i> : <i className="mark type-tenant">{initials(item.user)}</i>}
                        <span><strong>{item.user}</strong><small>{item.role}</small></span>
                      </span>
                    </td>
                    <td><span className={`role-pill ${ACTION_CLASS[item.action] || "role-member"}`}>{item.action}</span></td>
                    <td>{item.details}</td>
                    <td>{item.tenant}</td>
                    <td>{item.ip}</td>
                    <td><span className={`status ${item.status === "Failed" ? "status-unread" : "status-read"}`}>{item.status}</span></td>
                    <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.action}`}>⋮</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="logs" onPage={setPage} onPageSize={setPageSize} />
        </article>

        {selected ? (
          <Drawer title={selected.action} onClose={() => setSelectedId(null)}>
            <header className="drawer-head">
              <i className="mark lg type-tenant"><Icon name="doc" /></i>
              <div>
                <strong>{selected.action}</strong>
                <span className={`status ${selected.status === "Failed" ? "status-unread" : "status-read"}`}>{selected.status}</span>
                <p>{selected.when}</p>
              </div>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setSelectedId(null)}>×</button>
            </header>
            <div className="tabs">
              {["Details", "Changes", "Related Logs"].map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}
            </div>
            {tab === "Details" ? (
              <>
                <dl className="facts">
                  <div><dt>Action</dt><dd>{selected.action}</dd></div>
                  <div><dt>Description</dt><dd>{selected.description}</dd></div>
                  <div><dt>User</dt><dd>{selected.user}<small className="muted"> {selected.role}</small></dd></div>
                  <div><dt>Tenant</dt><dd>{selected.tenant}</dd></div>
                  <div><dt>Date & Time</dt><dd>{selected.when}</dd></div>
                  <div><dt>IP Address</dt><dd>{selected.ip}</dd></div>
                  <div><dt>User Agent</dt><dd>{selected.agent}</dd></div>
                  <div><dt>Status</dt><dd><span className={`status ${selected.status === "Failed" ? "status-unread" : "status-read"}`}>{selected.status}</span></dd></div>
                </dl>
                {selected.extra && Object.keys(selected.extra).length ? <pre className="json">{JSON.stringify(selected.extra, null, 2)}</pre> : null}
              </>
            ) : null}
            {tab === "Changes" ? (
              selected.changes?.length ? (
                <ul className="plain-list">
                  {selected.changes.map((change) => <li key={change.field}><strong>{change.field}</strong><span>{change.from} → {change.to}</span></li>)}
                </ul>
              ) : <p className="muted">No field changes recorded for this event.</p>
            ) : null}
            {tab === "Related Logs" ? (
              related.length ? (
                <ul className="plain-list">
                  {related.map((item) => <li key={item.id}><strong>{item.action}</strong><span>{item.details}</span><em>{item.when}</em></li>)}
                </ul>
              ) : <p className="muted">No related logs for this tenant.</p>
            ) : null}
            <footer className="drawer-actions">
              <button type="button" className="ghost" disabled={selected.tenant === "—"} onClick={() => navigate(`/tenants?tenant=${encodeURIComponent(selected.tenantLink || selected.tenant)}`)}>View Tenant</button>
              <button type="button" className="ghost" disabled={selected.user === "System"} onClick={() => navigate(`/users?user=${encodeURIComponent(selected.user)}`)}>View User</button>
              <button type="button" className="ghost" onClick={() => { setTenant(selected.tenant); setSelectedId(null); }}>View Related Logs</button>
            </footer>
          </Drawer>
        ) : null}
      </div>
    </section>
  );
}

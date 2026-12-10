import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Drawer from "../components/Drawer";
import { Icon } from "../components/Logo";
import Modal from "../components/Modal";
import Pager from "../components/Pager";
import { usePlatform } from "../platform";

const TYPES = ["Subscription", "Payment", "Tenant", "System", "User", "Usage", "Billing", "Security", "Announcement"];
const TYPE_ICON = {
  Subscription: "layers",
  Payment: "rupee",
  Tenant: "building",
  System: "gear",
  User: "users",
  Usage: "chart",
  Billing: "doc",
  Security: "bell",
  Announcement: "bell",
};
const TABS = [
  ["all", "All Notifications"],
  ["system", "System Alerts"],
  ["subscription", "Subscription Alerts"],
  ["payment", "Payment Alerts"],
  ["tenant", "Tenant Requests"],
  ["announcements", "Announcements"],
];

const empty = { title: "", message: "", type: "Announcement", tenant: "All Tenants" };

function inTab(item, section) {
  if (section === "system") return item.type === "System" || item.type === "Security";
  if (section === "subscription") return item.type === "Subscription";
  if (section === "payment") return item.type === "Payment" || item.type === "Billing";
  if (section === "tenant") return item.type === "Tenant" || item.type === "User";
  if (section === "announcements") return item.type === "Announcement";
  return true;
}

export default function Notifications() {
  const navigate = useNavigate();
  const { state, addNotice, updateNotice, deleteNotice } = usePlatform();
  const inbox = [...(state.inbox || []), ...(state.notifications || []).filter((item) => !(state.inbox || []).some((row) => row.id === item.id))];
  const [section, setSection] = useState("all");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [tenant, setTenant] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState(null);
  const [picked, setPicked] = useState([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(empty);
  const [notice, setNotice] = useState("");

  const counts = useMemo(() => ({
    total: inbox.length,
    unread: inbox.filter((item) => item.unread).length,
    announcements: inbox.filter((item) => item.type === "Announcement").length,
    tenant: inbox.filter((item) => item.type === "Tenant").length,
  }), [inbox]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inbox.filter((item) => {
      const hay = `${item.title} ${item.message} ${item.tenant}`.toLowerCase();
      return inTab(item, section)
        && hay.includes(q)
        && (type === "all" || item.type === type)
        && (status === "all" || (status === "unread" ? item.unread : !item.unread))
        && (tenant === "all" || item.tenant === tenant);
    });
  }, [inbox, query, section, status, tenant, type]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = inbox.find((item) => item.id === selectedId) || null;
  const tenants = useMemo(() => [...new Set(inbox.map((item) => item.tenant))].sort(), [inbox]);

  useEffect(() => {
    setPage(1);
  }, [query, section, type, status, tenant, pageSize]);

  function openItem(item) {
    setSelectedId(item.id);
    setNotice("");
  }

  function toggle(id) {
    setPicked((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
  }

  function submit(event) {
    event.preventDefault();
    addNotice(form);
    setForm(empty);
    setCreating(false);
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Notifications</h1>
          <p>Manage system alerts, tenant notifications and platform announcements</p>
        </div>
        <button type="button" className="primary" onClick={() => setCreating(true)}>+ Send Notification</button>
      </header>

      <section className="stat-grid">
        <article className="stat tint-blue">
          <div className="stat-top"><span className="stat-icon blue"><Icon name="bell" /></span><div><p>Total Notifications</p><strong>{counts.total.toLocaleString("en-IN")}</strong></div></div>
        </article>
        <article className="stat tint-red">
          <div className="stat-top"><span className="stat-icon red"><Icon name="bell" /></span><div><p>Unread Notifications</p><strong>{counts.unread}</strong></div></div>
        </article>
        <article className="stat tint-green">
          <div className="stat-top"><span className="stat-icon green"><Icon name="bell" /></span><div><p>Sent Announcements</p><strong>{counts.announcements}</strong></div></div>
        </article>
        <article className="stat tint-orange">
          <div className="stat-top"><span className="stat-icon orange"><Icon name="users" /></span><div><p>Tenant Notifications</p><strong>{counts.tenant.toLocaleString("en-IN")}</strong></div></div>
        </article>
      </section>

      <div className="section-tabs">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" className={section === id ? "on" : ""} onClick={() => setSection(id)}>{label}</button>
        ))}
      </div>

      <div className="filters">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by title, message or tenant..." />
        <select value={type} aria-label="All Types" onChange={(event) => setType(event.target.value)}>
          <option value="all">All Types</option>
          {TYPES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={status} aria-label="All Status" onChange={(event) => setStatus(event.target.value)}>
          <option value="all">All Status</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
        </select>
        <select value={tenant} aria-label="All Tenants" onChange={(event) => setTenant(event.target.value)}>
          <option value="all">All Tenants</option>
          {tenants.map((name) => <option key={name}>{name}</option>)}
        </select>
        <span className="chip">01 Jan 2026 – 31 Dec 2026</span>
        <button type="button" className="ghost" onClick={() => { setQuery(""); setType("all"); setStatus("all"); setTenant("all"); }}>Clear</button>
      </div>

      <article className="card">
        <header className="card-head">
          <h2>Notifications ({rows.length.toLocaleString("en-IN")})</h2>
          {picked.length ? <button type="button" className="ghost" onClick={() => { picked.forEach((id) => updateNotice(id, { unread: false })); setPicked([]); }}>Mark selected read</button> : null}
        </header>
        <div className="table-scroll">
          <table className="dense">
            <thead>
              <tr>
                <th><input type="checkbox" aria-label="Select page" checked={visible.length > 0 && visible.every((item) => picked.includes(item.id))} onChange={() => {
                  const ids = visible.map((item) => item.id);
                  const allOn = ids.every((id) => picked.includes(id));
                  setPicked(allOn ? picked.filter((id) => !ids.includes(id)) : [...new Set([...picked, ...ids])]);
                }} /></th>
                <th>#</th><th>Title</th><th>Type</th><th>Tenant</th><th>Status</th><th>Date & Time</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item, index) => (
                <tr key={item.id} className={item.id === selectedId ? "picked" : ""} onClick={() => openItem(item)}>
                  <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.title}`} checked={picked.includes(item.id)} onChange={() => toggle(item.id)} /></td>
                  <td>{(current - 1) * pageSize + index + 1}</td>
                  <td>
                    <span className="name-cell">
                      <i className={`mark type-${item.type.toLowerCase()}`}><Icon name={TYPE_ICON[item.type] || "bell"} /></i>
                      <span><strong>{item.title}</strong><small>{item.message}</small></span>
                    </span>
                  </td>
                  <td><span className={`role-pill type-${item.type.toLowerCase()}`}>{item.type}</span></td>
                  <td>{item.tenant}</td>
                  <td><span className={`status ${item.unread ? "status-unread" : "status-read"}`}>{item.unread ? "Unread" : "Read"}</span></td>
                  <td>{item.when}</td>
                  <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.title}`} onClick={(event) => { event.stopPropagation(); openItem(item); }}>⋮</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 ? <p className="empty">No notifications match these filters.</p> : null}
        <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="notifications" onPage={setPage} onPageSize={setPageSize} />
      </article>

      {creating ? (
        <Modal title="Send Notification" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Title<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></label>
            <label>Message<input value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} required /></label>
            <label>Type
              <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                {TYPES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Tenant
              <select value={form.tenant} onChange={(event) => setForm({ ...form, tenant: event.target.value })}>
                <option>All Tenants</option>
                {state.tenants.map((item) => <option key={item.id}>{item.name}</option>)}
              </select>
            </label>
            <div className="form-actions">
              <button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button>
              <button className="primary" type="submit">Send</button>
            </div>
          </form>
        </Modal>
      ) : null}

      {selected ? (
        <Drawer title={selected.title} onClose={() => setSelectedId(null)}>
          <header className="drawer-head">
            <i className={`mark lg type-${selected.type.toLowerCase()}`}><Icon name={TYPE_ICON[selected.type] || "bell"} /></i>
            <div>
              <strong>{selected.title}</strong>
              <span className={`status ${selected.unread ? "status-unread" : "status-read"}`}>{selected.unread ? "Unread" : "Read"}</span>
              <p>{selected.when}</p>
            </div>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setSelectedId(null)}>×</button>
          </header>
          <p>{selected.body || selected.message}</p>
          <dl className="facts">
            <div><dt>Tenant</dt><dd>{selected.tenant}</dd></div>
            {selected.plan ? <div><dt>Plan</dt><dd>{selected.plan}</dd></div> : null}
            {selected.expiry ? <div><dt>Current Expiry</dt><dd>{selected.expiry}</dd></div> : null}
            {selected.amount ? <div><dt>Renewal Amount</dt><dd>{selected.amount}</dd></div> : null}
            {selected.renewal ? <div><dt>Auto Renewal</dt><dd><span className="status status-unread">{selected.renewal}</span></dd></div> : null}
          </dl>
          {selected.plan ? (
            <div className="drawer-actions">
              <button type="button" className="primary" onClick={() => updateNotice(selected.id, { renewal: "On", unread: false })}>Renew Subscription</button>
              <button type="button" className="ghost" onClick={() => navigate(`/tenants?tenant=${encodeURIComponent(selected.tenant)}`)}>View Tenant</button>
            </div>
          ) : (
            <div className="drawer-actions">
              <button type="button" className="ghost" onClick={() => navigate(`/tenants?tenant=${encodeURIComponent(selected.tenant)}`)}>View Tenant</button>
            </div>
          )}
          {selected.related?.length ? (
            <div className="drawer-body">
              <div className="section-head"><h3>Related Notifications</h3></div>
              <ul className="plain-list">
                {selected.related.map((item) => (
                  <li key={item.title}><strong>{item.title}</strong><span>{item.detail}</span><em>{item.when}</em></li>
                ))}
              </ul>
            </div>
          ) : null}
          {notice ? <p className="saved">{notice}</p> : null}
          <footer className="drawer-actions">
            <button type="button" className="ghost" onClick={() => updateNotice(selected.id, { unread: false })}>Mark as Read</button>
            <button type="button" className="ghost" onClick={() => { updateNotice(selected.id, { reminded: true }); setNotice(`Reminder sent to ${selected.tenant}.`); }}>Send Reminder</button>
            <button type="button" className="danger" onClick={() => { deleteNotice(selected.id); setSelectedId(null); }}>Delete</button>
          </footer>
        </Drawer>
      ) : null}
    </section>
  );
}

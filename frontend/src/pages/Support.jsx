import { useEffect, useMemo, useState } from "react";
import Drawer from "../components/Drawer";
import { Icon } from "../components/Logo";
import Modal from "../components/Modal";
import Pager from "../components/Pager";
import { useAuth } from "../auth";
import { usePlatform } from "../platform";

const TABS = [
  ["all", "All Tickets"],
  ["Open", "Open"],
  ["In Progress", "In Progress"],
  ["Resolved", "Resolved"],
  ["Closed", "Closed"],
  ["Escalated", "Escalated"],
];
const PRIORITIES = ["Critical", "High", "Medium", "Low"];
const STATUSES = ["Open", "In Progress", "Pending", "Resolved", "Closed", "Escalated"];
const CATEGORIES = ["Authentication", "Billing", "User Management", "Data", "Feature Request", "Integration", "Subscription", "Mobile", "Finance"];

const empty = { subject: "", tenant: "", priority: "Medium", category: "Authentication", assignee: "", description: "" };

function initials(name) {
  return name.split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function priorityClass(priority) {
  return `role-pill pri-${priority.toLowerCase()}`;
}

function statusClass(status) {
  if (status === "Open") return "status status-unread";
  if (status === "In Progress") return "status status-read";
  if (status === "Pending") return "status status-pending";
  if (status === "Resolved") return "status status-resolved";
  if (status === "Escalated") return "status status-escalated";
  return "status status-closed";
}

export default function Support() {
  const { user } = useAuth();
  const { state, addSupportTicket, updateSupportTicket } = usePlatform();
  const me = `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.email || "Admin";
  const agents = [...new Set([me, ...(state.people || []).map((item) => item.name)].filter(Boolean))];
  const tickets = useMemo(() => {
    const edits = state.ticketEdits || {};
    const extras = (state.ticketExtra || []).map((item) => ({ ...item, ...(edits[item.id] || {}) }));
    const stored = (state.tickets || []).map((item) => ({ ...item, ...(edits[item.id] || {}) }));
    return [...extras, ...stored];
  }, [state.ticketEdits, state.ticketExtra, state.tickets]);
  const [section, setSection] = useState("all");
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [tenant, setTenant] = useState("all");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState("ts-1001");
  const [tab, setTab] = useState("Details");
  const [picked, setPicked] = useState([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(empty);
  const [mode, setMode] = useState("");
  const [draftStatus, setDraftStatus] = useState("Open");
  const [draftAssignee, setDraftAssignee] = useState("");
  const [comment, setComment] = useState("");

  const counts = useMemo(() => ({
    total: tickets.length,
    resolved: tickets.filter((item) => item.status === "Resolved" || item.status === "Closed").length,
    open: tickets.filter((item) => item.status !== "Resolved" && item.status !== "Closed").length,
    critical: tickets.filter((item) => item.priority === "Critical").length,
  }), [tickets]);

  const tenants = useMemo(() => [...new Set(tickets.map((item) => item.tenant))].sort(), [tickets]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((item) => {
      const hay = `${item.number} ${item.subject} ${item.tenant}`.toLowerCase();
      return (section === "all" || item.status === section)
        && hay.includes(q)
        && (priority === "all" || item.priority === priority)
        && (status === "all" || item.status === status)
        && (tenant === "all" || item.tenant === tenant)
        && (category === "all" || item.category === category);
    });
  }, [category, priority, query, section, status, tenant, tickets]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = tickets.find((item) => item.id === selectedId) || null;

  useEffect(() => {
    setPage(1);
  }, [query, section, priority, status, tenant, category, pageSize]);

  function openTicket(item) {
    setSelectedId(item.id);
    setTab("Details");
    setDraftStatus(item.status);
    setDraftAssignee(item.assignee);
  }

  function note(title, detail) {
    return { title, detail, when: "Just now" };
  }

  function submit(event) {
    event.preventDefault();
    addSupportTicket(form);
    setForm(empty);
    setCreating(false);
    setSection("all");
    setPage(1);
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Support & Issues</h1>
          <p>Manage support tickets, track issues and ensure timely resolution</p>
        </div>
        <div className="row-actions">
          <span className="chip">Live</span>
          <button type="button" className="primary" onClick={() => setCreating(true)}>+ New Support Ticket</button>
        </div>
      </header>

      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="headset" /></span><div><p>Total Tickets</p><strong>{counts.total.toLocaleString("en-IN")}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="doc" /></span><div><p>Resolved</p><strong>{counts.resolved.toLocaleString("en-IN")}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="bell" /></span><div><p>Open Tickets</p><strong>{counts.open.toLocaleString("en-IN")}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="bell" /></span><div><p>Critical</p><strong>{counts.critical}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="chart" /></span><div><p>Avg Resolution</p><strong>—</strong></div></div></article>
      </section>

      <div className="section-tabs">
        {TABS.map(([id, label]) => <button key={id} type="button" className={section === id ? "on" : ""} onClick={() => setSection(id)}>{label}</button>)}
      </div>

      <div className="filters">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tickets by subject, tenant or ticket ID..." />
        <select aria-label="All Priority" value={priority} onChange={(event) => setPriority(event.target.value)}>
          <option value="all">All Priority</option>
          {PRIORITIES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">All Status</option>
          {STATUSES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="All Tenants" value={tenant} onChange={(event) => setTenant(event.target.value)}>
          <option value="all">All Tenants</option>
          {tenants.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="All Categories" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="all">All Categories</option>
          {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <button type="button" className="ghost" onClick={() => { setQuery(""); setPriority("all"); setStatus("all"); setTenant("all"); setCategory("all"); }}>Clear</button>
      </div>

      <article className="card">
        <div className="table-scroll">
          <table className="dense">
            <thead>
              <tr>
                <th><input type="checkbox" aria-label="Select page" checked={visible.length > 0 && visible.every((item) => picked.includes(item.id))} onChange={() => {
                  const ids = visible.map((item) => item.id);
                  const allOn = ids.every((id) => picked.includes(id));
                  setPicked(allOn ? picked.filter((id) => !ids.includes(id)) : [...new Set([...picked, ...ids])]);
                }} /></th>
                <th>#</th><th>Subject</th><th>Tenant</th><th>Priority</th><th>Status</th><th>Assigned To</th><th>Created At</th><th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item, index) => (
                <tr key={item.id} className={item.id === selectedId ? "picked" : ""} onClick={() => openTicket(item)}>
                  <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.number}`} checked={picked.includes(item.id)} onChange={() => setPicked((ids) => (ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id]))} /></td>
                  <td>{(current - 1) * pageSize + index + 1}</td>
                  <td><span className="name-cell"><span><strong className="linkish">#{item.number}</strong><small>{item.subject}</small></span></span></td>
                  <td>{item.tenant}</td>
                  <td><span className={priorityClass(item.priority)}>{item.priority}</span></td>
                  <td><span className={statusClass(item.status)}>{item.status}</span></td>
                  <td><span className="name-cell"><i className="mark type-tenant">{initials(item.assignee)}</i><span>{item.assignee}</span></span></td>
                  <td><span className="name-cell"><span><strong>{item.when.split(",")[0]}</strong><small>{item.when.split(",")[1]}</small></span></span></td>
                  <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.number}`}>⋮</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="tickets" onPage={setPage} onPageSize={setPageSize} />
      </article>

      {creating ? (
        <Modal title="New Support Ticket" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Subject<input value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} required /></label>
            <label>Description<textarea rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></label>
            <label>Tenant
              <select value={form.tenant} onChange={(event) => setForm({ ...form, tenant: event.target.value })}>
                {state.tenants.map((item) => <option key={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label>Priority
              <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
                {PRIORITIES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Category
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Assign to
              <select value={form.assignee} onChange={(event) => setForm({ ...form, assignee: event.target.value })}>
                {agents.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <div className="form-actions">
              <button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button>
              <button className="primary" type="submit">Create Ticket</button>
            </div>
          </form>
        </Modal>
      ) : null}

      {selected ? (
        <Drawer title={selected.number} onClose={() => setSelectedId(null)}>
          <header className="ticket-hero">
            <div>
              <p>#{selected.number}</p>
              <strong>{selected.subject}</strong>
              <small>{selected.when} · {selected.reporter}</small>
            </div>
            <span className={priorityClass(selected.priority)}>{selected.priority}</span>
            <button type="button" className="icon-btn light" aria-label="Close" onClick={() => setSelectedId(null)}>×</button>
          </header>
          <div className="tabs">
            {["Details", "Activity", "Attachments"].map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}
          </div>
          {tab === "Details" ? (
            <>
              <dl className="facts">
                <div><dt>Tenant</dt><dd>{selected.tenant}</dd></div>
                <div><dt>Category</dt><dd>{selected.category}</dd></div>
                <div><dt>Priority</dt><dd><span className={priorityClass(selected.priority)}>{selected.priority}</span></dd></div>
                <div><dt>Status</dt><dd><span className={statusClass(selected.status)}>{selected.status}</span></dd></div>
                <div><dt>Assigned To</dt><dd>{selected.assignee}</dd></div>
                <div><dt>SLA</dt><dd className={selected.overdue ? "sla-over" : ""}>{selected.sla}</dd></div>
              </dl>
              <h3>Ticket Description</h3>
              <p className="desc-box">{selected.description}</p>
            </>
          ) : null}
          {tab === "Activity" ? (
            <ul className="plain-list">
              {(selected.activity || []).map((item, index) => <li key={`${item.title}-${index}`}><strong>{item.title}</strong><span>{item.detail}</span><em>{item.when}</em></li>)}
            </ul>
          ) : null}
          {tab === "Attachments" ? (
            selected.attachments?.length ? (
              <ul className="plain-list">{selected.attachments.map((file) => <li key={file}><strong>{file}</strong><span>Attached to this ticket</span></li>)}</ul>
            ) : <p className="muted">No attachments yet.</p>
          ) : null}
          <h3>Actions</h3>
          <div className="action-grid">
            <button type="button" className="primary" onClick={() => { setDraftStatus(selected.status); setMode("status"); }}>Update Status</button>
            <button type="button" className="ghost" onClick={() => { setComment(""); setMode("comment"); }}>Add Comment</button>
            <button type="button" className="ghost" onClick={() => { setDraftAssignee(selected.assignee); setMode("assign"); }}>Assign to Team</button>
            <button type="button" className="ghost" onClick={() => updateSupportTicket(selected.id, { status: "Closed", activity: [note("Ticket closed", `Closed by ${me}`), ...(selected.activity || [])] })}>Close Ticket</button>
          </div>
        </Drawer>
      ) : null}

      {mode === "status" && selected ? (
        <Modal title="Update Status" onClose={() => setMode("")}>
          <form className="form" onSubmit={(event) => { event.preventDefault(); updateSupportTicket(selected.id, { status: draftStatus, activity: [note("Status updated", `Changed to ${draftStatus}`), ...(selected.activity || [])] }); setMode(""); }}>
            <label>Status
              <select value={draftStatus} onChange={(event) => setDraftStatus(event.target.value)}>
                {STATUSES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setMode("")}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
      {mode === "comment" && selected ? (
        <Modal title="Add Comment" onClose={() => setMode("")}>
          <form className="form" onSubmit={(event) => { event.preventDefault(); updateSupportTicket(selected.id, { activity: [note("Comment", comment.trim()), ...(selected.activity || [])] }); setMode(""); }}>
            <label>Comment<textarea rows={3} value={comment} onChange={(event) => setComment(event.target.value)} required /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setMode("")}>Cancel</button><button className="primary" type="submit">Add</button></div>
          </form>
        </Modal>
      ) : null}
      {mode === "assign" && selected ? (
        <Modal title="Assign to Team" onClose={() => setMode("")}>
          <form className="form" onSubmit={(event) => { event.preventDefault(); updateSupportTicket(selected.id, { assignee: draftAssignee, activity: [note("Assigned", `Assigned to ${draftAssignee}`), ...(selected.activity || [])] }); setMode(""); }}>
            <label>Teammate
              <select value={draftAssignee} onChange={(event) => setDraftAssignee(event.target.value)}>
                {agents.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setMode("")}>Cancel</button><button className="primary" type="submit">Assign</button></div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

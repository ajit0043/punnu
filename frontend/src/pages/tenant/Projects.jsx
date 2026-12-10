import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { inr, prettyDate } from "../../data/platform";
import { workspaceLabel } from "../../data/workspace";
import { usePlatform } from "../../platform";

const TYPES = ["Commercial", "Industrial", "Residential", "Infrastructure", "Technology"];
const STATUSES = ["Active", "Completed", "On Hold", "Planning", "Delayed"];
const empty = { name: "", partyId: "", location: "", type: "Commercial", status: "Planning", value: "", start: "", end: "", manager: "", description: "" };

function barClass(status) {
  if (status === "On Hold") return "orange";
  if (status === "Planning") return "blue";
  if (status === "Delayed") return "red";
  return "green";
}

export default function TenantProjects() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addWorkProject, updateWorkProject } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const tenant = state.tenants.find((item) => item.id === tenantId);
  const [section, setSection] = useState("all");
  const [view, setView] = useState("list");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [client, setClient] = useState("all");
  const [type, setType] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const parties = useMemo(() => (state.parties || []).filter((item) => !tenantId || item.ownerId === tenantId), [state.parties, tenantId]);
  const owned = useMemo(() => (state.workProjects || []).filter((item) => item.ownerId === tenantId), [state.workProjects, tenantId]);
  const counts = useMemo(() => ({
    all: owned.length,
    Active: owned.filter((item) => item.status === "Active").length,
    Completed: owned.filter((item) => item.status === "Completed").length,
    "On Hold": owned.filter((item) => item.status === "On Hold").length,
    Planning: owned.filter((item) => item.status === "Planning").length,
    value: owned.reduce((sum, item) => sum + Number(item.value || 0), 0),
  }), [owned, tenantId]);

  const clients = useMemo(() => [...new Set(owned.map((item) => item.client))].sort(), [owned]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return owned.filter((item) => {
      const hay = `${item.name} ${item.client} ${item.location} ${item.code}`.toLowerCase();
      return hay.includes(q)
        && (section === "all" || item.status === section)
        && (status === "all" || item.status === status)
        && (client === "all" || item.client === client)
        && (type === "all" || item.type === type);
    });
  }, [client, owned, query, section, status, type]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const editing = owned.find((item) => item.id === editingId) || null;

  useEffect(() => { setPage(1); }, [query, section, status, client, type, pageSize, tenantId]);

  useEffect(() => {
    const partyId = params.get("party");
    if (!partyId) return;
    setForm((current) => ({ ...current, partyId }));
    setCreating(true);
  }, [params]);

  function submit(event) {
    event.preventDefault();
    const party = parties.find((item) => item.id === form.partyId);
    if (!party) {
      setError("Select a party first. Projects belong to a party.");
      return;
    }
    addWorkProject({ ...form, ownerId: tenantId, client: party.name, partyId: party.id });
    setForm(empty);
    setError("");
    setCreating(false);
    setSection("all");
  }

  function saveEdit(event) {
    event.preventDefault();
    updateWorkProject(editing.id, { ...draft, value: Number(draft.value) || 0, progress: Number(draft.progress) || 0 });
    setEditingId("");
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Projects</h1>
          <p>Manage all your projects, track progress, budgets, and team performance</p>
        </div>
        <button type="button" className="primary" onClick={() => { setError(""); setForm(empty); setCreating(true); }}>+ Add New Project</button>
      </header>

      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="building" /></span><div><p>Total Projects</p><strong>{counts.all}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="doc" /></span><div><p>Active Projects</p><strong>{counts.Active}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="layers" /></span><div><p>Completed Projects</p><strong>{counts.Completed}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="bell" /></span><div><p>On Hold Projects</p><strong>{counts["On Hold"]}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="rupee" /></span><div><p>Total Project Value</p><strong>{inr(counts.value)}</strong></div></div></article>
      </section>

      <div className="section-tabs">
        {[["all", `All Projects (${counts.all})`], ["Active", `Active (${counts.Active})`], ["Completed", `Completed (${counts.Completed})`], ["On Hold", `On Hold (${counts["On Hold"]})`], ["Planning", `Planning (${counts.Planning})`]].map(([id, label]) => (
          <button key={id} type="button" className={section === id ? "on" : ""} onClick={() => setSection(id)}>{label}</button>
        ))}
        <span className="view-switch">
          <button type="button" className={view === "list" ? "on" : ""} onClick={() => setView("list")}>List View</button>
          <button type="button" className={view === "kanban" ? "on" : ""} onClick={() => setView("kanban")}>Kanban View</button>
          <button type="button" className={view === "gantt" ? "on" : ""} onClick={() => setView("gantt")}>Gantt View</button>
        </span>
      </div>

      <div className="filters">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects by name, client, location..." />
        <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">All Status</option>
          {STATUSES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="All Clients" value={client} onChange={(event) => setClient(event.target.value)}>
          <option value="all">All Clients</option>
          {clients.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="All Project Types" value={type} onChange={(event) => setType(event.target.value)}>
          <option value="all">All Project Types</option>
          {TYPES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <span className="chip">Live</span>
        <button type="button" className="ghost" onClick={() => { setQuery(""); setStatus("all"); setClient("all"); setType("all"); }}>Filter</button>
      </div>

      <article className="card parties-card">
          {view === "list" ? (
            <div className="table-scroll">
              <table className="dense parties-table">
                <thead><tr><th className="num">#</th><th>Project Name</th><th>Client</th><th>Location</th><th>Start Date</th><th>End Date</th><th>Status</th><th>Progress</th><th>Value</th></tr></thead>
                <tbody>
                  {visible.map((item, index) => (
                    <tr key={item.id}>
                      <td className="num muted">{(current - 1) * pageSize + index + 1}</td>
                      <td>
                        <Link className="name-cell project-link" to={`/workspace/projects/${item.id}`}>
                          <i className="mark sm type-tenant"><Icon name="building" /></i>
                          <span><strong>{item.name}</strong><small>{item.code}</small></span>
                        </Link>
                      </td>
                      <td>{item.client}</td>
                      <td>{item.location}</td>
                      <td>{prettyDate(item.start)}</td>
                      <td>{prettyDate(item.end)}</td>
                      <td><span className={`status status-${item.status.toLowerCase().replace(" ", "-")}`}>{item.status}</span></td>
                      <td><span className="meter"><i className={barClass(item.status)} style={{ width: `${item.progress}%` }} /></span> {item.progress}%</td>
                      <td>{inr(item.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {view === "kanban" ? (
            <div className="kanban">
              {STATUSES.map((name) => (
                <section key={name}>
                  <h3>{name}</h3>
                  {rows.filter((item) => item.status === name).map((item) => (
                    <button key={item.id} type="button" onClick={() => navigate(`/workspace/projects/${item.id}`)}>
                      <strong>{item.name}</strong>
                      <small>{item.client} · {item.progress}%</small>
                    </button>
                  ))}
                </section>
              ))}
            </div>
          ) : null}
          {view === "gantt" ? (
            <ul className="gantt">
              {rows.map((item) => (
                <li key={item.id}>
                  <Link to={`/workspace/projects/${item.id}`}>{item.name}</Link>
                  <div><i className={barClass(item.status)} style={{ width: `${Math.max(item.progress, 8)}%` }} /></div>
                  <em>{prettyDate(item.start)} – {prettyDate(item.end)}</em>
                </li>
              ))}
            </ul>
          ) : null}
          {rows.length === 0 ? <p className="empty">No projects for {workspaceLabel(tenant?.name)} yet.</p> : null}
          {view === "list" ? <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="projects" onPage={setPage} onPageSize={setPageSize} /> : null}
      </article>

      {creating ? (
        <Modal
          className="tenant-modal"
          title="Add Project"
          lead={parties.length ? `This project will sit under a party in ${workspaceLabel(tenant?.name) || "this workspace"}.` : "Create a party first. Every project belongs to a party."}
          onClose={() => setCreating(false)}
        >
          {parties.length ? (
            <form className="tenant-form" onSubmit={submit}>
              <div className="tenant-form-body">
                <section>
                  <h3>Party</h3>
                  <div className="tenant-fields">
                    <label className="span-2">Party
                      <select value={form.partyId} onChange={(event) => setForm({ ...form, partyId: event.target.value })} required>
                        <option value="">Select party</option>
                        {parties.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.type}</option>)}
                      </select>
                    </label>
                  </div>
                </section>
                <section>
                  <h3>Project</h3>
                  <div className="tenant-fields">
                    <label className="span-2">Project name
                      <input value={form.name} placeholder="e.g. Warehouse Block A" onChange={(event) => setForm({ ...form, name: event.target.value })} required />
                    </label>
                    <label>Location
                      <input value={form.location} placeholder="City / site" onChange={(event) => setForm({ ...form, location: event.target.value })} />
                    </label>
                    <label>Value (₹)
                      <input type="number" min="0" value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} />
                    </label>
                    <label>Type
                      <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                        {TYPES.map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </label>
                    <label>Status
                      <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                        {STATUSES.map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </label>
                    <label>Start
                      <input type="date" value={form.start} onChange={(event) => setForm({ ...form, start: event.target.value })} />
                    </label>
                    <label>End
                      <input type="date" value={form.end} onChange={(event) => setForm({ ...form, end: event.target.value })} />
                    </label>
                    <label className="span-2">Manager
                      <input value={form.manager} placeholder="Optional" onChange={(event) => setForm({ ...form, manager: event.target.value })} />
                    </label>
                    <label className="span-2">Description
                      <textarea rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
                    </label>
                  </div>
                </section>
              </div>
              {error ? <p className="form-error tenant-form-error">{error}</p> : null}
              <div className="form-actions tenant-form-actions">
                <button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button>
                <button className="primary" type="submit">Create project</button>
              </div>
            </form>
          ) : (
            <div className="tenant-form">
              <div className="tenant-form-body">
                <p>Add the client or company in Parties, then come back to create the project under that party.</p>
              </div>
              <div className="form-actions tenant-form-actions">
                <button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button>
                <Link className="primary" to="/workspace/parties" style={{ display: "inline-grid", placeItems: "center", textDecoration: "none" }}>Go to Parties</Link>
              </div>
            </div>
          )}
        </Modal>
      ) : null}

      {editing && draft ? (
        <Modal title="Edit Project" onClose={() => setEditingId("")}>
          <form className="form" onSubmit={saveEdit}>
            <label>Name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
            <label>Party
              <select value={draft.partyId || ""} onChange={(event) => {
                const party = parties.find((item) => item.id === event.target.value);
                setDraft({ ...draft, partyId: event.target.value, client: party?.name || draft.client });
              }}>
                <option value="">Select party</option>
                {parties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label>Location<input value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} /></label>
            <label>Manager<input value={draft.manager} onChange={(event) => setDraft({ ...draft, manager: event.target.value })} /></label>
            <label>Progress %<input type="number" min="0" max="100" value={draft.progress} onChange={(event) => setDraft({ ...draft, progress: event.target.value })} /></label>
            <label>Value<input type="number" min="0" value={draft.value} onChange={(event) => setDraft({ ...draft, value: event.target.value })} /></label>
            <label>Status
              <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>
                {STATUSES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Description<textarea rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setEditingId("")}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

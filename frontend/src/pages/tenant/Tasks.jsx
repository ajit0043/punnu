import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { prettyDate } from "../../data/platform";
import { useAuth } from "../../auth";
import { usePlatform } from "../../platform";

const STATUSES = ["Completed", "In Progress", "Pending", "Overdue"];
const PRIORITIES = ["High", "Medium", "Low"];
const empty = { name: "", milestone: "", assignee: "", priority: "Medium", status: "Pending", start: "", end: "", summary: "" };

function initials(name) {
  return name.split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function priorityClass(priority) {
  if (priority === "High") return "role-pill pri-critical";
  if (priority === "Low") return "role-pill pri-low";
  return "role-pill pri-high";
}

function statusClass(status) {
  if (status === "Completed") return "status status-read";
  if (status === "In Progress") return "status status-planning";
  if (status === "Overdue") return "status status-unread";
  return "status status-pending";
}

function barClass(status) {
  if (status === "In Progress") return "blue";
  if (status === "Pending") return "orange";
  if (status === "Overdue") return "red";
  return "green";
}

export default function TenantTasks() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { state, setWorkspaceTenant, addWorkTask, updateWorkTask, updateWorkProject } = usePlatform();
  const me = `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.email || "";
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [view, setView] = useState("list");
  const [scope, setScope] = useState("all");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [milestone, setMilestone] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState("wt-1");
  const [tab, setTab] = useState("Details");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(null);
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const project = projects.find((item) => item.id === projectId) || projects[0] || null;
  const tasks = useMemo(() => {
    if (!project) return state.workTasks || [];
    return (state.workTasks || []).filter((item) => item.project === project.name || item.code === project.code || item.projectId === project.id);
  }, [project, state.workTasks]);

  const counts = useMemo(() => ({
    total: tasks.length,
    completed: tasks.filter((item) => item.status === "Completed").length,
    progress: tasks.filter((item) => item.status === "In Progress").length,
    pending: tasks.filter((item) => item.status === "Pending").length,
    overdue: tasks.filter((item) => item.status === "Overdue").length,
  }), [tasks]);

  const milestones = useMemo(() => [...new Set(tasks.map((item) => item.milestone))], [tasks]);
  const assignees = useMemo(() => [...new Set(tasks.map((item) => item.assignee))].sort(), [tasks]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((item) => {
      const hay = `${item.name} ${item.milestone} ${item.assignee}`.toLowerCase();
      const mine = me && item.assignee === me;
      const created = me && item.createdBy === me;
      return hay.includes(q)
        && (view !== "mine" || mine)
        && (scope === "all" || (scope === "mine" && mine) || (scope === "created" && created))
        && (status === "all" || item.status === status)
        && (priority === "all" || item.priority === priority)
        && (assignee === "all" || item.assignee === assignee)
        && (milestone === "all" || item.milestone === milestone);
    });
  }, [assignee, me, milestone, priority, query, scope, status, tasks, view]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = tasks.find((item) => item.id === selectedId) || null;

  useEffect(() => { setPage(1); }, [query, status, priority, assignee, milestone, scope, view, pageSize, projectId]);

  function exportTasks() {
    const lines = ["name,milestone,assignee,priority,start,end,status,progress", ...rows.map((item) => [item.name, item.milestone, item.assignee, item.priority, item.start, item.end, item.status, item.progress].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tasks.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function submit(event) {
    event.preventDefault();
    if (!project) return;
    addWorkTask({ ...form, projectId: project.id, project: project.name, code: project.code, createdBy: me });
    setForm(empty);
    setCreating(false);
    setPage(1);
  }

  function saveEdit(event) {
    event.preventDefault();
    updateWorkTask(selected.id, { ...draft, progress: Number(draft.progress) || 0, estimated: Number(draft.estimated) || 0, actual: Number(draft.actual) || 0, history: [{ title: "Task edited", when: "Just now" }, ...(selected.history || [])] });
    setEditing(false);
  }

  if (!project) return <section className="page"><h1>Tasks</h1><p className="empty">Add a project before assigning tasks.</p></section>;

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Tasks</h1>
          <p>Manage project tasks, assign team members, track progress, and ensure on-time delivery</p>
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
          <button type="button" className="primary" onClick={() => setCreating(true)}>+ Add Task</button>
        </div>
      </header>

      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="doc" /></span><div><p>Total Tasks</p><strong>{counts.total}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="doc" /></span><div><p>Completed</p><strong>{counts.completed}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="chart" /></span><div><p>In Progress</p><strong>{counts.progress}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="bell" /></span><div><p>Pending</p><strong>{counts.pending}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="bell" /></span><div><p>Overdue</p><strong>{counts.overdue}</strong></div></div></article>
      </section>

      <div className="section-tabs">
        <button type="button" className={view === "list" ? "on" : ""} onClick={() => setView("list")}>List View</button>
        <button type="button" className={view === "kanban" ? "on" : ""} onClick={() => setView("kanban")}>Kanban View</button>
        <button type="button" className={view === "calendar" ? "on" : ""} onClick={() => setView("calendar")}>Calendar View</button>
        <button type="button" className={view === "mine" ? "on" : ""} onClick={() => setView("mine")}>My Tasks</button>
        <span className="view-switch">
          {[["all", "All Tasks"], ["mine", "Assigned to Me"], ["created", "Created by Me"]].map(([id, label]) => (
            <button key={id} type="button" className={scope === id ? "on" : ""} onClick={() => setScope(id)}>{label}</button>
          ))}
        </span>
      </div>

      <div className="filters">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks by name, milestone, or assignee..." />
        <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All Status</option>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="All Priorities" value={priority} onChange={(event) => setPriority(event.target.value)}><option value="all">All Priorities</option>{PRIORITIES.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="All Assignees" value={assignee} onChange={(event) => setAssignee(event.target.value)}><option value="all">All Assignees</option>{assignees.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="All Milestones" value={milestone} onChange={(event) => setMilestone(event.target.value)}><option value="all">All Milestones</option>{milestones.map((item) => <option key={item}>{item}</option>)}</select>
        <span className="chip">Live</span>
        <button type="button" className="ghost" onClick={() => { setQuery(""); setStatus("all"); setPriority("all"); setAssignee("all"); setMilestone("all"); }}>Filter</button>
        <button type="button" className="ghost" onClick={exportTasks}>Export</button>
      </div>

      <div className="plan-layout wide">
        <article className="card">
          {view === "kanban" ? (
            <div className="kanban four">
              {STATUSES.map((name) => (
                <section key={name}><h3>{name}</h3>{rows.filter((item) => item.status === name).slice(0, 8).map((item) => <button key={item.id} type="button" className={selected?.id === item.id ? "on" : ""} onClick={() => navigate(`/workspace/tasks/${item.id}`)}><strong>{item.name}</strong><small>{item.assignee} · {item.progress}%</small></button>)}</section>
              ))}
            </div>
          ) : null}
          {view === "calendar" ? (
            <ul className="plain-list">{rows.slice(0, 12).map((item) => <li key={item.id} onClick={() => navigate(`/workspace/tasks/${item.id}`)}><strong>{prettyDate(item.start)}</strong><span>{item.name}</span><em>{item.status}</em></li>)}</ul>
          ) : null}
          {view === "list" || view === "mine" ? (
            <div className="table-scroll">
              <table className="dense">
                <thead><tr><th /><th>#</th><th>Task Name</th><th>Project / Milestone</th><th>Assignee</th><th>Priority</th><th>Start Date</th><th>End Date</th><th>Status</th><th>Progress</th><th /></tr></thead>
                <tbody>
                  {visible.map((item, index) => (
                    <tr key={item.id} className={selected?.id === item.id ? "picked" : ""} onClick={() => navigate(`/workspace/tasks/${item.id}`)}>
                      <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.name}`} /></td>
                      <td>{(current - 1) * pageSize + index + 1}</td>
                      <td><strong>{item.name}</strong></td>
                      <td><span className="name-cell"><span><strong>{item.project}</strong><small>{item.milestone}</small></span></span></td>
                      <td><span className="name-cell"><i className="mark type-tenant">{initials(item.assignee)}</i><span>{item.assignee}</span></span></td>
                      <td><span className={priorityClass(item.priority)}>{item.priority}</span></td>
                      <td>{prettyDate(item.start)}</td>
                      <td>{prettyDate(item.end)}</td>
                      <td><span className={statusClass(item.status)}>{item.status}</span></td>
                      <td><span className="meter"><i className={barClass(item.status)} style={{ width: `${item.progress}%` }} /></span> {item.progress}%</td>
                      <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.name}`}>⋮</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {view === "list" || view === "mine" ? <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="tasks" onPage={setPage} onPageSize={setPageSize} /> : null}
        </article>

      </div>

      {creating ? (
        <Modal title="Add Task" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Task name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
            <label>Summary<input value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} /></label>
            <label>Milestone
              <select value={form.milestone} onChange={(event) => setForm({ ...form, milestone: event.target.value })}>
                {["Site Preparation", "Foundation Work", "Superstructure", "Interior Work", "Final Handover"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Assignee
              <select value={form.assignee} onChange={(event) => setForm({ ...form, assignee: event.target.value })}>
                <option value="">Select assignee</option>
                {[me, ...(state.teamMembers || []).map((item) => item.name)].filter(Boolean).filter((item, index, list) => list.indexOf(item) === index).map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Priority
              <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>{PRIORITIES.map((item) => <option key={item}>{item}</option>)}</select>
            </label>
            <label>Status
              <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select>
            </label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">Add Task</button></div>
          </form>
        </Modal>
      ) : null}

      {editing && selected && draft ? (
        <Modal title="Edit Task" onClose={() => setEditing(false)}>
          <form className="form" onSubmit={saveEdit}>
            <label>Name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
            <label>Assignee
              <select value={draft.assignee} onChange={(event) => setDraft({ ...draft, assignee: event.target.value })}>
                <option value="">Select assignee</option>
                {[me, ...(state.teamMembers || []).map((item) => item.name)].filter(Boolean).filter((item, index, list) => list.indexOf(item) === index).map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Status
              <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select>
            </label>
            <label>Priority
              <select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value })}>{PRIORITIES.map((item) => <option key={item}>{item}</option>)}</select>
            </label>
            <label>Progress %<input type="number" min="0" max="100" value={draft.progress} onChange={(event) => setDraft({ ...draft, progress: event.target.value })} /></label>
            <label>Estimated hours<input type="number" min="0" value={draft.estimated} onChange={(event) => setDraft({ ...draft, estimated: event.target.value })} /></label>
            <label>Actual hours<input type="number" min="0" value={draft.actual} onChange={(event) => setDraft({ ...draft, actual: event.target.value })} /></label>
            <label>Description<textarea rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import { inr, prettyDate } from "../../data/platform";
import { usePlatform } from "../../platform";

const TABS = ["Planning", "Gantt"];
const MONTHS = ["Jan 2025", "Feb 2025", "Mar 2025", "Apr 2025", "May 2025", "Jun 2025", "Jul 2025", "Aug 2025", "Sep 2025"];
const RANGE_START = Date.parse("2025-01-01");
const RANGE_END = Date.parse("2025-09-30");
const SPAN = (RANGE_END - RANGE_START) / 86400000;
const TODAY = Date.parse("2025-02-10");
const empty = { name: "", code: "", start: "", end: "", status: "Pending", type: "Site", parent: "" };

function days(start, end) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
}

function place(start, end) {
  const left = ((Date.parse(start) - RANGE_START) / 86400000) / SPAN * 100;
  const width = Math.max(((Date.parse(end) - Date.parse(start)) / 86400000) / SPAN * 100, 1.4);
  return { left: `${Math.max(left, 0)}%`, width: `${width}%` };
}

function tone(status) {
  if (status === "Completed") return "done";
  if (status === "In Progress") return "doing";
  if (status === "Overdue") return "late";
  return "todo";
}

function statusClass(status) {
  if (status === "Completed") return "status status-read";
  if (status === "In Progress") return "status status-planning";
  if (status === "Overdue") return "status status-unread";
  return "status status-pending";
}

export default function Planning() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addPlanTask, updateWorkProject } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState(params.get("tab") === "gantt" || location.pathname.endsWith("/gantt") ? "Gantt" : "Planning");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [zoom, setZoom] = useState(100);
  const [collapsed, setCollapsed] = useState([]);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  useEffect(() => {
    if (params.get("tab") === "gantt" || location.pathname.endsWith("/gantt")) setTab("Gantt");
    else if (params.get("tab") === "planning") setTab("Planning");
  }, [params, location.pathname]);

  function pickTab(next) {
    setTab(next);
    const nextParams = new URLSearchParams(params);
    nextParams.set("tab", next === "Gantt" ? "gantt" : "planning");
    navigate({ pathname: "/workspace/planning", search: nextParams.toString() }, { replace: true });
  }

  const project = projects.find((item) => item.id === projectId) || projects[0] || null;
  const tasks = useMemo(() => {
    if (!project) return [];
    return (state.planTasks || []).filter((item) => item.projectId === project.id);
  }, [project, state.planTasks]);

  const counts = useMemo(() => ({
    total: tasks.length,
    completed: tasks.filter((item) => item.status === "Completed").length,
    progress: tasks.filter((item) => item.status === "In Progress").length,
    pending: tasks.filter((item) => item.status === "Pending").length,
    overdue: tasks.filter((item) => item.status === "Overdue").length,
    resources: project?.team?.length || 0,
  }), [project, tasks]);

  const visible = tasks.filter((item) => {
    const hay = `${item.code} ${item.name}`.toLowerCase();
    const hidden = item.parent && collapsed.includes(item.parent);
    return !hidden && hay.includes(query.trim().toLowerCase()) && (type === "all" || item.type === type) && (status === "all" || item.status === status);
  });
  const todayLeft = `${((TODAY - RANGE_START) / 86400000) / SPAN * 100}%`;

  function toggle(code) {
    setCollapsed((codes) => (codes.includes(code) ? codes.filter((item) => item !== code) : [...codes, code]));
  }

  function exportTasks() {
    const lines = ["code,name,start,end,days,status", ...visible.map((item) => [item.code, item.name, item.start, item.end, days(item.start, item.end), item.status].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "project-plan.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function submit(event) {
    event.preventDefault();
    addPlanTask({ ...form, projectId: project.id });
    setForm(empty);
    setCreating(false);
  }

  function saveProject(event) {
    event.preventDefault();
    updateWorkProject(project.id, { ...draft, progress: Number(draft.progress) || 0, value: Number(draft.value) || 0 });
    setEditing(false);
  }

  if (!project) {
    return (
      <section className="page">
        <header className="page-head">
          <div>
            <h1>Project Planning</h1>
            <p>Plan the work, then switch to Gantt for the timeline</p>
          </div>
        </header>
        <div className="section-tabs">
          {TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => pickTab(item)}>{item}</button>)}
        </div>
        <p className="empty">Add a project before building a schedule.</p>
      </section>
    );
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Project Planning</h1>
          <p>Plan the work, then switch to Gantt for the timeline</p>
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
          <button type="button" className="ghost" onClick={() => navigate(`/workspace/projects/${project.id}`)}>Project details</button>
          <button type="button" className="ghost" onClick={() => { setDraft({ name: project.name, progress: project.progress, value: project.value, manager: project.manager, description: project.description }); setEditing(true); }}>Edit Project</button>
          <button type="button" className="primary" onClick={() => setCreating(true)}>+ Add Task</button>
        </div>
      </header>

      <div className="section-tabs">
        {TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => pickTab(item)}>{item}</button>)}
      </div>

      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="doc" /></span><div><p>Total Tasks</p><strong>{counts.total}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="doc" /></span><div><p>Completed Tasks</p><strong>{counts.completed}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="chart" /></span><div><p>In Progress</p><strong>{counts.progress}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="bell" /></span><div><p>Pending Tasks</p><strong>{counts.pending}</strong></div></div></article>
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="users" /></span><div><p>Allocated Resources</p><strong>{counts.resources}</strong></div></div></article>
      </section>

      <div className="filters">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks..." />
        <select aria-label="All Task Types" value={type} onChange={(event) => setType(event.target.value)}>
          <option value="all">All Task Types</option>
          {["Site", "Civil", "MEP", "Finishing", "Handover"].map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">All Status</option>
          {["Completed", "In Progress", "Pending", "Overdue"].map((item) => <option key={item}>{item}</option>)}
        </select>
        <span className="chip">Live</span>
        <label className="zoom">Zoom <input type="range" min="80" max="160" value={zoom} aria-label="Zoom" onChange={(event) => setZoom(Number(event.target.value))} /></label>
        <button type="button" className="ghost" onClick={() => setZoom(100)}>Today</button>
        <span className="chip">Months</span>
        <button type="button" className="ghost" onClick={exportTasks}>Export</button>
      </div>

      <div className="plan-layout">
        <article className="card">
          {tab === "Gantt" || tab === "Planning" ? (
            <div className="table-scroll">
              <table className="dense plan-table">
                <thead>
                  <tr>
                    <th>#</th><th>Task Name</th><th>Start Date</th><th>End Date</th><th>Duration</th><th>Status</th>
                    {tab === "Gantt" ? <th className="timeline-head" style={{ minWidth: `${zoom * 5.4}px` }}>{MONTHS.map((month) => <span key={month}>{month}</span>)}</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((item) => (
                    <tr key={item.id} className={item.parent ? "" : "parent-row"} onClick={() => navigate(`/workspace/planning/${item.id}`)}>
                      <td>{item.code}</td>
                      <td>
                        {item.parent ? null : <button type="button" className="fold" aria-label={`Toggle ${item.name}`} onClick={(event) => { event.stopPropagation(); toggle(item.code); }}>{collapsed.includes(item.code) ? "▸" : "▾"}</button>}
                        <span className={item.parent ? "child-task" : ""}>{item.name}</span>
                      </td>
                      <td>{prettyDate(item.start)}</td>
                      <td>{prettyDate(item.end)}</td>
                      <td>{days(item.start, item.end)} days</td>
                      <td><span className={statusClass(item.status)}>{item.status}</span></td>
                      {tab === "Gantt" ? (
                        <td className="track">
                          <i className={`plan-bar ${tone(item.status)}`} style={place(item.start, item.end)} />
                          {item.code === "2" ? <i className="plan-diamond" style={{ left: place(item.start, item.end).left }} /> : null}
                          <i className={visible[0]?.id === item.id ? "today-line labeled" : "today-line"} style={{ left: todayLeft }} />
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </article>
      </div>

      {creating ? (
        <Modal title="Add Task" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Task name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
            <label>WBS code<input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} required /></label>
            <label>Start<input type="date" value={form.start} onChange={(event) => setForm({ ...form, start: event.target.value })} required /></label>
            <label>End<input type="date" value={form.end} onChange={(event) => setForm({ ...form, end: event.target.value })} required /></label>
            <label>Status
              <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                {["Pending", "In Progress", "Completed", "Overdue"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Type
              <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                {["Site", "Civil", "MEP", "Finishing", "Handover"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">Add Task</button></div>
          </form>
        </Modal>
      ) : null}

      {editing && draft ? (
        <Modal title="Edit Project" onClose={() => setEditing(false)}>
          <form className="form" onSubmit={saveProject}>
            <label>Name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
            <label>Manager<input value={draft.manager} onChange={(event) => setDraft({ ...draft, manager: event.target.value })} /></label>
            <label>Progress %<input type="number" min="0" max="100" value={draft.progress} onChange={(event) => setDraft({ ...draft, progress: event.target.value })} /></label>
            <label>Value<input type="number" min="0" value={draft.value} onChange={(event) => setDraft({ ...draft, value: event.target.value })} /></label>
            <label>Description<textarea rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

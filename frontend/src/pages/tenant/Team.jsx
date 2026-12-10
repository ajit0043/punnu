import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ShareDonut } from "../../components/Charts";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { prettyDate } from "../../data/platform";
import { DEPARTMENTS_LIST } from "../../data/records";
import { usePlatform } from "../../platform";

const TABS = ["All Employees", "Departments", "Roles & Permissions", "Project Assignments", "Resource Allocation", "Availability", "Leave Management", "Performance", "Reports"];
const DEPARTMENTS = DEPARTMENTS_LIST;
const empty = { name: "", department: "Management", role: "Project Manager", status: "Active", phone: "", email: "", project: "" };

function memberClass(status) {
  return status === "On Leave" ? "status status-pending" : "status status-read";
}

export default function TenantTeam() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addTeamMember, updateTeamMember, updateWorkProject } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState("All Employees");
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const [role, setRole] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState(null);
  const [detailTab, setDetailTab] = useState("Overview");
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [more, setMore] = useState(false);
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(null);
  const [assignProject, setAssignProject] = useState("");
  const [fileName, setFileName] = useState("employees.xlsx");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const project = projects.find((item) => item.id === projectId) || projects[0] || null;
  const members = state.teamMembers || [];
  const projectNames = projects.map((item) => item.name);
  const totals = {
    total: members.length,
    active: members.filter((item) => item.status === "Active").length,
    onProject: members.filter((item) => item.projects?.length && item.status !== "On Leave").length,
    leave: members.filter((item) => item.status === "On Leave").length,
    rate: members.length ? Math.round((members.filter((item) => item.status === "Active").length / members.length) * 100) : 0,
  };
  const departments = Object.entries(members.reduce((acc, member) => {
    const key = member.department || "Other";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {})).map(([name, value]) => ({ key: name, label: name, name, value, color: "#3b82f6" }));
  const roles = useMemo(() => [...new Set(members.map((item) => item.role))], [members]);
  const roleGroups = useMemo(() => {
    const map = new Map();
    members.forEach((item) => map.set(item.role, (map.get(item.role) || 0) + 1));
    return [...map.entries()].map(([name, count]) => ({ name, count }));
  }, [members]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((item) => {
      const tabOk = tab === "Leave Management" ? item.status === "On Leave"
        : tab === "Project Assignments" ? item.projectLabel !== "-"
          : tab === "Availability" ? item.status === "Active"
            : true;
      const projectOk = projectFilter === "all" || item.projects?.includes(projectFilter) || (projectFilter === "none" && !item.projects?.length);
      return tabOk && projectOk && `${item.name} ${item.code} ${item.department} ${item.role}`.toLowerCase().includes(q)
        && (department === "all" || item.department === department)
        && (role === "all" || item.role === role)
        && (status === "all" || item.status === status);
    });
  }, [department, members, projectFilter, query, role, status, tab]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = members.find((item) => item.id === selectedId) || null;
  useEffect(() => { setPage(1); }, [query, department, role, projectFilter, status, pageSize, tab]);

  const listTabs = ["All Employees", "Project Assignments", "Availability", "Leave Management", "Performance"].includes(tab);

  function exportRows() {
    const lines = ["name,id,department,role,projects,joined,status", ...rows.map((item) => [item.name, item.code, item.department, item.role, item.projectLabel, item.joined, item.status].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "employees.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function submit(event) {
    event.preventDefault();
    const id = `emp-${Date.now()}`;
    addTeamMember({ ...form, id, projects: form.project ? [form.project] : [] });
    setSelectedId(id);
    setForm(empty);
    setCreating(false);
    setTab("All Employees");
    setNote(`${form.name} added.`);
  }

  function submitImport(event) {
    event.preventDefault();
    const id = `emp-${Date.now()}`;
    addTeamMember({ ...empty, id, name: `Imported ${fileName.replace(/\.[^.]+$/, "")}`, projects: [] });
    setSelectedId(id);
    setImporting(false);
    setNote(`Imported ${fileName}.`);
  }

  function saveEdit(event) {
    event.preventDefault();
    updateTeamMember(selected.id, draft);
    setEditing(false);
    setNote(`${draft.name} updated.`);
  }

  function assign(event) {
    event.preventDefault();
    const projectsOn = [...new Set([...(selected.projects || []), assignProject])];
    updateTeamMember(selected.id, { projects: projectsOn, projectLabel: `${projectsOn.length} Project${projectsOn.length > 1 ? "s" : ""}` });
    setAssigning(false);
    setNote(`${selected.name} assigned to ${assignProject}.`);
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Team &amp; Resources</h1>
          <p>Manage employees, departments, roles, project assignments and resource utilization</p>
        </div>
        <div className="row-actions">
          <span className="chip">Live</span>
          {project ? (
            <label className="project-pick">
              <select aria-label="Project" value={project.id} onChange={(event) => setProjectId(event.target.value)}>
                {projects.map((item) => <option key={item.id} value={item.id}>{item.name} {item.code}</option>)}
              </select>
              <select aria-label="Project status" value={project.status} onChange={(event) => updateWorkProject(project.id, { status: event.target.value })}>
                {["Active", "On Hold", "Planning", "Completed"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          ) : null}
          <button type="button" className="primary" onClick={() => setCreating(true)}>+ Add Employee</button>
          <button type="button" className="ghost" onClick={() => setImporting(true)}>Import</button>
          <button type="button" className="ghost" onClick={exportRows}>Export</button>
        </div>
      </header>
      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="users" /></span><div><p>Total Employees</p><strong>{totals.total}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="users" /></span><div><p>Active Employees</p><strong>{totals.active}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="layers" /></span><div><p>On Project</p><strong>{totals.onProject}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="bell" /></span><div><p>On Leave</p><strong>{totals.leave}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="chart" /></span><div><p>Resource Utilization</p><strong>{totals.rate}%</strong></div></div></article>
      </section>
      <div className="section-tabs">{TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
      {note ? <p className="banner">{note}</p> : null}

      {listTabs ? (
        <>
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, employee ID, department, role..." />
            <select aria-label="All Departments" value={department} onChange={(event) => setDepartment(event.target.value)}><option value="all">All Departments</option>{DEPARTMENTS.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Roles" value={role} onChange={(event) => setRole(event.target.value)}><option value="all">All Roles</option>{roles.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Projects" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">All Projects</option>{projectNames.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All Status</option>{["Active", "On Leave"].map((item) => <option key={item}>{item}</option>)}</select>
            <button type="button" className="ghost" onClick={() => { setQuery(""); setDepartment("all"); setRole("all"); setProjectFilter("all"); setStatus("all"); }}>Filter</button>
            <button type="button" className="ghost" onClick={exportRows}>Export</button>
          </div>
          <div className="plan-layout wide">
            <article className="card">
              <div className="table-tools"><h3>Employees ({rows.length})</h3><button type="button" className="primary" onClick={() => setCreating(true)}>+ Add Employee</button></div>
              <div className="table-scroll">
                <table className="dense">
                  <thead><tr><th /><th>#</th><th>Employee</th><th>Employee ID</th><th>Department</th><th>Role</th><th>Project(s)</th><th>Join Date</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {visible.length ? visible.map((item, index) => (
                      <tr key={item.id} className={selected?.id === item.id ? "picked" : ""} onClick={() => navigate(`/workspace/team/${item.id}`)}>
                        <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.name}`} /></td>
                        <td>{(current - 1) * pageSize + index + 1}</td>
                        <td><strong>{item.name}</strong></td>
                        <td>{item.code}</td>
                        <td>{item.department}</td>
                        <td>{item.role}</td>
                        <td>{item.projectLabel}</td>
                        <td>{prettyDate(item.joined)}</td>
                        <td><span className={memberClass(item.status)}>{item.status}</span></td>
                        <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.name}`}>⋮</button></td>
                      </tr>
                    )) : <tr><td colSpan={10}>No employees yet. Add the first person on this team.</td></tr>}
                  </tbody>
                </table>
              </div>
              <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="employees" onPage={setPage} onPageSize={setPageSize} />
            </article>
          </div>
        </>
      ) : null}

      {tab === "Departments" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Department</th><th>Employees</th><th>Share</th></tr></thead><tbody>
          {departments.map((item) => <tr key={item.name}><td>{item.name}</td><td>{item.value}</td><td>{Math.round((item.value / totals.total) * 100)}%</td></tr>)}
        </tbody></table></article>
      ) : null}
      {tab === "Roles & Permissions" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Role</th><th>Employees</th></tr></thead><tbody>
          {roleGroups.map((item) => <tr key={item.name}><td>{item.name}</td><td>{item.count}</td></tr>)}
        </tbody></table></article>
      ) : null}
      {tab === "Resource Allocation" ? (
        <article className="card">{departments.length ? departments.map((item) => (
          <div key={item.name} className="budget-row"><span>{item.name}</span><strong>{item.value}</strong><span className="meter wide"><i style={{ width: `${totals.total ? Math.round((item.value / totals.total) * 100) : 0}%`, background: item.color }} /></span></div>
        )) : <p className="empty">No allocation yet. Add employees to see utilization.</p>}</article>
      ) : null}

      {tab === "All Employees" || tab === "Reports" ? (
        members.length ? (
        <div className="boq-charts">
          <article className="card boq-card">
            <h3>Department Wise Distribution</h3>
            <ShareDonut centerValue={String(totals.total)} centerLabel="Total Employees" total={totals.total} slices={departments} />
          </article>
          <article className="card boq-card">
            <h3>Resource Utilization</h3>
            <ShareDonut centerValue={`${totals.rate}%`} centerLabel="Active rate" total={Math.max(members.length, 1)} slices={departments} />
          </article>
        </div>
        ) : tab === "Reports" ? <p className="empty">No team data to report yet.</p> : null
      ) : null}

      {creating ? (
        <Modal title="Add Employee" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
            <label>Department<select value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })}>{DEPARTMENTS.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Role<input value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} required /></label>
            <label>Project<select value={form.project} onChange={(event) => setForm({ ...form, project: event.target.value })}><option value="">Select project</option>{projectNames.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
            <label>Email<input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">Add Employee</button></div>
          </form>
        </Modal>
      ) : null}
      {importing ? (
        <Modal title="Import Employees" onClose={() => setImporting(false)}>
          <form className="form" onSubmit={submitImport}>
            <label>File name<input value={fileName} onChange={(event) => setFileName(event.target.value)} required /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setImporting(false)}>Cancel</button><button className="primary" type="submit">Import</button></div>
          </form>
        </Modal>
      ) : null}
      {editing && selected && draft ? (
        <Modal title="Edit Employee" onClose={() => setEditing(false)}>
          <form className="form" onSubmit={saveEdit}>
            <label>Name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
            <label>Role<input value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value })} required /></label>
            <label>Department<select value={draft.department} onChange={(event) => setDraft({ ...draft, department: event.target.value })}>{DEPARTMENTS.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>{["Active", "On Leave"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
      {assigning && selected ? (
        <Modal title="Assign to Project" onClose={() => setAssigning(false)}>
          <form className="form" onSubmit={assign}>
            <label>Project<select value={assignProject} onChange={(event) => setAssignProject(event.target.value)}><option value="">Select project</option>{projectNames.map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setAssigning(false)}>Cancel</button><button className="primary" type="submit">Assign</button></div>
          </form>
        </Modal>
      ) : null}
      {more && selected ? (
        <Modal title="More actions" onClose={() => setMore(false)}>
          <div className="form-actions">
            <button type="button" className="ghost" onClick={() => { updateTeamMember(selected.id, { status: selected.status === "On Leave" ? "Active" : "On Leave" }); setMore(false); setNote(`${selected.name} marked ${selected.status === "On Leave" ? "Active" : "On Leave"}.`); }}>{selected.status === "On Leave" ? "Mark Active" : "Mark On Leave"}</button>
            <button type="button" className="primary" onClick={() => setMore(false)}>Close</button>
          </div>
        </Modal>
      ) : null}
    </section>
  );
}

import { useLocation } from "react-router-dom";
import { inr, prettyDate } from "../../data/platform";
import { usePlatform } from "../../platform";

const COPY = {
  "/workspace/planning": ["Planning", "Schedules and lookahead for the open projects."],
  "/workspace/tasks": ["Tasks", "Work assigned across the tenant projects."],
  "/workspace/milestones": ["Milestones", "Approvals, civil work, interiors, and handovers."],
  "/workspace/gantt": ["Gantt Chart", "Project timelines from start date to handover."],
  "/workspace/boq": ["BOQ & Procurement", "Materials and purchase orders tied to project value."],
  "/workspace/billing": ["Client Billing", "Bills raised against the client portfolio."],
  "/workspace/payments": ["Client Payments", "Receipts recorded against client projects."],
  "/workspace/expenses": ["Expenses", "Site and office costs booked to projects."],
  "/workspace/labour": ["Labour Payments", "Wage releases scheduled by project."],
  "/workspace/vendors": ["Vendor Payments", "Supplier payments for materials and services."],
  "/workspace/team": ["Team & Resources", "People assigned to the tenant projects."],
  "/workspace/documents": ["Documents", "Drawings, bills, and site photos."],
  "/workspace/reports": ["Reports", "Recent project activity for this tenant."],
  "/workspace/settings": ["Workspace Settings", "Preferences for this tenant workspace."],
};

export default function TenantSection() {
  const { pathname, search } = useLocation();
  const { state } = usePlatform();
  const [title, intro] = COPY[pathname] || ["Workspace", "Tenant records"];
  const view = new URLSearchParams(search).get("view");
  const tenantId = state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const tasks = projects.flatMap((project) => (project.tasks || []).map((task) => ({ task, project: project.name, status: project.status })));
  const milestones = projects.flatMap((project) => (project.milestones || []).map((item) => ({ ...item, project: project.name })));
  const docs = projects.flatMap((project) => (project.docs || []).map((doc) => ({ doc, project: project.name })));
  const people = [...new Set(projects.flatMap((project) => project.team || []))];

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>{title}</h1>
          <p>{view ? `${intro} Showing ${view}.` : intro}</p>
        </div>
      </header>
      <article className="card">
        {pathname === "/workspace/reports" ? (
          <ul className="plain-list">{(state.activities || []).map((item) => <li key={item.id || item.title}><strong>{item.title || item.action}</strong><span>{item.detail || item.target}</span><em>{item.time}</em></li>)}{(state.activities || []).length ? null : <li className="muted">No activity yet.</li>}</ul>
        ) : null}
        {pathname === "/workspace/milestones" || pathname === "/workspace/planning" ? (
          <ul className="plain-list">{milestones.map((item) => <li key={`${item.project}-${item.name}`}><strong>{item.name}</strong><span>{item.project}</span><em>{item.when}</em></li>)}{milestones.length ? null : <li className="muted">No milestones yet.</li>}</ul>
        ) : null}
        {pathname === "/workspace/tasks" ? (
          <ul className="plain-list">{tasks.map((item) => <li key={`${item.project}-${item.task}`}><strong>{item.task}</strong><span>{item.project}</span><em>{item.status}</em></li>)}</ul>
        ) : null}
        {pathname === "/workspace/gantt" ? (
          <ul className="gantt">{projects.map((item) => <li key={item.id}><span>{item.name}</span><div><i className={item.status === "On Hold" ? "orange" : "green"} style={{ width: `${Math.max(item.progress, 8)}%` }} /></div><em>{prettyDate(item.start)} – {prettyDate(item.end)}</em></li>)}</ul>
        ) : null}
        {pathname === "/workspace/documents" ? (
          <ul className="plain-list">{docs.map((item) => <li key={`${item.project}-${item.doc}`}><strong>{item.doc}</strong><span>{item.project}</span></li>)}</ul>
        ) : null}
        {pathname === "/workspace/team" ? (
          <ul className="plain-list">{people.map((item) => <li key={item}><strong>{item}</strong><span>Assigned on this tenant</span></li>)}</ul>
        ) : null}
        {["/workspace/boq", "/workspace/billing", "/workspace/payments", "/workspace/expenses", "/workspace/labour", "/workspace/vendors"].includes(pathname) ? (
          <div className="table-scroll">
            <table className="dense">
              <thead><tr><th>Project</th><th>Client</th><th>Status</th><th>Value</th></tr></thead>
              <tbody>
                {projects.map((item) => (
                  <tr key={item.id}><td>{item.name}</td><td>{item.client}</td><td>{item.status}</td><td>{inr(item.value)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {pathname === "/workspace/settings" ? (
          <dl className="facts">
            <div><dt>Workspace</dt><dd>{state.tenants.find((item) => item.id === tenantId)?.name}</dd></div>
            <div><dt>Projects</dt><dd>{projects.length}</dd></div>
            <div><dt>Role</dt><dd>Project Admin</dd></div>
          </dl>
        ) : null}
        {projects.length === 0 ? <p className="empty">This tenant has no projects yet. Add one from Projects.</p> : null}
      </article>
    </section>
  );
}

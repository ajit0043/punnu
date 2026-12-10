import { Link } from "react-router-dom";
import { ProjectFinance, ShareDonut } from "../../components/Charts";
import { Icon } from "../../components/Logo";
import { inr, prettyDate } from "../../data/platform";
import { PROJECT_FINANCE } from "../../data/workspace";
import { usePlatform } from "../../platform";

const LEVEL = { High: "pri-critical", Medium: "pri-high", Low: "pri-low" };
const STATUS_BAR = { Active: "green", Completed: "green", "On Hold": "orange", Planning: "blue", Delayed: "red" };

export default function TenantDashboard() {
  const { state } = usePlatform();
  const tenantId = state.workspaceTenantId || state.viewingTenantId;
  const projects = (state.workProjects || []).filter((item) => !tenantId || item.ownerId === tenantId);
  const parties = [...(state.parties || []).filter((item) => !tenantId || item.ownerId === tenantId)].sort((a, b) => String(b.created || b.id).localeCompare(String(a.created || a.id)));
  const partyProjects = (id, name) => projects.filter((item) => item.partyId === id || item.client === name).length;
  const count = (status) => projects.filter((item) => item.status === status).length;
  const added = 0;
  const tasks = state.workTasks || [];
  const receipts = (state.clientPayments || []).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const expenses = (state.workExpenses || []).reduce((sum, item) => sum + Number(item.total || item.amount || 0), 0);
  const portfolio = { value: projects.reduce((sum, item) => sum + Number(item.value || 0), 0), receipts, expenses };
  const statusSlices = [
    { key: "active", label: "Active", value: count("Active"), color: "#22c55e" },
    { key: "completed", label: "Completed", value: count("Completed"), color: "#3b82f6" },
    { key: "hold", label: "On Hold", value: count("On Hold"), color: "#f59e0b" },
    { key: "delayed", label: "Delayed", value: count("Delayed"), color: "#ef4444" },
    { key: "planning", label: "Planning", value: count("Planning"), color: "#6366f1" },
  ].filter((slice) => slice.value > 0 || slice.key === "delayed");

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Project Dashboard</h1>
          <p>Overview of all projects, financial status, tasks, and key metrics</p>
        </div>
          <span className="chip">Live workspace</span>
      </header>

      <section className="stat-grid">
        <article className="stat tint-blue">
          <div className="stat-top"><span className="stat-icon blue"><Icon name="layers" /></span><div><p>Total Projects</p><strong>{projects.length}</strong><small>{count("Active")} Active · {count("Completed")} Completed · {count("On Hold")} On Hold</small></div></div>
        </article>
        <article className="stat tint-green">
          <div className="stat-top"><span className="stat-icon green"><Icon name="rupee" /></span><div><p>Total Project Value</p><strong>{inr(portfolio.value + added)}</strong></div></div>
        </article>
        <article className="stat tint-purple">
          <div className="stat-top"><span className="stat-icon purple"><Icon name="doc" /></span><div><p>Client Receipts</p><strong>{inr(portfolio.receipts)}</strong></div></div>
        </article>
        <article className="stat tint-red">
          <div className="stat-top"><span className="stat-icon red"><Icon name="card" /></span><div><p>Total Expenses</p><strong>{inr(portfolio.expenses)}</strong></div></div>
        </article>
      </section>

      <article className="card">
        <header className="card-head"><h2>Recent Projects</h2><Link to="/workspace/projects">View All</Link></header>
        <div className="table-scroll">
          <table className="dense">
            <thead><tr><th>#</th><th>Project Name</th><th>Client</th><th>Value</th><th>Start Date</th><th>End Date</th><th>Status</th><th>Progress</th></tr></thead>
            <tbody>
              {projects.slice(0, 5).map((item, index) => (
                <tr key={item.id}>
                  <td>{index + 1}</td>
                  <td><Link to={`/workspace/projects/${item.id}`}>{item.name}</Link></td>
                  <td>{item.client}</td>
                  <td>{inr(item.value)}</td>
                  <td>{prettyDate(item.start)}</td>
                  <td>{prettyDate(item.end)}</td>
                  <td><span className={`status status-${item.status.toLowerCase().replace(" ", "-")}`}>{item.status}</span></td>
                  <td><span className="meter"><i className={STATUS_BAR[item.status] || "green"} style={{ width: `${item.progress}%` }} /></span> {item.progress}%</td>
                </tr>
              ))}
              {projects.length ? null : (
                <tr><td colSpan={8} className="muted">No projects yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </article>

      <article className="card">
        <header className="card-head"><h2>Recent Parties</h2><Link to="/workspace/parties">View All</Link></header>
        <div className="table-scroll">
          <table className="dense">
            <thead><tr><th>#</th><th>Party Name</th><th>Type</th><th>Contact</th><th>Email</th><th>Phone</th><th>City</th><th>Projects</th><th>Added</th></tr></thead>
            <tbody>
              {parties.slice(0, 5).map((item, index) => (
                <tr key={item.id}>
                  <td>{index + 1}</td>
                  <td><Link to="/workspace/parties">{item.name}</Link></td>
                  <td>{item.type || "—"}</td>
                  <td>{item.contact || "—"}</td>
                  <td>{item.email || "—"}</td>
                  <td>{item.phone || "—"}</td>
                  <td>{item.city || "—"}</td>
                  <td>{partyProjects(item.id, item.name)}</td>
                  <td>{prettyDate(item.created)}</td>
                </tr>
              ))}
              {parties.length ? null : (
                <tr><td colSpan={9} className="muted">No parties yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </article>

      <section className="split">
        <article className="card">
          <header className="card-head"><h2>Project Financial Overview</h2><span className="chip">This Year</span></header>
          <ProjectFinance points={PROJECT_FINANCE} />
        </article>
        <article className="card">
          <header className="card-head"><h2>Project Status</h2></header>
          <ShareDonut slices={statusSlices} total={Math.max(projects.length, 1)} centerValue={projects.length} centerLabel="Total Projects" />
        </article>
      </section>

      <section className="triple">
        <article className="card">
          <header className="card-head"><h2>Task Progress</h2></header>
          <ShareDonut
            centerValue={`${tasks.length ? Math.round((tasks.filter((item) => item.status === "Completed" || item.status === "Done").length / tasks.length) * 100) : 0}%`}
            centerLabel="Overall Completion"
            total={Math.max(tasks.length, 1)}
            slices={[
              { key: "done", label: "Completed", value: tasks.filter((item) => item.status === "Completed" || item.status === "Done").length, color: "#22c55e" },
              { key: "doing", label: "In Progress", value: tasks.filter((item) => item.status === "In Progress").length, color: "#3b82f6" },
              { key: "pending", label: "Pending", value: tasks.filter((item) => item.status === "Pending" || item.status === "todo").length, color: "#f59e0b" },
              { key: "overdue", label: "Overdue", value: tasks.filter((item) => item.status === "Overdue").length, color: "#ef4444" },
            ]}
          />
        </article>
        <article className="card">
          <header className="card-head"><h2>Milestones Status</h2></header>
          <ShareDonut
            centerValue={String(projects.length)}
            centerLabel="Projects"
            total={Math.max(projects.length, 1)}
            slices={statusSlices}
          />
        </article>
        <article className="card">
          <header className="card-head"><h2>Upcoming Deadlines</h2><Link to="/workspace/milestones">View All</Link></header>
          <ul className="deadline-list">
            {projects.slice(0, 5).map((item) => (
              <li key={item.id}>
                <span><strong>{prettyDate(item.end).slice(0, 2)}</strong><small>{prettyDate(item.end).slice(3, 6)}</small></span>
                <div><strong>{item.name}</strong><small>Due {prettyDate(item.end)}</small></div>
                <em className={`role-pill ${LEVEL.Medium}`}>{item.status || "Open"}</em>
              </li>
            ))}
            {projects.length ? null : <li className="muted">No projects yet.</li>}
          </ul>
        </article>
      </section>

      <article className="card">
        <header className="card-head"><h2>Recent Activities</h2><Link to="/workspace/reports">View All</Link></header>
        <ul className="plain-list">
          {(state.activities || []).slice(0, 8).map((item) => (
            <li key={item.id || item.title}><strong className="act">{item.title || item.action}</strong><span>{item.detail || item.target}</span><em>{item.time}</em></li>
          ))}
          {(state.activities || []).length ? null : <li className="muted">No activity yet.</li>}
        </ul>
      </article>
    </section>
  );
}

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DualLines, ReportBars, ShareDonut } from "../../components/Charts";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { inr, prettyDate } from "../../data/platform";
import { usePlatform } from "../../platform";

const TABS = ["Overview", "Project Performance", "Financial Reports", "Billing Reports", "Expense Reports", "Resource Reports", "Task & Milestone Reports", "Custom Reports"];
const TYPES = ["Project", "Financial", "Expense", "Resource", "Billing"];
const empty = { name: "", type: "Project" };

function reportStatus(status) {
  if (status === "Completed" || status === "In Progress") return "status status-read";
  if (status === "Cancelled") return "status status-unread";
  if (status === "Not Started") return "status status-planning";
  return "status status-pending";
}

export default function TenantReports() {
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addSavedReport, updateWorkProject } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const work = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState("Overview");
  const [projectFilter, setProjectFilter] = useState("all");
  const [client, setClient] = useState("all");
  const [department, setDepartment] = useState("all");
  const [reportType, setReportType] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [creating, setCreating] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [form, setForm] = useState(empty);
  const [schedule, setSchedule] = useState("Weekly");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const project = work.find((item) => item.id === projectId) || work[0] || null;
  const invoices = state.clientInvoices || [];
  const expenseRows = state.workExpenses || [];
  const money = {
    projects: work.length,
    revenue: invoices.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    expenses: expenseRows.reduce((sum, item) => sum + Number(item.amount || item.total || 0), 0),
  };
  money.profit = money.revenue - money.expenses;
  money.completion = work.length ? Math.round(work.reduce((sum, item) => sum + Number(item.progress || 0), 0) / work.length) : 0;
  const statusSlices = ["Active", "Completed", "On Hold", "Planning", "Delayed"].map((name, index) => ({
    key: name, label: name, value: work.filter((item) => item.status === name).length, color: ["#22c55e", "#3b82f6", "#f59e0b", "#6366f1", "#ef4444"][index],
  })).filter((item) => item.value);
  const taskRows = state.workTasks || [];
  const projects = state.reportProjects || [];
  const reports = (state.savedReports || []).filter((item) => reportType === "all" || item.type === reportType);
  const names = useMemo(() => [...new Set(projects.map((item) => item.name))], [projects]);
  const clients = useMemo(() => [...new Set(projects.map((item) => item.client))], [projects]);
  const departments = useMemo(() => [...new Set(projects.map((item) => item.department))], [projects]);
  const rows = useMemo(() => projects.filter((item) => (
    (projectFilter === "all" || item.name === projectFilter)
    && (client === "all" || item.client === client)
    && (department === "all" || item.department === department)
    && (!to || item.start <= to) && (!from || item.end >= from)
  )), [client, department, from, projectFilter, projects, to]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = tab === "Overview" ? rows.slice(0, 5) : rows.slice((current - 1) * pageSize, current * pageSize);
  useEffect(() => { setPage(1); }, [projectFilter, client, department, from, to, pageSize]);

  function exportRows() {
    const lines = ["project,client,start,end,budget,actual,progress,status", ...rows.map((item) => [item.name, item.client, item.start, item.end, item.budget, item.actual, item.progress, item.status].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "project-performance.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function downloadReport(item) {
    const blob = new Blob([`${item.name}\nType: ${item.type}\nGenerated: ${prettyDate(item.date)}`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${item.name}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    setNote(`Downloaded ${item.name}.`);
  }

  function submit(event) {
    event.preventDefault();
    addSavedReport({ ...form, id: `sr-${Date.now()}` });
    setForm(empty);
    setCreating(false);
    setTab("Custom Reports");
    setNote(`${form.name} generated.`);
  }

  function submitSchedule(event) {
    event.preventDefault();
    setScheduling(false);
    setNote(`Report scheduled ${schedule.toLowerCase()}.`);
  }

  const showRevenue = tab === "Overview" || tab === "Financial Reports";
  const showStatus = tab === "Overview";
  const showBilling = tab === "Overview" || tab === "Billing Reports";
  const showExpense = tab === "Overview" || tab === "Expense Reports";
  const showResource = tab === "Overview" || tab === "Resource Reports";
  const showTable = tab === "Overview" || tab === "Project Performance";
  const showRecent = tab === "Overview" || tab === "Custom Reports";

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Reports &amp; Analytics</h1>
          <p>Get complete insights into projects, financials, resources and overall business performance</p>
        </div>
        <div className="row-actions">
          <span className="chip">Live</span>
          {project ? (
            <label className="project-pick">
              <select aria-label="Project" value={project.id} onChange={(event) => setProjectId(event.target.value)}>
                {work.map((item) => <option key={item.id} value={item.id}>{item.name} {item.code}</option>)}
              </select>
              <select aria-label="Project status" value={project.status} onChange={(event) => updateWorkProject(project.id, { status: event.target.value })}>
                {["Active", "On Hold", "Planning", "Completed"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          ) : null}
          <button type="button" className="primary" onClick={() => setCreating(true)}>+ Generate Report</button>
          <button type="button" className="ghost" onClick={() => setScheduling(true)}>Schedule Report</button>
          <button type="button" className="ghost" onClick={exportRows}>Export</button>
        </div>
      </header>
      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="doc" /></span><div><p>Total Projects</p><strong>{money.projects}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="rupee" /></span><div><p>Total Revenue</p><strong>{inr(money.revenue)}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="doc" /></span><div><p>Total Expenses</p><strong>{inr(money.expenses)}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="rupee" /></span><div><p>Net Profit</p><strong>{inr(money.profit)}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="chart" /></span><div><p>Project Completion</p><strong>{money.completion}%</strong></div></div></article>
      </section>
      <div className="section-tabs">{TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
      {note ? <p className="banner">{note}</p> : null}
      <div className="filters">
        <select aria-label="All Projects" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">All Projects</option>{names.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="All Clients" value={client} onChange={(event) => setClient(event.target.value)}><option value="all">All Clients</option>{clients.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="All Departments" value={department} onChange={(event) => setDepartment(event.target.value)}><option value="all">All Departments</option>{departments.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="Report Type" value={reportType} onChange={(event) => setReportType(event.target.value)}><option value="all">Report Type</option>{TYPES.map((item) => <option key={item}>{item}</option>)}</select>
        <input aria-label="From" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        <input aria-label="To" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        <button type="button" className="ghost" onClick={() => { setProjectFilter("all"); setClient("all"); setDepartment("all"); setReportType("all"); setFrom(""); setTo(""); }}>Filter</button>
      </div>

      {showRevenue || showStatus || showBilling ? (
        <div className="boq-charts three">
          {showRevenue ? (
            <article className="card">
              <h3>Revenue vs Expenses</h3>
              <DualLines points={[]} max={Math.max(money.revenue, money.expenses, 1)} lines={[{ key: "revenue", name: "Revenue", color: "#3b82f6" }, { key: "expenses", name: "Expenses", color: "#22c55e" }]} />
            </article>
          ) : null}
          {showStatus ? (
            <article className="card boq-card">
              <h3>Project Status</h3>
              <ShareDonut centerValue={String(money.projects)} centerLabel="Projects" total={Math.max(money.projects, 1)} slices={statusSlices} />
            </article>
          ) : null}
          {showBilling ? (
            <article className="card">
              <h3>Billing Summary</h3>
              <ReportBars points={[]} max={Math.max(money.revenue, 1)} splits={5} bars={[{ key: "invoiced", name: "Invoiced", color: "#3b82f6" }, { key: "collected", name: "Collected", color: "#22c55e" }]} />
            </article>
          ) : null}
        </div>
      ) : null}

      {showExpense || showResource ? (
        <div className="boq-charts three">
          {showExpense ? (
            <article className="card boq-card">
              <h3>Expense Breakdown</h3>
              <ShareDonut centerValue={inr(money.expenses)} centerLabel="Total Expenses" total={Math.max(money.expenses, 1)} legend="percent" slices={[]} />
            </article>
          ) : null}
          {showResource ? (
            <article className="card boq-card">
              <h3>Resource Utilization</h3>
              <ShareDonut centerValue={`${(state.teamMembers || []).length ? 100 : 0}%`} centerLabel="Team" total={Math.max((state.teamMembers || []).length, 1)} slices={[{ key: "team", label: "Team", value: (state.teamMembers || []).length, color: "#3b82f6" }]} />
            </article>
          ) : null}
          {showResource ? (
            <article className="card">
              <div className="table-tools"><h3>Top 5 Performing Projects</h3><button type="button" className="ghost" onClick={() => setTab("Project Performance")}>View All</button></div>
              {work.slice(0, 5).map((item) => (
                <div key={item.id} className="budget-row"><span>{item.name}</span><strong>{Number(item.progress || 0)}%</strong><span className="meter wide"><i style={{ width: `${Number(item.progress || 0)}%` }} /></span></div>
              ))}
            </article>
          ) : null}
        </div>
      ) : null}

      {tab === "Task & Milestone Reports" ? (
        <article className="card table-scroll">
          <h3>Task &amp; Milestone Reports</h3>
          <table className="dense"><thead><tr><th>Task</th><th>Project</th><th>Due</th><th>Status</th></tr></thead><tbody>
            {taskRows.map((item) => <tr key={item.id}><td>{item.name}</td><td>{item.project}</td><td>{prettyDate(item.end || item.due)}</td><td><span className={reportStatus(item.status)}>{item.status}</span></td></tr>)}
          </tbody></table>
        </article>
      ) : null}

      {showTable || showRecent ? (
        <div className={showTable && showRecent ? "plan-layout wide" : ""}>
          {showTable ? (
            <article className="card">
              <div className="table-tools"><h3>Project Performance Report ({rows.length})</h3>{tab === "Overview" ? <button type="button" className="ghost" onClick={() => setTab("Project Performance")}>View All</button> : null}</div>
              <div className="table-scroll">
                <table className="dense">
                  <thead><tr><th /><th>#</th><th>Project Name</th><th>Client</th><th>Start Date</th><th>End Date</th><th>Budget (₹)</th><th>Actual (₹)</th><th>Progress</th><th>Status</th></tr></thead>
                  <tbody>
                    {visible.map((item, index) => (
                      <tr key={item.id}>
                        <td><input type="checkbox" aria-label={`Select ${item.name}`} /></td>
                        <td>{tab === "Overview" ? index + 1 : (current - 1) * pageSize + index + 1}</td>
                        <td><strong>{item.name}</strong></td>
                        <td>{item.client}</td>
                        <td>{prettyDate(item.start)}</td>
                        <td>{prettyDate(item.end)}</td>
                        <td>{Number(item.budget).toLocaleString("en-IN")}</td>
                        <td>{Number(item.actual).toLocaleString("en-IN")}</td>
                        <td><span className="meter"><i style={{ width: `${item.progress}%`, background: item.progress >= 80 ? "#22c55e" : "#3b82f6" }} /></span> {item.progress}%</td>
                        <td><span className={reportStatus(item.status)}>{item.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {tab === "Project Performance" ? <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="projects" onPage={setPage} onPageSize={setPageSize} /> : null}
            </article>
          ) : null}
          {showRecent ? (
            <article className="card">
              <h3>Recent Reports ({reports.length})</h3>
              <div className="table-scroll">
                <table className="dense">
                  <thead><tr><th>Report Name</th><th>Type</th><th>Generated On</th><th /></tr></thead>
                  <tbody>
                    {reports.map((item) => (
                      <tr key={item.id}>
                        <td><strong>{item.name}</strong></td>
                        <td>{item.type}</td>
                        <td>{prettyDate(item.date)}</td>
                        <td><button type="button" className="icon-btn tiny" aria-label={`Download ${item.name}`} onClick={() => downloadReport(item)}>↓</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          ) : null}
        </div>
      ) : null}

      {creating ? (
        <Modal title="Generate Report" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Report name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
            <label>Type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">Generate Report</button></div>
          </form>
        </Modal>
      ) : null}
      {scheduling ? (
        <Modal title="Schedule Report" onClose={() => setScheduling(false)}>
          <form className="form" onSubmit={submitSchedule}>
            <label>Frequency<select value={schedule} onChange={(event) => setSchedule(event.target.value)}>{["Weekly", "Monthly", "Quarterly"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setScheduling(false)}>Cancel</button><button className="primary" type="submit">Schedule Report</button></div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ReportBars, ShareDonut } from "../../components/Charts";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { inr, prettyDate } from "../../data/platform";
import { EXPENSE_BUDGETS, EXPENSE_CATEGORIES, EXPENSE_MONEY, EXPENSE_MONTHS } from "../../data/workspace";
import { useAuth } from "../../auth";
import { usePlatform } from "../../platform";

const TABS = ["All Expenses", "Employee Claims", "Vendor Bills", "Category Wise", "Project Wise", "Budget vs Actual", "Approvals", "Expense Reports"];
const CATEGORIES = ["Materials", "Labour", "Equipment", "Furniture", "Consultancy", "Travel", "Software", "Marketing", "Fuel", "Miscellaneous"];
const empty = { description: "", project: "", category: "Materials", party: "", amount: "", status: "Pending", kind: "Vendor", date: "", detail: "" };

function bucket(category) {
  return category || "Other";
}

function expenseStatus(status) {
  if (status === "Approved" || status === "Paid") return "status status-read";
  if (status === "Rejected") return "status status-unread";
  return "status status-pending";
}

export default function TenantExpenses() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { state, setWorkspaceTenant, addWorkExpense, updateWorkExpense, updateWorkProject } = usePlatform();
  const me = `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.email || "Admin";
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState("All Expenses");
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [category, setCategory] = useState("all");
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState("exp-1");
  const [detailTab, setDetailTab] = useState("Details");
  const [span, setSpan] = useState("Monthly");
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [more, setMore] = useState(false);
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(null);
  const [fileName, setFileName] = useState("expenses.xlsx");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const project = projects.find((item) => item.id === projectId) || projects[0] || null;
  const expenses = state.workExpenses || [];
  const totalAmount = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totals = {
    total: totalAmount,
    approved: expenses.filter((item) => item.status === "Approved").reduce((sum, item) => sum + Number(item.amount || 0), 0),
    pending: expenses.filter((item) => item.status === "Pending").reduce((sum, item) => sum + Number(item.amount || 0), 0),
    over: 0,
    rate: 0,
  };
  const slices = Object.entries(expenses.reduce((acc, expense) => {
    const key = bucket(expense.category);
    acc[key] = (acc[key] || 0) + Number(expense.amount || 0);
    return acc;
  }, {})).map(([name, value]) => ({ key: name, label: name, color: "#3b82f6", value }));
  const projectNames = useMemo(() => [...new Set(expenses.map((item) => item.project))], [expenses]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return expenses.filter((item) => {
      const tabOk = tab === "Employee Claims" ? item.kind === "Employee"
        : tab === "Vendor Bills" ? item.kind === "Vendor"
          : tab === "Approvals" ? item.status === "Pending"
            : true;
      return tabOk && `${item.description} ${item.project} ${item.party}`.toLowerCase().includes(q)
        && (projectFilter === "all" || item.project === projectFilter)
        && (category === "all" || item.category === category)
        && (kind === "all" || item.kind === kind)
        && (status === "all" || item.status === status);
    });
  }, [category, expenses, kind, projectFilter, query, status, tab]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = expenses.find((item) => item.id === selectedId) || expenses[0] || null;
  const months = span === "Quarterly"
    ? ["Q1", "Q2", "Q3", "Q4"].map((month, index) => {
      const group = EXPENSE_MONTHS.slice(index * 3, index * 3 + 3);
      return { month, actual: group.reduce((sum, item) => sum + item.actual, 0), budget: group.reduce((sum, item) => sum + item.budget, 0) };
    })
    : EXPENSE_MONTHS;
  useEffect(() => { setPage(1); }, [query, projectFilter, category, kind, status, pageSize, tab]);

  function exportRows() {
    const lines = ["date,description,project,category,party,amount,status", ...rows.map((item) => [item.date, item.description, item.project, item.category, item.party, item.amount, item.status].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "expenses.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function submit(event) {
    event.preventDefault();
    const id = `exp-${Date.now()}`;
    addWorkExpense({ ...form, id });
    setSelectedId(id);
    setForm(empty);
    setCreating(false);
    setTab("All Expenses");
    setNote(`${form.description} added.`);
  }

  function submitClaim(event) {
    event.preventDefault();
    const id = `exp-${Date.now()}`;
    addWorkExpense({ ...form, id, kind: "Employee", status: "Pending", party: form.party || me });
    setSelectedId(id);
    setForm(empty);
    setCreating(false);
    setTab("Employee Claims");
    setNote("Claim submitted for approval.");
  }

  function submitImport(event) {
    event.preventDefault();
    const id = `exp-${Date.now()}`;
    addWorkExpense({ ...empty, id, description: `Imported ${fileName.replace(/\.[^.]+$/, "")}`, party: "", detail: `Imported from ${fileName}.` });
    setSelectedId(id);
    setImporting(false);
    setTab("All Expenses");
    setNote(`Imported ${fileName}.`);
  }

  function saveEdit(event) {
    event.preventDefault();
    const amount = Number(draft.amount) || 0;
    const tax = Math.round(amount * 0.18);
    updateWorkExpense(selected.id, { ...draft, amount, tax, total: amount + tax });
    setEditing(false);
  }

  if (!project) return <section className="page"><h1>Expenses Management</h1><p className="empty">Add a project before recording expenses.</p></section>;

  const listTabs = !["Category Wise", "Project Wise", "Budget vs Actual", "Expense Reports"].includes(tab);

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Expenses Management</h1>
          <p>Track project expenses, manage employee claims, vendor bills, approvals and monitor budget vs actual costs</p>
        </div>
        <div className="row-actions">
          <span className="chip">Live</span>
          <label className="project-pick">
            <select aria-label="Project" value={project.id} onChange={(event) => setProjectId(event.target.value)}>
              {projects.map((item) => <option key={item.id} value={item.id}>{item.name} {item.code}</option>)}
            </select>
            <select aria-label="Project status" value={project.status} onChange={(event) => updateWorkProject(project.id, { status: event.target.value })}>
              {["Active", "On Hold", "Planning", "Completed"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <button type="button" className="primary" onClick={() => setCreating("expense")}>+ Add Expense</button>
          <button type="button" className="primary" onClick={() => setCreating("claim")}>+ Submit Claim</button>
          <button type="button" className="ghost" onClick={() => setImporting(true)}>Import</button>
          <button type="button" className="ghost" onClick={exportRows}>Export</button>
        </div>
      </header>
      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="doc" /></span><div><p>Total Expenses</p><strong>{inr(totals.total)}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="doc" /></span><div><p>Approved Expenses</p><strong>{inr(totals.approved)}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="bell" /></span><div><p>Pending Approval</p><strong>{inr(totals.pending)}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="bell" /></span><div><p>Over Budget</p><strong>{inr(totals.over)}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="chart" /></span><div><p>Budget Utilization</p><strong>{totals.rate}%</strong><small>{inr(totals.total)} / {inr(EXPENSE_MONEY.budget)}</small></div></div></article>
      </section>
      <div className="section-tabs">{TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
      {note ? <p className="banner">{note}</p> : null}

      {listTabs ? (
        <>
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search expenses by description, project, vendor, or employee..." />
            <select aria-label="All Projects" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">All Projects</option>{projectNames.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Categories" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All Categories</option>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Expense Types" value={kind} onChange={(event) => setKind(event.target.value)}><option value="all">All Expense Types</option>{["Vendor", "Employee"].map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All Status</option>{["Approved", "Pending", "Rejected"].map((item) => <option key={item}>{item}</option>)}</select>
            <button type="button" className="ghost" onClick={() => { setQuery(""); setProjectFilter("all"); setCategory("all"); setKind("all"); setStatus("all"); }}>Filter</button>
            <button type="button" className="ghost" onClick={exportRows}>Export</button>
          </div>
          <div className="plan-layout wide">
            <article className="card">
              <div className="table-tools"><h3>Expenses ({rows.length})</h3><button type="button" className="primary" onClick={() => setCreating("expense")}>+ Add Expense</button></div>
              <div className="table-scroll">
                <table className="dense">
                  <thead><tr><th /><th>#</th><th>Date</th><th>Description</th><th>Project</th><th>Category</th><th>Vendor / Employee</th><th>Amount (₹)</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {visible.map((item, index) => (
                      <tr key={item.id} className={selected?.id === item.id ? "picked" : ""} onClick={() => navigate(`/workspace/expenses/${item.id}`)}>
                        <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.description}`} /></td>
                        <td>{(current - 1) * pageSize + index + 1}</td>
                        <td>{prettyDate(item.date)}</td>
                        <td><strong>{item.description}</strong></td>
                        <td>{item.project}</td>
                        <td>{item.category}</td>
                        <td>{item.party}</td>
                        <td>{Number(item.amount).toLocaleString("en-IN")}</td>
                        <td><span className={expenseStatus(item.status)}>{item.status}</span></td>
                        <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.description}`}>⋮</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="expenses" onPage={setPage} onPageSize={setPageSize} />
            </article>
          </div>
        </>
      ) : null}

      {tab === "All Expenses" || tab === "Expense Reports" || tab === "Category Wise" ? (
        <div className="boq-charts three">
          <article className="card boq-card">
            <h3>Expenses by Category</h3>
            <ShareDonut centerValue={inr(totals.total)} centerLabel="Total Expenses" total={totals.total} legend="percent" slices={slices.map((item) => ({ ...item, detail: inr(item.value) }))} />
          </article>
          {tab !== "Category Wise" ? (
            <article className="card">
              <div className="table-tools"><h3>Monthly Expenses Trend</h3><select aria-label="Trend period" value={span} onChange={(event) => setSpan(event.target.value)}><option>Monthly</option><option>Quarterly</option></select></div>
              <ReportBars points={months} max={span === "Quarterly" ? 12000000 : 4000000} bars={[{ key: "actual", name: "Actual", color: "#3b82f6" }, { key: "budget", name: "Budget", color: "#93c5fd" }]} />
            </article>
          ) : null}
          {tab !== "Category Wise" ? (
            <article className="card">
              <div className="table-tools"><h3>Budget vs Actual</h3><button type="button" className="ghost" onClick={() => setTab("Budget vs Actual")}>View Details</button></div>
              {EXPENSE_BUDGETS.map((item) => (
                <div key={item.name} className="budget-row">
                  <span>{item.name}</span><strong>{item.rate}%</strong>
                  <span className="meter wide"><i style={{ width: `${item.rate}%`, background: item.color }} /></span>
                  <small>{inr(item.actual)} / {inr(item.budget)}</small>
                </div>
              ))}
            </article>
          ) : null}
        </div>
      ) : null}

      {tab === "Category Wise" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Category</th><th>Amount</th><th>Share</th></tr></thead>
          <tbody>{slices.map((item) => <tr key={item.name}><td>{item.label}</td><td>{inr(item.value)}</td><td>{Math.round((item.value / totals.total) * 100)}%</td></tr>)}</tbody>
        </table></article>
      ) : null}
      {tab === "Project Wise" || tab === "Budget vs Actual" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Project</th><th>Actual</th><th>Budget</th><th>Utilization</th></tr></thead>
          <tbody>{EXPENSE_BUDGETS.map((item) => <tr key={item.name}><td>{item.name}</td><td>{inr(item.actual)}</td><td>{inr(item.budget)}</td><td><span className="meter"><i style={{ width: `${item.rate}%`, background: item.color }} /></span> {item.rate}%</td></tr>)}</tbody>
        </table></article>
      ) : null}

      {creating ? (
        <Modal title={creating === "claim" ? "Submit Claim" : "Add Expense"} onClose={() => setCreating(false)}>
          <form className="form" onSubmit={creating === "claim" ? submitClaim : submit}>
            <label>Description<input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></label>
            <label>Project<select value={form.project} onChange={(event) => setForm({ ...form, project: event.target.value })}><option value="">Select project</option>{projects.map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
            <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>{creating === "claim" ? "Employee" : "Vendor / Employee"}<input value={form.party} onChange={(event) => setForm({ ...form, party: event.target.value })} required /></label>
            <label>Amount (₹)<input type="number" min="1" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
            {creating === "expense" ? <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{["Pending", "Approved", "Rejected"].map((item) => <option key={item}>{item}</option>)}</select></label> : null}
            <label>Details<textarea rows={2} value={form.detail} onChange={(event) => setForm({ ...form, detail: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">{creating === "claim" ? "Submit Claim" : "Add Expense"}</button></div>
          </form>
        </Modal>
      ) : null}
      {importing ? (
        <Modal title="Import Expenses" onClose={() => setImporting(false)}>
          <form className="form" onSubmit={submitImport}>
            <label>File name<input value={fileName} onChange={(event) => setFileName(event.target.value)} required /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setImporting(false)}>Cancel</button><button className="primary" type="submit">Import</button></div>
          </form>
        </Modal>
      ) : null}
      {editing && selected && draft ? (
        <Modal title="Edit Expense" onClose={() => setEditing(false)}>
          <form className="form" onSubmit={saveEdit}>
            <label>Description<input value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} required /></label>
            <label>Vendor / Employee<input value={draft.party} onChange={(event) => setDraft({ ...draft, party: event.target.value })} required /></label>
            <label>Amount (₹)<input type="number" min="1" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} /></label>
            <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>{["Approved", "Pending", "Rejected"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Details<textarea rows={2} value={draft.detail} onChange={(event) => setDraft({ ...draft, detail: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
      {more && selected ? (
        <Modal title="More actions" onClose={() => setMore(false)}>
          <div className="form-actions">
            <button type="button" className="ghost" onClick={() => { updateWorkExpense(selected.id, { status: "Rejected", paymentStatus: "Unpaid", approvals: [{ title: "Rejected", when: "Just now", by: me }, ...(selected.approvals || [])] }); setMore(false); setNote(`${selected.code} rejected.`); }}>Reject</button>
            <button type="button" className="primary" onClick={() => { updateWorkExpense(selected.id, { status: "Approved", paymentStatus: "Paid", approvals: [{ title: "Approved", when: "Just now", by: me }, ...(selected.approvals || [])] }); setMore(false); setNote(`${selected.code} approved.`); }}>Approve</button>
          </div>
        </Modal>
      ) : null}
    </section>
  );
}

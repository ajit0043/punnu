import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { DualLines, ShareDonut } from "../../components/Charts";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { inr, prettyDate } from "../../data/platform";
import { LABOUR_ATTENDANCE, LABOUR_DAYS, LABOUR_MONEY, LABOUR_MONTHS, LABOUR_PAY, LABOUR_TYPES } from "../../data/workspace";
import { usePlatform } from "../../platform";

const TABS = ["All Labour", "Attendance", "Wage Calculation", "Payments", "Advances", "Deductions", "Contractor Wise", "Reports"];
const TYPES = ["Mason", "Helper", "Electrician", "Plumber", "Carpenter", "Painter", "Labour", "Welder", "Supervisor"];
const KNOWN = ["Labour", "Mason", "Carpenter", "Electrician", "Plumber"];
const empty = { name: "", contractor: "", project: "", type: "Mason", days: "", rate: "", status: "Pending", phone: "" };

function typeBucket(type) {
  return KNOWN.includes(type) ? type : "Others";
}

function payClass(status) {
  if (status === "Paid" || status === "Active") return "status status-read";
  if (status === "Overdue") return "status status-unread";
  return "status status-pending";
}

export default function TenantLabour() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addLabourWorker, updateLabourWorker, updateWorkProject } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState("All Labour");
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [contractor, setContractor] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState("wk-1");
  const [detailTab, setDetailTab] = useState("Overview");
  const [span, setSpan] = useState("Monthly");
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [more, setMore] = useState(false);
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(null);
  const [fileName, setFileName] = useState("workers.xlsx");
  const [payAmount, setPayAmount] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const project = projects.find((item) => item.id === projectId) || projects[0] || null;
  const workers = state.labourWorkers || [];
  const extraAdvance = workers.reduce((sum, item) => sum + Number(item.advanceAdded || 0), 0);
  const totals = {
    workers: workers.length,
    cost: workers.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    pending: workers.filter((item) => item.status === "Pending").reduce((sum, item) => sum + Number(item.amount || 0), 0),
    advance: extraAdvance,
    wage: workers.length ? Math.round(workers.reduce((sum, item) => sum + Number(item.rate || 0), 0) / workers.length) : 0,
  };
  const typeColors = { Labour: "#3b82f6", Mason: "#22c55e", Carpenter: "#f59e0b", Electrician: "#6366f1", Plumber: "#ef4444", Others: "#94a3b8" };
  const slices = Object.entries(workers.reduce((acc, worker) => {
    const key = typeBucket(worker.type);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {})).map(([name, value]) => ({ key: name, label: name, color: typeColors[name] || "#94a3b8", value }));
  const paidSlice = workers.filter((item) => item.status === "Paid").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const pendingSlice = Math.max(0, totals.pending);
  const contractors = useMemo(() => [...new Set(workers.map((item) => item.contractor))], [workers]);
  const projectsInList = useMemo(() => [...new Set(workers.map((item) => item.project))], [workers]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workers.filter((item) => {
      const tabOk = tab === "Payments" ? item.status === "Paid" : tab === "Wage Calculation" ? true : true;
      return tabOk && `${item.name} ${item.code} ${item.contractor} ${item.project}`.toLowerCase().includes(q)
        && (projectFilter === "all" || item.project === projectFilter)
        && (contractor === "all" || item.contractor === contractor)
        && (type === "all" || item.type === type)
        && (status === "all" || item.status === status);
    });
  }, [contractor, projectFilter, query, status, tab, type, workers]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = workers.find((item) => item.id === selectedId) || null;
  const months = span === "Quarterly"
    ? ["Q1", "Q2", "Q3", "Q4"].map((month, index) => {
      const group = LABOUR_MONTHS.slice(index * 3, index * 3 + 3);
      return { month, cost: group.reduce((sum, item) => sum + item.cost, 0), previous: group.reduce((sum, item) => sum + item.previous, 0) };
    })
    : LABOUR_MONTHS;
  const groups = useMemo(() => {
    const map = new Map();
    workers.forEach((item) => {
      const currentGroup = map.get(item.contractor) || { name: item.contractor, count: 0, amount: 0 };
      currentGroup.count += 1;
      currentGroup.amount += Number(item.amount);
      map.set(item.contractor, currentGroup);
    });
    return [...map.values()];
  }, [workers]);
  useEffect(() => { setPage(1); }, [query, projectFilter, contractor, type, status, pageSize, tab]);

  const listTabs = ["All Labour", "Wage Calculation", "Payments"].includes(tab);

  function exportRows() {
    const lines = ["worker,id,contractor,project,type,days,rate,amount,status", ...rows.map((item) => [item.name, item.code, item.contractor, item.project, item.type, item.days, item.rate, item.amount, item.status].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "labour.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function submit(event) {
    event.preventDefault();
    const id = `wk-${Date.now()}`;
    addLabourWorker({ ...form, id });
    setSelectedId(id);
    setForm(empty);
    setCreating(false);
    setTab("All Labour");
    setNote(`${form.name} added.`);
  }

  function submitImport(event) {
    event.preventDefault();
    const id = `wk-${Date.now()}`;
    addLabourWorker({ ...empty, id, name: `Imported ${fileName.replace(/\.[^.]+$/, "")}`, contractor: "" });
    setSelectedId(id);
    setImporting(false);
    setNote(`Imported ${fileName}.`);
  }

  function saveEdit(event) {
    event.preventDefault();
    const days = Number(draft.days) || 0;
    const rate = Number(draft.rate) || 0;
    updateLabourWorker(selected.id, { ...draft, days, rate, amount: days * rate });
    setEditing(false);
    setNote(`${draft.name} updated.`);
  }

  function processPay(event) {
    event.preventDefault();
    if (!selected) return;
    const amount = Math.min(Number(payAmount) || 0, Number(selected.amount));
    if (selected.status === "Paid" && !selected.added) {
      setPaying(false);
      setNote(`${selected.name} is already paid.`);
      return;
    }
    updateLabourWorker(selected.id, {
      status: "Paid",
      lastPaid: new Date().toISOString().slice(0, 10),
      settledAmount: selected.added ? 0 : amount || selected.amount,
      payments: [{ title: "Wage payment", when: "24 Oct 2025", amount: amount || selected.amount }, ...(selected.payments || [])],
    });
    setPaying(false);
    setNote(`Payment processed for ${selected.name}.`);
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Labour Payments</h1>
          <p>Manage worker attendance, wage calculations, advances, deductions and labour payments</p>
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
          <button type="button" className="primary" onClick={() => { const pending = workers.find((item) => item.status === "Pending") || selected; if (pending) { setSelectedId(pending.id); setPayAmount(pending.amount); } setPaying(true); }}>+ Process Payment</button>
          <button type="button" className="ghost" onClick={() => setImporting(true)}>Import</button>
          <button type="button" className="ghost" onClick={exportRows}>Export</button>
        </div>
      </header>
      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="users" /></span><div><p>Total Workers</p><strong>{totals.workers}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="rupee" /></span><div><p>Total Labour Cost</p><strong>{inr(totals.cost)}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="bell" /></span><div><p>Pending Payments</p><strong>{inr(totals.pending)}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="rupee" /></span><div><p>Advance Outstanding</p><strong>{inr(totals.advance)}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="chart" /></span><div><p>Avg. Daily Wages</p><strong>₹ {totals.wage}</strong></div></div></article>
      </section>
      <div className="section-tabs">{TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
      {note ? <p className="banner">{note}</p> : null}

      {listTabs ? (
        <>
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search worker by name, ID, contractor, project..." />
            <select aria-label="All Projects" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">All Projects</option>{projectsInList.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Contractors" value={contractor} onChange={(event) => setContractor(event.target.value)}><option value="all">All Contractors</option>{contractors.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Worker Types" value={type} onChange={(event) => setType(event.target.value)}><option value="all">All Worker Types</option>{TYPES.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All Status</option>{["Paid", "Pending"].map((item) => <option key={item}>{item}</option>)}</select>
            <button type="button" className="ghost" onClick={() => { setQuery(""); setProjectFilter("all"); setContractor("all"); setType("all"); setStatus("all"); }}>Filter</button>
            <button type="button" className="ghost" onClick={exportRows}>Export</button>
          </div>
          <div className="plan-layout wide">
            <article className="card">
              <div className="table-tools"><h3>Labour Payments ({rows.length})</h3><button type="button" className="primary" onClick={() => setCreating(true)}>+ Add Worker</button></div>
              <div className="table-scroll">
                <table className="dense">
                  <thead><tr><th /><th>#</th><th>Worker Name</th><th>Worker ID</th><th>Contractor</th><th>Project</th><th>Worker Type</th><th>Days Worked</th><th>Wage Rate (₹)</th><th>Total Amount (₹)</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {visible.map((item, index) => (
                      <tr key={item.id} className={selected?.id === item.id ? "picked" : ""} onClick={() => navigate(`/workspace/labour/${item.id}`)}>
                        <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.name}`} /></td>
                        <td>{(current - 1) * pageSize + index + 1}</td>
                        <td><strong>{item.name}</strong></td>
                        <td>{item.code}</td>
                        <td>{item.contractor}</td>
                        <td>{item.project}</td>
                        <td>{item.type}</td>
                        <td>{item.days}</td>
                        <td>{Number(item.rate).toLocaleString("en-IN")}</td>
                        <td>{Number(item.amount).toLocaleString("en-IN")}</td>
                        <td><span className={payClass(item.status)}>{item.status}</span></td>
                        <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.name}`}>⋮</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="workers" onPage={setPage} onPageSize={setPageSize} />
            </article>
          </div>
        </>
      ) : null}

      {tab === "Attendance" ? (
        <article className="card">
          <h3>Attendance Summary</h3>
          <p>{LABOUR_DAYS.rate}% attendance · {LABOUR_DAYS.working} working days · {LABOUR_DAYS.manDays.toLocaleString("en-IN")} man-days</p>
          <ShareDonut centerValue={`${LABOUR_DAYS.rate}%`} centerLabel="Attendance Rate" total={LABOUR_ATTENDANCE.reduce((sum, item) => sum + item.value, 0)} slices={LABOUR_ATTENDANCE.map((item) => ({ key: item.name, label: item.name, value: item.value, color: item.color }))} />
        </article>
      ) : null}
      {tab === "Advances" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Worker</th><th>Advance</th><th>When</th></tr></thead><tbody>
          {workers.flatMap((item) => (item.advances || []).map((entry) => ({ ...entry, worker: item.name }))).map((item) => <tr key={`${item.worker}-${item.title}`}><td>{item.worker}</td><td>{inr(item.amount)}</td><td>{item.when}</td></tr>)}
        </tbody></table></article>
      ) : null}
      {tab === "Deductions" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Worker</th><th>Deduction</th><th>Amount</th></tr></thead><tbody>
          {workers.flatMap((item) => (item.deductions || []).map((entry) => ({ ...entry, worker: item.name }))).map((item) => <tr key={`${item.worker}-${item.title}`}><td>{item.worker}</td><td>{item.title}</td><td>{inr(item.amount)}</td></tr>)}
        </tbody></table></article>
      ) : null}
      {tab === "Contractor Wise" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Contractor</th><th>Workers</th><th>Amount</th></tr></thead><tbody>
          {groups.map((item) => <tr key={item.name}><td>{item.name}</td><td>{item.count}</td><td>{inr(item.amount)}</td></tr>)}
        </tbody></table></article>
      ) : null}

      {tab === "All Labour" || tab === "Reports" ? (
        <div className="boq-charts">
          <article className="card boq-card">
            <h3>Worker Type Distribution</h3>
            <ShareDonut centerValue={String(totals.workers)} centerLabel="Total Workers" total={totals.workers} slices={slices} />
          </article>
          <article className="card">
            <div className="table-tools"><h3>Monthly Labour Cost</h3><select aria-label="Trend period" value={span} onChange={(event) => setSpan(event.target.value)}><option>Monthly</option><option>Quarterly</option></select></div>
            <DualLines points={months} max={span === "Quarterly" ? 8000000 : 2500000} lines={[{ key: "cost", name: "Labour Cost", color: "#3b82f6" }, { key: "previous", name: "Previous Month", color: "#93c5fd" }]} />
          </article>
          <article className="card boq-card">
            <h3>Attendance Summary</h3>
            <ShareDonut centerValue={`${LABOUR_DAYS.rate}%`} centerLabel="Attendance Rate" total={125} slices={LABOUR_ATTENDANCE.map((item) => ({ key: item.name, label: item.name, value: item.value, color: item.color }))} />
            <p className="muted">Total Working Days {LABOUR_DAYS.working}</p>
            <p className="muted">Total Man-Days {LABOUR_DAYS.manDays.toLocaleString("en-IN")}</p>
          </article>
          <article className="card boq-card">
            <h3>Payment Status</h3>
            <ShareDonut centerValue={inr(totals.cost)} centerLabel="Total Labour Cost" total={paidSlice + pendingSlice} legend="percent" slices={[{ key: "paid", label: "Paid", value: paidSlice, color: "#22c55e", detail: inr(paidSlice) }, { key: "pending", label: "Pending", value: pendingSlice, color: "#f59e0b", detail: inr(pendingSlice) }]} />
            <p className="muted">Advance {inr(totals.advance)}</p>
          </article>
        </div>
      ) : null}

      {creating ? (
        <Modal title="Add Worker" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Worker name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
            <label>Contractor<input value={form.contractor} onChange={(event) => setForm({ ...form, contractor: event.target.value })} required /></label>
            <label>Project<select value={form.project} onChange={(event) => setForm({ ...form, project: event.target.value })}><option value="">Select project</option>{projects.map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
            <label>Worker type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Days worked<input type="number" min="1" value={form.days} onChange={(event) => setForm({ ...form, days: event.target.value })} /></label>
            <label>Wage rate (₹)<input type="number" min="1" value={form.rate} onChange={(event) => setForm({ ...form, rate: event.target.value })} /></label>
            <label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">Add Worker</button></div>
          </form>
        </Modal>
      ) : null}
      {importing ? (
        <Modal title="Import Workers" onClose={() => setImporting(false)}>
          <form className="form" onSubmit={submitImport}>
            <label>File name<input value={fileName} onChange={(event) => setFileName(event.target.value)} required /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setImporting(false)}>Cancel</button><button className="primary" type="submit">Import</button></div>
          </form>
        </Modal>
      ) : null}
      {editing && selected && draft ? (
        <Modal title="Edit Worker" onClose={() => setEditing(false)}>
          <form className="form" onSubmit={saveEdit}>
            <label>Worker name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
            <label>Days worked<input type="number" min="1" value={draft.days} onChange={(event) => setDraft({ ...draft, days: event.target.value })} /></label>
            <label>Wage rate (₹)<input type="number" min="1" value={draft.rate} onChange={(event) => setDraft({ ...draft, rate: event.target.value })} /></label>
            <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>{["Paid", "Pending"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
      {paying && selected ? (
        <Modal title="Process Payment" onClose={() => setPaying(false)}>
          <form className="form" onSubmit={processPay}>
            <label>Worker<input value={selected.name} readOnly /></label>
            <label>Amount (₹)<input type="number" min="1" value={payAmount} onChange={(event) => setPayAmount(event.target.value)} /></label>
            <label>Date<input type="date" /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setPaying(false)}>Cancel</button><button className="primary" type="submit">Process Payment</button></div>
          </form>
        </Modal>
      ) : null}
      {more && selected ? (
        <Modal title="More actions" onClose={() => setMore(false)}>
          <div className="form-actions">
            <button type="button" className="ghost" onClick={() => { updateLabourWorker(selected.id, { active: selected.active === "Active" ? "Inactive" : "Active" }); setMore(false); setNote(`${selected.name} marked ${selected.active === "Active" ? "Inactive" : "Active"}.`); }}>Mark {selected.active === "Active" ? "Inactive" : "Active"}</button>
            <button type="button" className="primary" onClick={() => { updateLabourWorker(selected.id, { advanceAdded: Number(selected.advanceAdded || 0), advances: [{ title: "Advance recorded", when: "Just now", amount: 0 }, ...(selected.advances || [])] }); setMore(false); setNote(`Advance recorded for ${selected.name}.`); }}>Record Advance</button>
          </div>
        </Modal>
      ) : null}
    </section>
  );
}


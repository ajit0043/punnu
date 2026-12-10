import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ShareDonut, StatusValueBars } from "../../components/Charts";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { inr, prettyDate } from "../../data/platform";
import { CONTRACT_COUNTS, CONTRACT_VALUE, contractActivity, contractExpirations, contractTemplates } from "../../data/workspace";
import { usePlatform } from "../../platform";

const TABS = ["All Contracts", "Drafts", "Active", "Expired", "Renewals", "Amendments", "Contract Templates", "Approval Workflow"];
const TYPES = ["Main Contract", "Service Agreement", "Supply Agreement", "Sub Contract", "Work Order", "Maintenance", "Amendment", "Consultancy", "Framework"];
const empty = { name: "", client: "", project: "", type: "Main Contract", value: "", start: "", end: "", status: "Active", scope: "" };

function contractStatus(status) {
  if (status === "Active") return "status status-read";
  if (status === "Expiring Soon") return "status status-pending";
  if (status === "Draft") return "status status-planning";
  return "status status-unread";
}

export default function TenantContracts() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addClientContract, updateClientContract, updateWorkProject } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState("All Contracts");
  const [query, setQuery] = useState("");
  const [client, setClient] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState("ct-1");
  const [detailTab, setDetailTab] = useState("Overview");
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(null);
  const [fileName, setFileName] = useState("contracts.xlsx");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const project = projects.find((item) => item.id === projectId) || projects[0] || null;
  const contracts = state.clientContracts || [];
  const totals = {
    total: contracts.length,
    active: contracts.filter((item) => item.status === "Active").length,
    expiring: contracts.filter((item) => item.status === "Expiring Soon").length,
    expired: contracts.filter((item) => item.status === "Expired").length,
    value: contracts.reduce((sum, item) => sum + Number(item.value || 0), 0),
  };
  const slices = [
    { key: "active", label: "Active", value: totals.active, color: "#22c55e" },
    { key: "expiring", label: "Expiring Soon", value: totals.expiring, color: "#f59e0b" },
    { key: "expired", label: "Expired", value: totals.expired, color: "#ef4444" },
    { key: "draft", label: "Draft", value: contracts.filter((item) => item.status === "Draft").length, color: "#3b82f6" },
  ];
  const clients = useMemo(() => [...new Set(contracts.map((item) => item.client))], [contracts]);
  const projectNames = useMemo(() => [...new Set(contracts.map((item) => item.project))], [contracts]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contracts.filter((item) => {
      const tabOk = tab === "Drafts" ? item.status === "Draft"
        : tab === "Active" ? item.status === "Active"
          : tab === "Expired" ? item.status === "Expired"
            : tab === "Renewals" ? item.status === "Expiring Soon"
              : tab === "Amendments" ? item.type === "Amendment"
                : true;
      return tabOk && `${item.name} ${item.client} ${item.project}`.toLowerCase().includes(q)
        && (client === "all" || item.client === client)
        && (projectFilter === "all" || item.project === projectFilter)
        && (type === "all" || item.type === type)
        && (status === "all" || item.status === status);
    });
  }, [client, contracts, projectFilter, query, status, tab, type]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = contracts.find((item) => item.id === selectedId) || contracts[0] || null;
  useEffect(() => { setPage(1); }, [query, client, projectFilter, type, status, pageSize, tab]);

  function exportRows() {
    const lines = ["name,client,project,type,start,end,value,status", ...rows.map((item) => [item.name, item.client, item.project, item.type, item.start, item.end, item.value, item.status].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "contracts.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function download(item) {
    const blob = new Blob([`${item.code}\n${item.name}\n${item.client}\n${item.project}\n${inr(item.value)}\n${item.scope}`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${item.code}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function submit(event) {
    event.preventDefault();
    const id = `ct-${Date.now()}`;
    addClientContract({ ...form, id });
    setSelectedId(id);
    setForm(empty);
    setCreating(false);
    setTab("All Contracts");
    setNote(`${form.name} added.`);
  }

  function submitImport(event) {
    event.preventDefault();
    const id = `ct-${Date.now()}`;
    addClientContract({ ...empty, id, name: `Imported ${fileName.replace(/\.[^.]+$/, "")}`, value: 500000, scope: `Imported from ${fileName}.` });
    setSelectedId(id);
    setImporting(false);
    setTab("All Contracts");
    setNote(`Imported ${fileName}.`);
  }

  function saveEdit(event) {
    event.preventDefault();
    updateClientContract(selected.id, { ...draft, value: Number(draft.value) || 0, history: [{ title: "Contract edited", when: "Just now" }, ...(selected.history || [])] });
    setEditing(false);
  }

  if (!project) return <section className="page"><h1>Contracts & Agreements</h1><p className="empty">Add a project before creating contracts.</p></section>;
  const advance = selected ? Math.round(selected.value * 0.3) : 0;
  const milestone = selected ? Math.round(selected.value * 0.4) : 0;

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Contracts & Agreements</h1>
          <p>Manage client contracts, agreements, scope of work, terms, and track key dates</p>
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
          <button type="button" className="primary" onClick={() => setCreating(true)}>+ Add Contract</button>
          <button type="button" className="ghost" onClick={() => setImporting(true)}>Import</button>
          <button type="button" className="ghost" onClick={exportRows}>Export</button>
        </div>
      </header>
      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="doc" /></span><div><p>Total Contracts</p><strong>{totals.total}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="doc" /></span><div><p>Active Contracts</p><strong>{totals.active}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="bell" /></span><div><p>Expiring Soon</p><strong>{totals.expiring}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="bell" /></span><div><p>Expired Contracts</p><strong>{totals.expired}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="rupee" /></span><div><p>Total Contract Value</p><strong>{inr(totals.value)}</strong></div></div></article>
      </section>
      <div className="section-tabs">{TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
      {note ? <p className="banner">{note}</p> : null}

      {tab !== "Contract Templates" && tab !== "Approval Workflow" ? (
        <>
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search contracts by name, client, project..." />
            <select aria-label="All Clients" value={client} onChange={(event) => setClient(event.target.value)}><option value="all">All Clients</option>{clients.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Projects" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">All Projects</option>{projectNames.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Contract Types" value={type} onChange={(event) => setType(event.target.value)}><option value="all">All Contract Types</option>{TYPES.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All Status</option>{["Active", "Expiring Soon", "Draft", "Expired"].map((item) => <option key={item}>{item}</option>)}</select>
            <span className="chip">Live</span>
            <button type="button" className="ghost" onClick={() => { setQuery(""); setClient("all"); setProjectFilter("all"); setType("all"); setStatus("all"); }}>Filter</button>
            <button type="button" className="ghost" onClick={exportRows}>Export</button>
          </div>
          <div className="plan-layout wide">
            <article className="card">
              <div className="table-tools"><h3>Contracts ({rows.length})</h3></div>
              <div className="table-scroll">
                <table className="dense">
                  <thead><tr><th /><th>#</th><th>Contract Name</th><th>Client</th><th>Project</th><th>Contract Type</th><th>Start Date</th><th>End Date</th><th>Contract Value (₹)</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {visible.map((item, index) => (
                      <tr key={item.id} className={selected?.id === item.id ? "picked" : ""} onClick={() => navigate(`/workspace/contracts/${item.id}`)}>
                        <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.name}`} /></td>
                        <td>{(current - 1) * pageSize + index + 1}</td>
                        <td><strong>{item.name}</strong></td>
                        <td>{item.client}</td>
                        <td>{item.project}</td>
                        <td>{item.type}</td>
                        <td>{prettyDate(item.start)}</td>
                        <td>{prettyDate(item.end)}</td>
                        <td>{inr(item.value)}</td>
                        <td><span className={contractStatus(item.status)}>{item.status}</span></td>
                        <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.name}`}>⋮</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="contracts" onPage={setPage} onPageSize={setPageSize} />
            </article>
          </div>
          {tab === "All Contracts" ? (
            <div className="boq-charts">
              <article className="card boq-card">
                <h3>Contract Status</h3>
                <ShareDonut centerValue={String(totals.total)} centerLabel="Total Contracts" total={CONTRACT_COUNTS.total} slices={slices} />
              </article>
              <article className="card"><h3>Contract Value by Status</h3><StatusValueBars points={CONTRACT_VALUE} /></article>
              <article className="card">
                <div className="table-tools"><h3>Upcoming Expirations</h3><button type="button" className="ghost" onClick={() => { setStatus("Expiring Soon"); setTab("Renewals"); }}>View All</button></div>
                <ul className="deadline-list">{contractExpirations.map((item) => <li key={item.name}><strong>{item.day}<small>{item.month}</small></strong><span><strong>{item.name}</strong><small>{item.client} · {inr(item.amount)}</small></span><em>{item.days}</em></li>)}</ul>
              </article>
              <article className="card">
                <div className="table-tools"><h3>Recent Activities</h3><button type="button" className="ghost" onClick={() => setDetailTab("History")}>View All</button></div>
                <ul className="plain-list">{contractActivity.map((item) => <li key={item.title}><strong>{item.title}</strong><span>{item.target}</span><em>{item.when}</em></li>)}</ul>
              </article>
            </div>
          ) : null}
        </>
      ) : null}

      {tab === "Contract Templates" ? (
        <div className="boq-charts three">{contractTemplates.map((item) => <article key={item.name} className="card"><h3>{item.name}</h3><p>{item.type}</p><p className="muted">{item.use}</p><button type="button" className="primary" onClick={() => { setForm({ ...empty, name: item.name.replace(" Template", ""), type: item.type }); setCreating(true); }}>Use Template</button></article>)}</div>
      ) : null}
      {tab === "Approval Workflow" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Contract</th><th>Client</th><th>Status</th><th>Step</th></tr></thead>
          <tbody>
            {(state.clientContracts || []).map((item) => (
              <tr key={item.id}><td>{item.name}</td><td>{item.client}</td><td><span className={contractStatus(item.status)}>{item.status}</span></td><td>{item.status === "Draft" ? "Awaiting approval" : item.status}</td></tr>
            ))}
            {(state.clientContracts || []).length ? null : <tr><td colSpan="4" className="muted">No contracts yet.</td></tr>}
          </tbody>
        </table></article>
      ) : null}

      {creating ? (
        <Modal title="Add Contract" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Contract name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
            <label>Client<select value={form.client} onChange={(event) => setForm({ ...form, client: event.target.value })}><option value="">Select client</option>{[...new Set((state.workProjects || []).map((item) => item.client).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Project<input value={form.project} onChange={(event) => setForm({ ...form, project: event.target.value })} required /></label>
            <label>Type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Value (₹)<input type="number" min="1" value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} /></label>
            <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{["Active", "Expiring Soon", "Draft", "Expired"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Scope<textarea rows={3} value={form.scope} onChange={(event) => setForm({ ...form, scope: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">Add Contract</button></div>
          </form>
        </Modal>
      ) : null}
      {importing ? (
        <Modal title="Import Contracts" onClose={() => setImporting(false)}>
          <form className="form" onSubmit={submitImport}>
            <label>File name<input value={fileName} onChange={(event) => setFileName(event.target.value)} required /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setImporting(false)}>Cancel</button><button className="primary" type="submit">Import</button></div>
          </form>
        </Modal>
      ) : null}
      {editing && selected && draft ? (
        <Modal title="Edit Contract" onClose={() => setEditing(false)}>
          <form className="form" onSubmit={saveEdit}>
            <label>Name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
            <label>Value (₹)<input type="number" min="0" value={draft.value} onChange={(event) => setDraft({ ...draft, value: event.target.value })} /></label>
            <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>{["Active", "Expiring Soon", "Draft", "Expired"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Payment terms<input value={draft.terms} onChange={(event) => setDraft({ ...draft, terms: event.target.value })} /></label>
            <label>Work scope<textarea rows={3} value={draft.scope} onChange={(event) => setDraft({ ...draft, scope: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

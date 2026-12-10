import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { DocUploads, ShareDonut } from "../../components/Charts";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { prettyDate } from "../../data/platform";
import { DOC_COUNTS, DOC_MONTHS, DOC_PROJECTS, DOC_STATUS, DOC_TYPES } from "../../data/workspace";
import { useAuth } from "../../auth";
import { usePlatform } from "../../platform";

const TABS = ["All Documents", "Project Documents", "Contracts", "Drawings & Designs", "Invoices", "Approvals", "Shared Documents", "Recycle Bin"];
const TYPES = ["Drawing", "BOQ", "Contract", "Invoice", "Site Photos", "Report", "Quotation", "Design", "Compliance", "Meeting Notes", "Folder"];
const empty = { name: "", project: "", type: "Drawing", status: "Pending" };

function docClass(status) {
  if (status === "Approved") return "status status-read";
  if (status === "Expired" || status === "Rejected") return "status status-unread";
  if (status === "In Review") return "status status-planning";
  if (status === "Draft") return "status status-soft";
  return "status status-pending";
}

function typeBucket(type) {
  if (type === "Drawing") return "Drawings";
  if (type === "Contract") return "Contracts";
  if (type === "Invoice") return "Invoices";
  if (type === "Report") return "Reports";
  if (type === "Site Photos") return "Photos";
  if (type === "BOQ") return "BOQ";
  return "Others";
}

function projectBucket(name) {
  return name || "Unspecified";
}

export default function TenantDocuments() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { state, setWorkspaceTenant, addProjectDocument, updateProjectDocument, updateWorkProject } = usePlatform();
  const me = `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.email || "Admin";
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState("All Documents");
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [tag, setTag] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState("doc-1");
  const [detailTab, setDetailTab] = useState("Details");
  const [span, setSpan] = useState("Monthly");
  const [creating, setCreating] = useState(false);
  const [folder, setFolder] = useState(false);
  const [importing, setImporting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [more, setMore] = useState(false);
  const [form, setForm] = useState(empty);
  const [folderName, setFolderName] = useState("Site folder");
  const [fileName, setFileName] = useState("drawings.zip");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const project = projects.find((item) => item.id === projectId) || projects[0] || null;
  const documents = state.projectDocuments || [];
  const live = documents.filter((item) => !item.deleted);
  const totals = {
    total: live.length,
    size: (live.reduce((sum, item) => sum + Number(item.sizeMb || 0), 0) / 1024).toFixed(1),
    pending: live.filter((item) => item.status === "Pending").length,
    expired: live.filter((item) => item.status === "Expired").length,
    shared: live.filter((item) => item.sharedNow || item.shared).length,
  };
  const typeColors = { Drawings: "#3b82f6", Contracts: "#22c55e", Invoices: "#f59e0b", Reports: "#6366f1", Photos: "#ef4444", BOQ: "#0ea5e9", Others: "#94a3b8" };
  const typeSlices = Object.entries(live.reduce((acc, doc) => {
    const key = typeBucket(doc.type);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {})).map(([name, value]) => ({ key: name, label: name, color: typeColors[name] || "#94a3b8", value }));
  const statusSlices = Object.entries(live.reduce((acc, doc) => {
    acc[doc.status] = (acc[doc.status] || 0) + 1;
    return acc;
  }, {})).map(([name, value]) => ({ key: name, label: name, color: name === "Approved" ? "#22c55e" : name === "Pending" ? "#f59e0b" : "#64748b", value }));
  const projectBars = Object.entries(live.reduce((acc, doc) => {
    const key = projectBucket(doc.project);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {})).map(([name, value]) => ({ name, value }));
  const tags = useMemo(() => [...new Set(documents.flatMap((item) => item.tags || []))].sort(), [documents]);
  const projectNames = useMemo(() => [...new Set(documents.map((item) => item.project))], [documents]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((item) => {
      const tabOk = tab === "Recycle Bin" ? item.deleted
        : item.deleted ? false
          : tab === "Contracts" ? item.type === "Contract"
            : tab === "Drawings & Designs" ? item.type === "Drawing" || item.type === "Design"
              : tab === "Invoices" ? item.type === "Invoice"
                : tab === "Approvals" ? item.status === "Pending" || item.status === "In Review"
                  : tab === "Shared Documents" ? item.shared || item.sharedNow
                    : tab === "Project Documents" ? item.project !== "Internal"
                      : true;
      return tabOk && `${item.name} ${item.project} ${item.by} ${(item.tags || []).join(" ")}`.toLowerCase().includes(q)
        && (projectFilter === "all" || item.project === projectFilter)
        && (type === "all" || item.type === type)
        && (status === "all" || item.status === status)
        && (tag === "all" || (item.tags || []).includes(tag));
    });
  }, [documents, projectFilter, query, status, tab, tag, type]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = documents.find((item) => item.id === selectedId) || null;
  const months = span === "Quarterly"
    ? ["Q1", "Q2", "Q3", "Q4"].map((month, index) => {
      const group = DOC_MONTHS.slice(index * 3, index * 3 + 3);
      return { month, count: group.reduce((sum, item) => sum + item.count, 0), size: group.reduce((sum, item) => sum + item.size, 0) };
    })
    : DOC_MONTHS;
  useEffect(() => { setPage(1); }, [query, projectFilter, type, status, tag, pageSize, tab]);

  function exportRows() {
    const lines = ["name,project,type,size,version,by,date,status", ...rows.map((item) => [item.name, item.project, item.type, item.size, item.version, item.by, item.date, item.status].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "documents.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function downloadSelected() {
    if (!selected) return;
    const blob = new Blob([`${selected.name}\n${selected.project}\n${selected.description || ""}`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = selected.name;
    link.click();
    URL.revokeObjectURL(url);
    setNote(`Downloaded ${selected.name}.`);
  }

  function submit(event) {
    event.preventDefault();
    const id = `doc-${Date.now()}`;
    addProjectDocument({ ...form, id });
    setSelectedId(id);
    setForm(empty);
    setCreating(false);
    setTab("All Documents");
    setNote(`${form.name} uploaded.`);
  }

  function submitFolder(event) {
    event.preventDefault();
    const id = `doc-${Date.now()}`;
    addProjectDocument({ id, name: folderName, project: project?.name || "", type: "Folder", status: "Approved", size: "—", sizeMb: 0 });
    setSelectedId(id);
    setFolder(false);
    setNote(`Folder ${folderName} created.`);
  }

  function submitImport(event) {
    event.preventDefault();
    const id = `doc-${Date.now()}`;
    addProjectDocument({ id, name: fileName, project: project?.name || "", type: "Report", status: "Pending" });
    setSelectedId(id);
    setImporting(false);
    setNote(`Imported ${fileName}.`);
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Documents Management</h1>
          <p>Store, manage, share and approve project documents with version control and access permissions</p>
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
          <button type="button" className="primary" onClick={() => setCreating(true)}>+ Upload Document</button>
          <button type="button" className="primary" onClick={() => setFolder(true)}>+ New Folder</button>
          <button type="button" className="ghost" onClick={() => setImporting(true)}>Import</button>
          <button type="button" className="ghost" onClick={exportRows}>Export</button>
        </div>
      </header>
      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="doc" /></span><div><p>Total Documents</p><strong>{totals.total.toLocaleString("en-IN")}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="box" /></span><div><p>Total Size</p><strong>{totals.size} GB</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="bell" /></span><div><p>Pending Approval</p><strong>{totals.pending}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="bell" /></span><div><p>Expired Documents</p><strong>{totals.expired}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="users" /></span><div><p>Shared with External</p><strong>{totals.shared}</strong></div></div></article>
      </section>
      <div className="section-tabs">{TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
      {note ? <p className="banner">{note}</p> : null}

      <div className="filters">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search documents by name, tag, project, or uploaded by..." />
        <select aria-label="All Projects" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">All Projects</option>{projectNames.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="All Document Types" value={type} onChange={(event) => setType(event.target.value)}><option value="all">All Document Types</option>{TYPES.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All Status</option>{["Approved", "Pending", "Rejected", "Expired", "In Review", "Draft"].map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="All Tags" value={tag} onChange={(event) => setTag(event.target.value)}><option value="all">All Tags</option>{tags.map((item) => <option key={item}>{item}</option>)}</select>
        <button type="button" className="ghost" onClick={() => { setQuery(""); setProjectFilter("all"); setType("all"); setStatus("all"); setTag("all"); }}>Filter</button>
        <button type="button" className="ghost" onClick={exportRows}>Export</button>
      </div>
      <div className="plan-layout wide">
        <article className="card">
          <div className="table-tools"><h3>{tab === "Recycle Bin" ? "Recycle Bin" : "Documents"} ({rows.length.toLocaleString("en-IN")})</h3><button type="button" className="primary" onClick={() => setCreating(true)}>+ Upload Document</button></div>
          <div className="table-scroll">
            <table className="dense">
              <thead><tr><th /><th>#</th><th>Document Name</th><th>Project</th><th>Document Type</th><th>Size</th><th>Version</th><th>Uploaded By</th><th>Upload Date</th><th>Status</th><th /></tr></thead>
              <tbody>
                {visible.map((item, index) => (
                  <tr key={item.id} className={selected?.id === item.id ? "picked" : ""} onClick={() => navigate(`/workspace/documents/${item.id}`)}>
                    <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.name}`} /></td>
                    <td>{(current - 1) * pageSize + index + 1}</td>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.project}</td>
                    <td>{item.type}</td>
                    <td>{item.size}</td>
                    <td>{item.version}</td>
                    <td>{item.by}</td>
                    <td>{prettyDate(item.date)}</td>
                    <td><span className={docClass(item.status)}>{item.status}</span></td>
                    <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.name}`}>⋮</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="documents" onPage={setPage} onPageSize={setPageSize} />
        </article>
      </div>

      {tab === "All Documents" ? (
        <div className="boq-charts">
          <article className="card boq-card">
            <h3>Document Type Distribution</h3>
            <ShareDonut centerValue={totals.total.toLocaleString("en-IN")} centerLabel="Total Documents" total={typeSlices.reduce((sum, item) => sum + item.value, 0)} slices={typeSlices} />
          </article>
          <article className="card">
            <div className="table-tools"><h3>Monthly Document Uploads</h3><select aria-label="Upload period" value={span} onChange={(event) => setSpan(event.target.value)}><option>Monthly</option><option>Quarterly</option></select></div>
            <DocUploads points={months} />
          </article>
          <article className="card boq-card">
            <h3>Approval Status</h3>
            <ShareDonut centerValue={totals.total.toLocaleString("en-IN")} centerLabel="Documents" total={statusSlices.reduce((sum, item) => sum + item.value, 0)} slices={statusSlices} />
          </article>
          <article className="card">
            <div className="table-tools"><h3>Top Projects by Documents</h3><button type="button" className="ghost" onClick={() => setTab("Project Documents")}>View All</button></div>
            {projectBars.map((item) => (
              <div key={item.name} className="budget-row">
                <span>{item.name}</span><strong>{item.value.toLocaleString("en-IN")}</strong>
                <span className="meter wide"><i style={{ width: `${Math.round((item.value / projectBars[0].value) * 100)}%`, background: item.color }} /></span>
              </div>
            ))}
          </article>
        </div>
      ) : null}

      {creating ? (
        <Modal title="Upload Document" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Document name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
            <label>Project<select value={form.project} onChange={(event) => setForm({ ...form, project: event.target.value })}><option value="">Select project</option>{projects.map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
            <label>Type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{["Pending", "Approved", "In Review", "Draft"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">Upload Document</button></div>
          </form>
        </Modal>
      ) : null}
      {folder ? (
        <Modal title="New Folder" onClose={() => setFolder(false)}>
          <form className="form" onSubmit={submitFolder}>
            <label>Folder name<input value={folderName} onChange={(event) => setFolderName(event.target.value)} required /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setFolder(false)}>Cancel</button><button className="primary" type="submit">Create Folder</button></div>
          </form>
        </Modal>
      ) : null}
      {importing ? (
        <Modal title="Import Documents" onClose={() => setImporting(false)}>
          <form className="form" onSubmit={submitImport}>
            <label>File name<input value={fileName} onChange={(event) => setFileName(event.target.value)} required /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setImporting(false)}>Cancel</button><button className="primary" type="submit">Import</button></div>
          </form>
        </Modal>
      ) : null}
      {sharing && selected ? (
        <Modal title="Share Document" onClose={() => setSharing(false)}>
          <form className="form" onSubmit={(event) => { event.preventDefault(); updateProjectDocument(selected.id, { shared: true, sharedNow: !selected.shared }); setSharing(false); setNote(`${selected.name} shared.`); }}>
            <p>Share {selected.name} with the project team and external reviewers.</p>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setSharing(false)}>Cancel</button><button className="primary" type="submit">Share</button></div>
          </form>
        </Modal>
      ) : null}
      {more && selected ? (
        <Modal title="More actions" onClose={() => setMore(false)}>
          <div className="form-actions">
            <button type="button" className="ghost" onClick={() => { updateProjectDocument(selected.id, { deleted: !selected.deleted, restored: selected.deleted }); setMore(false); setTab(selected.deleted ? "All Documents" : "Recycle Bin"); setNote(selected.deleted ? `${selected.name} restored.` : `${selected.name} moved to the recycle bin.`); }}>{selected.deleted ? "Restore" : "Move to Recycle Bin"}</button>
            <button type="button" className="primary" onClick={() => { updateProjectDocument(selected.id, { status: "Approved", approvedBy: me, approvedAt: new Date().toISOString() }); setMore(false); setNote(`${selected.name} approved.`); }}>Approve</button>
          </div>
        </Modal>
      ) : null}
    </section>
  );
}

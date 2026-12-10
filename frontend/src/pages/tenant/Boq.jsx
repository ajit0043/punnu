import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CategoryCost, ProcurementTrend, ShareDonut } from "../../components/Charts";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { downloadBoqExcel, parseBoqFile } from "../../data/boqImport";
import { shortBoqName } from "../../data/boqName";
import { inr } from "../../data/platform";
import { BOQ_CATEGORY_COST, BOQ_MONEY, BOQ_MONTHS, TOP_VENDORS, boqQuotes, inventoryRows, materialRequests } from "../../data/workspace";
import { usePlatform } from "../../platform";

const TABS = ["BOQ Items", "Material Requests", "Purchase Orders", "Vendors", "Quotations", "Inventory", "Procurement Reports"];
const VIEW_TAB = {
  BOQ: "BOQ Items",
  "Material Requests": "Material Requests",
  "Purchase Orders": "Purchase Orders",
  Vendors: "Vendors",
  Quotations: "Quotations",
  Inventory: "Inventory",
  "Procurement Reports": "Procurement Reports",
};
const STATUSES = ["In Progress", "Completed", "Pending", "Cancelled"];
const emptyItem = { name: "", code: "", category: "Civil Work", unit: "Cum", qty: "", rate: "", vendor: "", status: "Pending" };
const emptyOrder = { vendor: "", item: "", value: "", status: "Pending" };

function num(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function statusClass(status) {
  if (status === "Completed" || status === "Received" || status === "Approved" || status === "Accepted" || status === "Closed") return "status status-read";
  if (status === "In Progress" || status === "Partial") return "status status-planning";
  if (status === "Cancelled" || status === "Rejected") return "status status-unread";
  return "status status-pending";
}

export default function TenantBoq() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addBoqItem, addBoqItems, updateBoqItem, setBoqStatus, addPurchaseOrder, updateWorkProject } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState("BOQ Items");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [vendor, setVendor] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState("boq-4");
  const [detailTab, setDetailTab] = useState("Overview");
  const [checked, setChecked] = useState([]);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [editing, setEditing] = useState(false);
  const [bulk, setBulk] = useState(false);
  const [form, setForm] = useState(emptyItem);
  const [orderForm, setOrderForm] = useState(emptyOrder);
  const [draft, setDraft] = useState(null);
  const [fileName, setFileName] = useState("");
  const [importRows, setImportRows] = useState([]);
  const [importError, setImportError] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  useEffect(() => {
    const next = VIEW_TAB[params.get("view")];
    if (next) setTab(next);
  }, [params]);

  const project = projects.find((item) => item.id === projectId) || projects[0] || null;
  const source = useMemo(() => {
    if (!project) return [];
    return (state.boqItems || []).filter((item) => item.projectId === project.id || item.project === project.name);
  }, [project, state.boqItems]);
  const orders = useMemo(() => (state.purchaseOrders || []).filter((item) => item.projectId === project?.id), [project, state.purchaseOrders]);
  const totals = {
    items: source.length,
    orders: orders.length,
    received: source.filter((item) => item.status === "Completed").reduce((sum, item) => sum + Number(item.cost || 0), 0),
    pending: source.filter((item) => item.status !== "Completed").reduce((sum, item) => sum + Number(item.cost || 0), 0),
    cost: source.reduce((sum, item) => sum + Number(item.cost || 0), 0),
  };

  const categories = useMemo(() => [...new Set(source.map((item) => item.category))], [source]);
  const vendors = useMemo(() => [...new Set(source.map((item) => item.vendor))].sort(), [source]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return source.filter((item) => {
      const hay = `${item.name} ${item.code} ${item.category}`.toLowerCase();
      return hay.includes(q)
        && (category === "all" || item.category === category)
        && (status === "all" || item.status === status)
        && (vendor === "all" || item.vendor === vendor)
        && (projectFilter === "all" || item.project === projectFilter);
    });
  }, [category, projectFilter, query, source, status, vendor]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = source.find((item) => item.id === selectedId) || source[3] || source[0] || null;

  useEffect(() => { setPage(1); }, [query, category, status, vendor, projectFilter, pageSize, projectId, tab]);

  function exportRows() {
    const slug = String(project?.code || project?.name || "boq").replace(/[^\w.-]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    downloadBoqExcel(rows, `${slug || "boq"}.xlsx`);
  }

  function submitItem(event) {
    event.preventDefault();
    if (!project) return;
    const id = `boq-${Date.now()}`;
    addBoqItem({ ...form, id, projectId: project.id, project: project.name });
    setSelectedId(id);
    setForm(emptyItem);
    setCreating(false);
    setTab("BOQ Items");
    setPage(1);
  }

  async function readImportFile(file) {
    if (!file) return;
    setFileName(file.name);
    setImportBusy(true);
    setImportError("");
    setImportRows([]);
    try {
      const rows = await parseBoqFile(file);
      setImportRows(rows);
    } catch (error) {
      setImportError(error.message || "Could not read this file.");
    } finally {
      setImportBusy(false);
    }
  }

  function submitImport(event) {
    event.preventDefault();
    if (!project || !importRows.length) return;
    addBoqItems(importRows.map((item) => ({
      ...item,
      ownerId: tenantId,
      projectId: project.id,
      project: project.name,
      status: "Pending",
    })));
    setSelectedId("");
    setImporting(false);
    setImportRows([]);
    setFileName("");
    setTab("BOQ Items");
    setPage(1);
    setNote(`Imported ${importRows.length} BOQ line${importRows.length === 1 ? "" : "s"} from ${fileName}.`);
  }

  function closeImport() {
    setImporting(false);
    setImportRows([]);
    setImportError("");
    setFileName("");
  }

  function submitOrder(event) {
    event.preventDefault();
    const id = `po-${Date.now()}`;
    addPurchaseOrder({ ...orderForm, id, code: `PO-${Date.now().toString().slice(-4)}`, projectId: project?.id || "" });
    setOrderForm(emptyOrder);
    setOrdering(false);
    setTab("Purchase Orders");
    setNote(`Purchase order created for ${orderForm.item}.`);
  }

  function saveEdit(event) {
    event.preventDefault();
    const qty = Number(draft.qty) || 0;
    const procured = Number(draft.procured) || 0;
    const rate = Number(draft.rate) || 0;
    updateBoqItem(selected.id, { ...draft, qty, procured, rate, pending: Math.max(qty - procured, 0), cost: qty * rate });
    setEditing(false);
  }

  function toggle(id) {
    setChecked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  if (!project) return <section className="page"><h1>BOQ & Procurement</h1><p className="empty">Add a project before building the bill of quantities.</p></section>;

  const progress = selected ? Math.round((selected.procured / (selected.qty || 1)) * 100) : 0;

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>BOQ & Procurement</h1>
          <p>Manage bills of quantities, material procurement, vendors, and purchase orders</p>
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
          <button type="button" className="ghost" onClick={() => setImporting(true)}>Import BOQ</button>
          <button type="button" className="ghost" onClick={exportRows}>Export Excel</button>
          <button type="button" className="primary" onClick={() => setOrdering(true)}>+ Create Purchase Order</button>
        </div>
      </header>

      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue">BOQ</span><div><p>Total BOQ Items</p><strong>{num(totals.items)}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green">PO</span><div><p>Purchase Orders</p><strong>{num(totals.orders)}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple">₹</span><div><p>Materials Received</p><strong>{inr(totals.received)}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange">₹</span><div><p>Pending Deliveries</p><strong>{inr(totals.pending)}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red">₹</span><div><p>Total Procurement Cost</p><strong>{inr(totals.cost)}</strong></div></div></article>
      </section>

      <div className="section-tabs">
        {TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}
      </div>
      {note ? <p className="banner">{note}</p> : null}

      {tab === "BOQ Items" ? (
        <>
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search BOQ items by name, code, or category..." />
            <select aria-label="All Categories" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All Categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All Status</option>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Vendors" value={vendor} onChange={(event) => setVendor(event.target.value)}><option value="all">All Vendors</option>{vendors.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Projects" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">All Projects</option>{projects.map((item) => <option key={item.id}>{item.name}</option>)}</select>
            <span className="chip">Live</span>
            <button type="button" className="ghost" onClick={() => { setQuery(""); setCategory("all"); setStatus("all"); setVendor("all"); setProjectFilter("all"); }}>Filter</button>
            <button type="button" className="ghost" onClick={exportRows}>Export Excel</button>
          </div>
          <div className="plan-layout wide">
            <article className="card">
              <div className="table-tools">
                <h3>BOQ Items ({num(rows.length)})</h3>
                <div className="row-actions">
                  <button type="button" className="ghost" onClick={() => setBulk(true)}>Bulk Actions</button>
                  <button type="button" className="ghost" onClick={() => setImporting(true)}>Import BOQ</button>
                  <button type="button" className="primary" onClick={() => setCreating(true)}>+ Add BOQ Item</button>
                </div>
              </div>
              <div className="table-scroll">
                <table className="dense">
                  <thead><tr><th /><th>#</th><th>Item Code</th><th>Item Name</th><th>Category</th><th>Unit</th><th>BOQ Qty</th><th>Procured Qty</th><th>Pending Qty</th><th>Unit Rate (₹)</th><th>Total Cost (₹)</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {visible.map((item, index) => (
                      <tr key={item.id} className={selected?.id === item.id ? "picked" : ""} onClick={() => navigate(`/workspace/boq/${item.id}`)}>
                        <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.name}`} checked={checked.includes(item.id)} onChange={() => toggle(item.id)} /></td>
                        <td>{(current - 1) * pageSize + index + 1}</td>
                        <td>{item.code}</td>
                        <td className="item-name" title={item.spec || item.name}><strong>{shortBoqName(item.name)}</strong></td>
                        <td>{item.category}</td>
                        <td>{item.unit}</td>
                        <td>{num(item.qty)}</td>
                        <td>{num(item.procured)}</td>
                        <td className={item.pending > 0 ? "qty-late" : ""}>{num(item.pending)}</td>
                        <td>{num(item.rate)}</td>
                        <td>{num(item.cost)}</td>
                        <td><span className={statusClass(item.status)}>{item.status}</span></td>
                        <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.name}`}>⋮</button></td>
                      </tr>
                    ))}
                    {!visible.length ? <tr><td colSpan={13}>No BOQ items match these filters.</td></tr> : null}
                  </tbody>
                </table>
              </div>
              <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="items" onPage={setPage} onPageSize={setPageSize} />
            </article>
          </div>
          <div className="boq-charts">
            <article className="card boq-card">
              <h3>Procurement Status</h3>
              <ShareDonut
                centerValue={inr(totals.cost)}
                centerLabel="Total Value"
                total={Math.max(source.length, 1)}
                legend="percent"
                slices={[
                  { key: "completed", label: "Completed", value: source.filter((item) => item.status === "Completed").length, color: "#22c55e" },
                  { key: "progress", label: "In Progress", value: source.filter((item) => item.status === "In Progress").length, color: "#3b82f6" },
                  { key: "pending", label: "Pending", value: source.filter((item) => item.status === "Pending").length, color: "#f59e0b" },
                  { key: "cancelled", label: "Cancelled", value: source.filter((item) => item.status === "Cancelled").length, color: "#ef4444" },
                ]}
              />
            </article>
            <article className="card"><h3>Category-wise Cost</h3><CategoryCost points={BOQ_CATEGORY_COST} /></article>
            <article className="card"><h3>Monthly Procurement</h3><ProcurementTrend points={BOQ_MONTHS} /></article>
            <article className="card">
              <div className="table-tools"><h3>Top Vendors</h3><button type="button" className="ghost" onClick={() => setTab("Vendors")}>View All</button></div>
              <table className="dense">
                <thead><tr><th>#</th><th>Vendor Name</th><th>Total Orders</th><th>Value (₹)</th></tr></thead>
                <tbody>{TOP_VENDORS.map((item, index) => <tr key={item.name}><td>{index + 1}</td><td>{item.name}</td><td>{item.orders}</td><td>{num(item.value)}</td></tr>)}</tbody>
              </table>
            </article>
          </div>
        </>
      ) : null}

      {tab === "Material Requests" ? (
        <article className="card table-scroll">
          <table className="dense"><thead><tr><th>Request</th><th>Item</th><th>Qty</th><th>Needed by</th><th>Vendor</th><th>Status</th></tr></thead>
            <tbody>{materialRequests.map((item) => <tr key={item.code}><td>{item.code}</td><td><strong>{item.item}</strong></td><td>{item.qty}</td><td>{item.need}</td><td>{item.vendor}</td><td><span className={statusClass(item.status)}>{item.status}</span></td></tr>)}</tbody>
          </table>
        </article>
      ) : null}

      {tab === "Purchase Orders" ? (
        <article className="card">
          <div className="table-scroll">
            <table className="dense"><thead><tr><th>PO No.</th><th>Vendor</th><th>Item</th><th>Qty</th><th>Value</th><th>Status</th></tr></thead>
              <tbody>{orders.slice(0, 10).map((item) => <tr key={item.id}><td>{item.code}</td><td>{item.vendor}</td><td><strong>{item.item}</strong></td><td>{num(item.qty)}</td><td>{inr(item.value)}</td><td><span className={statusClass(item.status)}>{item.status}</span></td></tr>)}</tbody>
            </table>
          </div>
          <p className="muted">Showing 1 to {Math.min(10, orders.length)} of {num(orders.length)} purchase orders</p>
        </article>
      ) : null}

      {tab === "Vendors" ? (
        <article className="card table-scroll">
          <table className="dense"><thead><tr><th>#</th><th>Vendor Name</th><th>Total Orders</th><th>Value (₹)</th></tr></thead>
            <tbody>{TOP_VENDORS.map((item, index) => <tr key={item.name}><td>{index + 1}</td><td><strong>{item.name}</strong></td><td>{item.orders}</td><td>{num(item.value)}</td></tr>)}</tbody>
          </table>
        </article>
      ) : null}

      {tab === "Quotations" ? (
        <article className="card table-scroll">
          <table className="dense"><thead><tr><th>Quote</th><th>Item</th><th>Vendor</th><th>Rate</th><th>Status</th></tr></thead>
            <tbody>{boqQuotes.map((item) => <tr key={item.code}><td>{item.code}</td><td><strong>{item.item}</strong></td><td>{item.vendor}</td><td>{inr(item.rate)}</td><td><span className={statusClass(item.status)}>{item.status}</span></td></tr>)}</tbody>
          </table>
        </article>
      ) : null}

      {tab === "Inventory" ? (
        <article className="card table-scroll">
          <table className="dense"><thead><tr><th>Item</th><th>In Stock</th><th>Reorder Level</th><th>Location</th></tr></thead>
            <tbody>{inventoryRows.map((item) => <tr key={item.item}><td><strong>{item.item}</strong></td><td>{item.stock}</td><td>{item.reorder}</td><td>{item.location}</td></tr>)}</tbody>
          </table>
        </article>
      ) : null}

      {tab === "Procurement Reports" ? (
        <div className="boq-charts reports">
          <article className="card"><h3>Category-wise Cost</h3><CategoryCost points={BOQ_CATEGORY_COST} /></article>
          <article className="card"><h3>Monthly Procurement</h3><ProcurementTrend points={BOQ_MONTHS} /></article>
        </div>
      ) : null}

      {creating ? (
        <Modal title="Add BOQ Item" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submitItem}>
            <label>Item name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
            <label>Item code<input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="CN-010" /></label>
            <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{["Civil Work", "Structural", "Masonry", "Finishing", "Electrical"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Unit<input value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} required /></label>
            <label>BOQ qty<input type="number" min="1" value={form.qty} onChange={(event) => setForm({ ...form, qty: event.target.value })} /></label>
            <label>Unit rate<input type="number" min="1" value={form.rate} onChange={(event) => setForm({ ...form, rate: event.target.value })} /></label>
            <label>Vendor<select value={form.vendor} onChange={(event) => setForm({ ...form, vendor: event.target.value })}>{TOP_VENDORS.map((item) => <option key={item.name}>{item.name}</option>)}</select></label>
            <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">Add BOQ Item</button></div>
          </form>
        </Modal>
      ) : null}

      {importing ? (
        <Modal title="Import BOQ" onClose={closeImport}>
          <form className="form" onSubmit={submitImport}>
            <p className="muted">Upload a BOQ PDF, Excel or CSV. The document is read and each line is added to the table for {project.name}.</p>
            <label>
              BOQ file
              <input
                type="file"
                accept=".pdf,.csv,.tsv,.txt,.xlsx,.xls,.ods,application/pdf,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(event) => readImportFile(event.target.files?.[0])}
              />
            </label>
            {fileName ? <p className="muted">{fileName}{importBusy ? " — reading…" : ""}</p> : null}
            {importError ? <p className="empty">{importError}</p> : null}
            {importRows.length ? (
              <div className="table-scroll">
                <table className="dense">
                  <thead><tr><th>Code</th><th>Item</th><th>Category</th><th>Unit</th><th>Qty</th><th>Rate</th></tr></thead>
                  <tbody>
                    {importRows.slice(0, 12).map((item, index) => (
                      <tr key={`${item.code}-${index}`}>
                        <td>{item.code || "—"}</td>
                        <td className="item-name" title={item.spec || item.name}><strong>{shortBoqName(item.name)}</strong></td>
                        <td>{item.category}</td>
                        <td>{item.unit}</td>
                        <td>{num(item.qty)}</td>
                        <td>{num(item.rate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {importRows.length > 12 ? <p className="muted">{importRows.length - 12} more lines will be imported.</p> : null}
              </div>
            ) : null}
            <div className="form-actions">
              <button type="button" className="ghost" onClick={closeImport}>Cancel</button>
              <button className="primary" type="submit" disabled={!importRows.length || importBusy}>
                Import {importRows.length ? `${importRows.length} lines` : ""}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {ordering ? (
        <Modal title="Create Purchase Order" onClose={() => setOrdering(false)}>
          <form className="form" onSubmit={submitOrder}>
            <label>Vendor<select value={orderForm.vendor} onChange={(event) => setOrderForm({ ...orderForm, vendor: event.target.value })}>{TOP_VENDORS.map((item) => <option key={item.name}>{item.name}</option>)}</select></label>
            <label>Item<input value={orderForm.item} onChange={(event) => setOrderForm({ ...orderForm, item: event.target.value })} required /></label>
            <label>Value (₹)<input type="number" min="1" value={orderForm.value} onChange={(event) => setOrderForm({ ...orderForm, value: event.target.value })} /></label>
            <label>Status<select value={orderForm.status} onChange={(event) => setOrderForm({ ...orderForm, status: event.target.value })}>{["Pending", "Partial", "Received"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setOrdering(false)}>Cancel</button><button className="primary" type="submit">Create Purchase Order</button></div>
          </form>
        </Modal>
      ) : null}

      {editing && selected && draft ? (
        <Modal title="Edit Item" onClose={() => setEditing(false)}>
          <form className="form" onSubmit={saveEdit}>
            <label>Name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
            <label>Vendor<select value={draft.vendor} onChange={(event) => setDraft({ ...draft, vendor: event.target.value })}>{TOP_VENDORS.map((item) => <option key={item.name}>{item.name}</option>)}</select></label>
            <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>BOQ qty<input type="number" min="0" value={draft.qty} onChange={(event) => setDraft({ ...draft, qty: event.target.value })} /></label>
            <label>Procured qty<input type="number" min="0" value={draft.procured} onChange={(event) => setDraft({ ...draft, procured: event.target.value })} /></label>
            <label>Unit rate<input type="number" min="0" value={draft.rate} onChange={(event) => setDraft({ ...draft, rate: event.target.value })} /></label>
            <label>Specification<textarea rows={3} value={draft.spec} onChange={(event) => setDraft({ ...draft, spec: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}

      {bulk ? (
        <Modal title="Bulk Actions" onClose={() => setBulk(false)}>
          <form className="form" onSubmit={(event) => { event.preventDefault(); if (!checked.length) { setNote("Select at least one BOQ item."); setBulk(false); return; } setBoqStatus(checked, "Pending"); setNote(`${checked.length} item${checked.length === 1 ? "" : "s"} marked Pending.`); setChecked([]); setBulk(false); }}>
            <p>{checked.length ? `${checked.length} selected item${checked.length === 1 ? "" : "s"} will be marked Pending.` : "Select rows with the checkboxes, then apply an action."}</p>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setBulk(false)}>Cancel</button><button className="primary" type="submit">Mark Pending</button></div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { HorizontalMoney, ReportBars, ShareDonut } from "../../components/Charts";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import Pager from "../../components/Pager";
import { inr, prettyDate } from "../../data/platform";
import { VENDOR_AGING, VENDOR_MONEY, VENDOR_MONTHS, VENDOR_STATUS, VENDOR_TOP } from "../../data/workspace";
import { usePlatform } from "../../platform";

const TABS = ["All Invoices", "Pending Payments", "Partially Paid", "Overdue", "Vendor Statements", "Purchase Order Links", "Approvals", "Vendor Master", "Payment Reports"];
const empty = { vendorId: "", project: "", po: "", date: "", due: "", amount: "", paid: 0, status: "Pending" };

function payClass(status) {
  if (status === "Paid" || status === "Active") return "status status-read";
  if (status === "Overdue") return "status status-unread";
  return "status status-pending";
}

export default function TenantVendors() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addVendor, updateVendor, addVendorInvoice, updateVendorInvoice, updateWorkProject } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => item.ownerId === tenantId);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState("All Invoices");
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [vendorFilter, setVendorFilter] = useState("all");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState("vin-1");
  const [detailTab, setDetailTab] = useState("Overview");
  const [span, setSpan] = useState("Monthly");
  const [creating, setCreating] = useState(false);
  const [addingVendor, setAddingVendor] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [more, setMore] = useState(false);
  const [form, setForm] = useState(empty);
  const [vendorForm, setVendorForm] = useState({ name: "", phone: "", email: "" });
  const [draft, setDraft] = useState(null);
  const [fileName, setFileName] = useState("invoices.xlsx");
  const [payAmount, setPayAmount] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const project = projects.find((item) => item.id === projectId) || projects[0] || null;
  const invoices = state.vendorInvoices || [];
  const vendors = state.vendorDirectory || [];
  const totals = {
    vendors: vendors.length,
    invoices: invoices.length,
    value: invoices.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    outstanding: invoices.reduce((sum, item) => sum + Number(item.balance || 0), 0),
    paidMonth: invoices.reduce((sum, item) => sum + Number(item.paid || item.paidAdjust || 0), 0),
  };
  const statusSlices = Object.entries(invoices.reduce((acc, invoice) => {
    acc[invoice.status] = (acc[invoice.status] || 0) + 1;
    return acc;
  }, {})).map(([name, value]) => ({ key: name, label: name, color: name === "Paid" ? "#22c55e" : name === "Overdue" ? "#ef4444" : "#f59e0b", value }));
  const vendorNames = useMemo(() => [...new Set(invoices.map((item) => item.vendor))], [invoices]);
  const projectNames = useMemo(() => [...new Set(invoices.map((item) => item.project))], [invoices]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((item) => {
      const tabOk = tab === "Pending Payments" ? item.status === "Pending"
        : tab === "Partially Paid" ? item.status === "Partial"
          : tab === "Overdue" ? item.status === "Overdue"
            : tab === "Approvals" ? item.status !== "Paid"
              : true;
      return tabOk && `${item.code} ${item.vendor} ${item.project} ${item.po}`.toLowerCase().includes(q)
        && (projectFilter === "all" || item.project === projectFilter)
        && (vendorFilter === "all" || item.vendor === vendorFilter)
        && (status === "all" || item.status === status)
        && (!from || item.date >= from) && (!to || item.date <= to);
    });
  }, [from, invoices, projectFilter, query, status, tab, to, vendorFilter]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = invoices.find((item) => item.id === selectedId) || null;
  const vendor = vendors.find((item) => item.id === selected?.vendorId) || vendors.find((item) => item.name === selected?.vendor) || null;
  const vendorInvoices = vendor ? invoices.filter((item) => item.vendorId === vendor.id || item.vendor === vendor.name) : [];
  const months = span === "Quarterly"
    ? ["Q1", "Q2", "Q3", "Q4"].map((month, index) => {
      const group = VENDOR_MONTHS.slice(index * 3, index * 3 + 3);
      return { month, invoice: group.reduce((sum, item) => sum + item.invoice, 0), paid: group.reduce((sum, item) => sum + item.paid, 0) };
    })
    : VENDOR_MONTHS;
  const statements = useMemo(() => {
    const map = new Map();
    invoices.forEach((item) => {
      const currentGroup = map.get(item.vendor) || { name: item.vendor, amount: 0, paid: 0, balance: 0 };
      currentGroup.amount += Number(item.amount);
      currentGroup.paid += Number(item.paid);
      currentGroup.balance += Number(item.balance);
      map.set(item.vendor, currentGroup);
    });
    return [...map.values()];
  }, [invoices]);
  useEffect(() => { setPage(1); }, [query, projectFilter, vendorFilter, status, from, to, pageSize, tab]);

  const listTabs = ["All Invoices", "Pending Payments", "Partially Paid", "Overdue", "Approvals"].includes(tab);

  function exportRows() {
    const lines = ["invoice,vendor,project,po,date,due,amount,paid,balance,status", ...rows.map((item) => [item.code, item.vendor, item.project, item.po, item.date, item.due, item.amount, item.paid, item.balance, item.status].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "vendor-invoices.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function submit(event) {
    event.preventDefault();
    const chosen = vendors.find((item) => item.id === form.vendorId) || vendors[0];
    const id = `vin-${Date.now()}`;
    addVendorInvoice({ ...form, id, vendorId: chosen.id, vendor: chosen.name });
    setSelectedId(id);
    setForm(empty);
    setCreating(false);
    setTab("All Invoices");
    setNote(`Invoice added for ${chosen.name}.`);
  }

  function submitVendor(event) {
    event.preventDefault();
    const id = `sup-${Date.now()}`;
    addVendor({ ...vendorForm, id });
    setAddingVendor(false);
    setVendorForm({ name: "", phone: "", email: "" });
    setTab("Vendor Master");
    setNote(`${vendorForm.name} added.`);
  }

  function submitImport(event) {
    event.preventDefault();
    const id = `vin-${Date.now()}`;
    addVendorInvoice({ ...empty, id, vendorId: "", vendor: "", po: fileName.replace(/\.[^.]+$/, "") });
    setSelectedId(id);
    setImporting(false);
    setNote(`Imported ${fileName}.`);
  }

  function saveEdit(event) {
    event.preventDefault();
    if (!vendor) return;
    updateVendor(vendor.id, draft);
    setEditing(false);
    setNote(`${draft.name} updated.`);
  }

  function processPay(event) {
    event.preventDefault();
    if (!selected) return;
    const delta = Math.min(Number(payAmount) || 0, Number(selected.balance));
    if (!delta) {
      setPaying(false);
      setNote(`Nothing outstanding on ${selected.code}.`);
      return;
    }
    const paid = Number(selected.paid) + delta;
    const balance = Number(selected.amount) - paid;
    updateVendorInvoice(selected.id, {
      paid,
      balance,
      status: balance <= 0 ? "Paid" : "Partial",
      paidAdjust: Number(selected.paidAdjust || 0) + delta,
    });
    if (vendor) updateVendor(vendor.id, { outstanding: Math.max(0, Number(vendor.outstanding) - delta), paidYtd: Number(vendor.paidYtd) + delta, payments: [{ title: `Payment ${selected.code}`, when: "24 Oct 2025", amount: delta }, ...(vendor.payments || [])] });
    setPaying(false);
    setNote(`Paid ${inr(delta)} on ${selected.code}.`);
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Vendor Payments</h1>
          <p>Manage supplier invoices, purchase order references, payments, outstanding balances and approvals</p>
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
          <button type="button" className="primary" onClick={() => { const openInvoice = invoices.find((item) => item.balance > 0) || selected; if (openInvoice) { setSelectedId(openInvoice.id); setPayAmount(openInvoice.balance); } setPaying(true); }}>+ Pay Vendor</button>
          <button type="button" className="ghost" onClick={() => setImporting(true)}>Import</button>
          <button type="button" className="ghost" onClick={exportRows}>Export</button>
        </div>
      </header>
      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="building" /></span><div><p>Total Vendors</p><strong>{totals.vendors}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="doc" /></span><div><p>Total Invoices</p><strong>{totals.invoices}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="doc" /></span><div><p>Total Invoice Value</p><strong>{inr(totals.value)}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="bell" /></span><div><p>Outstanding Amount</p><strong>{inr(totals.outstanding)}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="rupee" /></span><div><p>Paid This Month</p><strong>{inr(totals.paidMonth)}</strong></div></div></article>
      </section>
      <div className="section-tabs">{TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
      {note ? <p className="banner">{note}</p> : null}

      {listTabs ? (
        <>
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by invoice no., vendor name, project, PO no..." />
            <select aria-label="All Projects" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">All Projects</option>{projectNames.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Vendors" value={vendorFilter} onChange={(event) => setVendorFilter(event.target.value)}><option value="all">All Vendors</option>{vendorNames.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="All Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All Status</option>{["Paid", "Partial", "Overdue", "Pending"].map((item) => <option key={item}>{item}</option>)}</select>
            <input aria-label="From" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
            <input aria-label="To" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
            <button type="button" className="ghost" onClick={() => { setQuery(""); setProjectFilter("all"); setVendorFilter("all"); setStatus("all"); setFrom("2025-01-01"); setTo("2025-12-31"); }}>Filter</button>
            <button type="button" className="ghost" onClick={exportRows}>Export</button>
          </div>
          <div className="plan-layout wide">
            <article className="card">
              <div className="table-tools"><h3>Vendor Invoices ({rows.length})</h3><button type="button" className="primary" onClick={() => setCreating(true)}>+ Add Invoice</button></div>
              <div className="table-scroll">
                <table className="dense">
                  <thead><tr><th /><th>#</th><th>Invoice No.</th><th>Vendor Name</th><th>Project</th><th>PO No.</th><th>Invoice Date</th><th>Due Date</th><th>Amount (₹)</th><th>Paid (₹)</th><th>Balance (₹)</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {visible.map((item, index) => (
                      <tr key={item.id} className={selected?.id === item.id ? "picked" : ""} onClick={() => navigate(`/workspace/vendors/${item.id}`)}>
                        <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${item.code}`} /></td>
                        <td>{(current - 1) * pageSize + index + 1}</td>
                        <td><strong>{item.code}</strong></td>
                        <td>{item.vendor}</td>
                        <td>{item.project}</td>
                        <td>{item.po}</td>
                        <td>{prettyDate(item.date)}</td>
                        <td>{prettyDate(item.due)}</td>
                        <td>{Number(item.amount).toLocaleString("en-IN")}</td>
                        <td>{Number(item.paid).toLocaleString("en-IN")}</td>
                        <td>{Number(item.balance).toLocaleString("en-IN")}</td>
                        <td><span className={payClass(item.status)}>{item.status}</span></td>
                        <td><button type="button" className="icon-btn tiny" aria-label={`Open ${item.code}`}>⋮</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="invoices" onPage={setPage} onPageSize={setPageSize} />
            </article>
          </div>
        </>
      ) : null}

      {tab === "Vendor Statements" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>Vendor</th><th>Invoiced</th><th>Paid</th><th>Balance</th></tr></thead><tbody>
          {statements.map((item) => <tr key={item.name}><td>{item.name}</td><td>{inr(item.amount)}</td><td>{inr(item.paid)}</td><td>{inr(item.balance)}</td></tr>)}
        </tbody></table></article>
      ) : null}
      {tab === "Purchase Order Links" ? (
        <article className="card table-scroll"><table className="dense"><thead><tr><th>PO No.</th><th>Invoice</th><th>Vendor</th><th>Project</th><th>Amount</th></tr></thead><tbody>
          {invoices.slice(0, 30).map((item) => <tr key={item.id}><td>{item.po}</td><td>{item.code}</td><td>{item.vendor}</td><td>{item.project}</td><td>{inr(item.amount)}</td></tr>)}
        </tbody></table></article>
      ) : null}
      {tab === "Vendor Master" ? (
        <article className="card">
          <div className="table-tools"><h3>Vendor Master ({vendors.length})</h3><button type="button" className="primary" onClick={() => setAddingVendor(true)}>+ Add Vendor</button></div>
          <div className="table-scroll"><table className="dense"><thead><tr><th>Code</th><th>Vendor</th><th>Type</th><th>City</th><th>Outstanding</th><th>Status</th></tr></thead><tbody>
            {vendors.map((item) => <tr key={item.id} onClick={() => navigate(`/workspace/vendors/${item.id}`)}><td>{item.code}</td><td><strong>{item.name}</strong></td><td>{item.type}</td><td>{item.city}</td><td>{inr(item.outstanding)}</td><td><span className={payClass(item.status)}>{item.status}</span></td></tr>)}
          </tbody></table></div>
        </article>
      ) : null}

      {tab === "All Invoices" || tab === "Payment Reports" ? (
        <div className="boq-charts">
          <article className="card boq-card">
            <h3>Payment Status</h3>
            <ShareDonut centerValue={String(totals.invoices)} centerLabel="Total Invoices" total={statusSlices.reduce((sum, item) => sum + item.value, 0)} slices={statusSlices} />
          </article>
          <article className="card">
            <div className="table-tools"><h3>Monthly Vendor Payments</h3><select aria-label="Trend period" value={span} onChange={(event) => setSpan(event.target.value)}><option>Monthly</option><option>Quarterly</option></select></div>
            <ReportBars points={months} max={span === "Quarterly" ? 12000000 : 4000000} bars={[{ key: "invoice", name: "Invoice Value", color: "#3b82f6" }, { key: "paid", name: "Paid Amount", color: "#93c5fd" }]} />
          </article>
          <article className="card">
            <div className="table-tools"><h3>Top Vendors by Invoice Value</h3><button type="button" className="ghost" onClick={() => setTab("Vendor Master")}>View All</button></div>
            <HorizontalMoney points={VENDOR_TOP} />
          </article>
          <article className="card boq-card">
            <h3>Aging Analysis (Outstanding)</h3>
            <ShareDonut centerValue={inr(totals.outstanding)} centerLabel="Outstanding" total={VENDOR_AGING.reduce((sum, item) => sum + item.value, 0)} legend="percent" slices={VENDOR_AGING.map((item) => ({ key: item.name, label: item.name, value: item.value, color: item.color, detail: inr(item.value) }))} />
          </article>
        </div>
      ) : null}

      {creating ? (
        <Modal title="Add Invoice" onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Vendor<select value={form.vendorId} onChange={(event) => setForm({ ...form, vendorId: event.target.value })}>{vendors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label>Project<select value={form.project} onChange={(event) => setForm({ ...form, project: event.target.value })}><option value="">Select project</option>{projects.map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
            <label>PO No.<input value={form.po} onChange={(event) => setForm({ ...form, po: event.target.value })} required /></label>
            <label>Amount (₹)<input type="number" min="1" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
            <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{["Pending", "Partial", "Paid", "Overdue"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button><button className="primary" type="submit">Add Invoice</button></div>
          </form>
        </Modal>
      ) : null}
      {addingVendor ? (
        <Modal title="Add Vendor" onClose={() => setAddingVendor(false)}>
          <form className="form" onSubmit={submitVendor}>
            <label>Vendor name<input value={vendorForm.name} onChange={(event) => setVendorForm({ ...vendorForm, name: event.target.value })} required /></label>
            <label>Phone<input value={vendorForm.phone} onChange={(event) => setVendorForm({ ...vendorForm, phone: event.target.value })} /></label>
            <label>Email<input value={vendorForm.email} onChange={(event) => setVendorForm({ ...vendorForm, email: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setAddingVendor(false)}>Cancel</button><button className="primary" type="submit">Add Vendor</button></div>
          </form>
        </Modal>
      ) : null}
      {importing ? (
        <Modal title="Import Invoices" onClose={() => setImporting(false)}>
          <form className="form" onSubmit={submitImport}>
            <label>File name<input value={fileName} onChange={(event) => setFileName(event.target.value)} required /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setImporting(false)}>Cancel</button><button className="primary" type="submit">Import</button></div>
          </form>
        </Modal>
      ) : null}
      {editing && draft ? (
        <Modal title="Edit Vendor" onClose={() => setEditing(false)}>
          <form className="form" onSubmit={saveEdit}>
            <label>Name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
            <label>Phone<input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} /></label>
            <label>Email<input value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></label>
            <label>City<input value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
      {paying && selected ? (
        <Modal title="Pay Vendor" onClose={() => setPaying(false)}>
          <form className="form" onSubmit={processPay}>
            <label>Invoice<input value={`${selected.code} · ${selected.vendor}`} readOnly /></label>
            <label>Amount (₹)<input type="number" min="1" value={payAmount} onChange={(event) => setPayAmount(event.target.value)} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setPaying(false)}>Cancel</button><button className="primary" type="submit">Pay Vendor</button></div>
          </form>
        </Modal>
      ) : null}
      {more && vendor ? (
        <Modal title="More actions" onClose={() => setMore(false)}>
          <div className="form-actions">
            <button type="button" className="ghost" onClick={() => { updateVendor(vendor.id, { status: vendor.status === "Active" ? "Inactive" : "Active" }); setMore(false); setNote(`${vendor.name} marked ${vendor.status === "Active" ? "Inactive" : "Active"}.`); }}>Mark {vendor.status === "Active" ? "Inactive" : "Active"}</button>
            <button type="button" className="primary" onClick={() => setMore(false)}>Close</button>
          </div>
        </Modal>
      ) : null}
    </section>
  );
}

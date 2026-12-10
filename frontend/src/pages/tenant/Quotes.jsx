import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Modal from "../../components/Modal";
import { inr, prettyDate } from "../../data/platform";
import { usePlatform } from "../../platform";

const STATUSES = ["Draft", "Sent", "Accepted", "Rejected", "Expired"];

export default function TenantQuotes({ kind }) {
  const isSales = kind === "sales";
  const title = isSales ? "Sales Quote" : "Purchase Quote";
  const partyLabel = isSales ? "Client" : "Vendor";
  const prefix = isSales ? "SQ" : "PQ";
  const collection = isSales ? "salesQuotes" : "purchaseQuotes";
  const path = isSales ? "/workspace/sales-quotes" : "/workspace/purchase-quotes";

  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addQuote, updateQuote } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const projects = (state.workProjects || []).filter((item) => !tenantId || item.ownerId === tenantId);
  const parties = (state.parties || []).filter((item) => !tenantId || item.ownerId === tenantId);
  const vendors = (state.vendorDirectory || []).filter((item) => !tenantId || item.ownerId === tenantId);
  const partyNames = isSales
    ? parties.filter((item) => item.type === "Client" || !item.type).map((item) => item.name)
    : [...new Set([...vendors.map((item) => item.name), ...parties.filter((item) => item.type === "Vendor").map((item) => item.name)])].filter(Boolean);

  const empty = { name: "", party: partyNames[0] || "", projectId: projects[0]?.id || "", amount: "", status: "Draft", validUntil: "", notes: "" };
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(empty);

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const owned = useMemo(
    () => (state[collection] || []).filter((item) => !tenantId || item.ownerId === tenantId),
    [collection, state, tenantId],
  );
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return owned.filter((item) => {
      const hay = `${item.code} ${item.name} ${item.party} ${item.project}`.toLowerCase();
      return hay.includes(q) && (status === "all" || item.status === status);
    });
  }, [owned, query, status]);
  const counts = {
    all: owned.length,
    ...Object.fromEntries(STATUSES.map((item) => [item, owned.filter((row) => row.status === item).length])),
  };

  function submit(event) {
    event.preventDefault();
    if (!form.name.trim()) return;
    const project = projects.find((item) => item.id === form.projectId);
    addQuote(kind, {
      ...form,
      ownerId: tenantId,
      project: project?.name || "",
      projectId: project?.id || "",
      name: form.name.trim(),
    });
    setCreating(false);
    setForm(empty);
  }

  return (
    <section className="page parties-page">
      <header className="parties-bar">
        <div className="parties-title">
          <h1>{title}</h1>
          <nav className="parties-counts" aria-label="Filter by status">
            <button type="button" className={status === "all" ? "on" : ""} onClick={() => setStatus("all")}>All <b>{counts.all}</b></button>
            {STATUSES.map((item) => (
              <button key={item} type="button" className={status === item ? "on" : ""} onClick={() => setStatus(item)}>
                {item} <b>{counts[item]}</b>
              </button>
            ))}
          </nav>
        </div>
        <div className="parties-tools">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${title.toLowerCase()}s...`} />
          <button type="button" className="primary compact" onClick={() => { setForm(empty); setCreating(true); }}>+ Add {title}</button>
        </div>
      </header>

      <article className="card parties-card">
        {rows.length === 0 ? (
          <div className="parties-empty">
            <p>{owned.length ? "No quotes match this filter." : `No ${title.toLowerCase()}s yet. Add one for a project.`}</p>
            {owned.length ? null : <button type="button" className="primary compact" onClick={() => { setForm(empty); setCreating(true); }}>+ Add {title}</button>}
          </div>
        ) : (
          <div className="table-scroll">
            <table className="dense parties-table">
              <thead>
                <tr>
                  <th className="num">#</th>
                  <th>Quote</th>
                  <th>{partyLabel}</th>
                  <th>Project</th>
                  <th>Date</th>
                  <th>Valid until</th>
                  <th className="num">Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item, index) => (
                  <tr key={item.id} onClick={() => navigate(`${path}/${item.id}`)}>
                    <td className="num muted">{index + 1}</td>
                    <td>
                      <span className="name-cell">
                        <span>
                          <strong>{item.code}</strong>
                          <small>{item.name}</small>
                        </span>
                      </span>
                    </td>
                    <td>{item.party || "—"}</td>
                    <td className="clip">{item.project || "—"}</td>
                    <td>{prettyDate(item.date)}</td>
                    <td>{prettyDate(item.validUntil)}</td>
                    <td className="num">{inr(item.amount)}</td>
                    <td>
                      <select
                        aria-label="Status"
                        value={item.status}
                        onClick={(event) => event.stopPropagation()}
                        onChange={(event) => updateQuote(kind, item.id, { status: event.target.value })}
                      >
                        {STATUSES.map((value) => <option key={value}>{value}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {creating ? (
        <Modal title={`Add ${title}`} onClose={() => setCreating(false)}>
          <form className="form" onSubmit={submit}>
            <label>Title<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required placeholder={`${prefix} title`} /></label>
            <label>{partyLabel}
              {partyNames.length ? (
                <select value={form.party} onChange={(event) => setForm({ ...form, party: event.target.value })}>
                  {partyNames.map((name) => <option key={name}>{name}</option>)}
                </select>
              ) : (
                <input value={form.party} onChange={(event) => setForm({ ...form, party: event.target.value })} placeholder={partyLabel} />
              )}
            </label>
            <label>Project
              <select value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}>
                <option value="">No project</option>
                {projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label>Amount (₹)<input type="number" min="0" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
            <label>Valid until<input type="date" value={form.validUntil} onChange={(event) => setForm({ ...form, validUntil: event.target.value })} /></label>
            <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Notes<textarea rows={3} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
            <div className="form-actions">
              <button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button>
              <button className="primary" type="submit">Save {title}</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

export function TenantPurchaseQuotes() {
  return <TenantQuotes kind="purchase" />;
}

export function TenantSalesQuotes() {
  return <TenantQuotes kind="sales" />;
}

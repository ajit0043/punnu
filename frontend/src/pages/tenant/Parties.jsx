import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Modal from "../../components/Modal";
import { prettyDate } from "../../data/platform";
import { usePlatform } from "../../platform";

const TYPES = ["Client", "Contractor", "Vendor", "Consultant"];
const empty = { name: "", type: "Client", contact: "", email: "", phone: "", gst: "", city: "", address: "", notes: "" };
const MARKS = ["#2563eb", "#7c3aed", "#0891b2", "#16a34a", "#d97706", "#dc2626"];

function markColor(name) {
  const total = [...String(name || "")].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return MARKS[total % MARKS.length];
}

export default function TenantParties() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addParty, updateParty, deleteParty } = usePlatform();
  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || "";
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const owned = useMemo(() => (state.parties || []).filter((item) => !tenantId || item.ownerId === tenantId), [state.parties, tenantId]);
  const projects = state.workProjects || [];
  const projectCount = (id) => projects.filter((item) => item.partyId === id).length;
  const counts = {
    all: owned.length,
    Client: owned.filter((item) => item.type === "Client").length,
    Contractor: owned.filter((item) => item.type === "Contractor").length,
    Vendor: owned.filter((item) => item.type === "Vendor").length,
    Consultant: owned.filter((item) => item.type === "Consultant").length,
  };
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return owned.filter((item) => {
      const hay = `${item.name} ${item.contact} ${item.email} ${item.city} ${item.phone}`.toLowerCase();
      return hay.includes(q) && (type === "all" || item.type === type);
    });
  }, [owned, query, type]);

  function openCreate() {
    setError("");
    setForm(empty);
    setEditing(null);
    setCreating(true);
  }

  function openEdit(item) {
    setError("");
    setEditing(item.id);
    setForm({
      name: item.name,
      type: item.type,
      contact: item.contact || "",
      email: item.email || "",
      phone: item.phone || "",
      gst: item.gst || "",
      city: item.city || "",
      address: item.address || "",
      notes: item.notes || "",
    });
    setCreating(true);
  }

  function submit(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("Party name is required.");
      return;
    }
    if (editing) {
      updateParty(editing, { ...form, name: form.name.trim() });
    } else {
      addParty({ ...form, ownerId: tenantId });
    }
    setCreating(false);
    setForm(empty);
    setEditing(null);
  }

  function remove(id) {
    if (projectCount(id)) {
      setError("Remove or reassign this party’s projects first.");
      return;
    }
    deleteParty(id);
    setConfirmId("");
  }

  return (
    <section className="page parties-page">
      <header className="parties-bar">
        <div className="parties-title">
          <h1>Parties</h1>
          <nav className="parties-counts" aria-label="Filter by type">
            <button type="button" className={type === "all" ? "on" : ""} onClick={() => setType("all")}>All <b>{counts.all}</b></button>
            {TYPES.map((item) => (
              <button key={item} type="button" className={type === item ? "on" : ""} onClick={() => setType(item)}>
                {item}s <b>{counts[item]}</b>
              </button>
            ))}
          </nav>
        </div>
        <div className="parties-tools">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search parties..." />
          <button type="button" className="primary compact" onClick={openCreate}>+ Add Party</button>
        </div>
      </header>

      {error && !creating ? <p className="form-error">{error}</p> : null}

      <article className="card parties-card">
        {rows.length === 0 ? (
          <div className="parties-empty">
            <p>{owned.length ? "No parties match this filter." : "No parties yet. Add a client or vendor, then create a project under it."}</p>
            {owned.length ? null : <button type="button" className="primary compact" onClick={openCreate}>+ Add Party</button>}
          </div>
        ) : (
          <div className="table-scroll">
            <table className="dense parties-table">
              <thead>
                <tr>
                  <th className="num">#</th>
                  <th>Party</th>
                  <th>Type</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>City</th>
                  <th className="num">Projects</th>
                  <th>Added</th>
                  <th className="actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item, index) => (
                  <tr key={item.id}>
                    <td className="num muted">{index + 1}</td>
                    <td>
                      <span className="name-cell">
                        <i className="mark sm" style={{ background: markColor(item.name) }}>{item.name.slice(0, 1)}</i>
                        <span>
                          <strong>{item.name}</strong>
                          {item.contact ? <small>{item.contact}</small> : null}
                        </span>
                      </span>
                    </td>
                    <td><span className={`plan-pill type-${item.type.toLowerCase()}`}>{item.type}</span></td>
                    <td className="clip">{item.email || "—"}</td>
                    <td>{item.phone || "—"}</td>
                    <td>{item.city || "—"}</td>
                    <td className="num">{projectCount(item.id)}</td>
                    <td>{prettyDate(item.created)}</td>
                    <td className="actions">
                      <div className="table-links">
                        <button type="button" onClick={() => navigate(`/workspace/projects?party=${item.id}`)}>Project</button>
                        <button type="button" onClick={() => openEdit(item)}>Edit</button>
                        {confirmId === item.id ? (
                          <button type="button" className="warn-link" onClick={() => remove(item.id)}>Confirm</button>
                        ) : (
                          <button type="button" className="warn-link" onClick={() => setConfirmId(item.id)}>Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {creating ? (
        <Modal
          className="tenant-modal"
          title={editing ? "Edit Party" : "Add Party"}
          lead="Add the company first. Projects sit under this party."
          onClose={() => setCreating(false)}
        >
          <form className="tenant-form compact-form" onSubmit={submit}>
            <div className="tenant-form-body">
              <section>
                <h3>Type</h3>
                <div className="plan-pick tight" role="group" aria-label="Party type">
                  {TYPES.map((item) => (
                    <button key={item} type="button" className={form.type === item ? "on" : ""} onClick={() => setForm({ ...form, type: item })}>
                      <strong>{item}</strong>
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <h3>Company</h3>
                <div className="tenant-fields">
                  <label className="span-2">Party name
                    <input value={form.name} autoComplete="organization" placeholder="Company name" onChange={(event) => setForm({ ...form, name: event.target.value })} required />
                  </label>
                  <label>GSTIN
                    <input value={form.gst} placeholder="Optional" onChange={(event) => setForm({ ...form, gst: event.target.value })} />
                  </label>
                  <label>City
                    <input value={form.city} placeholder="City" onChange={(event) => setForm({ ...form, city: event.target.value })} />
                  </label>
                  <label className="span-2">Address
                    <input value={form.address} placeholder="Office or site" onChange={(event) => setForm({ ...form, address: event.target.value })} />
                  </label>
                </div>
              </section>
              <section>
                <h3>Contact</h3>
                <div className="tenant-fields">
                  <label>Person
                    <input value={form.contact} autoComplete="name" placeholder="Name" onChange={(event) => setForm({ ...form, contact: event.target.value })} />
                  </label>
                  <label>Email
                    <input type="email" value={form.email} autoComplete="email" placeholder="email@company.com" onChange={(event) => setForm({ ...form, email: event.target.value })} />
                  </label>
                  <label>Phone
                    <input value={form.phone} inputMode="tel" placeholder="+91" onChange={(event) => setForm({ ...form, phone: event.target.value })} />
                  </label>
                  <label className="span-2">Notes
                    <textarea rows={2} value={form.notes} placeholder="Optional" onChange={(event) => setForm({ ...form, notes: event.target.value })} />
                  </label>
                </div>
              </section>
            </div>
            {error ? <p className="form-error tenant-form-error">{error}</p> : null}
            <div className="form-actions tenant-form-actions">
              <button type="button" className="ghost" onClick={() => setCreating(false)}>Cancel</button>
              <button className="primary" type="submit">{editing ? "Save party" : "Create party"}</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

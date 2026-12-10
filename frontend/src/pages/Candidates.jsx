import { useState } from "react";
import { api } from "../api";
import { SOURCES, labelOf } from "../constants";
import Modal, { Select, TextArea, TextInput } from "../components/Modal";
import { Banner, PageHeader } from "../components/Pill";
import { useFetch } from "../hooks";

const empty = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  location: "",
  skills: "",
  source: "linkedin",
  notes: "",
};

export default function Candidates() {
  const { data, error, setError, loading, reload } = useFetch("/api/candidates/");
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const people = (data || []).filter((person) => {
    const hay = `${person.full_name} ${person.email} ${person.skills} ${person.location}`.toLowerCase();
    return hay.includes(query.trim().toLowerCase()) && (source === "all" || person.source === source);
  });

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startCreate() {
    setEditing(null);
    setForm(empty);
    setFormError("");
    setOpen(true);
  }

  function startEdit(person) {
    setEditing(person);
    setForm({
      first_name: person.first_name,
      last_name: person.last_name,
      email: person.email,
      phone: person.phone || "",
      location: person.location || "",
      skills: person.skills || "",
      source: person.source,
      notes: person.notes || "",
    });
    setFormError("");
    setOpen(true);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      if (editing) await api(`/api/candidates/${editing.id}/`, { method: "PATCH", body: form });
      else await api("/api/candidates/", { method: "POST", body: form });
      setOpen(false);
      await reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(person) {
    if (!window.confirm(`Delete ${person.full_name}? Their applications will also be removed.`)) return;
    try {
      await api(`/api/candidates/${person.id}/`, { method: "DELETE" });
      await reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Recruiting"
        title="Candidates"
        subtitle="People in the talent pool, whether or not they are on a job yet."
        action={<button className="primary" type="button" onClick={startCreate}>New candidate</button>}
      />
      <Banner>{error}</Banner>
      <div className="toolbar">
        <input placeholder="Search name, email, or skills" value={query} onChange={(event) => setQuery(event.target.value)} />
        <select value={source} onChange={(event) => setSource(event.target.value)} aria-label="Filter by source">
          <option value="all">All sources</option>
          {SOURCES.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      </div>
      {loading ? <p className="muted">Loading candidates…</p> : null}
      {!loading && people.length === 0 ? <p className="empty">No candidates match this view.</p> : null}
      {people.length > 0 ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Skills</th>
                <th>Source</th>
                <th>Location</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={person.id}>
                  <td data-label="Name"><strong>{person.full_name}</strong></td>
                  <td data-label="Email">{person.email}</td>
                  <td data-label="Skills">{person.skills || "—"}</td>
                  <td data-label="Source">{labelOf(SOURCES, person.source)}</td>
                  <td data-label="Location">{person.location || "—"}</td>
                  <td className="actions" data-label="">
                    <div className="row-actions">
                      <button type="button" className="ghost btn-small" onClick={() => startEdit(person)}>Edit</button>
                      <button type="button" className="ghost danger btn-small" onClick={() => remove(person)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {open ? (
        <Modal title={editing ? "Edit candidate" : "New candidate"} onClose={() => setOpen(false)}>
          <form onSubmit={onSubmit} className="stack">
            <div className="form-grid">
              <TextInput label="First name" value={form.first_name} onChange={(value) => setField("first_name", value)} required />
              <TextInput label="Last name" value={form.last_name} onChange={(value) => setField("last_name", value)} required />
              <TextInput className="full" label="Email" type="email" value={form.email} onChange={(value) => setField("email", value)} required />
              <TextInput label="Phone" value={form.phone} onChange={(value) => setField("phone", value)} />
              <TextInput label="Location" value={form.location} onChange={(value) => setField("location", value)} />
              <TextInput className="full" label="Skills" value={form.skills} onChange={(value) => setField("skills", value)} placeholder="React, Django, Flutter" />
              <Select className="full" label="Source" value={form.source} onChange={(value) => setField("source", value)} options={SOURCES} />
              <TextArea className="full" label="Notes" value={form.notes} onChange={(value) => setField("notes", value)} />
            </div>
            <Banner>{formError}</Banner>
            <div className="modal-actions">
              <button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save candidate"}</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}

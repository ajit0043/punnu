import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { PROJECT_STATUS } from "../constants";
import Modal, { Select, TextArea, TextInput } from "../components/Modal";
import { Banner, PageHeader, Pill } from "../components/Pill";
import { formatDate, personName } from "../format";
import { useFetch } from "../hooks";

const empty = {
  name: "",
  code: "",
  description: "",
  status: "planning",
  start_date: "",
  end_date: "",
  owner: "",
};

export default function Projects() {
  const projects = useFetch("/api/projects/");
  const users = useFetch("/api/users/");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const shown = (projects.data || []).filter((project) => {
    const hay = `${project.name} ${project.code}`.toLowerCase();
    return hay.includes(query.trim().toLowerCase());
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

  function startEdit(project) {
    setEditing(project);
    setForm({
      name: project.name,
      code: project.code,
      description: project.description || "",
      status: project.status,
      start_date: project.start_date || "",
      end_date: project.end_date || "",
      owner: project.owner ? String(project.owner) : "",
    });
    setFormError("");
    setOpen(true);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const payload = {
      ...form,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      owner: form.owner ? Number(form.owner) : null,
    };
    try {
      if (editing) await api(`/api/projects/${editing.id}/`, { method: "PATCH", body: payload });
      else await api("/api/projects/", { method: "POST", body: payload });
      setOpen(false);
      await projects.reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(project) {
    if (!window.confirm(`Delete ${project.name}? Its tasks will also be removed.`)) return;
    try {
      await api(`/api/projects/${project.id}/`, { method: "DELETE" });
      await projects.reload();
    } catch (err) {
      projects.setError(err.message);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Delivery"
        title="Projects"
        subtitle="The work that sits beside hiring: owners, dates, and how many tasks are done."
        action={<button className="primary" type="button" onClick={startCreate}>New project</button>}
      />
      <Banner>{projects.error}</Banner>
      <div className="toolbar">
        <input placeholder="Search name or code" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      {projects.loading ? <p className="muted">Loading projects…</p> : null}
      {!projects.loading && shown.length === 0 ? <p className="empty">No projects match this view.</p> : null}
      <div className="cards">
        {shown.map((project) => {
          const total = project.task_count || 0;
          const done = project.done_count || 0;
          const pct = total ? Math.round((done / total) * 100) : 0;
          return (
            <article key={project.id} className="project-card">
              <div className="card-top">
                <Pill value={project.status} options={PROJECT_STATUS} />
                <span className="code">{project.code}</span>
              </div>
              <h2><Link to={`/projects/${project.id}`}>{project.name}</Link></h2>
              <p className="muted">{project.description || "No description yet."}</p>
              <div className="progress" role="img" aria-label={`${pct}% complete`}><span style={{ width: `${pct}%` }} /></div>
              <p className="muted">{done} of {total} tasks done</p>
              <p className="meta-line">{personName(users.data?.find((user) => user.id === project.owner) || { name: project.owner_name })} · {formatDate(project.start_date)} – {formatDate(project.end_date)}</p>
              <div className="row-actions">
                <Link className="ghost btn-small" to={`/projects/${project.id}`}>Open</Link>
                <button type="button" className="ghost btn-small" onClick={() => startEdit(project)}>Edit</button>
                <button type="button" className="ghost danger btn-small" onClick={() => remove(project)}>Delete</button>
              </div>
            </article>
          );
        })}
      </div>
      {open ? (
        <Modal title={editing ? "Edit project" : "New project"} onClose={() => setOpen(false)}>
          <form onSubmit={onSubmit} className="stack">
            <div className="form-grid">
              <TextInput className="full" label="Name" value={form.name} onChange={(value) => setField("name", value)} required />
              <TextInput label="Code" value={form.code} onChange={(value) => setField("code", value)} required placeholder="PH-01" />
              <Select label="Status" value={form.status} onChange={(value) => setField("status", value)} options={PROJECT_STATUS} />
              <TextInput label="Start" type="date" value={form.start_date} onChange={(value) => setField("start_date", value)} />
              <TextInput label="End" type="date" value={form.end_date} onChange={(value) => setField("end_date", value)} />
              <label className="field full">
                <span>Owner</span>
                <select value={form.owner} onChange={(event) => setField("owner", event.target.value)}>
                  <option value="">Unassigned</option>
                  {(users.data || []).map((user) => (
                    <option key={user.id} value={user.id}>{personName(user)}</option>
                  ))}
                </select>
              </label>
              <TextArea className="full" label="Description" value={form.description} onChange={(value) => setField("description", value)} />
            </div>
            <Banner>{formError}</Banner>
            <div className="modal-actions">
              <button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save project"}</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}

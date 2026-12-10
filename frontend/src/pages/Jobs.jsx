import { useState } from "react";
import { api } from "../api";
import { EMPLOYMENT_TYPES, JOB_STATUS, labelOf } from "../constants";
import Modal, { Select, TextArea, TextInput } from "../components/Modal";
import { Banner, PageHeader, Pill } from "../components/Pill";
import { salaryRange } from "../format";
import { useFetch } from "../hooks";

const empty = {
  title: "",
  department: "",
  location: "",
  employment_type: "full_time",
  description: "",
  status: "open",
  openings: "1",
  salary_min: "",
  salary_max: "",
};

function fromJob(job) {
  return {
    ...empty,
    title: job.title,
    department: job.department,
    location: job.location,
    employment_type: job.employment_type,
    description: job.description,
    status: job.status,
    openings: String(job.openings ?? 1),
    salary_min: job.salary_min ?? "",
    salary_max: job.salary_max ?? "",
  };
}

export default function Jobs() {
  const { data, error, setError, loading, reload } = useFetch("/api/jobs/");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const jobs = (data || []).filter((job) => {
    const hay = `${job.title} ${job.department} ${job.location}`.toLowerCase();
    return hay.includes(query.trim().toLowerCase()) && (status === "all" || job.status === status);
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

  function startEdit(job) {
    setEditing(job);
    setForm(fromJob(job));
    setFormError("");
    setOpen(true);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const payload = {
      ...form,
      openings: Number(form.openings),
      salary_min: form.salary_min === "" ? null : Number(form.salary_min),
      salary_max: form.salary_max === "" ? null : Number(form.salary_max),
    };
    try {
      if (editing) await api(`/api/jobs/${editing.id}/`, { method: "PATCH", body: payload });
      else await api("/api/jobs/", { method: "POST", body: payload });
      setOpen(false);
      await reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(job) {
    if (!window.confirm(`Delete ${job.title}? Applications for this role will also be removed.`)) return;
    try {
      await api(`/api/jobs/${job.id}/`, { method: "DELETE" });
      await reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Recruiting"
        title="Jobs"
        subtitle="Roles the team is hiring for."
        action={<button className="primary" type="button" onClick={startCreate}>New job</button>}
      />
      <Banner>{error}</Banner>
      <div className="toolbar">
        <input placeholder="Search title, department, or location" value={query} onChange={(event) => setQuery(event.target.value)} />
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
          <option value="all">All statuses</option>
          {JOB_STATUS.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      </div>
      {loading ? <p className="muted">Loading jobs…</p> : null}
      {!loading && jobs.length === 0 ? <p className="empty">No jobs match this view.</p> : null}
      {jobs.length > 0 ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Department</th>
                <th>Location</th>
                <th>Type</th>
                <th>Openings</th>
                <th>Compensation</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id}>
                  <td data-label="Role"><strong>{job.title}</strong></td>
                  <td data-label="Department">{job.department}</td>
                  <td data-label="Location">{job.location}</td>
                  <td data-label="Type">{labelOf(EMPLOYMENT_TYPES, job.employment_type)}</td>
                  <td data-label="Openings">{job.openings}</td>
                  <td data-label="Compensation">{salaryRange(job)}</td>
                  <td data-label="Status"><Pill value={job.status} options={JOB_STATUS} /></td>
                  <td className="actions" data-label="">
                    <div className="row-actions">
                      <button type="button" className="ghost btn-small" onClick={() => startEdit(job)}>Edit</button>
                      <button type="button" className="ghost danger btn-small" onClick={() => remove(job)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {open ? (
        <Modal title={editing ? "Edit job" : "New job"} onClose={() => setOpen(false)}>
          <form onSubmit={onSubmit} className="stack">
            <div className="form-grid">
              <TextInput className="full" label="Title" value={form.title} onChange={(value) => setField("title", value)} required />
              <TextInput label="Department" value={form.department} onChange={(value) => setField("department", value)} required />
              <TextInput label="Location" value={form.location} onChange={(value) => setField("location", value)} required />
              <Select label="Type" value={form.employment_type} onChange={(value) => setField("employment_type", value)} options={EMPLOYMENT_TYPES} />
              <Select label="Status" value={form.status} onChange={(value) => setField("status", value)} options={JOB_STATUS} />
              <TextInput label="Openings" type="number" min="1" value={form.openings} onChange={(value) => setField("openings", value)} required />
              <TextInput label="Salary min (INR)" type="number" min="0" value={form.salary_min} onChange={(value) => setField("salary_min", value)} />
              <TextInput label="Salary max (INR)" type="number" min="0" value={form.salary_max} onChange={(value) => setField("salary_max", value)} />
              <TextArea className="full" label="Description" value={form.description} onChange={(value) => setField("description", value)} required />
            </div>
            <Banner>{formError}</Banner>
            <div className="modal-actions">
              <button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save job"}</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}

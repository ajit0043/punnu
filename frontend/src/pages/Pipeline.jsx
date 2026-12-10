import { useState } from "react";
import { api } from "../api";
import { STAGES } from "../constants";
import Modal, { Select, TextArea } from "../components/Modal";
import { Banner, PageHeader } from "../components/Pill";
import { useFetch } from "../hooks";

const empty = { job: "", candidate: "", stage: "applied", notes: "" };

export default function Pipeline() {
  const apps = useFetch("/api/applications/");
  const jobs = useFetch("/api/jobs/");
  const people = useFetch("/api/candidates/");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const error = apps.error || jobs.error || people.error;
  const loading = apps.loading || jobs.loading || people.loading;

  async function move(application, stage) {
    const previous = apps.data;
    apps.setData((current) => current.map((item) => (item.id === application.id ? { ...item, stage } : item)));
    try {
      await api(`/api/applications/${application.id}/`, { method: "PATCH", body: { stage } });
    } catch (err) {
      apps.setData(previous);
      apps.setError(err.message);
    }
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      await api("/api/applications/", {
        method: "POST",
        body: { ...form, job: Number(form.job), candidate: Number(form.candidate) },
      });
      setOpen(false);
      setForm(empty);
      await apps.reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(application) {
    if (!window.confirm(`Remove ${application.candidate_name} from ${application.job_title}?`)) return;
    try {
      await api(`/api/applications/${application.id}/`, { method: "DELETE" });
      await apps.reload();
    } catch (err) {
      apps.setError(err.message);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Recruiting"
        title="Pipeline"
        subtitle="Move someone across stages as the conversation progresses. On a phone, swipe the board sideways."
        action={<button className="primary" type="button" onClick={() => { setFormError(""); setOpen(true); }}>Add to pipeline</button>}
      />
      <Banner>{error}</Banner>
      {loading ? <p className="muted">Loading pipeline…</p> : null}
      <div className="board">
        {STAGES.map(([stage, label]) => {
          const items = (apps.data || []).filter((item) => item.stage === stage);
          return (
            <section key={stage} className="column">
              <header>
                <h2>{label}</h2>
                <span>{items.length}</span>
              </header>
              {items.length === 0 ? <p className="empty">Empty</p> : null}
              {items.map((item) => (
                <article key={item.id} className="kanban-card">
                  <strong>{item.candidate_name}</strong>
                  <p>{item.job_title}</p>
                  {item.notes ? <p className="muted">{item.notes}</p> : null}
                  <label className="field compact">
                    <span>Stage</span>
                    <select value={item.stage} onChange={(event) => move(item, event.target.value)} aria-label={`Stage for ${item.candidate_name}`}>
                      {STAGES.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
                    </select>
                  </label>
                  <button type="button" className="text-btn" onClick={() => remove(item)}>Remove</button>
                </article>
              ))}
            </section>
          );
        })}
      </div>
      {open ? (
        <Modal title="Add to pipeline" onClose={() => setOpen(false)}>
          <form onSubmit={onSubmit} className="stack">
            <Select
              label="Job"
              value={form.job}
              onChange={(value) => setForm((current) => ({ ...current, job: value }))}
              options={(jobs.data || []).map((job) => [String(job.id), job.title])}
              allowEmpty
              emptyLabel="Select a job"
            />
            <Select
              label="Candidate"
              value={form.candidate}
              onChange={(value) => setForm((current) => ({ ...current, candidate: value }))}
              options={(people.data || []).map((person) => [String(person.id), person.full_name])}
              allowEmpty
              emptyLabel="Select a candidate"
            />
            <Select
              label="Stage"
              value={form.stage}
              onChange={(value) => setForm((current) => ({ ...current, stage: value }))}
              options={STAGES}
            />
            <TextArea label="Notes" value={form.notes} onChange={(value) => setForm((current) => ({ ...current, notes: value }))} />
            <Banner>{formError}</Banner>
            <div className="modal-actions">
              <button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="primary" type="submit" disabled={saving || !form.job || !form.candidate}>{saving ? "Saving…" : "Add application"}</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}

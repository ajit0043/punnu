import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { PRIORITIES, PROJECT_STATUS, TASK_STATUS } from "../constants";
import Modal, { Select, TextArea, TextInput } from "../components/Modal";
import { Banner, PageHeader, Pill } from "../components/Pill";
import { formatDate, isOverdue, personName } from "../format";
import { useFetch } from "../hooks";

const emptyTask = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  assignee: "",
  due_date: "",
};

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const projectState = useFetch(`/api/projects/${id}/`);
  const users = useFetch("/api/users/");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyTask);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const project = projectState.data;

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function patchProject(payload) {
    try {
      const next = await api(`/api/projects/${id}/`, { method: "PATCH", body: payload });
      projectState.setData(next);
    } catch (err) {
      projectState.setError(err.message);
    }
  }

  async function patchTask(task, payload) {
    const previous = project;
    projectState.setData({
      ...project,
      tasks: project.tasks.map((item) => (item.id === task.id ? { ...item, ...payload } : item)),
    });
    try {
      await api(`/api/tasks/${task.id}/`, { method: "PATCH", body: payload });
    } catch (err) {
      projectState.setData(previous);
      projectState.setError(err.message);
    }
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      await api("/api/tasks/", {
        method: "POST",
        body: {
          ...form,
          project: Number(id),
          assignee: form.assignee ? Number(form.assignee) : null,
          due_date: form.due_date || null,
        },
      });
      setOpen(false);
      setForm(emptyTask);
      await projectState.reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeTask(task) {
    if (!window.confirm(`Delete task “${task.title}”?`)) return;
    try {
      await api(`/api/tasks/${task.id}/`, { method: "DELETE" });
      await projectState.reload();
    } catch (err) {
      projectState.setError(err.message);
    }
  }

  async function removeProject() {
    if (!project || !window.confirm(`Delete ${project.name}? Its tasks will also be removed.`)) return;
    try {
      await api(`/api/projects/${id}/`, { method: "DELETE" });
      navigate("/projects");
    } catch (err) {
      projectState.setError(err.message);
    }
  }

  const total = project?.tasks?.length || project?.task_count || 0;
  const done = project?.tasks?.filter((task) => task.status === "done").length || project?.done_count || 0;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <>
      <p className="back-link"><Link to="/projects">All projects</Link></p>
      <PageHeader
        eyebrow={project?.code || "Project"}
        title={project?.name || (projectState.loading ? "Loading project…" : "Project")}
        subtitle={project?.description || " "}
        action={project ? <button type="button" className="ghost danger" onClick={removeProject}>Delete project</button> : null}
      />
      <Banner>{projectState.error}</Banner>
      {project ? (
        <>
          <section className="panel project-summary">
            <label className="field">
              <span>Status</span>
              <select value={project.status} onChange={(event) => patchProject({ status: event.target.value })}>
                {PROJECT_STATUS.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </select>
            </label>
            <div>
              <p className="muted">Owner</p>
              <strong>{project.owner_name || "Unassigned"}</strong>
            </div>
            <div>
              <p className="muted">Dates</p>
              <strong>{formatDate(project.start_date)} – {formatDate(project.end_date)}</strong>
            </div>
            <div className="grow">
              <div className="progress" role="img" aria-label={`${pct}% complete`}><span style={{ width: `${pct}%` }} /></div>
              <p className="muted">{done} of {total} tasks done</p>
            </div>
          </section>
          <div className="page-head tight">
            <h2>Tasks</h2>
            <button type="button" className="primary" onClick={() => { setForm(emptyTask); setFormError(""); setOpen(true); }}>New task</button>
          </div>
          {(project.tasks || []).length === 0 ? <p className="empty">No tasks on this project yet.</p> : (
            <div className="task-list">
              {project.tasks.map((task) => (
                <article key={task.id} className="task-row">
                  <div>
                    <strong>{task.title}</strong>
                    {task.description ? <p className="muted">{task.description}</p> : null}
                    <p className={isOverdue(task) ? "overdue" : "muted"}>
                      {task.assignee_name || "Unassigned"} · due {formatDate(task.due_date)}
                    </p>
                  </div>
                  <div className="task-controls">
                    <Pill value={task.priority} options={PRIORITIES} />
                    <select value={task.status} aria-label={`Status for ${task.title}`} onChange={(event) => patchTask(task, { status: event.target.value })}>
                      {TASK_STATUS.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
                    </select>
                    <button type="button" className="ghost btn-small danger" onClick={() => removeTask(task)}>Delete</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : null}
      {open ? (
        <Modal title="New task" onClose={() => setOpen(false)}>
          <form onSubmit={onSubmit} className="stack">
            <TextInput label="Title" value={form.title} onChange={(value) => setField("title", value)} required />
            <TextArea label="Description" value={form.description} onChange={(value) => setField("description", value)} />
            <div className="form-grid">
              <Select label="Status" value={form.status} onChange={(value) => setField("status", value)} options={TASK_STATUS} />
              <Select label="Priority" value={form.priority} onChange={(value) => setField("priority", value)} options={PRIORITIES} />
              <TextInput label="Due" type="date" value={form.due_date} onChange={(value) => setField("due_date", value)} />
              <label className="field">
                <span>Assignee</span>
                <select value={form.assignee} onChange={(event) => setField("assignee", event.target.value)}>
                  <option value="">Unassigned</option>
                  {(users.data || []).map((user) => (
                    <option key={user.id} value={user.id}>{personName(user)}</option>
                  ))}
                </select>
              </label>
            </div>
            <Banner>{formError}</Banner>
            <div className="modal-actions">
              <button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save task"}</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}

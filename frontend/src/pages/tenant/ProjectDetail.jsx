import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Modal from "../../components/Modal";
import { inr, prettyDate } from "../../data/platform";
import { usePlatform } from "../../platform";

const STATUSES = ["Active", "Completed", "On Hold", "Planning", "Delayed"];

function barClass(status) {
  if (status === "On Hold") return "orange";
  if (status === "Planning") return "blue";
  if (status === "Delayed") return "red";
  return "green";
}

export default function TenantProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, updateWorkProject } = usePlatform();
  const tenantId = state.workspaceTenantId || state.viewingTenantId || "";
  const parties = useMemo(() => (state.parties || []).filter((item) => !tenantId || item.ownerId === tenantId), [state.parties, tenantId]);
  const project = (state.workProjects || []).find((item) => item.id === id);
  const tasks = (state.workTasks || []).filter((item) => item.projectId === id || item.project === project?.name);
  const [tab, setTab] = useState("Overview");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  if (!project) {
    return (
      <section className="page project-detail">
        <p className="empty">Project not found.</p>
        <Link to="/workspace/projects">Back to Projects</Link>
      </section>
    );
  }

  function saveEdit(event) {
    event.preventDefault();
    updateWorkProject(project.id, { ...draft, value: Number(draft.value) || 0, progress: Number(draft.progress) || 0 });
    setEditing(false);
  }

  return (
    <section className="page project-detail">
      <header className="parties-bar">
        <div className="parties-title">
          <Link className="crumb" to="/workspace/projects">Projects</Link>
          <h1>{project.name}</h1>
          <span className={`status status-${project.status.toLowerCase().replace(" ", "-")}`}>{project.status}</span>
        </div>
        <div className="parties-tools">
          <button type="button" className="ghost compact" onClick={() => navigate("/workspace/projects")}>Back</button>
          <button
            type="button"
            className="primary compact"
            onClick={() => {
              setDraft({
                name: project.name,
                partyId: project.partyId || "",
                client: project.client,
                location: project.location,
                status: project.status,
                progress: project.progress,
                value: project.value,
                manager: project.manager,
                description: project.description,
              });
              setEditing(true);
            }}
          >
            Edit
          </button>
        </div>
      </header>

      <p className="project-code">{project.code} · {project.client} · {project.location}</p>

      <nav className="section-tabs" aria-label="Project sections">
        {["Overview", "Tasks", "Milestones", "Team", "Docs"].map((item) => (
          <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>
        ))}
      </nav>

      <article className="card parties-card">
        {tab === "Overview" ? (
          <div className="detail-pad">
            <dl className="facts facts-grid">
              <div><dt>Project Value</dt><dd>{inr(project.value)}</dd></div>
              <div><dt>Start Date</dt><dd>{prettyDate(project.start)}</dd></div>
              <div><dt>End Date</dt><dd>{prettyDate(project.end)}</dd></div>
              <div><dt>Progress</dt><dd><span className="meter wide"><i className={barClass(project.status)} style={{ width: `${project.progress}%` }} /></span> {project.progress}%</dd></div>
              <div><dt>Project Manager</dt><dd>{project.manager || "—"}</dd></div>
              <div><dt>Type</dt><dd>{project.type || "—"}</dd></div>
            </dl>
            {project.description ? <p className="desc-box">{project.description}</p> : null}
          </div>
        ) : null}
        {tab === "Tasks" ? (
          <ul className="plain-list tight">
            {(tasks.length ? tasks : []).map((item) => (
              <li key={item.id || item}><strong>{item.name || item}</strong><span>{item.status || ""}</span><em>{item.assignee || ""}</em></li>
            ))}
            {tasks.length ? null : <li className="muted">No tasks yet.</li>}
          </ul>
        ) : null}
        {tab === "Milestones" ? (
          <ul className="plain-list tight">
            {(project.milestones || []).map((item) => (
              <li key={item.name}><strong>{item.name}</strong><span>{item.state}</span><em>{item.when}</em></li>
            ))}
            {(project.milestones || []).length ? null : <li className="muted">No milestones yet.</li>}
          </ul>
        ) : null}
        {tab === "Team" ? (
          <ul className="plain-list tight">
            {(project.team || []).map((item) => <li key={item}><strong>{item}</strong><span>Project team</span></li>)}
            {(project.team || []).length ? null : <li className="muted">No team assigned.</li>}
          </ul>
        ) : null}
        {tab === "Docs" ? (
          <ul className="plain-list tight">
            {(project.docs || []).map((item) => <li key={item}><strong>{item}</strong><span>{project.code}</span></li>)}
            {(project.docs || []).length ? null : <li className="muted">No documents yet.</li>}
          </ul>
        ) : null}
      </article>

      {editing && draft ? (
        <Modal title="Edit Project" onClose={() => setEditing(false)}>
          <form className="form" onSubmit={saveEdit}>
            <label>Name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
            <label>Party
              <select value={draft.partyId || ""} onChange={(event) => {
                const party = parties.find((item) => item.id === event.target.value);
                setDraft({ ...draft, partyId: event.target.value, client: party?.name || draft.client });
              }}>
                <option value="">Select party</option>
                {parties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label>Location<input value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} /></label>
            <label>Manager<input value={draft.manager} onChange={(event) => setDraft({ ...draft, manager: event.target.value })} /></label>
            <label>Progress %<input type="number" min="0" max="100" value={draft.progress} onChange={(event) => setDraft({ ...draft, progress: event.target.value })} /></label>
            <label>Value<input type="number" min="0" value={draft.value} onChange={(event) => setDraft({ ...draft, value: event.target.value })} /></label>
            <label>Status
              <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>
                {STATUSES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Description<textarea rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
            <div className="form-actions"><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

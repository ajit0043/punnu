import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Drawer from "../components/Drawer";
import { Icon } from "../components/Logo";
import Pager from "../components/Pager";
import { DEPARTMENTS_LIST } from "../data/records";
import { prettyDate } from "../data/platform";
import { usePlatform } from "../platform";

const ROLES = ["Super Admin", "Tenant Admin", "Project Manager", "Sales Manager", "Finance Manager", "HR Manager", "Team Member", "Viewer", "User Manager", "Billing Viewer"];
const ROLE_CLASS = {
  "Super Admin": "role-super",
  "Tenant Admin": "role-tenant",
  "Project Manager": "role-project",
  "Sales Manager": "role-sales",
  "Finance Manager": "role-finance",
  "HR Manager": "role-hr",
  "Team Member": "role-member",
  Viewer: "role-viewer",
  "User Manager": "role-project",
  "Billing Viewer": "role-finance",
};

function roleClass(role) {
  return ROLE_CLASS[role] || "role-member";
}

export default function Users() {
  const [params] = useSearchParams();
  const { state, updateDirectoryUser, decideAccessRequest } = usePlatform();
  const users = state.directoryUsers || [];
  const [section, setSection] = useState("all");
  const [query, setQuery] = useState("");
  const [tenant, setTenant] = useState("all");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [department, setDepartment] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState("Overview");
  const [picked, setPicked] = useState([]);
  const [notice, setNotice] = useState("");

  const counts = useMemo(() => ({
    total: users.length,
    superAdmins: users.filter((user) => user.role === "Super Admin").length,
    tenantAdmins: users.filter((user) => user.role === "Tenant Admin").length,
    regular: users.filter((user) => user.role !== "Super Admin" && user.role !== "Tenant Admin").length,
  }), [users]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((user) => {
      const hay = `${user.name} ${user.email} ${user.tenant} ${user.role}`.toLowerCase();
      const inSection = section === "all"
        || (section === "platform" && user.role === "Super Admin")
        || (section === "tenant" && user.tenant !== "Platform");
      return inSection
        && hay.includes(q)
        && (tenant === "all" || user.tenant === tenant)
        && (role === "all" || user.role === role)
        && (status === "all" || user.status === status)
        && (department === "all" || user.department === department);
    });
  }, [department, query, role, section, status, tenant, users]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const selected = users.find((user) => user.id === selectedId) || null;
  const tenantNames = useMemo(() => [...new Set(users.map((user) => user.tenant))].sort(), [users]);

  useEffect(() => {
    setPage(1);
  }, [query, tenant, role, status, department, section, pageSize]);

  useEffect(() => {
    const name = params.get("user");
    if (!name) return;
    const found = users.find((user) => user.name === name);
    if (found) openUser(found);
  }, [params, users]);

  function clearFilters() {
    setQuery("");
    setTenant("all");
    setRole("all");
    setStatus("all");
    setDepartment("all");
  }

  function openUser(user) {
    setSelectedId(user.id);
    setTab("Overview");
    setNotice("");
  }

  function toggle(id) {
    setPicked((currentIds) => (currentIds.includes(id) ? currentIds.filter((item) => item !== id) : [...currentIds, id]));
  }

  function togglePage() {
    const ids = visible.map((user) => user.id);
    const allOn = ids.every((id) => picked.includes(id));
    setPicked(allOn ? picked.filter((id) => !ids.includes(id)) : [...new Set([...picked, ...ids])]);
  }

  function resetPassword() {
    const temporary = `Hub-${selected.id.slice(-4).toUpperCase()}!9`;
    updateDirectoryUser(selected.id, { tempPassword: temporary, activity: [{ title: "Password reset by Super Admin", time: "Just now", tone: "orange" }, ...(selected.activity || [])] });
    setNotice(`Temporary password: ${temporary}`);
  }

  function exportCsv() {
    const header = ["Name", "Email", "Role", "Tenant", "Status", "Last Login"];
    const lines = rows.map((user) => [user.name, user.email, user.role, user.tenant, user.status, user.lastLogin]);
    const csv = [header, ...lines].map((line) => line.map((cell) => `"${cell}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "users.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Users & Access</h1>
          <p>Directory of platform and tenant users. Create users and roles inside each tenant workspace.</p>
        </div>
        <button type="button" className="ghost" onClick={exportCsv}>↓ Export</button>
      </header>

      <section className="stat-grid">
        <article className="stat tint-blue">
          <div className="stat-top">
            <span className="stat-icon blue"><Icon name="users" /></span>
            <div><p>Total Platform Users</p><strong>{counts.total.toLocaleString("en-IN")}</strong></div>
          </div>
        </article>
        <article className="stat tint-green">
          <div className="stat-top">
            <span className="stat-icon green"><Icon name="users" /></span>
            <div><p>Super Admins</p><strong>{counts.superAdmins}</strong><em className="muted">Full platform access</em></div>
          </div>
        </article>
        <article className="stat tint-purple">
          <div className="stat-top">
            <span className="stat-icon purple"><Icon name="users" /></span>
            <div><p>Tenant Admins</p><strong>{counts.tenantAdmins.toLocaleString("en-IN")}</strong></div>
          </div>
        </article>
        <article className="stat tint-orange">
          <div className="stat-top">
            <span className="stat-icon orange"><Icon name="users" /></span>
            <div><p>Regular Users</p><strong>{counts.regular.toLocaleString("en-IN")}</strong></div>
          </div>
        </article>
      </section>

      <div className="section-tabs">
        {[
          ["all", "All Users"],
          ["platform", "Platform Admins"],
          ["tenant", "Tenant Users"],
          ["requests", "Access Requests"],
        ].map(([id, label]) => (
          <button key={id} type="button" className={section === id ? "on" : ""} onClick={() => setSection(id)}>{label}</button>
        ))}
      </div>

      {section === "requests" ? (
        <article className="card">
          <header className="card-head"><h2>Access Requests</h2></header>
          <div className="table-scroll">
            <table className="dense">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Tenant</th><th>Requested role</th><th>Requested</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {(state.accessRequests || []).map((request) => (
                  <tr key={request.id}>
                    <td>{request.name}</td>
                    <td>{request.email}</td>
                    <td>{request.tenant}</td>
                    <td><span className={`role-pill ${roleClass(request.role)}`}>{request.role}</span></td>
                    <td>{request.requested}</td>
                    <td><span className={`status ${request.status === "approved" ? "status-active" : request.status === "rejected" ? "status-expired" : "status-trial"}`}>{request.status}</span></td>
                    <td className="actions">
                      {request.status === "pending" ? (
                        <>
                          <button type="button" className="ghost" onClick={() => decideAccessRequest(request.id, "approved")}>Approve</button>
                          <button type="button" className="ghost danger" onClick={() => decideAccessRequest(request.id, "rejected")}>Reject</button>
                        </>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ) : null}

      {section !== "requests" ? (
        <>
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, email, tenant or role..." />
            <select value={tenant} aria-label="All Tenants" onChange={(event) => setTenant(event.target.value)}>
              <option value="all">All Tenants</option>
              {tenantNames.map((name) => <option key={name}>{name}</option>)}
            </select>
            <select value={role} aria-label="All Roles" onChange={(event) => setRole(event.target.value)}>
              <option value="all">All Roles</option>
              {ROLES.map((item) => <option key={item}>{item}</option>)}
            </select>
            <select value={status} aria-label="All Status" onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <select value={department} aria-label="All Departments" onChange={(event) => setDepartment(event.target.value)}>
              <option value="all">All Departments</option>
              {DEPARTMENTS_LIST.map((item) => <option key={item}>{item}</option>)}
            </select>
            <button type="button" className="ghost" onClick={clearFilters}>Clear</button>
          </div>
          <article className="card">
            <header className="card-head">
              <h2>Users ({rows.length.toLocaleString("en-IN")})</h2>
              <div className="row-actions">
                {picked.length ? <button type="button" className="warn" onClick={() => { picked.forEach((id) => updateDirectoryUser(id, { status: "inactive" })); setPicked([]); }}>Deactivate selected</button> : null}
              </div>
            </header>
            <div className="table-scroll">
              <table className="dense">
                <thead>
                  <tr>
                    <th><input type="checkbox" aria-label="Select page" checked={visible.length > 0 && visible.every((user) => picked.includes(user.id))} onChange={togglePage} /></th>
                    <th>#</th><th>Name</th><th>Email</th><th>Role</th><th>Tenant</th><th>Status</th><th>Last Login</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((user, index) => (
                    <tr key={user.id} className={user.id === selectedId ? "picked" : ""} onClick={() => openUser(user)}>
                      <td onClick={(event) => event.stopPropagation()}><input type="checkbox" aria-label={`Select ${user.name}`} checked={picked.includes(user.id)} onChange={() => toggle(user.id)} /></td>
                      <td>{(current - 1) * pageSize + index + 1}</td>
                      <td>{user.name}</td>
                      <td className="linkish">{user.email}</td>
                      <td><span className={`role-pill ${roleClass(user.role)}`}>{user.role}</span></td>
                      <td>{user.tenant}</td>
                      <td><span className={`status ${user.status === "active" ? "status-active" : "status-inactive"}`}>{user.status === "active" ? "Active" : "Inactive"}</span></td>
                      <td>{user.lastLogin}</td>
                      <td><button type="button" className="icon-btn tiny" aria-label={`Open ${user.name}`} onClick={(event) => { event.stopPropagation(); openUser(user); }}>⋮</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length === 0 ? <p className="empty">No users match these filters.</p> : null}
            <Pager page={current} pages={pages} pageSize={pageSize} total={rows.length} noun="users" onPage={setPage} onPageSize={setPageSize} />
          </article>
        </>
      ) : null}

      {selected ? (
        <Drawer title={selected.name} onClose={() => setSelectedId(null)}>
          <header className="drawer-head">
            <i className="mark lg">{selected.name.slice(0, 1)}</i>
            <div>
              <strong>{selected.name}</strong>
              <span className={`status ${selected.status === "active" ? "status-active" : "status-inactive"}`}>{selected.status === "active" ? "Active" : "Inactive"}</span>
              <p>{selected.role} · {selected.tenant}</p>
            </div>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setSelectedId(null)}>×</button>
          </header>
          <div className="tabs">
            {["Overview", "Assigned role", "Activity", "Security"].map((item) => (
              <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>
            ))}
          </div>
          {tab === "Overview" ? (
              <dl className="facts">
                <div><dt>Email</dt><dd className="linkish">{selected.email}</dd></div>
                <div><dt>Tenant</dt><dd>{selected.tenant}</dd></div>
                <div><dt>Phone</dt><dd>{selected.phone}</dd></div>
                <div><dt>Joined On</dt><dd>{prettyDate(selected.joined)}</dd></div>
                <div><dt>Department</dt><dd>{selected.department}</dd></div>
                <div><dt>Last Login</dt><dd>{selected.lastLogin}</dd></div>
                <div><dt>Designation</dt><dd>{selected.designation}</dd></div>
                <div><dt>Status</dt><dd><span className={`status ${selected.status === "active" ? "status-active" : "status-inactive"}`}>{selected.status === "active" ? "Active" : "Inactive"}</span></dd></div>
              </dl>
          ) : null}
          {tab === "Assigned role" ? (
            <div className="drawer-body">
              <div className="section-head"><h3>Assigned Roles</h3></div>
              <div className="chips">
                {(selected.roles || [selected.role]).map((item) => <span key={item} className={`role-pill ${roleClass(item)}`}>{item}</span>)}
              </div>
            </div>
          ) : null}
          {tab === "Activity" ? (
            <ul className="plain-list">
              {(selected.activity || []).length ? selected.activity.map((item) => (
                <li key={`${item.title}-${item.time}`}><strong>{item.title}</strong><span>{item.time}</span></li>
              )) : <li><strong>No recent activity</strong><span>Actions this user takes will show up here.</span></li>}
            </ul>
          ) : null}
          {tab === "Security" ? (
            <div className="drawer-body">
              <p>Resetting the password signs {selected.name} out of every active session.</p>
              {selected.tempPassword ? <p className="saved">Current temporary password: {selected.tempPassword}</p> : null}
              {notice ? <p className="saved">{notice}</p> : null}
            </div>
          ) : null}
          <footer className="drawer-actions">
            <button type="button" className="ghost" onClick={resetPassword}>Reset Password</button>
            {selected.status === "active" ? (
              <button type="button" className="danger" onClick={() => updateDirectoryUser(selected.id, { status: "inactive" })}>Deactivate</button>
            ) : (
              <button type="button" className="ghost" onClick={() => updateDirectoryUser(selected.id, { status: "active" })}>Activate</button>
            )}
          </footer>
        </Drawer>
      ) : null}
    </section>
  );
}

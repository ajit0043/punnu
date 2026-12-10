import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { WORKSPACE_PERMS, allows, workspaceRoles } from "../../data/access";
import { Icon, Logo } from "../../components/Logo";
import Modal from "../../components/Modal";
import { DEPARTMENTS_LIST } from "../../data/records";
import { PLAN_LABEL } from "../../data/platform";
import { usePlatform } from "../../platform";

const emptyUser = { name: "", email: "", phone: "", role: "Team Member", department: "Management" };

const SECTIONS = [
  ["organization", "Organization", "building"],
  ["business", "Business", "card"],
  ["contact", "Contact", "headset"],
  ["projects", "Projects", "layers"],
  ["users", "Users", "users"],
  ["roles", "Roles", "gear"],
  ["workflow", "Approvals", "doc"],
  ["notifications", "Notifications", "bell"],
  ["security", "Security", "cloud"],
  ["integrations", "Integrations", "box"],
  ["preferences", "Preferences", "sun"],
  ["plan", "Plan", "rupee"],
];

const PLANS = [
  ["Starter", 4999, "Teams starting a small site office", ["Up to 10 projects", "Email alerts", "Documents"]],
  ["Professional", 9999, "Growing contractors and consultants", ["Up to 50 projects", "Approvals workflow", "Reports"]],
  ["Enterprise", 19999, "Multi-site companies", ["Unlimited projects", "Daily backup", "All integrations"]],
];

const INTEGRATIONS = [
  ["drive", "Google Drive", "Store drawings and files"],
  ["teams", "Microsoft Teams", "Project chat and meetings"],
  ["slack", "Slack", "Site and office alerts"],
  ["tally", "Tally ERP", "Accounting and GST"],
];

const STEPS = [
  ["1", "Submit", "A team member raises the request"],
  ["2", "Review", "Project manager checks the work"],
  ["3", "Approve", "Finance confirms the amount"],
  ["4", "Close", "Payment or action is completed"],
];

function Toggle({ on, label, onClick }) {
  return <button type="button" className={on ? "toggle blue on" : "toggle blue"} aria-pressed={on} aria-label={label} onClick={onClick}><i /></button>;
}

export default function TenantSettings() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, saveOrgProfile, setAccessFlag, inviteUser, addAccessRole } = usePlatform();
  const [section, setSection] = useState(params.get("tab") || "organization");
  const [form, setForm] = useState(state.orgProfile);
  const [notice, setNotice] = useState("");
  const [creatingUser, setCreatingUser] = useState(false);
  const [userForm, setUserForm] = useState(emptyUser);
  const [roleName, setRoleName] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const tenantId = params.get("tenant") || state.workspaceTenantId || state.viewingTenantId || state.tenants?.[0]?.id || "";
  const tenant = (state.tenants || []).find((item) => item.id === tenantId);
  const roles = useMemo(() => workspaceRoles(state.access), [state.access]);
  const tenantUsers = (state.directoryUsers || []).filter((user) => !tenant || user.tenant === tenant.name);
  const toggles = form.toggles || {};
  const integrations = form.integrations || {};
  const planName = form.plan || PLAN_LABEL[tenant?.plan] || "No plan selected";
  const orgName = form.name || tenant?.name || "Not set";
  const canSave = ["organization", "business", "contact", "projects", "preferences"].includes(section);

  function patch(next, message) {
    setForm(next);
    saveOrgProfile(next);
    if (message) setNotice(message);
  }

  function setField(key, value) {
    setForm({ ...form, [key]: value });
    setNotice("");
  }

  function save(event) {
    event.preventDefault();
    saveOrgProfile(form);
    setNotice("Settings saved.");
  }

  function setToggle(key) {
    patch({ ...form, toggles: { ...toggles, [key]: !toggles[key] } }, "Preference updated.");
  }

  const rows = (items) => (
    <div className="settings-tiles">
      {items.map(([key, label, detail]) => (
        <article key={key} className="choice-card">
          <div className="choice-head">
            <div>
              <strong>{label}</strong>
              <p className="muted">{detail}</p>
            </div>
            <Toggle on={!!toggles[key]} label={label} onClick={() => setToggle(key)} />
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <section className="page settings-hub">
      <header className="page-head">
        <div>
          <h1>Settings</h1>
          <p>{tenant?.name ? `Workspace settings for ${tenant.name}` : "Company, people, security, and plan for this workspace"}</p>
        </div>
        <div className="row-actions">
          <button type="button" className="ghost" onClick={() => navigate("/workspace/settings/account")}>My Account</button>
          {canSave ? <button className="primary" type="submit" form="settings-form">Save changes</button> : null}
        </div>
      </header>

      <div className="stat-grid">
        <article className="stat tint-blue"><p>Organization</p><strong>{orgName}</strong><small className="muted">{form.industry || "Industry not set"}</small></article>
        <article className="stat tint-green"><p>People</p><strong>{tenantUsers.length}</strong><small className="muted">Users in this workspace</small></article>
        <article className="stat tint-purple"><p>Plan</p><strong>{planName}</strong><small className="muted">{form.price ? `₹ ${Number(form.price).toLocaleString("en-IN")} / month` : "Select a plan"}</small></article>
        <article className="stat tint-orange"><p>Security</p><strong>{toggles.mfa ? "2FA on" : "2FA off"}</strong><small className="muted">{toggles.backup ? "Daily backup enabled" : "Backup off"}</small></article>
      </div>

      <nav className="section-tabs" aria-label="Settings sections">
        {SECTIONS.map(([id, label, icon]) => (
          <button key={id} type="button" className={section === id ? "on" : ""} onClick={() => { setSection(id); setNotice(""); }}>
            <Icon name={icon} /> {label}
          </button>
        ))}
      </nav>
      {notice ? <p className="banner">{notice}</p> : null}

      {section === "organization" ? (
        <form id="settings-form" className="card settings-block" onSubmit={save}>
          <div className="block-head"><div><h2>Organization</h2><p className="muted">Name, industry, and logo shown across this workspace</p></div></div>
          <div className="settings-logo-row">
            <div className="settings-logo">{form.logo ? <Logo size={48} /> : <span>Logo</span>}</div>
            <div>
              <strong>{form.logoName || "Company logo"}</strong>
              <p className="muted">PNG, JPG or SVG. Max 2MB.</p>
              <div className="row-actions" style={{ justifyContent: "flex-start", marginTop: 10 }}>
                <label className="ghost">Upload<input type="file" accept="image/png,image/jpeg,image/svg+xml" hidden onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; patch({ ...form, logo: true, logoName: file.name }, `${file.name} uploaded.`); }} /></label>
                <button type="button" className="ghost" onClick={() => patch({ ...form, logo: false, logoName: "" }, "Logo removed.")}>Remove</button>
              </div>
            </div>
          </div>
          <div className="field-grid">
            <label>Organization name<input value={form.name || ""} onChange={(event) => setField("name", event.target.value)} required /></label>
            <label>Short name<input value={form.shortName || ""} onChange={(event) => setField("shortName", event.target.value)} /></label>
            <label>Industry<select value={form.industry || "Construction & Infrastructure"} onChange={(event) => setField("industry", event.target.value)}>{["Construction & Infrastructure", "Real Estate", "Infrastructure", "IT Services"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Company type<select value={form.companyType || "Private Limited"} onChange={(event) => setField("companyType", event.target.value)}>{["Private Limited", "Public Limited", "LLP", "Partnership"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="span-2">Description<textarea rows={4} maxLength={500} value={form.description || ""} onChange={(event) => setField("description", event.target.value)} /></label>
          </div>
          <p className="muted">{String(form.description || "").length}/500</p>
          <div className="settings-foot"><button className="primary" type="submit">Save changes</button></div>
        </form>
      ) : null}

      {section === "business" ? (
        <form id="settings-form" className="settings-stack" onSubmit={save}>
          <article className="card settings-block">
            <div className="block-head"><div><h2>Tax & registration</h2><p className="muted">GST, PAN, CIN, and registered office</p></div></div>
            <div className="field-grid">
              <label>GSTIN<input value={form.gst || ""} onChange={(event) => setField("gst", event.target.value)} /></label>
              <label>PAN<input value={form.pan || ""} onChange={(event) => setField("pan", event.target.value)} /></label>
              <label className="span-2">CIN<input value={form.cin || ""} onChange={(event) => setField("cin", event.target.value)} /></label>
              <label className="span-2">Registered address<textarea rows={3} value={form.address || ""} onChange={(event) => setField("address", event.target.value)} /></label>
              <label className="span-2">Website<input value={form.website || ""} onChange={(event) => setField("website", event.target.value)} placeholder="https://" /></label>
            </div>
          </article>
          <article className="card settings-block">
            <div className="block-head"><div><h2>Locale</h2><p className="muted">Currency, time zone, and date format</p></div></div>
            <div className="field-grid">
              <label>Currency<select value={form.currency || "INR - Indian Rupee (₹)"} onChange={(event) => setField("currency", event.target.value)}>{["INR - Indian Rupee (₹)", "USD - US Dollar ($)"].map((item) => <option key={item}>{item}</option>)}</select></label>
              <label>Time zone<select value={form.timezone || "(GMT+05:30) Asia/Kolkata"} onChange={(event) => setField("timezone", event.target.value)}><option>(GMT+05:30) Asia/Kolkata</option><option>(GMT+00:00) UTC</option></select></label>
              <label>Date format<select value={form.dateFormat || "DD/MM/YYYY"} onChange={(event) => setField("dateFormat", event.target.value)}>{["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"].map((item) => <option key={item}>{item}</option>)}</select></label>
              <label>Time format<select value={form.timeFormat || "12 Hour (AM/PM)"} onChange={(event) => setField("timeFormat", event.target.value)}><option>12 Hour (AM/PM)</option><option>24 Hour</option></select></label>
            </div>
            <div className="settings-foot"><button className="primary" type="submit">Save changes</button></div>
          </article>
        </form>
      ) : null}

      {section === "contact" ? (
        <form id="settings-form" className="card settings-block" onSubmit={save}>
          <div className="block-head"><div><h2>Contact</h2><p className="muted">Who we reach for this workspace</p></div></div>
          <div className="field-grid">
            <label>Primary contact<input value={form.contactName || ""} onChange={(event) => setField("contactName", event.target.value)} /></label>
            <label>Email<input type="email" value={form.email || ""} onChange={(event) => setField("email", event.target.value)} /></label>
            <label>Phone<input value={form.phone || ""} onChange={(event) => setField("phone", event.target.value)} /></label>
            <label>Alternate phone<input value={form.altPhone || ""} onChange={(event) => setField("altPhone", event.target.value)} /></label>
            <label className="span-2">Contact address<textarea rows={3} value={form.contactAddress || ""} onChange={(event) => setField("contactAddress", event.target.value)} /></label>
          </div>
          <div className="settings-foot"><button className="primary" type="submit">Save changes</button></div>
        </form>
      ) : null}

      {section === "projects" ? (
        <form id="settings-form" className="card settings-block" onSubmit={save}>
          <div className="block-head"><div><h2>Project defaults</h2><p className="muted">Applied when someone creates a new project</p></div></div>
          <div className="field-grid">
            <label>Default type<select value={form.projectType || "Construction"} onChange={(event) => setField("projectType", event.target.value)}>{["Construction", "Interior", "Infrastructure", "Residential"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Default currency<select value={form.projectCurrency || "INR (₹)"} onChange={(event) => setField("projectCurrency", event.target.value)}><option>INR (₹)</option><option>USD ($)</option></select></label>
            <label>GST %<input type="number" min="0" value={form.tax ?? 18} onChange={(event) => setField("tax", event.target.value)} /></label>
            <label>Payment terms<select value={form.paymentTerms || "30 Days"} onChange={(event) => setField("paymentTerms", event.target.value)}>{["15 Days", "30 Days", "45 Days", "60 Days"].map((item) => <option key={item}>{item}</option>)}</select></label>
          </div>
          <div className="settings-foot"><button className="primary" type="submit">Save changes</button></div>
        </form>
      ) : null}

      {section === "users" ? (
        <article className="card settings-block">
          <div className="block-head">
            <div><h2>Users</h2><p className="muted">Invite people and assign a role in this workspace</p></div>
            <button type="button" className="primary" disabled={!tenant} onClick={() => { setUserForm(emptyUser); setCreatingUser(true); }}>+ Add user</button>
          </div>
          {!tenant ? (
            <div className="empty-panel">
              <h3>No workspace selected</h3>
              <p>Open a tenant workspace to add users.</p>
            </div>
          ) : !tenantUsers.length ? (
            <div className="empty-panel">
              <h3>No users yet</h3>
              <p>Add the first person who should work in {tenant.name}.</p>
              <button type="button" className="primary" onClick={() => { setUserForm(emptyUser); setCreatingUser(true); }}>Add user</button>
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Status</th></tr></thead>
                <tbody>
                  {tenantUsers.map((item) => <tr key={item.id}><td>{item.name}</td><td>{item.email}</td><td>{item.role}</td><td>{item.department}</td><td>{item.status}</td></tr>)}
                </tbody>
              </table>
            </div>
          )}
        </article>
      ) : null}

      {section === "roles" ? (
        <article className="card settings-block">
          <div className="block-head"><div><h2>Roles & permissions</h2><p className="muted">Choose which pages each role can open</p></div></div>
          <form className="settings-inline" onSubmit={(event) => { event.preventDefault(); addAccessRole(roleName); setNotice(`${roleName.trim()} role created.`); setRoleName(""); }}>
            <input value={roleName} onChange={(event) => setRoleName(event.target.value)} placeholder="New role name" required />
            <button className="primary" type="submit">Add role</button>
          </form>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Page</th>{roles.map((item) => <th key={item}>{item}</th>)}</tr></thead>
              <tbody>
                {WORKSPACE_PERMS.map(([key, label]) => (
                  <tr key={key}>
                    <td>{label}</td>
                    {roles.map((item) => {
                      const on = allows(state.access?.matrix, item, key);
                      return <td key={item}><button type="button" className={on ? "toggle blue on" : "toggle blue"} aria-pressed={on} aria-label={`${item} ${label}`} onClick={() => setAccessFlag(item, key, !on)}><i /></button></td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ) : null}

      {section === "workflow" ? (
        <div className="settings-stack">
          <article className="card settings-block">
            <div className="block-head"><div><h2>Approval flow</h2><p className="muted">How requests move through this workspace</p></div></div>
            <ol className="workflow-track">
              {STEPS.map(([n, title, detail]) => (
                <li key={title}><em>{n}</em><strong>{title}</strong><span>{detail}</span></li>
              ))}
            </ol>
          </article>
          {rows([
            ["allowProjects", "Users can create projects", "Tenant admins can still create projects"],
            ["expenseApproval", "Expenses need approval", "Unapproved claims stay pending"],
          ])}
        </div>
      ) : null}

      {section === "notifications" ? (
        <div className="settings-stack">
          <article className="card settings-block">
            <div className="block-head"><div><h2>Notifications</h2><p className="muted">How this workspace sends alerts</p></div></div>
          </article>
          {rows([
            ["email", "Email", "Invoices, tasks, and daily summaries"],
            ["sms", "SMS", "Urgent payment and site alerts"],
            ["whatsapp", "WhatsApp", "Approvals and delivery updates"],
          ])}
        </div>
      ) : null}

      {section === "security" ? (
        <div className="settings-stack">
          <article className="card settings-block">
            <div className="block-head"><div><h2>Security</h2><p className="muted">Access and backup for this workspace</p></div></div>
          </article>
          {rows([
            ["mfa", "Two-factor authentication", "Ask for a second step at sign-in"],
            ["versioning", "Document versioning", "Keep earlier file versions"],
            ["backup", "Daily backup", "Copy workspace data every night"],
          ])}
        </div>
      ) : null}

      {section === "integrations" ? (
        <div className="settings-stack">
          <article className="card settings-block">
            <div className="block-head"><div><h2>Integrations</h2><p className="muted">Connect tools used on site and in the office</p></div></div>
          </article>
          <div className="settings-tiles">
            {INTEGRATIONS.map(([key, label, detail]) => (
              <article key={key} className="choice-card">
                <strong>{label}</strong>
                <p className="muted">{detail}</p>
                <div className="choice-actions">
                  {integrations[key]
                    ? <button type="button" className="ghost" onClick={() => patch({ ...form, integrations: { ...integrations, [key]: false } }, `${label} disconnected.`)}>Disconnect</button>
                    : <button type="button" className="primary" onClick={() => patch({ ...form, integrations: { ...integrations, [key]: true } }, `${label} connected.`)}>Connect</button>}
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {section === "preferences" ? (
        <form id="settings-form" className="card settings-block" onSubmit={save}>
          <div className="block-head"><div><h2>Preferences</h2><p className="muted">Language, theme, and list size</p></div></div>
          <div className="field-grid">
            <label>Language<select value={form.language || "English"} onChange={(event) => setField("language", event.target.value)}><option>English</option><option>Hindi</option></select></label>
            <label>Theme<select value={form.theme || "Light"} onChange={(event) => patch({ ...form, theme: event.target.value })}><option>Light</option><option>Dark</option></select></label>
            <label>Rows per page<select value={form.pageSize || "10"} onChange={(event) => setField("pageSize", event.target.value)}>{["10", "20", "50"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Dashboard view<select value={form.dashboard || "Project Overview"} onChange={(event) => setField("dashboard", event.target.value)}>{["Project Overview", "Financial Overview", "Task Overview"].map((item) => <option key={item}>{item}</option>)}</select></label>
          </div>
          <div className="settings-foot"><button className="primary" type="submit">Save changes</button></div>
        </form>
      ) : null}

      {section === "plan" ? (
        <div className="settings-stack">
          <article className="card settings-block plan-banner">
            <p className="muted">Current plan</p>
            <h2>{planName}</h2>
            <p>{form.price ? `₹ ${Number(form.price).toLocaleString("en-IN")} billed monthly` : "Choose a plan for this workspace"}</p>
          </article>
          <div className="plan-choice">
            {PLANS.map(([name, price, blurb, features]) => (
              <button key={name} type="button" className={planName === name ? "choice-card on" : "choice-card"} onClick={() => patch({ ...form, plan: name, price }, `${name} selected.`)}>
                <strong>{name}</strong>
                <span className="plan-price">₹ {price.toLocaleString("en-IN")}<small> / month</small></span>
                <p className="muted">{blurb}</p>
                <ul>{features.map((item) => <li key={item}>{item}</li>)}</ul>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {creatingUser && tenant ? (
        <Modal title="Add user" onClose={() => setCreatingUser(false)}>
          <form className="form" onSubmit={(event) => {
            event.preventDefault();
            inviteUser({ ...userForm, tenant: tenant.name });
            setCreatingUser(false);
            setUserForm(emptyUser);
            setNotice(`${userForm.name.trim()} added.`);
          }}>
            <label>Name<input value={userForm.name} onChange={(event) => setUserForm({ ...userForm, name: event.target.value })} required /></label>
            <label>Email<input type="email" value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} required /></label>
            <label>Phone<input value={userForm.phone} onChange={(event) => setUserForm({ ...userForm, phone: event.target.value })} /></label>
            <label>Role<select value={userForm.role} onChange={(event) => setUserForm({ ...userForm, role: event.target.value })}>{roles.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Department<select value={userForm.department} onChange={(event) => setUserForm({ ...userForm, department: event.target.value })}>{DEPARTMENTS_LIST.map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="form-actions">
              <button type="button" className="ghost" onClick={() => setCreatingUser(false)}>Cancel</button>
              <button className="primary" type="submit">Add user</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

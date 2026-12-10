import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import { Banner } from "../../components/Pill";
import { usePlatform } from "../../platform";

const TABS = [
  ["Profile", "users"],
  ["Security", "gear"],
  ["Notifications", "bell"],
  ["Preferences", "sun"],
  ["Connected Apps", "layers"],
  ["Activity Log", "doc"],
];
const NOTES = [
  ["project", "Project Updates"],
  ["tasks", "Task Assignments"],
  ["approvals", "Approvals"],
  ["billing", "Billing & Payments"],
  ["expenses", "Expense Approvals"],
  ["system", "System Notifications"],
  ["marketing", "Marketing & Offers"],
];
const CHANNELS = ["Email", "SMS", "WhatsApp", "In App"];
const LINKS = [
  ["google", "Google", ""],
  ["microsoft", "Microsoft", ""],
  ["github", "GitHub", ""],
  ["linkedin", "LinkedIn", ""],
  ["slack", "Slack", ""],
];
const RULES = [
  [(value) => value.length >= 8, "At least 8 characters"],
  [(value) => /[A-Z]/.test(value), "One uppercase letter (A-Z)"],
  [(value) => /[a-z]/.test(value), "One lowercase letter (a-z)"],
  [(value) => /[0-9]/.test(value), "One number (0-9)"],
  [(value) => /[!@#$%]/.test(value), "One special character (!@#$%)"],
];

function Eye({ on, label, onClick }) {
  return (
    <button type="button" aria-label={label} aria-pressed={on} onClick={onClick}>
      <svg viewBox="0 0 24 24" className="icon" aria-hidden="true"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></svg>
    </button>
  );
}

export default function TenantAccount() {
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, saveAccount } = usePlatform();
  const [tab, setTab] = useState("Profile");
  const [form, setForm] = useState(state.account);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState("");
  const [managing, setManaging] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [visible, setVisible] = useState({ current: false, next: false, confirm: false });

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function commit(next, message, activity) {
    const account = activity ? { ...next, activity: [activity, ...next.activity] } : next;
    setForm(account);
    saveAccount(account);
    if (message) setNotice(message);
  }

  function setField(key, value) {
    setForm({ ...form, [key]: value });
    setNotice("");
  }

  function save(event) {
    event.preventDefault();
    commit(form, "Profile saved.", { title: "Profile updated", detail: "Updated personal information", when: "Just now" });
  }

  function onPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setNotice("Photo must be 2MB or smaller.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
    commit({ ...form, photo: true, photoName: file.name }, `${file.name} uploaded.`, { title: "Profile updated", detail: "Changed profile photo", when: "Just now" });
  }

  function updatePassword(event) {
    event.preventDefault();
    if (passwords.current !== form.password) {
      setNotice("Current password is incorrect.");
      return;
    }
    if (RULES.some(([test]) => !test(passwords.next))) {
      setNotice("Choose a password that meets every requirement.");
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setNotice("New password and confirmation do not match.");
      return;
    }
    setPasswords({ current: "", next: "", confirm: "" });
    commit({ ...form, password: passwords.next }, "Password updated.", { title: "Password changed", detail: "Updated account password", when: "Just now" });
  }

  const on = (name) => tab === name;
  const top = tab === "Profile" || tab === "Security";
  const middle = tab === "Security" || tab === "Notifications";
  const bottom = tab === "Preferences" || tab === "Connected Apps" || tab === "Activity Log";

  return (
    <section className="page account">
      <p className="crumb"><Link to="/workspace/settings">Settings</Link> › My Account</p>
      <header className="page-head">
        <div>
          <h1>My Account</h1>
          <p>Manage your personal information, security settings, notification preferences, and account activity</p>
        </div>
      </header>
      <div className="section-tabs">
        {TABS.map(([label, icon]) => (
          <button key={label} type="button" className={tab === label ? "on" : ""} onClick={() => setTab(label)}><Icon name={icon} /> {label}</button>
        ))}
      </div>
      {notice ? <Banner>{notice}</Banner> : null}

      {top ? (
        <div className={tab === "Profile" ? "split" : ""}>
          {tab === "Profile" ? (
            <form className="card" onSubmit={save}>
              <div className="table-tools"><div><h3>Profile Information</h3><p className="muted">Update your personal information and profile details</p></div><button className="primary" type="submit">Save Changes</button></div>
              <div className="profile-grid">
                <div>
                  {preview ? <img className="portrait" src={preview} alt="" /> : <div className="portrait" aria-hidden="true">{form.name.slice(0, 1) || "A"}</div>}
                  <div className="row-actions">
                    <label className="primary">Change Photo<input type="file" accept="image/png,image/jpeg,image/svg+xml" hidden onChange={onPhoto} /></label>
                    <button type="button" className="ghost danger" onClick={() => { setPreview(""); commit({ ...form, photo: false, photoName: "" }, "Photo removed."); }}>Remove</button>
                  </div>
                  <p className="muted">Recommended size: 400 × 400 px JPG, PNG or SVG (Max 2MB)</p>
                </div>
                <div className="field-grid">
                  <label>Full Name *<input id="full-name" value={form.name} onChange={(event) => setField("name", event.target.value)} required /></label>
                  <label>Email Address *<input id="account-email" type="email" value={form.email} onChange={(event) => setField("email", event.target.value)} required /></label>
                  <label>Phone Number<span className="phone-row"><span aria-hidden="true">🇮🇳</span><input id="account-phone" value={form.phone} onChange={(event) => setField("phone", event.target.value)} /></span></label>
                  <label>Designation<input value={form.designation} onChange={(event) => setField("designation", event.target.value)} /></label>
                  <label>Department<select value={form.department} onChange={(event) => setField("department", event.target.value)}>{["Management", "Planning", "Site Execution", "Design", "Finance", "Human Resources"].map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label>Employee ID<input id="employee-id" value={form.employeeId} readOnly /></label>
                </div>
              </div>
            </form>
          ) : null}
          {on("Security") ? (
            <form className="card" onSubmit={updatePassword}>
              <div className="table-tools"><div><h3>Change Password</h3><p className="muted">Keep your account secure with a strong password</p></div></div>
              <div className="pass-grid">
                <div className="field-grid">
                  {[["current", "Current Password"], ["next", "New Password"], ["confirm", "Confirm New Password"]].map(([key, label]) => (
                    <label key={key} className="span-2">{label}
                      <span className="secret">
                        <input type={visible[key] ? "text" : "password"} autoComplete="off" placeholder={label === "Current Password" ? "Enter current password" : label === "New Password" ? "Enter new password" : "Confirm new password"} value={passwords[key]} onChange={(event) => setPasswords({ ...passwords, [key]: event.target.value })} />
                        <Eye on={visible[key]} label={`${visible[key] ? "Hide" : "Show"} ${label.toLowerCase()}`} onClick={() => setVisible({ ...visible, [key]: !visible[key] })} />
                      </span>
                    </label>
                  ))}
                </div>
                <div>
                  <strong>Password Requirements</strong>
                  <ul className="rule-list">
                    {RULES.map(([test, label]) => <li key={label} className={passwords.next && !test(passwords.next) ? "bad" : ""}>✓ {label}</li>)}
                  </ul>
                </div>
              </div>
              <div className="form-actions"><button className="primary" type="submit">Update Password</button></div>
            </form>
          ) : null}
        </div>
      ) : null}

      {middle ? (
        <div className="account-grid">
          {on("Security") ? (
            <article className="card">
              <div className="table-tools"><div><h3>Two-Factor Authentication (2FA)</h3><p className="muted">Add an extra layer of security to your account</p></div><span className={form.twoFactor ? "status status-read" : "status status-pending"}>{form.twoFactor ? "Enabled" : "Disabled"}</span></div>
              <p>{form.twoFactor ? "Your account is protected with two-factor authentication." : "Two-factor authentication is turned off."}</p>
              <div className="method"><span><strong>Primary Method</strong><small className="muted">{form.primaryMethod}<br />Added on {form.primarySince}</small></span><button type="button" className="ghost" onClick={() => setManaging("primary")}>Manage</button></div>
              <div className="method"><span><strong>Backup Method</strong><small className="muted">{form.backupMethod}<br />{form.email}</small></span><button type="button" className="ghost" onClick={() => setManaging("backup")}>Manage</button></div>
            </article>
          ) : null}
          {on("Security") ? (
            <article className="card">
              <div className="table-tools"><div><h3>Active Sessions</h3><p className="muted">Manage your active login sessions</p></div><button type="button" className="ghost" onClick={() => commit({ ...form, sessions: form.sessions.filter((item) => item.current) }, "Signed out of other sessions.")}>Sign Out All</button></div>
              {form.sessions.map((item) => (
                <div key={item.id} className={item.current ? "session current" : "session"}>
                  <span><strong>{item.current ? "Current Session" : item.device}</strong><small className="muted">{item.current ? item.device : ""}{item.current ? " · " : ""}{item.place}</small></span>
                  <span>{item.current ? <em className="status status-read">Active</em> : <button type="button" className="ghost danger" onClick={() => commit({ ...form, sessions: form.sessions.filter((row) => row.id !== item.id) }, "Session signed out.")}>Sign Out</button>}<small className="muted">{item.when}</small></span>
                </div>
              ))}
            </article>
          ) : null}
          {on("Notifications") ? (
            <article className="card">
              <div className="table-tools"><div><h3>Notification Preferences</h3><p className="muted">Choose how you want to be notified</p></div></div>
              <div className="table-scroll">
                <table className="notify-table">
                  <thead><tr><th /><th>Email</th><th>SMS</th><th>WhatsApp</th><th>In App</th></tr></thead>
                  <tbody>
                    {NOTES.map(([key, label]) => (
                      <tr key={key}>
                        <td>{label}</td>
                        {CHANNELS.map((channel, index) => (
                          <td key={channel}><input type="checkbox" aria-label={`${label} ${channel}`} checked={!!form.notifications[key]?.[index]} onChange={() => { const row = form.notifications[key].map((on, place) => (place === index ? !on : on)); commit({ ...form, notifications: { ...form.notifications, [key]: row } }, "Notification preferences saved."); }} /></td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          ) : null}
        </div>
      ) : null}

      {bottom ? (
        <div className="account-grid">
          {on("Preferences") ? (
            <article className="card">
              <h3>Personal Details</h3>
              <p className="muted">Additional personal information</p>
              <div className="field-grid">
                <label>Date of Birth<input id="dob" type="date" value={form.dob} onChange={(event) => setField("dob", event.target.value)} /></label>
                <label>Gender<select value={form.gender} onChange={(event) => setField("gender", event.target.value)}>{["Male", "Female", "Other"].map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Preferred Language<select value={form.language} onChange={(event) => setField("language", event.target.value)}>{["English", "Hindi", "Marathi"].map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Time Zone<select value={form.timezone} onChange={(event) => setField("timezone", event.target.value)}><option>(GMT+05:30) Asia/Kolkata</option><option>(GMT+00:00) UTC</option></select></label>
                <label className="span-2">Address<input value={form.address} onChange={(event) => setField("address", event.target.value)} /></label>
                <label className="span-2">About Me<textarea maxLength={500} value={form.about} onChange={(event) => setField("about", event.target.value)} /></label>
                <p className="muted">{form.about.length}/500</p>
              </div>
            </article>
          ) : null}
          {on("Connected Apps") ? (
            <article className="card">
              <h3>Linked Accounts</h3>
              <p className="muted">Connect your account with third-party services</p>
              {LINKS.map(([key, label, handle]) => (
                <div key={key} className="connect-row">
                  <span><strong>{label}</strong>{form.links[key] && handle ? <small className="muted"> {handle}</small> : null}<small className="muted">{form.links[key] ? " · Connected" : " · Not Connected"}</small></span>
                  <button type="button" className="ghost" onClick={() => commit({ ...form, links: { ...form.links, [key]: !form.links[key] } }, form.links[key] ? `${label} disconnected.` : `${label} connected.`)}>{form.links[key] ? "Disconnect" : "Connect"}</button>
                </div>
              ))}
            </article>
          ) : null}
          {on("Activity Log") ? (
            <article className="card">
              <div className="table-tools"><h3>Account Activity</h3>{tab === "Profile" ? <button type="button" className="ghost" onClick={() => setTab("Activity Log")}>View All</button> : null}</div>
              <p className="muted">Recent account activity</p>
              {(tab === "Activity Log" ? form.activity : form.activity.slice(0, 5)).map((item, index) => (
                <div key={`${item.title}-${item.when}-${index}`} className="connect-row"><span><strong>{item.title}</strong><small className="muted">{item.detail}</small></span><time>{item.when}</time></div>
              ))}
            </article>
          ) : null}
        </div>
      ) : null}

      {managing ? (
        <Modal title={managing === "backup" ? "Backup method" : "Primary method"} onClose={() => setManaging(false)}>
          <form className="form" onSubmit={(event) => { event.preventDefault(); commit(form, "Two-factor settings saved.", { title: "2FA updated", detail: form.twoFactor ? "Two-factor authentication updated" : "Two-factor authentication turned off", when: "Just now" }); setManaging(false); }}>
            <label>Status<select value={form.twoFactor ? "Enabled" : "Disabled"} onChange={(event) => setForm({ ...form, twoFactor: event.target.value === "Enabled" })}><option>Enabled</option><option>Disabled</option></select></label>
            <label>{managing === "backup" ? "Backup Method" : "Primary Method"}<select value={managing === "backup" ? form.backupMethod : form.primaryMethod} onChange={(event) => setForm({ ...form, [managing === "backup" ? "backupMethod" : "primaryMethod"]: event.target.value })}><option>Authenticator App</option><option>Email OTP</option></select></label>
            <div className="form-actions"><button className="primary" type="submit">Save</button></div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

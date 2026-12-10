import { useState } from "react";
import { Icon } from "../components/Logo";
import { metrics } from "../data/platform";
import { usePlatform } from "../platform";

const CARDS = [
  ["general", "General Settings", "Platform details and basic configuration", "gear", "blue"],
  ["branding", "Branding & Appearance", "Logo, theme, colors and branding", "layers", "purple"],
  ["email", "Email & Notifications", "SMTP, email templates and SMS settings", "bell", "green"],
  ["security", "Security & Policies", "Authentication, access and security rules", "doc", "orange"],
  ["integrations", "Integrations", "Payment, third-party and API integrations", "card", "blue"],
  ["system", "System Configuration", "Features, modules and default settings", "database", "red"],
];

const SIDE = [
  ...CARDS.map(([id, label, , icon]) => [id, label, icon]),
  ["localization", "Localization", "globe"],
  ["backup", "Backup & Maintenance", "database"],
  ["api", "API & Webhooks", "box"],
  ["domain", "Custom Domain", "cloud"],
  ["storage", "Storage & File Settings", "box"],
  ["features", "Feature Toggles", "layers"],
  ["limits", "Default Limits", "chart"],
  ["health", "System Health", "chart"],
  ["license", "License & Updates", "doc"],
];

const FEATURES = [
  ["multiTenant", "Multi-Tenant Support", "Enable tenant creation and isolation"],
  ["projects", "Project Management Module", "Enable project management for tenants"],
  ["selfRegistration", "Self Registration", "Allow tenants to register"],
  ["ai", "AI Features", "Enable AI tools and integrations"],
  ["trial", "Trial Period", "Enable trial for new tenants"],
  ["api", "API Access", "Enable public and tenant APIs"],
  ["subscriptions", "Subscription Management", "Enable plan-based subscriptions"],
  ["whiteLabel", "White Label", "Allow custom branding for tenants"],
];

function Toggle({ on, label, onClick }) {
  return <button type="button" className={on ? "toggle on" : "toggle"} aria-pressed={on} aria-label={label} onClick={onClick}><i /></button>;
}

export default function Settings() {
  const { state, saveSettings, noteAction } = usePlatform();
  const [section, setSection] = useState("general");
  const [form, setForm] = useState(state.settings);
  const [notice, setNotice] = useState("");
  const stats = metrics(state);
  const users = state.directoryUsers?.length || stats.users;

  function setFeature(key) {
    setForm({ ...form, features: { ...form.features, [key]: !form.features[key] } });
    setNotice("");
  }

  function submit(event) {
    event.preventDefault();
    saveSettings(form);
    setNotice("Settings saved.");
  }

  function quick(action, detail) {
    noteAction(action, detail);
    setNotice(detail);
  }

  const features = (
    <div className="feature-grid">
      {FEATURES.map(([key, title, detail]) => (
        <article key={key} className="feature">
          <div><strong>{title}</strong><small>{detail}</small></div>
          <Toggle on={!!form.features?.[key]} label={title} onClick={() => setFeature(key)} />
        </article>
      ))}
    </div>
  );

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Platform Settings</h1>
          <p>Manage global configuration, branding, integrations and system preferences</p>
        </div>
        <button className="primary" type="submit" form="platform-settings">Save Changes</button>
      </header>

      <div className="settings-cards">
        {CARDS.map(([id, title, detail, icon, tone]) => (
          <button key={id} type="button" className={section === id ? `on tone-${tone}` : `tone-${tone}`} onClick={() => setSection(id)}>
            <span className={`stat-icon ${tone}`}><Icon name={icon} /></span>
            <strong>{title}</strong>
            <small>{detail}</small>
          </button>
        ))}
      </div>

      <form id="platform-settings" className="settings-layout" onSubmit={submit}>
        <nav className="settings-side" aria-label="Settings sections">
          {SIDE.map(([id, label, icon]) => (
            <button key={id} type="button" className={section === id ? "on" : ""} onClick={() => setSection(id)}>
              <Icon name={icon === "globe" ? "sun" : icon} />
              {label}
            </button>
          ))}
        </nav>

        <div className="card settings-main">
          {section === "general" || section === "localization" ? (
            <>
              <h2>{section === "localization" ? "Localization" : "General Settings"}</h2>
              <p className="muted">{section === "localization" ? "Language, timezone and currency" : "Basic platform information and configuration"}</p>
              <div className="field-grid">
                <label>Platform Name *<input value={form.platformName} onChange={(event) => setForm({ ...form, platformName: event.target.value })} required /></label>
                <label>Platform URL *<input value={form.platformUrl} onChange={(event) => setForm({ ...form, platformUrl: event.target.value })} required /></label>
                <label>Company Name *<input value={form.companyName} onChange={(event) => setForm({ ...form, companyName: event.target.value })} required /></label>
                <label>Support Email *<input type="email" value={form.supportEmail} onChange={(event) => setForm({ ...form, supportEmail: event.target.value })} required /></label>
                <label>Support Phone
                  <span className="phone-row">
                    <select aria-label="Country code" value={form.phoneCode} onChange={(event) => setForm({ ...form, phoneCode: event.target.value })}>
                      <option>+91</option>
                      <option>+1</option>
                      <option>+971</option>
                    </select>
                    <input value={form.supportPhone} onChange={(event) => setForm({ ...form, supportPhone: event.target.value })} />
                  </span>
                </label>
                <label>Timezone
                  <select value={form.timezone} onChange={(event) => setForm({ ...form, timezone: event.target.value })}>
                    <option>Asia/Kolkata (IST)</option>
                    <option>Asia/Dubai (GST)</option>
                    <option>UTC</option>
                  </select>
                </label>
                <label className="span-2">Platform Description<textarea rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
                <label>Default Language
                  <select value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })}>
                    <option>English (India)</option>
                    <option>English (US)</option>
                    <option>Hindi</option>
                  </select>
                </label>
                <label>Default Currency
                  <select value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })}>
                    <option>INR (₹)</option>
                    <option>USD ($)</option>
                    <option>AED</option>
                  </select>
                </label>
              </div>
              {section === "general" ? (
                <>
                  <h3>Platform Features</h3>
                  <p className="muted">Enable or disable core features for the entire platform</p>
                  {features}
                </>
              ) : null}
            </>
          ) : null}

          {section === "branding" ? (
            <>
              <h2>Branding & Appearance</h2>
              <div className="field-grid">
                <label>Logo text<input value={form.branding.logoText} onChange={(event) => setForm({ ...form, branding: { ...form.branding, logoText: event.target.value } })} /></label>
                <label>Primary color<input value={form.branding.primaryColor} onChange={(event) => setForm({ ...form, branding: { ...form.branding, primaryColor: event.target.value } })} /></label>
                <label>Theme
                  <select value={form.branding.theme} onChange={(event) => setForm({ ...form, branding: { ...form.branding, theme: event.target.value } })}>
                    <option>Light</option>
                    <option>Dark</option>
                    <option>System</option>
                  </select>
                </label>
              </div>
            </>
          ) : null}

          {section === "email" ? (
            <>
              <h2>Email & Notifications</h2>
              <div className="field-grid">
                <label>SMTP host<input value={form.email.smtpHost} onChange={(event) => setForm({ ...form, email: { ...form.email, smtpHost: event.target.value } })} /></label>
                <label>SMTP port<input value={form.email.smtpPort} onChange={(event) => setForm({ ...form, email: { ...form.email, smtpPort: event.target.value } })} /></label>
                <label>From name<input value={form.email.fromName} onChange={(event) => setForm({ ...form, email: { ...form.email, fromName: event.target.value } })} /></label>
                <label>From email<input type="email" value={form.email.fromEmail} onChange={(event) => setForm({ ...form, email: { ...form.email, fromEmail: event.target.value } })} /></label>
              </div>
            </>
          ) : null}

          {section === "security" ? (
            <>
              <h2>Security & Policies</h2>
              <div className="feature"><div><strong>Require MFA</strong><small>Ask admins for a second factor at sign-in</small></div><Toggle on={form.security.mfa} label="Require MFA" onClick={() => setForm({ ...form, security: { ...form.security, mfa: !form.security.mfa } })} /></div>
              <div className="field-grid">
                <label>Session length (hours)<input value={form.security.sessionHours} onChange={(event) => setForm({ ...form, security: { ...form.security, sessionHours: event.target.value } })} /></label>
                <label>Minimum password length<input value={form.security.passwordMin} onChange={(event) => setForm({ ...form, security: { ...form.security, passwordMin: event.target.value } })} /></label>
              </div>
            </>
          ) : null}

          {section === "integrations" ? (
            <>
              <h2>Integrations</h2>
              {[["razorpay", "Razorpay", "Collect INR subscription payments"], ["stripe", "Stripe", "Collect international card payments"], ["slack", "Slack", "Post platform alerts to a channel"]].map(([key, title, detail]) => (
                <article key={key} className="feature">
                  <div><strong>{title}</strong><small>{detail}</small></div>
                  <Toggle on={!!form.integrations[key]} label={title} onClick={() => setForm({ ...form, integrations: { ...form.integrations, [key]: !form.integrations[key] } })} />
                </article>
              ))}
            </>
          ) : null}

          {section === "system" ? (
            <>
              <h2>System Configuration</h2>
              <label className="check"><input type="checkbox" checked={form.maintenance} onChange={(event) => setForm({ ...form, maintenance: event.target.checked })} /> Maintenance mode</label>
              <label className="check"><input type="checkbox" checked={form.allowSignups} onChange={(event) => setForm({ ...form, allowSignups: event.target.checked })} /> Allow new tenant signups</label>
              <label>GSTIN<input value={form.gstin} onChange={(event) => setForm({ ...form, gstin: event.target.value })} /></label>
            </>
          ) : null}

          {section === "features" ? (<><h2>Feature Toggles</h2>{features}</>) : null}

          {section === "backup" ? (
            <>
              <h2>Backup & Maintenance</h2>
              <p className="muted">No backups have been run yet.</p>
              <button type="button" className="ghost" onClick={() => quick("Backup Completed", "Database backup started")}>Backup now</button>
            </>
          ) : null}

          {section === "api" ? (
            <>
              <h2>API & Webhooks</h2>
              <label>Webhook URL<input value={form.webhookUrl} onChange={(event) => setForm({ ...form, webhookUrl: event.target.value })} /></label>
              <article className="feature"><div><strong>Public API</strong><small>Enable public and tenant APIs</small></div><Toggle on={!!form.features.api} label="Public API" onClick={() => setFeature("api")} /></article>
            </>
          ) : null}

          {section === "domain" ? (
            <>
              <h2>Custom Domain</h2>
              <label>Domain<input value={form.customDomain} onChange={(event) => setForm({ ...form, customDomain: event.target.value })} /></label>
            </>
          ) : null}

          {section === "storage" ? (
            <>
              <h2>Storage & File Settings</h2>
              <p>Platform storage is {(state.tenants || []).reduce((sum, item) => sum + Number(item.usageStorageGb || 0), 0)} GB.</p>
              <label>Default tenant storage (GB)<input value={form.limits.storageGb} onChange={(event) => setForm({ ...form, limits: { ...form.limits, storageGb: event.target.value } })} /></label>
            </>
          ) : null}

          {section === "limits" ? (
            <>
              <h2>Default Limits</h2>
              <div className="field-grid">
                <label>Max tenants<input value={form.limits.tenants} onChange={(event) => setForm({ ...form, limits: { ...form.limits, tenants: event.target.value } })} /></label>
                <label>Max users<input value={form.limits.users} onChange={(event) => setForm({ ...form, limits: { ...form.limits, users: event.target.value } })} /></label>
              </div>
            </>
          ) : null}

          {section === "health" ? (
            <>
              <h2>System Health</h2>
              <ul className="status-list">
                <li><span>Tenants</span><em>{stats.total}</em></li>
                <li><span>Users</span><em>{users}</em></li>
                <li><span>Projects</span><em>{stats.projects}</em></li>
                <li><span>Storage</span><em>{(state.tenants || []).reduce((sum, item) => sum + Number(item.usageStorageGb || 0), 0)} GB</em></li>
              </ul>
            </>
          ) : null}

          {section === "license" ? (
            <>
              <h2>License & Updates</h2>
              <dl className="facts">
                <div><dt>Platform Version</dt><dd>v1.0.0</dd></div>
                <div><dt>Environment</dt><dd>Production</dd></div>
              </dl>
              <button type="button" className="ghost" onClick={() => quick("Check Updates", "You are on the latest version, v1.0.0.")}>Check Updates</button>
            </>
          ) : null}

          {notice ? <p className="saved">{notice}</p> : null}
        </div>

        <aside className="settings-rail">
          <article className="card">
            <header className="section-head"><h3>Platform Status</h3><span className="chip">Live</span></header>
            <ul className="status-list">
              <li><span>Tenants</span><em>{stats.total}</em></li>
              <li><span>Users</span><em>{users}</em></li>
              <li><span>Projects</span><em>{stats.projects}</em></li>
            </ul>
          </article>
          <article className="card">
            <h3>Platform Information</h3>
            <dl className="facts">
              <div><dt>Platform Version</dt><dd>v1.0.0</dd></div>
              <div><dt>Environment</dt><dd><span className="chip">Production</span></dd></div>
              <div><dt>Total Tenants</dt><dd>{stats.total}</dd></div>
              <div><dt>Total Users</dt><dd>{users.toLocaleString("en-IN")}</dd></div>
              <div><dt>Total Projects</dt><dd>{stats.projects}</dd></div>
            </dl>
          </article>
          <article className="card">
            <h3>Quick Actions</h3>
            <div className="quick-grid">
              <button type="button" className="ghost" onClick={() => quick("Cache Cleared", "Cache cleared.")}>Clear Cache</button>
              <button type="button" className="ghost" onClick={() => quick("Services Restarted", "Services restarted. All systems operational.")}>Restart Services</button>
              <button type="button" className="ghost" onClick={() => quick("Backup Completed", "Database backup started.")}>Backup Database</button>
              <button type="button" className="ghost" onClick={() => quick("Check Updates", "You are on the latest version, v1.0.0.")}>Check Updates</button>
            </div>
          </article>
        </aside>
      </form>
    </section>
  );
}

import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Modal from "../../components/Modal";
import { Banner } from "../../components/Pill";
import { usePlatform } from "../../platform";

const TABS = [
  ["Overview", "home"],
  ["Release Notes", "doc"],
  ["New Features", "star"],
  ["Improvements", "gear"],
  ["Bug Fixes", "bell"],
  ["Roadmap", "layers"],
];
const RELEASES = [
  { version: "v2.4.0", date: "15 Oct 2026", title: "Enhanced Project Management & Reporting", summary: "This release brings powerful new features for project planning, advanced reporting, and better collaboration tools.", features: 5, improvements: 8, fixes: 4, latest: true, security: 2, performance: 3, size: "125 MB", notes: ["Project timeline overlays", "Custom report builder", "Shared dashboards", "Faster Gantt rendering", "Billing report timeout fixed"] },
  { version: "v2.3.0", date: "28 Sep 2026", title: "Client Portal & Billing Enhancements", summary: "New client portal, improved invoicing flow, and enhanced payment tracking with better reports.", features: 4, improvements: 6, fixes: 2, security: 1, performance: 1, size: "118 MB", notes: ["Client portal home", "Invoice reminders", "Payment receipt export"] },
  { version: "v2.2.0", date: "14 Aug 2026", title: "Resource Management & Team Collaboration", summary: "Introducing advanced resource allocation, team calendars, and improved permission controls.", features: 3, improvements: 7, fixes: 2, security: 1, performance: 1, size: "110 MB", notes: ["Team calendar", "Resource allocation board", "Role permission editor"] },
  { version: "v2.1.0", date: "22 Jul 2026", title: "Document Management & Approvals", summary: "Enhanced document storage, version control, and automated approval workflows.", features: 5, improvements: 5, fixes: 4, security: 1, performance: 1, size: "104 MB", notes: ["Version history", "Approval routing", "Folder sharing"] },
  { version: "v2.0.0", date: "10 Jun 2026", title: "Major Platform Update", summary: "New modern UI, better performance, and expanded integration options.", features: 6, improvements: 8, fixes: 5, security: 2, performance: 2, size: "132 MB", notes: ["New workspace shell", "Google Drive connection", "Faster project lists"] },
];
const OLDER = [{ version: "v1.9.0", date: "05 May 2026" }, { version: "v1.8.0", date: "12 Mar 2026" }];
const ROADMAP = [
  ["Client approval on mobile", "Q1 2027", "Planned"],
  ["Offline daily progress reports", "Q1 2027", "In design"],
  ["Tally two-way sync", "Q2 2027", "Planned"],
];

export default function TenantReleases() {
  const [params] = useSearchParams();
  const { setWorkspaceTenant } = usePlatform();
  const [tab, setTab] = useState("Overview");
  const [version, setVersion] = useState("All Versions");
  const [category, setCategory] = useState("All Categories");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState("");
  const [notice, setNotice] = useState("");
  const [subscribe, setSubscribe] = useState(false);
  const [email, setEmail] = useState("ajit.singh@atsglobaltech.com");
  const [subscribed, setSubscribed] = useState(false);
  const [showOlder, setShowOlder] = useState(false);

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const latest = RELEASES[0];
  const rows = RELEASES.filter((item) => {
    if (version !== "All Versions" && item.version !== version) return false;
    if ((category === "New Features" || tab === "New Features") && !item.features) return false;
    if ((category === "Improvements" || tab === "Improvements") && !item.improvements) return false;
    if ((category === "Bug Fixes" || tab === "Bug Fixes") && !item.fixes) return false;
    const haystack = `${item.version} ${item.title} ${item.summary}`.toLowerCase();
    return !query.trim() || haystack.includes(query.trim().toLowerCase());
  });
  const previous = [...RELEASES.slice(1).map((item) => ({ version: item.version, date: item.date })), { version: "v1.9.0", date: "05 May 2026" }, ...(showOlder ? OLDER.slice(1) : [])];

  function focus(item) {
    setVersion(item.version);
    setTab("Release Notes");
    setOpen(item.version);
  }

  return (
    <section className="page release-page">
      <header className="page-head">
        <div>
          <h1>What's New & Release Notes</h1>
          <p>Stay updated with the latest features, improvements, and fixes in Project Hub</p>
        </div>
      </header>
      <div className="section-tabs">
        {TABS.map(([label, icon]) => <button key={label} type="button" className={tab === label ? "on" : ""} onClick={() => setTab(label)}>{label}</button>)}
      </div>
      {notice ? <Banner>{notice}</Banner> : null}
      <div className="help-layout">
        <div>
          {tab === "Overview" ? (
            <>
              <article className="card help-hero">
                <p className="muted">Latest Release</p>
                <div className="table-tools"><h2>Version {latest.version.replace("v", "")}</h2><span className="status status-read">Released</span><span>{latest.date}</span></div>
                <p>We're excited to bring new features, performance improvements, and a better user experience to help you manage your projects more efficiently.</p>
                <button type="button" className="primary" onClick={() => focus(latest)}>View Full Details</button>
              </article>
              <div className="stat-grid">
                <article className="stat"><span>Total Releases</span><strong>18</strong><p>Since Jan 2025</p></article>
                <article className="stat"><span>New Features</span><strong>24</strong><p>Added this year</p></article>
                <article className="stat"><span>Improvements</span><strong>36</strong><p>Enhancements</p></article>
                <article className="stat"><span>Bug Fixes</span><strong>52</strong><p>Resolved issues</p></article>
              </div>
            </>
          ) : null}
          {tab === "Roadmap" ? (
            <article className="card">
              <h3>Roadmap</h3>
              {ROADMAP.map(([title, when, state]) => <div key={title} className="connect-row"><span><strong>{title}</strong><small className="muted">{when}</small></span><em className="status status-planning">{state}</em></div>)}
            </article>
          ) : (
            <article className="card">
              <div className="table-tools"><h3>Recent Releases</h3></div>
              <div className="filters">
                <select aria-label="Version" value={version} onChange={(event) => setVersion(event.target.value)}>
                  <option>All Versions</option>
                  {RELEASES.map((item) => <option key={item.version}>{item.version}</option>)}
                </select>
                <select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)}>
                  {["All Categories", "New Features", "Improvements", "Bug Fixes"].map((item) => <option key={item}>{item}</option>)}
                </select>
                <input aria-label="Search release notes" placeholder="Search release notes..." value={query} onChange={(event) => setQuery(event.target.value)} />
              </div>
              {rows.length ? rows.map((item) => (
                <div key={item.version} className="release-row">
                  <div><strong>{item.date}</strong><div className="muted">{item.version}</div></div>
                  <div>
                    <div className="table-tools">
                      <h3>{item.title}</h3>
                      {item.latest ? <span className="status status-read">Latest Release</span> : null}
                      <button type="button" className="ghost" aria-label={`${open === item.version ? "Hide" : "Show"} ${item.version}`} onClick={() => setOpen(open === item.version ? "" : item.version)}>{open === item.version ? "Hide" : "Show"}</button>
                    </div>
                    <p>{item.summary}</p>
                    <div className="count-pills">
                      <span>{item.features} New Features</span>
                      <span className="imp">{item.improvements} Improvements</span>
                      <span className="fix">{item.fixes} Bug Fixes</span>
                    </div>
                    {open === item.version ? <ul>{item.notes.map((note) => <li key={note}>{note}</li>)}</ul> : null}
                  </div>
                </div>
              )) : <p>No release notes match that search.</p>}
            </article>
          )}
        </div>
        <aside className="rail">
          <article className="card">
            <h3>What's New?</h3>
            <p className="muted">Get the latest updates, feature releases, and improvements delivered to your inbox.</p>
            <button type="button" className="primary" onClick={() => setSubscribe(true)}>{subscribed ? "Subscribed" : "Subscribe to Updates"}</button>
            <button type="button" className="ghost" onClick={() => { setTab("Release Notes"); setVersion("All Versions"); }}>View Past Releases</button>
          </article>
          <article className="card">
            <h3>Version 2.4.0 Details</h3>
            <p>Release Date<br /><strong>15 Oct 2026</strong></p>
            <p>Version<br /><strong>2.4.0</strong></p>
            <p>Size<br /><strong>125 MB</strong></p>
            <p>Compatibility<br /><strong>All Plans</strong></p>
            <p>Release Type<br /><strong>Stable Release</strong></p>
            <button type="button" className="primary" onClick={() => focus(latest)}>View Full Release Notes</button>
          </article>
          <article className="card">
            <h3>What's Included</h3>
            {[["New Features", latest.features, "New Features"], ["Improvements", latest.improvements, "Improvements"], ["Bug Fixes", latest.fixes, "Bug Fixes"], ["Security Updates", latest.security, "Improvements"], ["Performance Updates", latest.performance, "Improvements"]].map(([label, count, next]) => (
              <button key={label} type="button" className="connect-row" onClick={() => { setCategory(next); setTab(next === "Bug Fixes" ? "Bug Fixes" : next === "New Features" ? "New Features" : "Improvements"); setOpen(latest.version); }}><span>{label}</span><strong>{count}</strong></button>
            ))}
          </article>
          <article className="card">
            <div className="table-tools"><h3>Previous Versions</h3><button type="button" className="ghost" onClick={() => setShowOlder(true)}>View All</button></div>
            {previous.map((item) => (
              <button key={item.version} type="button" className="connect-row" onClick={() => { const known = RELEASES.find((row) => row.version === item.version); if (known) focus(known); else setNotice(`${item.version} notes are in the archive.`); }}><span><strong>{item.version}</strong><small className="muted">{item.date}</small></span><em className="status status-read">Released</em></button>
            ))}
          </article>
        </aside>
      </div>
      {subscribe ? (
        <Modal title="Subscribe to updates" onClose={() => setSubscribe(false)}>
          <form className="form" onSubmit={(event) => { event.preventDefault(); if (!email.includes("@")) { setNotice("Enter a valid email."); return; } setSubscribed(true); setSubscribe(false); setNotice("Subscribed to release updates."); }}>
            <label>Email<input value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            <div className="form-actions"><button className="primary" type="submit">Subscribe</button></div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

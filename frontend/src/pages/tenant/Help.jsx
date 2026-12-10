import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "../../components/Logo";
import Modal from "../../components/Modal";
import { Banner } from "../../components/Pill";
import { usePlatform } from "../../platform";

const TABS = [
  ["Overview", "home"],
  ["Help Articles", "doc"],
  ["FAQ", "search"],
  ["Submit Ticket", "box"],
  ["My Tickets", "card"],
  ["Contact Support", "headset"],
];
const POPULAR = ["Create Project", "Add Employee", "Generate Report", "Billing & Payments", "User Permissions", "Document Upload", "Integrations"];
const ARTICLES = [
  ["How to Create a New Project", "Step-by-step guide to create and configure a new project.", "Create Project"],
  ["User Roles and Permissions", "Manage user access and role-based permissions.", "User Permissions"],
  ["Generate Project Reports", "Learn how to generate and export project reports.", "Generate Report"],
  ["Billing and Invoices", "Create invoices, manage payments and view billing reports.", "Billing & Payments"],
  ["Document Management", "Upload, organize and share project documents.", "Document Upload"],
  ["Project Planning and Tasks", "Create tasks, assign team members and track progress.", "Create Project"],
  ["Integrations Setup", "Connect with third-party tools like Google Drive, Teams, etc.", "Integrations"],
  ["Account and Security Settings", "Manage your account, change password and enable 2FA.", "User Permissions"],
  ["Add an Employee", "Add a person to Team & Resources and assign a project.", "Add Employee"],
].map(([title, summary, tag], index) => ({ id: `a${index + 1}`, title, summary, tag, steps: ["Open the related workspace page.", "Fill in the required fields and save.", "Confirm the new record appears in the list."] }));
const FAQS = [
  ["How do I create a project?", "Open Projects and choose New Project. Give it a name, client, and dates, then save."],
  ["How do I add an employee?", "Open Team & Resources and choose Add Employee. The new person is counted on the team cards."],
  ["How do I reset my password?", "Open My Account, enter the current password, and choose a new one that meets the five rules."],
  ["How do I enable two-factor authentication?", "Open My Account and choose Manage on the authenticator or email method."],
  ["How are client invoices generated?", "Open Client Billing, create an invoice, and record the payment from Client Payments."],
  ["Who can approve an expense?", "A Project Admin approves expenses when approval is required in organization settings."],
];
const VIDEOS = [
  ["Project setup walkthrough", "6 min"],
  ["Billing cycle", "4 min"],
  ["Document approvals", "5 min"],
];
const TRAINING = [
  ["Project Admin onboarding", "Set up a workspace, project, and team."],
  ["Billing and payments", "Invoice a client and record the receipt."],
  ["Site reporting", "Publish a progress report for a project."],
];
const SERVICES = ["Application", "Database", "File Storage", "Email Service", "Payment Gateway"];
const empty = { subject: "", priority: "Medium", category: "", project: "", description: "", file: "" };

function statusClass(status) {
  if (status === "Open") return "status status-planning";
  if (status === "In Progress") return "status status-pending";
  if (status === "Resolved") return "status status-read";
  return "status status-closed";
}

export default function TenantHelp() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant, addHelpTicket } = usePlatform();
  const [tab, setTab] = useState("Overview");
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [draft, setDraft] = useState(empty);
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState(null);
  const [feature, setFeature] = useState("");

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  const articles = ARTICLES.filter((item) => !applied || `${item.title} ${item.summary} ${item.tag}`.toLowerCase().includes(applied.toLowerCase()));

  function search(value = query) {
    setApplied(value.trim());
    setQuery(value.trim());
    setTab("Help Articles");
  }

  function takeFile(file) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setNotice("File must be 10 MB or smaller.");
      return;
    }
    setDraft({ ...draft, file: file.name });
    setNotice(`${file.name} attached.`);
  }

  function submit(event) {
    event.preventDefault();
    if (!draft.subject.trim() || !draft.category || !draft.description.trim()) {
      setNotice("Subject, category, and description are required.");
      return;
    }
    const id = `TK-${String((state.helpTickets || []).length + 1).padStart(3, "0")}`;
    addHelpTicket({ id, subject: draft.subject.trim(), category: draft.category, priority: draft.priority, status: "Open", created: "24 Oct 2026", updated: "24 Oct 2026", description: draft.description.trim(), project: draft.project, file: draft.file });
    setDraft(empty);
    setNotice(`${id} submitted.`);
    setTab("My Tickets");
  }

  const ticketForm = (
    <form className="card" onSubmit={submit}>
      <div className="table-tools"><div><h3>Submit a Support Ticket</h3><p className="muted">Describe your issue and our team will get back to you soon.</p></div><button type="button" className="ghost" onClick={() => setTab("My Tickets")}>View My Tickets</button></div>
      <div className="field-grid">
        <label>Subject *<input value={draft.subject} placeholder="Enter ticket subject" onChange={(event) => setDraft({ ...draft, subject: event.target.value })} /></label>
        <label>Priority *<select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value })}>{["Low", "Medium", "High"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Category *<select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}><option value="">Select category</option>{["Reports", "User Management", "Documents", "Integrations", "Billing & Payments", "Projects", "Bug Report"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Project (Optional)<select value={draft.project} onChange={(event) => setDraft({ ...draft, project: event.target.value })}><option value="">Select project</option>{(state.workProjects || []).map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
        <label className="span-2">Description<textarea value={draft.description} placeholder="Please describe your issue in detail..." onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
      </div>
      <div className="dropzone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); takeFile(event.dataTransfer.files?.[0]); }}>
        <strong>Attach Files (Optional)</strong>
        <span>Drag & drop files here or <label className="linkish">Choose Files<input type="file" hidden onChange={(event) => takeFile(event.target.files?.[0])} /></label></span>
        {draft.file ? <p>{draft.file}</p> : <p className="muted">Max file size: 10 MB (PDF, JPG, PNG, CSV, etc.)</p>}
      </div>
      <div className="form-actions"><button className="primary" type="submit">Submit Ticket</button></div>
    </form>
  );

  const ticketTable = (
    <article className="card">
      <div className="table-tools"><div><h3>My Support Tickets</h3><p className="muted">View and track your support tickets</p></div><button type="button" className="ghost" onClick={() => setTab("My Tickets")}>View All Tickets</button></div>
      <div className="table-scroll">
        <table>
          <thead><tr><th /><th>#</th><th>Subject</th><th>Category</th><th>Priority</th><th>Status</th><th>Created On</th><th>Last Updated</th><th>Actions</th></tr></thead>
          <tbody>
            {(state.helpTickets || []).map((item) => (
              <tr key={item.id}>
                <td><input type="checkbox" aria-label={`Select ${item.id}`} /></td>
                <td>{item.id}</td>
                <td>{item.subject}</td>
                <td>{item.category}</td>
                <td><em className={item.priority === "High" ? "down" : "status status-pending"}>{item.priority}</em></td>
                <td><span className={statusClass(item.status)}>{item.status}</span></td>
                <td>{item.created}</td>
                <td>{item.updated}</td>
                <td><button type="button" className="ghost" onClick={() => setDialog({ type: "ticket", ticket: item })}>View</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );

  return (
    <section className="page">
      <p className="crumb">Support › Help Center</p>
      <header className="page-head">
        <div>
          <h1>Help Center & Support</h1>
          <p>Find answers, learn how to use the platform, or get help from our support team</p>
        </div>
        <button type="button" className="ghost" onClick={() => setDialog({ type: "status" })}>View System Status</button>
      </header>
      <div className="section-tabs">
        {TABS.map(([label, icon]) => <button key={label} type="button" className={tab === label ? "on" : ""} onClick={() => setTab(label)}><Icon name={icon} /> {label}</button>)}
      </div>
      {notice ? <Banner>{notice}</Banner> : null}
      <div className="help-layout">
        <div>
          {tab === "Overview" ? (
            <>
              <div className="help-hero">
                <h2>How can we help you today?</h2>
                <p>Search our help articles, guides, and FAQs or raise a support ticket.</p>
                <div className="toolbar">
                  <input aria-label="Search help" placeholder="Search for help articles, FAQs, or type your question..." value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") search(); }} />
                  <button type="button" className="primary" onClick={() => search()}>Search</button>
                </div>
                <div className="chip-row">Popular searches: {POPULAR.map((item) => <button key={item} type="button" onClick={() => search(item)}>{item}</button>)}</div>
              </div>
              <div className="help-cards">
                <button type="button" onClick={() => setTab("Help Articles")}><strong>Help Articles</strong><span>Step-by-step guides and documentation</span><em className="linkish">Browse Articles →</em></button>
                <button type="button" onClick={() => setTab("FAQ")}><strong>Frequently Asked Questions</strong><span>Find quick answers to common questions</span><em className="linkish">View FAQs →</em></button>
                <button type="button" onClick={() => setTab("Videos")}><strong>Video Tutorials</strong><span>Watch helpful video guides</span><em className="linkish">Watch Videos →</em></button>
                <button type="button" onClick={() => setTab("Training")}><strong>Product Training</strong><span>Learn with detailed training materials</span><em className="linkish">Start Learning →</em></button>
              </div>
              <div className="ticket-split">
                {ticketForm}
                <article className="card">
                  <div className="table-tools"><h3>Popular Help Articles</h3><button type="button" className="ghost" onClick={() => setTab("Help Articles")}>View All</button></div>
                  {ARTICLES.slice(0, 8).map((item) => (
                    <button key={item.id} type="button" className="connect-row" onClick={() => setDialog({ type: "article", article: item })}><span><strong>{item.title}</strong><small className="muted">{item.summary}</small></span></button>
                  ))}
                </article>
              </div>
              {ticketTable}
            </>
          ) : null}
          {tab === "Help Articles" ? (
            <article className="card">
              <h3>Help Articles</h3>
              <p className="muted">{applied ? `${articles.length} articles for “${applied}”` : `${articles.length} articles`}</p>
              {articles.length ? articles.map((item) => (
                <button key={item.id} type="button" className="connect-row" onClick={() => setDialog({ type: "article", article: item })}><span><strong>{item.title}</strong><small className="muted">{item.summary}</small></span></button>
              )) : <p>No articles match that search.</p>}
            </article>
          ) : null}
          {tab === "FAQ" ? (
            <article className="card">
              <h3>Frequently Asked Questions</h3>
              {FAQS.map(([question, answer]) => (
                <details key={question} className="connect-row"><summary>{question}</summary><p>{answer}</p></details>
              ))}
            </article>
          ) : null}
          {tab === "Submit Ticket" ? ticketForm : null}
          {tab === "My Tickets" ? ticketTable : null}
          {tab === "Videos" ? (
            <article className="card"><h3>Video Tutorials</h3>{VIDEOS.map(([title, length]) => <div key={title} className="connect-row"><span><strong>{title}</strong><small className="muted">{length}</small></span><button type="button" className="ghost" onClick={() => setNotice(`Playing ${title}.`)}>Watch</button></div>)}</article>
          ) : null}
          {tab === "Training" ? (
            <article className="card"><h3>Product Training</h3>{TRAINING.map(([title, detail]) => <div key={title} className="connect-row"><span><strong>{title}</strong><small className="muted">{detail}</small></span><button type="button" className="ghost" onClick={() => setNotice(`${title} started.`)}>Start</button></div>)}</article>
          ) : null}
          {tab === "Contact Support" ? (
            <article className="card">
              <h3>Contact Support</h3>
              <p>support@atsglobaltech.com</p>
              <p className="muted">We usually reply within 2 hours</p>
              <p>+91 98765 43210</p>
              <p className="muted">Mon – Sat, 9:00 AM – 7:00 PM (IST)</p>
              <div className="row-actions">
                <button type="button" className="primary" onClick={() => setNotice("Live chat started. A specialist will join shortly.")}>Live Chat</button>
                <button type="button" className="ghost" onClick={() => setNotice("WhatsApp support: +91 98765 43210")}>WhatsApp Support</button>
              </div>
            </article>
          ) : null}
        </div>
        <aside className="rail">
          <div className="urgent">
            <strong>Need Immediate Help?</strong>
            <p>Our support team is here to assist you</p>
            <button type="button" className="primary" onClick={() => setTab("Contact Support")}>Contact Support</button>
          </div>
          <article className="card">
            <p>support@atsglobaltech.com</p>
            <p className="muted">We usually reply within 2 hours</p>
            <p>+91 98765 43210</p>
            <p className="muted">Mon – Sat, 9:00 AM – 7:00 PM (IST)</p>
            <button type="button" className="connect-row" onClick={() => setNotice("Live chat started. A specialist will join shortly.")}><span><strong>Live Chat</strong><small className="muted">Chat with our support team</small></span></button>
            <button type="button" className="connect-row" onClick={() => setNotice("WhatsApp support: +91 98765 43210")}><span><strong>WhatsApp Support</strong><small className="muted">+91 98765 43210</small></span></button>
          </article>
          <article className="card" id="system-status">
            <div className="table-tools"><h3>System Status</h3><button type="button" className="ghost" onClick={() => setDialog({ type: "status" })}>View Details</button></div>
            <p><strong className="up">All Systems Operational</strong></p>
            <p className="muted">All services are running smoothly</p>
            {SERVICES.map((item) => <div key={item} className="connect-row"><span>{item}</span></div>)}
          </article>
          <article className="card">
            <h3>Quick Links</h3>
            <button type="button" className="quick-link" onClick={() => setNotice("User guide is ready to download.")}><strong>User Guide (PDF)</strong><span>Download complete user guide</span></button>
            <button type="button" className="quick-link" onClick={() => setNotice("API documentation opened for developers.")}><strong>API Documentation</strong><span>For developers and integrations</span></button>
            <button type="button" className="quick-link" onClick={() => navigate("/workspace/releases")}><strong>Release Notes</strong><span>Latest features and updates</span></button>
            <button type="button" className="quick-link" onClick={() => setDialog({ type: "feature" })}><strong>Feature Requests</strong><span>Suggest new features</span></button>
            <button type="button" className="quick-link" onClick={() => { setDraft({ ...empty, category: "Bug Report" }); setTab("Submit Ticket"); }}><strong>Report a Bug</strong><span>Help us improve the platform</span></button>
          </article>
        </aside>
      </div>
      {dialog?.type === "article" ? (
        <Modal title={dialog.article.title} onClose={() => setDialog(null)}>
          <p>{dialog.article.summary}</p>
          <ol>{dialog.article.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          <div className="form-actions"><button type="button" className="primary" onClick={() => setDialog(null)}>Done</button></div>
        </Modal>
      ) : null}
      {dialog?.type === "ticket" ? (
        <Modal title={dialog.ticket.id} onClose={() => setDialog(null)}>
          <p><strong>{dialog.ticket.subject}</strong></p>
          <p>{dialog.ticket.description}</p>
          <p className="muted">{dialog.ticket.category} · {dialog.ticket.priority} · {dialog.ticket.status}</p>
          <p className="muted">{dialog.ticket.project || "No project"}{dialog.ticket.file ? ` · ${dialog.ticket.file}` : ""}</p>
          <div className="form-actions"><button type="button" className="primary" onClick={() => setDialog(null)}>Done</button></div>
        </Modal>
      ) : null}
      {dialog?.type === "status" ? (
        <Modal title="System Status" onClose={() => setDialog(null)}>
          <p><strong>All Systems Operational</strong></p>
          {SERVICES.map((item) => <div key={item} className="connect-row"><span>{item}</span></div>)}
          <div className="form-actions"><button type="button" className="primary" onClick={() => setDialog(null)}>Done</button></div>
        </Modal>
      ) : null}
      {dialog?.type === "feature" ? (
        <Modal title="Feature request" onClose={() => setDialog(null)}>
          <form className="form" onSubmit={(event) => { event.preventDefault(); if (!feature.trim()) return; setNotice("Feature request sent."); setFeature(""); setDialog(null); }}>
            <label>What should we add?<textarea value={feature} onChange={(event) => setFeature(event.target.value)} /></label>
            <div className="form-actions"><button className="primary" type="submit">Send</button></div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}

import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ReportBars, ReportLine, ShareDonut } from "../../components/Charts";
import { Icon } from "../../components/Logo";
import { inr, prettyDate } from "../../data/platform";
import { REPORT_CLIENTS, REPORT_INVOICES, REPORT_MONEY, REPORT_MONTHS, REPORT_PROJECTS, quickReports } from "../../data/workspace";
import { usePlatform } from "../../platform";

const TABS = ["Overview", "Invoice Analysis", "Collection Analysis", "Outstanding & Overdue", "Project Wise", "Client Wise", "Financial Summary"];

function invoiceStatus(status) {
  if (status === "Paid") return "status status-read";
  if (status === "Pending") return "status status-planning";
  if (status === "Overdue") return "status status-unread";
  return "status status-pending";
}

export default function TenantBillingReports() {
  const [params] = useSearchParams();
  const { state, setWorkspaceTenant } = usePlatform();
  const invoices = state.clientInvoices || [];
  const payments = state.clientPayments || [];
  const invoiced = invoices.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const collected = payments.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const outstanding = invoices.filter((item) => item.status !== "Paid").reduce((sum, item) => sum + Number(item.balance || item.amount || 0), 0);
  const overdue = invoices.filter((item) => item.status === "Overdue").reduce((sum, item) => sum + Number(item.balance || item.amount || 0), 0);
  const rate = invoiced ? Math.round((collected / invoiced) * 100) : 0;
  const money = { invoiced, collected, outstanding, overdue, rate };
  const projectRows = (state.workProjects || []).map((project) => {
    const rows = invoices.filter((item) => item.project === project.name);
    const billed = rows.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const got = payments.filter((item) => item.project === project.name).reduce((sum, item) => sum + Number(item.amount || 0), 0);
    return { name: project.name, invoiced: billed, collected: got, outstanding: Math.max(billed - got, 0), rate: billed ? Math.round((got / billed) * 100) : 0 };
  });
  const clientRows = Object.values(invoices.reduce((acc, item) => {
    const key = item.client || "Client";
    acc[key] = acc[key] || { name: key, invoiced: 0, collected: 0, outstanding: 0 };
    acc[key].invoiced += Number(item.amount || 0);
    acc[key].outstanding += Number(item.balance || 0);
    return acc;
  }, {}));
  const [tab, setTab] = useState("Overview");
  const [span, setSpan] = useState("Monthly");
  const [windowMonths, setWindowMonths] = useState("12 Months");
  const [note, setNote] = useState("");
  const points = span === "Quarterly"
    ? ["Q1", "Q2", "Q3", "Q4"].map((month, index) => {
      const group = REPORT_MONTHS.slice(index * 3, index * 3 + 3);
      return { month, invoiced: group.reduce((sum, item) => sum + item.invoiced, 0), collected: group.reduce((sum, item) => sum + item.collected, 0) };
    })
    : REPORT_MONTHS;
  const balance = windowMonths === "6 Months" ? REPORT_MONTHS.slice(0, 6) : REPORT_MONTHS;

  useEffect(() => {
    if (params.get("tenant")) setWorkspaceTenant(params.get("tenant"));
  }, [params, setWorkspaceTenant]);

  function exportReport(rows, name) {
    const lines = ["name,invoiced,collected,outstanding", ...rows.map((item) => [item.name || item.code, item.invoiced || item.amount, item.collected || "", item.outstanding || item.status].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  }

  function openReport(name) {
    const rows = name.includes("Client") ? REPORT_CLIENTS : name.includes("Invoice") || name.includes("Overdue") ? REPORT_INVOICES : REPORT_PROJECTS;
    exportReport(rows, `${name.toLowerCase().replace(/\s+/g, "-")}.csv`);
    setNote(`${name} downloaded.`);
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Billing Reports</h1>
          <p>Analyze invoicing, collections, outstanding balances, overdue payments and project-wise financial performance.</p>
        </div>
        <div className="row-actions">
          <span className="chip">Live</span>
          <button type="button" className="ghost" onClick={() => { setSpan("Monthly"); setWindowMonths("12 Months"); setNote("Showing live billing."); }}>Filter</button>
          <button type="button" className="ghost" onClick={() => openReport("Billing Report")}>Export Report</button>
        </div>
      </header>
      {note ? <p className="banner">{note}</p> : null}
      <section className="stat-grid five">
        <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="doc" /></span><div><p>Total Invoiced</p><strong>{inr(money.invoiced)}</strong></div></div></article>
        <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="card" /></span><div><p>Total Collected</p><strong>{inr(money.collected)}</strong></div></div></article>
        <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="rupee" /></span><div><p>Outstanding Balance</p><strong>{inr(money.outstanding)}</strong></div></div></article>
        <article className="stat tint-red"><div className="stat-top"><span className="stat-icon red"><Icon name="bell" /></span><div><p>Overdue Amount</p><strong>{inr(money.overdue)}</strong></div></div></article>
        <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="chart" /></span><div><p>Collection Rate</p><strong>{money.rate}%</strong></div></div></article>
      </section>
      <div className="section-tabs">{TABS.map((item) => <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>

      {tab === "Overview" || tab === "Invoice Analysis" || tab === "Collection Analysis" || tab === "Outstanding & Overdue" ? (
        <div className="boq-charts three">
          {tab !== "Outstanding & Overdue" ? (
            <article className="card">
              <div className="table-tools"><h3>Revenue vs Collection Trend</h3><select aria-label="Trend period" value={span} onChange={(event) => setSpan(event.target.value)}><option>Monthly</option><option>Quarterly</option></select></div>
              <ReportBars points={points} max={span === "Quarterly" ? 40000000 : 10000000} bars={[{ key: "invoiced", name: "Invoiced", color: "#3b82f6" }, { key: "collected", name: "Collected", color: "#22c55e" }]} />
            </article>
          ) : null}
          {tab !== "Collection Analysis" && tab !== "Outstanding & Overdue" ? (
            <article className="card boq-card">
              <h3>Invoice Status</h3>
              <ShareDonut centerValue={String(invoices.length)} centerLabel="Total Invoices" total={Math.max(invoices.length, 1)} slices={[
                { key: "paid", label: "Paid", value: invoices.filter((item) => item.status === "Paid").length, color: "#22c55e" },
                { key: "partial", label: "Partially Paid", value: invoices.filter((item) => item.status === "Partially Paid").length, color: "#86efac" },
                { key: "pending", label: "Pending", value: invoices.filter((item) => item.status === "Pending").length, color: "#f59e0b" },
                { key: "overdue", label: "Overdue", value: invoices.filter((item) => item.status === "Overdue").length, color: "#ef4444" },
              ]} />
            </article>
          ) : null}
          {tab !== "Invoice Analysis" ? (
            <article className="card">
              <div className="table-tools"><h3>Outstanding Balance Trend</h3><select aria-label="Balance window" value={windowMonths} onChange={(event) => setWindowMonths(event.target.value)}><option>12 Months</option><option>6 Months</option></select></div>
              <ReportLine points={balance} />
            </article>
          ) : null}
        </div>
      ) : null}

      {tab === "Overview" || tab === "Project Wise" || tab === "Client Wise" ? (
        <div className="boq-charts three">
          {tab !== "Client Wise" ? (
            <article className="card table-scroll">
              <h3>Project-wise Billing Performance</h3>
              <table className="dense"><thead><tr><th>Project Name</th><th>Invoiced</th><th>Collected</th><th>Outstanding</th><th>Collection Rate</th></tr></thead>
                <tbody>{projectRows.map((item) => <tr key={item.name}><td>{item.name}</td><td>{inr(item.invoiced)}</td><td className="got">{inr(item.collected)}</td><td className="qty-late">{inr(item.outstanding)}</td><td><span className="meter"><i className="green" style={{ width: `${item.rate}%` }} /></span> {item.rate}%</td></tr>)}</tbody>
              </table>
            </article>
          ) : null}
          {tab !== "Project Wise" ? (
            <article className="card table-scroll">
              <div className="table-tools"><h3>Top Clients by Billing</h3><button type="button" className="ghost" onClick={() => setTab("Client Wise")}>View All</button></div>
              <table className="dense"><thead><tr><th>Client Name</th><th>Invoiced</th><th>Collected</th><th>Outstanding</th></tr></thead>
                <tbody>{clientRows.map((item) => <tr key={item.name}><td>{item.name}</td><td>{inr(item.invoiced)}</td><td className="got">{inr(item.collected)}</td><td className="qty-late">{inr(item.outstanding)}</td></tr>)}</tbody>
              </table>
            </article>
          ) : null}
          {tab === "Overview" ? (
            <article className="card">
              <h3>Quick Reports</h3>
              <ul className="plain-list">{quickReports.map((item) => <li key={item.name}><button type="button" className="ghost" onClick={() => openReport(item.name)}>{item.name}</button><span>{item.detail}</span></li>)}</ul>
            </article>
          ) : null}
        </div>
      ) : null}

      {tab === "Overview" || tab === "Invoice Analysis" || tab === "Financial Summary" || tab === "Collection Analysis" ? (
        <div className="boq-charts three">
          {tab !== "Financial Summary" && tab !== "Collection Analysis" ? (
            <article className="card table-scroll">
              <div className="table-tools"><h3>Recent Invoices</h3><button type="button" className="ghost" onClick={() => setTab("Invoice Analysis")}>View All</button></div>
              <table className="dense"><thead><tr><th>Invoice No.</th><th>Client</th><th>Project</th><th>Amount (₹)</th><th>Status</th><th>Due Date</th></tr></thead>
                <tbody>{invoices.map((item) => <tr key={item.id || item.code}><td>{item.code}</td><td>{item.client}</td><td>{item.project}</td><td>{Number(item.amount || 0).toLocaleString("en-IN")}</td><td><span className={invoiceStatus(item.status)}>{item.status}</span></td><td>{prettyDate(item.due)}</td></tr>)}</tbody>
              </table>
            </article>
          ) : null}
          {tab !== "Invoice Analysis" ? (
            <article className="card boq-card">
              <h3>Payment Collection Summary</h3>
              <ShareDonut centerValue={`${money.rate}%`} centerLabel="Collected" total={Math.max(money.collected + money.outstanding + money.overdue, 1)} slices={[
                { key: "collected", label: "Collected", value: money.collected, color: "#22c55e" },
                { key: "pending", label: "Pending", value: money.outstanding, color: "#f59e0b" },
                { key: "overdue", label: "Overdue", value: money.overdue, color: "#ef4444" },
              ]} />
              <p>Collection rate</p>
              <span className="meter wide"><i style={{ width: `${money.rate}%` }} /></span> {money.rate}%
            </article>
          ) : null}
          {tab !== "Collection Analysis" ? (
            <article className="card">
              <h3>Financial Summary</h3>
              <dl className="facts">
                <div><dt>Total Invoiced</dt><dd>{inr(money.invoiced)}</dd></div>
                <div><dt>Total Collected</dt><dd>{inr(money.collected)}</dd></div>
                <div><dt>Outstanding</dt><dd>{inr(money.outstanding)}</dd></div>
                <div><dt>Overdue</dt><dd>{inr(money.overdue)}</dd></div>
                <div><dt>Collection Rate</dt><dd>{money.rate}%</dd></div>
              </dl>
            </article>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

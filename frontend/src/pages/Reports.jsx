import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ReportGrowth, ShareDonut, TenantGrowth } from "../components/Charts";
import { Icon } from "../components/Logo";
import { PLAN_LABEL, SUB_STATUS, inr, metrics, monthlyHubSeries, subscriptionStatus } from "../data/platform";
import { usePlatform } from "../platform";

const PLAN_COLORS = { enterprise: "#2563eb", professional: "#38bdf8", starter: "#93c5fd", custom: "#1e3a8a" };
const MARKS = ["#2563eb", "#7c3aed", "#16a34a", "#d97706", "#0891b2"];
const TABS = [
  ["overview", "Overview"],
  ["revenue", "Revenue"],
  ["tenants", "Tenants"],
  ["subscriptions", "Subscriptions"],
  ["usage", "Usage & Growth"],
  ["users", "User Analytics"],
  ["financial", "Financial Reports"],
];

function download(filename, header, lines) {
  const csv = [header, ...lines].map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const { state } = usePlatform();
  const stats = metrics(state);
  const [section, setSection] = useState("overview");
  const [range, setRange] = useState("year");
  const revenue = (state.invoices || []).filter((invoice) => invoice.status === "paid").reduce((sum, invoice) => sum + invoice.amount, 0);
  const users = stats.users;
  const series = monthlyHubSeries(state, range === "quarter" ? 3 : 12);
  const growth = series;
  const tenantGrowth = series;
  const planSlices = ["enterprise", "professional", "starter", "custom"].map((key) => ({
    key,
    label: PLAN_LABEL[key],
    color: PLAN_COLORS[key],
    value: (state.invoices || []).filter((invoice) => invoice.status === "paid" && invoice.plan === key).reduce((sum, invoice) => sum + invoice.amount, 0),
    detail: inr((state.invoices || []).filter((invoice) => invoice.status === "paid" && invoice.plan === key).reduce((sum, invoice) => sum + invoice.amount, 0)),
  }));
  const roleCounts = useMemo(() => {
    const counts = {};
    (state.directoryUsers || []).forEach((user) => {
      counts[user.role] = (counts[user.role] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [state.directoryUsers]);
  const subSlices = Object.keys(SUB_STATUS).map((key) => ({
    key,
    label: SUB_STATUS[key],
    value: state.tenants.filter((tenant) => subscriptionStatus(tenant) === key).length,
    color: { active: "#22c55e", trial: "#3b82f6", past_due: "#f59e0b", cancelled: "#ef4444" }[key],
  }));

  function exportReport() {
    download("report.csv", ["Tenant", "Plan", "Revenue YTD", "Projects", "Users"], (state.tenants || []).map((tenant) => [tenant.name, PLAN_LABEL[tenant.plan], tenant.amount || tenant.monthlyFee || 0, (tenant.projectList || []).length, tenant.users || 0]));
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Reports & Analytics</h1>
          <p>Platform insights, tenant growth, revenue, usage and business analytics</p>
        </div>
        <div className="row-actions">
          <span className="chip">Live</span>
          <button type="button" className="primary" onClick={exportReport}>↓ Export Report</button>
        </div>
      </header>

      <div className="section-tabs">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" className={section === id ? "on" : ""} onClick={() => setSection(id)}>{label}</button>
        ))}
      </div>

      {section === "overview" || section === "tenants" ? (
        <section className="stat-grid five">
          <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="building" /></span><div><p>Total Tenants</p><strong>{stats.total}</strong></div></div></article>
          <article className="stat tint-green"><div className="stat-top"><span className="stat-icon green"><Icon name="rupee" /></span><div><p>Total Revenue (YTD)</p><strong>{inr(revenue)}</strong></div></div></article>
          <article className="stat tint-purple"><div className="stat-top"><span className="stat-icon purple"><Icon name="users" /></span><div><p>Total Users</p><strong>{users.toLocaleString("en-IN")}</strong></div></div></article>
          <article className="stat tint-orange"><div className="stat-top"><span className="stat-icon orange"><Icon name="box" /></span><div><p>Total Projects</p><strong>{stats.projects}</strong></div></div></article>
          <article className="stat tint-blue"><div className="stat-top"><span className="stat-icon blue"><Icon name="chart" /></span><div><p>Active subscriptions</p><strong>{stats.subscriptions}</strong></div></div></article>
        </section>
      ) : null}

      {section === "overview" || section === "revenue" || section === "usage" ? (
        <section className="split">
          <article className="card">
            <header className="card-head">
              <h2>Revenue & Subscription Growth</h2>
              <select aria-label="Growth period" value={range} onChange={(event) => setRange(event.target.value)}>
                <option value="year">This Year</option>
                <option value="quarter">Last quarter</option>
              </select>
            </header>
            <ReportGrowth points={growth} />
          </article>
          <article className="card">
            <header className="card-head"><h2>Tenant Growth</h2><span className="chip">This Year</span></header>
            <TenantGrowth points={tenantGrowth} />
          </article>
        </section>
      ) : null}

      {section === "overview" || section === "revenue" || section === "tenants" ? (
        <section className="triple">
          <article className="card">
            <header className="card-head"><h2>Revenue by Plan</h2><span className="chip">This Year</span></header>
            <ShareDonut slices={planSlices} total={revenue} centerValue={`₹${(revenue / 10000000).toFixed(2)}Cr`} centerLabel="Total Revenue" legend="money" />
          </article>
          <article className="card">
            <header className="card-head"><h2>Industry-wise Tenants</h2><span className="chip">This Year</span></header>
            <div className="hbars">
              {Object.entries((state.tenants || []).reduce((acc, tenant) => {
                const label = tenant.industry || "Unspecified";
                acc[label] = (acc[label] || 0) + 1;
                return acc;
              }, {})).map(([label, value], index) => (
                <div className="hbar" key={label}>
                  <span>{label}</span>
                  <div><i style={{ width: `${stats.total ? (value / stats.total) * 100 : 0}%`, background: MARKS[index % MARKS.length] }} /></div>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </article>
          <article className="card">
            <header className="card-head"><h2>Platform Usage</h2><span className="chip">This Year</span></header>
            <div className="usage-grid">
              <article><span className="stat-icon blue"><Icon name="cloud" /></span><div><p>API Calls</p><strong>{(state.tenants || []).reduce((sum, item) => sum + Number(item.apiCalls || 0), 0).toLocaleString("en-IN")}</strong></div></article>
              <article><span className="stat-icon green"><Icon name="box" /></span><div><p>Active Projects</p><strong>{(state.workProjects || []).length}</strong></div></article>
              <article><span className="stat-icon purple"><Icon name="database" /></span><div><p>Storage Usage</p><strong>{(state.tenants || []).reduce((sum, item) => sum + Number(item.usageStorageGb || 0), 0)} GB</strong></div></article>
              <article><span className="stat-icon orange"><Icon name="gear" /></span><div><p>Background Jobs</p><strong>0</strong></div></article>
            </div>
          </article>
        </section>
      ) : null}

      {section === "subscriptions" ? (
        <section className="split">
          <article className="card">
            <header className="card-head"><h2>Subscription status</h2></header>
            <ShareDonut slices={subSlices} total={stats.total} centerLabel="Tenants" />
          </article>
          <article className="card">
            <header className="card-head"><h2>Plans in use</h2></header>
            <div className="table-scroll">
              <table className="dense">
                <thead><tr><th>Plan</th><th>Tenants</th><th>Monthly price</th></tr></thead>
                <tbody>
                  {state.plans.map((plan) => (
                    <tr key={plan.id}>
                      <td>{plan.name}</td>
                      <td>{state.tenants.filter((tenant) => tenant.plan === plan.id).length}</td>
                      <td>{inr(plan.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </section>
      ) : null}

      {section === "users" ? (
        <article className="card">
          <header className="card-head"><h2>Users by role</h2><span>{users.toLocaleString("en-IN")} users</span></header>
          <div className="table-scroll">
            <table className="dense">
              <thead><tr><th>Role</th><th>Users</th><th>Share</th></tr></thead>
              <tbody>
                {roleCounts.map(([role, count]) => (
                  <tr key={role}><td>{role}</td><td>{count.toLocaleString("en-IN")}</td><td>{users ? Math.round((count / users) * 100) : 0}%</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ) : null}

      {section === "financial" ? (
        <article className="card">
          <header className="card-head">
            <h2>Invoice ledger</h2>
            <button type="button" className="ghost" onClick={() => download("financial-report.csv", ["Invoice", "Tenant", "Plan", "Amount", "Status"], (state.invoices || []).map((invoice) => [invoice.number, invoice.tenant, invoice.plan, invoice.amount, invoice.status]))}>↓ Export invoices</button>
          </header>
          <div className="mini-stats">
            <article><span>Paid revenue</span><strong>{inr(revenue)}</strong></article>
            <article><span>Outstanding</span><strong>{inr((state.invoices || []).filter((invoice) => invoice.status === "pending" || invoice.status === "overdue").reduce((sum, invoice) => sum + invoice.amount, 0))}</strong></article>
            <article><span>Invoices</span><strong>{(state.invoices || []).length}</strong></article>
          </div>
        </article>
      ) : null}

      {section === "overview" || section === "revenue" || section === "tenants" ? (
        <section className="split">
          <article className="card">
            <header className="card-head"><h2>Top 5 Tenants by Revenue</h2><span className="chip">This Year</span></header>
            <div className="table-scroll">
              <table className="dense">
                <thead>
                  <tr><th>#</th><th>Tenant Name</th><th>Plan</th><th>Revenue (YTD)</th><th>Growth</th><th>Projects</th><th>Users</th></tr>
                </thead>
                <tbody>
                  {[...(state.tenants || [])].sort((a, b) => Number(b.amount || b.monthlyFee || 0) - Number(a.amount || a.monthlyFee || 0)).slice(0, 5).map((tenant, index) => (
                    <tr key={tenant.id || tenant.name}>
                      <td>{index + 1}</td>
                      <td><span className="name-cell"><i className="mark" style={{ background: MARKS[index] }}>{tenant.name.slice(0, 1)}</i>{tenant.name}</span></td>
                      <td><span className={`plan-pill plan-${tenant.plan}`}>{PLAN_LABEL[tenant.plan]}</span></td>
                      <td>{inr(tenant.amount || tenant.monthlyFee || 0)}</td>
                      <td>—</td>
                      <td>{(tenant.projectList || []).length}</td>
                      <td>{tenant.users || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
          <article className="card">
            <header className="card-head"><h2>Recent Activities</h2><Link to="/audit">View All</Link></header>
            <ul className="activity">
              {(state.activities || []).slice(0, 8).map((item) => (
                <li key={item.id || item.title}>
                  <span className="act">•</span>
                  <div><strong>{item.title || item.action}</strong><p>{item.detail || item.target}</p></div>
                  <time>{item.time}</time>
                </li>
              ))}
            </ul>
          </article>
        </section>
      ) : null}
    </section>
  );
}

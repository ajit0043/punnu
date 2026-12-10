import { useState } from "react";
import { Link } from "react-router-dom";
import { GrowthChart, RevenueChart, StatusDonut } from "../components/Charts";
import { Icon } from "../components/Logo";
import { inr, metrics, monthlyHubSeries, prettyDate, recentTenants, PLAN_LABEL } from "../data/platform";
import { useAuth } from "../auth";
import { usePlatform } from "../platform";

function Spark() {
  return (
    <svg viewBox="0 0 84 36" className="spark" aria-hidden="true">
      <polyline points="0,30 84,30" />
    </svg>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { state } = usePlatform();
  const [range, setRange] = useState("year");
  const stats = metrics(state);
  const name = `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.email || "there";
  const series = monthlyHubSeries(state, range === "quarter" ? 3 : 12);
  const growth = series;
  const revenue = series;
  const slices = [
    { key: "active", label: "Active", value: stats.active },
    { key: "trial", label: "Trial", value: stats.trial },
    { key: "suspended", label: "Suspended", value: stats.suspended },
    { key: "expired", label: "Expired", value: stats.expired },
  ];

  return (
    <div className="dashboard">
      <div className="welcome-row">
        <div>
          <h1>Welcome Back, {name} <span aria-hidden="true">👋</span></h1>
          <p>Super Admin Dashboard – Complete overview of your SaaS platform</p>
        </div>
        <label className="range">
          <select value={range} onChange={(event) => setRange(event.target.value)} aria-label="Date range">
            <option value="year">This year</option>
            <option value="quarter">Last quarter</option>
          </select>
        </label>
      </div>

      <section className="stat-grid">
        <article className="stat">
          <div className="stat-top">
            <span className="stat-icon blue"><Icon name="building" /></span>
            <div>
              <p>Total Tenants</p>
              <strong>{stats.total}</strong>
            </div>
            <Spark />
          </div>
          <footer>
            <span>{stats.active} Active</span>
            <span>{stats.trial} Trial</span>
            <span>{stats.suspended} Suspended</span>
            <span>{stats.expired} Expired</span>
          </footer>
        </article>
        <article className="stat">
          <div className="stat-top">
            <span className="stat-icon green"><Icon name="card" /></span>
            <div>
              <p>Active Subscriptions</p>
              <strong>{stats.subscriptions}</strong>
            </div>
            <Spark />
          </div>
          <footer>
            <span>{stats.enterprise} Enterprise</span>
            <span>{stats.professional} Professional</span>
            <span>{stats.starter} Starter</span>
            {stats.custom ? <span>{stats.custom} Custom</span> : null}
          </footer>
        </article>
        <article className="stat">
          <div className="stat-top">
            <span className="stat-icon purple"><Icon name="users" /></span>
            <div>
              <p>Platform Users</p>
              <strong>{stats.users.toLocaleString("en-IN")}</strong>
            </div>
            <Spark />
          </div>
          <footer>
            <span>{stats.tenantUsers.toLocaleString("en-IN")} Tenant Users</span>
            <span>{stats.admins} Admins</span>
            <span>{stats.others} Others</span>
          </footer>
        </article>
        <article className="stat">
          <div className="stat-top">
            <span className="stat-icon blue"><Icon name="rupee" /></span>
            <div>
              <p>Monthly Recurring Revenue</p>
              <strong>{inr(stats.mrr)}</strong>
            </div>
            <Spark />
          </div>
          <footer>
            <span>{inr(stats.arr)} Annual Run Rate</span>
          </footer>
        </article>
      </section>

      <section className="split">
        <article className="card">
          <header className="card-head">
            <h2>SaaS Growth Overview</h2>
            <span className="chip">{range === "quarter" ? "Last quarter" : "Last 12 Months"}</span>
          </header>
          <p className="axis-note">Tenants / Subscriptions · Revenue (₹ Lakhs)</p>
          <GrowthChart points={growth} />
        </article>
        <article className="card">
          <header className="card-head">
            <h2>Tenant Status Distribution</h2>
          </header>
          <StatusDonut slices={slices} total={stats.total} />
        </article>
      </section>

      <section className="split">
        <article className="card">
          <header className="card-head">
            <h2>Recent Tenant Registrations</h2>
            <Link to="/tenants">View All</Link>
          </header>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Tenant Name</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th>Registered On</th>
                  <th>Admin User</th>
                </tr>
              </thead>
              <tbody>
                {recentTenants(state).length ? recentTenants(state).map((tenant, index) => (
                  <tr key={tenant.id}>
                    <td>{index + 1}</td>
                    <td>{tenant.name}</td>
                    <td>{PLAN_LABEL[tenant.plan]}</td>
                    <td><span className={`status status-${tenant.status}`}>{tenant.status[0].toUpperCase() + tenant.status.slice(1)}</span></td>
                    <td>{prettyDate(tenant.registered)}</td>
                    <td>{tenant.adminEmail}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={6} className="muted">No tenants yet. Add the first company from Tenant Management.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
        <article className="card">
          <header className="card-head">
            <h2>Platform Health</h2>
            <Link to="/settings">View Details</Link>
          </header>
          <div className="health-grid">
            <div className="health tone-blue">
              <span><Icon name="cloud" /></span>
              <div>
                <p>API Services</p>
                <strong>Live</strong>
                <small>{stats.total} tenants</small>
              </div>
              <i />
            </div>
            <div className="health tone-green">
              <span><Icon name="database" /></span>
              <div>
                <p>Database</p>
                <strong>Connected</strong>
                <small>{stats.users} users</small>
              </div>
              <i />
            </div>
            <div className="health tone-orange">
              <span><Icon name="box" /></span>
              <div>
                <p>Storage Usage</p>
                <strong>{(state.tenants || []).reduce((sum, item) => sum + Number(item.usageStorageGb || 0), 0)} GB</strong>
                <small>Tenant storage</small>
              </div>
            </div>
            <div className="health tone-slate">
              <span><Icon name="gear" /></span>
              <div>
                <p>Background Jobs</p>
                <strong>Idle</strong>
                <small>No queued jobs</small>
              </div>
              <i />
            </div>
          </div>
        </article>
      </section>

      <section className="split">
        <article className="card">
          <header className="card-head">
            <h2>Monthly Revenue Trend</h2>
            <span className="chip">This Year</span>
          </header>
          <RevenueChart points={revenue} />
        </article>
        <article className="card">
          <header className="card-head">
            <h2>Recent Platform Activities</h2>
            <Link to="/audit">View All</Link>
          </header>
          <ul className="activity">
            {(state.activities || []).slice(0, 5).map((item) => (
              <li key={item.id}>
                <span className={`act tone-${item.tone}`}>•</span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.detail}</p>
                </div>
                <time>{item.time}</time>
              </li>
            ))}
            {(state.activities || []).length ? null : <li className="muted">No activity yet.</li>}
          </ul>
        </article>
      </section>
    </div>
  );
}

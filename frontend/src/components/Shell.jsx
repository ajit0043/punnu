import { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { allows, permissionForPath, sessionRole } from "../data/access";
import { PLAN_LABEL } from "../data/platform";
import { usePlatform } from "../platform";
import { Icon, Logo } from "./Logo";

const links = [
  { to: "/", label: "Dashboard", icon: "home", end: true, key: "dashboard" },
  { to: "/tenants", label: "Tenant Management", icon: "building", key: "tenants" },
  { to: "/plans", label: "Plans & Subscriptions", icon: "layers", key: "plans" },
  { to: "/users", label: "Users & Access", icon: "users", key: "users" },
  { to: "/billing", label: "Billing & Revenue", icon: "rupee", key: "platformBilling" },
  { to: "/reports", label: "Reports & Analytics", icon: "chart", key: "reports" },
  { to: "/notifications", label: "Notifications", icon: "bell", badge: true, key: "notifications" },
  { to: "/settings", label: "Platform Settings", icon: "gear", key: "settings" },
  { to: "/audit", label: "Audit Logs", icon: "doc", key: "audit" },
  { to: "/support", label: "Support & Issues", icon: "headset", key: "support" },
];

export default function Shell({ children }) {
  const { user, logout } = useAuth();
  const { state, setViewingTenant } = usePlatform();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem("hub-theme") === "dark");
  const [query, setQuery] = useState("");
  const unread = [...new Map([...(state.notifications || []), ...(state.inbox || [])].map((item) => [item.id, item])).values()].filter((item) => item.unread).length;
  const name = `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.email || "Account";
  const role = sessionRole(user, state.access);
  const visibleLinks = links.filter((link) => allows(state.access?.matrix, role, link.key));

  useEffect(() => {
    setOpen(false);
    setQuery("");
  }, [location.pathname]);

  useEffect(() => {
    const key = permissionForPath(location.pathname);
    if (!key || allows(state.access?.matrix, role, key)) return;
    const next = links.find((link) => allows(state.access?.matrix, role, link.key))?.to || "/";
    if (next !== location.pathname) navigate(next, { replace: true });
  }, [location.pathname, navigate, role, state.access]);

  useEffect(() => {
    function onKey(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("hub-search")?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const tenants = allows(state.access?.matrix, role, "tenants") ? state.tenants
      .filter((tenant) => `${tenant.name} ${tenant.domain || ""} ${tenant.adminName || ""} ${tenant.adminEmail}`.toLowerCase().includes(q))
      .slice(0, 5)
      .map((tenant) => ({ id: tenant.id, kind: "Tenant", label: tenant.name, hint: PLAN_LABEL[tenant.plan], to: "/tenants" })) : [];
    const people = allows(state.access?.matrix, role, "users") ? state.people
      .filter((person) => `${person.name} ${person.email}`.toLowerCase().includes(q))
      .slice(0, 5)
      .map((person) => ({ id: person.id, kind: "User", label: person.name, hint: person.email, to: "/users" })) : [];
    const plans = allows(state.access?.matrix, role, "plans") ? (state.plans || [])
      .filter((plan) => plan.name.toLowerCase().includes(q))
      .map((plan) => ({ id: plan.id, kind: "Plan", label: plan.name, hint: "Subscription", to: "/plans" })) : [];
    return [...tenants, ...people, ...plans];
  }, [query, role, state.access, state.people, state.plans, state.tenants]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("hub-theme", next ? "dark" : "light");
  }

  return (
    <div className={open ? `hub nav-open${dark ? " dark" : ""}` : `hub${dark ? " dark" : ""}`}>
      <aside className="sidebar">
        <div className="side-brand">
          <Logo />
          <div>
            <strong>{state.settings?.platformName || "Project Hub"}</strong>
            <small>Super Admin Panel</small>
          </div>
        </div>
        <nav>
          {visibleLinks.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")}>
              <Icon name={link.icon} />
              <span>{link.label}</span>
              {link.badge && unread > 0 ? <em className="nav-badge">{unread}</em> : null}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className="version-card">
            <span>Platform Version</span>
            <strong>v1.0.0</strong>
            <p><i /> {(state.tenants || []).length ? "Live" : "Idle"}</p>
          </div>
          <small className="copy">© 2025 Project Hub<br />All rights reserved.</small>
        </div>
      </aside>
      <div className="hub-main">
        <header className="topbar">
          <button type="button" className="menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}>
            <svg viewBox="0 0 24 24" className="icon" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
          <div className="search">
            <Icon name="search" />
            <input
              id="hub-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={
                location.pathname === "/tenants" ? "Search tenants, domain, owner, plan..."
                  : location.pathname === "/plans" ? "Search tenants, plans, subscriptions..."
                    : location.pathname === "/users" ? "Search users, email, roles, tenants..."
                      : location.pathname === "/billing" ? "Search tenants, invoices, transactions..."
                        : location.pathname === "/reports" ? "Search reports, tenants, revenue, usage..."
                          : location.pathname === "/notifications" ? "Search notifications, tenants, type, or message..."
                            : location.pathname === "/settings" ? "Search settings, integrations, configuration..."
                              : location.pathname === "/audit" ? "Search users, actions, tenants, IP address..."
                                : location.pathname === "/support" ? "Search tickets, tenants, or keywords..."
                        : "Search tenants, users, subscriptions..."
              }
            />
            <kbd>⌘K</kbd>
            {results.length > 0 ? (
              <div className="search-results" role="listbox">
                {results.map((result) => (
                  <button
                    key={`${result.kind}-${result.id}`}
                    type="button"
                    onClick={() => {
                      navigate(result.to);
                      setQuery("");
                    }}
                  >
                    <em>{result.kind}</em>
                    <strong>{result.label}</strong>
                    <span>{result.hint}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {allows(state.access?.matrix, role, "notifications") ? (
            <button type="button" className="icon-btn bell" aria-label="Notifications" onClick={() => navigate("/notifications")}>
              <Icon name="bell" />
              {unread > 0 ? <em>{unread}</em> : null}
            </button>
          ) : null}
          <button type="button" className="icon-btn" aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} onClick={toggleTheme}>
            <Icon name={dark ? "moon" : "sun"} />
          </button>
          <div className="user-chip">
            <span className="avatar">{name.slice(0, 1)}</span>
            <span>
              <strong>{name}</strong>
              <small>{role}</small>
            </span>
          </div>
          <button type="button" className="text-out" onClick={logout}>Log out</button>
        </header>
        {state.viewingTenantId ? (
          <div className="impersonate">
            <span>Viewing <strong>{state.tenants.find((tenant) => tenant.id === state.viewingTenantId)?.name}</strong> as Super Admin</span>
            <button type="button" onClick={() => setViewingTenant(null)}>Exit</button>
          </div>
        ) : null}
        <div className="content">{children}</div>
      </div>
      <button type="button" className="scrim" aria-label="Close menu" onClick={() => setOpen(false)} />
    </div>
  );
}

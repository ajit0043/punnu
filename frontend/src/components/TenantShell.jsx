import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { allows, permissionForPath, sessionRole } from "../data/access";
import { workspaceLabel } from "../data/workspace";
import { usePlatform } from "../platform";
import { Icon, Logo } from "./Logo";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { to: "/workspace", label: "Dashboard", icon: "home", end: true, key: "dashboard" },
      { to: "/workspace/parties", label: "Parties", icon: "users", key: "parties" },
      { to: "/workspace/projects", label: "Projects", icon: "building", key: "projects" },
      { to: "/workspace/boq", label: "BOQ", icon: "box", key: "boq" },
      { to: "/workspace/purchase-quotes", label: "Purchase Quote", icon: "doc", key: "purchaseQuotes" },
      { to: "/workspace/sales-quotes", label: "Sales Quote", icon: "rupee", key: "salesQuotes" },
    ],
  },
  {
    label: "Delivery",
    items: [
      { to: "/workspace/planning", label: "Planning", icon: "layers", key: "planning" },
      { to: "/workspace/tasks", label: "Tasks", icon: "doc", key: "tasks" },
      { to: "/workspace/milestones", label: "Milestones", icon: "chart", key: "tasks" },
    ],
  },
  {
    label: "Finance",
    items: [
      { to: "/workspace/billing", label: "Billing", icon: "rupee", end: true, key: "billing" },
      { to: "/workspace/payments", label: "Payments", icon: "card", key: "billing" },
      { to: "/workspace/contracts", label: "Contracts", icon: "doc", key: "billing" },
      { to: "/workspace/expenses", label: "Expenses", icon: "rupee", key: "expenses" },
      { to: "/workspace/labour", label: "Labour", icon: "users", key: "labour" },
      { to: "/workspace/vendors", label: "Vendors", icon: "building", key: "expenses" },
    ],
  },
  {
    label: "People",
    items: [
      { to: "/workspace/team", label: "Team", icon: "users", key: "team" },
      { to: "/workspace/documents", label: "Documents", icon: "doc", key: "documents" },
      { to: "/workspace/reports", label: "Reports", icon: "chart", key: "reports" },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/workspace/settings", label: "Settings", icon: "gear", key: "settings" },
      { to: "/workspace/help", label: "Help", icon: "headset", key: "help" },
    ],
  },
];

const allLinks = NAV_GROUPS.flatMap((group) => group.items);

export default function TenantShell({ children }) {
  const { user, logout } = useAuth();
  const { state, setViewingTenant } = usePlatform();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const name = `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.email || "Account";
  const role = sessionRole(user, state.access);
  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((link) => allows(state.access?.matrix, role, link.key)),
  })).filter((group) => group.items.length);
  const tenantId = state.workspaceTenantId || state.viewingTenantId || state.tenants?.[0]?.id || "";
  const unread = [...new Map([...(state.notifications || []), ...(state.inbox || [])].map((item) => [item.id, item])).values()].filter((item) => item.unread).length;

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const key = permissionForPath(location.pathname);
    if (!key || allows(state.access?.matrix, role, key)) return;
    const next = allLinks.find((link) => allows(state.access?.matrix, role, link.key))?.to || "/workspace";
    if (next !== location.pathname) navigate(next, { replace: true });
  }, [location.pathname, navigate, role, state.access]);

  return (
    <div className={`${open ? "hub tenant nav-open" : "hub tenant"}${state.orgProfile?.theme === "Dark" ? " dark" : ""}`}>
      <button type="button" className="scrim" aria-label="Close menu" onClick={() => setOpen(false)} />
      <aside className="sidebar">
        <div className="side-brand">
          <Logo size={28} />
          <div>
            <strong>{state.settings?.platformName || "Project Hub"}</strong>
            <small>{workspaceLabel((state.tenants || []).find((item) => item.id === tenantId)?.name) || "Workspace"}</small>
          </div>
        </div>
        <nav>
          {groups.map((group) => (
            <div key={group.label} className="nav-section">
              <p className="nav-label">{group.label}</p>
              {group.items.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")}>
                  <Icon name={link.icon} />
                  <span>{link.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <div className="hub-main">
        <header className="topbar">
          <button type="button" className="menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}>
            <svg viewBox="0 0 24 24" className="icon" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
          <div className="search">
            <Icon name="search" />
            <input placeholder="Search workspace" aria-label="Search the workspace" />
          </div>
          {allows(state.access?.matrix, role, "notifications") ? (
            <button type="button" className="icon-btn bell" aria-label="Notifications" onClick={() => navigate("/notifications")}>
              <Icon name="bell" />
              {unread ? <em>{unread}</em> : null}
            </button>
          ) : null}
          <button type="button" className="icon-btn" aria-label="Back to Super Admin" onClick={() => { setViewingTenant(null); navigate("/"); }}>
            <Icon name="layers" />
          </button>
          <button type="button" className="user-chip" onClick={() => navigate("/workspace/settings/account")}>
            <span className="avatar">{(state.account?.name || name).slice(0, 1)}</span>
            <span><strong>{state.account?.name || name}</strong><small>{role}</small></span>
          </button>
          <button type="button" className="text-out" onClick={logout}>Log out</button>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}

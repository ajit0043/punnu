export const ACCESS_ROLES = ["Super Admin", "Tenant Admin", "Project Manager", "Finance Manager", "HR Manager", "Team Member", "Viewer"];
export const TENANT_ROLES = ACCESS_ROLES.filter((role) => role !== "Super Admin");

export function workspaceRoles(access) {
  const extra = Object.keys(access?.matrix || {}).filter((role) => role !== "Super Admin" && !TENANT_ROLES.includes(role));
  return [...TENANT_ROLES, ...extra];
}

export const WORKSPACE_PERMS = [
  ["dashboard", "Dashboard"],
  ["parties", "Parties"],
  ["projects", "Projects"],
  ["boq", "BOQ & Procurement"],
  ["purchaseQuotes", "Purchase Quote"],
  ["salesQuotes", "Sales Quote"],
  ["planning", "Planning & Gantt"],
  ["tasks", "Tasks & Milestones"],
  ["billing", "Billing & Payments"],
  ["expenses", "Expenses & Vendors"],
  ["labour", "Labour Payments"],
  ["team", "Team & Resources"],
  ["documents", "Documents"],
  ["reports", "Reports"],
  ["settings", "Settings & Account"],
  ["help", "Help & Support"],
];

export const PLATFORM_PERMS = [
  ["tenants", "Tenant Management"],
  ["plans", "Plans & Subscriptions"],
  ["users", "Users & Access"],
  ["platformBilling", "Platform Billing"],
  ["notifications", "Notifications"],
  ["audit", "Audit Logs"],
  ["support", "Support"],
];

export const ACCESS_PERMS = [...WORKSPACE_PERMS, ...PLATFORM_PERMS];

const WORKSPACE_KEYS = WORKSPACE_PERMS.map(([key]) => key);
const ALL_KEYS = ACCESS_PERMS.map(([key]) => key);

function row(keys) {
  return Object.fromEntries(ALL_KEYS.map((key) => [key, keys.includes(key)]));
}

export const DEFAULT_MATRIX = {
  "Super Admin": row(ALL_KEYS),
  "Tenant Admin": row([...WORKSPACE_KEYS, "notifications"]),
  "Project Manager": row(["dashboard", "parties", "projects", "planning", "tasks", "boq", "purchaseQuotes", "salesQuotes", "documents", "team", "reports", "help"]),
  "Finance Manager": row(["dashboard", "parties", "billing", "expenses", "salesQuotes", "reports", "help"]),
  "HR Manager": row(["dashboard", "team", "labour", "documents", "help"]),
  "Team Member": row(["dashboard", "tasks", "documents", "help"]),
  Viewer: row(["dashboard", "parties", "projects", "reports", "help"]),
};

export function defaultAccess() {
  return {
    roleByEmail: {},
    matrix: Object.fromEntries(Object.entries(DEFAULT_MATRIX).map(([role, perms]) => [role, { ...perms }])),
  };
}

export function sessionRole(user, access) {
  if (user?.role === "admin" || user?.is_superuser) return "Super Admin";
  const saved = user?.email && access?.roleByEmail?.[user.email];
  if (saved && (DEFAULT_MATRIX[saved] || access?.matrix?.[saved])) return saved;
  if (user?.role === "manager") return "Project Manager";
  if (user?.role === "recruiter") return "Team Member";
  if (user?.role === "member") return "Viewer";
  return "Super Admin";
}

export function allows(matrix, role, key) {
  if (!key) return true;
  const value = matrix?.[role]?.[key];
  if (typeof value === "boolean") return value;
  return !!DEFAULT_MATRIX[role]?.[key];
}

export function permissionForPath(pathname) {
  if (pathname.startsWith("/workspace/help") || pathname.startsWith("/workspace/releases")) return "help";
  if (pathname.startsWith("/workspace/settings")) return "settings";
  if (pathname.startsWith("/workspace/parties")) return "parties";
  if (pathname.startsWith("/workspace/projects")) return "projects";
  if (pathname.startsWith("/workspace/planning") || pathname.startsWith("/workspace/gantt")) return "planning";
  if (pathname.startsWith("/workspace/tasks") || pathname.startsWith("/workspace/milestones")) return "tasks";
  if (pathname.startsWith("/workspace/boq")) return "boq";
  if (pathname.startsWith("/workspace/purchase-quotes")) return "purchaseQuotes";
  if (pathname.startsWith("/workspace/sales-quotes")) return "salesQuotes";
  if (pathname.startsWith("/workspace/billing") || pathname.startsWith("/workspace/payments") || pathname.startsWith("/workspace/contracts")) return "billing";
  if (pathname.startsWith("/workspace/expenses") || pathname.startsWith("/workspace/vendors")) return "expenses";
  if (pathname.startsWith("/workspace/labour")) return "labour";
  if (pathname.startsWith("/workspace/team")) return "team";
  if (pathname.startsWith("/workspace/documents")) return "documents";
  if (pathname.startsWith("/workspace/reports")) return "reports";
  if (pathname === "/workspace") return "dashboard";
  if (pathname.startsWith("/tenants")) return "tenants";
  if (pathname.startsWith("/plans")) return "plans";
  if (pathname.startsWith("/users")) return "users";
  if (pathname.startsWith("/billing")) return "platformBilling";
  if (pathname.startsWith("/reports")) return "reports";
  if (pathname.startsWith("/notifications")) return "notifications";
  if (pathname.startsWith("/settings")) return "settings";
  if (pathname.startsWith("/audit")) return "audit";
  if (pathname.startsWith("/support")) return "support";
  if (pathname === "/") return "dashboard";
  return "";
}

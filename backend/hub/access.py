"""Product roles shared by the web app and the API."""

WORKSPACE_KEYS = [
    "dashboard",
    "parties",
    "projects",
    "planning",
    "tasks",
    "boq",
    "purchaseQuotes",
    "salesQuotes",
    "billing",
    "expenses",
    "labour",
    "team",
    "documents",
    "reports",
    "settings",
    "help",
]
PLATFORM_KEYS = [
    "tenants",
    "plans",
    "users",
    "platformBilling",
    "notifications",
    "audit",
    "support",
]
ALL_KEYS = WORKSPACE_KEYS + PLATFORM_KEYS
ACCESS_ROLES = [
    "Super Admin",
    "Tenant Admin",
    "Project Manager",
    "Finance Manager",
    "HR Manager",
    "Team Member",
    "Viewer",
]


def _row(allowed):
    granted = set(allowed)
    return {key: key in granted for key in ALL_KEYS}


DEFAULT_MATRIX = {
    "Super Admin": _row(ALL_KEYS),
    "Tenant Admin": _row([*WORKSPACE_KEYS, "notifications"]),
    "Project Manager": _row(["dashboard", "parties", "projects", "planning", "tasks", "boq", "purchaseQuotes", "salesQuotes", "documents", "team", "reports", "help"]),
    "Finance Manager": _row(["dashboard", "parties", "billing", "expenses", "salesQuotes", "reports", "help"]),
    "HR Manager": _row(["dashboard", "team", "labour", "documents", "help"]),
    "Team Member": _row(["dashboard", "tasks", "documents", "help"]),
    "Viewer": _row(["dashboard", "parties", "projects", "reports", "help"]),
}

# Which permission a saved collection needs. None means any signed-in user.
KEY_PERMISSION = {
    "tenants": "tenants",
    "parties": "parties",
    "plans": "plans",
    "directoryUsers": "users",
    "accessRequests": "users",
    "people": "users",
    "directory": "users",
    "invoices": "platformBilling",
    "payments": "platformBilling",
    "inbox": "notifications",
    "notifications": "notifications",
    "tickets": "support",
    "ticketExtra": "support",
    "ticketEdits": "support",
    "settings": "settings",
    "health": "dashboard",
    "activities": "dashboard",
    "audit": "audit",
    "auditExtra": "audit",
    "workProjects": "projects",
    "planTasks": "planning",
    "workTasks": "tasks",
    "boqItems": "boq",
    "purchaseOrders": "boq",
    "purchaseQuotes": "boq",
    "salesQuotes": "boq",
    "clientInvoices": "billing",
    "clientPayments": "billing",
    "clientContracts": "billing",
    "workExpenses": "expenses",
    "vendorDirectory": "expenses",
    "vendorInvoices": "expenses",
    "labourWorkers": "labour",
    "teamMembers": "team",
    "projectDocuments": "documents",
    "reportProjects": "reports",
    "savedReports": "reports",
    "orgProfile": "settings",
    "account": "settings",
    "helpTickets": "help",
    "viewingTenantId": None,
    "workspaceTenantId": None,
}

# Written alongside a real change. Drop them when the role cannot edit that log,
# instead of rejecting the page the person is allowed to save.
SIDE_KEYS = {"audit", "auditExtra", "activities", "notifications"}


def allows(matrix, role, key):
    if not key:
        return True
    flags = (matrix or {}).get(role) or {}
    if key in flags and isinstance(flags[key], bool):
        return flags[key]
    return bool(DEFAULT_MATRIX.get(role, {}).get(key, False))


def product_role(user, access):
    auth_role = getattr(user, "role", "")
    if auth_role == "admin" or getattr(user, "is_superuser", False):
        return "Super Admin"
    saved = ((access or {}).get("roleByEmail") or {}).get(getattr(user, "email", ""))
    if saved in DEFAULT_MATRIX:
        return saved
    if auth_role == "manager":
        return "Project Manager"
    if auth_role == "recruiter":
        return "Team Member"
    if auth_role == "member":
        return "Viewer"
    return "Super Admin"


def access_change_allowed(user, role, matrix, current, incoming):
    current = current or {}
    incoming = incoming or {}
    old_roles = current.get("roleByEmail") or {}
    new_roles = incoming.get("roleByEmail") or {}
    if old_roles != new_roles:
        changed = {email for email in set(old_roles) | set(new_roles) if old_roles.get(email) != new_roles.get(email)}
        if changed - {user.email} and not allows(matrix, role, "users"):
            return False
        for email in changed:
            if new_roles.get(email) not in DEFAULT_MATRIX and new_roles.get(email) is not None:
                return False
    old_matrix = current.get("matrix") or {}
    new_matrix = incoming.get("matrix") or {}
    if old_matrix == new_matrix:
        return True
    if allows(matrix, role, "users"):
        return True
    if not allows(matrix, role, "settings"):
        return False
    roles = set(old_matrix) | set(new_matrix)
    for role_name in roles:
        old_flags = old_matrix.get(role_name) or {}
        new_flags = new_matrix.get(role_name) or {}
        for key in set(old_flags) | set(new_flags):
            if old_flags.get(key) != new_flags.get(key) and key in PLATFORM_KEYS:
                return False
    return True

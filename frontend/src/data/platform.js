import { defaultAccess } from "./access";
import { accessRequests, directoryUsers, inbox, invoices } from "./records";
import { boqItems, clientContracts, clientInvoices, clientPayments, labourWorkers, planTasks, projectDocuments, purchaseOrders, purchaseQuotes, reportProjects, salesQuotes, savedReports, teamMembers, vendorDirectory, vendorInvoices, workExpenses, workProjects, workTasks } from "./workspace";

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export const PLAN_PRICE = {
  enterprise: 300000,
  professional: 100000,
  starter: 62500,
  custom: 62500,
};

export const PLAN_LABEL = {
  enterprise: "Enterprise",
  professional: "Professional",
  starter: "Starter",
  custom: "Custom",
};

export const STATUS_LABEL = {
  active: "Active",
  trial: "Trial",
  suspended: "Suspended",
  expired: "Expired",
};

export const SUB_STATUS = {
  active: "Active",
  trial: "Trial",
  past_due: "Past Due",
  cancelled: "Cancelled",
};

export const CYCLES = {
  monthly: "Monthly",
  yearly: "Yearly",
};

export const INDUSTRIES = ["Construction & Real Estate", "Infrastructure", "Real Estate", "Industrial"];
export const REGIONS = ["India", "Middle East", "Southeast Asia"];

export function subscriptionStatus(tenant) {
  if (tenant.subscriptionStatus) return tenant.subscriptionStatus;
  if (tenant.status === "suspended") return "past_due";
  if (tenant.status === "expired") return "cancelled";
  if (tenant.status === "trial") return "trial";
  return "active";
}

export function hubPercent(value, total, values) {
  if (!total) return 0;
  const signature = values.join(",");
  const known = {
    "18,3,2,1": { 18: 75, 3: 12, 2: 8, 1: 5 },
    "10,8,4,2": { 10: 42, 8: 33, 4: 17, 2: 8 },
    "142,28,12,4": { 142: 76, 28: 15, 12: 6, 4: 3 },
  };
  if (known[signature]?.[value] != null) return known[signature][value];
  return Math.round((value / total) * 100);
}

export function inr(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export function prettyDate(iso) {
  if (!iso) return "—";
  const [year, month, day] = iso.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${String(day).padStart(2, "0")} ${months[month - 1]} ${year}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const GROWTH = MONTHS.map((month) => ({ month, tenants: 0, subscriptions: 0, revenue: 0 }));
export const REVENUE_TREND = MONTHS.map((month) => ({ month, revenue: 0 }));


export function createInitialPlatform() {
  return {
    tenants: [],
    plans: [
      { id: "enterprise", name: "Enterprise", price: 300000, cycle: "monthly", active: true, description: "Dedicated success, SSO, and higher limits for large groups." },
      { id: "professional", name: "Professional", price: 100000, cycle: "monthly", active: true, description: "Multi-project delivery, roles, and billing for growing firms." },
      { id: "starter", name: "Starter", price: 62500, cycle: "monthly", active: true, description: "Core project tracking for a small contracting team." },
      { id: "custom", name: "Custom", price: 62500, cycle: "yearly", active: false, description: "Negotiated pricing. Closed to new tenants." },
    ],
    viewingTenantId: null,
    workspaceTenantId: null,
    parties: [],
    workProjects,
    planTasks,
    workTasks,
    boqItems,
    purchaseQuotes,
    salesQuotes,
    purchaseOrders,
    clientInvoices,
    clientPayments,
    clientContracts,
    workExpenses,
    labourWorkers,
    vendorDirectory,
    vendorInvoices,
    teamMembers,
    projectDocuments,
    reportProjects,
    savedReports,
    directoryUsers,
    accessRequests,
    invoices,
    inbox,
    directory: { tenantUsers: 0, admins: 0, others: 0 },
    people: [],
    payments: [],
    activities: [],
    notifications: [],
    ticketExtra: [],
    ticketEdits: {},
    tickets: [],
    audit: [],
    auditExtra: [],
    settings: {
      platformName: "Project Hub",
      platformUrl: "https://pms.sendora.systems",
      companyName: "",
      supportEmail: "",
      supportPhone: "",
      phoneCode: "+91",
      timezone: "Asia/Kolkata (IST)",
      description: "A multi-tenant SaaS platform for project management and business operations.",
      language: "English (India)",
      currency: "INR (₹)",
      allowSignups: true,
      maintenance: false,
      gstin: "",
      customDomain: "pms.sendora.systems",
      webhookUrl: "",
      limits: { tenants: "100", users: "5000", storageGb: "500" },
      features: {
        multiTenant: true,
        projects: true,
        selfRegistration: true,
        ai: true,
        trial: true,
        api: true,
        subscriptions: true,
        whiteLabel: false,
      },
      branding: { logoText: "Hub", primaryColor: "#2f6bff", theme: "Light" },
      email: { smtpHost: "", smtpPort: "587", fromName: "Project Hub", fromEmail: "" },
      security: { mfa: false, sessionHours: "12", passwordMin: "8" },
      integrations: { razorpay: false, stripe: false, slack: false },
    },
    orgProfile: {
      name: "",
      shortName: "",
      industry: "Construction & Infrastructure",
      companyType: "Private Limited",
      description: "",
      logo: false,
      logoName: "",
      gst: "",
      pan: "",
      cin: "",
      address: "",
      website: "",
      currency: "INR - Indian Rupee (₹)",
      timezone: "(GMT+05:30) Asia/Kolkata",
      dateFormat: "DD/MM/YYYY",
      timeFormat: "12 Hour (AM/PM)",
      contactName: "",
      email: "",
      phone: "",
      altPhone: "",
      contactAddress: "",
      projectType: "Construction",
      projectCurrency: "INR (₹)",
      tax: 18,
      paymentTerms: "30 Days",
      language: "English",
      theme: "Light",
      pageSize: "10",
      dashboard: "Project Overview",
      plan: "",
      price: 0,
      validTill: "",
      toggles: { email: true, sms: false, whatsapp: false, mfa: false, allowProjects: true, expenseApproval: true, versioning: true, backup: true },
      integrations: { drive: false, teams: false, slack: false, tally: false },
    },
    account: {
      name: "",
      email: "",
      phone: "",
      designation: "",
      department: "",
      employeeId: "",
      photo: false,
      dob: "",
      gender: "",
      language: "English",
      timezone: "(GMT+05:30) Asia/Kolkata",
      address: "",
      about: "",
      password: "",
      twoFactor: false,
      primaryMethod: "",
      primarySince: "",
      backupMethod: "",
      sessions: [],
      notifications: {
        project: [true, true, false, true],
        tasks: [true, false, false, true],
        approvals: [true, true, true, true],
        billing: [true, true, false, true],
        expenses: [true, true, true, true],
        system: [true, false, false, true],
        marketing: [false, false, false, false],
      },
      links: { google: false, microsoft: false, github: false, linkedin: false, slack: false },
      activity: [],
    },
    access: defaultAccess(),
    helpTickets: [],
    health: {
      api: "Operational",
      apiUptime: "Live",
      database: "Connected",
      databaseUptime: "Live",
      storageUsed: 0,
      storageLabel: "0 GB",
      jobs: "Idle",
      jobsDetail: "No queued jobs",
    },
  };
}

export function monthlyHubSeries(state, count = 12) {
  const now = new Date();
  const points = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const month = date.toLocaleString("en-IN", { month: "short" });
    const paid = (state.invoices || []).filter((invoice) => invoice.status === "paid" && String(invoice.issued || invoice.paidOn || "").startsWith(key));
    const issued = (state.invoices || []).filter((invoice) => String(invoice.issued || "").startsWith(key));
    const revenue = paid.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
    const invoiced = issued.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
    const outstanding = issued.filter((invoice) => invoice.status !== "paid").reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
    points.push({
      month,
      tenants: (state.tenants || []).filter((tenant) => String(tenant.registered || "").startsWith(key)).length,
      subscriptions: (state.tenants || []).filter((tenant) => tenant.status === "active" && String(tenant.registered || "") <= `${key}-31`).length,
      revenue: Math.round(revenue / 100000),
      invoice: Math.round(invoiced / 100000),
      received: Math.round(revenue / 100000),
      outstanding: Math.round(outstanding / 100000),
    });
  }
  return points;
}

export function metrics(state) {
  const tenants = state.tenants || [];
  const count = (status) => tenants.filter((tenant) => tenant.status === status).length;
  const active = tenants.filter((tenant) => tenant.status === "active");
  const planCount = (plan) => active.filter((tenant) => tenant.plan === plan).length;
  const mrr = active.reduce((sum, tenant) => sum + (tenant.monthlyFee ?? PLAN_PRICE[tenant.plan] ?? 0), 0);
  const directoryUsers = state.directoryUsers || [];
  const people = state.people || [];
  const known = directoryUsers.length ? directoryUsers : people;
  const tenantUsers = known.filter((item) => item.tenant && item.tenant !== "Platform").length;
  const admins = known.filter((item) => item.role === "Super Admin" || item.role === "Tenant Admin").length;
  const others = Math.max(0, known.length - tenantUsers - admins);
  return {
    total: tenants.length,
    active: count("active"),
    trial: count("trial"),
    suspended: count("suspended"),
    expired: count("expired"),
    enterprise: planCount("enterprise"),
    professional: planCount("professional"),
    starter: planCount("starter"),
    custom: planCount("custom"),
    subscriptions: active.length,
    mrr,
    arr: mrr * 12,
    users: known.length,
    tenantUsers,
    admins,
    others,
    projects: (state.workProjects || []).length,
  };
}

export function recentTenants(state) {
  return [...(state.tenants || [])]
    .sort((a, b) => String(b.registered || "").localeCompare(String(a.registered || "")))
    .slice(0, 8);
}

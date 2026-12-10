export const workProjects = [];
export const planTasks = [];
export const workTasks = [];
export const boqItems = [];
export const purchaseQuotes = [];
export const salesQuotes = [];
export const purchaseOrders = [];
export const clientInvoices = [];
export const clientPayments = [];
export const clientContracts = [];
export const workExpenses = [];
export const labourWorkers = [];
export const vendorDirectory = [];
export const vendorInvoices = [];
export const teamMembers = [];
export const projectDocuments = [];
export const reportProjects = [];
export const savedReports = [];

export const PORTFOLIO = { value: 0, receipts: 0, expenses: 0 };
export const PROJECT_FINANCE = [
  { month: "Jan", value: 0, receipts: 0, expenses: 0 },
  { month: "Feb", value: 0, receipts: 0, expenses: 0 },
  { month: "Mar", value: 0, receipts: 0, expenses: 0 },
  { month: "Apr", value: 0, receipts: 0, expenses: 0 },
  { month: "May", value: 0, receipts: 0, expenses: 0 },
  { month: "Jun", value: 0, receipts: 0, expenses: 0 },
  { month: "Jul", value: 0, receipts: 0, expenses: 0 },
  { month: "Aug", value: 0, receipts: 0, expenses: 0 },
  { month: "Sep", value: 0, receipts: 0, expenses: 0 },
  { month: "Oct", value: 0, receipts: 0, expenses: 0 },
  { month: "Nov", value: 0, receipts: 0, expenses: 0 },
  { month: "Dec", value: 0, receipts: 0, expenses: 0 },
];
export const DEADLINES = [];
export const WORK_ACTIVITY = [];
export const PLAN_TEAM = [];
export const PLAN_COUNTS = { total: 0, completed: 0, progress: 0, pending: 0, overdue: 0, resources: 0 };
export const BOQ_MONEY = { received: 0, pending: 0, cost: 0 };
export const BOQ_CATEGORY_COST = [];
export const BOQ_MONTHS = [];
export const TOP_VENDORS = [];
export const materialRequests = [];
export const boqQuotes = [];
export const inventoryRows = [];
export const BILLING_MONEY = { invoiced: 0, received: 0, outstanding: 0, overdue: 0 };
export const PAYMENT_MONEY = { received: 0, pending: 0, overdue: 0 };
export const BILLING_MONTHS = [];
export const PAYMENT_MONTHS = [];
export const OUTSTANDING_CLIENTS = [];
export const TOP_PAY_CLIENTS = [];
export const billingMilestones = [];
export const billingContracts = [];
export const creditNotes = [];
export const CONTRACT_COUNTS = { total: 0, active: 0, expiring: 0, expired: 0, draft: 0, value: 0 };
export const CONTRACT_VALUE = [];
export const contractExpirations = [];
export const contractActivity = [];
export const contractTemplates = [];
export const REPORT_MONEY = { invoiced: 0, collected: 0, outstanding: 0, overdue: 0, rate: 0 };
export const REPORT_MONTHS = [];
export const REPORT_PROJECTS = [];
export const REPORT_CLIENTS = [];
export const REPORT_INVOICES = [];
export const quickReports = [];
export const paymentRefunds = [];
export const EXPENSE_MONEY = { total: 0, approved: 0, pending: 0, over: 0, budget: 0 };
export const EXPENSE_CATEGORIES = [];
export const EXPENSE_MONTHS = [];
export const EXPENSE_BUDGETS = [];
export const LABOUR_MONEY = { workers: 0, cost: 0, pending: 0, advance: 0, wage: 0 };
export const LABOUR_DAYS = { working: 0, manDays: 0, rate: 0 };
export const LABOUR_TYPES = [];
export const LABOUR_ATTENDANCE = [];
export const LABOUR_PAY = [];
export const LABOUR_MONTHS = [];
export const VENDOR_MONEY = { vendors: 0, invoices: 0, value: 0, outstanding: 0, paidMonth: 0 };
export const VENDOR_STATUS = [];
export const VENDOR_AGING = [];
export const VENDOR_TOP = [];
export const VENDOR_MONTHS = [];
export const TEAM_COUNTS = { total: 0, active: 0, onProject: 0, leave: 0, rate: 0 };
export const TEAM_DAYS = { working: 0, present: 0, rate: 0 };
export const TEAM_DEPARTMENTS = [];
export const TEAM_UTIL = [];
export const TEAM_ALLOC = [];
export const TEAM_ATTEND = [];
export const DOC_COUNTS = { total: 0, size: 0, pending: 0, expired: 0, shared: 0 };
export const DOC_TYPES = [];
export const DOC_STATUS = [];
export const DOC_PROJECTS = [];
export const DOC_MONTHS = [];
export const ANALYTICS_MONEY = { projects: 0, revenue: 0, expenses: 0, profit: 0, completion: 0 };
export const ANALYTICS_MONTHS = [];
export const ANALYTICS_STATUS = [];
export const ANALYTICS_EXPENSES = [];
export const ANALYTICS_RESOURCES = [];
export const ANALYTICS_TOP = [];
export const ANALYTICS_TASKS = [];

export function workspaceLabel(name) {
  return name || "Workspace";
}

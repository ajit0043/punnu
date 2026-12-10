import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { shortBoqName } from "../../data/boqName";
import { inr, prettyDate } from "../../data/platform";
import { usePlatform } from "../../platform";

const TYPES = {
  tasks: { collection: "workTasks", extra: [], list: "/workspace/tasks", label: "Tasks", title: (item) => item.name },
  boq: { collection: "boqItems", extra: [], list: "/workspace/boq", label: "BOQ", title: (item) => shortBoqName(item.name) },
  "purchase-quotes": { collection: "purchaseQuotes", extra: [], list: "/workspace/purchase-quotes", label: "Purchase Quote", title: (item) => item.code || item.name },
  "sales-quotes": { collection: "salesQuotes", extra: [], list: "/workspace/sales-quotes", label: "Sales Quote", title: (item) => item.code || item.name },
  billing: { collection: "clientInvoices", extra: [], list: "/workspace/billing", label: "Billing", title: (item) => item.code },
  payments: { collection: "clientPayments", extra: [], list: "/workspace/payments", label: "Payments", title: (item) => item.receipt || item.reference },
  contracts: { collection: "clientContracts", extra: [], list: "/workspace/contracts", label: "Contracts", title: (item) => item.name },
  expenses: { collection: "workExpenses", extra: [], list: "/workspace/expenses", label: "Expenses", title: (item) => item.description || item.code },
  labour: { collection: "labourWorkers", extra: [], list: "/workspace/labour", label: "Labour", title: (item) => item.name },
  vendors: { collection: "vendorInvoices", extra: ["vendorDirectory"], list: "/workspace/vendors", label: "Vendors", title: (item) => item.name || item.code },
  team: { collection: "teamMembers", extra: [], list: "/workspace/team", label: "Team", title: (item) => item.name },
  documents: { collection: "projectDocuments", extra: [], list: "/workspace/documents", label: "Documents", title: (item) => item.name },
  planning: { collection: "planTasks", extra: [], list: "/workspace/planning", label: "Planning", title: (item) => item.name },
};

const SKIP = new Set(["id", "ownerId", "added", "partyId", "projectId", "vendorId"]);

function format(key, value) {
  if (value == null || value === "") return "—";
  if (Array.isArray(value)) return value.length ? value.map((item) => (typeof item === "string" ? item : item.name || item.title || item.code)).filter(Boolean).join(", ") || "—" : "—";
  if (typeof value === "object") return value.name || value.title || "—";
  if (typeof value === "number" && /amount|value|rate|cost|salary|balance|paid|received|gst|credit|outstanding|total|wage|allocated|invoiceAmount/i.test(key)) return inr(value);
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) && /date|start|end|issued|due|joined|created|paid|modified/i.test(key)) return prettyDate(value);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

function label(key) {
  return key.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());
}

export default function RecordDetail() {
  const { id } = useParams();
  const kind = useLocation().pathname.split("/")[2];
  const navigate = useNavigate();
  const { state } = usePlatform();
  const config = TYPES[kind];
  if (!config) {
    return <section className="page"><p className="empty">Unknown record.</p></section>;
  }
  const pools = [config.collection, ...(config.extra || [])].flatMap((key) => state[key] || []);
  const item = pools.find((row) => row.id === id);
  if (!item) {
    return (
      <section className="page project-detail">
        <p className="empty">Record not found.</p>
        <Link to={config.list}>Back to {config.label}</Link>
      </section>
    );
  }
  const fields = Object.entries(item).filter(([key, value]) => !SKIP.has(key) && value !== undefined && typeof value !== "function");

  return (
    <section className="page project-detail">
      <header className="parties-bar">
        <div className="parties-title">
          <Link className="crumb" to={config.list}>{config.label}</Link>
          <h1>{config.title(item)}</h1>
          {item.status ? <span className="status status-planning">{item.status}</span> : null}
        </div>
        <div className="parties-tools">
          <button type="button" className="ghost compact" onClick={() => navigate(config.list)}>Back</button>
        </div>
      </header>
      {item.project || item.client || item.code ? (
        <p className="project-code">{[item.code, item.client, item.project, item.vendor].filter(Boolean).join(" · ")}</p>
      ) : null}
      <article className="card parties-card">
        <div className="detail-pad">
          <dl className="facts facts-grid">
            {fields.map(([key, value]) => (
              <div key={key} className={typeof value === "string" && value.length > 80 ? "span-2" : ""}>
                <dt>{label(key)}</dt>
                <dd>{format(key, value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </article>
    </section>
  );
}

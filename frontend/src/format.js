export function personName(person) {
  if (!person) return "Unassigned";
  const name = `${person.first_name || ""} ${person.last_name || ""}`.trim();
  return name || person.email || person.name || "Unassigned";
}

export function formatDate(value) {
  if (!value) return "—";
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatMoney(value) {
  if (value == null || value === "") return "";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function salaryRange(job) {
  if (!job.salary_min && !job.salary_max) return "—";
  if (job.salary_min && job.salary_max) return `${formatMoney(job.salary_min)} – ${formatMoney(job.salary_max)}`;
  if (job.salary_min) return `From ${formatMoney(job.salary_min)}`;
  return `Up to ${formatMoney(job.salary_max)}`;
}

export function isOverdue(task) {
  if (!task.due_date || task.status === "done") return false;
  return task.due_date < new Date().toISOString().slice(0, 10);
}

export function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

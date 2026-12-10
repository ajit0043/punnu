import { labelOf } from "../constants";

export function Pill({ value, options }) {
  return <span className={`pill pill-${value || "none"}`}>{labelOf(options, value)}</span>;
}

export function PageHeader({ eyebrow, title, subtitle, action }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {subtitle ? <p className="subtitle">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Banner({ children }) {
  if (!children) return null;
  return (
    <div className="banner" role="alert">
      {children}
    </div>
  );
}

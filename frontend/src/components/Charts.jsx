import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GROWTH, REVENUE_TREND, hubPercent } from "../data/platform";

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e6edf5",
  fontSize: 13,
};

export function GrowthChart({ points = GROWTH }) {
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={points} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis yAxisId="left" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} width={32} allowDecimals={false} />
          <YAxis yAxisId="right" orientation="right" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} width={36} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 13 }} />
          <Bar yAxisId="right" dataKey="revenue" name="Monthly Revenue (₹ in Lakhs)" fill="#22c55e" radius={[4, 4, 0, 0]} barSize={16} />
          <Line yAxisId="left" type="monotone" dataKey="tenants" name="Tenants" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
          <Line yAxisId="left" type="monotone" dataKey="subscriptions" name="Active Subscriptions" stroke="#14b8a6" strokeWidth={2.5} dot={{ r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RevenueChart({ points = REVENUE_TREND }) {
  return (
    <div className="chart-box short">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(value) => `${value}L`} tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} width={36} allowDecimals={false} />
          <Tooltip formatter={(value) => [`₹${value}L`, "Revenue"]} contentStyle={tooltipStyle} />
          <Bar dataKey="revenue" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function share(value, total, slices) {
  return hubPercent(value, total, slices.map((slice) => slice.value));
}

const SLICE_COLORS = {
  active: "#22c55e",
  trial: "#3b82f6",
  suspended: "#f59e0b",
  expired: "#ef4444",
};

export function ProjectFinance({ points }) {
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(value) => `${Number(value).toFixed(1)}Cr`} tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} width={48} />
          <Tooltip formatter={(value, name) => [`${value} Cr`, name]} contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="value" name="Project Value" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={10} />
          <Bar dataKey="receipts" name="Client Receipts" fill="#22c55e" radius={[4, 4, 0, 0]} barSize={10} />
          <Bar dataKey="expenses" name="Total Expenses" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={10} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BillingTrend({ points }) {
  return (
    <div className="chart-box short">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} width={32} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="received" name="Payment Received" fill="#22c55e" radius={[4, 4, 0, 0]} barSize={8} />
          <Bar dataKey="outstanding" name="Outstanding" fill="#fb923c" radius={[4, 4, 0, 0]} barSize={8} />
          <Line dataKey="invoice" name="Invoice Amount" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ReportGrowth({ points }) {
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis yAxisId="left" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} width={28} allowDecimals={false} />
          <YAxis yAxisId="right" orientation="right" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} width={28} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar yAxisId="left" dataKey="revenue" name="Revenue (₹ in Lakhs)" fill="#fb923c" radius={[4, 4, 0, 0]} barSize={14} />
          <Line yAxisId="right" dataKey="subscriptions" name="Active Subscriptions" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 3 }} />
          <Line yAxisId="right" dataKey="tenants" name="New Tenants" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TenantGrowth({ points }) {
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} width={28} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="tenants" name="New Tenants" fill="#60a5fa" radius={[4, 4, 0, 0]} barSize={10} />
          <Bar dataKey="subscriptions" name="Active Tenants" fill="#22c55e" radius={[4, 4, 0, 0]} barSize={10} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ShareDonut({ slices, total, centerLabel = "Total", centerValue, legend = "value" }) {
  const data = slices.filter((slice) => slice.value > 0);
  const values = slices.map((slice) => slice.value);
  return (
    <div className="donut-row">
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={58} outerRadius={80} paddingAngle={3} stroke="none">
              {data.map((slice) => (
                <Cell key={slice.key} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <strong>{centerValue ?? total}</strong>
          <span>{centerLabel}</span>
        </div>
      </div>
      <ul className={legend === "money" ? "donut-legend money" : "donut-legend"}>
        {slices.map((slice) => (
          <li key={slice.key}>
            <i style={{ background: slice.color }} />
            <span>{slice.label}</span>
            <strong>{legend === "percent" || legend === "money" ? `${slice.percent ?? hubPercent(slice.value, total, values)}%` : `${slice.value.toLocaleString("en-IN")} (${slice.percent ?? hubPercent(slice.value, total, values)}%)`}</strong>
            {slice.detail ? <em>{slice.detail}</em> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function lakhLabel(value) {
  if (!value) return "0";
  if (value >= 10000000) return `${Number((value / 10000000).toFixed(2))}Cr`;
  return `${Math.round(value / 100000)}L`;
}

export function CategoryCost({ points }) {
  return (
    <div className="chart-box short">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 18, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="name" interval={0} tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={lakhLabel} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} width={42} />
          <Tooltip formatter={(value) => [`₹ ${lakhLabel(value)}`, "Cost"]} contentStyle={tooltipStyle} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={22}>
            {points.map((point) => <Cell key={point.name} fill={point.color} />)}
            <LabelList dataKey="value" position="top" content={({ x, y, width, value }) => <text x={x + width / 2} y={y - 6} textAnchor="middle" fill="#334155" fontSize={10}>{lakhLabel(value)}</text>} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ProcurementTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const ordered = payload.find((item) => item.dataKey === "ordered")?.value || 0;
  const received = payload.find((item) => item.dataKey === "received")?.value || 0;
  return (
    <div style={{ ...tooltipStyle, background: "white", padding: "8px 10px" }}>
      <strong>{label}</strong>
      <div>Ordered ₹ {lakhLabel(ordered)}</div>
      <div>Received ₹ {lakhLabel(received)}</div>
    </div>
  );
}

export function ProcurementTrend({ points }) {
  return (
    <div className="chart-box short">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={lakhLabel} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
          <Tooltip content={<ProcurementTip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line dataKey="ordered" name="Ordered" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
          <Line dataKey="received" name="Received" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function rupee(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

export function MoneyBars({ points, bars }) {
  return (
    <div className="chart-box short">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 15000000]} ticks={[0, 5000000, 10000000, 15000000]} tickFormatter={lakhLabel} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} width={42} />
          <Tooltip formatter={(value, name) => [rupee(value), name]} contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {bars.map((bar) => <Bar key={bar.key} dataKey={bar.key} name={bar.name} fill={bar.color} radius={[4, 4, 0, 0]} barSize={10} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function croreLabel(value) {
  if (!value) return "0";
  return `${Number((value / 10000000).toFixed(1))}Cr`;
}

export function StatusValueBars({ points }) {
  return (
    <div className="chart-box short">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 18, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="name" interval={0} tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 80000000]} ticks={[0, 20000000, 40000000, 60000000, 80000000]} tickFormatter={croreLabel} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
          <Tooltip formatter={(value) => [croreLabel(value), "Value"]} contentStyle={tooltipStyle} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={28}>
            {points.map((point) => <Cell key={point.name} fill={point.color} />)}
            <LabelList dataKey="value" content={({ x, y, width, value }) => <text x={x + width / 2} y={y - 6} textAnchor="middle" fill="#334155" fontSize={10}>{croreLabel(value)}</text>} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ReportBars({ points, bars, max = 10000000, splits = 4 }) {
  const ticks = Array.from({ length: splits + 1 }, (_, index) => (max / splits) * index);
  return (
    <div className="chart-box short">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} interval={0} />
          <YAxis domain={[0, max]} ticks={ticks} tickFormatter={lakhLabel} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
          <Tooltip formatter={(value, name) => [rupee(value), name]} contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {bars.map((bar) => <Bar key={bar.key} dataKey={bar.key} name={bar.name} fill={bar.color} radius={[3, 3, 0, 0]} barSize={6} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ReportLine({ points, max = 10000000 }) {
  const ticks = [0, max / 4, max / 2, (max * 3) / 4, max];
  return (
    <div className="chart-box short">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} interval={1} />
          <YAxis domain={[0, max]} ticks={ticks} tickFormatter={lakhLabel} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
          <Tooltip formatter={(value) => [rupee(value), "Outstanding"]} contentStyle={tooltipStyle} />
          <Line dataKey="balance" name="Outstanding" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DocUploads({ points }) {
  return (
    <div className="chart-box short">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} interval={0} />
          <YAxis yAxisId="left" domain={[0, 200]} ticks={[0, 50, 100, 150, 200]} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} width={32} />
          <YAxis yAxisId="right" orientation="right" domain={[0, 20]} ticks={[0, 5, 10, 15, 20]} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar yAxisId="left" dataKey="count" name="Documents" fill="#3b82f6" radius={[3, 3, 0, 0]} barSize={8} />
          <Line yAxisId="right" type="monotone" dataKey="size" name="Size (GB)" stroke="#22c55e" strokeWidth={2} dot={{ r: 2 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DualLines({ points, lines, max = 2500000 }) {
  const ticks = [0, max / 5, (2 * max) / 5, (3 * max) / 5, (4 * max) / 5, max];
  return (
    <div className="chart-box short">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f7" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} interval={0} />
          <YAxis domain={[0, max]} ticks={ticks} tickFormatter={lakhLabel} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
          <Tooltip formatter={(value, name) => [rupee(value), name]} contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {lines.map((line) => <Line key={line.key} type="monotone" dataKey={line.key} name={line.name} stroke={line.color} strokeWidth={2.5} dot={{ r: 2 }} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HorizontalMoney({ points }) {
  return (
    <div className="chart-box short">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} layout="vertical" margin={{ top: 4, right: 78, left: 4, bottom: 0 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" width={86} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value) => [rupee(value), "Amount"]} contentStyle={tooltipStyle} />
          <Bar dataKey="value" barSize={12} radius={[0, 6, 6, 0]}>
            {points.map((point) => <Cell key={point.name} fill={point.color} />)}
            <LabelList dataKey="value" content={({ x, y, width, height, value }) => <text x={x + width + 6} y={y + height / 2 + 4} fill="#334155" fontSize={11}>{rupee(value)}</text>} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusDonut({ slices, total }) {
  const data = slices.filter((slice) => slice.value > 0);
  return (
    <div className="donut-row">
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={68} outerRadius={92} paddingAngle={3} stroke="none">
              {data.map((slice) => (
                <Cell key={slice.key} fill={SLICE_COLORS[slice.key]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <strong>{total}</strong>
          <span>Total Tenants</span>
        </div>
      </div>
      <ul className="donut-legend">
        {slices.map((slice) => (
          <li key={slice.key}>
            <i style={{ background: SLICE_COLORS[slice.key] }} />
            <span>{slice.label}</span>
            <strong>{slice.value} ({share(slice.value, total, slices)}%)</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

"use client";

import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState } from "@/components/ui";
import { dailyEnergy, powerSeries } from "@/lib/energy-data";
import type { Meter, Reading } from "@/lib/services/api/energy-service";

const colors = ["#09845f", "#3b82f6", "#b77912", "#8b5cf6", "#e05b66"];
const tooltipStyle = { background: "var(--gp-surface-1)", border: "1px solid var(--gp-border)", borderRadius: 9, fontSize: 12, color: "var(--gp-text)" };
const axis = { tick: { fill: "var(--gp-text-muted)", fontSize: 11 }, tickLine: false, axisLine: false };

export function PowerChart({ readings }: { readings: Reading[] }) {
  const { points, series } = useMemo(() => powerSeries(readings), [readings]);
  if (!readings.length) return <EmptyState title="No readings yet" description="Stored meter readings will appear here." />;
  return <div className="energy-chart" role="img" aria-label={`Power in kilowatts from ${readings.length} stored readings. Exact values are available in usage reports.`}><ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <LineChart data={points} margin={{ top: 16, right: 12, left: 0, bottom: 0 }}><CartesianGrid vertical={false} strokeDasharray="3 5" />
      <XAxis dataKey="time" type="number" domain={["dataMin", "dataMax"]} minTickGap={48} tickFormatter={(value) => new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} {...axis} />
      <YAxis width={48} {...axis} /><Tooltip contentStyle={tooltipStyle} labelFormatter={(value) => new Date(Number(value)).toLocaleString()} formatter={(value, name) => [`${Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 })} kW`, name]} />
      {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11, paddingTop: 12 }} />}
      {series.map((item, index) => <Line key={item.key} dataKey={item.key} name={item.meterId} stroke={colors[index % colors.length]} type="linear" strokeWidth={2.3} dot={{ r: 3, strokeWidth: 2, fill: "#fff" }} activeDot={{ r: 5 }} isAnimationActive={false} connectNulls={false} />)}
    </LineChart>
  </ResponsiveContainer></div>;
}

export function EnergyChart({ readings }: { readings: Reading[] }) {
  const data = useMemo(() => dailyEnergy(readings), [readings]);
  if (!data.length) return <EmptyState title="No energy data" description="Energy totals use stored interval readings." />;
  return <div className="energy-chart" role="img" aria-label="Recorded energy in kilowatt-hours, summed by UTC date. Exact readings are available in reports."><ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <BarChart data={data} margin={{ top: 16, right: 12, left: 0, bottom: 0 }}><CartesianGrid vertical={false} strokeDasharray="3 5" />
      <XAxis dataKey="date" minTickGap={25} tickFormatter={(value: string) => value.slice(5)} {...axis} /><YAxis width={48} {...axis} />
      <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f2f7f5" }} formatter={(value) => [`${Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 })} kWh`, "Recorded energy"]} />
      <Bar dataKey="energyKwh" fill="#0b8b68" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false} />
    </BarChart>
  </ResponsiveContainer></div>;
}

export function MeterStatusChart({ meters }: { meters: Meter[] }) {
  const data = [
    { name: "Online", value: meters.filter((item) => item.status === "ONLINE").length, color: "#0b8b68" },
    { name: "Warning", value: meters.filter((item) => item.status === "WARNING").length, color: "#e7ac32" },
    { name: "Offline", value: meters.filter((item) => item.status === "OFFLINE").length, color: "#8b9baa" },
  ];
  if (!meters.length) return <EmptyState title="No meters yet" description="Registered meter status will appear here." />;
  return <div className="status-chart"><div className="donut-wrap" role="img" aria-label={data.map((item) => `${item.name}: ${item.value}`).join(", ")}><ResponsiveContainer width="100%" height="100%" minWidth={0}><PieChart><Pie data={data.filter((item) => item.value)} dataKey="value" innerRadius="68%" outerRadius="90%" paddingAngle={3} stroke="none" isAnimationActive={false}>{data.filter((item) => item.value).map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip contentStyle={tooltipStyle} /></PieChart></ResponsiveContainer><div className="donut-label"><strong>{meters.length}</strong><span>Meters</span></div></div><ul className="chart-legend">{data.map((item) => <li key={item.name}><span><i style={{ background: item.color }} />{item.name}</span><strong>{item.value}</strong></li>)}</ul></div>;
}


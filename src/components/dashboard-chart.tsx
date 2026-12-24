"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function DashboardChart({ data }: { data: { date: string; label: string; count: number }[] }) {
  return <div className="chart-wrap" aria-label="Issues created over the last 30 days">
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 3, left: -22, bottom: 0 }}>
        <defs><linearGradient id="issueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#88bd94" stopOpacity={0.22} /><stop offset="100%" stopColor="#88bd94" stopOpacity={0.01} /></linearGradient></defs>
        <CartesianGrid vertical={false} stroke="#edf1ed" strokeDasharray="3 4" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#59675e" }} interval={5} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#59675e" }} />
        <Tooltip contentStyle={{ border: "1px solid #e8ece9", borderRadius: 8, fontSize: 12, boxShadow: "0 8px 25px #243c2d12" }} labelStyle={{ color: "#6f7c74" }} />
        <Area type="monotone" dataKey="count" name="Issues created" stroke="#5f9d71" strokeWidth={2} fill="url(#issueFill)" activeDot={{ r: 4, fill: "#5f9d71" }} />
      </AreaChart>
    </ResponsiveContainer>
  </div>;
}

import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import {
  ResponsiveContainer, AreaChart, Area, LineChart, Line,
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";

// Brand palette — matches CSS vars
const COLORS = {
  ink: "#4D3823",          // earthy brown (headings)
  primary: "#1F5535",      // deep forest
  secondary: "#C64F2E",    // terracotta
  accent: "#D9A05B",       // warm amber
  muted: "#E8DFCB",
  ongoing: "#1F5535",
  completed: "#C64F2E",
  upcoming: "#D9A05B",
  pending: "#D9A05B",
  approved: "#1F5535",
  rejected: "#C64F2E",
  active: "#1F5535",
  cancelled: "#8B7355",
};

const PIE = [COLORS.primary, COLORS.secondary, COLORS.accent, COLORS.ink, "#8B7355", "#A67C52"];

const TOOLTIP_STYLE = {
  background: "#FFFFFF",
  border: "1px solid #E8DFCB",
  borderRadius: "2px",
  fontSize: "12px",
  color: "#4D3823",
};

function ChartCard({ title, subtitle, children, testId }) {
  return (
    <div data-testid={testId} className="bg-card border border-border p-6">
      <div className="mb-5">
        <div className="text-[10px] tracking-[0.3em] uppercase text-secondary font-bold">{subtitle}</div>
        <h3 className="mt-1 font-serif text-lg text-ink">{title}</h3>
      </div>
      <div style={{ width: "100%", height: 220 }}>{children}</div>
    </div>
  );
}

export default function AnalyticsCharts() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get("/admin/analytics").then((r) => setD(r.data)); }, []);
  if (!d) return <div className="py-10 text-center text-muted-foreground text-sm">Loading analytics…</div>;

  return (
    <div data-testid="admin-analytics" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* 1. Time series — engagement */}
      <div className="lg:col-span-2">
        <ChartCard title="Engagement over the last 30 days" subtitle="Time series" testId="chart-engagement">
          <ResponsiveContainer>
            <AreaChart data={d.timeseries} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gSpons" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.secondary} stopOpacity={0.45} />
                  <stop offset="95%" stopColor={COLORS.secondary} stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gVol" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gMsg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.accent} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={COLORS.accent} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCB" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#8B7355" }} interval={4} />
              <YAxis tick={{ fontSize: 11, fill: "#8B7355" }} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="sponsorships" name="Sponsorships" stroke={COLORS.secondary} strokeWidth={2} fill="url(#gSpons)" />
              <Area type="monotone" dataKey="volunteers" name="Volunteer apps" stroke={COLORS.primary} strokeWidth={2} fill="url(#gVol)" />
              <Area type="monotone" dataKey="messages" name="Contact msgs" stroke={COLORS.accent} strokeWidth={2} fill="url(#gMsg)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* 2. Projects by status */}
      <ChartCard title="Projects by status" subtitle="Portfolio" testId="chart-projects">
        <ResponsiveContainer>
          <BarChart data={d.projects_by_status} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCB" vertical={false} />
            <XAxis dataKey="status" tick={{ fontSize: 12, fill: "#8B7355", textTransform: "capitalize" }} />
            <YAxis tick={{ fontSize: 11, fill: "#8B7355" }} allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="count" name="Projects" radius={[4, 4, 0, 0]}>
              {d.projects_by_status.map((row, i) => (
                <Cell key={i} fill={COLORS[row.status] || COLORS.primary} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 3. Content mix pie */}
      <ChartCard title="Content mix" subtitle="Library" testId="chart-content">
        <ResponsiveContainer>
          <PieChart>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Pie data={d.content_mix} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={40} paddingAngle={2}>
              {d.content_mix.map((_, i) => (<Cell key={i} fill={PIE[i % PIE.length]} />))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 4. Volunteer pipeline */}
      <ChartCard title="Volunteer applications" subtitle="Pipeline" testId="chart-volunteers">
        <ResponsiveContainer>
          <BarChart data={d.volunteers_by_status} margin={{ top: 5, right: 10, left: -20, bottom: 0 }} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCB" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11, fill: "#8B7355" }} allowDecimals={false} />
            <YAxis type="category" dataKey="status" tick={{ fontSize: 12, fill: "#8B7355", textTransform: "capitalize" }} width={80} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="count" radius={[0, 4, 4, 0]}>
              {d.volunteers_by_status.map((row, i) => (<Cell key={i} fill={COLORS[row.status] || COLORS.primary} />))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 5. Sponsor status */}
      <ChartCard title="Sponsorship pipeline" subtitle="Recurring giving" testId="chart-sponsors">
        <ResponsiveContainer>
          <BarChart data={d.sponsors_by_status} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCB" vertical={false} />
            <XAxis dataKey="status" tick={{ fontSize: 12, fill: "#8B7355", textTransform: "capitalize" }} />
            <YAxis tick={{ fontSize: 11, fill: "#8B7355" }} allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {d.sponsors_by_status.map((row, i) => (<Cell key={i} fill={COLORS[row.status] || COLORS.secondary} />))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

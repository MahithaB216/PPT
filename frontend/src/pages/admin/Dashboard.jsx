import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import AnalyticsCharts from "@/components/admin/AnalyticsCharts";
import {
  FolderKanban, Newspaper, Users, Image as ImageIcon, Inbox, Heart, Calendar,
  HandHelping, FileText, ArrowUpRight, MessageSquareQuote, Handshake, Building2, Plus,
} from "lucide-react";

const GROUPS = [
  {
    title: "Content library",
    cards: [
      { key: "projects", label: "Projects", icon: FolderKanban, to: "/admin/projects", accent: "text-primary" },
      { key: "news", label: "News posts", icon: Newspaper, to: "/admin/news", accent: "text-primary" },
      { key: "events", label: "Events", icon: Calendar, to: "/admin/events", accent: "text-primary" },
      { key: "gallery", label: "Gallery", icon: ImageIcon, to: "/admin/gallery", accent: "text-primary" },
      { key: "documents", label: "Documents", icon: FileText, to: "/admin/documents", accent: "text-primary" },
      { key: "team", label: "Team members", icon: Users, to: "/admin/team", accent: "text-primary" },
    ],
  },
  {
    title: "Pipeline",
    cards: [
      { key: "ongoing", label: "Ongoing projects", icon: FolderKanban, to: "/admin/projects", accent: "text-primary" },
      { key: "upcoming_events", label: "Upcoming events", icon: Calendar, to: "/admin/events", accent: "text-primary" },
      { key: "pending_volunteers", label: "Volunteers to review", icon: HandHelping, to: "/admin/volunteers", accent: "text-secondary" },
      { key: "active_sponsorships", label: "Active sponsors", icon: Heart, to: "/admin/sponsorships", accent: "text-secondary" },
      { key: "unread_messages", label: "Unread inbox", icon: Inbox, to: "/admin/messages", accent: "text-secondary" },
      { key: "csr_inquiries", label: "CSR inquiries", icon: Building2, to: "/admin/messages", accent: "text-secondary" },
    ],
  },
  {
    title: "Trust signals",
    cards: [
      { key: "testimonials", label: "Testimonials", icon: MessageSquareQuote, to: "/admin/testimonials" },
      { key: "partners", label: "Partners", icon: Handshake, to: "/admin/partners" },
      { key: "sponsorships", label: "Sponsorships (all)", icon: Heart, to: "/admin/sponsorships" },
      { key: "volunteer_applications", label: "Volunteer apps (all)", icon: HandHelping, to: "/admin/volunteers" },
    ],
  },
];

export default function Dashboard() {
  const [stats, setStats] = useState({});

  useEffect(() => { api.get("/admin/stats").then((r) => setStats(r.data)); }, []);

  return (
    <div data-testid="admin-dashboard" className="space-y-10">
      <header className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <div className="eyebrow mb-2">Overview</div>
          <h1 className="font-serif text-4xl text-ink leading-tight">Dashboard</h1>
          <p className="mt-2 text-sm text-foreground/70">Live counts + engagement analytics across every module.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/projects" data-testid="quick-projects" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-wider border border-border hover:bg-muted"><Plus className="w-3.5 h-3.5" /> Project</Link>
          <Link to="/admin/events" data-testid="quick-events" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-wider border border-border hover:bg-muted"><Plus className="w-3.5 h-3.5" /> Event</Link>
          <Link to="/admin/news" data-testid="quick-news" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-wider border border-border hover:bg-muted"><Plus className="w-3.5 h-3.5" /> News</Link>
          <Link to="/admin/site" data-testid="quick-site" className="btn-primary">Edit homepage</Link>
        </div>
      </header>

      {/* Grouped KPI cards */}
      {GROUPS.map((group) => (
        <section key={group.title} data-testid={`group-${group.title.toLowerCase().replace(/\s+/g, "-")}`}>
          <div className="text-[11px] tracking-[0.3em] uppercase text-muted-foreground font-semibold mb-3">{group.title}</div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {group.cards.map(({ key, label, icon: Icon, to, accent = "text-ink" }) => (
              <Link
                key={key}
                to={to}
                data-testid={`stat-${key}`}
                className="group block bg-card border border-border p-5 hover:border-ink/40 transition-all hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <Icon className={`w-4 h-4 ${accent} opacity-80`} />
                  <ArrowUpRight className="w-4 h-4 opacity-30 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="mt-4 font-serif text-3xl text-ink">{stats[key] ?? 0}</div>
                <div className="mt-1 text-[10px] tracking-[0.2em] uppercase text-muted-foreground">{label}</div>
              </Link>
            ))}
          </div>
        </section>
      ))}

      {/* Charts */}
      <section>
        <div className="text-[11px] tracking-[0.3em] uppercase text-muted-foreground font-semibold mb-3">Analytics</div>
        <AnalyticsCharts />
      </section>
    </div>
  );
}

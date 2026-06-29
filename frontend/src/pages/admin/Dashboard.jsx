import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { FolderKanban, Newspaper, Users, Image as ImageIcon, Inbox, Heart, ArrowUpRight } from "lucide-react";

const cards = [
  { key: "projects", label: "Total projects", icon: FolderKanban, to: "/admin/projects" },
  { key: "ongoing", label: "Ongoing projects", icon: FolderKanban, to: "/admin/projects" },
  { key: "completed", label: "Completed projects", icon: FolderKanban, to: "/admin/projects" },
  { key: "upcoming", label: "Upcoming projects", icon: FolderKanban, to: "/admin/projects" },
  { key: "news", label: "News posts", icon: Newspaper, to: "/admin/news" },
  { key: "team", label: "Team members", icon: Users, to: "/admin/team" },
  { key: "gallery", label: "Gallery photos", icon: ImageIcon, to: "/admin/gallery" },
  { key: "unread_messages", label: "Unread messages", icon: Inbox, to: "/admin/messages" },
  { key: "sponsorships", label: "Total sponsorships", icon: Heart, to: "/admin/sponsorships" },
  { key: "active_sponsorships", label: "Active sponsors", icon: Heart, to: "/admin/sponsorships" },
];

export default function Dashboard() {
  const [stats, setStats] = useState({});

  useEffect(() => {
    api.get("/admin/stats").then((r) => setStats(r.data));
  }, []);

  return (
    <div data-testid="admin-dashboard">
      <div className="flex items-center justify-between">
        <div>
          <div className="eyebrow mb-2">Overview</div>
          <h1 className="font-serif text-4xl text-ink leading-tight">Dashboard</h1>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-5">
        {cards.map(({ key, label, icon: Icon, to }) => (
          <Link
            key={key}
            to={to}
            data-testid={`stat-${key}`}
            className="block bg-card border border-border p-5 hover:border-primary/50 transition-colors"
          >
            <div className="flex items-center justify-between text-muted-foreground">
              <Icon className="w-4 h-4" />
              <ArrowUpRight className="w-4 h-4 opacity-50" />
            </div>
            <div className="mt-3 font-serif text-3xl text-ink">{stats[key] ?? 0}</div>
            <div className="mt-1 text-[11px] tracking-[0.2em] uppercase text-muted-foreground">{label}</div>
          </Link>
        ))}
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card border border-border p-6">
          <h2 className="font-serif text-2xl text-ink">Quick actions</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/admin/projects" data-testid="quick-projects" className="btn-outline">Manage projects</Link>
            <Link to="/admin/news" data-testid="quick-news" className="btn-outline">Publish news</Link>
            <Link to="/admin/site" data-testid="quick-site" className="btn-outline">Edit homepage</Link>
          </div>
        </div>
        <div className="bg-card border border-border p-6">
          <h2 className="font-serif text-2xl text-ink">Tip</h2>
          <p className="mt-3 text-sm text-foreground/75 leading-relaxed">
            Use the <em>Site Settings</em> page to update your homepage hero, mission and impact numbers — they update across the site instantly.
          </p>
        </div>
      </div>
    </div>
  );
}

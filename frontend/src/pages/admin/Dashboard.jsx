import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import {
  FolderKanban, Newspaper, Users, Image as ImageIcon, Inbox, Heart, Calendar,
  HandHelping, FileText, ArrowUpRight, MessageSquareQuote, Handshake, Building2,
} from "lucide-react";

const cards = [
  { key: "projects", label: "Total projects", icon: FolderKanban, to: "/admin/projects" },
  { key: "ongoing", label: "Ongoing", icon: FolderKanban, to: "/admin/projects" },
  { key: "completed", label: "Completed", icon: FolderKanban, to: "/admin/projects" },
  { key: "upcoming", label: "Upcoming", icon: FolderKanban, to: "/admin/projects" },
  { key: "news", label: "News posts", icon: Newspaper, to: "/admin/news" },
  { key: "events", label: "Events", icon: Calendar, to: "/admin/events" },
  { key: "upcoming_events", label: "Upcoming events", icon: Calendar, to: "/admin/events" },
  { key: "team", label: "Team", icon: Users, to: "/admin/team" },
  { key: "gallery", label: "Gallery", icon: ImageIcon, to: "/admin/gallery" },
  { key: "documents", label: "Documents", icon: FileText, to: "/admin/documents" },
  { key: "testimonials", label: "Testimonials", icon: MessageSquareQuote, to: "/admin/testimonials" },
  { key: "partners", label: "Partners", icon: Handshake, to: "/admin/partners" },
  { key: "volunteer_applications", label: "Volunteer apps", icon: HandHelping, to: "/admin/volunteers" },
  { key: "pending_volunteers", label: "Pending review", icon: HandHelping, to: "/admin/volunteers" },
  { key: "sponsorships", label: "Sponsorships", icon: Heart, to: "/admin/sponsorships" },
  { key: "active_sponsorships", label: "Active sponsors", icon: Heart, to: "/admin/sponsorships" },
  { key: "csr_inquiries", label: "CSR inquiries", icon: Building2, to: "/admin/messages" },
  { key: "unread_messages", label: "Unread inbox", icon: Inbox, to: "/admin/messages" },
];

export default function Dashboard() {
  const [stats, setStats] = useState({});

  useEffect(() => {
    api.get("/admin/stats").then((r) => setStats(r.data));
  }, []);

  return (
    <div data-testid="admin-dashboard">
      <div>
        <div className="eyebrow mb-2">Overview</div>
        <h1 className="font-serif text-4xl text-ink leading-tight">Dashboard</h1>
        <p className="mt-2 text-sm text-foreground/70">Live counts across the entire site. Click any card to manage that module.</p>
      </div>

      <div className="mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map(({ key, label, icon: Icon, to }) => (
          <Link
            key={key}
            to={to}
            data-testid={`stat-${key}`}
            className="block bg-card border border-border p-5 hover:border-ink/40 transition-colors"
          >
            <div className="flex items-center justify-between text-muted-foreground">
              <Icon className="w-4 h-4" />
              <ArrowUpRight className="w-4 h-4 opacity-50" />
            </div>
            <div className="mt-3 font-serif text-3xl text-ink">{stats[key] ?? 0}</div>
            <div className="mt-1 text-[10px] tracking-[0.2em] uppercase text-muted-foreground">{label}</div>
          </Link>
        ))}
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card border border-border p-6">
          <h2 className="font-serif text-2xl text-ink">Quick actions</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/admin/projects" data-testid="quick-projects" className="btn-outline">Add project</Link>
            <Link to="/admin/events" data-testid="quick-events" className="btn-outline">Schedule event</Link>
            <Link to="/admin/news" data-testid="quick-news" className="btn-outline">Publish news</Link>
            <Link to="/admin/site" data-testid="quick-site" className="btn-outline">Edit homepage</Link>
          </div>
        </div>
        <div className="bg-card border border-border p-6">
          <h2 className="font-serif text-2xl text-ink">Heads-up</h2>
          <p className="mt-3 text-sm text-foreground/75 leading-relaxed">
            Use <em>Site Settings</em> for homepage hero, mission, stats, contact and bank details. Documents & images uploaded here are stored in Emergent object storage.
          </p>
        </div>
      </div>
    </div>
  );
}

import React from "react";
import { NavLink, Outlet, Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard, FolderKanban, Newspaper, Users, Image as ImageIcon,
  Settings, Inbox, Heart, LogOut, ExternalLink, Calendar, HandHelping,
  FileText, MessageSquareQuote, Handshake, Shield, ClipboardList,
} from "lucide-react";

const items = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { section: "Content" },
  { to: "/admin/projects", label: "Projects", icon: FolderKanban },
  { to: "/admin/news", label: "News", icon: Newspaper },
  { to: "/admin/events", label: "Events", icon: Calendar },
  { to: "/admin/team", label: "Team", icon: Users },
  { to: "/admin/gallery", label: "Gallery", icon: ImageIcon },
  { to: "/admin/documents", label: "Documents", icon: FileText },
  { to: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote },
  { to: "/admin/partners", label: "Partners", icon: Handshake },
  { section: "People & Outreach" },
  { to: "/admin/volunteers", label: "Volunteers", icon: HandHelping },
  { to: "/admin/sponsorships", label: "Sponsorships", icon: Heart },
  { to: "/admin/messages", label: "Inbox", icon: Inbox },
  { section: "System" },
  { to: "/admin/site", label: "Site Settings", icon: Settings },
  { to: "/admin/users", label: "Users & Roles", icon: Shield, requires: "super_admin" },
  { to: "/admin/audit", label: "Audit Log", icon: ClipboardList, requires: "super_admin" },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => { await logout(); navigate("/admin/login"); };

  return (
    <div className="min-h-screen bg-muted/30 flex">
      <aside data-testid="admin-sidebar" className="w-72 shrink-0 border-r border-border bg-background flex flex-col">
        <div className="p-6 border-b border-border">
          <Link to="/admin" className="flex items-center gap-3">
            <img src="https://pptindia.org/wp-content/uploads/2024/07/cropped-PPT-Logo.jpg" alt="PPT India" className="w-10 h-10 object-cover rounded-full ring-1 ring-border" />
            <div>
              <div className="font-serif text-base font-semibold text-ink">PPT Admin</div>
              <div className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground">Control Panel</div>
            </div>
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {items.map((item, i) => {
            if (item.section) return <div key={i} className="px-3 pt-4 pb-1 text-[10px] tracking-[0.3em] uppercase text-muted-foreground">{item.section}</div>;
            if (item.requires && user?.role !== item.requires) return null;
            const { to, label, icon: Icon, end } = item;
            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                data-testid={`admin-nav-${label.toLowerCase().replace(/\s+/g, "-").replace(/&/g, "and")}`}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 text-sm rounded-sm transition-colors ${isActive ? "bg-ink text-primary-foreground" : "text-foreground/80 hover:bg-muted"}`
                }
              >
                <Icon className="w-4 h-4" /> {label}
              </NavLink>
            );
          })}
        </nav>
        <div className="p-4 border-t border-border space-y-2">
          <Link to="/" target="_blank" data-testid="admin-view-site" className="flex items-center gap-2 text-xs text-muted-foreground hover:text-ink">
            <ExternalLink className="w-3.5 h-3.5" /> View site
          </Link>
          <div className="text-xs text-muted-foreground">Signed in as<br /><span className="font-medium text-foreground">{user?.email}</span> <span className="opacity-70">({user?.role})</span></div>
          <button data-testid="admin-logout" onClick={handleLogout} className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs uppercase tracking-wider border border-border hover:bg-muted">
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <div className="p-8 md:p-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

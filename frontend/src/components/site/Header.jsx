import React, { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, Heart, ChevronDown } from "lucide-react";

const PRIMARY = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
];

// "Our Work" mega-menu
const WORK = [
  { to: "/projects", label: "Projects", desc: "Ongoing, completed, upcoming" },
  { to: "/events", label: "Events", desc: "Workshops, rallies, gatherings" },
  { to: "/gallery", label: "Gallery", desc: "Field moments" },
  { to: "/news", label: "News", desc: "Stories & updates" },
];

const INVOLVE = [
  { to: "/volunteer", label: "Volunteer", desc: "Open roles & application" },
  { to: "/sponsor", label: "Sponsor", desc: "Recurring giving tiers" },
  { to: "/csr", label: "Corporate CSR", desc: "SDG-mapped programmes" },
  { to: "/reports", label: "Reports", desc: "Annual reports & downloads" },
];

const RIGHT = [
  { to: "/team", label: "Team" },
  { to: "/contact", label: "Contact" },
];

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header data-testid="site-header" className="sticky top-0 z-50 backdrop-blur-md bg-background/90 border-b border-border">
      <div className="container-edge flex items-center justify-between py-4">
        <Link to="/" data-testid="logo-link" className="flex items-center gap-3 group">
          <img src="https://pptindia.org/wp-content/uploads/2024/07/cropped-PPT-Logo.jpg" alt="Praja Pragati Trust" className="w-11 h-11 object-cover rounded-full ring-1 ring-border" />
          <div className="leading-tight">
            <div className="font-serif text-lg font-semibold text-ink">Praja Pragati Trust</div>
            <div className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground">Since 1983 • India</div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-7">
          {PRIMARY.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.to === "/"} data-testid={`nav-${l.label.toLowerCase()}`} className={({ isActive }) => `text-sm font-medium editorial-link ${isActive ? "text-ink" : "text-foreground/70 hover:text-ink"}`}>{l.label}</NavLink>
          ))}
          <Mega label="Our Work" items={WORK} testId="nav-work" />
          <Mega label="Get Involved" items={INVOLVE} testId="nav-involve" />
          {RIGHT.map((l) => (
            <NavLink key={l.to} to={l.to} data-testid={`nav-${l.label.toLowerCase()}`} className={({ isActive }) => `text-sm font-medium editorial-link ${isActive ? "text-ink" : "text-foreground/70 hover:text-ink"}`}>{l.label}</NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <Link to="/donate" data-testid="header-donate-cta" className="btn-secondary"><Heart className="w-4 h-4" /> Donate</Link>
        </div>

        <button data-testid="mobile-menu-toggle" className="lg:hidden p-2" onClick={() => setOpen((v) => !v)} aria-label="menu">
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-border bg-background max-h-[80vh] overflow-auto">
          <div className="container-edge py-6 flex flex-col gap-3">
            {[...PRIMARY, ...WORK, ...INVOLVE, ...RIGHT].map((l) => (
              <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)} data-testid={`mobile-nav-${l.label.toLowerCase().replace(/\s+/g, "-")}`} className={({ isActive }) => `text-base py-1.5 ${isActive ? "text-ink font-semibold" : "text-foreground/80"}`}>{l.label}</NavLink>
            ))}
            <Link to="/donate" onClick={() => setOpen(false)} className="btn-secondary w-fit mt-4"><Heart className="w-4 h-4" /> Donate</Link>
          </div>
        </div>
      )}
    </header>
  );
}

function Mega({ label, items, testId }) {
  return (
    <div className="relative group">
      <button data-testid={testId} className="inline-flex items-center gap-1 text-sm font-medium text-foreground/70 hover:text-ink editorial-link">
        {label} <ChevronDown className="w-3.5 h-3.5" />
      </button>
      <div className="absolute left-1/2 -translate-x-1/2 top-full pt-3 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity">
        <div className="bg-card border border-border shadow-lg p-3 w-80 grid grid-cols-1 gap-1">
          {items.map((it) => (
            <NavLink key={it.to} to={it.to} className="block p-3 hover:bg-muted transition-colors">
              <div className="font-medium text-ink text-sm">{it.label}</div>
              <div className="text-xs text-muted-foreground">{it.desc}</div>
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  );
}

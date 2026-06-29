import React, { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, Heart } from "lucide-react";

const links = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/projects", label: "Projects" },
  { to: "/news", label: "News" },
  { to: "/team", label: "Team" },
  { to: "/gallery", label: "Gallery" },
  { to: "/get-involved", label: "Get Involved" },
  { to: "/contact", label: "Contact" },
];

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header
      data-testid="site-header"
      className="sticky top-0 z-50 backdrop-blur-md bg-background/85 border-b border-border"
    >
      <div className="container-edge flex items-center justify-between py-4">
        <Link to="/" data-testid="logo-link" className="flex items-center gap-3 group">
          <img
            src="https://pptindia.org/wp-content/uploads/2024/07/cropped-PPT-Logo.jpg"
            alt="Praja Pragati Trust"
            className="w-11 h-11 object-cover rounded-full ring-1 ring-border"
          />
          <div className="leading-tight">
            <div className="font-serif text-lg font-semibold text-primary">Praja Pragati Trust</div>
            <div className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground">Since 2014 • India</div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-7">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              data-testid={`nav-${l.label.toLowerCase().replace(/\s+/g, "-")}`}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors editorial-link ${
                  isActive ? "text-primary" : "text-foreground/70 hover:text-primary"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <Link to="/donate" data-testid="header-donate-cta" className="btn-secondary">
            <Heart className="w-4 h-4" /> Donate
          </Link>
        </div>

        <button
          data-testid="mobile-menu-toggle"
          className="lg:hidden p-2"
          onClick={() => setOpen((v) => !v)}
          aria-label="menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-border bg-background">
          <div className="container-edge py-6 flex flex-col gap-5">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                data-testid={`mobile-nav-${l.label.toLowerCase().replace(/\s+/g, "-")}`}
                className={({ isActive }) =>
                  `text-base ${isActive ? "text-primary font-semibold" : "text-foreground/80"}`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <Link to="/donate" onClick={() => setOpen(false)} data-testid="mobile-donate-cta" className="btn-secondary w-fit">
              <Heart className="w-4 h-4" /> Donate
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

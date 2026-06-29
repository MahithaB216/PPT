import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { Facebook, Twitter, Instagram, Mail, Phone, MapPin } from "lucide-react";

export default function Footer() {
  const [cfg, setCfg] = useState(null);
  useEffect(() => {
    api.get("/config").then((r) => setCfg(r.data)).catch(() => {});
  }, []);

  return (
    <footer data-testid="site-footer" className="bg-primary text-primary-foreground mt-24">
      <div className="container-edge py-16 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5">
          <div className="flex items-center gap-3">
            <img
              src="https://pptindia.org/wp-content/uploads/2024/07/cropped-PPT-Logo.jpg"
              alt="Praja Pragati Trust"
              className="w-14 h-14 object-cover rounded-full ring-1 ring-primary-foreground/30 bg-primary-foreground"
            />
            <div>
              <div className="font-serif text-2xl">Praja Pragati Trust</div>
              <div className="text-[11px] tracking-[0.3em] uppercase opacity-70">Empowering Communities</div>
            </div>
          </div>
          <p className="mt-6 text-sm opacity-80 leading-relaxed max-w-md">
            {cfg?.mission || "Enlightening and empowering the poorest of the poor across India through healthcare, education, environment and livelihood."}
          </p>
          <div className="mt-6 flex items-center gap-3">
            {cfg?.facebook && (
              <a data-testid="footer-facebook" href={cfg.facebook} aria-label="facebook" className="w-9 h-9 border border-primary-foreground/30 hover:bg-primary-foreground/10 flex items-center justify-center"><Facebook className="w-4 h-4" /></a>
            )}
            {cfg?.twitter && (
              <a data-testid="footer-twitter" href={cfg.twitter} aria-label="twitter" className="w-9 h-9 border border-primary-foreground/30 hover:bg-primary-foreground/10 flex items-center justify-center"><Twitter className="w-4 h-4" /></a>
            )}
            {cfg?.instagram && (
              <a data-testid="footer-instagram" href={cfg.instagram} aria-label="instagram" className="w-9 h-9 border border-primary-foreground/30 hover:bg-primary-foreground/10 flex items-center justify-center"><Instagram className="w-4 h-4" /></a>
            )}
          </div>
        </div>

        <div className="md:col-span-3">
          <div className="text-[11px] tracking-[0.3em] uppercase opacity-70 mb-4">Explore</div>
          <ul className="space-y-3 text-sm">
            <li><Link to="/about" className="opacity-90 hover:opacity-100 editorial-link">About Us</Link></li>
            <li><Link to="/projects" className="opacity-90 hover:opacity-100 editorial-link">Projects</Link></li>
            <li><Link to="/events" className="opacity-90 hover:opacity-100 editorial-link">Events</Link></li>
            <li><Link to="/team" className="opacity-90 hover:opacity-100 editorial-link">Leadership</Link></li>
            <li><Link to="/news" className="opacity-90 hover:opacity-100 editorial-link">News & Stories</Link></li>
            <li><Link to="/gallery" className="opacity-90 hover:opacity-100 editorial-link">Gallery</Link></li>
            <li><Link to="/reports" className="opacity-90 hover:opacity-100 editorial-link">Annual Reports</Link></li>
          </ul>
        </div>

        <div className="md:col-span-4">
          <div className="text-[11px] tracking-[0.3em] uppercase opacity-70 mb-4">Reach Us</div>
          <ul className="space-y-3 text-sm">
            {cfg?.contact_address && <li className="flex gap-3 items-start"><MapPin className="w-4 h-4 mt-0.5 opacity-70" /><span>{cfg.contact_address}</span></li>}
            {cfg?.contact_phone && <li className="flex gap-3 items-center"><Phone className="w-4 h-4 opacity-70" /><a href={`tel:${cfg.contact_phone}`} className="editorial-link">{cfg.contact_phone}</a></li>}
            {cfg?.contact_email && <li className="flex gap-3 items-center"><Mail className="w-4 h-4 opacity-70" /><a href={`mailto:${cfg.contact_email}`} className="editorial-link">{cfg.contact_email}</a></li>}
          </ul>
          <div className="mt-6 inline-block border border-primary-foreground/30 px-4 py-2 text-[11px] tracking-[0.2em] uppercase">
            80G Tax Exempt Donations
          </div>
        </div>
      </div>

      <div className="border-t border-primary-foreground/15">
        <div className="container-edge py-5 flex flex-col md:flex-row items-center justify-between gap-3 text-xs opacity-75">
          <div>© {new Date().getFullYear()} Praja Pragati Trust. All rights reserved.</div>
          <div className="flex items-center gap-4">
            <Link to="/admin/login" data-testid="footer-admin-link" className="editorial-link">Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

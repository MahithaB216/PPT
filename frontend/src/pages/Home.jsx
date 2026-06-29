import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import Counter from "@/components/site/Counter";
import ProjectCard from "@/components/site/ProjectCard";
import { ArrowRight, Heart, Sparkles, Quote, Calendar, MapPin, FileText, Download, Building2, Users as UsersIcon, Send } from "lucide-react";

export default function Home() {
  const [cfg, setCfg] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [ongoing, setOngoing] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [news, setNews] = useState([]);
  const [events, setEvents] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [partners, setPartners] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [reports, setReports] = useState([]);

  useEffect(() => {
    api.get("/config").then((r) => setCfg(r.data));
    api.get("/projects", { params: { featured: true } }).then((r) => setFeatured(r.data.slice(0, 3)));
    api.get("/projects", { params: { status: "ongoing" } }).then((r) => setOngoing(r.data.slice(0, 3)));
    api.get("/projects", { params: { status: "completed" } }).then((r) => setCompleted(r.data.slice(0, 3)));
    api.get("/news", { params: { published: true } }).then((r) => setNews(r.data.slice(0, 3)));
    api.get("/events", { params: { status: "upcoming" } }).then((r) => setEvents(r.data.slice(0, 3)));
    api.get("/testimonials", { params: { featured: true } }).then((r) => setTestimonials(r.data));
    api.get("/partners").then((r) => setPartners(r.data));
    api.get("/gallery").then((r) => setGallery(r.data.slice(0, 8)));
    api.get("/documents").then((r) => setReports(r.data.slice(0, 3)));
  }, []);

  const stats = [
    { v: cfg?.stat_families ?? 12000, k: "Families supported" },
    { v: cfg?.stat_children ?? 15000, k: "Children benefited" },
    { v: cfg?.stat_villages ?? 320, k: "Villages reached" },
    { v: cfg?.stat_volunteers ?? 850, k: "Volunteers" },
    { v: cfg?.stat_women ?? 10000, k: "Women empowered" },
    { v: cfg?.stat_trees ?? 250000, k: "Trees planted" },
    { v: cfg?.stat_camps ?? 480, k: "Health camps" },
    { v: cfg?.stat_projects_completed ?? 42, k: "Projects completed" },
  ];

  return (
    <div data-testid="home-page">
      {/* 1 — HERO with auto-rotating slider */}
      <HeroSlider cfg={cfg} />

      {/* 2 — WHO WE ARE */}
      <section className="container-edge py-24 grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
        <div className="md:col-span-5">
          <div className="eyebrow mb-5">Who we are</div>
          <h2 className="font-serif text-4xl md:text-5xl text-ink leading-tight">A four-decade journey of grama swaraj.</h2>
        </div>
        <div className="md:col-span-7 md:pl-8 md:border-l border-border">
          <p className="font-serif text-2xl text-foreground/85 leading-snug">
            Founded in {cfg?.founded_year || 1983}, Praja Pragati Trust works across Andhra Pradesh, Telangana, Tamil Nadu and southern India for the advancement of poor and tribal communities.
          </p>
          <p className="mt-6 text-foreground/75 leading-relaxed">
            We empower rural and tribal communities through institutional development, capacity building, early childhood care & education, forest conservation, natural resource management, tribal agriculture, health and sanitation, and promoting people's rights through community-based organisations.
          </p>
          <Link to="/about" data-testid="home-about" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-ink editorial-link">Read our story <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </section>

      {/* 3 — IMPACT NUMBERS */}
      <section data-testid="impact-stats" className="bg-primary text-primary-foreground">
        <div className="container-edge py-20 grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((s, i) => (
            <div key={i} className="border-l-2 border-primary-foreground/20 pl-5">
              <div className="font-serif text-4xl md:text-5xl"><Counter value={s.v} suffix="+" /></div>
              <div className="mt-2 text-[11px] tracking-[0.3em] uppercase opacity-80">{s.k}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 4 — MISSION (reuse existing block) */}
      <section className="container-edge py-24 grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
        <div className="md:col-span-5">
          <div className="eyebrow mb-5">Our Mission</div>
          <h2 className="font-serif text-4xl md:text-5xl text-ink leading-tight">Empower the poorest of the poor.</h2>
        </div>
        <div className="md:col-span-7 md:pl-8 md:border-l border-border">
          <p className="font-serif text-xl md:text-2xl text-foreground/85 leading-snug">{cfg?.mission}</p>
        </div>
      </section>

      {/* 5 — FEATURED PROGRAMS */}
      {featured.length > 0 && (
        <section className="bg-muted/40 border-y border-border">
          <div className="container-edge py-20">
            <SectionHead eyebrow="Featured Programs" title="What we focus on right now" link="/projects" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {featured.map((p) => <ProjectCard key={p.id} project={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* 6 — CURRENT PROJECTS */}
      {ongoing.length > 0 && (
        <section className="container-edge py-20">
          <SectionHead eyebrow="Currently in motion" title="Ongoing projects" link="/projects" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {ongoing.map((p) => <ProjectCard key={p.id} project={p} />)}
          </div>
        </section>
      )}

      {/* 7 — COMPLETED */}
      {completed.length > 0 && (
        <section className="bg-muted/40 border-y border-border">
          <div className="container-edge py-20">
            <SectionHead eyebrow="What we've delivered" title="Completed projects" link="/projects" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {completed.map((p) => <ProjectCard key={p.id} project={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* 8 — ACTIVITY GALLERY */}
      {gallery.length > 0 && (
        <section className="container-edge py-20">
          <SectionHead eyebrow="Field moments" title="From our activities" link="/gallery" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {gallery.map((g) => (
              <div key={g.id} className="aspect-square overflow-hidden group">
                <img src={g.image} alt={g.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 9 — VOLUNTEER + 10 — CSR (side-by-side) */}
      <section className="container-edge py-20 grid grid-cols-1 md:grid-cols-2 gap-6">
        <CtaCard
          icon={UsersIcon}
          eyebrow="Volunteer with us"
          title="Trade four hours a month for stories that last."
          text="Mentor a student, run a health camp, write a story. We have a role that fits the time you have."
          to="/volunteer" cta="Become a volunteer" testId="cta-volunteer"
          bg="bg-card"
        />
        <CtaCard
          icon={Building2}
          eyebrow="Corporate CSR"
          title="Audit-ready CSR programmes mapped to SDGs."
          text="Tata Trusts, Azim Premji Foundation, Infosys Foundation already partner with us. We'd love to talk."
          to="/csr" cta="Explore partnership" testId="cta-csr"
          bg="bg-primary text-primary-foreground"
          dark
        />
      </section>

      {/* 11 — DONATION CTA */}
      <section className="bg-secondary text-secondary-foreground">
        <div className="container-edge py-20 flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left">
          <div>
            <h2 className="font-serif text-3xl md:text-5xl leading-tight">Sponsor a child, village, or programme.</h2>
            <p className="mt-3 max-w-xl opacity-95">From ₹500 a month, become a recurring sponsor — and watch quarterly reports turn into lasting change.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 justify-center">
            <Link to="/sponsor" data-testid="cta-sponsor" className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold uppercase tracking-wider bg-primary text-primary-foreground hover:opacity-90"><Heart className="w-4 h-4" /> Become a sponsor</Link>
            <Link to="/donate" data-testid="cta-donate" className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold uppercase tracking-wider border-2 border-secondary-foreground hover:bg-secondary-foreground hover:text-secondary">One-time donation</Link>
          </div>
        </div>
      </section>

      {/* 12 — LATEST NEWS */}
      {news.length > 0 && (
        <section className="container-edge py-20">
          <SectionHead eyebrow="Latest updates" title="News & Stories" link="/news" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {news.map((n) => (
              <Link key={n.id} to={`/news/${n.slug || n.id}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img src={n.cover_image} alt={n.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </div>
                <div className="mt-5">
                  <div className="text-[11px] tracking-[0.25em] uppercase text-secondary font-bold mb-2">{n.category || n.author}</div>
                  <h3 className="font-serif text-xl text-ink leading-tight group-hover:underline underline-offset-4">{n.title}</h3>
                  <p className="mt-2 text-sm text-foreground/75 line-clamp-2">{n.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 13 — UPCOMING EVENTS */}
      {events.length > 0 && (
        <section className="bg-muted/40 border-y border-border">
          <div className="container-edge py-20">
            <SectionHead eyebrow="Save the date" title="Upcoming events" link="/events" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {events.map((e) => (
                <Link key={e.id} to={`/events/${e.slug || e.id}`} className="group block bg-card border border-border">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    {e.cover_image && <img src={e.cover_image} alt={e.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />}
                  </div>
                  <div className="p-5">
                    <div className="text-xs text-muted-foreground inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{new Date(e.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
                    <h3 className="mt-2 font-serif text-xl text-ink group-hover:underline underline-offset-4">{e.title}</h3>
                    {e.location && <div className="mt-2 text-xs text-muted-foreground inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{e.location}</div>}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 14 — TESTIMONIALS */}
      {testimonials.length > 0 && (
        <section className="container-edge py-24">
          <SectionHead eyebrow="Voices from the field" title="What people say" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.id} className="bg-card border border-border p-7">
                <Quote className="w-7 h-7 text-secondary" />
                <p className="mt-4 font-serif text-lg text-ink leading-snug italic">"{t.quote}"</p>
                <div className="mt-6 flex items-center gap-3">
                  {t.photo && <img src={t.photo} alt={t.name} className="w-12 h-12 rounded-full object-cover" />}
                  <div>
                    <div className="font-medium text-ink text-sm">{t.name}</div>
                    {t.role && <div className="text-xs text-muted-foreground">{t.role}{t.location ? `, ${t.location}` : ""}</div>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 15 — PARTNERS */}
      {partners.length > 0 && (
        <section className="bg-muted/40 border-y border-border">
          <div className="container-edge py-16">
            <div className="eyebrow text-center mb-3">In partnership with</div>
            <h2 className="font-serif text-2xl md:text-3xl text-center text-ink mb-10">Trusted by funders, governments and CSR partners</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-8 items-center">
              {partners.map((p) => (
                <a key={p.id} href={p.website || "#"} target="_blank" rel="noopener noreferrer" className="block grayscale hover:grayscale-0 opacity-70 hover:opacity-100 transition">
                  <img src={p.logo} alt={p.name} className="max-h-12 mx-auto object-contain" />
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 16 — REPORTS PREVIEW */}
      {reports.length > 0 && (
        <section className="container-edge py-20">
          <SectionHead eyebrow="Transparency" title="Annual reports & downloads" link="/reports" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reports.map((d) => (
              <a key={d.id} href={d.file_url} target="_blank" rel="noopener noreferrer" className="group block bg-card border border-border p-6">
                <FileText className="w-7 h-7 text-secondary" />
                <h3 className="mt-4 font-serif text-xl text-ink">{d.title}</h3>
                {d.year && <div className="mt-1 text-xs text-muted-foreground">{d.year}</div>}
                <div className="mt-4 text-xs uppercase tracking-wider text-secondary font-semibold inline-flex items-center gap-1">Download <Download className="w-3.5 h-3.5" /></div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* 17 — CONTACT TEASER */}
      <section className="bg-primary text-primary-foreground">
        <div className="container-edge py-16 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="font-serif text-3xl md:text-4xl leading-tight">Let's talk.</h2>
            <p className="mt-3 opacity-90 max-w-md">A real human reads every message. Partnerships, press, volunteering — we'd love to hear from you.</p>
          </div>
          <Link to="/contact" className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold uppercase tracking-wider bg-primary-foreground text-primary"><Send className="w-4 h-4" /> Get in touch</Link>
        </div>
      </section>
    </div>
  );
}

function SectionHead({ eyebrow, title, link }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-12">
      <div>
        <div className="eyebrow mb-3">{eyebrow}</div>
        <h2 className="font-serif text-4xl md:text-5xl text-ink leading-tight">{title}</h2>
      </div>
      {link && <Link to={link} className="text-sm font-semibold editorial-link">View all →</Link>}
    </div>
  );
}

function CtaCard({ icon: Icon, eyebrow, title, text, to, cta, testId, bg, dark }) {
  return (
    <div className={`${bg} ${dark ? "" : "border border-border"} p-8 md:p-10 flex flex-col`}>
      <Icon className={`w-8 h-8 ${dark ? "opacity-80" : "text-secondary"}`} />
      <div className={`mt-5 eyebrow ${dark ? "opacity-80" : ""}`}>{eyebrow}</div>
      <h3 className={`mt-3 font-serif text-2xl md:text-3xl leading-tight ${dark ? "" : "text-ink"}`}>{title}</h3>
      <p className={`mt-4 text-sm leading-relaxed flex-1 ${dark ? "opacity-90" : "text-foreground/75"}`}>{text}</p>
      <Link to={to} data-testid={testId} className={`mt-6 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider w-fit px-5 py-2.5 ${dark ? "bg-primary-foreground text-primary" : "border-2 border-ink text-ink hover:bg-ink hover:text-primary-foreground"}`}>
        {cta} <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}

function HeroSlider({ cfg }) {
  const slides = cfg?.hero_slides?.length ? cfg.hero_slides : (cfg?.hero_image ? [cfg.hero_image] : []);
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const id = setInterval(() => setIdx((i) => (i + 1) % slides.length), 5000);
    return () => clearInterval(id);
  }, [slides.length]);

  return (
    <section className="relative h-[88vh] min-h-[600px] overflow-hidden">
      {slides.map((src, i) => (
        <img key={src + i} src={src} alt="" loading="eager" className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[1400ms] ${idx === i ? "opacity-100" : "opacity-0"}`} style={{ transform: idx === i ? "scale(1.05)" : "scale(1)", transition: "opacity 1.4s ease, transform 8s ease" }} />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
      <div className="relative h-full container-edge flex items-center">
        <div className="max-w-2xl text-white reveal">
          <div className="text-[11px] tracking-[0.35em] uppercase opacity-90 mb-6">Praja Pragati Trust · Since {cfg?.founded_year || 1983}</div>
          <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-[1.02]">{cfg?.hero_title || "Empowering Communities, Transforming Lives"}</h1>
          <p className="mt-7 text-base md:text-lg opacity-90 leading-relaxed max-w-xl">{cfg?.hero_subtitle}</p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link to="/donate" data-testid="hero-donate" className="btn-secondary"><Heart className="w-4 h-4" /> Donate Now</Link>
            <Link to="/volunteer" data-testid="hero-volunteer" className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold uppercase tracking-wider border-2 border-white text-white hover:bg-white hover:text-ink transition">Become a volunteer <ArrowRight className="w-4 h-4" /></Link>
          </div>
          <div className="mt-10 flex items-center gap-5 text-xs uppercase tracking-[0.25em] opacity-90">
            <span className="inline-flex items-center gap-2"><Sparkles className="w-4 h-4" /> 80G Tax Exempt</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">Registered Public Trust</span>
          </div>
        </div>
      </div>
      {slides.length > 1 && (
        <div className="absolute bottom-8 right-8 hidden md:flex items-center gap-2">
          {slides.map((_, i) => (
            <button key={i} onClick={() => setIdx(i)} aria-label={`slide ${i + 1}`} className={`h-1 transition-all ${idx === i ? "w-10 bg-white" : "w-5 bg-white/40 hover:bg-white/70"}`} />
          ))}
        </div>
      )}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/70 text-[10px] tracking-[0.3em] uppercase animate-bounce">Scroll ↓</div>
    </section>
  );
}

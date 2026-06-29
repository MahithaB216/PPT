import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import Counter from "@/components/site/Counter";
import ProjectCard from "@/components/site/ProjectCard";
import { ArrowRight, Heart, Sparkles } from "lucide-react";

export default function Home() {
  const [cfg, setCfg] = useState(null);
  const [projects, setProjects] = useState([]);
  const [news, setNews] = useState([]);

  useEffect(() => {
    api.get("/config").then((r) => setCfg(r.data));
    api.get("/projects", { params: { featured: true } }).then((r) => setProjects(r.data.slice(0, 3)));
    api.get("/news").then((r) => setNews(r.data.slice(0, 3)));
  }, []);

  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative bg-background border-b border-border overflow-hidden">
        <div className="container-edge grid grid-cols-1 lg:grid-cols-12 gap-12 py-16 md:py-24 items-center">
          <div className="lg:col-span-6 reveal">
            <div className="eyebrow mb-6" data-testid="hero-eyebrow">Praja Pragati Trust · Est. 2014</div>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-[1.02] text-ink">
              {cfg?.hero_title || "Empowering Communities, Transforming Lives"}
            </h1>
            <p className="mt-7 text-base md:text-lg text-foreground/75 leading-relaxed max-w-xl">
              {cfg?.hero_subtitle}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link to="/donate" data-testid="hero-donate" className="btn-secondary">
                <Heart className="w-4 h-4" /> Donate Now
              </Link>
              <Link to="/sponsor" data-testid="hero-sponsor" className="btn-outline">
                Become a Sponsor <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="mt-10 flex items-center gap-5 text-xs uppercase tracking-[0.25em] text-muted-foreground">
              <span className="inline-flex items-center gap-2"><Sparkles className="w-4 h-4 text-secondary" /> 80G Tax Exempt</span>
              <span className="hidden sm:inline-flex">·</span>
              <span className="hidden sm:inline">Registered Public Trust</span>
            </div>
          </div>

          <div className="lg:col-span-6 reveal">
            <div className="relative">
              <div className="absolute -top-6 -left-6 w-32 h-32 bg-secondary/15"></div>
              <div className="absolute -bottom-6 -right-6 w-40 h-40 bg-primary/10"></div>
              <div className="relative aspect-[4/5] overflow-hidden">
                <img
                  src={cfg?.hero_image || "https://images.unsplash.com/photo-1707721690544-781fe6ede937?crop=entropy&cs=srgb&fm=jpg&q=85"}
                  alt="PPT India in action"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* IMPACT STATS */}
      <section data-testid="impact-stats" className="bg-primary text-primary-foreground">
        <div className="container-edge py-16 md:py-20 grid grid-cols-2 md:grid-cols-4 gap-10">
          {[
            { label: "Patients served", value: cfg?.stat_people_helped ?? 25000 },
            { label: "Children educated", value: cfg?.stat_children_educated ?? 15000 },
            { label: "Families supported", value: cfg?.stat_families_supported ?? 10000 },
            { label: "Villages reached", value: cfg?.stat_villages_reached ?? 320 },
          ].map((s, i) => (
            <div key={i} className="border-l-2 border-primary-foreground/20 pl-5">
              <div className="font-serif text-5xl md:text-6xl">
                <Counter value={s.value} suffix="+" />
              </div>
              <div className="mt-2 text-[11px] tracking-[0.3em] uppercase opacity-80">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* MISSION */}
      <section className="container-edge py-24 grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
        <div className="md:col-span-5">
          <div className="eyebrow mb-5">Our Mission</div>
          <h2 className="font-serif text-4xl md:text-5xl text-ink leading-tight">
            Sustainable change, rooted in dignity.
          </h2>
        </div>
        <div className="md:col-span-7 md:pl-8 md:border-l border-border">
          <p className="font-serif text-2xl text-foreground/85 leading-snug">
            {cfg?.mission}
          </p>
          <p className="mt-6 text-foreground/75 leading-relaxed">
            For over a decade, Praja Pragati Trust has worked alongside India's most under-served communities — building schools where there were none, bringing healthcare to the last mile, restoring ecosystems with native trees, and helping women claim their economic agency.
          </p>
          <Link to="/about" data-testid="home-learn-more" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-ink editorial-link">
            Read our story <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* FEATURED PROJECTS */}
      <section className="bg-muted/40 border-y border-border">
        <div className="container-edge py-20">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
            <div>
              <div className="eyebrow mb-4">Currently in motion</div>
              <h2 className="font-serif text-4xl md:text-5xl text-ink leading-tight">Featured Projects</h2>
            </div>
            <Link to="/projects" data-testid="featured-view-all" className="text-sm font-semibold editorial-link">See all projects →</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIAL */}
      <section className="container-edge py-24 grid grid-cols-1 md:grid-cols-12 gap-12 items-center">
        <div className="md:col-span-5">
          <div className="relative aspect-[4/5] overflow-hidden">
            <img src="https://images.unsplash.com/photo-1766224242779-063be965105c?crop=entropy&cs=srgb&fm=jpg&q=85" alt="Community" className="absolute inset-0 w-full h-full object-cover" />
          </div>
        </div>
        <div className="md:col-span-7">
          <div className="eyebrow mb-5">A story from the field</div>
          <blockquote className="font-serif italic text-3xl md:text-4xl text-ink leading-snug">
            “The doctor's van came every Tuesday for a year. By the third month, my daughter no longer had to choose between school and her medicines.”
          </blockquote>
          <div className="mt-8 text-sm uppercase tracking-[0.25em] text-muted-foreground">
            Lakshmi Devi · Beneficiary, Karimnagar district
          </div>
        </div>
      </section>

      {/* NEWS */}
      <section className="bg-background border-t border-border">
        <div className="container-edge py-20">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
            <div>
              <div className="eyebrow mb-4">Latest updates</div>
              <h2 className="font-serif text-4xl md:text-5xl text-ink leading-tight">News & Stories</h2>
            </div>
            <Link to="/news" data-testid="news-view-all" className="text-sm font-semibold editorial-link">All news →</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {news.map((n) => (
              <Link key={n.id} to={`/news/${n.slug || n.id}`} data-testid={`news-card-${n.id}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img src={n.cover_image} alt={n.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </div>
                <div className="mt-5">
                  <div className="text-[11px] tracking-[0.25em] uppercase text-secondary font-bold mb-2">{n.author}</div>
                  <h3 className="font-serif text-xl text-ink leading-tight group-hover:underline underline-offset-4">{n.title}</h3>
                  <p className="mt-2 text-sm text-foreground/75 line-clamp-2">{n.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA STRIP */}
      <section className="bg-secondary text-secondary-foreground">
        <div className="container-edge py-16 md:py-20 flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left">
          <div>
            <h2 className="font-serif text-3xl md:text-5xl leading-tight">Stand with the people we serve.</h2>
            <p className="mt-3 text-base opacity-95 max-w-xl">Sponsor a child, a village, or a programme — and watch quarterly reports turn into lasting change.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 justify-center">
            <Link to="/sponsor" data-testid="cta-sponsor" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-semibold uppercase tracking-wider bg-primary text-primary-foreground hover:opacity-90">
              <Heart className="w-4 h-4" /> Become a sponsor
            </Link>
            <Link to="/donate" data-testid="cta-donate" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-semibold uppercase tracking-wider border-2 border-secondary-foreground hover:bg-secondary-foreground hover:text-secondary">
              One-time donation
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

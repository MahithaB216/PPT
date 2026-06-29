import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import PageHero from "@/components/site/PageHero";
import { Calendar, MapPin, ArrowRight } from "lucide-react";

export default function Events() {
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState("upcoming");

  useEffect(() => {
    api.get("/events").then((r) => setItems(r.data));
  }, []);

  const filtered = items.filter((e) => e.status === tab);

  return (
    <div data-testid="events-page">
      <PageHero
        eyebrow="Calendar"
        title="Events & community gatherings."
        subtitle="Workshops, awareness rallies, annual days and field celebrations — everywhere PPT shows up."
        image="https://pptindia.org/wp-content/uploads/2024/07/Consumer-day-celebration-1024x770.jpeg"
        testId="events-hero"
      />
      <section className="container-edge py-12">
        <div className="flex flex-wrap gap-2 mb-10">
          {["upcoming", "past", "cancelled"].map((t) => (
            <button
              key={t}
              data-testid={`events-tab-${t}`}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 text-xs uppercase tracking-[0.2em] border transition-colors ${
                tab === t ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"
              }`}
            >
              {t} ({items.filter((e) => e.status === t).length})
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground" data-testid="events-empty">No {tab} events right now.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((e) => (
              <Link key={e.id} to={`/events/${e.slug || e.id}`} data-testid={`event-${e.id}`} className="group block bg-card border border-border hover:border-primary/40">
                <div className="relative aspect-[4/3] overflow-hidden">
                  {e.cover_image && <img src={e.cover_image} alt={e.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />}
                  <div className="absolute top-3 left-3">
                    <span className={`pill ${e.status === "upcoming" ? "pill-ongoing" : "pill-completed"}`}>{e.status}</span>
                  </div>
                </div>
                <div className="p-5">
                  {e.category && <div className="text-[11px] tracking-[0.25em] uppercase text-secondary font-bold mb-2">{e.category}</div>}
                  <h3 className="font-serif text-xl text-ink group-hover:underline underline-offset-4">{e.title}</h3>
                  <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                    <div className="inline-flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{new Date(e.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
                    {e.location && <div className="inline-flex items-center gap-1.5 ml-3"><MapPin className="w-3.5 h-3.5" />{e.location}</div>}
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink editorial-link">
                    Details <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import { Calendar, MapPin, ArrowLeft, Share2 } from "lucide-react";

export default function EventDetail() {
  const { slug } = useParams();
  const [e, setE] = useState(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    api.get(`/events/${slug}`).then((r) => setE(r.data)).catch(() => setMissing(true));
  }, [slug]);

  if (missing) return (
    <div className="container-edge py-32 text-center" data-testid="event-not-found">
      <h1 className="font-serif text-4xl text-ink">Event not found</h1>
      <Link to="/events" className="mt-6 inline-flex items-center gap-2 editorial-link"><ArrowLeft className="w-4 h-4" /> All events</Link>
    </div>
  );
  if (!e) return <div className="py-32 text-center text-muted-foreground">Loading…</div>;

  return (
    <div data-testid="event-detail">
      <section className="relative h-[55vh] min-h-[380px] overflow-hidden">
        {e.cover_image && <img src={e.cover_image} alt={e.title} className="absolute inset-0 w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-black/75"></div>
        <div className="absolute inset-0 flex items-end">
          <div className="container-edge pb-10 text-white">
            <Link to="/events" className="text-sm editorial-link mb-4 inline-flex items-center gap-2"><ArrowLeft className="w-4 h-4" /> All events</Link>
            <div className="flex items-center gap-3 mb-3">
              <span className={`pill ${e.status === "upcoming" ? "pill-ongoing" : "pill-completed"}`}>{e.status}</span>
              {e.category && <span className="text-[11px] tracking-[0.3em] uppercase opacity-90">{e.category}</span>}
            </div>
            <h1 className="font-serif text-4xl md:text-6xl tracking-tight leading-tight">{e.title}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-6 text-sm opacity-90">
              <span className="inline-flex items-center gap-2"><Calendar className="w-4 h-4" />{new Date(e.event_date).toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" })}</span>
              {e.location && <span className="inline-flex items-center gap-2"><MapPin className="w-4 h-4" />{e.location}</span>}
            </div>
          </div>
        </div>
      </section>

      <section className="container-edge py-16 max-w-3xl">
        <p className="text-foreground/85 leading-relaxed whitespace-pre-line text-lg">{e.description}</p>
        <div className="mt-10 flex items-center gap-4">
          {e.rsvp_url && <a href={e.rsvp_url} target="_blank" rel="noopener noreferrer" className="btn-secondary">RSVP</a>}
          <button onClick={() => { if (navigator.share) navigator.share({ title: e.title, url: window.location.href }); }} className="btn-outline">
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>
      </section>
    </div>
  );
}

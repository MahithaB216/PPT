import React, { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import PageHero from "@/components/site/PageHero";

export default function Gallery() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    api.get("/gallery").then((r) => setItems(r.data));
  }, []);

  const categories = useMemo(() => {
    const s = new Set(items.map((i) => i.category).filter(Boolean));
    return ["all", ...Array.from(s)];
  }, [items]);

  const filtered = filter === "all" ? items : items.filter((i) => i.category === filter);

  return (
    <div data-testid="gallery-page">
      <PageHero
        eyebrow="Field moments"
        title="Faces, fields and futures."
        subtitle="A visual journal of our work — straight from village classrooms, healthcare camps and plantation drives."
        image="https://images.unsplash.com/photo-1593113598332-cd288d649433?crop=entropy&cs=srgb&fm=jpg&q=85"
        testId="gallery-hero"
      />

      <section className="container-edge py-12">
        <div className="flex flex-wrap gap-2 mb-10" data-testid="gallery-filters">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              data-testid={`gallery-filter-${c}`}
              className={`px-4 py-2 text-xs uppercase tracking-[0.2em] border transition-colors ${
                filter === c ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="py-20 text-center text-muted-foreground">No photos yet.</div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 [column-fill:_balance]">
            {filtered.map((g) => (
              <div key={g.id} className="mb-4 break-inside-avoid">
                <img src={g.image} alt={g.title} loading="lazy" className="w-full object-cover" />
                {g.title && <div className="mt-2 text-xs text-muted-foreground">{g.title}</div>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

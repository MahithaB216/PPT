import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import PageHero from "@/components/site/PageHero";

export default function News() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    api.get("/news", { params: { published: true } }).then((r) => setItems(r.data));
  }, []);

  return (
    <div data-testid="news-page">
      <PageHero
        eyebrow="From the field"
        title="News, stories & dispatches."
        subtitle="Updates from our programmes, voices from the communities we serve, and reflections from the field team."
        image="https://images.unsplash.com/photo-1631815589968-fdb09a223b1e?crop=entropy&cs=srgb&fm=jpg&q=85"
        testId="news-hero"
      />
      <section className="container-edge py-16">
        {items.length === 0 ? (
          <div className="py-20 text-center text-muted-foreground" data-testid="news-empty">No stories yet — check back soon.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {items.map((n) => (
              <Link key={n.id} to={`/news/${n.slug || n.id}`} data-testid={`news-item-${n.id}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img src={n.cover_image} alt={n.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </div>
                <div className="mt-5">
                  <div className="text-[11px] tracking-[0.25em] uppercase text-secondary font-bold mb-2">{n.author}</div>
                  <h3 className="font-serif text-2xl text-primary leading-snug group-hover:underline underline-offset-4">{n.title}</h3>
                  <p className="mt-3 text-sm text-foreground/75 line-clamp-3">{n.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import { ArrowLeft } from "lucide-react";

export default function NewsDetail() {
  const { slug } = useParams();
  const [item, setItem] = useState(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    api.get(`/news/${slug}`).then((r) => setItem(r.data)).catch(() => setMissing(true));
  }, [slug]);

  if (missing) {
    return (
      <div className="container-edge py-32 text-center" data-testid="news-not-found">
        <h1 className="font-serif text-4xl text-primary">Story not found</h1>
        <Link to="/news" className="mt-6 inline-flex items-center gap-2 editorial-link"><ArrowLeft className="w-4 h-4" /> All news</Link>
      </div>
    );
  }
  if (!item) return <div className="py-32 text-center text-muted-foreground">Loading…</div>;

  return (
    <article data-testid="news-detail-page" className="container-edge py-16 max-w-3xl">
      <Link to="/news" data-testid="news-back" className="inline-flex items-center gap-2 text-sm editorial-link"><ArrowLeft className="w-4 h-4" /> All news</Link>
      <div className="mt-8 text-[11px] tracking-[0.3em] uppercase text-secondary font-bold">{item.author}</div>
      <h1 className="mt-3 font-serif text-4xl md:text-5xl text-primary leading-tight">{item.title}</h1>
      <p className="mt-5 text-base md:text-lg text-foreground/75 leading-relaxed">{item.excerpt}</p>
      {item.cover_image && (
        <div className="mt-10 aspect-[16/9] overflow-hidden">
          <img src={item.cover_image} alt={item.title} className="w-full h-full object-cover" />
        </div>
      )}
      <div className="mt-10 text-foreground/85 leading-relaxed whitespace-pre-line">{item.body}</div>
    </article>
  );
}

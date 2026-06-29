import React, { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import PageHero from "@/components/site/PageHero";
import { FileText, Download, Calendar } from "lucide-react";

const CATEGORY_LABELS = {
  all: "All",
  annual_report: "Annual Reports",
  financial: "Financials",
  csr: "CSR",
  impact: "Impact",
  brochure: "Brochures",
  policy: "Policies",
  other: "Other",
};

export default function Reports() {
  const [docs, setDocs] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.get("/documents").then((r) => setDocs(r.data));
  }, []);

  const filtered = useMemo(() => {
    return docs.filter((d) => {
      if (filter !== "all" && d.category !== filter) return false;
      if (search && !`${d.title} ${d.description || ""}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [docs, filter, search]);

  return (
    <div data-testid="reports-page">
      <PageHero
        eyebrow="Transparency"
        title="Annual reports, audits & downloads."
        subtitle="Every rupee tracked. Every programme audited. Download what you need — annual reports, financials, CSR dossiers and impact studies."
        image="https://pptindia.org/wp-content/uploads/2024/07/TDP-Programs-1024x473.jpg"
        testId="reports-hero"
      />

      <section className="container-edge py-12">
        <div className="flex flex-col md:flex-row md:items-center gap-4 mb-10">
          <div className="flex flex-wrap gap-2 flex-1">
            {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
              <button
                key={k}
                data-testid={`docs-filter-${k}`}
                onClick={() => setFilter(k)}
                className={`px-4 py-2 text-xs uppercase tracking-[0.2em] border ${
                  filter === k ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            data-testid="docs-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reports…"
            className="border border-border bg-background px-4 py-2.5 text-sm w-full md:w-72 outline-none focus:border-ink"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="py-20 text-center text-muted-foreground">No documents match your filter.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((d) => (
              <a
                key={d.id}
                href={d.file_url}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`doc-${d.id}`}
                className="group block bg-card border border-border hover:border-ink/40 transition-colors"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                  {d.cover_image ? (
                    <img src={d.cover_image} alt={d.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <FileText className="w-12 h-12 text-muted-foreground" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3"><span className="pill pill-completed">{CATEGORY_LABELS[d.category] || d.category}</span></div>
                </div>
                <div className="p-5">
                  <h3 className="font-serif text-xl text-ink leading-snug">{d.title}</h3>
                  {d.description && <p className="mt-2 text-sm text-foreground/75 line-clamp-2">{d.description}</p>}
                  <div className="mt-4 flex items-center justify-between text-xs">
                    {d.year && <span className="inline-flex items-center gap-1 text-muted-foreground"><Calendar className="w-3.5 h-3.5" />{d.year}</span>}
                    <span className="inline-flex items-center gap-1 text-secondary font-semibold uppercase tracking-wider">Download <Download className="w-3.5 h-3.5" /></span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

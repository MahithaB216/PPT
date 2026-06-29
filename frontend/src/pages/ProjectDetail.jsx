import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import { MapPin, Users, ArrowLeft, Heart } from "lucide-react";

export default function ProjectDetail() {
  const { slug } = useParams();
  const [project, setProject] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    api.get(`/projects/${slug}`).then((r) => setProject(r.data)).catch(() => setNotFound(true));
  }, [slug]);

  if (notFound) {
    return (
      <div className="container-edge py-32 text-center" data-testid="project-not-found">
        <h1 className="font-serif text-4xl text-primary">Project not found</h1>
        <Link to="/projects" className="mt-6 inline-flex items-center gap-2 editorial-link">
          <ArrowLeft className="w-4 h-4" /> Back to projects
        </Link>
      </div>
    );
  }

  if (!project) return <div className="py-32 text-center text-muted-foreground">Loading…</div>;

  const statusClass =
    project.status === "ongoing" ? "pill-ongoing" : project.status === "completed" ? "pill-completed" : "pill-upcoming";

  return (
    <div data-testid="project-detail-page">
      <section className="relative h-[60vh] min-h-[420px] overflow-hidden">
        <img src={project.cover_image} alt={project.title} className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/40 to-black/70"></div>
        <div className="absolute inset-0 flex items-end">
          <div className="container-edge pb-12 text-white">
            <Link to="/projects" data-testid="project-back" className="inline-flex items-center gap-2 text-sm opacity-90 editorial-link mb-5">
              <ArrowLeft className="w-4 h-4" /> All projects
            </Link>
            <div className="flex items-center gap-3 mb-4">
              <span className={`pill ${statusClass}`}>{project.status}</span>
              {project.category && <span className="text-[11px] tracking-[0.3em] uppercase opacity-90">{project.category}</span>}
            </div>
            <h1 className="font-serif text-4xl md:text-6xl tracking-tight leading-tight max-w-3xl">{project.title}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-6 text-sm opacity-90">
              {project.location && <span className="inline-flex items-center gap-2"><MapPin className="w-4 h-4" />{project.location}</span>}
              {project.beneficiaries > 0 && <span className="inline-flex items-center gap-2"><Users className="w-4 h-4" />{project.beneficiaries.toLocaleString()} lives touched</span>}
            </div>
          </div>
        </div>
      </section>

      <section className="container-edge py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-8">
          <p className="font-serif text-2xl md:text-3xl text-primary leading-snug">{project.short_description}</p>
          <div className="mt-8 prose prose-stone max-w-none text-foreground/80 leading-relaxed whitespace-pre-line">
            {project.description}
          </div>

          {project.gallery && project.gallery.length > 0 && (
            <div className="mt-12 grid grid-cols-2 md:grid-cols-3 gap-4">
              {project.gallery.map((g, i) => (
                <img key={i} src={g} alt="" className="aspect-square object-cover w-full" />
              ))}
            </div>
          )}
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-24 border border-border bg-card p-7">
            <div className="eyebrow mb-3">Support this project</div>
            <p className="text-sm text-foreground/75 leading-relaxed">
              Your contribution directly funds this initiative. 100% utilisation, quarterly reporting, 80G receipts.
            </p>
            <Link to="/donate" data-testid="project-donate" className="btn-secondary mt-5 w-full">
              <Heart className="w-4 h-4" /> Donate now
            </Link>
            <div className="mt-6 pt-6 border-t border-border text-xs text-muted-foreground space-y-2">
              <div><span className="uppercase tracking-wider opacity-70">Status:</span> <span className="font-medium text-foreground">{project.status}</span></div>
              {project.location && <div><span className="uppercase tracking-wider opacity-70">Location:</span> <span className="font-medium text-foreground">{project.location}</span></div>}
              {project.beneficiaries > 0 && <div><span className="uppercase tracking-wider opacity-70">Lives:</span> <span className="font-medium text-foreground">{project.beneficiaries.toLocaleString()}</span></div>}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

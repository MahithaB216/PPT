import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Users } from "lucide-react";

export default function ProjectCard({ project }) {
  const statusClass =
    project.status === "ongoing"
      ? "pill-ongoing"
      : project.status === "completed"
      ? "pill-completed"
      : "pill-upcoming";

  return (
    <Link
      to={`/projects/${project.slug || project.id}`}
      data-testid={`project-card-${project.id}`}
      className="group block bg-card border border-border hover:border-primary/40 transition-all"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {project.cover_image ? (
          <img
            src={project.cover_image}
            alt={project.title}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">No image</div>
        )}
        <div className="absolute top-3 left-3">
          <span className={`pill ${statusClass}`} data-testid={`status-${project.status}`}>
            {project.status}
          </span>
        </div>
      </div>
      <div className="p-5">
        {project.category && (
          <div className="text-[11px] tracking-[0.25em] uppercase text-secondary font-bold mb-2">
            {project.category}
          </div>
        )}
        <h3 className="font-serif text-xl text-primary group-hover:underline underline-offset-4">
          {project.title}
        </h3>
        {project.short_description && (
          <p className="mt-2 text-sm text-foreground/75 line-clamp-2">{project.short_description}</p>
        )}
        <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
          {project.location && (
            <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{project.location}</span>
          )}
          {project.beneficiaries > 0 && (
            <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" />{project.beneficiaries.toLocaleString()} lives</span>
          )}
        </div>
      </div>
    </Link>
  );
}

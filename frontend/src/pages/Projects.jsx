import React, { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import PageHero from "@/components/site/PageHero";
import ProjectCard from "@/components/site/ProjectCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const STATUSES = [
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "upcoming", label: "Upcoming" },
];

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [tab, setTab] = useState("ongoing");

  useEffect(() => {
    api.get("/projects").then((r) => setProjects(r.data));
  }, []);

  const grouped = useMemo(() => {
    const out = { ongoing: [], completed: [], upcoming: [] };
    projects.forEach((p) => {
      if (out[p.status]) out[p.status].push(p);
    });
    return out;
  }, [projects]);

  return (
    <div data-testid="projects-page">
      <PageHero
        eyebrow="Our work"
        title="Projects in present, past and on the horizon."
        subtitle="Every project is co-designed with the community, monitored quarterly, and reported transparently. Filter by status to see what's live, what's done and what's next."
        image="https://images.unsplash.com/photo-1598335624134-5bceb5de202d?crop=entropy&cs=srgb&fm=jpg&q=85"
        testId="projects-hero"
      />

      <section className="container-edge py-16">
        <Tabs value={tab} onValueChange={setTab} data-testid="projects-tabs">
          <TabsList className="bg-muted/60 p-1 h-auto inline-flex gap-1">
            {STATUSES.map((s) => (
              <TabsTrigger
                key={s.value}
                value={s.value}
                data-testid={`tab-${s.value}`}
                className="text-xs uppercase tracking-[0.2em] px-5 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-sm"
              >
                {s.label} <span className="ml-2 opacity-70">({grouped[s.value].length})</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {STATUSES.map((s) => (
            <TabsContent key={s.value} value={s.value} className="mt-10">
              {grouped[s.value].length === 0 ? (
                <div data-testid={`empty-${s.value}`} className="py-16 text-center text-muted-foreground">
                  No {s.label.toLowerCase()} projects yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {grouped[s.value].map((p) => (
                    <ProjectCard key={p.id} project={p} />
                  ))}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </div>
  );
}

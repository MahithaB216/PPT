import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import PageHero from "@/components/site/PageHero";
import { Linkedin, Mail } from "lucide-react";

const SECTIONS = [
  { key: "leadership", title: "Leadership" },
  { key: "board", title: "Board of Trustees" },
  { key: "volunteer", title: "Volunteers" },
];

export default function Team() {
  const [members, setMembers] = useState([]);

  useEffect(() => {
    api.get("/team").then((r) => setMembers(r.data));
  }, []);

  return (
    <div data-testid="team-page">
      <PageHero
        eyebrow="The people"
        title="Behind every village, a small army of believers."
        subtitle="Our team blends decades of grassroots experience with rigorous monitoring, and meets every quarter at the village level — not the boardroom."
        image="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?crop=entropy&cs=srgb&fm=jpg&q=85"
        testId="team-hero"
      />

      <section className="container-edge py-16 space-y-20">
        {SECTIONS.map((s) => {
          const list = members.filter((m) => m.category === s.key);
          if (list.length === 0) return null;
          return (
            <div key={s.key}>
              <div className="eyebrow mb-4">{s.title}</div>
              <h2 className="font-serif text-3xl md:text-4xl text-primary leading-tight mb-10">
                {s.title === "Leadership" ? "The team running it day to day." : s.title === "Board of Trustees" ? "Our governing minds." : "Hands on the ground."}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
                {list.map((m) => (
                  <div key={m.id} data-testid={`team-${m.id}`} className="group">
                    <div className="relative aspect-[3/4] overflow-hidden bg-muted">
                      <img src={m.photo} alt={m.name} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </div>
                    <h3 className="mt-4 font-serif text-xl text-primary">{m.name}</h3>
                    <div className="text-[11px] tracking-[0.25em] uppercase text-secondary font-bold mt-1">{m.role}</div>
                    {m.bio && <p className="mt-2 text-sm text-foreground/75 leading-relaxed">{m.bio}</p>}
                    <div className="mt-3 flex items-center gap-3">
                      {m.linkedin && <a href={m.linkedin} aria-label="linkedin" className="text-muted-foreground hover:text-primary"><Linkedin className="w-4 h-4" /></a>}
                      {m.email && <a href={`mailto:${m.email}`} aria-label="email" className="text-muted-foreground hover:text-primary"><Mail className="w-4 h-4" /></a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

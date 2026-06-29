import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import PageHero from "@/components/site/PageHero";

export default function About() {
  const [cfg, setCfg] = useState(null);
  useEffect(() => {
    api.get("/config").then((r) => setCfg(r.data));
  }, []);

  return (
    <div data-testid="about-page">
      <PageHero
        eyebrow="Who we are"
        title="A grassroots trust with a global standard."
        subtitle="Praja Pragati Trust was founded in 2014 by a small circle of doctors, teachers and farmers who refused to accept that geography should determine destiny."
        image="https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?crop=entropy&cs=srgb&fm=jpg&q=85"
        testId="about-hero"
      />

      <section className="container-edge py-20 grid grid-cols-1 md:grid-cols-2 gap-14">
        <div>
          <div className="eyebrow mb-4">Mission</div>
          <h2 className="font-serif text-3xl md:text-4xl text-primary leading-tight">Empower the poorest of the poor.</h2>
          <p className="mt-6 text-foreground/80 leading-relaxed">{cfg?.mission}</p>
        </div>
        <div>
          <div className="eyebrow mb-4">Vision</div>
          <h2 className="font-serif text-3xl md:text-4xl text-primary leading-tight">A self-reliant, dignified India.</h2>
          <p className="mt-6 text-foreground/80 leading-relaxed">{cfg?.vision}</p>
        </div>
      </section>

      <section className="bg-muted/40 border-y border-border">
        <div className="container-edge py-20">
          <div className="eyebrow mb-4">Our Journey</div>
          <h2 className="font-serif text-4xl md:text-5xl text-primary leading-tight mb-12">From a single village to four states.</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { year: "2014", title: "Founded in Hyderabad", text: "A handful of doctors and teachers register PPT to serve drought-affected villages in Telangana." },
              { year: "2016", title: "First Healthcare Camp", text: "Mobile medical unit launches — 4,000 patients seen in the first year." },
              { year: "2018", title: "Education Centres", text: "Free after-school learning centres open in 12 districts; 5,000 children enrolled." },
              { year: "2021", title: "Women's Cooperative", text: "Livelihood programme launches — 10,000 women trained and credit-linked in three years." },
              { year: "2023", title: "Million Trees Pledge", text: "Cross-state plantation drive begins; 250,000 saplings in 18 months." },
              { year: "2026", title: "Career Guidance Programme", text: "Launching a national mentorship initiative for first-generation students." },
            ].map((t, i) => (
              <div key={i} className="bg-card border border-border p-6">
                <div className="text-[11px] tracking-[0.3em] uppercase text-secondary font-bold">{t.year}</div>
                <h3 className="mt-2 font-serif text-2xl text-primary">{t.title}</h3>
                <p className="mt-3 text-sm text-foreground/75 leading-relaxed">{t.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-edge py-24">
        <div className="eyebrow mb-4">Values</div>
        <h2 className="font-serif text-4xl md:text-5xl text-primary leading-tight mb-10">What we hold sacred.</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { t: "Dignity first", d: "Aid that lifts, never pities. Every programme is co-designed with the people it serves." },
            { t: "Radical transparency", d: "Every rupee accounted for. Field-level reports published quarterly." },
            { t: "Patient compounding", d: "We stay for decades, not photo ops. Change compounds when communities trust." },
          ].map((v, i) => (
            <div key={i} className="border-t-2 border-primary pt-6">
              <h3 className="font-serif text-2xl text-primary">{v.t}</h3>
              <p className="mt-3 text-foreground/75 leading-relaxed">{v.d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

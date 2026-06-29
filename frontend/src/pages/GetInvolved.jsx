import React from "react";
import { Link } from "react-router-dom";
import PageHero from "@/components/site/PageHero";
import { Heart, Users, Handshake, ArrowRight } from "lucide-react";

const ways = [
  {
    icon: Heart,
    title: "Donate",
    text: "Every rupee is tracked and reaches the field. 80G tax-exempt receipts issued for every contribution.",
    cta: "Make a donation",
    to: "/donate",
    testId: "involve-donate",
  },
  {
    icon: Users,
    title: "Volunteer",
    text: "Spend a weekend or a season with us. Whether you teach, build, code or simply listen — there's work that needs your hands.",
    cta: "Apply to volunteer",
    to: "/contact",
    testId: "involve-volunteer",
  },
  {
    icon: Handshake,
    title: "Partner / CSR",
    text: "Corporate partners co-design programmes, sponsor cohorts and adopt villages. We submit quarterly impact reports.",
    cta: "Become a partner",
    to: "/contact",
    testId: "involve-partner",
  },
];

export default function GetInvolved() {
  return (
    <div data-testid="involved-page">
      <PageHero
        eyebrow="Walk with us"
        title="Three ways to stand with the people we serve."
        subtitle="From a one-time donation to a multi-year CSR partnership — there's a place for everyone in this story."
        image="https://images.unsplash.com/photo-1489942986787-cded4ecf962e?crop=entropy&cs=srgb&fm=jpg&q=85"
        testId="involved-hero"
      />

      <section className="container-edge py-16 grid grid-cols-1 md:grid-cols-3 gap-8">
        {ways.map((w) => (
          <div key={w.title} className="border border-border p-8 bg-card flex flex-col">
            <w.icon className="w-7 h-7 text-secondary" />
            <h3 className="mt-5 font-serif text-3xl text-primary">{w.title}</h3>
            <p className="mt-3 text-sm text-foreground/75 leading-relaxed flex-1">{w.text}</p>
            <Link to={w.to} data-testid={w.testId} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary editorial-link">
              {w.cta} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ))}
      </section>
    </div>
  );
}

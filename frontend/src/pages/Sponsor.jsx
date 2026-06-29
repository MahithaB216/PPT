import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { formatApiError } from "@/lib/api";
import PageHero from "@/components/site/PageHero";
import { Heart, Sparkles, ShieldCheck, Check } from "lucide-react";
import { toast } from "sonner";

const TIERS = [
  {
    id: "child",
    title: "Sponsor a Child",
    monthly: 500,
    image: "https://images.unsplash.com/photo-1489942986787-cded4ecf962e?crop=entropy&cs=srgb&fm=jpg&q=85&w=900",
    benefits: [
      "Cover one child's school supplies & tutoring",
      "Quarterly progress letter from the child",
      "Annual report card and growth photos",
    ],
  },
  {
    id: "village",
    title: "Sponsor a Village",
    monthly: 2500,
    image: "https://images.unsplash.com/photo-1766224242779-063be965105c?crop=entropy&cs=srgb&fm=jpg&q=85&w=900",
    featured: true,
    benefits: [
      "Fund a village's healthcare camp month-on-month",
      "Quarterly impact dossier with patient stats",
      "Invitation to a yearly village visit",
    ],
  },
  {
    id: "project",
    title: "Sponsor a Project",
    monthly: 10000,
    image: "https://images.unsplash.com/photo-1598335624134-5bceb5de202d?crop=entropy&cs=srgb&fm=jpg&q=85&w=900",
    benefits: [
      "Adopt a programme (education, environment, livelihood)",
      "Monthly utilisation & impact report",
      "Co-branding on programme communications (optional)",
    ],
  },
];

const FREQUENCIES = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
];

export default function Sponsor() {
  const [params] = useSearchParams();
  const [selected, setSelected] = useState(TIERS.find((t) => t.id === params.get("tier")) || null);
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    tier: "child",
    amount: 500,
    frequency: "monthly",
    project_id: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    api.get("/projects").then((r) => setProjects(r.data));
  }, []);

  const pickTier = (t) => {
    setSelected(t);
    setForm((f) => ({ ...f, tier: t.id, amount: t.monthly }));
    document.getElementById("sponsor-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const project = projects.find((p) => p.id === form.project_id);
      await api.post("/sponsorships", {
        ...form,
        amount: parseInt(form.amount, 10),
        project_id: form.project_id || null,
        project_title: project ? project.title : null,
      });
      setDone(true);
      toast.success("Thank you — we'll reach out within 2 working days.");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="sponsor-page">
      <PageHero
        eyebrow="Recurring giving"
        title="Sponsor a child, a village, a project."
        subtitle="One-time gifts solve a moment. Recurring sponsorships rebuild a future. Choose a tier — we'll match you with a child, village or programme and report back every quarter."
        image="https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?crop=entropy&cs=srgb&fm=jpg&q=85"
        testId="sponsor-hero"
      />

      {/* TIERS */}
      <section className="container-edge py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {TIERS.map((t) => (
            <div
              key={t.id}
              data-testid={`tier-${t.id}`}
              className={`relative flex flex-col bg-card border ${
                t.featured ? "border-secondary shadow-[0_6px_30px_-12px_rgba(200,90,60,0.35)]" : "border-border"
              }`}
            >
              {t.featured && (
                <div className="absolute -top-3 left-6 bg-secondary text-secondary-foreground text-[10px] tracking-[0.3em] uppercase px-3 py-1 font-bold">
                  Most chosen
                </div>
              )}
              <div className="aspect-[4/3] overflow-hidden">
                <img src={t.image} alt={t.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-7 flex flex-col flex-1">
                <h3 className="font-serif text-2xl text-ink">{t.title}</h3>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-serif text-4xl text-ink">₹{t.monthly.toLocaleString()}</span>
                  <span className="text-sm text-muted-foreground">/ month</span>
                </div>
                <ul className="mt-5 space-y-2.5 text-sm text-foreground/80 flex-1">
                  {t.benefits.map((b) => (
                    <li key={b} className="flex gap-2"><Check className="w-4 h-4 mt-0.5 text-secondary shrink-0" /> {b}</li>
                  ))}
                </ul>
                <button
                  data-testid={`pick-${t.id}`}
                  onClick={() => pickTier(t)}
                  className={t.featured ? "btn-secondary mt-6 w-full" : "btn-outline mt-6 w-full"}
                >
                  <Heart className="w-4 h-4" /> Choose this tier
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FORM */}
      <section id="sponsor-form" className="bg-muted/40 border-y border-border">
        <div className="container-edge py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <div className="eyebrow mb-3">Pledge your support</div>
            <h2 className="font-serif text-4xl text-ink leading-tight">Tell us how you'd like to give.</h2>
            <p className="mt-5 text-foreground/75 leading-relaxed">
              We collect pledges first and reach out within 2 working days to set up your recurring donation via Razorpay, bank standing instruction, or UPI auto-pay — whichever works best for you.
            </p>
            <div className="mt-8 space-y-4 text-sm">
              <div className="flex items-start gap-3"><ShieldCheck className="w-5 h-5 text-secondary shrink-0 mt-0.5" /><span><strong>80G tax exemption</strong> on every contribution</span></div>
              <div className="flex items-start gap-3"><Sparkles className="w-5 h-5 text-secondary shrink-0 mt-0.5" /><span><strong>Quarterly impact reports</strong> mailed to you</span></div>
              <div className="flex items-start gap-3"><Heart className="w-5 h-5 text-secondary shrink-0 mt-0.5" /><span><strong>Cancel anytime</strong> — no contracts, no penalties</span></div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {done ? (
              <div data-testid="sponsor-success" className="bg-card border border-border p-10 text-center">
                <div className="w-14 h-14 mx-auto rounded-full bg-secondary/15 text-secondary flex items-center justify-center">
                  <Heart className="w-7 h-7" />
                </div>
                <h3 className="mt-5 font-serif text-3xl text-ink">Thank you.</h3>
                <p className="mt-3 text-foreground/75 max-w-md mx-auto">
                  Your pledge is recorded. A team member will reach out within 2 working days to set up your contribution.
                </p>
              </div>
            ) : (
              <form onSubmit={submit} data-testid="sponsor-form-el" className="bg-card border border-border p-8 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {TIERS.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      data-testid={`form-tier-${t.id}`}
                      onClick={() => setForm({ ...form, tier: t.id, amount: t.monthly })}
                      className={`px-4 py-3 border text-sm font-semibold uppercase tracking-wider ${
                        form.tier === t.id ? "bg-ink text-primary-foreground border-ink" : "border-border hover:bg-muted"
                      }`}
                    >
                      {t.title.replace("Sponsor a ", "")}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <FormField label="Full name *">
                    <input data-testid="sp-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="sp-input" />
                  </FormField>
                  <FormField label="Email *">
                    <input data-testid="sp-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="sp-input" />
                  </FormField>
                  <FormField label="Phone">
                    <input data-testid="sp-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="sp-input" />
                  </FormField>
                  <FormField label="Frequency">
                    <select data-testid="sp-frequency" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} className="sp-input">
                      {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                  </FormField>
                  <FormField label="Amount (₹) *">
                    <input data-testid="sp-amount" type="number" min={100} required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="sp-input" />
                  </FormField>
                  <FormField label="Sponsor a specific project (optional)">
                    <select data-testid="sp-project" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} className="sp-input">
                      <option value="">— No preference —</option>
                      {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                    </select>
                  </FormField>
                </div>

                <FormField label="A message for our team (optional)">
                  <textarea data-testid="sp-message" rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="sp-input" />
                </FormField>

                <button data-testid="sp-submit" type="submit" disabled={submitting} className="btn-secondary w-full">
                  <Heart className="w-4 h-4" /> {submitting ? "Submitting…" : `Pledge ₹${parseInt(form.amount || 0, 10).toLocaleString()} ${form.frequency}`}
                </button>
                <div className="text-[11px] text-muted-foreground text-center">Your pledge is non-binding until you confirm with our team. 80G receipts on every contribution.</div>
              </form>
            )}
          </div>
        </div>
      </section>

      <style>{`.sp-input{width:100%;border:1px solid hsl(var(--border));background:hsl(var(--background));padding:0.65rem 0.9rem;font-size:0.875rem;outline:none;}.sp-input:focus{border-color:hsl(var(--ink));}`}</style>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <div>
      <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">{label}</label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import PageHero from "@/components/site/PageHero";
import { MapPin, Clock, Heart, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

const SKILL_OPTIONS = ["mentoring", "teaching", "medical training", "first aid", "writing", "social media", "design", "data entry", "fundraising", "translation"];

export default function Volunteer() {
  const [opps, setOpps] = useState([]);
  const [form, setForm] = useState({ name: "", email: "", phone: "", city: "", availability: "weekends", interest_area: "", skills: [], message: "" });
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/volunteers/opportunities", { params: { active: true } }).then((r) => setOpps(r.data));
  }, []);

  const toggleSkill = (s) => setForm((f) => ({ ...f, skills: f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s] }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/volunteers/apply", form);
      setDone(true);
      toast.success("Application received");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="volunteer-page">
      <PageHero
        eyebrow="Get involved"
        title="Volunteer with PPT India."
        subtitle="A weekend or a season — your time turns into careers built, illnesses prevented, and trees that outlive us all."
        image="https://pptindia.org/wp-content/uploads/2024/07/Career-guidance-Holland-code-test-1024x460.jpeg"
        testId="volunteer-hero"
      />

      <section className="container-edge py-16">
        <div className="eyebrow mb-4">Open opportunities</div>
        <h2 className="font-serif text-3xl md:text-4xl text-ink leading-tight mb-10">Find a role that fits you.</h2>
        {opps.length === 0 ? (
          <div className="py-10 text-muted-foreground">No active opportunities right now — submit a general application below and we'll match you.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {opps.map((o) => (
              <div key={o.id} data-testid={`opp-${o.id}`} className="bg-card border border-border p-6">
                <h3 className="font-serif text-xl text-ink">{o.title}</h3>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  {o.location && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{o.location}</span>}
                  {o.commitment && <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{o.commitment}</span>}
                </div>
                <p className="mt-4 text-sm text-foreground/80 leading-relaxed">{o.description}</p>
                {o.skills_required?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {o.skills_required.map((s) => (
                      <span key={s} className="text-[10px] uppercase tracking-wider px-2 py-1 bg-muted">{s}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section id="apply" className="bg-muted/40 border-y border-border">
        <div className="container-edge py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <div className="eyebrow mb-3">Apply</div>
            <h2 className="font-serif text-4xl text-ink leading-tight">Tell us about yourself.</h2>
            <p className="mt-5 text-foreground/75 leading-relaxed">We review every application personally and reach out within 5 working days with a fit and next steps.</p>
            <ul className="mt-8 space-y-3 text-sm">
              <li className="flex gap-3"><Heart className="w-5 h-5 text-secondary shrink-0" /><span><strong>Real impact</strong> — your hours directly translate into programmes</span></li>
              <li className="flex gap-3"><CheckCircle2 className="w-5 h-5 text-secondary shrink-0" /><span><strong>Certificates</strong> for sustained engagement</span></li>
              <li className="flex gap-3"><Send className="w-5 h-5 text-secondary shrink-0" /><span><strong>Flexible commitments</strong> — remote, weekend or full-time</span></li>
            </ul>
          </div>

          <div className="lg:col-span-7">
            {done ? (
              <div data-testid="vol-success" className="bg-card border border-border p-10 text-center">
                <CheckCircle2 className="w-12 h-12 mx-auto text-secondary" />
                <h3 className="mt-4 font-serif text-3xl text-ink">Application received.</h3>
                <p className="mt-3 text-foreground/75">We'll reach out within 5 working days. Thank you for choosing to walk with us.</p>
              </div>
            ) : (
              <form onSubmit={submit} data-testid="vol-form" className="bg-card border border-border p-8 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Field label="Full name *"><input data-testid="vol-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="vf" /></Field>
                  <Field label="Email *"><input data-testid="vol-email" required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="vf" /></Field>
                  <Field label="Phone"><input data-testid="vol-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="vf" /></Field>
                  <Field label="City"><input data-testid="vol-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="vf" /></Field>
                  <Field label="Availability">
                    <select data-testid="vol-avail" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} className="vf">
                      <option value="weekends">Weekends</option>
                      <option value="weekdays">Weekdays</option>
                      <option value="evenings">Evenings</option>
                      <option value="flexible">Flexible</option>
                      <option value="full-time">Full-time</option>
                    </select>
                  </Field>
                  <Field label="Interest area"><input data-testid="vol-interest" value={form.interest_area} onChange={(e) => setForm({ ...form, interest_area: e.target.value })} placeholder="Education / Health / Environment…" className="vf" /></Field>
                </div>

                <div>
                  <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Your skills</label>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {SKILL_OPTIONS.map((s) => (
                      <button type="button" key={s} data-testid={`skill-${s.replace(/\s+/g, "-")}`} onClick={() => toggleSkill(s)} className={`px-3 py-1.5 text-xs uppercase tracking-wider border ${form.skills.includes(s) ? "bg-ink text-primary-foreground border-ink" : "border-border hover:bg-muted"}`}>{s}</button>
                    ))}
                  </div>
                </div>

                <Field label="Anything else you'd like us to know?"><textarea data-testid="vol-message" rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="vf" /></Field>

                <button data-testid="vol-submit" type="submit" disabled={busy} className="btn-primary w-full">
                  {busy ? "Submitting…" : <>Submit application <Send className="w-4 h-4" /></>}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <style>{`.vf{width:100%;border:1px solid hsl(var(--border));background:hsl(var(--background));padding:0.65rem 0.9rem;font-size:0.875rem;outline:none;}.vf:focus{border-color:hsl(var(--ink));}`}</style>
    </div>
  );
}

function Field({ label, children }) {
  return <div><label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">{label}</label><div className="mt-2">{children}</div></div>;
}

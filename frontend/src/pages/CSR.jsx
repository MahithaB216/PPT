import React, { useState } from "react";
import api, { formatApiError } from "@/lib/api";
import PageHero from "@/components/site/PageHero";
import { Building2, Target, FileDown, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

const SDGS = ["No Poverty", "Zero Hunger", "Good Health", "Quality Education", "Gender Equality", "Clean Water", "Climate Action", "Decent Work", "Life on Land"];
const BUDGETS = ["< ₹5 Lakhs", "₹5–25 Lakhs", "₹25–100 Lakhs", "₹1–5 Crores", "> ₹5 Crores"];

export default function CSR() {
  const [form, setForm] = useState({ company: "", contact_name: "", email: "", phone: "", designation: "", budget_range: "", sdg_focus: [], message: "" });
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const toggleSdg = (s) => setForm((f) => ({ ...f, sdg_focus: f.sdg_focus.includes(s) ? f.sdg_focus.filter((x) => x !== s) : [...f.sdg_focus, s] }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/csr/inquiries", form);
      setDone(true);
      toast.success("Inquiry received");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="csr-page">
      <PageHero
        eyebrow="Corporate partnership"
        title="CSR with measurable impact."
        subtitle="Partner with PPT for grassroots-deep, audit-ready CSR programmes mapped to UN Sustainable Development Goals."
        image="https://pptindia.org/wp-content/uploads/2024/07/TDP-Programs-1024x473.jpg"
        testId="csr-hero"
      />

      <section className="container-edge py-16 grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          { icon: Target, title: "SDG Mapping", text: "Every programme is mapped to one or more UN SDGs with measurable KPIs." },
          { icon: Building2, title: "Audit-ready", text: "Quarterly utilisation, third-party audits, CSR-compliant documentation." },
          { icon: FileDown, title: "Co-branding", text: "Co-branded reports, field visits, employee engagement and storytelling collateral." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="bg-card border border-border p-7">
            <Icon className="w-7 h-7 text-secondary" />
            <h3 className="mt-4 font-serif text-2xl text-ink">{title}</h3>
            <p className="mt-3 text-sm text-foreground/75 leading-relaxed">{text}</p>
          </div>
        ))}
      </section>

      <section className="bg-muted/40 border-y border-border">
        <div className="container-edge py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <div className="eyebrow mb-3">Talk to us</div>
            <h2 className="font-serif text-4xl text-ink leading-tight">Let's design a programme together.</h2>
            <p className="mt-5 text-foreground/75 leading-relaxed">Share what your company cares about — we'll respond within 3 working days with a fit, a draft programme outline and references from similar partnerships.</p>
            <div className="mt-8 p-5 bg-card border border-border">
              <div className="eyebrow mb-2">Already partnered with</div>
              <div className="text-sm text-foreground/80">Tata Trusts · Azim Premji Foundation · Infosys Foundation · Govt. of Telangana & AP</div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {done ? (
              <div data-testid="csr-success" className="bg-card border border-border p-10 text-center">
                <CheckCircle2 className="w-12 h-12 mx-auto text-secondary" />
                <h3 className="mt-4 font-serif text-3xl text-ink">We'll be in touch.</h3>
                <p className="mt-3 text-foreground/75">Our partnerships team will reach out within 3 working days.</p>
              </div>
            ) : (
              <form onSubmit={submit} data-testid="csr-form" className="bg-card border border-border p-8 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <CSField label="Company *"><input data-testid="csr-company" required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="cf" /></CSField>
                  <CSField label="Contact name *"><input data-testid="csr-name" required value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} className="cf" /></CSField>
                  <CSField label="Work email *"><input data-testid="csr-email" required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="cf" /></CSField>
                  <CSField label="Phone"><input data-testid="csr-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="cf" /></CSField>
                  <CSField label="Your designation"><input data-testid="csr-designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="cf" /></CSField>
                  <CSField label="Indicative budget">
                    <select data-testid="csr-budget" value={form.budget_range} onChange={(e) => setForm({ ...form, budget_range: e.target.value })} className="cf">
                      <option value="">— Select —</option>
                      {BUDGETS.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </CSField>
                </div>

                <div>
                  <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">SDG focus areas</label>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {SDGS.map((s) => (
                      <button type="button" key={s} data-testid={`sdg-${s.toLowerCase().replace(/\s+/g, "-")}`} onClick={() => toggleSdg(s)} className={`px-3 py-1.5 text-xs uppercase tracking-wider border ${form.sdg_focus.includes(s) ? "bg-ink text-primary-foreground border-ink" : "border-border hover:bg-muted"}`}>{s}</button>
                    ))}
                  </div>
                </div>

                <CSField label="Tell us about your CSR goals"><textarea data-testid="csr-message" rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="cf" /></CSField>

                <button data-testid="csr-submit" type="submit" disabled={busy} className="btn-primary w-full">
                  {busy ? "Submitting…" : <>Submit inquiry <Send className="w-4 h-4" /></>}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <style>{`.cf{width:100%;border:1px solid hsl(var(--border));background:hsl(var(--background));padding:0.65rem 0.9rem;font-size:0.875rem;outline:none;}.cf:focus{border-color:hsl(var(--ink));}`}</style>
    </div>
  );
}

function CSField({ label, children }) {
  return <div><label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">{label}</label><div className="mt-2">{children}</div></div>;
}

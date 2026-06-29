import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import PageHero from "@/components/site/PageHero";
import { Mail, MapPin, Phone, Send } from "lucide-react";
import { toast } from "sonner";

export default function Contact() {
  const [cfg, setCfg] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/config").then((r) => setCfg(r.data));
  }, []);

  const handle = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/contact", form);
      toast.success("Message sent. We'll get back to you within 2 working days.");
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed to send");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div data-testid="contact-page">
      <PageHero
        eyebrow="Reach us"
        title="Let's talk."
        subtitle="Whether you're a journalist, a partner, a donor or a volunteer — write to us, and a real human will reply."
        image="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?crop=entropy&cs=srgb&fm=jpg&q=85"
        testId="contact-hero"
      />

      <section className="container-edge py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="eyebrow mb-3">Office</div>
            <h2 className="font-serif text-3xl text-primary">Headquarters</h2>
            <div className="mt-4 space-y-3 text-sm">
              {cfg?.contact_address && <div className="flex gap-3 items-start"><MapPin className="w-4 h-4 mt-0.5 text-secondary" /><span>{cfg.contact_address}</span></div>}
              {cfg?.contact_phone && <div className="flex gap-3 items-center"><Phone className="w-4 h-4 text-secondary" /><a className="editorial-link" href={`tel:${cfg.contact_phone}`}>{cfg.contact_phone}</a></div>}
              {cfg?.contact_email && <div className="flex gap-3 items-center"><Mail className="w-4 h-4 text-secondary" /><a className="editorial-link" href={`mailto:${cfg.contact_email}`}>{cfg.contact_email}</a></div>}
            </div>
          </div>
          <div className="border border-border bg-muted/30 p-6">
            <div className="eyebrow mb-2">Office Hours</div>
            <div className="text-sm text-foreground/80">Monday – Saturday · 10:00 AM – 6:00 PM IST</div>
          </div>
        </div>

        <form onSubmit={submit} data-testid="contact-form" className="lg:col-span-7 border border-border bg-card p-8 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Name *</label>
              <input data-testid="contact-name" required value={form.name} onChange={handle("name")} className="mt-2 w-full border border-border bg-background px-4 py-3 outline-none focus:border-primary text-sm" />
            </div>
            <div>
              <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Email *</label>
              <input data-testid="contact-email" required type="email" value={form.email} onChange={handle("email")} className="mt-2 w-full border border-border bg-background px-4 py-3 outline-none focus:border-primary text-sm" />
            </div>
            <div>
              <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Phone</label>
              <input data-testid="contact-phone" value={form.phone} onChange={handle("phone")} className="mt-2 w-full border border-border bg-background px-4 py-3 outline-none focus:border-primary text-sm" />
            </div>
            <div>
              <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Subject</label>
              <input data-testid="contact-subject" value={form.subject} onChange={handle("subject")} className="mt-2 w-full border border-border bg-background px-4 py-3 outline-none focus:border-primary text-sm" />
            </div>
          </div>
          <div>
            <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Message *</label>
            <textarea data-testid="contact-message" required rows={6} value={form.message} onChange={handle("message")} className="mt-2 w-full border border-border bg-background px-4 py-3 outline-none focus:border-primary text-sm" />
          </div>
          <button data-testid="contact-submit" type="submit" disabled={loading} className="btn-primary">
            {loading ? "Sending…" : <>Send message <Send className="w-4 h-4" /></>}
          </button>
        </form>
      </section>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import PageHero from "@/components/site/PageHero";
import { Banknote, Copy, Heart, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export default function Donate() {
  const [cfg, setCfg] = useState(null);
  const [amount, setAmount] = useState(1000);

  useEffect(() => {
    api.get("/config").then((r) => setCfg(r.data));
  }, []);

  const copy = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  const preset = [500, 1000, 2500, 5000, 10000];

  return (
    <div data-testid="donate-page">
      <PageHero
        eyebrow="Stand with us"
        title="Your gift becomes a meal, a textbook, a tree."
        subtitle="100% of donations go to programmes. We publish quarterly utilisation reports and issue 80G tax-exempt receipts within 7 working days."
        image="https://images.unsplash.com/photo-1707721690544-781fe6ede937?crop=entropy&cs=srgb&fm=jpg&q=85"
        testId="donate-hero"
      />

      <section className="container-edge py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7">
          <div className="border border-border bg-card p-8">
            <div className="eyebrow mb-3">Online donation</div>
            <h2 className="font-serif text-3xl text-ink leading-tight">Choose an amount</h2>
            <div className="mt-6 flex flex-wrap gap-3">
              {preset.map((p) => (
                <button
                  key={p}
                  onClick={() => setAmount(p)}
                  data-testid={`amount-${p}`}
                  className={`px-5 py-3 border text-sm font-semibold ${
                    amount === p ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"
                  }`}
                >
                  ₹{p.toLocaleString()}
                </button>
              ))}
              <div className="flex items-center border border-border">
                <span className="px-3 text-muted-foreground">₹</span>
                <input
                  data-testid="custom-amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(parseInt(e.target.value || "0", 10))}
                  className="w-32 py-3 outline-none bg-transparent text-sm"
                />
              </div>
            </div>

            <button
              data-testid="donate-now-btn"
              onClick={() => toast.info("Razorpay integration coming soon. Please use the bank/UPI details below.")}
              className="btn-secondary mt-8 w-full"
            >
              <Heart className="w-4 h-4" /> Donate ₹{amount.toLocaleString()} via Razorpay
            </button>

            <div className="mt-6 flex items-start gap-3 text-xs text-muted-foreground">
              <ShieldCheck className="w-4 h-4 mt-0.5 text-ink" />
              <p>{cfg?.tax_80g || "Donations are eligible for tax exemption under Section 80G of the Income Tax Act."}</p>
            </div>
          </div>

          <div className="mt-8 border border-border bg-card p-8">
            <div className="eyebrow mb-3">Bank & UPI transfer</div>
            <h2 className="font-serif text-3xl text-ink leading-tight">Direct transfer</h2>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              {[
                { label: "Account Name", value: "Praja Pragati Trust" },
                { label: "Bank Name", value: cfg?.bank_name },
                { label: "Account Number", value: cfg?.bank_account },
                { label: "IFSC Code", value: cfg?.bank_ifsc },
                { label: "UPI ID", value: cfg?.bank_upi },
              ].map((row) =>
                row.value ? (
                  <div key={row.label} className="border border-border p-4 bg-background">
                    <div className="text-[10px] tracking-[0.3em] uppercase text-muted-foreground">{row.label}</div>
                    <div className="mt-2 font-mono text-base text-ink flex items-center justify-between gap-3">
                      <span className="truncate">{row.value}</span>
                      <button
                        data-testid={`copy-${row.label.toLowerCase().replace(/\s+/g, "-")}`}
                        onClick={() => copy(row.value, row.label)}
                        className="text-muted-foreground hover:text-ink"
                        aria-label={`copy ${row.label}`}
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : null
              )}
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5 space-y-5">
          <div className="border border-border p-6 bg-primary text-primary-foreground">
            <Banknote className="w-7 h-7 opacity-80" />
            <h3 className="mt-4 font-serif text-2xl">Where your money goes</h3>
            <ul className="mt-5 space-y-3 text-sm opacity-90">
              <li className="flex justify-between border-b border-primary-foreground/15 pb-2"><span>Programmes (Field work)</span><span className="font-semibold">82%</span></li>
              <li className="flex justify-between border-b border-primary-foreground/15 pb-2"><span>Monitoring & Reporting</span><span className="font-semibold">10%</span></li>
              <li className="flex justify-between"><span>Administration</span><span className="font-semibold">8%</span></li>
            </ul>
          </div>

          <div className="border border-border p-6 bg-card">
            <ShieldCheck className="w-6 h-6 text-secondary" />
            <h3 className="mt-3 font-serif text-xl text-ink">Tax exemption</h3>
            <p className="mt-2 text-sm text-foreground/75 leading-relaxed">
              All donations are eligible for 50% tax exemption under Section 80G of the Indian Income Tax Act. Receipts are emailed within 7 working days.
            </p>
          </div>

          <div className="border border-border p-6 bg-muted/40">
            <div className="eyebrow mb-2">Prefer giving every month?</div>
            <p className="text-sm text-foreground/75 mb-4">Become a recurring sponsor — from ₹500/month. Sponsor a child, village or programme.</p>
            <Link to="/sponsor" data-testid="donate-to-sponsor" className="btn-outline w-full">
              <Heart className="w-4 h-4" /> Explore sponsorship
            </Link>
          </div>

          <div className="border border-border p-6 bg-muted/40">
            <div className="eyebrow mb-2">Need a custom invoice?</div>
            <p className="text-sm text-foreground/75">For CSR contributions, foreign donations (FCRA), or custom designations — email <a className="editorial-link font-medium" href={`mailto:${cfg?.contact_email || "info@pptindia.org"}`}>{cfg?.contact_email || "info@pptindia.org"}</a>.</p>
          </div>
        </aside>
      </section>
    </div>
  );
}

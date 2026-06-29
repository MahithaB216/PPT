import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import UploadField from "@/components/admin/UploadField";
import { toast } from "sonner";
import { Save, Plus, X } from "lucide-react";

const SECTIONS = [
  { title: "Hero banner", fields: [
    { k: "hero_title", label: "Hero title" },
    { k: "hero_subtitle", label: "Hero subtitle", textarea: true },
  ]},
  { title: "Mission, Vision & Aims", fields: [
    { k: "founded_year", label: "Founded year", type: "number" },
    { k: "mission", label: "Mission", textarea: true },
    { k: "vision", label: "Vision", textarea: true },
  ]},
  { title: "Impact stats", fields: [
    { k: "stat_families", label: "Families supported", type: "number" },
    { k: "stat_children", label: "Children benefited", type: "number" },
    { k: "stat_villages", label: "Villages reached", type: "number" },
    { k: "stat_volunteers", label: "Volunteers", type: "number" },
    { k: "stat_women", label: "Women empowered", type: "number" },
    { k: "stat_trees", label: "Trees planted", type: "number" },
    { k: "stat_camps", label: "Health camps", type: "number" },
    { k: "stat_projects_completed", label: "Projects completed", type: "number" },
    { k: "stat_projects_ongoing", label: "Projects ongoing", type: "number" },
  ]},
  { title: "Contact info", fields: [
    { k: "contact_email", label: "Contact email" },
    { k: "contact_phone", label: "Contact phone" },
    { k: "contact_address", label: "Office address", textarea: true },
  ]},
  { title: "Bank & UPI", fields: [
    { k: "bank_name", label: "Bank name" },
    { k: "bank_account", label: "Account number" },
    { k: "bank_ifsc", label: "IFSC code" },
    { k: "bank_upi", label: "UPI ID" },
    { k: "tax_80g", label: "80G note", textarea: true },
  ]},
  { title: "Social links", fields: [
    { k: "facebook", label: "Facebook URL" },
    { k: "twitter", label: "Twitter / X URL" },
    { k: "instagram", label: "Instagram URL" },
    { k: "youtube", label: "YouTube URL" },
    { k: "linkedin", label: "LinkedIn URL" },
  ]},
];

export default function SiteAdmin() {
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.get("/config").then((r) => setData(r.data)); }, []);

  if (!data) return <div className="text-muted-foreground">Loading…</div>;

  const set = (k, v) => setData({ ...data, [k]: v });

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...data };
      ["stat_families", "stat_children", "stat_villages", "stat_volunteers", "stat_women", "stat_trees", "stat_camps", "stat_projects_completed", "stat_projects_ongoing", "founded_year"].forEach((k) => {
        payload[k] = parseInt(payload[k] || 0, 10);
      });
      await api.put("/config", payload);
      toast.success("Site settings saved");
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Failed");
    } finally { setSaving(false); }
  };

  // Aims array editor
  const aims = data.aims || [];
  const slides = data.hero_slides || [];

  return (
    <div data-testid="admin-site">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="eyebrow mb-2">Settings</div>
          <h1 className="font-serif text-4xl text-ink">Site Content</h1>
        </div>
        <button data-testid="site-save" onClick={save} disabled={saving} className="btn-primary"><Save className="w-4 h-4" /> {saving ? "Saving…" : "Save changes"}</button>
      </div>

      <div className="mt-8 space-y-8">
        {/* Hero image + slider */}
        <div className="bg-card border border-border p-6">
          <h2 className="font-serif text-2xl text-ink mb-5">Hero image & slider</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Primary hero image</label>
              <div className="mt-2"><UploadField value={data.hero_image} onChange={(url) => set("hero_image", url)} testId="site-hero-image" /></div>
            </div>
            <div>
              <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Slideshow images ({slides.length})</label>
              <div className="mt-2 space-y-2">
                {slides.map((s, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input value={s} onChange={(e) => { const arr = [...slides]; arr[i] = e.target.value; set("hero_slides", arr); }} className="flex-1 border border-border bg-background px-3 py-2 text-xs" />
                    <button onClick={() => set("hero_slides", slides.filter((_, j) => j !== i))} className="p-2 border border-border text-destructive"><X className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
                <UploadField value="" onChange={(url) => url && set("hero_slides", [...slides, url])} testId="site-add-slide" label="Add slide" />
              </div>
            </div>
          </div>
        </div>

        {SECTIONS.map((s) => (
          <div key={s.title} className="bg-card border border-border p-6">
            <h2 className="font-serif text-2xl text-ink mb-5">{s.title}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {s.fields.map((f) => (
                <div key={f.k} className={f.textarea ? "md:col-span-2" : ""}>
                  <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">{f.label}</label>
                  {f.textarea ? (
                    <textarea data-testid={`site-${f.k}`} rows={3} value={data[f.k] || ""} onChange={(e) => set(f.k, e.target.value)} className="adm5 mt-2" />
                  ) : (
                    <input data-testid={`site-${f.k}`} type={f.type || "text"} value={data[f.k] ?? ""} onChange={(e) => set(f.k, e.target.value)} className="adm5 mt-2" />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Aims editor */}
        <div className="bg-card border border-border p-6">
          <h2 className="font-serif text-2xl text-ink mb-5">Aims & Objectives</h2>
          <div className="space-y-2">
            {aims.map((a, i) => (
              <div key={i} className="flex items-start gap-2">
                <textarea rows={2} value={a} onChange={(e) => { const arr = [...aims]; arr[i] = e.target.value; set("aims", arr); }} className="flex-1 border border-border bg-background px-3 py-2 text-sm" />
                <button onClick={() => set("aims", aims.filter((_, j) => j !== i))} className="p-2 border border-border text-destructive"><X className="w-3.5 h-3.5" /></button>
              </div>
            ))}
            <button onClick={() => set("aims", [...aims, ""])} className="inline-flex items-center gap-2 px-4 py-2 border border-border text-xs uppercase tracking-wider hover:bg-muted"><Plus className="w-3.5 h-3.5" /> Add aim</button>
          </div>
        </div>
      </div>

      <style>{`.adm5{width:100%;border:1px solid hsl(var(--border));background:hsl(var(--background));padding:0.65rem 0.9rem;font-size:0.875rem;outline:none;}.adm5:focus{border-color:hsl(var(--ink));}`}</style>
    </div>
  );
}

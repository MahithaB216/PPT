import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { Save } from "lucide-react";

const SECTIONS = [
  { title: "Hero banner", fields: [
    { k: "hero_title", label: "Hero title", textarea: true },
    { k: "hero_subtitle", label: "Hero subtitle", textarea: true },
    { k: "hero_image", label: "Hero image URL" },
  ]},
  { title: "Mission & Vision", fields: [
    { k: "mission", label: "Mission", textarea: true },
    { k: "vision", label: "Vision", textarea: true },
  ]},
  { title: "Impact stats", fields: [
    { k: "stat_people_helped", label: "Patients served", type: "number" },
    { k: "stat_children_educated", label: "Children educated", type: "number" },
    { k: "stat_families_supported", label: "Families supported", type: "number" },
    { k: "stat_villages_reached", label: "Villages reached", type: "number" },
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
    { k: "twitter", label: "Twitter URL" },
    { k: "instagram", label: "Instagram URL" },
  ]},
];

export default function SiteAdmin() {
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/config").then((r) => setData(r.data));
  }, []);

  if (!data) return <div className="text-muted-foreground">Loading…</div>;

  const set = (k, v) => setData({ ...data, [k]: v });

  const save = async () => {
    setSaving(true);
    try {
      // coerce number fields
      const payload = { ...data };
      ["stat_people_helped", "stat_children_educated", "stat_families_supported", "stat_villages_reached"].forEach((k) => {
        payload[k] = parseInt(payload[k] || 0, 10);
      });
      await api.put("/config", payload);
      toast.success("Site settings saved");
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-testid="admin-site">
      <div className="flex items-center justify-between">
        <div>
          <div className="eyebrow mb-2">Settings</div>
          <h1 className="font-serif text-4xl text-primary">Site Content</h1>
        </div>
        <button data-testid="site-save" onClick={save} disabled={saving} className="btn-primary">
          <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save changes"}
        </button>
      </div>

      <div className="mt-8 space-y-8">
        {SECTIONS.map((s) => (
          <div key={s.title} className="bg-card border border-border p-6">
            <h2 className="font-serif text-2xl text-primary mb-5">{s.title}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {s.fields.map((f) => (
                <div key={f.k} className={f.textarea ? "md:col-span-2" : ""}>
                  <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">{f.label}</label>
                  {f.textarea ? (
                    <textarea data-testid={`site-${f.k}`} rows={3} value={data[f.k] || ""} onChange={(e) => set(f.k, e.target.value)} className="adm-input5 mt-2" />
                  ) : (
                    <input data-testid={`site-${f.k}`} type={f.type || "text"} value={data[f.k] ?? ""} onChange={(e) => set(f.k, e.target.value)} className="adm-input5 mt-2" />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <style>{`.adm-input5{width:100%;border:1px solid hsl(var(--border));background:hsl(var(--background));padding:0.65rem 0.9rem;font-size:0.875rem;outline:none;}.adm-input5:focus{border-color:hsl(var(--primary));}`}</style>
    </div>
  );
}

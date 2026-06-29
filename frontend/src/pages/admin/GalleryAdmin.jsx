import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function GalleryAdmin() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ title: "", image: "", category: "general", order: 0 });
  const [saving, setSaving] = useState(false);

  const reload = () => api.get("/gallery").then((r) => setList(r.data));
  useEffect(() => { reload(); }, []);

  const add = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/gallery", { ...form, order: parseInt(form.order || 0, 10) });
      toast.success("Photo added");
      setForm({ title: "", image: "", category: "general", order: 0 });
      reload();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Remove photo?")) return;
    await api.delete(`/gallery/${id}`);
    reload();
  };

  return (
    <div data-testid="admin-gallery">
      <div>
        <div className="eyebrow mb-2">Content</div>
        <h1 className="font-serif text-4xl text-primary">Gallery</h1>
      </div>

      <form onSubmit={add} className="mt-8 bg-card border border-border p-6 grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-3">
          <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Title (optional)</label>
          <input data-testid="gal-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="adm-input4 mt-2" />
        </div>
        <div className="md:col-span-5">
          <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Image URL</label>
          <input data-testid="gal-image" required value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="adm-input4 mt-2" />
        </div>
        <div className="md:col-span-2">
          <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Category</label>
          <input data-testid="gal-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="adm-input4 mt-2" />
        </div>
        <div className="md:col-span-1">
          <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Order</label>
          <input data-testid="gal-order" type="number" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} className="adm-input4 mt-2" />
        </div>
        <div className="md:col-span-1 flex items-end">
          <button data-testid="gal-add" type="submit" disabled={saving} className="btn-primary w-full"><Plus className="w-4 h-4" /></button>
        </div>
      </form>

      <div className="mt-8 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {list.map((g) => (
          <div key={g.id} data-testid={`gallery-item-${g.id}`} className="relative group bg-card border border-border">
            <img src={g.image} alt={g.title} className="w-full aspect-square object-cover" />
            <button onClick={() => remove(g.id)} className="absolute top-2 right-2 p-2 bg-background border border-border text-destructive opacity-0 group-hover:opacity-100 transition-opacity" aria-label="delete">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            {g.title && <div className="px-3 py-2 text-xs text-muted-foreground border-t border-border">{g.title}</div>}
          </div>
        ))}
        {list.length === 0 && <div className="col-span-full py-12 text-center text-muted-foreground">No photos yet.</div>}
      </div>

      <style>{`.adm-input4{width:100%;border:1px solid hsl(var(--border));background:hsl(var(--background));padding:0.55rem 0.8rem;font-size:0.875rem;outline:none;}.adm-input4:focus{border-color:hsl(var(--primary));}`}</style>
    </div>
  );
}

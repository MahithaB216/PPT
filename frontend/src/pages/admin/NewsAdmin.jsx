import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import UploadField from "@/components/admin/UploadField";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";

const empty = { title: "", cover_image: "", excerpt: "", body: "", author: "PPT India", published: true };

export default function NewsAdmin() {
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const reload = () => api.get("/news").then((r) => setList(r.data));
  useEffect(() => { reload(); }, []);

  const save = async () => {
    setSaving(true);
    try {
      if (editing.id) await api.put(`/news/${editing.id}`, editing);
      else await api.post("/news", editing);
      toast.success("Saved");
      setEditing(null);
      reload();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this story?")) return;
    await api.delete(`/news/${id}`);
    reload();
  };

  return (
    <div data-testid="admin-news">
      <div className="flex items-center justify-between">
        <div>
          <div className="eyebrow mb-2">Content</div>
          <h1 className="font-serif text-4xl text-ink">News & Stories</h1>
        </div>
        <button data-testid="new-news-btn" onClick={() => setEditing({ ...empty })} className="btn-primary"><Plus className="w-4 h-4" /> New post</button>
      </div>

      <div className="mt-8 bg-card border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="px-5 py-3 font-medium">Title</th>
              <th className="px-5 py-3 font-medium">Author</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((n) => (
              <tr key={n.id} data-testid={`news-row-${n.id}`} className="border-t border-border">
                <td className="px-5 py-3 font-medium text-ink">{n.title}</td>
                <td className="px-5 py-3">{n.author}</td>
                <td className="px-5 py-3">{n.published ? <span className="pill pill-ongoing">Published</span> : <span className="pill pill-upcoming">Draft</span>}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2 justify-end">
                    <button data-testid={`edit-news-${n.id}`} onClick={() => setEditing(n)} className="p-2 hover:bg-muted"><Pencil className="w-4 h-4" /></button>
                    <button data-testid={`del-news-${n.id}`} onClick={() => remove(n.id)} className="p-2 hover:bg-muted text-destructive"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">No stories yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <div className="bg-card border border-border w-full max-w-2xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2 className="font-serif text-2xl text-ink">{editing.id ? "Edit story" : "New story"}</h2>
              <button onClick={() => setEditing(null)} className="p-2 hover:bg-muted"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-4">
              <FieldRow label="Title"><input data-testid="news-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="adm-input2" /></FieldRow>
              <FieldRow label="Author"><input data-testid="news-author" value={editing.author || ""} onChange={(e) => setEditing({ ...editing, author: e.target.value })} className="adm-input2" /></FieldRow>
              <FieldRow label="Cover image">
                <UploadField value={editing.cover_image} onChange={(url) => setEditing({ ...editing, cover_image: url })} accept="image/*" testId="news-cover" />
              </FieldRow>
              <FieldRow label="Excerpt"><textarea data-testid="news-excerpt" rows={2} value={editing.excerpt || ""} onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })} className="adm-input2" /></FieldRow>
              <FieldRow label="Body"><textarea data-testid="news-body" rows={10} value={editing.body || ""} onChange={(e) => setEditing({ ...editing, body: e.target.value })} className="adm-input2" /></FieldRow>
              <label className="inline-flex items-center gap-2 text-sm">
                <input data-testid="news-published" type="checkbox" checked={!!editing.published} onChange={(e) => setEditing({ ...editing, published: e.target.checked })} /> Published
              </label>
            </div>
            <div className="p-5 border-t border-border flex justify-end gap-3">
              <button onClick={() => setEditing(null)} className="px-5 py-2.5 border border-border text-sm uppercase tracking-wider">Cancel</button>
              <button data-testid="news-save" onClick={save} disabled={saving} className="btn-primary">{saving ? "Saving…" : "Save"}</button>
            </div>
          </div>
        </div>
      )}

      <style>{`.adm-input2{width:100%;border:1px solid hsl(var(--border));background:hsl(var(--background));padding:0.65rem 0.9rem;font-size:0.875rem;outline:none;}.adm-input2:focus{border-color:hsl(var(--primary));}`}</style>
    </div>
  );
}

function FieldRow({ label, children }) {
  return (
    <div>
      <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">{label}</label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

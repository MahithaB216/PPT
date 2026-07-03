import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import UploadField from "@/components/admin/UploadField";
import ExportButtons from "@/components/admin/ExportButtons";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";

const empty = {
  title: "",
  status: "ongoing",
  category: "",
  location: "",
  cover_image: "",
  short_description: "",
  description: "",
  beneficiaries: 0,
  featured: false,
};

export default function ProjectsAdmin() {
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null); // null | {} | object
  const [saving, setSaving] = useState(false);

  const reload = () => api.get("/projects").then((r) => setList(r.data));
  useEffect(() => { reload(); }, []);

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...editing, beneficiaries: parseInt(editing.beneficiaries || 0, 10) };
      if (editing.id) {
        await api.put(`/projects/${editing.id}`, payload);
        toast.success("Project updated");
      } else {
        await api.post("/projects", payload);
        toast.success("Project created");
      }
      setEditing(null);
      reload();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this project?")) return;
    try {
      await api.delete(`/projects/${id}`);
      toast.success("Deleted");
      reload();
    } catch (e) {
      toast.error("Failed");
    }
  };

  const pillClass = (s) => s === "ongoing" ? "pill-ongoing" : s === "completed" ? "pill-completed" : "pill-upcoming";

  return (
    <div data-testid="admin-projects">
      <div className="flex items-center justify-between">
        <div>
          <div className="eyebrow mb-2">Content</div>
          <h1 className="font-serif text-4xl text-ink">Projects</h1>
        </div>
        <div className="flex items-center gap-3">
          <ExportButtons
            filename="ppt-projects"
            title="Projects register"
            rows={list}
            testId="proj-export"
            columns={[
              { key: "title", label: "Title" },
              { key: "status", label: "Status" },
              { key: "category", label: "Category" },
              { key: "location", label: "Location" },
              { key: "beneficiaries", label: "Beneficiaries", format: (v) => (v || 0).toLocaleString() },
              { key: "budget", label: "Budget" },
              { key: "funding_source", label: "Funding source" },
              { key: "progress", label: "Progress %", format: (v) => `${v ?? 0}%` },
              { key: "timeline_start", label: "Start" },
              { key: "timeline_end", label: "End" },
            ]}
          />
          <button data-testid="new-project-btn" onClick={() => setEditing({ ...empty })} className="btn-primary">
            <Plus className="w-4 h-4" /> New project
          </button>
        </div>
      </div>

      <div className="mt-8 bg-card border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="px-5 py-3 font-medium">Title</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Location</th>
              <th className="px-5 py-3 font-medium">Beneficiaries</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} data-testid={`row-${p.id}`} className="border-t border-border">
                <td className="px-5 py-3 font-medium text-ink">{p.title}</td>
                <td className="px-5 py-3"><span className={`pill ${pillClass(p.status)}`}>{p.status}</span></td>
                <td className="px-5 py-3">{p.category}</td>
                <td className="px-5 py-3">{p.location}</td>
                <td className="px-5 py-3">{p.beneficiaries?.toLocaleString()}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2 justify-end">
                    <button data-testid={`edit-${p.id}`} onClick={() => setEditing(p)} className="p-2 hover:bg-muted" aria-label="edit"><Pencil className="w-4 h-4" /></button>
                    <button data-testid={`delete-${p.id}`} onClick={() => remove(p.id)} className="p-2 hover:bg-muted text-destructive" aria-label="delete"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">No projects yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-end md:items-center justify-center p-4" onClick={() => setEditing(null)}>
          <div className="bg-card border border-border w-full max-w-2xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2 className="font-serif text-2xl text-ink">{editing.id ? "Edit project" : "New project"}</h2>
              <button onClick={() => setEditing(null)} className="p-2 hover:bg-muted" aria-label="close"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-4">
              <Field label="Title">
                <input data-testid="proj-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="adm-input" />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Status">
                  <select data-testid="proj-status" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })} className="adm-input">
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                    <option value="upcoming">Upcoming</option>
                  </select>
                </Field>
                <Field label="Category">
                  <input data-testid="proj-category" value={editing.category || ""} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="adm-input" />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Location">
                  <input data-testid="proj-location" value={editing.location || ""} onChange={(e) => setEditing({ ...editing, location: e.target.value })} className="adm-input" />
                </Field>
                <Field label="Beneficiaries">
                  <input data-testid="proj-beneficiaries" type="number" value={editing.beneficiaries || 0} onChange={(e) => setEditing({ ...editing, beneficiaries: e.target.value })} className="adm-input" />
                </Field>
              </div>
              <Field label="Cover image">
                <UploadField value={editing.cover_image} onChange={(url) => setEditing({ ...editing, cover_image: url })} accept="image/*" testId="proj-cover" />
              </Field>
              <Field label="Short description">
                <textarea data-testid="proj-short" rows={2} value={editing.short_description || ""} onChange={(e) => setEditing({ ...editing, short_description: e.target.value })} className="adm-input" />
              </Field>
              <Field label="Full description">
                <textarea data-testid="proj-desc" rows={6} value={editing.description || ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="adm-input" />
              </Field>
              <label className="inline-flex items-center gap-2 text-sm">
                <input data-testid="proj-featured" type="checkbox" checked={!!editing.featured} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} />
                Show as featured on homepage
              </label>
            </div>
            <div className="p-5 border-t border-border flex items-center justify-end gap-3">
              <button onClick={() => setEditing(null)} className="px-5 py-2.5 border border-border hover:bg-muted text-sm uppercase tracking-wider">Cancel</button>
              <button data-testid="proj-save" onClick={save} disabled={saving} className="btn-primary">{saving ? "Saving…" : "Save"}</button>
            </div>
          </div>
        </div>
      )}

      <style>{`.adm-input{width:100%;border:1px solid hsl(var(--border));background:hsl(var(--background));padding:0.65rem 0.9rem;font-size:0.875rem;outline:none;}.adm-input:focus{border-color:hsl(var(--primary));}`}</style>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">{label}</label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";

const empty = { name: "", role: "", bio: "", photo: "", category: "leadership", order: 0, linkedin: "", email: "" };

export default function TeamAdmin() {
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const reload = () => api.get("/team").then((r) => setList(r.data));
  useEffect(() => { reload(); }, []);

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...editing, order: parseInt(editing.order || 0, 10), email: editing.email || null };
      if (editing.id) await api.put(`/team/${editing.id}`, payload);
      else await api.post("/team", payload);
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
    if (!window.confirm("Remove this member?")) return;
    await api.delete(`/team/${id}`);
    reload();
  };

  return (
    <div data-testid="admin-team">
      <div className="flex items-center justify-between">
        <div>
          <div className="eyebrow mb-2">Content</div>
          <h1 className="font-serif text-4xl text-primary">Team</h1>
        </div>
        <button data-testid="new-team-btn" onClick={() => setEditing({ ...empty })} className="btn-primary"><Plus className="w-4 h-4" /> Add member</button>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {list.map((m) => (
          <div key={m.id} data-testid={`team-card-${m.id}`} className="bg-card border border-border overflow-hidden">
            <div className="aspect-[3/4] bg-muted overflow-hidden">
              {m.photo && <img src={m.photo} alt={m.name} className="w-full h-full object-cover" />}
            </div>
            <div className="p-4">
              <div className="text-[10px] tracking-[0.25em] uppercase text-secondary font-bold">{m.category}</div>
              <h3 className="mt-1 font-serif text-lg text-primary">{m.name}</h3>
              <div className="text-xs text-muted-foreground">{m.role}</div>
              <div className="mt-3 flex items-center gap-2">
                <button onClick={() => setEditing(m)} className="p-2 border border-border hover:bg-muted"><Pencil className="w-3.5 h-3.5" /></button>
                <button onClick={() => remove(m.id)} className="p-2 border border-border hover:bg-muted text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
        {list.length === 0 && <div className="col-span-full py-12 text-center text-muted-foreground">No team members yet.</div>}
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <div className="bg-card border border-border w-full max-w-2xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2 className="font-serif text-2xl text-primary">{editing.id ? "Edit member" : "New member"}</h2>
              <button onClick={() => setEditing(null)} className="p-2 hover:bg-muted"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-4">
              <Row label="Name"><input data-testid="team-name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="adm-input3" /></Row>
              <Row label="Role"><input data-testid="team-role" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} className="adm-input3" /></Row>
              <div className="grid grid-cols-2 gap-4">
                <Row label="Category">
                  <select data-testid="team-category" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="adm-input3">
                    <option value="leadership">Leadership</option>
                    <option value="board">Board</option>
                    <option value="volunteer">Volunteer</option>
                  </select>
                </Row>
                <Row label="Display order"><input data-testid="team-order" type="number" value={editing.order || 0} onChange={(e) => setEditing({ ...editing, order: e.target.value })} className="adm-input3" /></Row>
              </div>
              <Row label="Photo URL"><input data-testid="team-photo" value={editing.photo || ""} onChange={(e) => setEditing({ ...editing, photo: e.target.value })} className="adm-input3" /></Row>
              <Row label="Bio"><textarea data-testid="team-bio" rows={3} value={editing.bio || ""} onChange={(e) => setEditing({ ...editing, bio: e.target.value })} className="adm-input3" /></Row>
              <div className="grid grid-cols-2 gap-4">
                <Row label="LinkedIn"><input value={editing.linkedin || ""} onChange={(e) => setEditing({ ...editing, linkedin: e.target.value })} className="adm-input3" /></Row>
                <Row label="Email"><input value={editing.email || ""} onChange={(e) => setEditing({ ...editing, email: e.target.value })} className="adm-input3" /></Row>
              </div>
            </div>
            <div className="p-5 border-t border-border flex justify-end gap-3">
              <button onClick={() => setEditing(null)} className="px-5 py-2.5 border border-border text-sm uppercase tracking-wider">Cancel</button>
              <button data-testid="team-save" onClick={save} disabled={saving} className="btn-primary">{saving ? "Saving…" : "Save"}</button>
            </div>
          </div>
        </div>
      )}

      <style>{`.adm-input3{width:100%;border:1px solid hsl(var(--border));background:hsl(var(--background));padding:0.65rem 0.9rem;font-size:0.875rem;outline:none;}.adm-input3:focus{border-color:hsl(var(--primary));}`}</style>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div>
      <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">{label}</label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

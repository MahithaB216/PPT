import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Plus, Pencil, Trash2, X, Shield } from "lucide-react";
import { toast } from "sonner";

export default function UsersAdmin() {
  const { user: me } = useAuth();
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  const reload = () => api.get("/users").then((r) => setList(r.data)).catch(() => {});
  useEffect(() => { reload(); }, []);

  if (me?.role !== "super_admin") {
    return <div className="p-8 text-muted-foreground" data-testid="users-no-access">Only super admins can manage users.</div>;
  }

  const save = async () => {
    setBusy(true);
    try {
      if (editing.id) await api.put(`/users/${editing.id}`, { name: editing.name, role: editing.role, password: editing.password || undefined });
      else await api.post("/users", { email: editing.email, name: editing.name, role: editing.role, password: editing.password });
      toast.success("Saved");
      setEditing(null);
      reload();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Failed");
    } finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this user?")) return;
    try { await api.delete(`/users/${id}`); reload(); toast.success("Deleted"); } catch { toast.error("Failed"); }
  };

  return (
    <div data-testid="admin-users">
      <div className="flex items-center justify-between">
        <div>
          <div className="eyebrow mb-2">Access control</div>
          <h1 className="font-serif text-4xl text-ink">Users & roles</h1>
        </div>
        <button data-testid="new-user" onClick={() => setEditing({ email: "", name: "", role: "editor", password: "" })} className="btn-primary"><Plus className="w-4 h-4" /> New user</button>
      </div>

      <div className="mt-8 bg-card border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr><th className="px-5 py-3">Name</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Role</th><th className="px-5 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id} data-testid={`user-${u.id}`} className="border-t border-border">
                <td className="px-5 py-3 font-medium text-ink">{u.name}</td>
                <td className="px-5 py-3">{u.email}</td>
                <td className="px-5 py-3"><span className="pill pill-ongoing inline-flex items-center gap-1"><Shield className="w-3 h-3" />{u.role}</span></td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2 justify-end">
                    <button onClick={() => setEditing({ ...u, password: "" })} className="p-2 hover:bg-muted"><Pencil className="w-4 h-4" /></button>
                    {u.id !== me.id && <button onClick={() => remove(u.id)} className="p-2 hover:bg-muted text-destructive"><Trash2 className="w-4 h-4" /></button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <div className="bg-card border border-border w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2 className="font-serif text-2xl text-ink">{editing.id ? "Edit user" : "New user"}</h2>
              <button onClick={() => setEditing(null)} className="p-2 hover:bg-muted"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-4">
              <Row label="Name"><input data-testid="usr-name" value={editing.name || ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="ui" /></Row>
              <Row label="Email"><input data-testid="usr-email" type="email" disabled={!!editing.id} value={editing.email || ""} onChange={(e) => setEditing({ ...editing, email: e.target.value })} className="ui disabled:opacity-60" /></Row>
              <Row label="Role">
                <select data-testid="usr-role" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} className="ui">
                  <option value="editor">Editor — manages all content</option>
                  <option value="super_admin">Super Admin — full access incl. users</option>
                </select>
              </Row>
              <Row label={editing.id ? "New password (leave blank to keep current)" : "Password"}>
                <input data-testid="usr-pw" type="password" value={editing.password || ""} onChange={(e) => setEditing({ ...editing, password: e.target.value })} className="ui" />
              </Row>
            </div>
            <div className="p-5 border-t border-border flex justify-end gap-3">
              <button onClick={() => setEditing(null)} className="px-5 py-2.5 border border-border text-sm uppercase tracking-wider">Cancel</button>
              <button data-testid="usr-save" onClick={save} disabled={busy} className="btn-primary">{busy ? "Saving…" : "Save"}</button>
            </div>
          </div>
        </div>
      )}
      <style>{`.ui{width:100%;border:1px solid hsl(var(--border));background:hsl(var(--background));padding:0.65rem 0.9rem;font-size:0.875rem;outline:none;}.ui:focus{border-color:hsl(var(--ink));}`}</style>
    </div>
  );
}

function Row({ label, children }) {
  return <div><label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">{label}</label><div className="mt-2">{children}</div></div>;
}

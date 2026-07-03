import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import UploadField from "@/components/admin/UploadField";
import ExportButtons from "@/components/admin/ExportButtons";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";

/**
 * Generic CRUD admin page used for Events, Testimonials, Partners, Documents,
 * Volunteer Opportunities. Schema defined by `fields` prop. Keeps the admin
 * surface consistent and DRY.
 *
 * Optional exportConfig: { filename, title, columns } enables CSV/PDF export.
 */
export default function CrudAdmin({ title, eyebrow, endpoint, fields, columns, emptyTemplate, sortBy = "created_at", exportConfig }) {
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const reload = async () => {
    const { data } = await api.get(endpoint);
    setList(Array.isArray(data) ? data : []);
  };
  useEffect(() => { reload(); }, [endpoint]);

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...editing };
      fields.forEach((f) => {
        if (f.type === "number") payload[f.key] = parseInt(payload[f.key] || 0, 10);
        if (f.type === "tags" && typeof payload[f.key] === "string") {
          payload[f.key] = payload[f.key].split(",").map((s) => s.trim()).filter(Boolean);
        }
        if (f.type === "checkbox") payload[f.key] = !!payload[f.key];
      });
      if (editing.id) await api.put(`${endpoint}/${editing.id}`, payload);
      else await api.post(endpoint, payload);
      toast.success("Saved");
      setEditing(null);
      reload();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Failed");
    } finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete?")) return;
    try { await api.delete(`${endpoint}/${id}`); toast.success("Deleted"); reload(); } catch { toast.error("Failed"); }
  };

  const startNew = () => setEditing({ ...emptyTemplate });

  return (
    <div data-testid={`admin-${endpoint.replace(/\//g, "-")}`}>
      <div className="flex items-center justify-between">
        <div>
          {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
          {title && <h1 className="font-serif text-4xl text-ink">{title}</h1>}
        </div>
        <div className="flex items-center gap-3">
          {exportConfig && (
            <ExportButtons
              filename={exportConfig.filename}
              title={exportConfig.title || title}
              rows={list}
              columns={exportConfig.columns}
              testId={`${exportConfig.filename}-export`}
            />
          )}
          <button data-testid="crud-new" onClick={startNew} className="btn-primary"><Plus className="w-4 h-4" /> New</button>
        </div>
      </div>

      <div className="mt-8 bg-card border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              {columns.map((c) => <th key={c.key} className="px-5 py-3 font-medium">{c.label}</th>)}
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`} className="border-t border-border">
                {columns.map((c) => (
                  <td key={c.key} className="px-5 py-3 align-top">
                    {c.render ? c.render(row[c.key], row) : (Array.isArray(row[c.key]) ? row[c.key].join(", ") : String(row[c.key] ?? ""))}
                  </td>
                ))}
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2 justify-end">
                    <button data-testid={`edit-${row.id}`} onClick={() => setEditing(row)} className="p-2 hover:bg-muted"><Pencil className="w-4 h-4" /></button>
                    <button data-testid={`del-${row.id}`} onClick={() => remove(row.id)} className="p-2 hover:bg-muted text-destructive"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={columns.length + 1} className="px-5 py-10 text-center text-muted-foreground">Nothing yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <div className="bg-card border border-border w-full max-w-3xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2 className="font-serif text-2xl text-ink">{editing.id ? "Edit" : "Create new"}</h2>
              <button onClick={() => setEditing(null)} className="p-2 hover:bg-muted"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              {fields.map((f) => (
                <div key={f.key} className={f.full ? "md:col-span-2" : ""}>
                  <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">{f.label}</label>
                  <div className="mt-2">
                    {f.type === "textarea" && (
                      <textarea data-testid={`fld-${f.key}`} rows={f.rows || 3} value={editing[f.key] ?? ""} onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })} className="ci" />
                    )}
                    {f.type === "select" && (
                      <select data-testid={`fld-${f.key}`} value={editing[f.key] ?? ""} onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })} className="ci">
                        {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    )}
                    {f.type === "checkbox" && (
                      <label className="inline-flex items-center gap-2 text-sm"><input data-testid={`fld-${f.key}`} type="checkbox" checked={!!editing[f.key]} onChange={(e) => setEditing({ ...editing, [f.key]: e.target.checked })} /> {f.placeholder || "Yes"}</label>
                    )}
                    {f.type === "tags" && (
                      <input data-testid={`fld-${f.key}`} value={Array.isArray(editing[f.key]) ? editing[f.key].join(", ") : (editing[f.key] || "")} onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })} placeholder="comma, separated" className="ci" />
                    )}
                    {f.type === "image" && (
                      <UploadField value={editing[f.key]} onChange={(url) => setEditing({ ...editing, [f.key]: url })} accept="image/*" testId={`fld-${f.key}`} />
                    )}
                    {f.type === "file" && (
                      <UploadField value={editing[f.key]} onChange={(url) => setEditing({ ...editing, [f.key]: url })} accept={f.accept || "application/pdf,image/*"} testId={`fld-${f.key}`} />
                    )}
                    {(!f.type || ["text", "email", "number", "date", "datetime-local"].includes(f.type)) && (
                      <input data-testid={`fld-${f.key}`} type={f.type || "text"} value={editing[f.key] ?? ""} onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })} className="ci" />
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-5 border-t border-border flex items-center justify-end gap-3">
              <button onClick={() => setEditing(null)} className="px-5 py-2.5 border border-border text-sm uppercase tracking-wider">Cancel</button>
              <button data-testid="crud-save" onClick={save} disabled={saving} className="btn-primary">{saving ? "Saving…" : "Save"}</button>
            </div>
          </div>
        </div>
      )}
      <style>{`.ci{width:100%;border:1px solid hsl(var(--border));background:hsl(var(--background));padding:0.65rem 0.9rem;font-size:0.875rem;outline:none;}.ci:focus{border-color:hsl(var(--ink));}`}</style>
    </div>
  );
}

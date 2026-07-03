import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import CrudAdmin from "@/components/admin/CrudAdmin";
import ExportButtons from "@/components/admin/ExportButtons";
import { toast } from "sonner";
import { Mail, Phone, Trash2, Check } from "lucide-react";

const STATUS = ["pending", "approved", "rejected"];

export default function VolunteersAdmin() {
  const [tab, setTab] = useState("applications");
  return (
    <div data-testid="admin-volunteers">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="eyebrow mb-2">Volunteers</div>
          <h1 className="font-serif text-4xl text-ink">Volunteer portal</h1>
        </div>
      </div>
      <div className="mb-6 flex gap-2">
        {["applications", "opportunities"].map((t) => (
          <button key={t} data-testid={`vol-tab-${t}`} onClick={() => setTab(t)} className={`px-4 py-2 text-xs uppercase tracking-[0.2em] border ${tab === t ? "bg-ink text-primary-foreground border-ink" : "border-border hover:bg-muted"}`}>{t}</button>
        ))}
      </div>
      {tab === "applications" ? <Applications /> : <Opportunities />}
    </div>
  );
}

function Applications() {
  const [list, setList] = useState([]);
  const reload = () => api.get("/volunteers/applications").then((r) => setList(r.data));
  useEffect(() => { reload(); }, []);

  const setStatus = async (id, status) => {
    try { await api.patch(`/volunteers/applications/${id}/status`, null, { params: { status } }); toast.success(status); reload(); } catch { toast.error("Failed"); }
  };
  const remove = async (id) => { if (!window.confirm("Delete?")) return; await api.delete(`/volunteers/applications/${id}`); reload(); };

  return (
    <div className="bg-card border border-border">
      <div className="p-4 border-b border-border flex items-center justify-end">
        <ExportButtons
          filename="ppt-volunteer-applications"
          title="Volunteer applications"
          rows={list}
          testId="vol-export"
          columns={[
            { key: "name", label: "Name" },
            { key: "email", label: "Email" },
            { key: "phone", label: "Phone" },
            { key: "city", label: "City" },
            { key: "skills", label: "Skills" },
            { key: "availability", label: "Availability" },
            { key: "interest_area", label: "Interest area" },
            { key: "message", label: "Message" },
            { key: "status", label: "Status" },
            { key: "created_at", label: "Received", format: (v) => v ? new Date(v).toLocaleString("en-IN") : "" },
          ]}
        />
      </div>
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th className="px-5 py-3">Applicant</th><th className="px-5 py-3">City</th><th className="px-5 py-3">Skills</th>
            <th className="px-5 py-3">Availability</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {list.map((a) => (
            <tr key={a.id} data-testid={`app-${a.id}`} className="border-t border-border align-top">
              <td className="px-5 py-4">
                <div className="font-medium text-ink">{a.name}</div>
                <div className="text-xs text-muted-foreground inline-flex items-center gap-1 mt-1"><Mail className="w-3 h-3" />{a.email}</div>
                {a.phone && <div className="text-xs text-muted-foreground inline-flex items-center gap-1"><Phone className="w-3 h-3" />{a.phone}</div>}
              </td>
              <td className="px-5 py-4">{a.city}</td>
              <td className="px-5 py-4 text-xs">{(a.skills || []).join(", ")}</td>
              <td className="px-5 py-4">{a.availability}</td>
              <td className="px-5 py-4"><span className={`pill ${a.status === "approved" ? "pill-ongoing" : a.status === "rejected" ? "pill-completed" : "pill-upcoming"}`}>{a.status}</span></td>
              <td className="px-5 py-4">
                <div className="flex items-center gap-2 justify-end">
                  <select value={a.status} onChange={(e) => setStatus(a.id, e.target.value)} className="text-xs border border-border bg-background px-2 py-1.5">
                    {STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button onClick={() => remove(a.id)} className="p-2 border border-border text-destructive hover:bg-muted"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </td>
            </tr>
          ))}
          {list.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">No applications yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function Opportunities() {
  return (
    <CrudAdmin
      title=""
      eyebrow=""
      endpoint="/volunteers/opportunities"
      emptyTemplate={{ title: "", description: "", location: "", commitment: "", skills_required: [], active: true }}
      fields={[
        { key: "title", label: "Title", full: true },
        { key: "description", label: "Description", type: "textarea", rows: 3, full: true },
        { key: "location", label: "Location" },
        { key: "commitment", label: "Commitment (e.g. 4 hrs/week)" },
        { key: "skills_required", label: "Skills required (comma-separated)", type: "tags", full: true },
        { key: "active", label: "Active", type: "checkbox", placeholder: "Show on volunteer page" },
      ]}
      columns={[
        { key: "title", label: "Title" },
        { key: "location", label: "Location" },
        { key: "commitment", label: "Commitment" },
        { key: "active", label: "Active", render: (v) => v ? <Check className="w-4 h-4 text-secondary" /> : "—" },
      ]}
    />
  );
}

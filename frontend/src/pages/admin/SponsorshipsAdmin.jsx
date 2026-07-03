import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import ExportButtons from "@/components/admin/ExportButtons";
import { Trash2, Mail, Phone, Heart } from "lucide-react";
import { toast } from "sonner";

const STATUS_OPTIONS = ["pending", "active", "cancelled"];

const statusPill = (s) =>
  s === "active" ? "pill-ongoing" : s === "pending" ? "pill-upcoming" : "pill-completed";

export default function SponsorshipsAdmin() {
  const [list, setList] = useState([]);

  const reload = () => api.get("/sponsorships").then((r) => setList(r.data));
  useEffect(() => { reload(); }, []);

  const setStatus = async (id, status) => {
    try {
      await api.patch(`/sponsorships/${id}/status`, null, { params: { status } });
      toast.success(`Marked as ${status}`);
      reload();
    } catch {
      toast.error("Failed");
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this pledge?")) return;
    await api.delete(`/sponsorships/${id}`);
    reload();
    toast.success("Deleted");
  };

  const totalMonthlyValue = list
    .filter((s) => s.status === "active")
    .reduce((sum, s) => {
      const m = s.frequency === "monthly" ? s.amount : s.frequency === "quarterly" ? s.amount / 3 : s.amount / 12;
      return sum + m;
    }, 0);

  return (
    <div data-testid="admin-sponsorships">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="eyebrow mb-2">Recurring giving</div>
          <h1 className="font-serif text-4xl text-ink">Sponsorships</h1>
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <ExportButtons
            filename="ppt-sponsorships"
            title="Sponsorship pledges"
            rows={list}
            testId="spon-export"
            columns={[
              { key: "name", label: "Sponsor" },
              { key: "email", label: "Email" },
              { key: "phone", label: "Phone" },
              { key: "tier", label: "Tier" },
              { key: "amount", label: "Amount (₹)", format: (v) => (v || 0).toLocaleString() },
              { key: "frequency", label: "Frequency" },
              { key: "project_title", label: "Project" },
              { key: "status", label: "Status" },
              { key: "created_at", label: "Received", format: (v) => v ? new Date(v).toLocaleString("en-IN") : "" },
            ]}
          />
          <div className="bg-card border border-border px-5 py-4 inline-flex items-center gap-4">
            <Heart className="w-5 h-5 text-secondary" />
            <div>
              <div className="text-[11px] tracking-[0.2em] uppercase text-muted-foreground">Active monthly value</div>
              <div className="font-serif text-2xl text-ink">₹{Math.round(totalMonthlyValue).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 bg-card border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="px-5 py-3 font-medium">Sponsor</th>
              <th className="px-5 py-3 font-medium">Tier</th>
              <th className="px-5 py-3 font-medium">Amount</th>
              <th className="px-5 py-3 font-medium">Project</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">When</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.id} data-testid={`sponsor-row-${s.id}`} className="border-t border-border align-top">
                <td className="px-5 py-4">
                  <div className="font-medium text-ink">{s.name}</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><Mail className="w-3 h-3" /> {s.email}</div>
                  {s.phone && <div className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="w-3 h-3" /> {s.phone}</div>}
                </td>
                <td className="px-5 py-4 capitalize">{s.tier}</td>
                <td className="px-5 py-4">
                  <div className="font-medium">₹{s.amount?.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground capitalize">{s.frequency}</div>
                </td>
                <td className="px-5 py-4 text-xs">{s.project_title || <span className="text-muted-foreground italic">No preference</span>}</td>
                <td className="px-5 py-4">
                  <span className={`pill ${statusPill(s.status)}`}>{s.status}</span>
                </td>
                <td className="px-5 py-4 text-xs text-muted-foreground">{new Date(s.created_at).toLocaleDateString()}</td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2 justify-end">
                    <select
                      data-testid={`status-${s.id}`}
                      value={s.status}
                      onChange={(e) => setStatus(s.id, e.target.value)}
                      className="text-xs border border-border bg-background px-2 py-1.5"
                    >
                      {STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                    <button data-testid={`del-${s.id}`} onClick={() => remove(s.id)} className="p-2 border border-border hover:bg-muted text-destructive" aria-label="delete"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={7} className="px-5 py-12 text-center text-muted-foreground">No sponsorship pledges yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

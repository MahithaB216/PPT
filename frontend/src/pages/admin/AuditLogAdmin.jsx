import React, { useEffect, useState } from "react";
import api from "@/lib/api";

export default function AuditLogAdmin() {
  const [logs, setLogs] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    api.get("/admin/audit-logs", { params: { limit: 200 } })
      .then((r) => setLogs(r.data))
      .catch((e) => setErr(e.response?.data?.detail || "Forbidden"));
  }, []);

  if (err) return <div className="p-8 text-muted-foreground" data-testid="audit-no-access">{err}</div>;

  return (
    <div data-testid="admin-audit">
      <div className="eyebrow mb-2">Activity trail</div>
      <h1 className="font-serif text-4xl text-ink">Audit log</h1>

      <div className="mt-8 bg-card border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="px-5 py-3">When</th>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Action</th>
              <th className="px-5 py-3">Entity</th>
              <th className="px-5 py-3">Details</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-t border-border">
                <td className="px-5 py-3 text-xs text-muted-foreground whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
                <td className="px-5 py-3 text-xs">{l.user_email}</td>
                <td className="px-5 py-3"><span className="pill pill-ongoing">{l.action}</span></td>
                <td className="px-5 py-3 text-xs">{l.entity}</td>
                <td className="px-5 py-3 text-xs text-muted-foreground">{l.details}</td>
              </tr>
            ))}
            {logs.length === 0 && <tr><td colSpan={5} className="px-5 py-10 text-center text-muted-foreground">No activity yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

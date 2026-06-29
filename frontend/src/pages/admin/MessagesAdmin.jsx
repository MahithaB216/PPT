import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Trash2, Mail, Check } from "lucide-react";
import { toast } from "sonner";

export default function MessagesAdmin() {
  const [list, setList] = useState([]);
  const [selected, setSelected] = useState(null);

  const reload = () => api.get("/contact").then((r) => setList(r.data));
  useEffect(() => { reload(); }, []);

  const open = async (m) => {
    setSelected(m);
    if (!m.read) {
      await api.patch(`/contact/${m.id}/read`);
      reload();
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete message?")) return;
    await api.delete(`/contact/${id}`);
    if (selected?.id === id) setSelected(null);
    reload();
    toast.success("Deleted");
  };

  return (
    <div data-testid="admin-messages">
      <div>
        <div className="eyebrow mb-2">Inbox</div>
        <h1 className="font-serif text-4xl text-primary">Contact submissions</h1>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-card border border-border max-h-[70vh] overflow-auto">
          {list.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground">No messages yet.</div>
          ) : (
            list.map((m) => (
              <button
                key={m.id}
                data-testid={`msg-${m.id}`}
                onClick={() => open(m)}
                className={`w-full text-left p-5 border-b border-border hover:bg-muted/40 ${
                  selected?.id === m.id ? "bg-muted/60" : ""
                } ${!m.read ? "border-l-4 border-l-secondary" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <div className="font-medium text-primary truncate">{m.name}</div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{new Date(m.created_at).toLocaleDateString()}</div>
                </div>
                <div className="text-xs text-muted-foreground">{m.email}</div>
                <div className="text-sm mt-2 line-clamp-2">{m.subject || m.message}</div>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7 bg-card border border-border min-h-[400px]">
          {!selected ? (
            <div className="h-full flex items-center justify-center text-muted-foreground p-12 text-center">
              <div>
                <Mail className="w-10 h-10 mx-auto opacity-60" />
                <p className="mt-3 text-sm">Select a message to read it.</p>
              </div>
            </div>
          ) : (
            <div className="p-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl text-primary">{selected.subject || "(No subject)"}</h2>
                  <div className="text-sm text-muted-foreground mt-1">From <span className="text-foreground font-medium">{selected.name}</span> &lt;{selected.email}&gt; {selected.phone && `· ${selected.phone}`}</div>
                  <div className="text-xs text-muted-foreground mt-1">{new Date(selected.created_at).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-2">
                  <a data-testid="msg-reply" href={`mailto:${selected.email}`} className="p-2 border border-border hover:bg-muted" aria-label="reply"><Mail className="w-4 h-4" /></a>
                  <button data-testid="msg-delete" onClick={() => remove(selected.id)} className="p-2 border border-border text-destructive hover:bg-muted" aria-label="delete"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="mt-6 text-foreground/85 leading-relaxed whitespace-pre-line">{selected.message}</div>
              {selected.read && (
                <div className="mt-6 text-xs text-muted-foreground inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Read</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

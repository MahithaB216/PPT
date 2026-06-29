import React, { useRef, useState } from "react";
import api, { formatApiError, API_BASE } from "@/lib/api";
import { UploadCloud, Loader2, X } from "lucide-react";
import { toast } from "sonner";

/**
 * Reusable upload widget. Posts a file to /api/upload (auth required) and
 * returns the public URL (absolute) via onChange(url).
 *
 * Props:
 *   value:    string  current URL (preview)
 *   onChange: (url: string) => void
 *   accept:   string  e.g. "image/*" | "application/pdf"
 *   label:    string  optional label override
 *   testId:   string  optional data-testid base
 */
export default function UploadField({ value, onChange, accept = "image/*", label, testId = "upload" }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      // Backend returns { url: "/api/files/..." } — build absolute URL
      const backend = API_BASE.replace(/\/api$/, "");
      const url = data.url.startsWith("http") ? data.url : `${backend}${data.url}`;
      onChange(url);
      toast.success("Uploaded");
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          data-testid={`${testId}-pick`}
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-wider border border-border hover:bg-muted disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
          {label || "Upload file"}
        </button>
        {value && (
          <button
            type="button"
            data-testid={`${testId}-clear`}
            onClick={() => onChange("")}
            className="inline-flex items-center gap-1 px-3 py-2 text-xs text-destructive border border-border hover:bg-muted"
          >
            <X className="w-3.5 h-3.5" /> Clear
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
          data-testid={`${testId}-input`}
        />
      </div>
      <input
        type="text"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder="…or paste a URL"
        className="w-full border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary"
        data-testid={`${testId}-url`}
      />
      {value && accept.startsWith("image") && (
        <img src={value} alt="" className="mt-2 max-h-24 object-cover border border-border" />
      )}
    </div>
  );
}

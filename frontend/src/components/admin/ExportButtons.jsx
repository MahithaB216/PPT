import React from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/**
 * Reusable CSV + PDF export widget for admin tables.
 *
 * Props:
 *   filename: string — base filename (no extension). Timestamp is appended.
 *   rows:     array  — data rows to export
 *   columns:  [{ key: string, label: string, format?: (value, row) => any }]
 *   title:    string — optional PDF title
 *   testId:   string — optional data-testid prefix
 */
export default function ExportButtons({ filename, rows, columns, title, testId = "export" }) {
  const stamp = new Date().toISOString().slice(0, 10);

  const valueOf = (row, col) => {
    const raw = row[col.key];
    if (col.format) return col.format(raw, row);
    if (Array.isArray(raw)) return raw.join("; ");
    if (raw === null || raw === undefined) return "";
    if (typeof raw === "boolean") return raw ? "yes" : "no";
    return String(raw);
  };

  const exportCSV = () => {
    if (!rows.length) { toast.info("Nothing to export"); return; }
    const escape = (v) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = columns.map((c) => escape(c.label)).join(",");
    const body = rows.map((r) => columns.map((c) => escape(valueOf(r, c))).join(",")).join("\n");
    const csv = header + "\n" + body;
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}-${stamp}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} rows as CSV`);
  };

  const exportPDF = () => {
    if (!rows.length) { toast.info("Nothing to export"); return; }
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header block
    doc.setFillColor(31, 85, 53); // forest green primary
    doc.rect(0, 0, pageWidth, 60, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Praja Pragati Trust", 40, 32);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(title || filename.replace(/-/g, " "), 40, 48);
    doc.text(`Generated ${new Date().toLocaleString("en-IN")}`, pageWidth - 40, 48, { align: "right" });

    autoTable(doc, {
      startY: 80,
      head: [columns.map((c) => c.label)],
      body: rows.map((r) => columns.map((c) => valueOf(r, c))),
      styles: { fontSize: 8, cellPadding: 5, textColor: [77, 56, 35], overflow: "linebreak" },
      headStyles: { fillColor: [77, 56, 35], textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [247, 245, 240] },
      margin: { left: 40, right: 40 },
      didDrawPage: (data) => {
        const pageCount = doc.getNumberOfPages();
        doc.setFontSize(8);
        doc.setTextColor(140);
        doc.text(
          `Page ${data.pageNumber} of ${pageCount}  ·  ${rows.length} records  ·  Confidential`,
          pageWidth / 2, doc.internal.pageSize.getHeight() - 20, { align: "center" }
        );
      },
    });

    doc.save(`${filename}-${stamp}.pdf`);
    toast.success(`Exported ${rows.length} rows as PDF`);
  };

  return (
    <div className="inline-flex items-center gap-2">
      <span className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground mr-1 hidden sm:inline">
        <Download className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />Export
      </span>
      <button
        type="button"
        onClick={exportCSV}
        data-testid={`${testId}-csv`}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase tracking-wider border border-border hover:bg-muted transition-colors"
      >
        <FileSpreadsheet className="w-3.5 h-3.5" /> CSV
      </button>
      <button
        type="button"
        onClick={exportPDF}
        data-testid={`${testId}-pdf`}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase tracking-wider border border-border hover:bg-muted transition-colors"
      >
        <FileText className="w-3.5 h-3.5" /> PDF
      </button>
    </div>
  );
}

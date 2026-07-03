import React from "react";
import CrudAdmin from "@/components/admin/CrudAdmin";

export default function DocumentsAdmin() {
  return (
    <CrudAdmin
      title="Documents & Reports"
      eyebrow="Transparency library"
      endpoint="/documents"
      emptyTemplate={{ title: "", description: "", file_url: "", cover_image: "", category: "annual_report", year: new Date().getFullYear(), published: true }}
      fields={[
        { key: "title", label: "Title", full: true },
        { key: "description", label: "Description", type: "textarea", rows: 3, full: true },
        { key: "category", label: "Category", type: "select", options: [
          { value: "annual_report", label: "Annual Report" },
          { value: "financial", label: "Financial" },
          { value: "csr", label: "CSR" },
          { value: "impact", label: "Impact" },
          { value: "brochure", label: "Brochure" },
          { value: "policy", label: "Policy" },
          { value: "other", label: "Other" },
        ]},
        { key: "year", label: "Year", type: "number" },
        { key: "cover_image", label: "Cover image", type: "image", full: true },
        { key: "file_url", label: "Document file (PDF)", type: "file", accept: "application/pdf", full: true },
        { key: "published", label: "Published", type: "checkbox", placeholder: "Show on public Reports page" },
      ]}
      columns={[
        { key: "title", label: "Title" },
        { key: "category", label: "Category" },
        { key: "year", label: "Year" },
        { key: "published", label: "Public", render: (v) => v ? "✓" : "—" },
      ]}
      exportConfig={{
        filename: "ppt-documents",
        title: "Documents & reports",
        columns: [
          { key: "title", label: "Title" },
          { key: "description", label: "Description" },
          { key: "category", label: "Category" },
          { key: "year", label: "Year" },
          { key: "published", label: "Public" },
          { key: "file_url", label: "File URL" },
          { key: "created_at", label: "Added", format: (v) => v ? new Date(v).toLocaleDateString("en-IN") : "" },
        ],
      }}
    />
  );
}

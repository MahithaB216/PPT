import React from "react";
import CrudAdmin from "@/components/admin/CrudAdmin";

export default function PartnersAdmin() {
  return (
    <CrudAdmin
      title="Partners"
      eyebrow="Trust signals"
      endpoint="/partners"
      emptyTemplate={{ name: "", logo: "", website: "", category: "funder", order: 0 }}
      fields={[
        { key: "name", label: "Name" },
        { key: "website", label: "Website URL" },
        { key: "logo", label: "Logo", type: "image", full: true },
        { key: "category", label: "Category", type: "select", options: [
          { value: "funder", label: "Funder" }, { value: "csr", label: "CSR" },
          { value: "implementing", label: "Implementing" }, { value: "media", label: "Media" },
          { value: "government", label: "Government" }
        ]},
        { key: "order", label: "Display order", type: "number" },
      ]}
      columns={[
        { key: "name", label: "Name" },
        { key: "category", label: "Category" },
        { key: "website", label: "Website" },
      ]}
    />
  );
}

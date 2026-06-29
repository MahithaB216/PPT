import React from "react";
import CrudAdmin from "@/components/admin/CrudAdmin";

export default function TestimonialsAdmin() {
  return (
    <CrudAdmin
      title="Testimonials"
      eyebrow="Social proof"
      endpoint="/testimonials"
      emptyTemplate={{ name: "", role: "", quote: "", photo: "", location: "", rating: 5, featured: false, order: 0 }}
      fields={[
        { key: "name", label: "Name" },
        { key: "role", label: "Role / context" },
        { key: "location", label: "Location" },
        { key: "rating", label: "Rating", type: "number" },
        { key: "quote", label: "Quote", type: "textarea", rows: 4, full: true },
        { key: "photo", label: "Photo", type: "image", full: true },
        { key: "featured", label: "Featured on home", type: "checkbox" },
        { key: "order", label: "Display order", type: "number" },
      ]}
      columns={[
        { key: "name", label: "Name" },
        { key: "role", label: "Role" },
        { key: "featured", label: "Featured", render: (v) => v ? "★" : "" },
      ]}
    />
  );
}

import React from "react";
import CrudAdmin from "@/components/admin/CrudAdmin";

export default function EventsAdmin() {
  return (
    <CrudAdmin
      title="Events"
      eyebrow="Calendar"
      endpoint="/events"
      emptyTemplate={{ title: "", description: "", cover_image: "", event_date: "", location: "", category: "community", status: "upcoming", rsvp_url: "" }}
      fields={[
        { key: "title", label: "Title", full: true },
        { key: "description", label: "Description", type: "textarea", rows: 4, full: true },
        { key: "cover_image", label: "Cover image", type: "image", full: true },
        { key: "event_date", label: "Event date & time", type: "datetime-local" },
        { key: "end_date", label: "End date (optional)", type: "datetime-local" },
        { key: "location", label: "Location" },
        { key: "category", label: "Category" },
        { key: "status", label: "Status", type: "select", options: [
          { value: "upcoming", label: "Upcoming" }, { value: "past", label: "Past" }, { value: "cancelled", label: "Cancelled" }
        ]},
        { key: "rsvp_url", label: "RSVP URL" },
      ]}
      columns={[
        { key: "title", label: "Title" },
        { key: "event_date", label: "When", render: (v) => v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "" },
        { key: "location", label: "Where" },
        { key: "status", label: "Status", render: (v) => <span className={`pill ${v === "upcoming" ? "pill-ongoing" : v === "past" ? "pill-completed" : "pill-upcoming"}`}>{v}</span> },
      ]}
    />
  );
}

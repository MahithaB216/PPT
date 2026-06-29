# Praja Pragati Trust — Product Requirements Document

## Original Problem Statement

> "https://pptindia.org/" — make the site the most trustworthy, professional and NGO-friendly. Back-end admin control panel, alter site pages, projects listing (present / ongoing / completed / upcoming) with top-most UI/UX.
>
> **Phase 2**: Production-ready full-stack. Real DB, auth, complete admin CMS, CRUD for all modules, role-based permissions, dynamic routing, image uploads, API-driven. Replace placeholder content with real PPT India content. Premium NGO UX. Storytelling homepage. New modules: Events, Volunteers, CSR, Reports, Testimonials, Partners. Audit log. Roles.

## Architecture

- **Backend**: FastAPI + MongoDB (Motor async), all routes under `/api/*`
- **Frontend**: React (CRA) + Tailwind + shadcn/ui + sonner toasts
- **Auth**: JWT (httpOnly cookie + Bearer fallback) with bcrypt; roles `super_admin`, `editor`
- **Storage**: Emergent S3-backed object storage for image / PDF uploads (`/api/upload`, `/api/files/{path}`)
- **SEO**: `/api/sitemap.xml`, `/api/robots.txt` (dynamic from MongoDB content)
- **Audit log**: every admin mutation recorded → `/api/admin/audit-logs` (super_admin only)

## User Personas

1. **First-time donor / volunteer** — wants emotional trust, transparency, easy donate/volunteer path
2. **Corporate CSR head** — wants SDG-mapped programmes, audit-ready reports, partnership form
3. **Journalist / researcher** — wants annual reports, founder bios, impact numbers
4. **Super Admin** — manages all content + users + audit log
5. **Editor** — manages content (projects, news, events, gallery, team, volunteers, sponsorships, inbox) but not users

## Core Requirements (static)

- All site content editable via admin CMS — no hardcoded copy
- Projects with status: Ongoing / Completed / Upcoming with full schema (objectives, timeline, budget, funding, progress, gallery, docs)
- File uploads (images, PDFs) via reusable widget
- Role-based admin (super_admin / editor)
- Audit trail of all mutations
- 80G tax-exempt donation flow + bank/UPI + sponsorship tiers
- SEO sitemap + robots + meta-ready architecture

## What's Implemented (chronological)

### Iteration 1 — MVP (initial build)
- Homepage, About, Projects (with status tabs), Project detail, News + detail, Team, Gallery, Donate (Razorpay placeholder + bank details), Contact (saves to admin), Get Involved
- JWT admin auth + seeded admin
- Admin CMS: Projects, News, Team, Gallery, Site Settings, Inbox
- Warm earthy NGO aesthetic, real PPT logo

### Iteration 2 — Sponsorships + Brown headings + Splash
- Recurring Sponsorship module (3 tiers: Child / Village / Project) + admin panel with "active monthly value" KPI
- Major heading text → earthy brown (`--ink` HSL 25 38% 22%)
- Premium full-screen splash screen with image collage, glowing logo, "Together We Create a Better Tomorrow" tagline, session-storage gated, keyboard accessible

### Iteration 3 — Phase 2 (current)
- **Real PPT content seeded**: founded 1983, gandhippt@gmail.com, +91 98482 42394, real mission/vision, 9 aims, 4 states (AP, TS, TN), real activities (water/sanitation, career guidance, consumer day, TDP programs)
- **Storage**: Emergent object storage integrated; `/api/upload` (auth-gated, MIME + 15 MB limit), `/api/files/{path}` (signed retrieval)
- **Roles**: `super_admin` + `editor`; require_super / require_editor dependencies on routes; admin login returns role in JWT
- **6 new modules**: Events, Volunteer Opportunities + Applications, Documents (reports library), Testimonials, Partners, CSR Inquiries — all with public + admin endpoints + admin pages
- **Audit log**: auto-records create/update/delete on every mutation; viewable at `/admin/audit` (super_admin)
- **User management**: `/admin/users` (super_admin); create/edit/delete users; cannot delete self
- **Homepage storytelling**: 17 sections in user-specified order (hero slider → who we are → impact stats → mission → featured → ongoing → completed → gallery → volunteer/CSR cards → donate → news → events → testimonials → partners → reports → contact teaser)
- **Mega-menu nav**: Home / About / [Our Work ▾: Projects, Events, Gallery, News] / [Get Involved ▾: Volunteer, Sponsor, CSR, Reports] / Team / Contact / Donate
- **Image uploads**: Cover image fields in ProjectsAdmin & NewsAdmin use `UploadField` widget (upload-or-paste-URL)
- **SiteAdmin**: full editor for hero slides (multi-image), 9 impact stat fields, founded year, aims list editor, all social link inputs
- **CrudAdmin component**: schema-driven CRUD page used for Events / Testimonials / Partners / Documents / Volunteer Opportunities
- **SEO**: `/api/sitemap.xml` (dynamic from DB) + `/api/robots.txt`
- **Counter fix**: impact stats now animate from 0 → actual values reliably even when config loads asynchronously

## Test Credentials

- **Super Admin**: `admin@pptindia.org` / `PPTAdmin@2026`

## Backlog (P1 / P2)

### P1 — finish enterprise polish
- Live Razorpay integration (subscriptions for sponsorships, one-time for donations) — needs KEY_ID/KEY_SECRET
- Programs module as parent of Projects (one-to-many)
- Videos module (separate from gallery)
- Dashboard analytics charts (donations over time, volunteers, project completion rate) — needs a charting lib (Recharts) and time-series in audit log
- Email notifications via Resend/SendGrid for: new volunteer application, new CSR inquiry, new sponsorship pledge
- Public PUBLIC_BACKEND_URL env so sitemap entries are absolute
- React Helmet meta tags per page (Open Graph, Twitter Cards, structured schema)

### P2 — future modules
- Multi-language (i18n) for English / Telugu / Hindi
- Donor portal (self-serve receipt download, recurring management)
- Volunteer portal (login, hour tracking, certificates)
- Multi-branch NGO support (PPT chapters)
- CRM integration / WhatsApp campaigns / Mobile App API

## Known Caveats

- Razorpay button still mocked (intentional, awaiting keys)
- Sponsorship form captures pledges as `pending`; offline follow-up expected
- File uploads work via Emergent object storage but storage init may be lazy on first request
- Splash screen briefly blocks header interaction (~2.5s) on very first session visit; auto-dismisses on Enter/Space/Esc click; session-flag remembers

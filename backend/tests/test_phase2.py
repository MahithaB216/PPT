"""Phase 2 backend tests — Events, Volunteers, Documents, Testimonials, Partners,
CSR, Audit log, Roles, Upload gate, SEO endpoints, Admin stats."""
import os
import uuid
import pytest
import requests

def _load_backend_url():
    url = os.environ.get("REACT_APP_BACKEND_URL")
    if url:
        return url.rstrip("/")
    # fallback: read from /app/frontend/.env
    try:
        with open("/app/frontend/.env") as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL"):
                    return line.split("=", 1)[1].strip().strip('"').rstrip("/")
    except Exception:
        pass
    raise RuntimeError("REACT_APP_BACKEND_URL not configured")


BASE_URL = _load_backend_url()
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@pptindia.org"
ADMIN_PASSWORD = "PPTAdmin@2026"


@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    return r.json()["token"]


@pytest.fixture(scope="module")
def auth_client(admin_token):
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json", "Authorization": f"Bearer {admin_token}"})
    return s


@pytest.fixture()
def anon():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- Config: seeded values from PPT ----------
class TestConfigSeed:
    def test_config_has_phase2_values(self, anon):
        r = anon.get(f"{API}/config")
        assert r.status_code == 200
        d = r.json()
        assert d.get("founded_year") == 1983
        assert d.get("contact_phone") == "+91 98482 42394"
        assert d.get("contact_email") == "gandhippt@gmail.com"
        assert isinstance(d.get("aims"), list) and len(d.get("aims")) >= 9
        # mission/vision are non-empty real strings
        assert d.get("mission") and len(d["mission"]) > 20
        assert d.get("vision") and len(d["vision"]) > 10


# ---------- Login token includes role ----------
class TestRoleClaim:
    def test_login_returns_super_admin_role(self, anon):
        r = anon.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "super_admin"


# ---------- Events ----------
class TestEvents:
    def test_seed_count(self, anon):
        r = anon.get(f"{API}/events")
        assert r.status_code == 200
        assert isinstance(r.json(), list) and len(r.json()) >= 4

    def test_create_requires_auth(self, anon):
        r = anon.post(f"{API}/events", json={"title": "X"})
        assert r.status_code == 401

    def test_crud_lifecycle(self, auth_client, anon):
        payload = {
            "title": f"TEST_Event_{uuid.uuid4().hex[:6]}",
            "description": "test event desc",
            "event_date": "2026-06-01T10:00:00+00:00",
            "location": "Hyderabad",
            "category": "community",
            "status": "upcoming",
        }
        r = auth_client.post(f"{API}/events", json=payload)
        assert r.status_code == 200, r.text
        eid = r.json()["id"]
        assert r.json()["slug"]
        # get by slug
        slug = r.json()["slug"]
        assert anon.get(f"{API}/events/{slug}").status_code == 200
        # update
        upd = {**payload, "title": payload["title"] + "_u", "status": "past"}
        r2 = auth_client.put(f"{API}/events/{eid}", json=upd)
        assert r2.status_code == 200 and r2.json()["status"] == "past"
        # delete
        assert auth_client.delete(f"{API}/events/{eid}").status_code == 200
        assert anon.get(f"{API}/events/{slug}").status_code == 404


# ---------- Volunteers ----------
class TestVolunteers:
    def test_opportunities_seeded(self, anon):
        r = anon.get(f"{API}/volunteers/opportunities")
        assert r.status_code == 200 and len(r.json()) >= 4

    def test_public_apply(self, anon):
        payload = {
            "name": f"TEST_Vol_{uuid.uuid4().hex[:6]}",
            "email": "TEST_vol@example.com",
            "phone": "+91-9999988888",
            "city": "Hyderabad",
            "skills": ["teaching", "design"],
            "availability": "weekends",
        }
        r = anon.post(f"{API}/volunteers/apply", json=payload)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["status"] == "pending" and d["id"]
        TestVolunteers._app_id = d["id"]

    def test_list_applications_requires_auth(self, anon):
        assert anon.get(f"{API}/volunteers/applications").status_code == 401

    def test_list_applications_admin(self, auth_client):
        r = auth_client.get(f"{API}/volunteers/applications")
        assert r.status_code == 200
        ids = [a["id"] for a in r.json()]
        assert TestVolunteers._app_id in ids
        # cleanup
        auth_client.delete(f"{API}/volunteers/applications/{TestVolunteers._app_id}")

    def test_opportunity_crud(self, auth_client, anon):
        payload = {
            "title": f"TEST_Opp_{uuid.uuid4().hex[:6]}",
            "description": "Help us teach kids",
            "location": "Hyderabad",
            "commitment": "4 hrs / week",
            "skills_required": ["teaching"],
            "active": True,
        }
        assert anon.post(f"{API}/volunteers/opportunities", json=payload).status_code == 401
        r = auth_client.post(f"{API}/volunteers/opportunities", json=payload)
        assert r.status_code == 200
        oid = r.json()["id"]
        r2 = auth_client.put(f"{API}/volunteers/opportunities/{oid}", json={**payload, "active": False})
        assert r2.status_code == 200 and r2.json()["active"] is False
        assert auth_client.delete(f"{API}/volunteers/opportunities/{oid}").status_code == 200


# ---------- Documents ----------
class TestDocuments:
    def test_seed_count(self, anon):
        r = anon.get(f"{API}/documents")
        assert r.status_code == 200 and len(r.json()) >= 6

    def test_create_requires_auth(self, anon):
        assert anon.post(f"{API}/documents", json={"title": "x"}).status_code == 401

    def test_crud(self, auth_client):
        payload = {"title": f"TEST_Doc_{uuid.uuid4().hex[:6]}", "category": "annual_report",
                   "file_url": "https://example.com/x.pdf", "year": 2025}
        r = auth_client.post(f"{API}/documents", json=payload)
        assert r.status_code == 200
        did = r.json()["id"]
        assert auth_client.delete(f"{API}/documents/{did}").status_code == 200


# ---------- Testimonials ----------
class TestTestimonials:
    def test_seed_count(self, anon):
        r = anon.get(f"{API}/testimonials")
        assert r.status_code == 200 and len(r.json()) >= 3

    def test_crud(self, auth_client, anon):
        payload = {"name": "TEST_T", "quote": "Wonderful work", "role": "Donor"}
        assert anon.post(f"{API}/testimonials", json=payload).status_code == 401
        r = auth_client.post(f"{API}/testimonials", json=payload)
        assert r.status_code == 200
        tid = r.json()["id"]
        assert auth_client.delete(f"{API}/testimonials/{tid}").status_code == 200


# ---------- Partners ----------
class TestPartners:
    def test_seed_count(self, anon):
        r = anon.get(f"{API}/partners")
        assert r.status_code == 200 and len(r.json()) >= 5

    def test_crud(self, auth_client, anon):
        payload = {"name": "TEST_P", "logo": "https://example.com/l.png"}
        assert anon.post(f"{API}/partners", json=payload).status_code == 401
        r = auth_client.post(f"{API}/partners", json=payload)
        assert r.status_code == 200
        pid = r.json()["id"]
        assert auth_client.delete(f"{API}/partners/{pid}").status_code == 200


# ---------- CSR ----------
class TestCSR:
    def test_public_create(self, anon):
        payload = {
            "company": f"TEST_Co_{uuid.uuid4().hex[:6]}",
            "contact_name": "Jane",
            "email": "TEST_csr@example.com",
            "budget_range": "5L-10L",
            "sdg_focus": ["SDG-4", "SDG-5"],
            "message": "interested",
        }
        r = anon.post(f"{API}/csr/inquiries", json=payload)
        assert r.status_code == 200, r.text
        TestCSR._cid = r.json()["id"]

    def test_list_requires_auth(self, anon):
        assert anon.get(f"{API}/csr/inquiries").status_code == 401

    def test_list_admin_and_cleanup(self, auth_client):
        r = auth_client.get(f"{API}/csr/inquiries")
        assert r.status_code == 200
        assert any(c["id"] == TestCSR._cid for c in r.json())
        assert auth_client.delete(f"{API}/csr/inquiries/{TestCSR._cid}").status_code == 200


# ---------- Users (super_admin gating + editor 403) ----------
class TestUsersRBAC:
    def test_list_users_requires_super(self, anon):
        assert anon.get(f"{API}/users").status_code == 401

    def test_super_admin_create_editor_and_403(self, auth_client, anon):
        # create editor
        email = f"TEST_editor_{uuid.uuid4().hex[:6]}@example.com"
        payload = {"email": email, "name": "TEST Editor", "role": "editor", "password": "Editor@1234"}
        r = auth_client.post(f"{API}/users", json=payload)
        assert r.status_code == 200, r.text
        uid = r.json()["id"]

        # login as editor
        lr = anon.post(f"{API}/auth/login", json={"email": email, "password": "Editor@1234"})
        assert lr.status_code == 200
        editor_token = lr.json()["token"]
        editor_sess = requests.Session()
        editor_sess.headers.update({"Content-Type": "application/json",
                                    "Authorization": f"Bearer {editor_token}"})

        # editor cannot create user (super_admin only)
        rr = editor_sess.post(f"{API}/users", json={"email": "x@y.com", "name": "x",
                                                    "role": "editor", "password": "Pass@1234"})
        assert rr.status_code == 403

        # editor cannot read audit log
        assert editor_sess.get(f"{API}/admin/audit-logs").status_code == 403

        # but editor CAN create a project (editor or super_admin)
        proj = editor_sess.post(f"{API}/projects", json={
            "title": f"TEST_EProj_{uuid.uuid4().hex[:6]}",
            "status": "ongoing",
        })
        assert proj.status_code == 200
        auth_client.delete(f"{API}/projects/{proj.json()['id']}")

        # cleanup
        auth_client.delete(f"{API}/users/{uid}")


# ---------- Upload gate ----------
class TestUpload:
    def test_upload_requires_editor(self, anon):
        # POST without auth → 401
        r = anon.post(f"{API}/upload", files={"file": ("a.jpg", b"x", "image/jpeg")})
        assert r.status_code == 401

    def test_upload_rejects_bad_mime(self, admin_token):
        r = requests.post(
            f"{API}/upload",
            headers={"Authorization": f"Bearer {admin_token}"},
            files={"file": ("a.exe", b"x", "application/x-msdownload")},
        )
        assert r.status_code == 400


# ---------- Audit log ----------
class TestAudit:
    def test_audit_logs_recorded(self, auth_client):
        # Create then delete a testimonial to ensure an audit row exists
        r = auth_client.post(f"{API}/testimonials",
                             json={"name": "TEST_Audit", "quote": "audit q"})
        assert r.status_code == 200
        tid = r.json()["id"]
        auth_client.delete(f"{API}/testimonials/{tid}")

        # super_admin can read audit log
        lr = auth_client.get(f"{API}/admin/audit-logs")
        assert lr.status_code == 200
        logs = lr.json()
        assert isinstance(logs, list) and len(logs) > 0
        actions = {entry.get("action") for entry in logs}
        entities = {entry.get("entity") for entry in logs}
        assert "create" in actions or "delete" in actions
        assert "testimonial" in entities


# ---------- SEO ----------
class TestSEO:
    """SEO endpoints currently served at root path - not exposed via /api/* ingress.
    Test against local backend port to verify implementation
    report ingress issue separately."""

    def _local(self, path):
        return requests.get(f"http://localhost:8001{path}")

    def test_sitemap_backend(self):
        r = self._local("/sitemap.xml")
        assert r.status_code == 200
        body = r.text
        assert "<urlset" in body and "<loc>" in body
        assert "/events" in body

    def test_robots_backend(self):
        r = self._local("/robots.txt")
        assert r.status_code == 200
        body = r.text
        assert "Disallow: /admin" in body
        assert "Sitemap:" in body

    def test_sitemap_public_url_reachable(self):
        """Critical: external URL must reach sitemap for SEO crawlers."""
        r = requests.get(f"{BASE_URL}/sitemap.xml")
        # Document: if this returns HTML, the ingress isn't routing /sitemap.xml to backend.
        assert r.status_code == 200 and "<urlset" in r.text, (
            "sitemap.xml not reachable via public URL - ingress routes only /api/* to backend"
        )


# ---------- Admin stats keys ----------
class TestAdminStatsPhase2:
    def test_stats_has_new_keys(self, auth_client):
        r = auth_client.get(f"{API}/admin/stats")
        assert r.status_code == 200
        d = r.json()
        for k in ["events", "upcoming_events", "documents", "testimonials",
                  "partners", "csr_inquiries", "volunteer_applications",
                  "pending_volunteers", "users"]:
            assert k in d, f"Missing stats key: {k}"
        # Sanity counts based on seed
        assert d["events"] >= 4
        assert d["documents"] >= 6
        assert d["testimonials"] >= 3
        assert d["partners"] >= 5
        assert d["users"] >= 1

"""End-to-end API tests for PPT India NGO platform."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://ngo-impact-hub-15.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@pptindia.org"
ADMIN_PASSWORD = "PPTAdmin@2026"


@pytest.fixture(scope="session")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture()
def anon_client():
    """Fresh session with no cookies/headers - for unauthenticated tests."""
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(client):
    r = client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    return r.json()["token"]


@pytest.fixture(scope="session")
def auth_client(client, admin_token):
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json", "Authorization": f"Bearer {admin_token}"})
    return s


# ---------- Health ----------
class TestHealth:
    def test_root(self, client):
        r = client.get(f"{API}/")
        assert r.status_code == 200
        assert r.json().get("status") == "ok"


# ---------- Auth ----------
class TestAuth:
    def test_login_success(self, client):
        r = client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        data = r.json()
        assert "token" in data and len(data["token"]) > 0
        assert data["user"]["email"] == ADMIN_EMAIL
        assert data["user"]["role"] == "super_admin"

    def test_login_wrong_password(self, client):
        r = client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong-pw"})
        assert r.status_code == 401

    def test_me_requires_auth(self, anon_client):
        r = anon_client.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_with_token(self, auth_client):
        r = auth_client.get(f"{API}/auth/me")
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL


# ---------- Config ----------
class TestConfig:
    def test_get_config_public(self, client):
        r = client.get(f"{API}/config")
        assert r.status_code == 200
        data = r.json()
        assert "hero_title" in data and "stat_people_helped" in data

    def test_update_config_requires_auth(self, anon_client):
        r = anon_client.put(f"{API}/config", json={"hero_title": "x"})
        assert r.status_code == 401

    def test_update_config_admin(self, auth_client, client):
        # fetch current
        current = client.get(f"{API}/config").json()
        new_title = f"TEST hero {uuid.uuid4().hex[:6]}"
        payload = {**current, "hero_title": new_title}
        r = auth_client.put(f"{API}/config", json=payload)
        assert r.status_code == 200
        assert r.json()["hero_title"] == new_title
        # persistence check
        again = client.get(f"{API}/config").json()
        assert again["hero_title"] == new_title
        # restore
        auth_client.put(f"{API}/config", json=current)


# ---------- Projects ----------
class TestProjects:
    def test_list_projects(self, client):
        r = client.get(f"{API}/projects")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) >= 7

    def test_filter_ongoing(self, client):
        r = client.get(f"{API}/projects", params={"status": "ongoing"})
        assert r.status_code == 200
        assert all(p["status"] == "ongoing" for p in r.json())
        assert len(r.json()) >= 3

    def test_filter_completed(self, client):
        r = client.get(f"{API}/projects", params={"status": "completed"})
        assert r.status_code == 200
        assert all(p["status"] == "completed" for p in r.json())

    def test_filter_upcoming(self, client):
        r = client.get(f"{API}/projects", params={"status": "upcoming"})
        assert r.status_code == 200
        assert all(p["status"] == "upcoming" for p in r.json())

    def test_get_by_slug(self, client):
        items = client.get(f"{API}/projects").json()
        slug = items[0]["slug"]
        r = client.get(f"{API}/projects/{slug}")
        assert r.status_code == 200
        assert r.json()["slug"] == slug

    def test_get_404(self, client):
        r = client.get(f"{API}/projects/no-such-project")
        assert r.status_code == 404

    def test_create_requires_auth(self, client):
        r = client.post(f"{API}/projects", json={"title": "X"})
        assert r.status_code == 401

    def test_crud_lifecycle(self, auth_client, client):
        payload = {
            "title": f"TEST_Project_{uuid.uuid4().hex[:6]}",
            "status": "ongoing",
            "category": "Test",
            "location": "Nowhere",
            "beneficiaries": 100,
            "short_description": "test",
            "description": "test desc",
            "featured": False,
        }
        r = auth_client.post(f"{API}/projects", json=payload)
        assert r.status_code == 200
        pid = r.json()["id"]
        assert r.json()["title"] == payload["title"]
        assert r.json()["slug"]

        # update
        upd = {**payload, "title": payload["title"] + "_upd", "status": "completed"}
        r2 = auth_client.put(f"{API}/projects/{pid}", json=upd)
        assert r2.status_code == 200
        assert r2.json()["status"] == "completed"
        # persistence
        assert client.get(f"{API}/projects/{pid}").json()["status"] == "completed"
        # delete
        r3 = auth_client.delete(f"{API}/projects/{pid}")
        assert r3.status_code == 200
        assert client.get(f"{API}/projects/{pid}").status_code == 404


# ---------- News ----------
class TestNews:
    def test_list(self, client):
        r = client.get(f"{API}/news")
        assert r.status_code == 200
        assert len(r.json()) >= 3

    def test_get_by_slug(self, client):
        items = client.get(f"{API}/news").json()
        slug = items[0]["slug"]
        r = client.get(f"{API}/news/{slug}")
        assert r.status_code == 200
        assert "body" in r.json()

    def test_crud(self, auth_client):
        payload = {"title": f"TEST_News_{uuid.uuid4().hex[:6]}", "body": "Some body", "excerpt": "ex"}
        r = auth_client.post(f"{API}/news", json=payload)
        assert r.status_code == 200
        nid = r.json()["id"]
        u = {**payload, "title": payload["title"] + "_u"}
        r2 = auth_client.put(f"{API}/news/{nid}", json=u)
        assert r2.status_code == 200 and r2.json()["title"].endswith("_u")
        r3 = auth_client.delete(f"{API}/news/{nid}")
        assert r3.status_code == 200


# ---------- Team ----------
class TestTeam:
    def test_list(self, client):
        r = client.get(f"{API}/team")
        assert r.status_code == 200 and len(r.json()) >= 5

    def test_filter_leadership(self, client):
        r = client.get(f"{API}/team", params={"category": "leadership"})
        assert r.status_code == 200 and all(t["category"] == "leadership" for t in r.json())

    def test_crud(self, auth_client):
        payload = {"name": f"TEST_{uuid.uuid4().hex[:4]}", "role": "Tester", "category": "board"}
        r = auth_client.post(f"{API}/team", json=payload)
        assert r.status_code == 200
        tid = r.json()["id"]
        r2 = auth_client.put(f"{API}/team/{tid}", json={**payload, "role": "Updated"})
        assert r2.status_code == 200 and r2.json()["role"] == "Updated"
        assert auth_client.delete(f"{API}/team/{tid}").status_code == 200


# ---------- Gallery ----------
class TestGallery:
    def test_list(self, client):
        r = client.get(f"{API}/gallery")
        assert r.status_code == 200 and len(r.json()) >= 8

    def test_crud(self, auth_client):
        payload = {"title": "TEST_img", "image": "https://example.com/x.jpg", "category": "test"}
        r = auth_client.post(f"{API}/gallery", json=payload)
        assert r.status_code == 200
        gid = r.json()["id"]
        assert auth_client.delete(f"{API}/gallery/{gid}").status_code == 200


# ---------- Contact ----------
class TestContact:
    def test_submit_public(self, client):
        payload = {"name": "TEST User", "email": "test@example.com", "message": "Hello", "subject": "Hi"}
        r = client.post(f"{API}/contact", json=payload)
        assert r.status_code == 200
        d = r.json()
        assert d["name"] == "TEST User" and d["read"] is False
        return d["id"]

    def test_list_requires_auth(self, anon_client):
        assert anon_client.get(f"{API}/contact").status_code == 401

    def test_mark_and_delete(self, client, auth_client):
        # create message
        r = client.post(f"{API}/contact", json={"name": "TEST2", "email": "t2@example.com", "message": "x"})
        mid = r.json()["id"]
        # listing as admin
        items = auth_client.get(f"{API}/contact").json()
        assert any(m["id"] == mid for m in items)
        # mark read
        r2 = auth_client.patch(f"{API}/contact/{mid}/read")
        assert r2.status_code == 200
        # confirm read flipped
        items2 = auth_client.get(f"{API}/contact").json()
        assert any(m["id"] == mid and m["read"] is True for m in items2)
        # delete
        assert auth_client.delete(f"{API}/contact/{mid}").status_code == 200


# ---------- Admin stats ----------
class TestAdminStats:
    def test_requires_auth(self, anon_client):
        assert anon_client.get(f"{API}/admin/stats").status_code == 401

    def test_stats(self, auth_client):
        r = auth_client.get(f"{API}/admin/stats")
        assert r.status_code == 200
        d = r.json()
        for k in ["projects", "ongoing", "completed", "upcoming", "news", "team", "gallery", "unread_messages",
                  "sponsorships", "active_sponsorships"]:
            assert k in d, f"Missing key in admin stats: {k}"
        assert d["projects"] >= 7


# ---------- Sponsorships (iteration 2) ----------
class TestSponsorships:
    """Public POST + admin GET/PATCH/DELETE for sponsorship pledges."""

    def test_create_public_no_auth(self, anon_client):
        payload = {
            "name": f"TEST_Sponsor_{uuid.uuid4().hex[:6]}",
            "email": "TEST_sponsor@example.com",
            "phone": "+91-9999999999",
            "tier": "village",
            "amount": 2500,
            "frequency": "monthly",
            "message": "Happy to support!",
        }
        r = anon_client.post(f"{API}/sponsorships", json=payload)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["id"]
        assert d["created_at"]
        assert d["status"] == "pending"
        assert d["name"] == payload["name"]
        assert d["tier"] == "village"
        assert d["amount"] == 2500
        assert d["frequency"] == "monthly"
        # store id on class for downstream
        TestSponsorships._created_id = d["id"]

    def test_create_child_tier_default_pending(self, anon_client):
        payload = {
            "name": "TEST_Child_Sponsor",
            "email": "TEST_child@example.com",
            "tier": "child",
            "amount": 500,
            "frequency": "monthly",
        }
        r = anon_client.post(f"{API}/sponsorships", json=payload)
        assert r.status_code == 200
        d = r.json()
        assert d["status"] == "pending"
        assert d["tier"] == "child"
        TestSponsorships._child_id = d["id"]

    def test_create_invalid_email_422(self, anon_client):
        r = anon_client.post(f"{API}/sponsorships", json={
            "name": "X", "email": "not-an-email", "amount": 100, "tier": "child", "frequency": "monthly"
        })
        assert r.status_code in (400, 422)

    def test_list_requires_auth(self, anon_client):
        r = anon_client.get(f"{API}/sponsorships")
        assert r.status_code == 401

    def test_list_admin(self, auth_client):
        r = auth_client.get(f"{API}/sponsorships")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        ids = [it.get("id") for it in items]
        assert TestSponsorships._created_id in ids

    def test_patch_status_requires_auth(self, anon_client):
        sid = TestSponsorships._created_id
        r = anon_client.patch(f"{API}/sponsorships/{sid}/status", params={"status": "active"})
        assert r.status_code == 401

    def test_patch_status_admin(self, auth_client):
        sid = TestSponsorships._created_id
        r = auth_client.patch(f"{API}/sponsorships/{sid}/status", params={"status": "active"})
        assert r.status_code == 200
        # verify persistence via list
        items = auth_client.get(f"{API}/sponsorships").json()
        match = next((it for it in items if it["id"] == sid), None)
        assert match is not None
        assert match["status"] == "active"

    def test_admin_stats_active_count_reflects(self, auth_client):
        # at least 1 active sponsorship now
        d = auth_client.get(f"{API}/admin/stats").json()
        assert d["active_sponsorships"] >= 1
        assert d["sponsorships"] >= 2

    def test_delete_requires_auth(self, anon_client):
        sid = TestSponsorships._created_id
        r = anon_client.delete(f"{API}/sponsorships/{sid}")
        assert r.status_code == 401

    def test_delete_admin_and_cleanup(self, auth_client):
        # delete both created records
        for sid in [TestSponsorships._created_id, TestSponsorships._child_id]:
            r = auth_client.delete(f"{API}/sponsorships/{sid}")
            assert r.status_code == 200
        items = auth_client.get(f"{API}/sponsorships").json()
        remaining = [it["id"] for it in items]
        assert TestSponsorships._created_id not in remaining
        assert TestSponsorships._child_id not in remaining

    def test_delete_404(self, auth_client):
        r = auth_client.delete(f"{API}/sponsorships/non-existent-id")
        assert r.status_code == 404

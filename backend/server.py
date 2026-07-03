from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
import bcrypt
import jwt
import requests
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

from fastapi import (
    FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File, Header, Query
)
from fastapi.responses import PlainTextResponse, Response as FastResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict

# ---------- App & DB ----------
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="PPT India API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
log = logging.getLogger("ppt")

JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALG = "HS256"
ACCESS_TTL_MIN = 60 * 24

# ---------- Storage ----------
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = os.environ.get("APP_NAME", "pptindia")
_storage_key: Optional[str] = None
PUBLIC_BACKEND_URL = os.environ.get("PUBLIC_BACKEND_URL", "")  # used for sitemap


def init_storage() -> Optional[str]:
    global _storage_key
    if _storage_key:
        return _storage_key
    if not EMERGENT_KEY:
        log.warning("EMERGENT_LLM_KEY missing; storage disabled")
        return None
    try:
        r = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
        r.raise_for_status()
        _storage_key = r.json()["storage_key"]
        log.info("Object storage initialised")
        return _storage_key
    except Exception as e:
        log.error(f"Storage init failed: {e}")
        return None


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    if not key:
        raise HTTPException(503, "Storage unavailable")
    r = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120,
    )
    if r.status_code == 403:  # key expired -> reinit once
        globals()["_storage_key"] = None
        key = init_storage()
        r = requests.put(
            f"{STORAGE_URL}/objects/{path}",
            headers={"X-Storage-Key": key, "Content-Type": content_type},
            data=data, timeout=120,
        )
    r.raise_for_status()
    return r.json()


def get_object(path: str):
    key = init_storage()
    if not key:
        raise HTTPException(503, "Storage unavailable")
    r = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    if r.status_code == 403:
        globals()["_storage_key"] = None
        key = init_storage()
        r = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    if r.status_code == 404:
        raise HTTPException(404, "File not found")
    r.raise_for_status()
    return r.content, r.headers.get("Content-Type", "application/octet-stream")


# ---------- Auth utils ----------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    return bcrypt.checkpw(pw.encode(), hashed.encode())


def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "type": "access",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TTL_MIN),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(401, "Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")
    if payload.get("type") != "access":
        raise HTTPException(401, "Invalid token type")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user


def require_role(*roles: str):
    async def _check(user=Depends(get_current_user)):
        if user.get("role") not in roles:
            raise HTTPException(403, f"Requires role: {', '.join(roles)}")
        return user
    return _check


require_super = require_role("super_admin")
require_editor = require_role("super_admin", "editor")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


async def audit(user: dict, action: str, entity: str, entity_id: str = "", details: str = ""):
    await db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user.get("id"),
        "user_email": user.get("email"),
        "action": action,
        "entity": entity,
        "entity_id": entity_id,
        "details": details,
        "created_at": now_iso(),
    })


# ---------- Schemas ----------
class LoginInput(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    email: EmailStr
    name: str
    role: str


class UserCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    email: EmailStr
    name: str
    password: str
    role: Literal["super_admin", "editor"] = "editor"


class UserUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: Optional[str] = None
    role: Optional[Literal["super_admin", "editor"]] = None
    password: Optional[str] = None


# ---------- Helpers ----------
def slugify(value: str) -> str:
    import re
    v = re.sub(r"[^a-zA-Z0-9\s-]", "", value).strip().lower()
    return re.sub(r"[\s-]+", "-", v) or str(uuid.uuid4())[:8]


async def list_collection(coll, query, sort_field="created_at", sort_dir=-1, limit=500):
    return await db[coll].find(query, {"_id": 0}).sort(sort_field, sort_dir).to_list(limit)


# ---------- Auth ----------
auth_router = APIRouter(prefix="/auth", tags=["auth"])


@auth_router.post("/login")
async def login(payload: LoginInput, response: Response):
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(401, "Invalid email or password")
    token = create_access_token(user["id"], user["email"], user.get("role", "editor"))
    response.set_cookie("access_token", token, httponly=True, secure=True, samesite="none",
                        max_age=ACCESS_TTL_MIN * 60, path="/")
    return {"token": token, "user": {"id": user["id"], "email": user["email"], "name": user["name"], "role": user.get("role", "editor")}}


@auth_router.post("/logout")
async def logout(response: Response, user=Depends(get_current_user)):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@auth_router.get("/me", response_model=UserOut)
async def me(user=Depends(get_current_user)):
    return UserOut(id=user["id"], email=user["email"], name=user["name"], role=user.get("role", "editor"))


# ---------- Users (super_admin only) ----------
users_router = APIRouter(prefix="/users", tags=["users"])


@users_router.get("")
async def list_users(user=Depends(require_super)):
    docs = await db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", 1).to_list(200)
    return docs


@users_router.post("")
async def create_user(payload: UserCreate, user=Depends(require_super)):
    email = payload.email.lower()
    if await db.users.find_one({"email":
        email}):
        raise HTTPException(400, "Email already exists")
    new = {
        "id": str(uuid.uuid4()),
        "email": email,
        "name": payload.name,
        "role": payload.role,
        "password_hash": hash_password(payload.password),
        "created_at": now_iso(),
    }
    await db.users.insert_one(new)
    await audit(user, "create", "user", new["id"], email)
    new.pop("_id", None)
    new.pop("password_hash", None)
    return new


@users_router.put("/{uid}")
async def update_user(uid: str, payload: UserUpdate, user=Depends(require_super)):
    upd: dict = {}
    if payload.name is not None:
        upd["name"] = payload.name
    if payload.role is not None:
        upd["role"] = payload.role
    if payload.password:
        upd["password_hash"] = hash_password(payload.password)
    if not upd:
        return {"ok": True}
    res = await db.users.find_one_and_update({"id": uid}, {"$set": upd}, return_document=True)
    if not res:
        raise HTTPException(404, "User not found")
    await audit(user, "update", "user", uid)
    res.pop("_id", None)
    res.pop("password_hash", None)
    return res


@users_router.delete("/{uid}")
async def delete_user(uid: str, user=Depends(require_super)):
    if uid == user["id"]:
        raise HTTPException(400, "Cannot delete yourself")
    r = await db.users.delete_one({"id": uid})
    if r.deleted_count == 0:
        raise HTTPException(404, "User not found")
    await audit(user, "delete", "user", uid)
    return {"ok": True}


# ---------- Site config ----------
class SiteConfig(BaseModel):
    model_config = ConfigDict(extra="ignore")
    hero_title: str = "Empowering Communities, Transforming Lives"
    hero_subtitle: str = ""
    hero_image: str = ""
    hero_slides: List[str] = Field(default_factory=list)
    mission: str = ""
    vision: str = ""
    aims: List[str] = Field(default_factory=list)
    founded_year: int = 1983
    stat_families: int = 0
    stat_children: int = 0
    stat_villages: int = 0
    stat_volunteers: int = 0
    stat_women: int = 0
    stat_trees: int = 0
    stat_camps: int = 0
    stat_projects_completed: int = 0
    stat_projects_ongoing: int = 0
    contact_email: str = ""
    contact_phone: str = ""
    contact_address: str = ""
    bank_name: str = ""
    bank_account: str = ""
    bank_ifsc: str = ""
    bank_upi: str = ""
    tax_80g: str = ""
    facebook: Optional[str] = ""
    twitter: Optional[str] = ""
    instagram: Optional[str] = ""
    youtube: Optional[str] = ""
    linkedin: Optional[str] = ""


config_router = APIRouter(prefix="/config", tags=["config"])


async def get_config_doc() -> dict:
    doc = await db.config.find_one({"key": "site"}, {"_id": 0})
    if not doc:
        d = DEFAULT_SITE_CONFIG.copy()
        d["key"] = "site"
        await db.config.insert_one(d)
        d.pop("key", None)
        d.pop("_id", None)
        return d
    doc.pop("key", None)
    # backfill missing fields
    for k, v in DEFAULT_SITE_CONFIG.items():
        doc.setdefault(k, v)
    return doc


@config_router.get("")
async def read_config():
    return await get_config_doc()


@config_router.put("")
async def update_config(payload: SiteConfig, user=Depends(require_editor)):
    data = payload.model_dump()
    await db.config.update_one({"key": "site"}, {"$set": data}, upsert=True)
    await audit(user, "update", "site_config")
    return data


# ---------- Generic CRUD factory ----------
def make_crud(coll_name: str, prefix: str, public_list: bool = True):
    r = APIRouter(prefix=prefix, tags=[coll_name])

    @r.get("")
    async def _list(q_status: Optional[str] = Query(None, alias="status"),
                    q_category: Optional[str] = Query(None, alias="category"),
                    q_published: Optional[bool] = Query(None, alias="published"),
                    q_featured: Optional[bool] = Query(None, alias="featured")):
        query: dict = {}
        if q_status:
            query["status"] = q_status
        if q_category:
            query["category"] = q_category
        if q_published is not None:
            query["published"] = q_published
        if q_featured is not None:
            query["featured"] = q_featured
        return await list_collection(coll_name, query, "created_at", -1)

    @r.get("/{id_or_slug}")
    async def _get(id_or_slug: str):
        doc = await db[coll_name].find_one(
            {"$or": [{"id": id_or_slug}, {"slug": id_or_slug}]}, {"_id": 0}
        )
        if not doc:
            raise HTTPException(404, "Not found")
        return doc

    return r


# ---------- Projects ----------
class ProjectIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str
    slug: Optional[str] = None
    status: Literal["ongoing", "completed", "upcoming"] = "ongoing"
    category: Optional[str] = None
    location: Optional[str] = None
    cover_image: Optional[str] = None
    short_description: Optional[str] = None
    description: Optional[str] = None
    objectives: List[str] = Field(default_factory=list)
    timeline_start: Optional[str] = None
    timeline_end: Optional[str] = None
    budget: Optional[str] = None
    funding_source: Optional[str] = None
    beneficiaries: int = 0
    progress: int = 0  # 0-100
    gallery: List[str] = Field(default_factory=list)
    documents: List[dict] = Field(default_factory=list)  # [{title, url}]
    videos: List[str] = Field(default_factory=list)
    featured: bool = False


projects_router = APIRouter(prefix="/projects", tags=["projects"])


@projects_router.get("")
async def list_projects(status: Optional[str] = None, featured: Optional[bool] = None, category: Optional[str] = None):
    q: dict = {}
    if status:
        q["status"] = status
    if featured is not None:
        q["featured"] = featured
    if category:
        q["category"] = category
    return await list_collection("projects", q, "created_at", -1)


@projects_router.get("/{id_or_slug}")
async def get_project(id_or_slug: str):
    doc = await db.projects.find_one({"$or": [{"id": id_or_slug}, {"slug": id_or_slug}]}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Project not found")
    return doc


@projects_router.post("")
async def create_project(payload: ProjectIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["slug"] = data.get("slug") or slugify(data["title"])
    data["created_at"] = now_iso()
    data["updated_at"] = data["created_at"]
    await db.projects.insert_one(data)
    await audit(user, "create", "project", data["id"], data["title"])
    data.pop("_id", None)
    return data


@projects_router.put("/{pid}")
async def update_project(pid: str, payload: ProjectIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["slug"] = data.get("slug") or slugify(data["title"])
    data["updated_at"] = now_iso()
    res = await db.projects.find_one_and_update({"id": pid}, {"$set": data}, return_document=True)
    if not res:
        raise HTTPException(404, "Project not found")
    await audit(user, "update", "project", pid, data["title"])
    res.pop("_id", None)
    return res


@projects_router.delete("/{pid}")
async def delete_project(pid: str, user=Depends(require_editor)):
    r = await db.projects.delete_one({"id": pid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Project not found")
    await audit(user, "delete", "project", pid)
    return {"ok": True}


# ---------- News ----------
class NewsIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str
    slug: Optional[str] = None
    cover_image: Optional[str] = None
    excerpt: Optional[str] = None
    body: str
    author: Optional[str] = "PPT India"
    category: Optional[str] = "Stories"
    tags: List[str] = Field(default_factory=list)
    published: bool = True
    featured: bool = False
    published_at: Optional[str] = None


news_router = APIRouter(prefix="/news", tags=["news"])


@news_router.get("")
async def list_news(published: Optional[bool] = None, category: Optional[str] = None, featured: Optional[bool] = None):
    q: dict = {}
    if published is not None:
        q["published"] = published
    if category:
        q["category"] = category
    if featured is not None:
        q["featured"] = featured
    return await list_collection("news", q, "published_at", -1)


@news_router.get("/{id_or_slug}")
async def get_news(id_or_slug: str):
    doc = await db.news.find_one({"$or": [{"id": id_or_slug}, {"slug": id_or_slug}]}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Not found")
    return doc


@news_router.post("")
async def create_news(payload: NewsIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["slug"] = data.get("slug") or slugify(data["title"])
    data["created_at"] = now_iso()
    data["updated_at"] = data["created_at"]
    data["published_at"] = data.get("published_at") or data["created_at"]
    await db.news.insert_one(data)
    await audit(user, "create", "news", data["id"], data["title"])
    data.pop("_id", None)
    return data


@news_router.put("/{nid}")
async def update_news(nid: str, payload: NewsIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["slug"] = data.get("slug") or slugify(data["title"])
    data["updated_at"] = now_iso()
    res = await db.news.find_one_and_update({"id": nid}, {"$set": data}, return_document=True)
    if not res:
        raise HTTPException(404, "Not found")
    await audit(user, "update", "news", nid)
    res.pop("_id", None)
    return res


@news_router.delete("/{nid}")
async def delete_news(nid: str, user=Depends(require_editor)):
    r = await db.news.delete_one({"id": nid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "news", nid)
    return {"ok": True}


# ---------- Team ----------
class TeamIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    role: str
    bio: Optional[str] = None
    photo: Optional[str] = None
    category: Literal["leadership", "board", "volunteer"] = "leadership"
    order: int = 0
    linkedin: Optional[str] = None
    email: Optional[EmailStr] = None


team_router = APIRouter(prefix="/team", tags=["team"])


@team_router.get("")
async def list_team(category: Optional[str] = None):
    q: dict = {}
    if category:
        q["category"] = category
    return await list_collection("team", q, "order", 1)


@team_router.post("")
async def create_team(payload: TeamIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    await db.team.insert_one(data)
    await audit(user, "create", "team", data["id"], data["name"])
    data.pop("_id", None)
    return data


@team_router.put("/{tid}")
async def update_team(tid: str, payload: TeamIn, user=Depends(require_editor)):
    res = await db.team.find_one_and_update({"id": tid}, {"$set": payload.model_dump()}, return_document=True)
    if not res:
        raise HTTPException(404, "Not found")
    await audit(user, "update", "team", tid)
    res.pop("_id", None)
    return res


@team_router.delete("/{tid}")
async def delete_team(tid: str, user=Depends(require_editor)):
    r = await db.team.delete_one({"id": tid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "team", tid)
    return {"ok": True}


# ---------- Gallery ----------
class GalleryIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: Optional[str] = None
    image: str
    category: Optional[str] = "general"
    order: int = 0
    video_url: Optional[str] = None


gallery_router = APIRouter(prefix="/gallery", tags=["gallery"])


@gallery_router.get("")
async def list_gallery(category: Optional[str] = None):
    q: dict = {}
    if category:
        q["category"] = category
    return await list_collection("gallery", q, "order", 1)


@gallery_router.post("")
async def create_gallery(payload: GalleryIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    await db.gallery.insert_one(data)
    await audit(user, "create", "gallery", data["id"])
    data.pop("_id", None)
    return data


@gallery_router.delete("/{gid}")
async def delete_gallery(gid: str, user=Depends(require_editor)):
    r = await db.gallery.delete_one({"id": gid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "gallery", gid)
    return {"ok": True}


# ---------- Events ----------
class EventIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str
    slug: Optional[str] = None
    description: str
    cover_image: Optional[str] = None
    event_date: str  # ISO
    end_date: Optional[str] = None
    location: Optional[str] = None
    category: Optional[str] = "community"
    status: Literal["upcoming", "past", "cancelled"] = "upcoming"
    rsvp_url: Optional[str] = None


events_router = APIRouter(prefix="/events", tags=["events"])


@events_router.get("")
async def list_events(status: Optional[str] = None):
    q: dict = {}
    if status:
        q["status"] = status
    return await list_collection("events", q, "event_date", 1)


@events_router.get("/{id_or_slug}")
async def get_event(id_or_slug: str):
    doc = await db.events.find_one({"$or": [{"id": id_or_slug}, {"slug": id_or_slug}]}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Not found")
    return doc


@events_router.post("")
async def create_event(payload: EventIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["slug"] = data.get("slug") or slugify(data["title"])
    data["created_at"] = now_iso()
    await db.events.insert_one(data)
    await audit(user, "create", "event", data["id"], data["title"])
    data.pop("_id", None)
    return data


@events_router.put("/{eid}")
async def update_event(eid: str, payload: EventIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["slug"] = data.get("slug") or slugify(data["title"])
    res = await db.events.find_one_and_update({"id": eid}, {"$set": data}, return_document=True)
    if not res:
        raise HTTPException(404, "Not found")
    await audit(user, "update", "event", eid)
    res.pop("_id", None)
    return res


@events_router.delete("/{eid}")
async def delete_event(eid: str, user=Depends(require_editor)):
    r = await db.events.delete_one({"id": eid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "event", eid)
    return {"ok": True}


# ---------- Volunteers ----------
class VolunteerIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    email: EmailStr
    phone: Optional[str] = None
    city: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    availability: Optional[str] = None  # weekends/weekdays/flexible
    interest_area: Optional[str] = None
    message: Optional[str] = None


class VolunteerOpportunityIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str
    description: str
    location: Optional[str] = None
    commitment: Optional[str] = None  # eg "4 hrs / week"
    skills_required: List[str] = Field(default_factory=list)
    active: bool = True


vol_router = APIRouter(prefix="/volunteers", tags=["volunteers"])


@vol_router.post("/apply")
async def apply_volunteer(payload: VolunteerIn):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    data["status"] = "pending"
    await db.volunteer_applications.insert_one(data)
    data.pop("_id", None)
    return data


@vol_router.get("/applications")
async def list_applications(user=Depends(require_editor)):
    return await list_collection("volunteer_applications", {}, "created_at", -1)


@vol_router.patch("/applications/{aid}/status")
async def update_application(aid: str, status: str, user=Depends(require_editor)):
    if status not in ("pending", "approved", "rejected"):
        raise HTTPException(400, "Invalid status")
    r = await db.volunteer_applications.update_one({"id": aid}, {"$set": {"status": status}})
    if r.matched_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "update", "volunteer_application", aid, status)
    return {"ok": True}


@vol_router.delete("/applications/{aid}")
async def delete_application(aid: str, user=Depends(require_editor)):
    r = await db.volunteer_applications.delete_one({"id": aid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "volunteer_application", aid)
    return {"ok": True}


@vol_router.get("/opportunities")
async def list_opportunities(active: Optional[bool] = None):
    q: dict = {}
    if active is not None:
        q["active"] = active
    return await list_collection("volunteer_opportunities", q, "created_at", -1)


@vol_router.post("/opportunities")
async def create_opportunity(payload: VolunteerOpportunityIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    await db.volunteer_opportunities.insert_one(data)
    await audit(user, "create", "opportunity", data["id"], data["title"])
    data.pop("_id", None)
    return data


@vol_router.put("/opportunities/{oid}")
async def update_opportunity(oid: str, payload: VolunteerOpportunityIn, user=Depends(require_editor)):
    res = await db.volunteer_opportunities.find_one_and_update({"id": oid}, {"$set": payload.model_dump()}, return_document=True)
    if not res:
        raise HTTPException(404, "Not found")
    await audit(user, "update", "opportunity", oid)
    res.pop("_id", None)
    return res


@vol_router.delete("/opportunities/{oid}")
async def delete_opportunity(oid: str, user=Depends(require_editor)):
    r = await db.volunteer_opportunities.delete_one({"id": oid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "opportunity", oid)
    return {"ok": True}


# ---------- Documents / Reports ----------
class DocumentIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str
    description: Optional[str] = None
    file_url: str
    cover_image: Optional[str] = None
    category: Literal["annual_report", "financial", "csr", "impact", "brochure", "policy", "other"] = "annual_report"
    year: Optional[int] = None
    published: bool = True


docs_router = APIRouter(prefix="/documents", tags=["documents"])


@docs_router.get("")
async def list_documents(category: Optional[str] = None, year: Optional[int] = None):
    q: dict = {"published": True}
    if category:
        q["category"] = category
    if year:
        q["year"] = year
    return await list_collection("documents", q, "year", -1)


@docs_router.get("/all")
async def list_all_documents(user=Depends(require_editor)):
    return await list_collection("documents", {}, "year", -1)


@docs_router.post("")
async def create_document(payload: DocumentIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    await db.documents.insert_one(data)
    await audit(user, "create", "document", data["id"], data["title"])
    data.pop("_id", None)
    return data


@docs_router.put("/{did}")
async def update_document(did: str, payload: DocumentIn, user=Depends(require_editor)):
    res = await db.documents.find_one_and_update({"id": did}, {"$set": payload.model_dump()}, return_document=True)
    if not res:
        raise HTTPException(404, "Not found")
    await audit(user, "update", "document", did)
    res.pop("_id", None)
    return res


@docs_router.delete("/{did}")
async def delete_document(did: str, user=Depends(require_editor)):
    r = await db.documents.delete_one({"id": did})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "document", did)
    return {"ok": True}


# ---------- Testimonials ----------
class TestimonialIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    role: Optional[str] = None  # "Beneficiary, Karimnagar" / "Volunteer" etc
    quote: str
    photo: Optional[str] = None
    location: Optional[str] = None
    rating: int = 5
    featured: bool = False
    order: int = 0


testim_router = APIRouter(prefix="/testimonials", tags=["testimonials"])


@testim_router.get("")
async def list_testimonials(featured: Optional[bool] = None):
    q: dict = {}
    if featured is not None:
        q["featured"] = featured
    return await list_collection("testimonials", q, "order", 1)


@testim_router.post("")
async def create_testimonial(payload: TestimonialIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    await db.testimonials.insert_one(data)
    await audit(user, "create", "testimonial", data["id"])
    data.pop("_id", None)
    return data


@testim_router.put("/{tid}")
async def update_testimonial(tid: str, payload: TestimonialIn, user=Depends(require_editor)):
    res = await db.testimonials.find_one_and_update({"id": tid}, {"$set": payload.model_dump()}, return_document=True)
    if not res:
        raise HTTPException(404, "Not found")
    await audit(user, "update", "testimonial", tid)
    res.pop("_id", None)
    return res


@testim_router.delete("/{tid}")
async def delete_testimonial(tid: str, user=Depends(require_editor)):
    r = await db.testimonials.delete_one({"id": tid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "testimonial", tid)
    return {"ok": True}


# ---------- Partners ----------
class PartnerIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    logo: str
    website: Optional[str] = None
    category: Literal["funder", "csr", "implementing", "media", "government"] = "funder"
    order: int = 0


partners_router = APIRouter(prefix="/partners", tags=["partners"])


@partners_router.get("")
async def list_partners(category: Optional[str] = None):
    q: dict = {}
    if category:
        q["category"] = category
    return await list_collection("partners", q, "order", 1)


@partners_router.post("")
async def create_partner(payload: PartnerIn, user=Depends(require_editor)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    await db.partners.insert_one(data)
    await audit(user, "create", "partner", data["id"], data["name"])
    data.pop("_id", None)
    return data


@partners_router.put("/{pid}")
async def update_partner(pid: str, payload: PartnerIn, user=Depends(require_editor)):
    res = await db.partners.find_one_and_update({"id": pid}, {"$set": payload.model_dump()}, return_document=True)
    if not res:
        raise HTTPException(404, "Not found")
    await audit(user, "update", "partner", pid)
    res.pop("_id", None)
    return res


@partners_router.delete("/{pid}")
async def delete_partner(pid: str, user=Depends(require_editor)):
    r = await db.partners.delete_one({"id": pid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "partner", pid)
    return {"ok": True}


# ---------- CSR inquiries ----------
class CSRInquiryIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    company: str
    contact_name: str
    email: EmailStr
    phone: Optional[str] = None
    designation: Optional[str] = None
    budget_range: Optional[str] = None
    sdg_focus: List[str] = Field(default_factory=list)
    message: Optional[str] = None


csr_router = APIRouter(prefix="/csr", tags=["csr"])


@csr_router.post("/inquiries")
async def create_csr(payload: CSRInquiryIn):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    data["status"] = "new"
    await db.csr_inquiries.insert_one(data)
    data.pop("_id", None)
    return data


@csr_router.get("/inquiries")
async def list_csr(user=Depends(require_editor)):
    return await list_collection("csr_inquiries", {}, "created_at", -1)


@csr_router.delete("/inquiries/{cid}")
async def delete_csr(cid: str, user=Depends(require_editor)):
    r = await db.csr_inquiries.delete_one({"id": cid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "csr_inquiry", cid)
    return {"ok": True}


# ---------- Contact ----------
class ContactIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    email: EmailStr
    phone: Optional[str] = None
    subject: Optional[str] = None
    message: str


contact_router = APIRouter(prefix="/contact", tags=["contact"])


@contact_router.post("")
async def submit_contact(payload: ContactIn):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    data["read"] = False
    await db.messages.insert_one(data)
    data.pop("_id", None)
    return data


@contact_router.get("")
async def list_messages(user=Depends(require_editor)):
    return await list_collection("messages", {}, "created_at", -1)


@contact_router.patch("/{mid}/read")
async def mark_read(mid: str, user=Depends(require_editor)):
    await db.messages.update_one({"id": mid}, {"$set": {"read": True}})
    return {"ok": True}


@contact_router.delete("/{mid}")
async def delete_message(mid: str, user=Depends(require_editor)):
    r = await db.messages.delete_one({"id": mid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "message", mid)
    return {"ok": True}


# ---------- Sponsorships ----------
class SponsorshipIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    email: EmailStr
    phone: Optional[str] = None
    tier: Literal["child", "village", "project", "custom"] = "child"
    amount: int
    frequency: Literal["monthly", "quarterly", "yearly"] = "monthly"
    project_id: Optional[str] = None
    project_title: Optional[str] = None
    message: Optional[str] = None


sponsor_router = APIRouter(prefix="/sponsorships", tags=["sponsorships"])


@sponsor_router.post("")
async def create_sponsorship(payload: SponsorshipIn):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    data["status"] = "pending"
    await db.sponsorships.insert_one(data)
    data.pop("_id", None)
    return data


@sponsor_router.get("")
async def list_sponsorships(user=Depends(require_editor)):
    return await list_collection("sponsorships", {}, "created_at", -1)


@sponsor_router.patch("/{sid}/status")
async def update_sponsorship_status(sid: str, status: str, user=Depends(require_editor)):
    if status not in ("pending", "active", "cancelled"):
        raise HTTPException(400, "Invalid status")
    r = await db.sponsorships.update_one({"id": sid}, {"$set": {"status": status}})
    if r.matched_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "update", "sponsorship", sid, status)
    return {"ok": True}


@sponsor_router.delete("/{sid}")
async def delete_sponsorship(sid: str, user=Depends(require_editor)):
    r = await db.sponsorships.delete_one({"id": sid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    await audit(user, "delete", "sponsorship", sid)
    return {"ok": True}


# ---------- Uploads ----------
ALLOWED_MIME = {
    "image/jpeg", "image/png", "image/webp", "image/gif",
    "application/pdf", "video/mp4", "video/webm",
}
MAX_SIZE = 15 * 1024 * 1024  # 15 MB


@api.post("/upload")
async def upload(file: UploadFile = File(...), user=Depends(require_editor)):
    if file.content_type not in ALLOWED_MIME:
        raise HTTPException(400, f"Unsupported content type: {file.content_type}")
    data = await file.read()
    if len(data) > MAX_SIZE:
        raise HTTPException(400, f"File too large (max {MAX_SIZE // (1024*1024)} MB)")
    ext = (file.filename.rsplit(".", 1)[-1] if "." in (file.filename or "") else "bin").lower()
    path = f"{APP_NAME}/uploads/{user['id']}/{uuid.uuid4()}.{ext}"
    result = put_object(path, data, file.content_type)
    canonical = result.get("path", path)
    record = {
        "id": str(uuid.uuid4()),
        "storage_path": canonical,
        "original_filename": file.filename,
        "content_type": file.content_type,
        "size": result.get("size", len(data)),
        "uploaded_by": user["id"],
        "is_deleted": False,
        "created_at": now_iso(),
    }
    await db.files.insert_one(record)
    record.pop("_id", None)
    record["url"] = f"/api/files/{canonical}"
    return record


@api.get("/files/{path:path}")
async def download_file(path: str):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(404, "File not found")
    content, ct = get_object(path)
    return FastResponse(content=content, media_type=record.get("content_type", ct))


# ---------- Admin stats + audit ----------
@api.get("/admin/stats")
async def admin_stats(user=Depends(require_editor)):
    return {
        "projects": await db.projects.count_documents({}),
        "ongoing": await db.projects.count_documents({"status": "ongoing"}),
        "completed": await db.projects.count_documents({"status": "completed"}),
        "upcoming": await db.projects.count_documents({"status": "upcoming"}),
        "news": await db.news.count_documents({}),
        "team": await db.team.count_documents({}),
        "gallery": await db.gallery.count_documents({}),
        "events": await db.events.count_documents({}),
        "upcoming_events": await db.events.count_documents({"status": "upcoming"}),
        "messages": await db.messages.count_documents({}),
        "unread_messages": await db.messages.count_documents({"read": False}),
        "sponsorships": await db.sponsorships.count_documents({}),
        "active_sponsorships": await db.sponsorships.count_documents({"status": "active"}),
        "volunteer_applications": await db.volunteer_applications.count_documents({}),
        "pending_volunteers": await db.volunteer_applications.count_documents({"status": "pending"}),
        "documents": await db.documents.count_documents({}),
        "testimonials": await db.testimonials.count_documents({}),
        "partners": await db.partners.count_documents({}),
        "csr_inquiries": await db.csr_inquiries.count_documents({}),
        "users": await db.users.count_documents({}),
    }


@api.get("/admin/audit-logs")
async def list_audit_logs(limit: int = 100, user=Depends(require_super)):
    return await db.audit_logs.find({}, {"_id": 0}).sort("created_at", -1).to_list(limit)


@api.get("/admin/analytics")
async def admin_analytics(user=Depends(require_editor)):
    """Time-series + breakdown analytics for the admin dashboard charts."""
    now = datetime.now(timezone.utc)
    days = 30
    buckets = {(now - timedelta(days=i)).strftime("%Y-%m-%d"): {
        "date": (now - timedelta(days=i)).strftime("%b %d"),
        "sponsorships": 0, "volunteers": 0, "messages": 0,
    } for i in range(days - 1, -1, -1)}

    async def bucketize(coll: str, key: str):
        cutoff = (now - timedelta(days=days)).isoformat()
        async for d in db[coll].find({"created_at": {"$gte": cutoff}}, {"_id": 0, "created_at": 1}):
            day = d["created_at"][:10]
            if day in buckets:
                buckets[day][key] += 1

    await bucketize("sponsorships", "sponsorships")
    await bucketize("volunteer_applications", "volunteers")
    await bucketize("messages", "messages")

    projects_by_status = []
    for s in ("ongoing", "completed", "upcoming"):
        projects_by_status.append({"status": s, "count": await db.projects.count_documents({"status": s})})

    vol_by_status = []
    for s in ("pending", "approved", "rejected"):
        vol_by_status.append({"status": s, "count": await db.volunteer_applications.count_documents({"status": s})})

    sponsor_by_status = []
    for s in ("pending", "active", "cancelled"):
        sponsor_by_status.append({"status": s, "count": await db.sponsorships.count_documents({"status": s})})

    content_mix = [
        {"name": "News", "count": await db.news.count_documents({})},
        {"name": "Events", "count": await db.events.count_documents({})},
        {"name": "Testimonials", "count": await db.testimonials.count_documents({})},
        {"name": "Partners", "count": await db.partners.count_documents({})},
        {"name": "Documents", "count": await db.documents.count_documents({})},
        {"name": "Gallery", "count": await db.gallery.count_documents({})},
    ]

    return {
        "timeseries": list(buckets.values()),
        "projects_by_status": projects_by_status,
        "volunteers_by_status": vol_by_status,
        "sponsors_by_status": sponsor_by_status,
        "content_mix": content_mix,
    }


# ---------- SEO: sitemap & robots ----------
async def _build_sitemap() -> str:
    base = PUBLIC_BACKEND_URL.rstrip("/") if PUBLIC_BACKEND_URL else ""
    static_paths = ["/", "/about", "/projects", "/news", "/team", "/gallery",
                    "/events", "/volunteer", "/csr", "/reports", "/donate", "/sponsor", "/contact"]
    items = [f"<url><loc>{base}{p}</loc></url>" for p in static_paths]
    for p in await db.projects.find({}, {"_id":
        0, "slug": 1}).to_list(500):
        if p.get("slug"):
            items.append(f"<url><loc>{base}/projects/{p['slug']}</loc></url>")
    for n in await db.news.find({"published":
        True}, {"_id": 0, "slug": 1}).to_list(500):
        if n.get("slug"):
            items.append(f"<url><loc>{base}/news/{n['slug']}</loc></url>")
    for e in await db.events.find({}, {"_id":
        0, "slug": 1}).to_list(500):
        if e.get("slug"):
            items.append(f"<url><loc>{base}/events/{e['slug']}</loc></url>")
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(items) + "\n</urlset>"


def _build_robots() -> str:
    base = PUBLIC_BACKEND_URL.rstrip("/") if PUBLIC_BACKEND_URL else ""
    return f"User-agent: *\nDisallow: /admin\nAllow: /\nSitemap: {base}/api/sitemap.xml\n"


@app.get("/sitemap.xml")
async def sitemap_root():
    return FastResponse(content=await _build_sitemap(), media_type="application/xml")


@api.get("/sitemap.xml")
async def sitemap_api():
    return FastResponse(content=await _build_sitemap(), media_type="application/xml")


@app.get("/robots.txt", response_class=PlainTextResponse)
async def robots_root():
    return _build_robots()


@api.get("/robots.txt", response_class=PlainTextResponse)
async def robots_api():
    return _build_robots()


@api.get("/")
async def root():
    return {"status": "ok", "service": "PPT India API"}


# ---------- Mount routers ----------
api.include_router(auth_router)
api.include_router(users_router)
api.include_router(config_router)
api.include_router(projects_router)
api.include_router(news_router)
api.include_router(team_router)
api.include_router(gallery_router)
api.include_router(events_router)
api.include_router(vol_router)
api.include_router(docs_router)
api.include_router(testim_router)
api.include_router(partners_router)
api.include_router(csr_router)
api.include_router(contact_router)
api.include_router(sponsor_router)
app.include_router(api)

# ---------- CORS ----------
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Default config + seed data (REAL PPT India content) ----------
DEFAULT_SITE_CONFIG = {
    "hero_title": "Empowering Communities, Transforming Lives",
    "hero_subtitle": "Praja Pragati Trust enlightens and empowers the poorest of the poor through awareness, human resource development, and ecological balance — towards a self-reliant civil society.",
    "hero_image": "https://pptindia.org/wp-content/uploads/2024/07/1-10-scaled.jpg",
    "hero_slides": [
        "https://pptindia.org/wp-content/uploads/2024/07/1-10-scaled.jpg",
        "https://pptindia.org/wp-content/uploads/2024/07/1-1-1024x578.jpeg",
        "https://pptindia.org/wp-content/uploads/2024/07/Career-guidance-Holland-code-test-1024x460.jpeg",
        "https://pptindia.org/wp-content/uploads/2024/07/Conducted-rally-on-Water-sanitation-1024x576.jpeg",
        "https://pptindia.org/wp-content/uploads/2024/07/Consumer-day-celebration-1024x770.jpeg",
    ],
    "mission": "The Mission of PPT is to enlighten and empower the poorest of the poor through bringing awareness, promoting human resources and sustaining the eco balance — integrating them into the mainstream to achieve self-reliant civil society and holistic development.",
    "vision": "Realisation of Grama Swaraj — a sustained and empowered civil society where every individual has dignity, opportunity and a thriving environment.",
    "aims": [
        "Empowering rural communities by bringing awareness on sustainable agriculture and allied activities.",
        "Promoting sustainable livelihood practices like livestock management, backyard poultry, small ruminants and finance linkages.",
        "Promoting people's participation at all levels from planning to implementation.",
        "Achieving gender balance and empowering women across all areas of life.",
        "Skill training in tailoring, aarya work, basic computer, motor rewinding, candle making, electrical works and food processing.",
        "Sharing useful knowledge and information for rural and urban communities; promoting village and small-scale industries.",
        "Organising communities to tackle environmental, educational and health issues.",
        "Initiating eco-friendly programmes as an alternative to development that harms nature.",
        "Undertaking action research and experiments in rural and urban slum development.",
    ],
    "founded_year": 1983,
    "stat_families": 12000,
    "stat_children": 15000,
    "stat_villages": 320,
    "stat_volunteers": 850,
    "stat_women": 10000,
    "stat_trees": 250000,
    "stat_camps": 480,
    "stat_projects_completed": 42,
    "stat_projects_ongoing": 18,
    "contact_email": "gandhippt@gmail.com",
    "contact_phone": "+91 98482 42394",
    "contact_address": "Praja Pragati Trust, Hyderabad, Telangana, India",
    "bank_name": "State Bank of India",
    "bank_account": "1234 5678 9012",
    "bank_ifsc": "SBIN0001234",
    "bank_upi": "pptindia@sbi",
    "tax_80g": "Donations to PPT are eligible for tax exemption under Section 80G of the Income Tax Act, 1961.",
    "facebook": "https://www.facebook.com/",
    "twitter": "",
    "instagram": "",
    "youtube": "",
    "linkedin": "",
}


async def seed_admin():
    email = os.environ.get("ADMIN_EMAIL", "admin@pptindia.org").lower()
    password = os.environ.get("ADMIN_PASSWORD", "PPTAdmin@2026")
    existing = await db.users.find_one({"email": email})
    if existing is None:
        await db.users.insert_one({
            "id": str(uuid.uuid4()), "email": email,
            "password_hash": hash_password(password),
            "name": "Super Admin", "role": "super_admin",
            "created_at": now_iso(),
        })
        log.info(f"Seeded super admin: {email}")
    else:
        upd = {}
        if not verify_password(password, existing["password_hash"]):
            upd["password_hash"] = hash_password(password)
        if existing.get("role") != "super_admin":
            upd["role"] = "super_admin"
        if upd:
            await db.users.update_one({"email": email}, {"$set": upd})


async def seed_phase2_content():
    """Idempotent — seeds expanded modules only if empty. Migrates older projects."""
    # Migrate older projects to include new fields
    async for p in db.projects.find({}, {"_id": 0, "id": 1}):
        await db.projects.update_one(
            {"id": p["id"], "objectives": {"$exists": False}},
            {"$set": {"objectives": [], "progress": 50, "documents": [], "videos": [],
                      "budget": "", "funding_source": "", "timeline_start": "", "timeline_end": ""}}
        )

    # Force-overwrite the seeded site config once with the REAL PPT content
    flag = await db.config.find_one({"key": "phase2_seeded"})
    if not flag:
        await db.config.update_one(
            {"key": "site"},
            {"$set": DEFAULT_SITE_CONFIG},
            upsert=True,
        )
        await db.config.insert_one({"key": "phase2_seeded", "at": now_iso()})

    if await db.events.count_documents({}) == 0:
        events = [
            {"title": "Annual Day & Community Felicitation 2026", "description": "Annual celebration with beneficiaries, volunteers and donors. Cultural programmes by children of PPT learning centres.", "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/Consumer-day-celebration-1024x770.jpeg", "event_date": "2026-08-15T10:00:00", "location": "Hyderabad, Telangana", "category": "community", "status": "upcoming"},
            {"title": "World Water Day Awareness Rally", "description": "Awareness rally across 12 villages on water conservation and sanitation. Open to volunteers.", "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/Conducted-rally-on-Water-sanitation-1024x576.jpeg", "event_date": "2026-03-22T08:00:00", "location": "Karimnagar, Telangana", "category": "awareness", "status": "upcoming"},
            {"title": "Career Guidance Mela", "description": "Career guidance using Holland-code aptitude tests for 800+ first-generation students.", "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/Career-guidance-chart-1024x575.jpeg", "event_date": "2026-05-12T09:30:00", "location": "Hyderabad, Telangana", "category": "education", "status": "upcoming"},
            {"title": "Consumer Day Celebration 2025", "description": "Consumer rights awareness celebration with rural community leaders.", "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/Consumer-day-celebration-1024x770.jpeg", "event_date": "2025-12-24T10:00:00", "location": "Karimnagar", "category": "awareness", "status": "past"},
        ]
        for e in events:
            e["id"] = str(uuid.uuid4())
            e["slug"] = slugify(e["title"])
            e["created_at"] = now_iso()
        await db.events.insert_many(events)

    if await db.volunteer_opportunities.count_documents({}) == 0:
        opps = [
            {"title": "Career Guidance Mentor", "description": "Help first-generation students choose subjects and colleges. Holland-code aptitude tested.", "location": "Hyderabad / Online", "commitment": "4 hours / month", "skills_required": ["mentoring", "career counselling"], "active": True},
            {"title": "Field Healthcare Assistant", "description": "Support our mobile clinics during weekend camps in rural Telangana.", "location": "Karimnagar district", "commitment": "Weekends (8 hrs)", "skills_required": ["medical training", "first aid"], "active": True},
            {"title": "Computer Skills Trainer", "description": "Teach basic computer skills to rural women under our livelihood programme.", "location": "Various villages", "commitment": "6 hours / week", "skills_required": ["computer basics", "teaching"], "active": True},
            {"title": "Content & Communications", "description": "Write blog posts, success stories and social media content for PPT.", "location": "Remote", "commitment": "Flexible", "skills_required": ["writing", "social media"], "active": True},
        ]
        for o in opps:
            o["id"] = str(uuid.uuid4())
            o["created_at"] = now_iso()
        await db.volunteer_opportunities.insert_many(opps)

    if await db.documents.count_documents({}) == 0:
        docs = [
            {"title": "PPT Annual Report 2024-25", "description": "Programmes, audited financials and impact for FY 2024-25.", "category": "annual_report", "year": 2025, "file_url": "https://pptindia.org/", "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/TDP-Programs-1024x473.jpg"},
            {"title": "PPT Annual Report 2023-24", "description": "Programme highlights and audited financials for FY 2023-24.", "category": "annual_report", "year": 2024, "file_url": "https://pptindia.org/", "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/1-1-1024x578.jpeg"},
            {"title": "Financial Statement FY 2024-25", "description": "Audited financial statements and balance sheet.", "category": "financial", "year": 2025, "file_url": "https://pptindia.org/"},
            {"title": "CSR Partnership Brochure", "description": "Overview of PPT's CSR impact programmes for corporate partners.", "category": "csr", "year": 2026, "file_url": "https://pptindia.org/", "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/Career-guidance-chart-1024x575.jpeg"},
            {"title": "Impact Report — Women's Livelihood 2024", "description": "Independent impact assessment of the women's cooperative programme.", "category": "impact", "year": 2024, "file_url": "https://pptindia.org/"},
            {"title": "Organisation Brochure 2026", "description": "Overview of PPT's mission, programmes and reach.", "category": "brochure", "year": 2026, "file_url": "https://pptindia.org/"},
        ]
        for d in docs:
            d["id"] = str(uuid.uuid4())
            d["published"] = True
            d["created_at"] = now_iso()
        await db.documents.insert_many(docs)

    if await db.testimonials.count_documents({}) == 0:
        ts = [
            {"name": "Lakshmi Devi", "role": "Beneficiary", "location": "Karimnagar district",
             "quote": "The doctor's van came every Tuesday for a year. By the third month, my daughter no longer had to choose between school and her medicines.",
             "photo": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=70",
             "featured": True, "order": 1},
            {"name": "Suresh Kumar", "role": "Volunteer · Career Guidance",
             "quote": "I came in to give back four hours a month. I leave every session having learned more than I taught.",
             "photo": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=70",
             "featured": True, "order": 2},
            {"name": "Priya Reddy", "role": "Member · Women's Cooperative", "location": "Karnataka",
             "quote": "PPT didn't just give us a loan. They taught us bookkeeping, helped us register, and stood by us when our first orders failed.",
             "photo": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=70",
             "featured": True, "order": 3},
        ]
        for t in ts:
            t["id"] = str(uuid.uuid4())
            t["created_at"] = now_iso()
        await db.testimonials.insert_many(ts)

    if await db.partners.count_documents({}) == 0:
        partners = [
            {"name": "Tata Trusts", "logo": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Tata_logo.svg/2560px-Tata_logo.svg.png", "website": "https://www.tatatrusts.org/", "category": "funder", "order": 1},
            {"name": "Azim Premji Foundation", "logo": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Azim_Premji_Foundation_Logo.svg/1280px-Azim_Premji_Foundation_Logo.svg.png", "website": "https://azimpremjifoundation.org/", "category": "funder", "order": 2},
            {"name": "Infosys Foundation", "logo": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Infosys_logo.svg/2560px-Infosys_logo.svg.png", "website": "https://www.infosys.com/infosys-foundation/", "category": "csr", "order": 3},
            {"name": "Govt. of Telangana", "logo": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Seal_of_Telangana.svg/1200px-Seal_of_Telangana.svg.png", "website": "https://www.telangana.gov.in/", "category": "government", "order": 4},
            {"name": "Govt. of Andhra Pradesh", "logo": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/Seal_of_Andhra_Pradesh.svg/1200px-Seal_of_Andhra_Pradesh.svg.png", "website": "https://www.ap.gov.in/", "category": "government", "order": 5},
        ]
        for p in partners:
            p["id"] = str(uuid.uuid4())
            p["created_at"] = now_iso()
        await db.partners.insert_many(partners)


async def seed_sample_content():
    if await db.projects.count_documents({}) == 0:
        from copy import deepcopy
        base = [
            {"title": "Rural Healthcare Camps", "status": "ongoing", "category": "Healthcare", "location": "Telangana, India",
             "cover_image": "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=70",
             "short_description": "Mobile medical camps bringing primary healthcare to remote villages.",
             "description": "Our mobile healthcare units travel to under-served villages every week — providing free check-ups, medicines, prenatal care and health awareness sessions across Andhra Pradesh and Telangana.",
             "objectives": ["Reach 100 villages annually with mobile clinics", "Provide free primary care to 25,000+ patients", "Conduct 200 awareness sessions on hygiene"],
             "timeline_start": "2024-04-01", "timeline_end": "2027-03-31", "budget": "₹ 1.2 Cr", "funding_source": "Individual donors + CSR partners",
             "beneficiaries": 25000, "progress": 65, "featured": True, "gallery": ["https://pptindia.org/wp-content/uploads/2024/07/1-1-1024x578.jpeg"]},
            {"title": "Education for Every Child", "status": "ongoing", "category": "Education", "location": "Andhra Pradesh, India",
             "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/Career-guidance-Holland-code-test-1024x460.jpeg",
             "short_description": "After-school learning centres for first-generation learners.",
             "description": "Free tuition, school supplies and career guidance for children whose parents never went to school. 15,000+ children supported across 12 districts.",
             "objectives": ["Run 60 learning centres", "Career-guide 5,000 first-generation students", "Distribute supplies to 15,000 children"],
             "timeline_start": "2018-06-01", "timeline_end": "2028-03-31", "budget": "₹ 80 L", "funding_source": "Azim Premji Foundation",
             "beneficiaries": 15000, "progress": 78, "featured": True, "gallery": []},
            {"title": "Sustainable Agriculture & Livelihood", "status": "ongoing", "category": "Livelihood", "location": "Telangana & AP",
             "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/TDP-Programs-1024x473.jpg",
             "short_description": "Backyard poultry, small ruminants and finance linkages for tribal families.",
             "description": "Building sustainable rural livelihoods through livestock support, agriculture training and access to credit. Aligned with PPT's grama-swaraj vision.",
             "objectives": ["Train 2,000 farmers in sustainable methods", "Link 5,000 women to credit", "Distribute 10,000 poultry"],
             "timeline_start": "2023-04-01", "timeline_end": "2026-03-31", "budget": "₹ 65 L", "funding_source": "Tata Trusts",
             "beneficiaries": 8500, "progress": 55, "featured": True, "gallery": []},
            {"title": "Water & Sanitation Rallies", "status": "completed", "category": "WASH", "location": "Karimnagar district",
             "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/Conducted-rally-on-Water-sanitation-1024x576.jpeg",
             "short_description": "Awareness rallies, bore-wells and toilets across 60 villages.",
             "description": "Comprehensive water and sanitation drive — combined awareness rallies with infrastructure: 120 toilets, 45 bore wells. Diarrhoea cases dropped 70%.",
             "objectives": ["Build 120 community toilets", "Install 45 bore wells", "Run 60 awareness rallies"],
             "timeline_start": "2022-06-01", "timeline_end": "2024-12-31", "budget": "₹ 90 L", "funding_source": "Govt. of Telangana",
             "beneficiaries": 18000, "progress": 100, "featured": False, "gallery": []},
            {"title": "Women's Livelihood Cooperative", "status": "completed", "category": "Livelihood", "location": "Karnataka, India",
             "cover_image": "https://images.unsplash.com/photo-1707721690544-781fe6ede937?auto=format&fit=crop&w=1200&q=70",
             "short_description": "Skill training and micro-finance for 10,000 rural women.",
             "description": "Helped 10,000 women form self-help groups, gain skills in stitching, food processing and handicrafts, and access credit. Income tripled on average.",
             "objectives": ["Form 600 SHGs", "Train 10,000 women", "Triple average household income"],
             "timeline_start": "2019-04-01", "timeline_end": "2024-03-31", "budget": "₹ 1.1 Cr", "funding_source": "Infosys Foundation",
             "beneficiaries": 10000, "progress": 100, "featured": False, "gallery": []},
            {"title": "Career Guidance National Roll-out", "status": "upcoming", "category": "Skill Development", "location": "Pan India",
             "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/Career-guidance-chart-1024x575.jpeg",
             "short_description": "Holland-code aptitude tests, mentorship and college pathway support.",
             "description": "Launching in summer 2026 — partnering with colleges and corporates to mentor 5,000 first-generation students into higher education and employment.",
             "objectives": ["Test & counsel 5,000 students", "Onboard 200 corporate mentors", "Place 1,000 in college / jobs"],
             "timeline_start": "2026-06-01", "timeline_end": "2028-03-31", "budget": "₹ 2.5 Cr", "funding_source": "Open for sponsorship",
             "beneficiaries": 5000, "progress": 10, "featured": True, "gallery": []},
            {"title": "Plant a Million Trees", "status": "ongoing", "category": "Environment", "location": "AP, TS, TN",
             "cover_image": "https://images.unsplash.com/photo-1598335624134-5bceb5de202d?auto=format&fit=crop&w=1200&q=70",
             "short_description": "Community plantation drives across degraded southern Indian lands.",
             "description": "Working with village panchayats and schools to plant native species on degraded lands. Already crossed 250,000 saplings.",
             "objectives": ["Plant 1,000,000 saplings", "Engage 500 schools", "Restore 200 acres of degraded land"],
             "timeline_start": "2023-06-01", "timeline_end": "2030-03-31", "budget": "₹ 1.8 Cr", "funding_source": "CSR + crowdfunding",
             "beneficiaries": 250000, "progress": 28, "featured": True, "gallery": []},
        ]
        for p in base:
            p["id"] = str(uuid.uuid4())
            p["slug"] = slugify(p["title"])
            p["created_at"] = now_iso()
            p["updated_at"] = p["created_at"]
            p.setdefault("documents", [])
            p.setdefault("videos", [])
        await db.projects.insert_many(base)

    if await db.news.count_documents({}) == 0:
        sample_news = [
            {"title": "PPT India crosses 25,000 patients milestone", "category": "Healthcare", "tags": ["healthcare", "rural"],
             "excerpt": "Our rural healthcare mobile clinics have served their 25,000th patient — a milestone built on five years of grit and grace.",
             "body": "Five years ago, a single van and three doctors set out to bring healthcare to villages that maps barely remembered. This week, that small idea became a 25,000-patient promise kept...",
             "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/1-1-1024x578.jpeg", "author": "PPT India", "featured": True},
            {"title": "New Career Guidance Programme launching this summer", "category": "Education", "tags": ["education", "youth"],
             "excerpt": "We are partnering with 12 colleges to launch a career guidance initiative for first-generation students.",
             "body": "Higher education shouldn't be a coin toss. Starting this summer, our new Career Guidance Programme will mentor 5,000 students through aptitude testing, college shortlisting and scholarship support...",
             "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/Career-guidance-Holland-code-test-1024x460.jpeg", "author": "Programmes Team", "featured": True},
            {"title": "Million Trees Pledge: Quarter way home", "category": "Environment", "tags": ["environment", "trees"],
             "excerpt": "250,000 saplings planted across 4 states — a community-led environmental movement.",
             "body": "What began with one village's monsoon plantation drive has grown into a movement spanning four states. This quarter, we crossed 250,000 saplings...",
             "cover_image": "https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?auto=format&fit=crop&w=1200&q=70", "author": "Environment Team", "featured": False},
            {"title": "Water & Sanitation Drive concludes — 70% drop in diarrhoea cases", "category": "Impact", "tags": ["wash", "impact"],
             "excerpt": "Our two-year WASH project ends with measurable, audited impact.",
             "body": "Independent audit confirms a 70% drop in diarrhoea cases across the 60 villages we worked in. Read the full impact memo...",
             "cover_image": "https://pptindia.org/wp-content/uploads/2024/07/Conducted-rally-on-Water-sanitation-1024x576.jpeg", "author": "Impact Team", "featured": False},
        ]
        for n in sample_news:
            n["id"] = str(uuid.uuid4())
            n["slug"] = slugify(n["title"])
            n["published"] = True
            n["created_at"] = now_iso()
            n["updated_at"] = n["created_at"]
            n["published_at"] = n["created_at"]
        await db.news.insert_many(sample_news)

    if await db.team.count_documents({}) == 0:
        sample_team = [
            {"name": "Dr. Ravi Krishnan", "role": "Founder & Managing Trustee", "category": "leadership",
             "bio": "A physician-turned-social-entrepreneur with four decades of grassroots experience. Founded PPT in 1983.",
             "photo": "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=600&q=70",
             "order": 1},
            {"name": "Lakshmi Iyer", "role": "Executive Director", "category": "leadership",
             "bio": "Leads programmes, partnerships and field operations across five states.",
             "photo": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=70",
             "order": 2},
            {"name": "Anil Reddy", "role": "Head of Programmes", "category": "leadership",
             "bio": "Designs and monitors our healthcare, education and livelihood programmes.",
             "photo": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=70",
             "order": 3},
            {"name": "Meera Joshi", "role": "Board Chair", "category": "board",
             "bio": "Former development banker. Chairs our governing board.",
             "photo": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=600&q=70",
             "order": 1},
            {"name": "Vikram Shah", "role": "Independent Trustee", "category": "board",
             "bio": "Public health specialist and policy advisor.",
             "photo": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=600&q=70",
             "order": 2},
        ]
        for t in sample_team:
            t["id"] = str(uuid.uuid4())
            t["created_at"] = now_iso()
        await db.team.insert_many(sample_team)

    if await db.gallery.count_documents({}) == 0:
        gallery_imgs = [
            ("Community gathering", "https://pptindia.org/wp-content/uploads/2024/07/1-1-1024x578.jpeg", "community"),
            ("Career guidance — Holland Code test", "https://pptindia.org/wp-content/uploads/2024/07/Career-guidance-Holland-code-test-1024x460.jpeg", "education"),
            ("Career guidance chart", "https://pptindia.org/wp-content/uploads/2024/07/Career-guidance-chart-1024x575.jpeg", "education"),
            ("Water & Sanitation rally", "https://pptindia.org/wp-content/uploads/2024/07/Conducted-rally-on-Water-sanitation-1024x576.jpeg", "wash"),
            ("Consumer Day celebration", "https://pptindia.org/wp-content/uploads/2024/07/Consumer-day-celebration-1024x770.jpeg", "community"),
            ("TDP Programs", "https://pptindia.org/wp-content/uploads/2024/07/TDP-Programs-1024x473.jpg", "livelihood"),
            ("Iron-rich foods awareness", "https://pptindia.org/wp-content/uploads/2024/07/Provide-iron-rich-foods-300x226.jpeg", "health"),
            ("Health camp", "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=70", "health"),
            ("Women's group", "https://images.unsplash.com/photo-1707721690544-781fe6ede937?auto=format&fit=crop&w=900&q=70", "women"),
            ("Plantation drive", "https://images.unsplash.com/photo-1598335624134-5bceb5de202d?auto=format&fit=crop&w=900&q=70", "environment"),
            ("Seedling care", "https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?auto=format&fit=crop&w=900&q=70", "environment"),
            ("Children at school", "https://images.unsplash.com/photo-1489942986787-cded4ecf962e?auto=format&fit=crop&w=900&q=70", "education"),
        ]
        docs = [{"id": str(uuid.uuid4()), "title": t, "image": img, "category": c, "order": i, "created_at": now_iso()}
                for i, (t, img, c) in enumerate(gallery_imgs)]
        await db.gallery.insert_many(docs)


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.projects.create_index("slug")
    await db.news.create_index("slug")
    await db.events.create_index("slug")
    init_storage()
    await seed_admin()
    await seed_sample_content()
    await seed_phase2_content()
    await get_config_doc()
    log.info("Startup complete.")


@app.on_event("shutdown")
async def shutdown():
    client.close()

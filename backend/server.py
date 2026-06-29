from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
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
ACCESS_TTL_MIN = 60 * 24  # 1 day


# ---------- Auth utilities ----------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    return bcrypt.checkpw(pw.encode(), hashed.encode())


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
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
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    if payload.get("type") != "access":
        raise HTTPException(status_code=401, detail="Invalid token type")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


# ---------- Schemas ----------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    email: EmailStr
    name: str
    role: str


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
    beneficiaries: int = 0
    started_at: Optional[str] = None
    ended_at: Optional[str] = None
    gallery: List[str] = Field(default_factory=list)
    featured: bool = False


class Project(ProjectIn):
    id: str
    created_at: str
    updated_at: str


class NewsIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str
    slug: Optional[str] = None
    cover_image: Optional[str] = None
    excerpt: Optional[str] = None
    body: str
    author: Optional[str] = "PPT India"
    published: bool = True
    published_at: Optional[str] = None


class News(NewsIn):
    id: str
    created_at: str
    updated_at: str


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


class Team(TeamIn):
    id: str
    created_at: str


class GalleryIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: Optional[str] = None
    image: str
    category: Optional[str] = "general"
    order: int = 0


class Gallery(GalleryIn):
    id: str
    created_at: str


class SiteConfig(BaseModel):
    """Singleton config used for homepage banner + stats + footer info."""
    model_config = ConfigDict(extra="ignore")
    hero_title: str = "Empowering Communities, Transforming Lives"
    hero_subtitle: str = (
        "Praja Pragati Trust enlightens and empowers the poorest of the poor — promoting human resources, "
        "sustaining the eco balance, and integrating them into mainstream civil society."
    )
    hero_image: str = (
        "https://images.unsplash.com/photo-1707721690544-781fe6ede937?crop=entropy&cs=srgb&fm=jpg&q=85"
    )
    mission: str = (
        "To enlighten and empower the poorest of the poor through bringing awareness, "
        "promoting human resources and sustaining the eco balance to achieve a self-reliant civil society."
    )
    vision: str = (
        "A holistic, self-reliant society where every individual — regardless of background — "
        "has access to dignity, opportunity and a thriving environment."
    )
    stat_people_helped: int = 25000
    stat_children_educated: int = 15000
    stat_families_supported: int = 10000
    stat_villages_reached: int = 320
    contact_email: str = "info@pptindia.org"
    contact_phone: str = "+91 98765 43210"
    contact_address: str = "Praja Pragati Trust, Hyderabad, Telangana, India"
    bank_name: str = "State Bank of India"
    bank_account: str = "1234 5678 9012"
    bank_ifsc: str = "SBIN0001234"
    bank_upi: str = "pptindia@sbi"
    tax_80g: str = "Donations are eligible for tax exemption under Section 80G of the Income Tax Act."
    facebook: Optional[str] = "https://facebook.com"
    twitter: Optional[str] = "https://twitter.com"
    instagram: Optional[str] = "https://instagram.com"


class ContactIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    email: EmailStr
    phone: Optional[str] = None
    subject: Optional[str] = None
    message: str


class ContactOut(ContactIn):
    id: str
    created_at: str
    read: bool = False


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


class SponsorshipOut(SponsorshipIn):
    id: str
    created_at: str
    status: Literal["pending", "active", "cancelled"] = "pending"


# ---------- Helpers ----------
def slugify(value: str) -> str:
    import re
    v = re.sub(r"[^a-zA-Z0-9\s-]", "", value).strip().lower()
    return re.sub(r"[\s-]+", "-", v) or str(uuid.uuid4())[:8]


def clean(doc):
    if doc is None:
        return None
    doc.pop("_id", None)
    return doc


# ---------- Auth routes ----------
auth_router = APIRouter(prefix="/auth", tags=["auth"])


@auth_router.post("/login")
async def login(payload: LoginInput, response: Response):
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], user["email"])
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=ACCESS_TTL_MIN * 60,
        path="/",
    )
    return {
        "token": token,
        "user": {"id": user["id"], "email": user["email"], "name": user["name"], "role": user["role"]},
    }


@auth_router.post("/logout")
async def logout(response: Response, user=Depends(get_current_user)):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@auth_router.get("/me", response_model=UserOut)
async def me(user=Depends(get_current_user)):
    return UserOut(**user)


# ---------- Site config ----------
config_router = APIRouter(prefix="/config", tags=["config"])


async def get_config_doc() -> dict:
    doc = await db.config.find_one({"key": "site"}, {"_id": 0})
    if not doc:
        default = SiteConfig().model_dump()
        await db.config.insert_one({"key": "site", **default})
        return default
    doc.pop("key", None)
    return doc


@config_router.get("")
async def read_config():
    return await get_config_doc()


@config_router.put("")
async def update_config(payload: SiteConfig, user=Depends(get_current_user)):
    data = payload.model_dump()
    await db.config.update_one({"key": "site"}, {"$set": data}, upsert=True)
    return data


# ---------- Generic CRUD helpers ----------
async def list_collection(coll, query: dict, sort_field: str = "created_at", sort_dir: int = -1, limit: int = 500):
    items = await db[coll].find(query, {"_id": 0}).sort(sort_field, sort_dir).to_list(limit)
    return items


# ---------- Projects ----------
projects_router = APIRouter(prefix="/projects", tags=["projects"])


@projects_router.get("")
async def list_projects(status: Optional[str] = None, featured: Optional[bool] = None):
    q: dict = {}
    if status:
        q["status"] = status
    if featured is not None:
        q["featured"] = featured
    return await list_collection("projects", q, "created_at", -1)


@projects_router.get("/{id_or_slug}")
async def get_project(id_or_slug: str):
    doc = await db.projects.find_one({"$or": [{"id": id_or_slug}, {"slug": id_or_slug}]}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Project not found")
    return doc


@projects_router.post("", response_model=Project)
async def create_project(payload: ProjectIn, user=Depends(get_current_user)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["slug"] = data.get("slug") or slugify(data["title"])
    data["created_at"] = now_iso()
    data["updated_at"] = data["created_at"]
    await db.projects.insert_one(data)
    return Project(**data)


@projects_router.put("/{pid}", response_model=Project)
async def update_project(pid: str, payload: ProjectIn, user=Depends(get_current_user)):
    data = payload.model_dump()
    data["slug"] = data.get("slug") or slugify(data["title"])
    data["updated_at"] = now_iso()
    res = await db.projects.find_one_and_update({"id": pid}, {"$set": data}, return_document=True)
    if not res:
        raise HTTPException(404, "Project not found")
    res.pop("_id", None)
    return Project(**res)


@projects_router.delete("/{pid}")
async def delete_project(pid: str, user=Depends(get_current_user)):
    r = await db.projects.delete_one({"id": pid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Project not found")
    return {"ok": True}


# ---------- News ----------
news_router = APIRouter(prefix="/news", tags=["news"])


@news_router.get("")
async def list_news(published: Optional[bool] = None):
    q: dict = {}
    if published is not None:
        q["published"] = published
    return await list_collection("news", q, "published_at", -1)


@news_router.get("/{id_or_slug}")
async def get_news(id_or_slug: str):
    doc = await db.news.find_one({"$or": [{"id": id_or_slug}, {"slug": id_or_slug}]}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Not found")
    return doc


@news_router.post("", response_model=News)
async def create_news(payload: NewsIn, user=Depends(get_current_user)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["slug"] = data.get("slug") or slugify(data["title"])
    data["created_at"] = now_iso()
    data["updated_at"] = data["created_at"]
    data["published_at"] = data.get("published_at") or data["created_at"]
    await db.news.insert_one(data)
    return News(**data)


@news_router.put("/{nid}", response_model=News)
async def update_news(nid: str, payload: NewsIn, user=Depends(get_current_user)):
    data = payload.model_dump()
    data["slug"] = data.get("slug") or slugify(data["title"])
    data["updated_at"] = now_iso()
    res = await db.news.find_one_and_update({"id": nid}, {"$set": data}, return_document=True)
    if not res:
        raise HTTPException(404, "Not found")
    res.pop("_id", None)
    return News(**res)


@news_router.delete("/{nid}")
async def delete_news(nid: str, user=Depends(get_current_user)):
    r = await db.news.delete_one({"id": nid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}


# ---------- Team ----------
team_router = APIRouter(prefix="/team", tags=["team"])


@team_router.get("")
async def list_team(category: Optional[str] = None):
    q: dict = {}
    if category:
        q["category"] = category
    return await list_collection("team", q, "order", 1)


@team_router.post("", response_model=Team)
async def create_team(payload: TeamIn, user=Depends(get_current_user)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    await db.team.insert_one(data)
    return Team(**data)


@team_router.put("/{tid}", response_model=Team)
async def update_team(tid: str, payload: TeamIn, user=Depends(get_current_user)):
    data = payload.model_dump()
    res = await db.team.find_one_and_update({"id": tid}, {"$set": data}, return_document=True)
    if not res:
        raise HTTPException(404, "Not found")
    res.pop("_id", None)
    return Team(**res)


@team_router.delete("/{tid}")
async def delete_team(tid: str, user=Depends(get_current_user)):
    r = await db.team.delete_one({"id": tid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}


# ---------- Gallery ----------
gallery_router = APIRouter(prefix="/gallery", tags=["gallery"])


@gallery_router.get("")
async def list_gallery(category: Optional[str] = None):
    q: dict = {}
    if category:
        q["category"] = category
    return await list_collection("gallery", q, "order", 1)


@gallery_router.post("", response_model=Gallery)
async def create_gallery(payload: GalleryIn, user=Depends(get_current_user)):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    await db.gallery.insert_one(data)
    return Gallery(**data)


@gallery_router.delete("/{gid}")
async def delete_gallery(gid: str, user=Depends(get_current_user)):
    r = await db.gallery.delete_one({"id": gid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}


# ---------- Contact ----------
contact_router = APIRouter(prefix="/contact", tags=["contact"])


@contact_router.post("", response_model=ContactOut)
async def submit_contact(payload: ContactIn):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    data["read"] = False
    await db.messages.insert_one(data)
    return ContactOut(**data)


@contact_router.get("")
async def list_messages(user=Depends(get_current_user)):
    return await list_collection("messages", {}, "created_at", -1)


@contact_router.patch("/{mid}/read")
async def mark_read(mid: str, user=Depends(get_current_user)):
    await db.messages.update_one({"id": mid}, {"$set": {"read": True}})
    return {"ok": True}


@contact_router.delete("/{mid}")
async def delete_message(mid: str, user=Depends(get_current_user)):
    r = await db.messages.delete_one({"id": mid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}


# ---------- Sponsorships ----------
sponsor_router = APIRouter(prefix="/sponsorships", tags=["sponsorships"])


@sponsor_router.post("", response_model=SponsorshipOut)
async def create_sponsorship(payload: SponsorshipIn):
    data = payload.model_dump()
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    data["status"] = "pending"
    await db.sponsorships.insert_one(data)
    return SponsorshipOut(**data)


@sponsor_router.get("")
async def list_sponsorships(user=Depends(get_current_user)):
    return await list_collection("sponsorships", {}, "created_at", -1)


@sponsor_router.patch("/{sid}/status")
async def update_sponsorship_status(sid: str, status: str, user=Depends(get_current_user)):
    if status not in ("pending", "active", "cancelled"):
        raise HTTPException(400, "Invalid status")
    r = await db.sponsorships.update_one({"id": sid}, {"$set": {"status": status}})
    if r.matched_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}


@sponsor_router.delete("/{sid}")
async def delete_sponsorship(sid: str, user=Depends(get_current_user)):
    r = await db.sponsorships.delete_one({"id": sid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}


# ---------- Admin stats ----------
@api.get("/admin/stats")
async def admin_stats(user=Depends(get_current_user)):
    return {
        "projects": await db.projects.count_documents({}),
        "ongoing": await db.projects.count_documents({"status": "ongoing"}),
        "completed": await db.projects.count_documents({"status": "completed"}),
        "upcoming": await db.projects.count_documents({"status": "upcoming"}),
        "news": await db.news.count_documents({}),
        "team": await db.team.count_documents({}),
        "gallery": await db.gallery.count_documents({}),
        "messages": await db.messages.count_documents({}),
        "unread_messages": await db.messages.count_documents({"read": False}),
        "sponsorships": await db.sponsorships.count_documents({}),
        "active_sponsorships": await db.sponsorships.count_documents({"status": "active"}),
    }


@api.get("/")
async def root():
    return {"status": "ok", "service": "PPT India API"}


# ---------- Mount routers ----------
api.include_router(auth_router)
api.include_router(config_router)
api.include_router(projects_router)
api.include_router(news_router)
api.include_router(team_router)
api.include_router(gallery_router)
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


# ---------- Startup: seed admin + indexes + sample data ----------
async def seed_admin():
    email = os.environ.get("ADMIN_EMAIL", "admin@pptindia.org").lower()
    password = os.environ.get("ADMIN_PASSWORD", "PPTAdmin@2026")
    existing = await db.users.find_one({"email": email})
    if existing is None:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": email,
            "password_hash": hash_password(password),
            "name": "Admin",
            "role": "admin",
            "created_at": now_iso(),
        })
        log.info(f"Seeded admin: {email}")
    elif not verify_password(password, existing["password_hash"]):
        await db.users.update_one({"email": email}, {"$set": {"password_hash": hash_password(password)}})
        log.info(f"Updated admin password for: {email}")


async def seed_sample_content():
    if await db.projects.count_documents({}) > 0:
        return
    sample_projects = [
        {
            "title": "Rural Healthcare Camps",
            "status": "ongoing",
            "category": "Healthcare",
            "location": "Telangana, India",
            "cover_image": "https://images.unsplash.com/photo-1576091160550-2173dba999ef?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
            "short_description": "Mobile medical camps bringing primary healthcare to remote villages.",
            "description": "Our mobile healthcare units travel to underserved villages every week, providing free check-ups, medicines, prenatal care, and health awareness sessions. To date we have served over 25,000 patients across 80 villages.",
            "beneficiaries": 25000,
            "featured": True,
            "gallery": [],
        },
        {
            "title": "Education for Every Child",
            "status": "ongoing",
            "category": "Education",
            "location": "Andhra Pradesh, India",
            "cover_image": "https://images.unsplash.com/photo-1489942986787-cded4ecf962e?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
            "short_description": "After-school learning centres for first-generation learners.",
            "description": "Free tuition, school supplies, and career guidance for children whose parents never went to school. 15,000+ children supported across 12 districts.",
            "beneficiaries": 15000,
            "featured": True,
            "gallery": [],
        },
        {
            "title": "Plant a Million Trees",
            "status": "ongoing",
            "category": "Environment",
            "location": "Multiple States, India",
            "cover_image": "https://images.unsplash.com/photo-1598335624134-5bceb5de202d?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
            "short_description": "Restoring ecological balance through community-led plantation drives.",
            "description": "Working with village panchayats and schools to plant native species on degraded lands. Already crossed 250,000 saplings.",
            "beneficiaries": 250000,
            "featured": True,
            "gallery": [],
        },
        {
            "title": "Women's Livelihood Cooperative",
            "status": "completed",
            "category": "Livelihood",
            "location": "Karnataka, India",
            "cover_image": "https://images.unsplash.com/photo-1707721690544-781fe6ede937?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
            "short_description": "Skill training and micro-finance for rural women entrepreneurs.",
            "description": "Helped 10,000 women form self-help groups, gain skills in stitching, food processing and handicrafts, and access credit. Income tripled on average.",
            "beneficiaries": 10000,
            "featured": False,
            "gallery": [],
        },
        {
            "title": "Clean Water & Sanitation Drive",
            "status": "completed",
            "category": "WASH",
            "location": "Odisha, India",
            "cover_image": "https://images.unsplash.com/photo-1583933716020-3e95d36b7eb1?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
            "short_description": "Installed bore-wells, toilets and ran sanitation awareness rallies.",
            "description": "Built 120 community toilets, installed 45 bore wells, and conducted 60 awareness rallies. Diarrhoea cases dropped by 70% in covered villages.",
            "beneficiaries": 18000,
            "featured": False,
            "gallery": [],
        },
        {
            "title": "Career Guidance for Youth",
            "status": "upcoming",
            "category": "Skill Development",
            "location": "Pan India",
            "cover_image": "https://images.unsplash.com/photo-1522071820081-009f0129c71c?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
            "short_description": "Holland-code aptitude tests, mentorship and college pathway support.",
            "description": "Launching in summer 2026 — partnering with colleges and corporations to mentor 5,000 first-generation students into higher education and employment.",
            "beneficiaries": 5000,
            "featured": True,
            "gallery": [],
        },
        {
            "title": "Disaster Relief Network",
            "status": "upcoming",
            "category": "Relief",
            "location": "Coastal India",
            "cover_image": "https://images.unsplash.com/photo-1593113598332-cd288d649433?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
            "short_description": "Pre-positioned relief supplies and trained village responders.",
            "description": "Building a network of trained first-responders in cyclone-prone districts with pre-positioned dry rations, medicines and shelter material.",
            "beneficiaries": 50000,
            "featured": False,
            "gallery": [],
        },
    ]
    for p in sample_projects:
        p["id"] = str(uuid.uuid4())
        p["slug"] = slugify(p["title"])
        p["created_at"] = now_iso()
        p["updated_at"] = p["created_at"]
        p.setdefault("gallery", [])
    await db.projects.insert_many(sample_projects)

    if await db.news.count_documents({}) == 0:
        sample_news = [
            {
                "title": "PPT India crosses 25,000 patients milestone",
                "excerpt": "Our rural healthcare mobile clinics have served their 25,000th patient — a milestone built on five years of grit and grace.",
                "body": "Five years ago, a single van and three doctors set out to bring healthcare to villages that maps barely remembered. This week, that small idea became a 25,000-patient promise kept...",
                "cover_image": "https://images.unsplash.com/photo-1631815589968-fdb09a223b1e?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
                "author": "PPT India",
            },
            {
                "title": "New Career Guidance Programme launching this summer",
                "excerpt": "We are partnering with 12 colleges to launch a career guidance initiative for first-generation students.",
                "body": "Higher education shouldn't be a coin toss. Starting this summer, our new Career Guidance Programme will mentor 5,000 students through aptitude testing, college shortlisting and scholarship support...",
                "cover_image": "https://images.unsplash.com/photo-1522071820081-009f0129c71c?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
                "author": "Programmes Team",
            },
            {
                "title": "Million Trees Pledge: Quarter way home",
                "excerpt": "250,000 saplings planted across 4 states — a community-led environmental movement.",
                "body": "What began with one village's monsoon plantation drive has grown into a movement spanning four states. This quarter, we crossed 250,000 saplings...",
                "cover_image": "https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
                "author": "Environment Team",
            },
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
             "bio": "A physician-turned-social-entrepreneur with two decades of grassroots experience.",
             "photo": "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?crop=entropy&cs=srgb&fm=jpg&q=85&w=600",
             "order": 1},
            {"name": "Lakshmi Iyer", "role": "Executive Director", "category": "leadership",
             "bio": "Leads programmes, partnerships and field operations across five states.",
             "photo": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?crop=entropy&cs=srgb&fm=jpg&q=85&w=600",
             "order": 2},
            {"name": "Anil Reddy", "role": "Head of Programmes", "category": "leadership",
             "bio": "Designs and monitors our healthcare, education and livelihood programmes.",
             "photo": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?crop=entropy&cs=srgb&fm=jpg&q=85&w=600",
             "order": 3},
            {"name": "Meera Joshi", "role": "Board Chair", "category": "board",
             "bio": "Former development banker. Chairs our governing board.",
             "photo": "https://images.unsplash.com/photo-1580489944761-15a19d654956?crop=entropy&cs=srgb&fm=jpg&q=85&w=600",
             "order": 1},
            {"name": "Vikram Shah", "role": "Independent Trustee", "category": "board",
             "bio": "Public health specialist and policy advisor.",
             "photo": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?crop=entropy&cs=srgb&fm=jpg&q=85&w=600",
             "order": 2},
        ]
        for t in sample_team:
            t["id"] = str(uuid.uuid4())
            t["created_at"] = now_iso()
        await db.team.insert_many(sample_team)

    if await db.gallery.count_documents({}) == 0:
        gallery_imgs = [
            ("Community gathering", "https://images.unsplash.com/photo-1766224242779-063be965105c?crop=entropy&cs=srgb&fm=jpg&q=85&w=900", "community"),
            ("Children at school", "https://images.unsplash.com/photo-1489942986787-cded4ecf962e?crop=entropy&cs=srgb&fm=jpg&q=85&w=900", "education"),
            ("Plantation drive", "https://images.unsplash.com/photo-1598335624134-5bceb5de202d?crop=entropy&cs=srgb&fm=jpg&q=85&w=900", "environment"),
            ("Health camp", "https://images.unsplash.com/photo-1576091160550-2173dba999ef?crop=entropy&cs=srgb&fm=jpg&q=85&w=900", "health"),
            ("Women's group", "https://images.unsplash.com/photo-1707721690544-781fe6ede937?crop=entropy&cs=srgb&fm=jpg&q=85&w=900", "livelihood"),
            ("Seedling care", "https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?crop=entropy&cs=srgb&fm=jpg&q=85&w=900", "environment"),
            ("Awareness rally", "https://images.unsplash.com/photo-1593113598332-cd288d649433?crop=entropy&cs=srgb&fm=jpg&q=85&w=900", "community"),
            ("Career guidance", "https://images.unsplash.com/photo-1522071820081-009f0129c71c?crop=entropy&cs=srgb&fm=jpg&q=85&w=900", "education"),
        ]
        docs = []
        for i, (title, image, category) in enumerate(gallery_imgs):
            docs.append({
                "id": str(uuid.uuid4()),
                "title": title,
                "image": image,
                "category": category,
                "order": i,
                "created_at": now_iso(),
            })
        await db.gallery.insert_many(docs)


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.projects.create_index("slug")
    await db.news.create_index("slug")
    await seed_admin()
    await seed_sample_content()
    # ensure config exists
    await get_config_doc()
    log.info("Startup complete.")


@app.on_event("shutdown")
async def shutdown():
    client.close()

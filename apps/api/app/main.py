import os
from datetime import datetime
from zoneinfo import ZoneInfo
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from .gst import calculate_room_gst_paise, calculate_restaurant_gst_paise
from .sync import sync_engine

IST = ZoneInfo("Asia/Kolkata")

app = FastAPI(title="Aranya Hospitality ERP API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dual PostgreSQL targets (On-premise Local + Central Cloud)
LOCAL_DB_URL = os.getenv("LOCAL_DATABASE_URL", "postgresql://aranya:aranya_dev@localhost:5432/aranya_local")
CLOUD_DB_URL = os.getenv("CLOUD_DATABASE_URL", "postgresql://aranya:aranya_dev@localhost:5433/aranya_cloud")

# In-memory demo store for fast local verification
ROOMS = [
    {"id": f"r{f}0{i}", "number": f"{f}0{i}", "floor": f, "type": ["Standard", "Deluxe", "Heritage Suite", "Royal Villa"][f - 1], "rate_paise": [350000, 520000, 850000, 1450000][f - 1], "status": "OCCUPIED" if i == 1 else ("DIRTY" if i == 4 else "AVAILABLE")}
    for f in range(1, 5)
    for i in range(1, 6)
]
RESERVATIONS = [
    {"id": "RES-BLR-1000", "guest": "Aarav Kulkarni", "room": "102", "check_in": "2026-12-14", "check_out": "2026-12-16", "status": "CONFIRMED", "folio_paise": 784000},
]
INVENTORY = [
    {"sku": "ING-PAN-01", "name": "Fresh Paneer", "unit": "kg", "stock": 14.5, "reorder": 5.0, "cost_paise": 38000},
    {"sku": "ING-RIC-02", "name": "Basmati Rice", "unit": "kg", "stock": 42.0, "reorder": 15.0, "cost_paise": 11000},
    {"sku": "ING-COF-03", "name": "Filter Coffee Powder", "unit": "kg", "stock": 3.2, "reorder": 5.0, "cost_paise": 65000},
]


class LoginRequest(BaseModel):
    email: str
    password: str


class ReservationCreate(BaseModel):
    guest: str
    room: str
    check_in: str
    check_out: str


class PosOrderRequest(BaseModel):
    room: str | None = None
    item_name: str
    price_paise: int
    quantity: int = 1


@app.get("/health")
def health():
    return {
        "status": "ok",
        "timezone": "Asia/Kolkata",
        "server_time": datetime.now(IST).isoformat(),
        "databases": {"local": "configured", "cloud": "configured"},
    }


@app.post("/api/auth/login")
def login(body: LoginRequest):
    if not body.email.endswith("@aranya.in") or len(body.password) < 4:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    role = body.email.split("@")[0].upper()
    return {"token": f"demo-jwt-{role}", "user": {"email": body.email, "role": role}}


@app.get("/api/dashboard")
def dashboard():
    occupied = sum(1 for r in ROOMS if r["status"] == "OCCUPIED")
    return {
        "invoiced_revenue_paise": 795550,
        "reservations_count": len(RESERVATIONS),
        "occupied_rooms": occupied,
        "total_rooms": len(ROOMS),
        "pos_orders_count": 12,
        "occupancy_pct": round((occupied / len(ROOMS)) * 100),
    }


@app.get("/api/rooms")
def list_rooms():
    return ROOMS


@app.get("/api/reservations")
def list_reservations():
    return RESERVATIONS


@app.post("/api/reservations")
def create_reservation(body: ReservationCreate):
    room = next((r for r in ROOMS if r["number"] == body.room), None)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    gst = calculate_room_gst_paise(room["rate_paise"])
    res = {
        "id": f"RES-BLR-{1000 + len(RESERVATIONS)}",
        "guest": body.guest,
        "room": body.room,
        "check_in": body.check_in,
        "check_out": body.check_out,
        "status": "CONFIRMED",
        "folio_paise": room["rate_paise"] + gst["gst_paise"],
    }
    RESERVATIONS.insert(0, res)
    sync_engine.process_transaction(res["id"], "reservation", res["id"], 1, res)
    return res


@app.post("/api/pos/orders")
def create_pos_order(body: PosOrderRequest):
    subtotal = body.price_paise * body.quantity
    gst = calculate_restaurant_gst_paise(subtotal, 5)
    kot = f"KOT-{len(RESERVATIONS) + 400}"
    order = {"kot": kot, "subtotal_paise": subtotal, "gst_paise": gst, "total_paise": subtotal + gst}
    sync_engine.process_transaction(kot, "bill", kot, 1, order)
    return order


class SyncPushItem(BaseModel):
    transaction_id: str
    entity_type: str
    entity_id: str
    version: int = 1
    payload: dict


@app.post("/api/sync/push")
def push_sync_batch(items: list[SyncPushItem]):
    acks = [
        sync_engine.process_transaction(
            transaction_id=i.transaction_id,
            entity_type=i.entity_type,
            entity_id=i.entity_id,
            version=i.version,
            payload=i.payload,
        )
        for i in items
    ]
    return {"acks": acks, "summary": sync_engine.status()}


@app.get("/api/sync/changelog")
def get_changelog():
    return {"items": sync_engine.change_log[:50], "summary": sync_engine.status()}


@app.get("/api/sync/status")
def get_sync_status():
    return sync_engine.status()


@app.get("/api/inventory")
def list_inventory():
    return INVENTORY


@app.get("/api/reports/summary")
def reports_summary():
    return {
        "total_sales_paise": 795550,
        "total_gst_paise": 84550,
        "low_stock_items": [i for i in INVENTORY if i["stock"] <= i["reorder"]],
    }

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import os, math, csv, io, time, hashlib

app = FastAPI(title="MarketSphere Pricing & Recommendation Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"status": "ok", "service": "pricing"}

@app.get("/ready")
def ready():
    return {"status": "ready"}

# ---------- Schemas ----------
class LineItem(BaseModel):
    sku: str
    qty: int = Field(ge=1)
    unitPricePaise: int = Field(ge=0)

class PricingRequest(BaseModel):
    items: List[LineItem]
    discountType: Optional[str] = None  # PERCENT | FIXED | FREESHIP
    discountValue: int = 0               # percent in bps OR paise
    maxDiscountPaise: Optional[int] = None
    minOrderPaise: int = 0
    commissionRateBps: int = 1000

class PricingResponse(BaseModel):
    subtotalPaise: int
    discountPaise: int
    shippingPaise: int
    taxPaise: int
    totalPaise: int
    commissionPaise: int
    breakdown: List[Dict[str, Any]]

class CommissionRequest(BaseModel):
    entries: List[Dict[str, Any]]  # {sellerId, amountPaise, rateBps}

class NormalizeRequest(BaseModel):
    rows: List[Dict[str, Any]]

class RecommendRequest(BaseModel):
    userId: Optional[str] = None
    productId: Optional[str] = None
    category: Optional[str] = None
    limit: int = 8
    history: Optional[List[str]] = None  # product ids

# ---------- Pricing engine ----------
@app.post("/pricing/calculate", response_model=PricingResponse)
def calculate(req: PricingRequest):
    subtotal = sum(i.unitPricePaise * i.qty for i in req.items)
    discount = 0
    if req.discountType == "PERCENT" and subtotal >= req.minOrderPaise:
        discount = (subtotal * req.discountValue) // 10000
        if req.maxDiscountPaise is not None:
            discount = min(discount, req.maxDiscountPaise)
    elif req.discountType == "FIXED" and subtotal >= req.minOrderPaise:
        discount = req.discountValue
    elif req.discountType == "FREESHIP":
        discount = 0
    discount = min(discount, subtotal)
    shipping = 0
    tax = 0
    total = subtotal - discount + shipping + tax
    commission = (total * req.commissionRateBps) // 10000
    breakdown = [{"sku": i.sku, "qty": i.qty, "unitPricePaise": i.unitPricePaise, "lineTotalPaise": i.unitPricePaise * i.qty} for i in req.items]
    return PricingResponse(subtotalPaise=subtotal, discountPaise=discount, shippingPaise=shipping, taxPaise=tax, totalPaise=total, commissionPaise=commission, breakdown=breakdown)

@app.post("/fees/commission")
def commission(req: CommissionRequest):
    out = []
    for e in req.entries:
        amt = int(e.get("amountPaise", 0))
        rate = int(e.get("rateBps", 1000))
        out.append({"sellerId": e.get("sellerId"), "amountPaise": amt, "rateBps": rate, "commissionPaise": (amt * rate) // 10000})
    return {"entries": out, "totalCommissionPaise": sum(o["commissionPaise"] for o in out)}

# ---------- Catalog normalization ----------
@app.post("/catalog/normalize")
def normalize(req: NormalizeRequest):
    normalized = []
    errors = []
    for idx, row in enumerate(req.rows):
        try:
            title = str(row.get("title") or row.get("name") or "").strip()
            if not title:
                raise ValueError("missing title")
            price_raw = row.get("price") or row.get("pricePaise") or 0
            # accept rupees or paise
            if isinstance(price_raw, str):
                price_raw = price_raw.replace(",", "").strip()
            price = float(price_raw)
            if price < 1000:  # treat as rupees
                price_paise = int(round(price * 100))
            else:
                price_paise = int(round(price))
            sku = str(row.get("sku") or "").strip() or title.lower().replace(" ", "-") + f"-{idx}"
            normalized.append({"sku": sku, "title": title, "pricePaise": price_paise, "category": row.get("category"), "stock": int(row.get("stock", 0) or 0)})
        except Exception as ex:
            errors.append({"row": idx, "error": str(ex), "data": row})
    return {"normalized": normalized, "errors": errors, "count": len(normalized)}

@app.post("/catalog/import")
async def import_csv(payload: Dict[str, Any]):
    text = payload.get("csv", "")
    reader = csv.DictReader(io.StringIO(text))
    rows = list(reader)
    return normalize(NormalizeRequest(rows=rows))

# ---------- Recommendations ----------
# Synthetic catalog + co-purchase graph
PRODUCTS = [
    {"id": "p1", "title": "Wireless Headphones", "category": "electronics", "pricePaise": 299900},
    {"id": "p2", "title": "Smart Watch", "category": "electronics", "pricePaise": 499900},
    {"id": "p3", "title": "Laptop Backpack", "category": "fashion", "pricePaise": 149900},
    {"id": "p4", "title": "Cotton T-Shirt", "category": "fashion", "pricePaise": 49900},
    {"id": "p5", "title": "Coffee Mug", "category": "home", "pricePaise": 29900},
    {"id": "p6", "title": "Desk Lamp", "category": "home", "pricePaise": 89900},
]
COPURCHASE = {
    "p1": ["p2", "p6"],
    "p2": ["p1", "p3"],
    "p3": ["p4", "p2"],
    "p4": ["p3", "p5"],
    "p5": ["p6", "p4"],
    "p6": ["p1", "p5"],
}
VIEWS = {"p1": 120, "p2": 95, "p3": 80, "p4": 150, "p5": 60, "p6": 70}

def _recommend(req: RecommendRequest):
    limit = max(1, min(req.limit, 20))
    chosen: List[Dict[str, Any]] = []
    reasons: Dict[str, str] = {}
    # 1. co-purchase based on provided productId
    if req.productId:
        for pid in COPURCHASE.get(req.productId, []):
            if pid != req.productId:
                reasons[pid] = f"Often bought together with {req.productId}"
    # 2. history-based
    if req.history:
        for h in req.history:
            for pid in COPURCHASE.get(h, []):
                if pid not in reasons:
                    reasons[pid] = f"Because you viewed {h}"
    # 3. category filter
    pool = PRODUCTS
    if req.category:
        pool = [p for p in PRODUCTS if p["category"] == req.category]
    # score
    scored = []
    for p in pool:
        if req.productId and p["id"] == req.productId:
            continue
        score = VIEWS.get(p["id"], 0)
        if p["id"] in reasons:
            score += 1000
        scored.append((score, p))
    scored.sort(key=lambda x: -x[0])
    for score, p in scored[:limit]:
        r = reasons.get(p["id"], "Popular in " + p["category"])
        chosen.append({"product": p, "reason": r, "score": score})
    # fallback if empty
    if not chosen:
        for p in sorted(PRODUCTS, key=lambda x: -VIEWS.get(x["id"], 0))[:limit]:
            chosen.append({"product": p, "reason": "Trending now", "score": VIEWS.get(p["id"], 0)})
    return {"recommendations": chosen, "fallback": len(reasons) == 0, "count": len(chosen)}

@app.post("/recommendations")
def recommend(req: RecommendRequest):
    return _recommend(req)

@app.get("/recommendations/trending")
def trending(limit: int = 8):
    req = RecommendRequest(limit=limit)
    return _recommend(req)

@app.get("/recommendations/{product_id}")
def recommend_for_product(product_id: str, limit: int = 8, userId: Optional[str] = None):
    req = RecommendRequest(productId=product_id, limit=limit, userId=userId)
    return _recommend(req)
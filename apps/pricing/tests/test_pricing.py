import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

def test_pricing_calculate():
    r = client.post("/pricing/calculate", json={
        "items": [{"sku": "a", "qty": 2, "unitPricePaise": 10000}],
        "discountType": "PERCENT", "discountValue": 1000, "commissionRateBps": 1000
    })
    assert r.status_code == 200
    d = r.json()
    assert d["subtotalPaise"] == 20000
    assert d["discountPaise"] == 2000
    assert d["totalPaise"] == 18000
    assert d["commissionPaise"] == 1800

def test_normalize():
    r = client.post("/catalog/normalize", json={"rows": [
        {"title": "Foo", "price": "12.50", "sku": "foo-1", "stock": "5"},
        {"title": "", "price": "10"}
    ]})
    d = r.json()
    assert d["count"] == 1
    assert d["normalized"][0]["pricePaise"] == 1250
    assert len(d["errors"]) == 1

def test_recommendations_fallback():
    r = client.post("/recommendations", json={"limit": 3})
    d = r.json()
    assert d["count"] == 3
    assert "recommendations" in d

def test_recommendations_product():
    r = client.get("/recommendations/p1?limit=2")
    d = r.json()
    assert d["count"] <= 2
    assert any("p2" in str(x) for x in d["recommendations"])
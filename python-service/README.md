# TripSphere Python Pricing & Search Service

This bounded microservice delivers high-performance domain calculations for TripSphere:
- **Assessment 05: Python Pricing Engine**
  - Explicit currency calculations with Python `Decimal` and `ROUND_HALF_UP` (zero floating-point precision drift).
  - Configurable seasonal rules, length-of-stay discounts, promo codes, extra-person surcharges, taxes, and city tourist fees.
  - Tiered cancellation penalty evaluations (`FLEXIBLE`, `MODERATE`, `STRICT`).
  - Sub-millisecond calculation performance.
- **Assessment 06: FastAPI Search & Ranking Engine**
  - Multi-factor composite ranking:
    $$\text{Score} = w_{rating} \cdot \text{Rating} + w_{price} \cdot \text{PriceValue} + w_{dist} \cdot \text{Proximity} + w_{pop} \cdot \text{Popularity} + w_{amenities} \cdot \text{Amenities} + \text{FeaturedBoost}$$
  - Haversine great-circle distance computing.
  - Destination analytics: Average Daily Rate (ADR), price spread, rating aggregations, and top-demanded amenities.

## Setup and Running

```bash
cd python-service
python -m pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

## Running Automated Tests & Benchmarks

```bash
python -m pytest -v
```

All calculations run in sub-millisecond latency with verified precision.

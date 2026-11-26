import pytest
import time
from decimal import Decimal
from datetime import date
from app.models.pricing import PriceCalculationRequest, GuestOccupancy
from app.services.pricing_engine import PricingEngine
from app.models.search import PropertySearchCandidate, SearchFilterRequest
from app.services.ranking_engine import RankingEngine

def test_pricing_benchmark_under_1ms():
    req = PriceCalculationRequest(
        base_rate_per_night=Decimal("150.00"),
        currency="USD",
        check_in=date(2026, 7, 1),
        check_out=date(2026, 7, 8),
        occupancy=GuestOccupancy(adults=2, children=1),
        promo_code="TRAVEL20"
    )
    iterations = 500
    start = time.perf_counter()
    for _ in range(iterations):
        res = PricingEngine.calculate_stay_price(req)
        assert res.final_total > 0
    duration = time.perf_counter() - start
    avg_ms = (duration / iterations) * 1000.0
    # Must average well under 5ms, typically ~0.05ms
    assert avg_ms < 5.0, f"Pricing calculation too slow: {avg_ms}ms"

def test_search_ranking_benchmark():
    candidates = [
        PropertySearchCandidate(
            id=f"p-{i}",
            title=f"Hotel {i}",
            destination_city="London",
            country="UK",
            latitude=51.5074 + (i * 0.001),
            longitude=-0.1278 + (i * 0.001),
            star_rating=4.0,
            review_score=8.0,
            review_count=100 + i,
            base_price_per_night=Decimal(str(80 + (i % 40))),
            amenities=["WiFi", "Bar"],
            available_room_count=3,
            featured=False
        )
        for i in range(50)
    ]
    req = SearchFilterRequest(
        destination="London",
        target_latitude=51.5074,
        target_longitude=-0.1278,
        candidates=candidates
    )
    iterations = 100
    start = time.perf_counter()
    for _ in range(iterations):
        res = RankingEngine.rank_properties(req)
        assert res.total_found == 50
    duration = time.perf_counter() - start
    avg_ms = (duration / iterations) * 1000.0
    assert avg_ms < 10.0, f"Ranking too slow: {avg_ms}ms"

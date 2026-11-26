import pytest
from decimal import Decimal
from app.models.search import PropertySearchCandidate, SearchFilterRequest, DestinationAnalyticsRequest
from app.services.ranking_engine import RankingEngine

@pytest.fixture
def sample_candidates():
    return [
        PropertySearchCandidate(
            id="prop-1",
            title="Eiffel View Boutique",
            destination_city="Paris",
            country="France",
            latitude=48.8584,
            longitude=2.2945,
            star_rating=4.8,
            review_score=9.4,
            review_count=320,
            base_price_per_night=Decimal("250.00"),
            amenities=["WiFi", "Balcony", "Spa", "Breakfast"],
            available_room_count=3,
            featured=True
        ),
        PropertySearchCandidate(
            id="prop-2",
            title="Montmartre Budget Stay",
            destination_city="Paris",
            country="France",
            latitude=48.8867,
            longitude=2.3431,
            star_rating=3.5,
            review_score=7.8,
            review_count=90,
            base_price_per_night=Decimal("85.00"),
            amenities=["WiFi"],
            available_room_count=5,
            featured=False
        ),
        PropertySearchCandidate(
            id="prop-3",
            title="Out-of-Stock Hotel",
            destination_city="Paris",
            country="France",
            latitude=48.8500,
            longitude=2.3000,
            star_rating=4.0,
            review_score=8.0,
            review_count=50,
            base_price_per_night=Decimal("120.00"),
            amenities=["WiFi", "Pool"],
            available_room_count=0, # Ineligible
            featured=False
        )
    ]

def test_filtering_and_ranking(sample_candidates):
    req = SearchFilterRequest(
        destination="Paris",
        min_star_rating=3.0,
        candidates=sample_candidates,
        sort_by="recommended"
    )
    res = RankingEngine.rank_properties(req)
    # prop-3 should be excluded because available_room_count == 0
    assert res.total_found == 2
    # Featured & higher rated prop-1 should rank high
    assert res.results[0].property.id == "prop-1"
    assert res.results[0].composite_score > res.results[1].composite_score

def test_price_sorting(sample_candidates):
    req = SearchFilterRequest(
        destination="Paris",
        candidates=sample_candidates,
        sort_by="price_asc"
    )
    res = RankingEngine.rank_properties(req)
    assert res.total_found == 2
    assert res.results[0].property.id == "prop-2" # $85 < $250

def test_destination_analytics(sample_candidates):
    req = DestinationAnalyticsRequest(
        destination_city="Paris",
        current_properties=sample_candidates[:2]
    )
    res = RankingEngine.analyze_destination(req)
    assert res.total_properties == 2
    # Average of 250 and 85 is 167.50
    assert res.average_nightly_price == Decimal("167.50")
    assert res.min_nightly_price == Decimal("85.00")
    assert res.max_nightly_price == Decimal("250.00")

from typing import List, Optional, Dict
from pydantic import BaseModel, Field
from datetime import date
from decimal import Decimal

class PropertySearchCandidate(BaseModel):
    id: str
    title: str
    destination_city: str
    country: str
    latitude: float
    longitude: float
    star_rating: float = Field(ge=1.0, le=5.0)
    review_score: float = Field(ge=0.0, le=10.0)
    review_count: int = Field(ge=0)
    base_price_per_night: Decimal
    amenities: List[str]
    available_room_count: int = Field(ge=0)
    featured: bool = False

class SearchFilterRequest(BaseModel):
    destination: Optional[str] = None
    check_in: Optional[date] = None
    check_out: Optional[date] = None
    guests: int = Field(default=2, ge=1)
    min_price: Optional[Decimal] = None
    max_price: Optional[Decimal] = None
    min_star_rating: Optional[float] = None
    amenities: Optional[List[str]] = None
    target_latitude: Optional[float] = None
    target_longitude: Optional[float] = None
    sort_by: str = Field(default="recommended", description="recommended, price_asc, price_desc, rating_desc, distance")
    candidates: List[PropertySearchCandidate]

class RankedPropertyResult(BaseModel):
    property: PropertySearchCandidate
    composite_score: float
    distance_km: Optional[float] = None
    score_breakdown: Dict[str, float]

class PropertySearchResponse(BaseModel):
    total_found: int
    results: List[RankedPropertyResult]
    ranking_algorithm_metadata: Dict[str, str]

class DestinationAnalyticsRequest(BaseModel):
    destination_city: str
    historical_bookings: List[Dict] = []
    current_properties: List[PropertySearchCandidate]

class AmenityCount(BaseModel):
    name: str
    count: int

class DestinationAnalyticsResponse(BaseModel):
    destination_city: str
    total_properties: int
    average_nightly_price: Decimal
    min_nightly_price: Decimal
    max_nightly_price: Decimal
    high_demand_season: str
    average_guest_rating: float
    top_demanded_amenities: List[AmenityCount]

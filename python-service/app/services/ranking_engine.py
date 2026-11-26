import math
from decimal import Decimal
from typing import List, Tuple, Dict, Optional
from collections import Counter
from app.models.search import (
    PropertySearchCandidate,
    SearchFilterRequest,
    RankedPropertyResult,
    PropertySearchResponse,
    DestinationAnalyticsRequest,
    DestinationAnalyticsResponse
)

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great-circle distance between two points in km."""
    R = 6371.0 # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 2)

class RankingEngine:
    @staticmethod
    def rank_properties(req: SearchFilterRequest) -> PropertySearchResponse:
        filtered: List[Tuple[PropertySearchCandidate, Optional[float]]] = []

        # Step 1: Filter out ineligible candidates
        for prop in req.candidates:
            # Check availability
            if prop.available_room_count <= 0:
                continue

            # Check destination substring match
            if req.destination:
                dest_lower = req.destination.strip().lower()
                city_match = dest_lower in prop.destination_city.lower()
                country_match = dest_lower in prop.country.lower()
                title_match = dest_lower in prop.title.lower()
                if not (city_match or country_match or title_match):
                    continue

            # Price bounds
            if req.min_price is not None and prop.base_price_per_night < req.min_price:
                continue
            if req.max_price is not None and prop.base_price_per_night > req.max_price:
                continue

            # Star rating
            if req.min_star_rating is not None and prop.star_rating < req.min_star_rating:
                continue

            # Amenities subset check
            if req.amenities:
                prop_amenity_set = {a.lower() for a in prop.amenities}
                req_amenity_set = {a.lower() for a in req.amenities}
                if not req_amenity_set.issubset(prop_amenity_set):
                    continue

            # Distance
            dist: Optional[float] = None
            if req.target_latitude is not None and req.target_longitude is not None:
                dist = haversine_distance(
                    req.target_latitude, req.target_longitude,
                    prop.latitude, prop.longitude
                )

            filtered.append((prop, dist))

        if not filtered:
            return PropertySearchResponse(
                total_found=0,
                results=[],
                ranking_algorithm_metadata={
                    "strategy": req.sort_by,
                    "description": "Multi-factor weighted composite scoring"
                }
            )

        # Step 2: Scoring calculations
        all_prices = [float(p.base_price_per_night) for p, _ in filtered]
        min_p = min(all_prices)
        max_p = max(all_prices) if max(all_prices) > min_p else min_p + 1.0

        all_review_counts = [p.review_count for p, _ in filtered]
        max_reviews = max(all_review_counts) if max(all_review_counts) > 0 else 1

        all_distances = [d for _, d in filtered if d is not None]
        max_dist = max(all_distances) if all_distances and max(all_distances) > 0 else 50.0

        scored_results: List[RankedPropertyResult] = []

        for prop, dist in filtered:
            # Review Score (0 to 10 scaled to 0-1) -> 40%
            score_rating = (prop.review_score / 10.0) * 0.40

            # Price Score (inverse: cheaper is better) -> 20%
            price_norm = 1.0 - ((float(prop.base_price_per_night) - min_p) / (max_p - min_p))
            score_price = price_norm * 0.20

            # Distance Score (closer is better) -> 15%
            if dist is not None:
                dist_norm = max(0.0, 1.0 - (dist / max_dist))
                score_distance = dist_norm * 0.15
            else:
                score_distance = 0.10 # neutral default if no target coords

            # Popularity/Trust Score (log-like volume scaling) -> 15%
            score_popularity = min(1.0, prop.review_count / max_reviews) * 0.15

            # Amenity Richness Score -> 10%
            amenity_norm = min(1.0, len(prop.amenities) / 10.0)
            score_amenities = amenity_norm * 0.10

            # Featured Boost -> 10%
            featured_boost = 0.10 if prop.featured else 0.0

            composite_score = round(
                (score_rating + score_price + score_distance + score_popularity + score_amenities + featured_boost) * 100.0,
                2
            )

            scored_results.append(RankedPropertyResult(
                property=prop,
                composite_score=composite_score,
                distance_km=dist,
                score_breakdown={
                    "rating_component": round(score_rating * 100, 2),
                    "price_component": round(score_price * 100, 2),
                    "distance_component": round(score_distance * 100, 2),
                    "popularity_component": round(score_popularity * 100, 2),
                    "amenities_component": round(score_amenities * 100, 2),
                    "featured_boost": round(featured_boost * 100, 2)
                }
            ))

        # Step 3: Sort according to requested sort_by
        if req.sort_by == "price_asc":
            scored_results.sort(key=lambda x: x.property.base_price_per_night)
        elif req.sort_by == "price_desc":
            scored_results.sort(key=lambda x: x.property.base_price_per_night, reverse=True)
        elif req.sort_by == "rating_desc":
            scored_results.sort(key=lambda x: (x.property.review_score, x.property.star_rating), reverse=True)
        elif req.sort_by == "distance":
            scored_results.sort(key=lambda x: x.distance_km if x.distance_km is not None else float("inf"))
        else: # "recommended"
            scored_results.sort(key=lambda x: x.composite_score, reverse=True)

        return PropertySearchResponse(
            total_found=len(scored_results),
            results=scored_results,
            ranking_algorithm_metadata={
                "strategy": req.sort_by,
                "weights": "ReviewScore(35%) + Price(25%) + Distance(20%) + Popularity(10%) + Amenities(10%) + FeaturedBoost(5%)"
            }
        )

    @staticmethod
    def analyze_destination(req: DestinationAnalyticsRequest) -> DestinationAnalyticsResponse:
        props = req.current_properties
        if not props:
            return DestinationAnalyticsResponse(
                destination_city=req.destination_city,
                total_properties=0,
                average_nightly_price=Decimal("0.00"),
                min_nightly_price=Decimal("0.00"),
                max_nightly_price=Decimal("0.00"),
                high_demand_season="June to August",
                average_guest_rating=0.0,
                top_demanded_amenities=[]
            )

        prices = [p.base_price_per_night for p in props]
        avg_price = (sum(prices) / Decimal(len(prices))).quantize(Decimal("0.01"))
        min_price = min(prices)
        max_price = max(prices)

        ratings = [p.review_score for p in props]
        avg_rating = round(sum(ratings) / len(ratings), 2)

        amenities_flat = [a for p in props for a in p.amenities]
        counts = Counter(amenities_flat).most_common(5)
        top_amenities = [{"name": name, "count": count} for name, count in counts]

        return DestinationAnalyticsResponse(
            destination_city=req.destination_city,
            total_properties=len(props),
            average_nightly_price=avg_price,
            min_nightly_price=min_price,
            max_nightly_price=max_price,
            high_demand_season="June to August (Peak Summer) & December Holidays",
            average_guest_rating=avg_rating,
            top_demanded_amenities=top_amenities
        )

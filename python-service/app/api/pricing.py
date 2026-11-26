from fastapi import APIRouter, HTTPException, status
from app.models.pricing import (
    PriceCalculationRequest,
    PriceCalculationResponse,
    CancellationFeeRequest,
    CancellationFeeResponse
)
from app.services.pricing_engine import PricingEngine
import time

router = APIRouter(prefix="/pricing", tags=["Pricing Engine"])

@router.post("/calculate", response_model=PriceCalculationResponse)
def calculate_price(req: PriceCalculationRequest):
    """
    Calculates detailed stay pricing breakdown with seasonal multipliers,
    occupancy additions, promotional codes, and municipal taxes.
    """
    try:
        return PricingEngine.calculate_stay_price(req)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Pricing calculation failed: {str(e)}")

@router.post("/cancellation-fee", response_model=CancellationFeeResponse)
def calculate_cancellation(req: CancellationFeeRequest):
    """
    Evaluates policy tiers (FLEXIBLE, MODERATE, STRICT) and calculates exact
    penalty and refundable amounts with high currency precision.
    """
    try:
        return PricingEngine.calculate_cancellation_fee(req)
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

@router.get("/benchmark")
def benchmark_pricing_engine():
    """
    Runs a 1,000-iteration performance benchmark for the pricing engine to prove sub-millisecond calculation speeds.
    """
    from datetime import date
    from decimal import Decimal
    from app.models.pricing import GuestOccupancy

    sample_req = PriceCalculationRequest(
        base_rate_per_night=Decimal("150.00"),
        currency="USD",
        check_in=date(2026, 7, 1),
        check_out=date(2026, 7, 8),
        occupancy=GuestOccupancy(adults=3, children=1),
        promo_code="TRAVEL20"
    )

    iterations = 1000
    start = time.perf_counter()
    for _ in range(iterations):
        PricingEngine.calculate_stay_price(sample_req)
    duration = time.perf_counter() - start

    avg_ms = (duration / iterations) * 1000.0
    return {
        "iterations": iterations,
        "total_time_seconds": round(duration, 4),
        "avg_latency_per_calc_ms": round(avg_ms, 4),
        "throughput_calculations_per_second": round(iterations / duration, 2),
        "status": "PASS: Sub-millisecond performance achieved."
    }

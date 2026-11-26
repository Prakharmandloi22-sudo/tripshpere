import pytest
from datetime import date
from decimal import Decimal
from app.models.pricing import PriceCalculationRequest, GuestOccupancy, CancellationFeeRequest
from app.services.pricing_engine import PricingEngine

def test_stay_pricing_basic_calculation():
    req = PriceCalculationRequest(
        base_rate_per_night=Decimal("100.00"),
        currency="USD",
        check_in=date(2026, 10, 1),
        check_out=date(2026, 10, 4), # 3 nights
        occupancy=GuestOccupancy(adults=2, children=0),
        tax_rate=Decimal("0.10"),
        city_fee_per_night=Decimal("5.00")
    )
    res = PricingEngine.calculate_stay_price(req)
    assert res.total_nights == 3
    # 3 nights * $100 = $300 room rate
    assert res.gross_room_rate == Decimal("300.00")
    # Tax: 10% of $300 = $30.00
    assert res.tax_amount == Decimal("30.00")
    # City fee: 3 * $5 = $15.00
    assert res.city_fee_total == Decimal("15.00")
    # Total: 300 + 30 + 15 = $345.00
    assert res.final_total == Decimal("345.00")

def test_pricing_with_extra_guests_and_promo():
    req = PriceCalculationRequest(
        base_rate_per_night=Decimal("200.00"),
        currency="USD",
        check_in=date(2026, 10, 10),
        check_out=date(2026, 10, 12), # 2 nights
        occupancy=GuestOccupancy(adults=3, children=1), # 4 total, 2 over base
        base_occupancy=2,
        extra_person_fee=Decimal("30.00"),
        promo_code="TRAVEL20",
        tax_rate=Decimal("0.10"),
        city_fee_per_night=Decimal("0.00")
    )
    res = PricingEngine.calculate_stay_price(req)
    # Billable extra: adults(3) + children(1-1=0) = 3 guests. Extra = 3 - 2 = 1 extra billable guest.
    # $30/night * 2 nights = $60
    assert res.extra_occupancy_total == Decimal("60.00")
    # Room gross = $200 * 2 = $400
    assert res.gross_room_rate == Decimal("400.00")
    # Subtotal = $460.00
    assert res.room_subtotal == Decimal("460.00")
    # Discount 20% of 460 = $92.00
    assert res.discount_amount == Decimal("92.00")
    # Tax 10% of (460 - 92 = 368) = $36.80
    assert res.tax_amount == Decimal("36.80")
    # Total = 368 + 36.80 = $404.80
    assert res.final_total == Decimal("404.80")

def test_invalid_dates_rejected():
    with pytest.raises(Exception):
        PriceCalculationRequest(
            base_rate_per_night=Decimal("100.00"),
            check_in=date(2026, 10, 5),
            check_out=date(2026, 10, 3), # Invalid checkout
            occupancy=GuestOccupancy(adults=2)
        )

def test_flexible_cancellation_policy():
    req = CancellationFeeRequest(
        total_booking_amount=Decimal("500.00"),
        currency="USD",
        check_in=date(2026, 11, 10),
        cancellation_date=date(2026, 11, 8), # 48h before
        policy_type="FLEXIBLE"
    )
    res = PricingEngine.calculate_cancellation_fee(req)
    assert res.cancellation_fee == Decimal("0.00")
    assert res.refundable_amount == Decimal("500.00")

def test_strict_cancellation_policy():
    req = CancellationFeeRequest(
        total_booking_amount=Decimal("1000.00"),
        currency="USD",
        check_in=date(2026, 11, 10),
        cancellation_date=date(2026, 11, 5), # 5 days before (< 14 days)
        policy_type="STRICT"
    )
    res = PricingEngine.calculate_cancellation_fee(req)
    assert res.cancellation_fee == Decimal("1000.00")
    assert res.refundable_amount == Decimal("0.00")

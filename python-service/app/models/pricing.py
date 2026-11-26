from decimal import Decimal
from typing import List, Optional, Dict
from pydantic import BaseModel, Field, field_validator
from datetime import date

class DateRange(BaseModel):
    check_in: date
    check_out: date

    @field_validator("check_out")
    @classmethod
    def validate_dates(cls, v, info):
        if "check_in" in info.data and v <= info.data["check_in"]:
            raise ValueError("check_out must be strictly after check_in")
        return v

class GuestOccupancy(BaseModel):
    adults: int = Field(ge=1, default=2)
    children: int = Field(ge=0, default=0)
    infants: int = Field(ge=0, default=0)

class SeasonalMultiplier(BaseModel):
    name: str
    start_date: str # MM-DD format e.g. "06-01"
    end_date: str   # MM-DD format e.g. "08-31"
    multiplier: Decimal = Field(default=Decimal("1.25"), ge=Decimal("0.5"), le=Decimal("3.0"))

class PriceCalculationRequest(BaseModel):
    base_rate_per_night: Decimal = Field(ge=Decimal("0.01"), description="Base price in standard currency units (e.g., USD)")
    currency: str = Field(default="USD", min_length=3, max_length=3)
    check_in: date
    check_out: date
    occupancy: GuestOccupancy
    base_occupancy: int = Field(default=2, ge=1, description="Number of guests included before extra-person surcharge")
    extra_person_fee: Decimal = Field(default=Decimal("25.00"), ge=Decimal("0.00"))
    promo_code: Optional[str] = None
    seasonal_rules: Optional[List[SeasonalMultiplier]] = None
    tax_rate: Decimal = Field(default=Decimal("0.12"), ge=Decimal("0.00"), le=Decimal("0.50"), description="Tax rate, e.g. 0.12 for 12%")
    city_fee_per_night: Decimal = Field(default=Decimal("5.00"), ge=Decimal("0.00"))

    @field_validator("check_out")
    @classmethod
    def validate_dates(cls, v, info):
        if "check_in" in info.data and v <= info.data["check_in"]:
            raise ValueError("check_out must be strictly after check_in")
        return v

class DailyBreakdown(BaseModel):
    date: str
    base_rate: Decimal
    seasonal_multiplier: Decimal
    adjusted_nightly_rate: Decimal
    extra_guest_fee: Decimal
    daily_subtotal: Decimal

class PriceCalculationResponse(BaseModel):
    currency: str
    total_nights: int
    daily_breakdown: List[DailyBreakdown]
    gross_room_rate: Decimal
    extra_occupancy_total: Decimal
    room_subtotal: Decimal
    discount_amount: Decimal
    discount_description: Optional[str]
    tax_amount: Decimal
    city_fee_total: Decimal
    final_total: Decimal

class CancellationFeeRequest(BaseModel):
    total_booking_amount: Decimal = Field(ge=Decimal("0.00"))
    currency: str = "USD"
    check_in: date
    cancellation_date: date
    policy_type: str = Field(default="FLEXIBLE", description="FLEXIBLE, MODERATE, or STRICT")

class CancellationFeeResponse(BaseModel):
    currency: str
    policy_applied: str
    hours_before_checkin: float
    fee_percentage: Decimal
    cancellation_fee: Decimal
    refundable_amount: Decimal
    explanation: str

from decimal import Decimal, ROUND_HALF_UP
from datetime import date, datetime, timedelta
from typing import List, Optional
from app.models.pricing import (
    PriceCalculationRequest,
    PriceCalculationResponse,
    DailyBreakdown,
    CancellationFeeRequest,
    CancellationFeeResponse
)

def round_curr(value: Decimal) -> Decimal:
    """Explicit half-up financial rounding to 2 decimal places."""
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

class PricingEngine:
    @staticmethod
    def calculate_stay_price(req: PriceCalculationRequest) -> PriceCalculationResponse:
        total_nights = (req.check_out - req.check_in).days
        if total_nights <= 0:
            raise ValueError("Stay must be at least 1 night.")

        daily_breakdown: List[DailyBreakdown] = []
        gross_room_rate = Decimal("0.00")
        total_extra_guest_fees = Decimal("0.00")

        # Determine extra person surcharge
        total_billable_guests = req.occupancy.adults + max(0, req.occupancy.children - 1)
        extra_guests = max(0, total_billable_guests - req.base_occupancy)
        nightly_extra_fee = round_curr(Decimal(extra_guests) * req.extra_person_fee)

        current_date = req.check_in
        while current_date < req.check_out:
            mm_dd = current_date.strftime("%m-%d")
            seasonal_mult = Decimal("1.00")

            if req.seasonal_rules:
                for rule in req.seasonal_rules:
                    if rule.start_date <= rule.end_date:
                        if rule.start_date <= mm_dd <= rule.end_date:
                            seasonal_mult = rule.multiplier
                            break
                    else:
                        # Spans new year (e.g. 12-15 to 01-10)
                        if mm_dd >= rule.start_date or mm_dd <= rule.end_date:
                            seasonal_mult = rule.multiplier
                            break
            else:
                # Default high-season for summer and holidays
                if "06-01" <= mm_dd <= "08-31" or "12-20" <= mm_dd <= "12-31":
                    seasonal_mult = Decimal("1.25")
                elif "01-01" <= mm_dd <= "02-15":
                    seasonal_mult = Decimal("0.85") # low season

            adjusted_nightly = round_curr(req.base_rate_per_night * seasonal_mult)
            daily_sub = adjusted_nightly + nightly_extra_fee

            daily_breakdown.append(DailyBreakdown(
                date=current_date.isoformat(),
                base_rate=round_curr(req.base_rate_per_night),
                seasonal_multiplier=seasonal_mult,
                adjusted_nightly_rate=adjusted_nightly,
                extra_guest_fee=nightly_extra_fee,
                daily_subtotal=daily_sub
            ))

            gross_room_rate += adjusted_nightly
            total_extra_guest_fees += nightly_extra_fee
            current_date += timedelta(days=1)

        room_subtotal = gross_room_rate + total_extra_guest_fees

        # Calculate Discounts
        discount_amount = Decimal("0.00")
        discount_desc: Optional[str] = None

        # Length of stay discount (e.g., 7+ nights = 10% off)
        if total_nights >= 7:
            discount_amount += round_curr(room_subtotal * Decimal("0.10"))
            discount_desc = "Weekly Stay Discount (10% off)"

        # Promo code discount
        if req.promo_code:
            code = req.promo_code.strip().upper()
            if code == "TRAVEL20":
                promo_discount = round_curr(room_subtotal * Decimal("0.20"))
                discount_amount += promo_discount
                discount_desc = f"{discount_desc or ''} | Promo Code TRAVEL20 (-20%)".strip(" | ")
            elif code == "SAVE50":
                promo_discount = Decimal("50.00")
                discount_amount += promo_discount
                discount_desc = f"{discount_desc or ''} | Promo Code SAVE50 (-$50)".strip(" | ")

        # Ensure discount does not exceed subtotal
        if discount_amount > room_subtotal:
            discount_amount = room_subtotal

        discounted_subtotal = room_subtotal - discount_amount

        # Taxes and City Surcharges
        tax_amount = round_curr(discounted_subtotal * req.tax_rate)
        city_fee_total = round_curr(req.city_fee_per_night * Decimal(total_nights))

        final_total = discounted_subtotal + tax_amount + city_fee_total

        return PriceCalculationResponse(
            currency=req.currency,
            total_nights=total_nights,
            daily_breakdown=daily_breakdown,
            gross_room_rate=round_curr(gross_room_rate),
            extra_occupancy_total=round_curr(total_extra_guest_fees),
            room_subtotal=round_curr(room_subtotal),
            discount_amount=round_curr(discount_amount),
            discount_description=discount_desc,
            tax_amount=round_curr(tax_amount),
            city_fee_total=round_curr(city_fee_total),
            final_total=round_curr(final_total)
        )

    @staticmethod
    def calculate_cancellation_fee(req: CancellationFeeRequest) -> CancellationFeeResponse:
        check_in_dt = datetime.combine(req.check_in, datetime.min.time())
        cancel_dt = datetime.combine(req.cancellation_date, datetime.min.time())
        hours_before = (check_in_dt - cancel_dt).total_seconds() / 3600.0

        policy = req.policy_type.upper()
        fee_pct = Decimal("0.00")
        explanation = ""

        if policy == "FLEXIBLE":
            # Free cancellation up to 24h before check-in. Within 24h: 1st night/100%
            if hours_before >= 24:
                fee_pct = Decimal("0.00")
                explanation = "Full refund allowed for cancellation > 24 hours prior to check-in."
            else:
                fee_pct = Decimal("1.00")
                explanation = "100% cancellation fee for cancellation within 24 hours of check-in."
        elif policy == "MODERATE":
            # Free cancellation > 5 days (120h). 50% between 48h and 120h. 100% < 48h.
            if hours_before >= 120:
                fee_pct = Decimal("0.00")
                explanation = "Full refund allowed > 5 days before check-in."
            elif hours_before >= 48:
                fee_pct = Decimal("0.50")
                explanation = "50% cancellation fee between 2 to 5 days before check-in."
            else:
                fee_pct = Decimal("1.00")
                explanation = "100% cancellation fee within 48 hours of check-in."
        elif policy == "STRICT":
            # 50% refund > 14 days (336h). Non-refundable under 14 days.
            if hours_before >= 336:
                fee_pct = Decimal("0.50")
                explanation = "50% refund allowed when cancelled > 14 days before check-in."
            else:
                fee_pct = Decimal("1.00")
                explanation = "Non-refundable cancellation within 14 days under STRICT policy."
        else:
            # Default fallback policy
            fee_pct = Decimal("0.00") if hours_before >= 48 else Decimal("1.00")
            explanation = "Standard policy applied."

        fee_amount = round_curr(req.total_booking_amount * fee_pct)
        refundable_amount = round_curr(req.total_booking_amount - fee_amount)

        return CancellationFeeResponse(
            currency=req.currency,
            policy_applied=policy,
            hours_before_checkin=hours_before,
            fee_percentage=fee_pct,
            cancellation_fee=fee_amount,
            refundable_amount=refundable_amount,
            explanation=explanation
        )

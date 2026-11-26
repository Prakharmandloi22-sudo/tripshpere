const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
const PYTHON_API = process.env.NEXT_PUBLIC_PYTHON_URL || 'http://localhost:8000/api/v1';

export async function fetchProperties(params: {
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  minRating?: number;
}) {
  const query = new URLSearchParams();
  if (params.destination) query.append('destination', params.destination);
  if (params.checkIn) query.append('checkIn', params.checkIn);
  if (params.checkOut) query.append('checkOut', params.checkOut);
  if (params.guests) query.append('guests', params.guests.toString());
  if (params.minRating) query.append('minRating', params.minRating.toString());

  const res = await fetch(`${API_BASE}/properties?${query.toString()}`);
  return res.json();
}

export async function fetchPropertyById(id: string) {
  const res = await fetch(`${API_BASE}/properties/${id}`);
  return res.json();
}

export async function checkRoomAvailability(propertyId: string, roomId: string, checkIn: string, checkOut: string) {
  const res = await fetch(`${API_BASE}/properties/${propertyId}/rooms/${roomId}/availability?checkIn=${checkIn}&checkOut=${checkOut}`);
  return res.json();
}

export async function createHold(token: string, payload: {
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  unitsRequested?: number;
}) {
  const res = await fetch(`${API_BASE}/reservations/holds`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function createReservation(token: string, payload: any) {
  const res = await fetch(`${API_BASE}/reservations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function fetchMyBookings(token: string) {
  const res = await fetch(`${API_BASE}/reservations/my-bookings`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.json();
}

export async function cancelBooking(token: string, bookingRef: string, reason: string) {
  const res = await fetch(`${API_BASE}/reservations/${bookingRef}/cancel`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ reason })
  });
  return res.json();
}

export async function calculatePriceWithPythonEngine(payload: any) {
  try {
    const res = await fetch(`${PYTHON_API}/pricing/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Python pricing engine fallback');
    return res.json();
  } catch (err) {
    // Graceful fallback to client-side standard math if python service is offline
    const nights = Math.max(1, (new Date(payload.check_out).getTime() - new Date(payload.check_in).getTime()) / (1000 * 3600 * 24));
    const gross = Number(payload.base_rate_per_night) * nights;
    const tax = Number((gross * 0.12).toFixed(2));
    const city = Number((5.00 * nights).toFixed(2));
    return {
      currency: payload.currency || 'USD',
      total_nights: nights,
      gross_room_rate: gross,
      extra_occupancy_total: 0,
      room_subtotal: gross,
      discount_amount: 0,
      tax_amount: tax,
      city_fee_total: city,
      final_total: gross + tax + city
    };
  }
}

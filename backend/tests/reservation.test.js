const request = require('supertest');
const app = require('../src/app');
const { inMemoryDb } = require('../src/db/connection');

describe('Assessment 02 & 07: Reservation, Payment & Cancellation Lifecycle', () => {
  let travelerToken;

  beforeEach(async () => {
    inMemoryDb.reset();
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'traveler@tripsphere.local', password: 'Password123!' });
    travelerToken = loginRes.body.data.accessToken;
  });

  test('Full Booking Flow: Hold -> Reserve -> Itinerary -> Cancel', async () => {
    // Set checkIn 30 days into the future so it qualifies for full/moderate refund
    const futureCheckIn = new Date();
    futureCheckIn.setDate(futureCheckIn.getDate() + 30);
    const futureCheckOut = new Date(futureCheckIn);
    futureCheckOut.setDate(futureCheckOut.getDate() + 3);

    const checkIn = futureCheckIn.toISOString().split('T')[0];
    const checkOut = futureCheckOut.toISOString().split('T')[0];

    // Step 1: Create an Inventory Hold
    const holdRes = await request(app)
      .post('/api/v1/reservations/holds')
      .set('Authorization', `Bearer ${travelerToken}`)
      .send({
        roomTypeId: 'room-paris-deluxe',
        checkIn,
        checkOut,
        unitsRequested: 1
      });

    expect(holdRes.statusCode).toBe(201);
    expect(holdRes.body.data.status).toBe('ACTIVE');
    const holdId = holdRes.body.data.id;

    // Step 2: Confirm Reservation using Hold
    const resRes = await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${travelerToken}`)
      .send({
        holdId,
        guests: [{ fullName: 'Alice Traveler', email: 'alice@example.com', isPrimary: true }],
        paymentDetails: { paymentMethod: 'CARD', cardToken: 'tok_visa_success' }
      });

    expect(resRes.statusCode).toBe(201);
    expect(resRes.body.data.status).toBe('CONFIRMED');
    expect(resRes.body.data.bookingReference).toMatch(/^TSP-2026-/);
    const bookingRef = resRes.body.data.bookingReference;

    // Step 3: Fetch Itinerary
    const itinRes = await request(app)
      .get(`/api/v1/itineraries/${bookingRef}`)
      .set('Authorization', `Bearer ${travelerToken}`);

    expect(itinRes.statusCode).toBe(200);
    expect(itinRes.body.data.reservation.bookingReference).toBe(bookingRef);
    expect(itinRes.body.data.property.title).toContain('Paris');
    expect(itinRes.body.data.payment.status).toBe('SUCCEEDED');

    // Step 4: Cancel Reservation
    const cancelRes = await request(app)
      .post(`/api/v1/reservations/${bookingRef}/cancel`)
      .set('Authorization', `Bearer ${travelerToken}`)
      .send({ reason: 'Trip rescheduled' });

    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.body.data.status).toBe('CANCELLED');
    expect(cancelRes.body.data.refundAmount).toBeGreaterThan(0);
  });
});

const request = require('supertest');
const app = require('../src/app');
const { inMemoryDb } = require('../src/db/connection');
const InventoryService = require('../src/services/inventoryService');

describe('Assessment 07, 12 & Domain Capstone: Concurrency, Double Booking & Edge Cases', () => {
  let traveler1Token;
  let traveler2Token;

  beforeEach(async () => {
    inMemoryDb.reset();

    // Login Traveler 1
    const t1 = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'traveler@tripsphere.local', password: 'Password123!' });
    traveler1Token = t1.body.data.accessToken;

    // Register Traveler 2
    const t2 = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'traveler2@tripsphere.local', password: 'Password123!', fullName: 'Bob Traveler 2' });
    traveler2Token = t2.body.data.accessToken;
  });

  test('CAPSTONE CHALLENGE: Two users must not reserve the same room when inventory is 1', async () => {
    // Artificially set room physical units to 1 for this test
    const targetRoom = inMemoryDb.roomTypes.find(r => r.id === 'room-paris-suite');
    targetRoom.totalPhysicalUnits = 1;

    const checkIn = '2026-11-01';
    const checkOut = '2026-11-03';

    // Reset date inventory for this room to 1
    ['2026-11-01', '2026-11-02'].forEach(d => {
      inMemoryDb.roomInventory.set(`${targetRoom.id}_${d}`, {
        id: `inv-${d}`,
        roomTypeId: targetRoom.id,
        date: d,
        totalUnits: 1,
        reservedUnits: 0,
        heldUnits: 0,
        rateMultiplier: 1.0,
        isClosed: false
      });
    });

    // Simulate concurrent hold requests by User 1 and User 2
    const [req1, req2] = await Promise.all([
      request(app)
        .post('/api/v1/reservations/holds')
        .set('Authorization', `Bearer ${traveler1Token}`)
        .send({ roomTypeId: targetRoom.id, checkIn, checkOut, unitsRequested: 1 }),
      request(app)
        .post('/api/v1/reservations/holds')
        .set('Authorization', `Bearer ${traveler2Token}`)
        .send({ roomTypeId: targetRoom.id, checkIn, checkOut, unitsRequested: 1 })
    ]);

    // Exactly one must succeed with 201, and one must fail with 409 Conflict
    const statuses = [req1.statusCode, req2.statusCode].sort();
    expect(statuses).toEqual([201, 409]);

    const failedReq = req1.statusCode === 409 ? req1 : req2;
    expect(failedReq.body.error.code).toBe('INVENTORY_UNAVAILABLE');
  });

  test('CAPSTONE CHALLENGE: Expired holds must release inventory back to pool', async () => {
    const targetRoom = inMemoryDb.roomTypes.find(r => r.id === 'room-paris-suite');
    targetRoom.totalPhysicalUnits = 1;
    const checkIn = '2026-12-01';
    const checkOut = '2026-12-03';

    ['2026-12-01', '2026-12-02'].forEach(d => {
      inMemoryDb.roomInventory.set(`${targetRoom.id}_${d}`, {
        id: `inv-${d}`,
        roomTypeId: targetRoom.id,
        date: d,
        totalUnits: 1,
        reservedUnits: 0,
        heldUnits: 0,
        rateMultiplier: 1.0,
        isClosed: false
      });
    });

    // Create hold with 0 second TTL (instantly expired)
    const holdRes = await request(app)
      .post('/api/v1/reservations/holds')
      .set('Authorization', `Bearer ${traveler1Token}`)
      .send({ roomTypeId: targetRoom.id, checkIn, checkOut, unitsRequested: 1, ttlSeconds: -1 });

    expect(holdRes.statusCode).toBe(201);
    const holdId = holdRes.body.data.id;

    // Trigger cleanup
    InventoryService.cleanupExpiredHolds();

    // Now Traveler 2 should be able to hold the room since hold is expired
    const holdRes2 = await request(app)
      .post('/api/v1/reservations/holds')
      .set('Authorization', `Bearer ${traveler2Token}`)
      .send({ roomTypeId: targetRoom.id, checkIn, checkOut, unitsRequested: 1 });

    expect(holdRes2.statusCode).toBe(201);
    expect(holdRes2.body.data.status).toBe('ACTIVE');
  });

  test('CAPSTONE CHALLENGE: Payment failure must not leave a confirmed booking and releases hold', async () => {
    const checkIn = '2026-12-10';
    const checkOut = '2026-12-12';

    // Create hold
    const holdRes = await request(app)
      .post('/api/v1/reservations/holds')
      .set('Authorization', `Bearer ${traveler1Token}`)
      .send({ roomTypeId: 'room-tokyo-std', checkIn, checkOut, unitsRequested: 1 });

    const holdId = holdRes.body.data.id;

    // Attempt reservation with declined card
    const resRes = await request(app)
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${traveler1Token}`)
      .send({
        holdId,
        paymentDetails: { paymentMethod: 'CARD', cardToken: 'card_declined' }
      });

    expect(resRes.statusCode).toBe(402);
    expect(resRes.body.error.code).toBe('PAYMENT_FAILED');

    // Confirm no reservation was recorded in DB
    const bookings = inMemoryDb.reservations.filter(r => r.userId === '11111111-1111-1111-1111-111111111111');
    expect(bookings.length).toBe(0);

    // Confirm hold was released
    const holdRecord = inMemoryDb.inventoryHolds.find(h => h.id === holdId);
    expect(holdRecord.status).toBe('RELEASED');
  });
});

const request = require('supertest');
const app = require('../src/app');
const { inMemoryDb } = require('../src/db/connection');

describe('Assessment 02: Property Search & Availability API', () => {
  beforeEach(() => {
    inMemoryDb.reset();
  });

  test('GET /api/v1/properties lists all published properties', async () => {
    const res = await request(app).get('/api/v1/properties');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBeGreaterThan(0);
    expect(res.body.data[0].title).toBeDefined();
  });

  test('GET /api/v1/properties with destination filter returns matching properties', async () => {
    const res = await request(app).get('/api/v1/properties?destination=Paris');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].city).toBe('Paris');
  });

  test('GET /api/v1/properties/:id returns property with room options', async () => {
    const res = await request(app).get('/api/v1/properties/prop-paris-001');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.title).toContain('Paris');
    expect(res.body.data.rooms.length).toBeGreaterThan(0);
  });

  test('GET /api/v1/properties/:id/rooms/:roomId/availability checks date ranges', async () => {
    const today = new Date();
    const checkIn = today.toISOString().split('T')[0];
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 2);
    const checkOut = tomorrow.toISOString().split('T')[0];

    const res = await request(app).get(
      `/api/v1/properties/prop-paris-001/rooms/room-paris-deluxe/availability?checkIn=${checkIn}&checkOut=${checkOut}`
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.data.isAvailable).toBe(true);
    expect(res.body.data.totalNights).toBe(2);
  });
});

const request = require('supertest');
const app = require('../src/app');
const { inMemoryDb } = require('../src/db/connection');

describe('Assessment 04: Authentication & Security RBAC', () => {
  beforeEach(() => {
    inMemoryDb.reset();
  });

  test('POST /api/v1/auth/register creates a new traveler', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'newtraveler@example.com',
        password: 'SecurePassword123!',
        fullName: 'John Explorer'
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('newtraveler@example.com');
    expect(res.body.data.accessToken).toBeDefined();
  });

  test('POST /api/v1/auth/login succeeds with seeded credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'traveler@tripsphere.local',
        password: 'Password123!'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('TRAVELER');
    expect(res.body.data.accessToken).toBeDefined();
  });

  test('POST /api/v1/auth/login fails with wrong password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'traveler@tripsphere.local',
        password: 'WrongPassword'
      });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('GET /api/v1/admin/audit-logs blocks unauthorized traveler (RBAC 403)', async () => {
    // Login as traveler
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'traveler@tripsphere.local', password: 'Password123!' });

    const token = loginRes.body.data.accessToken;

    const res = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('GET /api/v1/admin/audit-logs allows platform admin', async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@tripsphere.local', password: 'Password123!' });

    const token = loginRes.body.data.accessToken;

    const res = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

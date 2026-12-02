import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../index.js';
import { prisma } from '../lib/prisma.js';

describe('Authentication & Route Protection', () => {
  const testEmail = `vitest.player.${Date.now()}@example.com`;
  const testPassword = 'Password123';
  let authCookie: string[] = [];

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await prisma.$disconnect();
  });

  it('rejects protected routes when logged out', async () => {
    const meRes = await request(app).get('/api/auth/me');
    expect(meRes.status).toBe(401);

    const gamesRes = await request(app).get('/api/games');
    expect(gamesRes.status).toBe(401);

    const venueRes = await request(app).get('/api/venue-portal/dashboard');
    expect(venueRes.status).toBe(401);
  });

  it('registers a new player, hashes password, and sets httpOnly cookie', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Vitest Player',
        email: testEmail,
        password: testPassword,
        role: 'PLAYER',
        college: 'IIT Delhi',
        area: 'Hauz Khas',
      });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(testEmail);
    expect(res.body.user.onboardingCompleted).toBe(false);
    expect(res.headers['set-cookie']).toBeDefined();
    expect(res.headers['set-cookie'][0]).toContain('HttpOnly');

    const dbUser = await prisma.user.findUnique({ where: { email: testEmail } });
    expect(dbUser).not.toBeNull();
    expect(dbUser!.passwordHash).not.toBe(testPassword);

    const rawCookies = res.headers['set-cookie'];
    authCookie = Array.isArray(rawCookies) ? rawCookies : rawCookies ? [rawCookies] : [];
  });

  it('prevents duplicate email registration gracefully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Duplicate User',
        email: testEmail,
        password: testPassword,
        role: 'PLAYER',
        area: 'Hauz Khas',
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('already exists');
  });

  it('keeps session on /api/auth/me and enforces player role against venue portal', async () => {
    const meRes = await request(app).get('/api/auth/me').set('Cookie', authCookie);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(testEmail);

    const venueRes = await request(app)
      .get('/api/venue-portal/dashboard')
      .set('Cookie', authCookie);
    expect(venueRes.status).toBe(403);
  });

  it('logs out cleanly and clears session', async () => {
    const logoutRes = await request(app).post('/api/auth/logout').set('Cookie', authCookie);
    expect(logoutRes.status).toBe(200);
    const clearedCookies = logoutRes.headers['set-cookie'];

    const meRes = await request(app).get('/api/auth/me').set('Cookie', clearedCookies);
    expect(meRes.status).toBe(401);
  });

  it('rejects wrong password and unknown email with generic error', async () => {
    const wrongPass = await request(app)
      .post('/api/auth/login')
      .send({ email: testEmail, password: 'WrongPassword1' });
    expect(wrongPass.status).toBe(401);
    expect(wrongPass.body.error).toBe('Invalid email or password');

    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'doesnotexist999@example.com', password: 'WrongPassword1' });
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body.error).toBe('Invalid email or password');
  });

  it('logs in with valid credentials and supports forgot/reset password flow', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: testEmail, password: testPassword, rememberMe: true });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe(testEmail);

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: testEmail });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.demoResetLink).toContain('/reset-password?token=');

    const token = forgotRes.body.demoResetLink.split('token=')[1];
    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'NewPassword9' });
    expect(resetRes.status).toBe(200);

    const reloginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: testEmail, password: 'NewPassword9' });
    expect(reloginRes.status).toBe(200);
  });
});

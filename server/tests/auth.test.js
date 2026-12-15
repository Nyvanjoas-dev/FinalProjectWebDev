import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { authHeader, cleanupFixture, createFixture, TEST_PASSWORD } from './helpers.js';

let fixture;
let registeredUser;
let registeredToken;
let app;
let sentEmail;

beforeAll(async () => {
  fixture = await createFixture(prisma);
  sentEmail = vi.fn(async () => ({ delivered: true }));
  app = createApp({ prisma, mailer: { sendPasswordResetEmail: sentEmail } });
});

afterAll(async () => {
  if (registeredUser) await prisma.user.delete({ where: { id: registeredUser.id } });
  await cleanupFixture(prisma, fixture);
  await prisma.$disconnect();
});

describe('authentication', () => {
  it('reports health with security and CORS headers', async () => {
    const response = await request(app).get('/api/health').set('Origin', process.env.CLIENT_URL).expect(200);
    expect(response.body).toEqual({ ok: true, status: 'healthy' });
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['access-control-allow-origin']).toBe(process.env.CLIENT_URL);
  });

  it('rejects malformed JSON with a client error', async () => {
    await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{').expect(400);
  });

  it('registers a buyer and returns a JWT', async () => {
    const response = await request(app).post('/api/auth/register').send({
      firstName: 'New Buyer',
      email: `new-${fixture.suffix}@emfbai.test`,
      password: TEST_PASSWORD,
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('BUYER');
    expect(response.body.data.token).toEqual(expect.any(String));
    registeredUser = response.body.data.user;
    registeredToken = response.body.data.token;
  });

  it('rejects duplicate registration', async () => {
    await request(app).post('/api/auth/register').send({
      firstName: 'New Buyer',
      email: `new-${fixture.suffix}@emfbai.test`,
      password: TEST_PASSWORD,
    }).expect(409);
  });

  it('validates registration input', async () => {
    await request(app).post('/api/auth/register').send({ firstName: 'A', email: 'bad', password: 'short' }).expect(422);
    await request(app).post('/api/auth/register').send({ firstName: 'Long Password', email: `long-${fixture.suffix}@emfbai.test`, password: 'a'.repeat(73) }).expect(422);
  });

  it('logs in with correct credentials and protects /me', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: fixture.buyer.email,
      password: TEST_PASSWORD,
    }).expect(200);

    const token = login.body.data.token;
    const me = await request(app).get('/api/auth/me').set(authHeader(token)).expect(200);
    expect(me.body.data.user.id).toBe(fixture.buyer.id);
    await request(app).get('/api/auth/me').expect(401);
  });

  it('rejects an incorrect password', async () => {
    await request(app).post('/api/auth/login').send({
      email: fixture.buyer.email,
      password: 'wrong-password',
    }).expect(401);
  });

  it('sends a reset link and allows a one-time password reset', async () => {
    await request(app).post('/api/auth/forgot-password').send({ email: registeredUser.email }).expect(200);
    expect(sentEmail).toHaveBeenCalledTimes(1);
    const resetUrl = new URL(sentEmail.mock.calls[0][0].resetUrl);
    const token = resetUrl.searchParams.get('token');
    expect(token).toHaveLength(64);

    await request(app).post('/api/auth/reset-password').send({ token, password: 'new-password-123' }).expect(200);
    await request(app).get('/api/auth/me').set(authHeader(registeredToken)).expect(401);
    await request(app).post('/api/auth/reset-password').send({ token, password: 'another-password-123' }).expect(400);
    await request(app).post('/api/auth/login').send({ email: registeredUser.email, password: TEST_PASSWORD }).expect(401);
    await request(app).post('/api/auth/login').send({ email: registeredUser.email, password: 'new-password-123' }).expect(200);
  });
});

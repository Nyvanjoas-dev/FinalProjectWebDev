import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { authHeader, cleanupFixture, createFixture, TEST_PASSWORD } from './helpers.js';

let fixture;
let registeredUser;
let app;

beforeAll(async () => {
  fixture = await createFixture(prisma);
  app = createApp({ prisma });
});

afterAll(async () => {
  if (registeredUser) await prisma.user.delete({ where: { id: registeredUser.id } });
  await cleanupFixture(prisma, fixture);
  await prisma.$disconnect();
});

describe('authentication', () => {
  it('reports health with security headers and rejects malformed JSON', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', process.env.CLIENT_URL)
      .expect(200);
    expect(response.body).toEqual({ ok: true, status: 'healthy' });
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['access-control-allow-origin']).toBe(process.env.CLIENT_URL);

    await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{')
      .expect(400);
  });

  it('registers a buyer with a subject-only JWT and validates input', async () => {
    const email = `new-${fixture.suffix}@emfbai.test`;
    const invalid = await request(app).post('/api/auth/register').send({
      firstName: 'A', email: 'bad', password: 'short',
    }).expect(422);
    expect(invalid.body.error).toBe('Validation failed.');

    const response = await request(app).post('/api/auth/register').send({
      firstName: 'New Buyer', email, password: TEST_PASSWORD,
    }).expect(201);
    registeredUser = response.body.data.user;
    expect(registeredUser).toMatchObject({ role: 'BUYER', disabled: false });
    expect(registeredUser.passwordHash).toBeUndefined();

    const payload = jwt.decode(response.body.data.token);
    expect(payload.sub).toBe(registeredUser.id);
    expect(payload.role).toBeUndefined();
    expect(payload.ver).toBeUndefined();

    await request(app).post('/api/auth/register').send({
      firstName: 'New Buyer', email, password: TEST_PASSWORD,
    }).expect(409);
  });

  it('logs in, protects /me and removes password-reset/logout routes', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: fixture.buyer.email, password: TEST_PASSWORD,
    }).expect(200);
    const token = login.body.data.token;
    const me = await request(app).get('/api/auth/me').set(authHeader(token)).expect(200);
    expect(me.body.data.user.id).toBe(fixture.buyer.id);

    await request(app).get('/api/auth/me').expect(401);
    await request(app).post('/api/auth/login').send({
      email: fixture.buyer.email, password: 'wrong-password',
    }).expect(401);
    await request(app).post('/api/auth/logout').set(authHeader(token)).expect(404);
    await request(app).post('/api/auth/forgot-password').send({ email: fixture.buyer.email }).expect(404);
    await request(app).post('/api/auth/reset-password').send({ token: 'x', password: TEST_PASSWORD }).expect(404);
  });

  it('refuses disabled accounts immediately, including older JWTs', async () => {
    const token = (await request(app).post('/api/auth/login').send({
      email: fixture.buyer.email, password: TEST_PASSWORD,
    })).body.data.token;
    await request(app).get('/api/auth/me').set(authHeader(token)).expect(200);

    await request(app)
      .patch(`/api/admin/users/${fixture.buyer.id}/status`)
      .set(authHeader((await request(app).post('/api/auth/login').send({
        email: fixture.admin.email, password: TEST_PASSWORD,
      })).body.data.token))
      .send({ disabled: true })
      .expect(200);

    await request(app).get('/api/auth/me').set(authHeader(token)).expect(403);
    await request(app).post('/api/auth/login').send({
      email: fixture.buyer.email, password: TEST_PASSWORD,
    }).expect(403);

    const adminToken = (await request(app).post('/api/auth/login').send({
      email: fixture.admin.email, password: TEST_PASSWORD,
    })).body.data.token;
    await request(app)
      .patch(`/api/admin/users/${fixture.buyer.id}/status`)
      .set(authHeader(adminToken))
      .send({ disabled: false })
      .expect(200);
    await request(app).get('/api/auth/me').set(authHeader(token)).expect(200);
  });

  it('reloads the current role from the database for an existing JWT', async () => {
    const token = (await request(app).post('/api/auth/login').send({
      email: fixture.buyer.email, password: TEST_PASSWORD,
    })).body.data.token;
    await request(app).get('/api/seller/items').set(authHeader(token)).expect(403);

    try {
      await prisma.user.update({ where: { id: fixture.buyer.id }, data: { role: 'SELLER' } });
      await request(app).get('/api/seller/items').set(authHeader(token)).expect(200);
      const me = await request(app).get('/api/auth/me').set(authHeader(token)).expect(200);
      expect(me.body.data.user.role).toBe('SELLER');
    } finally {
      await prisma.user.update({ where: { id: fixture.buyer.id }, data: { role: 'BUYER' } });
    }
  });
});

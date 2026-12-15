import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { CATEGORY_IDS } from '../src/data/categories.js';
import { prisma } from '../src/lib/prisma.js';
import routes from '../src/routes/index.js';
import { authHeader, cleanupFixture, createFixture, itemPayload, TEST_PASSWORD } from './helpers.js';

let fixture;
let app;
let buyerToken;
let buyer2Token;
let sellerToken;
let adminToken;

async function login(email) {
  const response = await request(app).post('/api/auth/login').send({ email, password: TEST_PASSWORD }).expect(200);
  return response.body.data.token;
}

beforeAll(async () => {
  fixture = await createFixture(prisma);
  app = createApp({ prisma });
  [buyerToken, buyer2Token, sellerToken, adminToken] = await Promise.all([
    login(fixture.buyer.email),
    login(fixture.buyer2.email),
    login(fixture.seller.email),
    login(fixture.admin.email),
  ]);
});

afterAll(async () => {
  await cleanupFixture(prisma, fixture);
  await prisma.$disconnect();
});

describe('simplified marketplace API', () => {
  it('exposes exactly the 24 approved routes and validates static categories', async () => {
    const actual = routes.stack.filter((layer) => layer.route).map((layer) => ({
      method: Object.keys(layer.route.methods)[0].toUpperCase(),
      path: layer.route.path,
    }));
    expect(actual).toEqual([
      { method: 'GET', path: '/health' },
      { method: 'POST', path: '/auth/register' },
      { method: 'POST', path: '/auth/login' },
      { method: 'GET', path: '/auth/me' },
      { method: 'GET', path: '/items' },
      { method: 'GET', path: '/items/:id' },
      { method: 'GET', path: '/conversations' },
      { method: 'POST', path: '/conversations' },
      { method: 'GET', path: '/conversations/:id' },
      { method: 'POST', path: '/conversations/:id/messages' },
      { method: 'POST', path: '/offers' },
      { method: 'POST', path: '/offers/:id/respond' },
      { method: 'GET', path: '/seller/items' },
      { method: 'POST', path: '/seller/items' },
      { method: 'PATCH', path: '/seller/items/:id' },
      { method: 'PATCH', path: '/seller/items/:id/status' },
      { method: 'GET', path: '/seller-application/me' },
      { method: 'POST', path: '/seller-applications' },
      { method: 'GET', path: '/admin/users' },
      { method: 'PATCH', path: '/admin/users/:id/status' },
      { method: 'GET', path: '/admin/items' },
      { method: 'PATCH', path: '/admin/items/:id/status' },
      { method: 'GET', path: '/admin/seller-applications' },
      { method: 'POST', path: '/admin/seller-applications/:id/review' },
    ]);
    expect(CATEGORY_IDS).toEqual([
      'cat-literature', 'cat-technology', 'cat-services', 'cat-furniture', 'cat-others',
    ]);

    const filtered = await request(app).get('/api/items?category=cat-technology').expect(200);
    expect(filtered.body.data.items.some((item) => item.id === fixture.item.id)).toBe(true);
    await request(app).get('/api/items?category=unknown-category').expect(422);
    await request(app).post('/api/seller/items').set(authHeader(sellerToken))
      .send(itemPayload({ categoryId: 'dynamic-category' })).expect(422);
    await request(app).get('/api/categories').expect(404);
  });

  it('manages seller items and separates seller availability from admin moderation', async () => {
    const payload = itemPayload({ title: 'Item lifecycle test' });
    const created = await request(app).post('/api/seller/items').set(authHeader(sellerToken)).send(payload).expect(201);
    const itemId = created.body.data.item.id;
    expect(created.body.data.item).toMatchObject({ status: 'ACTIVE', adminDisabled: false });
    expect(created.body.data.item.seller.email).toBeUndefined();

    await request(app).patch(`/api/seller/items/${itemId}`).set(authHeader(sellerToken))
      .send({ ...payload, title: 'Updated lifecycle item' }).expect(200);
    await request(app).patch(`/api/seller/items/${itemId}/status`).set(authHeader(sellerToken))
      .send({ status: 'UNAVAILABLE' }).expect(200);
    await request(app).get(`/api/items/${itemId}`).expect(404);
    await request(app).patch(`/api/seller/items/${itemId}/status`).set(authHeader(sellerToken))
      .send({ status: 'ACTIVE' }).expect(200);
    await request(app).patch(`/api/seller/items/${itemId}/status`).set(authHeader(sellerToken))
      .send({ status: 'UNAVAILABLE' }).expect(200);

    await request(app).patch(`/api/admin/items/${itemId}/status`).set(authHeader(adminToken))
      .send({ adminDisabled: true }).expect(200);
    const publicList = await request(app).get('/api/items').expect(200);
    expect(publicList.body.data.items.some((item) => item.id === itemId)).toBe(false);
    await request(app).get(`/api/items/${itemId}`).expect(404);
    await request(app).patch(`/api/seller/items/${itemId}/status`).set(authHeader(sellerToken))
      .send({ status: 'ACTIVE' }).expect(409);
    await request(app).patch(`/api/seller/items/${itemId}`).set(authHeader(sellerToken))
      .send({ ...payload, title: 'Forbidden moderated edit' }).expect(409);

    const sellerItems = await request(app).get('/api/seller/items').set(authHeader(sellerToken)).expect(200);
    expect(sellerItems.body.data.items.some((item) => item.id === itemId)).toBe(true);
    const adminItems = await request(app).get('/api/admin/items').set(authHeader(adminToken)).expect(200);
    expect(adminItems.body.data.items.some((item) => item.id === itemId)).toBe(true);
    await request(app).get(`/api/items/${itemId}`).set(authHeader(adminToken)).expect(200);

    await request(app).patch(`/api/admin/items/${itemId}/status`).set(authHeader(adminToken))
      .send({ adminDisabled: false }).expect(200);
    await request(app).patch(`/api/seller/items/${itemId}/status`).set(authHeader(sellerToken))
      .send({ status: 'ACTIVE' }).expect(200);
    await request(app).get(`/api/items/${itemId}`).expect(200);
    await request(app).delete(`/api/seller/items/${itemId}`).set(authHeader(sellerToken)).expect(404);
  });

  it('keeps one conversation per item and buyer and marks messages read on GET', async () => {
    const created = await request(app).post('/api/conversations').set(authHeader(buyerToken))
      .send({ itemId: fixture.item.id }).expect(201);
    const conversationId = created.body.data.conversationId;
    const duplicate = await request(app).post('/api/conversations').set(authHeader(buyerToken))
      .send({ itemId: fixture.item.id }).expect(200);
    expect(duplicate.body.data.conversationId).toBe(conversationId);

    await request(app).get(`/api/conversations/${conversationId}`).set(authHeader(buyer2Token)).expect(403);
    await request(app).get(`/api/conversations/${conversationId}`).set(authHeader(adminToken)).expect(403);
    const sent = await request(app).post(`/api/conversations/${conversationId}/messages`)
      .set(authHeader(buyerToken)).send({ text: 'Is this still available?' }).expect(201);
    expect(sent.body.data.message.readBy).toEqual([fixture.buyer.id]);
    await request(app).post(`/api/conversations/${conversationId}/messages`)
      .set(authHeader(buyerToken)).send({ text: '' }).expect(422);

    const sellerList = await request(app).get('/api/conversations').set(authHeader(sellerToken)).expect(200);
    expect(sellerList.body.data.conversations.find((entry) => entry.id === conversationId).unreadCount).toBe(1);
    const detail = await request(app).get(`/api/conversations/${conversationId}`).set(authHeader(sellerToken)).expect(200);
    expect(detail.body.data.conversation.unreadCount).toBe(0);
    expect(detail.body.data.messages[0].readBy).toContain(fixture.seller.id);
    expect(detail.body.data.transactions).toBeUndefined();

    const afterRead = await request(app).get('/api/conversations').set(authHeader(sellerToken)).expect(200);
    expect(afterRead.body.data.conversations.find((entry) => entry.id === conversationId).unreadCount).toBe(0);
  });

  it('allows only buyers to create offers and enforces the pending-offer invariant', async () => {
    await request(app).post('/api/offers').set(authHeader(sellerToken))
      .send({ itemId: fixture.item.id, amount: 45 }).expect(403);
    await request(app).post('/api/offers').set(authHeader(adminToken))
      .send({ itemId: fixture.item.id, amount: 45 }).expect(403);

    const created = await request(app).post('/api/offers').set(authHeader(buyerToken))
      .send({ itemId: fixture.item.id, amount: 45, message: 'Would 45 work?' }).expect(201);
    expect(created.body.data.offer).toMatchObject({ status: 'PENDING', amount: 45 });
    expect(created.body.data.offer.itemId).toBeUndefined();
    expect(created.body.data.offer.buyerId).toBeUndefined();
    expect(created.body.data.offer.sellerId).toBeUndefined();
    expect(created.body.data.offer.createdBy).toBeUndefined();
    await request(app).post('/api/offers').set(authHeader(buyerToken))
      .send({ itemId: fixture.item.id, amount: 46 }).expect(409);
    await request(app).post('/api/offers').set(authHeader(buyerToken))
      .send({ itemId: fixture.item.id, amount: 0 }).expect(422);

    const unavailable = await prisma.item.create({
      data: {
        title: 'Unavailable offer target', type: 'OBJECT', categoryId: 'cat-others', sellerId: fixture.seller.id,
        price: 20, priceType: 'FIXED', condition: 'USED', status: 'UNAVAILABLE',
      },
    });
    await request(app).post('/api/offers').set(authHeader(buyer2Token))
      .send({ itemId: unavailable.id, amount: 18 }).expect(409);

    const moderated = await prisma.item.create({
      data: {
        title: 'Moderated offer target', type: 'OBJECT', categoryId: 'cat-others', sellerId: fixture.seller.id,
        price: 20, priceType: 'FIXED', condition: 'USED', status: 'ACTIVE', adminDisabled: true,
      },
    });
    await request(app).post('/api/offers').set(authHeader(buyer2Token))
      .send({ itemId: moderated.id, amount: 18 }).expect(409);
  });

  it('lets only the seller reject a pending offer and then allows a new offer', async () => {
    const item = await prisma.item.create({
      data: {
        title: 'Offer rejection target', type: 'OBJECT', categoryId: 'cat-furniture', sellerId: fixture.seller.id,
        price: 80, priceType: 'FIXED', condition: 'NEW', status: 'ACTIVE',
      },
    });
    const offer = await request(app).post('/api/offers').set(authHeader(buyerToken))
      .send({ itemId: item.id, amount: 70 }).expect(201);
    const offerId = offer.body.data.offer.id;

    await request(app).post(`/api/offers/${offerId}/respond`).set(authHeader(buyerToken))
      .send({ action: 'REJECT' }).expect(403);
    await request(app).post(`/api/offers/${offerId}/respond`).set(authHeader(buyer2Token))
      .send({ action: 'REJECT' }).expect(403);
    const rejected = await request(app).post(`/api/offers/${offerId}/respond`).set(authHeader(sellerToken))
      .send({ action: 'REJECT' }).expect(200);
    expect(rejected.body.data.offer.status).toBe('REJECTED');
    await request(app).post(`/api/offers/${offerId}/respond`).set(authHeader(sellerToken))
      .send({ action: 'REJECT' }).expect(409);
    await request(app).post(`/api/offers/${offerId}/respond`).set(authHeader(sellerToken))
      .send({ action: 'COUNTER', amount: 75 }).expect(422);

    await request(app).post('/api/offers').set(authHeader(buyerToken))
      .send({ itemId: item.id, amount: 72 }).expect(201);
  });

  it('accepts one offer atomically, sells the item and rejects other pending offers', async () => {
    const item = await prisma.item.create({
      data: {
        title: 'Offer acceptance target', type: 'OBJECT', categoryId: 'cat-literature', sellerId: fixture.seller.id,
        price: 100, priceType: 'FIXED', condition: 'USED', status: 'ACTIVE',
      },
    });
    const first = await request(app).post('/api/offers').set(authHeader(buyerToken))
      .send({ itemId: item.id, amount: 90 }).expect(201);
    const second = await request(app).post('/api/offers').set(authHeader(buyer2Token))
      .send({ itemId: item.id, amount: 95 }).expect(201);

    const accepted = await request(app).post(`/api/offers/${first.body.data.offer.id}/respond`)
      .set(authHeader(sellerToken)).send({ action: 'ACCEPT' }).expect(200);
    expect(accepted.body.data.offer.status).toBe('ACCEPTED');
    expect(accepted.body.data.transaction).toBeUndefined();
    expect((await prisma.item.findUnique({ where: { id: item.id } })).status).toBe('SOLD');
    expect((await prisma.offer.findUnique({ where: { id: second.body.data.offer.id } })).status).toBe('REJECTED');

    await request(app).post('/api/offers').set(authHeader(buyer2Token))
      .send({ itemId: item.id, amount: 99 }).expect(409);
    await request(app).get(`/api/items/${item.id}`).expect(404);
    await request(app).get(`/api/items/${item.id}`).set(authHeader(adminToken)).expect(200);
    await request(app).patch(`/api/seller/items/${item.id}/status`).set(authHeader(sellerToken))
      .send({ status: 'ACTIVE' }).expect(409);
  });

  it('serializes competing acceptances so only one can succeed', async () => {
    const item = await prisma.item.create({
      data: {
        title: 'Concurrent offer target', type: 'OBJECT', categoryId: 'cat-others', sellerId: fixture.seller.id,
        price: 60, priceType: 'FIXED', condition: 'NEW', status: 'ACTIVE',
      },
    });
    const first = await request(app).post('/api/offers').set(authHeader(buyerToken))
      .send({ itemId: item.id, amount: 55 }).expect(201);
    const second = await request(app).post('/api/offers').set(authHeader(buyer2Token))
      .send({ itemId: item.id, amount: 58 }).expect(201);

    const responses = await Promise.all([
      request(app).post(`/api/offers/${first.body.data.offer.id}/respond`)
        .set(authHeader(sellerToken)).send({ action: 'ACCEPT' }),
      request(app).post(`/api/offers/${second.body.data.offer.id}/respond`)
        .set(authHeader(sellerToken)).send({ action: 'ACCEPT' }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(await prisma.offer.count({ where: { conversation: { itemId: item.id }, status: 'ACCEPTED' } })).toBe(1);
    expect(await prisma.offer.count({ where: { conversation: { itemId: item.id }, status: 'REJECTED' } })).toBe(1);
    expect((await prisma.item.findUnique({ where: { id: item.id } })).status).toBe('SOLD');
  });

  it('handles seller applications and simple user administration', async () => {
    const applicationPayload = {
      lastName: 'Verified', identityNumber: 'NID-TEST-123', city: 'Beirut', neighborhood: 'Hamra',
    };
    const submitted = await request(app).post('/api/seller-applications').set(authHeader(buyerToken))
      .send(applicationPayload).expect(201);
    const applicationId = submitted.body.data.application.id;
    await request(app).post('/api/seller-applications').set(authHeader(buyerToken))
      .send(applicationPayload).expect(409);
    const mine = await request(app).get('/api/seller-application/me').set(authHeader(buyerToken)).expect(200);
    expect(mine.body.data.application.id).toBe(applicationId);

    const applications = await request(app).get('/api/admin/seller-applications').set(authHeader(adminToken)).expect(200);
    expect(applications.body.data.applications.some((entry) => entry.id === applicationId)).toBe(true);
    await request(app).post(`/api/admin/seller-applications/${applicationId}/review`).set(authHeader(adminToken))
      .send({ decision: 'APPROVED', note: 'Verified.' }).expect(200);
    const promoted = await request(app).get('/api/auth/me').set(authHeader(buyerToken)).expect(200);
    expect(promoted.body.data.user.role).toBe('SELLER');
    await request(app).get('/api/seller/items').set(authHeader(buyerToken)).expect(200);

    await request(app).post('/api/seller-applications').set(authHeader(buyer2Token))
      .send(applicationPayload).expect(201);
    const pending = await prisma.sellerApplication.findUnique({ where: { userId: fixture.buyer2.id } });
    await request(app).patch(`/api/admin/users/${fixture.buyer2.id}/status`).set(authHeader(adminToken))
      .send({ disabled: true }).expect(200);
    await request(app).post(`/api/admin/seller-applications/${pending.id}/review`).set(authHeader(adminToken))
      .send({ decision: 'APPROVED' }).expect(409);
    await request(app).patch(`/api/admin/users/${fixture.buyer2.id}/status`).set(authHeader(adminToken))
      .send({ disabled: false }).expect(200);
    await request(app).post(`/api/admin/seller-applications/${pending.id}/review`).set(authHeader(adminToken))
      .send({ decision: 'REJECTED', note: 'Needs more information.' }).expect(200);
    const resubmitted = await request(app).post('/api/seller-applications').set(authHeader(buyer2Token))
      .send(applicationPayload).expect(200);
    expect(resubmitted.body.data.resubmitted).toBe(true);

    const users = await request(app).get('/api/admin/users').set(authHeader(adminToken)).expect(200);
    expect(users.body.data.users.find((user) => user.id === fixture.buyer2.id).disabled).toBe(false);
    await request(app).patch(`/api/admin/users/${fixture.admin.id}/status`).set(authHeader(adminToken))
      .send({ disabled: true }).expect(403);
  });
});

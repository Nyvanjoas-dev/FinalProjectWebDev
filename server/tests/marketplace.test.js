import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { authHeader, cleanupFixture, createFixture, TEST_PASSWORD } from './helpers.js';

let fixture;
let app;
let buyerToken;
let sellerToken;
let adminToken;
let createdItemId;
let transactionId;

beforeAll(async () => {
  fixture = await createFixture(prisma);
  app = createApp({ prisma, mailer: { sendPasswordResetEmail: async () => ({ delivered: true }) } });
  buyerToken = (await request(app).post('/api/auth/login').send({ email: fixture.buyer.email, password: TEST_PASSWORD })).body.data.token;
  sellerToken = (await request(app).post('/api/auth/login').send({ email: fixture.seller.email, password: TEST_PASSWORD })).body.data.token;
  adminToken = (await request(app).post('/api/auth/login').send({ email: fixture.admin.email, password: TEST_PASSWORD })).body.data.token;
});

afterAll(async () => {
  await cleanupFixture(prisma, fixture);
  await prisma.$disconnect();
});

describe('marketplace API', () => {
  it('lists public items and categories', async () => {
    const items = await request(app).get('/api/items').expect(200);
    expect(items.body.data.items.some((item) => item.id === fixture.item.id)).toBe(true);
    expect(items.body.data.items.find((item) => item.id === fixture.item.id).seller.email).toBeUndefined();
    const categories = await request(app).get('/api/categories').expect(200);
    expect(categories.body.data.categories.some((category) => category.id === fixture.category.id)).toBe(true);
    const filtered = await request(app).get(`/api/items?category=${fixture.category.slug}&type=OBJECT&minPrice=1&maxPrice=1000`).expect(200);
    expect(filtered.body.data.items.some((item) => item.id === fixture.item.id)).toBe(true);
  });

  it('enforces seller and admin permissions', async () => {
    await request(app).post('/api/seller/items').send({}).expect(401);
    await request(app).post('/api/seller/items').set(authHeader(buyerToken)).send({}).expect(403);
    await request(app).get('/api/admin/stats').set(authHeader(buyerToken)).expect(403);
    await request(app).post('/api/conversations').set(authHeader(adminToken)).send({ itemId: fixture.item.id }).expect(403);
  });

  it('creates, updates and moderates an item', async () => {
    const payload = {
      title: 'Created by integration test',
      description: '',
      type: 'OBJECT',
      categoryId: fixture.category.id,
      price: 75,
      priceType: 'FIXED',
      condition: 'NEW',
    };
    const created = await request(app).post('/api/seller/items').set(authHeader(sellerToken)).send(payload).expect(201);
    createdItemId = created.body.data.item.id;
    expect(created.body.data.item.status).toBe('ACTIVE');

    await request(app).patch(`/api/seller/items/${createdItemId}`).set(authHeader(sellerToken)).send({ ...payload, title: 'Updated by integration test' }).expect(200);
    await request(app).patch(`/api/seller/items/${createdItemId}/status`).set(authHeader(sellerToken)).send({ status: 'UNAVAILABLE' }).expect(200);
    await request(app).get(`/api/items/${createdItemId}`).expect(404);
    await request(app).get(`/api/items/${createdItemId}`).set(authHeader(sellerToken)).expect(200);
    await request(app).patch(`/api/admin/items/${createdItemId}/status`).set(authHeader(adminToken)).send({ status: 'ACTIVE' }).expect(409);
  });

  it('restores a moderated item through administration', async () => {
    await request(app).patch(`/api/admin/items/${createdItemId}/status`).set(authHeader(adminToken)).send({ status: 'UNAVAILABLE' }).expect(200);
    await request(app).patch(`/api/admin/items/${createdItemId}/status`).set(authHeader(adminToken)).send({ status: 'ACTIVE' }).expect(200);
    await request(app).get(`/api/items/${createdItemId}`).expect(200);
  });

  it('supports conversations, messages and read state', async () => {
    const conversation = await request(app).post('/api/conversations').set(authHeader(buyerToken)).send({ itemId: fixture.item.id }).expect(201);
    const id = conversation.body.data.conversationId;
    await request(app).post(`/api/conversations/${id}/messages`).set(authHeader(buyerToken)).send({ text: 'Is this still available?' }).expect(201);

    const sellerConversations = await request(app).get('/api/conversations').set(authHeader(sellerToken)).expect(200);
    const thread = sellerConversations.body.data.conversations.find((entry) => entry.id === id);
    expect(thread.unreadCount).toBe(1);

    const detail = await request(app).get(`/api/conversations/${id}`).set(authHeader(sellerToken)).expect(200);
    expect(detail.body.data.conversation.unreadCount).toBe(1);
    expect(typeof detail.body.data.conversation.item.price).toBe('number');
    await request(app).post(`/api/conversations/${id}/read`).set(authHeader(sellerToken)).expect(200);
    const afterRead = await request(app).get('/api/conversations').set(authHeader(sellerToken)).expect(200);
    expect(afterRead.body.data.conversations.find((entry) => entry.id === id).unreadCount).toBe(0);
  });

  it('accepts an offer, completes the exchange and records a review', async () => {
    const offer = await request(app).post('/api/offers').set(authHeader(buyerToken)).send({ itemId: fixture.item.id, amount: 45, message: 'Would 45 work?' }).expect(201);
    const accepted = await request(app).post(`/api/offers/${offer.body.data.offer.id}/respond`).set(authHeader(sellerToken)).send({ action: 'ACCEPT' }).expect(200);
    transactionId = accepted.body.data.transaction.id;
    expect(accepted.body.data.transaction.status).toBe('AGREED');

    await request(app).post(`/api/transactions/${transactionId}/complete`).set(authHeader(sellerToken)).expect(200);
    const item = await request(app).get(`/api/items/${fixture.item.id}`).expect(200);
    expect(item.body.data.item.status).toBe('SOLD');

    await request(app).post('/api/reviews').set(authHeader(buyerToken)).send({ transactionId, rating: 5, comment: 'Great exchange, thank you.' }).expect(201);
    await request(app).post('/api/reviews').set(authHeader(buyerToken)).send({ transactionId, rating: 5, comment: 'Duplicate review.' }).expect(409);
    const reviews = await request(app).get(`/api/users/${fixture.seller.id}/reviews`).expect(200);
    expect(reviews.body.data.summary.count).toBe(1);
    const profile = await request(app).get(`/api/users/${fixture.seller.id}`).expect(200);
    expect(profile.body.data.user.email).toBeUndefined();
    expect(profile.body.data.summary.count).toBe(1);
  });

  it('handles seller applications and administration', async () => {
    await request(app).post('/api/seller-applications').set(authHeader(buyerToken)).send({
      lastName: 'Verified',
      identityNumber: 'NID-TEST-123',
      city: 'Beirut',
      neighborhood: 'Hamra',
    }).expect(201);

    const applications = await request(app).get('/api/admin/seller-applications').set(authHeader(adminToken)).expect(200);
    const application = applications.body.data.applications.find((entry) => entry.user.id === fixture.buyer.id);
    await request(app).post(`/api/admin/seller-applications/${application.id}/review`).set(authHeader(adminToken)).send({ decision: 'APPROVED', note: 'Verified.' }).expect(200);

    const me = await request(app).get('/api/auth/me').set(authHeader(buyerToken)).expect(200);
    expect(me.body.data.user.role).toBe('SELLER');
  });

  it('resolves reports and prevents sellers from undoing moderation', async () => {
    const report = await request(app).post('/api/reports').set(authHeader(buyerToken)).send({
      targetType: 'ITEM',
      targetId: createdItemId,
      reason: 'Prohibited item',
      details: 'This item was reported by the integration test.',
    }).expect(201);

    await request(app).post(`/api/admin/reports/${report.body.data.report.id}/resolve`).set(authHeader(adminToken)).send({ action: 'REMOVE_ITEM' }).expect(200);
    await request(app).patch(`/api/seller/items/${createdItemId}/status`).set(authHeader(sellerToken)).send({ status: 'ACTIVE' }).expect(409);
    await request(app).patch(`/api/seller/items/${createdItemId}`).set(authHeader(sellerToken)).send({
      title: 'Moderated item edit',
      description: '',
      type: 'OBJECT',
      categoryId: fixture.category.id,
      price: 75,
      priceType: 'FIXED',
      condition: 'NEW',
    }).expect(409);
    await request(app).get(`/api/items/${createdItemId}`).expect(404);
  });

  it('hides items from suspended sellers publicly while keeping them visible to admins', async () => {
    const created = await request(app).post('/api/seller/items').set(authHeader(sellerToken)).send({
      title: 'Suspended seller item',
      description: '',
      type: 'OBJECT',
      categoryId: fixture.category.id,
      price: 25,
      priceType: 'FIXED',
      condition: 'USED',
    }).expect(201);
    const itemId = created.body.data.item.id;

    await request(app).patch(`/api/admin/users/${fixture.seller.id}/status`).set(authHeader(adminToken)).send({ status: 'SUSPENDED' }).expect(200);
    await request(app).get(`/api/items/${itemId}`).expect(404);
    await request(app).get(`/api/items/${itemId}`).set(authHeader(adminToken)).expect(200);
    const publicItems = await request(app).get('/api/items?q=Suspended%20seller%20item').expect(200);
    expect(publicItems.body.data.items.some((item) => item.id === itemId)).toBe(false);
    await request(app).patch(`/api/admin/users/${fixture.seller.id}/status`).set(authHeader(adminToken)).send({ status: 'ACTIVE' }).expect(200);
  });

  it('handles support requests and admin statistics', async () => {
    const support = await request(app).post('/api/support').set(authHeader(buyerToken)).send({
      subject: 'Test support request',
      category: 'Technical problem',
      message: 'This is a support request created by the integration tests.',
    }).expect(201);
    await request(app).post(`/api/admin/support/${support.body.data.message.id}/reply`).set(authHeader(adminToken)).send({ reply: 'This issue has been reviewed.' }).expect(200);
    await request(app).post(`/api/admin/support/${support.body.data.message.id}/close`).set(authHeader(adminToken)).expect(200);
    await request(app).get('/api/admin/stats').set(authHeader(adminToken)).expect(200);
  });
});

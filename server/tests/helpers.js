import { randomUUID } from 'node:crypto';
import { hashPassword } from '../src/lib/password.js';

export const TEST_PASSWORD = 'test-password-123';

export function itemPayload(overrides = {}) {
  return {
    title: 'Test marketplace item',
    description: 'An item created by the integration tests.',
    type: 'OBJECT',
    categoryId: 'cat-technology',
    price: 50,
    priceType: 'FIXED',
    condition: 'USED',
    ...overrides,
  };
}

export async function createFixture(prisma) {
  const suffix = randomUUID();
  const passwordHash = await hashPassword(TEST_PASSWORD);

  const [buyer, buyer2, seller, admin] = await Promise.all([
    prisma.user.create({
      data: { firstName: 'Test Buyer', email: `buyer-${suffix}@emfbai.test`, passwordHash, role: 'BUYER' },
    }),
    prisma.user.create({
      data: { firstName: 'Second Buyer', email: `buyer2-${suffix}@emfbai.test`, passwordHash, role: 'BUYER' },
    }),
    prisma.user.create({
      data: { firstName: 'Test Seller', email: `seller-${suffix}@emfbai.test`, passwordHash, role: 'SELLER' },
    }),
    prisma.user.create({
      data: { firstName: 'Test Admin', email: `admin-${suffix}@emfbai.test`, passwordHash, role: 'ADMIN' },
    }),
  ]);

  const item = await prisma.item.create({
    data: {
      title: `Test Item ${suffix}`,
      description: 'An item created by the integration tests.',
      type: 'OBJECT',
      categoryId: 'cat-technology',
      sellerId: seller.id,
      price: 50,
      priceType: 'FIXED',
      condition: 'USED',
      status: 'ACTIVE',
      adminDisabled: false,
    },
  });

  return { suffix, buyer, buyer2, seller, admin, item };
}

export async function cleanupFixture(prisma, fixture) {
  if (!fixture) return;
  const userIds = [fixture.buyer.id, fixture.buyer2.id, fixture.seller.id, fixture.admin.id];
  const conversations = await prisma.conversation.findMany({
    where: { OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }] },
    select: { id: true },
  });
  const conversationIds = conversations.map((conversation) => conversation.id);

  if (conversationIds.length) {
    await prisma.offer.deleteMany({ where: { conversationId: { in: conversationIds } } });
    await prisma.message.deleteMany({ where: { conversationId: { in: conversationIds } } });
    await prisma.conversation.deleteMany({ where: { id: { in: conversationIds } } });
  }
  await prisma.message.deleteMany({ where: { senderId: { in: userIds } } });
  await prisma.item.deleteMany({ where: { sellerId: fixture.seller.id } });
  await prisma.sellerApplication.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
}

export function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

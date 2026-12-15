import { randomUUID } from 'node:crypto';
import { hashPassword } from '../src/lib/password.js';

export const TEST_PASSWORD = 'test-password-123';

export async function createFixture(prisma) {
  const suffix = randomUUID();
  const passwordHash = await hashPassword(TEST_PASSWORD);
  const category = await prisma.category.create({
    data: { name: `Test Category ${suffix}`, slug: `test-category-${suffix}`, appliesTo: 'BOTH' },
  });

  const [buyer, seller, admin] = await Promise.all([
    prisma.user.create({
      data: { firstName: 'Test Buyer', email: `buyer-${suffix}@emfbai.test`, passwordHash, role: 'BUYER' },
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
      categoryId: category.id,
      sellerId: seller.id,
      price: 50,
      priceType: 'FIXED',
      condition: 'USED',
      status: 'ACTIVE',
    },
  });

  return { suffix, category, buyer, seller, admin, item };
}

export async function cleanupFixture(prisma, fixture) {
  if (!fixture) return;
  const userIds = [fixture.buyer.id, fixture.seller.id, fixture.admin.id];
  const itemIds = [fixture.item.id];
  const conversations = await prisma.conversation.findMany({
    where: { OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }, { itemId: { in: itemIds } }] },
    select: { id: true },
  });
  const conversationIds = conversations.map((conversation) => conversation.id);
  const transactions = await prisma.transaction.findMany({
    where: { OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }, { itemId: { in: itemIds } }] },
    select: { id: true },
  });
  const transactionIds = transactions.map((transaction) => transaction.id);

  await prisma.report.deleteMany({
    where: {
      OR: [
        { reporterId: { in: userIds } },
        { resolvedBy: fixture.admin.id },
        { targetId: { in: [...itemIds, ...transactionIds, ...userIds] } },
      ],
    },
  });
  await prisma.supportMessage.deleteMany({
    where: { OR: [{ userId: { in: userIds } }, { repliedBy: fixture.admin.id }] },
  });
  await prisma.review.deleteMany({
    where: {
      OR: [
        { reviewerId: { in: userIds } },
        { reviewedUserId: { in: userIds } },
        { transactionId: { in: transactionIds } },
      ],
    },
  });
  await prisma.transaction.deleteMany({
    where: { OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }, { itemId: { in: itemIds } }] },
  });
  await prisma.offer.deleteMany({
    where: { OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }, { itemId: { in: itemIds } }] },
  });
  await prisma.message.deleteMany({
    where: { OR: [{ senderId: { in: userIds } }, { conversationId: { in: conversationIds } }] },
  });
  await prisma.conversation.deleteMany({
    where: { OR: [{ buyerId: { in: userIds } }, { sellerId: { in: userIds } }, { itemId: { in: itemIds } }] },
  });
  await prisma.item.deleteMany({ where: { sellerId: fixture.seller.id } });
  await prisma.sellerApplication.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.passwordResetToken.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.category.delete({ where: { id: fixture.category.id } });
}

export function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

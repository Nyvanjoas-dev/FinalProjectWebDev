import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../src/config/env.js';
import { CATEGORY_IDS } from '../src/data/categories.js';
import { createInitialData } from '../../src/data/initialData.js';
import { hashPassword } from '../src/lib/password.js';

const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function clearDatabase(tx) {
  await tx.offer.deleteMany();
  await tx.message.deleteMany();
  await tx.conversation.deleteMany();
  await tx.item.deleteMany();
  await tx.sellerApplication.deleteMany();
  await tx.user.deleteMany();
}

async function seed() {
  const data = createInitialData();
  const passwordHash = await hashPassword('emfbai123');
  const users = data.users || [];
  const applications = data.sellerApplications || [];
  const items = data.items || [];
  const conversations = data.conversations || [];
  const messages = data.messages || [];
  const offers = data.offers || [];

  if (env.NODE_ENV === 'production' && process.env.ALLOW_DESTRUCTIVE_SEED !== 'true') {
    throw new Error('Destructive seeding is disabled in production. Set ALLOW_DESTRUCTIVE_SEED=true to continue.');
  }

  for (const item of items) {
    if (!CATEGORY_IDS.includes(item.categoryId)) {
      throw new Error(`Item ${item.id} uses an unknown static category: ${item.categoryId}`);
    }
  }

  const conversationIds = new Set(conversations.map((conversation) => conversation.id));
  const pendingConversations = new Set();
  for (const offer of offers) {
    if (!conversationIds.has(offer.conversationId)) {
      throw new Error(`Offer ${offer.id} references an unknown conversation.`);
    }
    if (!['PENDING', 'ACCEPTED', 'REJECTED'].includes(offer.status)) {
      throw new Error(`Offer ${offer.id} has an unsupported status: ${offer.status}`);
    }
    if (offer.status === 'PENDING') {
      if (pendingConversations.has(offer.conversationId)) {
        throw new Error(`Conversation ${offer.conversationId} has more than one pending offer.`);
      }
      pendingConversations.add(offer.conversationId);
    }
  }

  await prisma.$transaction(async (tx) => {
    await clearDatabase(tx);

    for (const user of users) {
      await tx.user.create({
        data: {
          id: user.id,
          firstName: user.firstName,
          email: user.email,
          passwordHash,
          role: user.role,
          disabled: Boolean(user.disabled),
          joinedAt: new Date(user.joinedAt),
        },
      });
    }

    for (const application of applications) {
      await tx.sellerApplication.create({
        data: {
          id: application.id,
          userId: application.userId,
          lastName: application.lastName,
          identityNumber: application.identityNumber,
          city: application.city,
          neighborhood: application.neighborhood,
          status: application.status,
          submittedAt: new Date(application.submittedAt),
          reviewedAt: application.reviewedAt ? new Date(application.reviewedAt) : null,
          reviewedBy: application.reviewedBy || null,
          reviewNote: application.reviewNote || '',
        },
      });
    }

    for (const item of items) {
      await tx.item.create({
        data: {
          id: item.id,
          title: item.title,
          description: item.description || '',
          type: item.type,
          categoryId: item.categoryId,
          sellerId: item.sellerId,
          price: item.price,
          priceType: item.priceType,
          condition: item.condition || null,
          status: item.status,
          adminDisabled: Boolean(item.adminDisabled),
          createdAt: new Date(item.createdAt),
        },
      });
    }

    for (const conversation of conversations) {
      await tx.conversation.create({
        data: {
          id: conversation.id,
          itemId: conversation.itemId,
          buyerId: conversation.buyerId,
          sellerId: conversation.sellerId,
          createdAt: new Date(conversation.createdAt),
          lastActivityAt: new Date(conversation.lastActivityAt),
        },
      });
    }

    for (const message of messages) {
      await tx.message.create({
        data: {
          id: message.id,
          conversationId: message.conversationId,
          senderId: message.senderId,
          text: message.text,
          readBy: message.readBy || [],
          createdAt: new Date(message.createdAt),
        },
      });
    }

    for (const offer of offers) {
      await tx.offer.create({
        data: {
          id: offer.id,
          conversationId: offer.conversationId,
          amount: offer.amount,
          message: offer.message || '',
          status: offer.status,
          createdAt: new Date(offer.createdAt),
        },
      });
    }
  }, { maxWait: 10000, timeout: 120000 });

  console.log(`Seeded ${users.length} users, ${items.length} items, ${conversations.length} conversations and ${offers.length} offers.`);
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

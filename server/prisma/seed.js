import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../src/config/env.js';
import { createInitialData } from '../../src/data/initialData.js';
import { hashPassword } from '../src/lib/password.js';

const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function clearDatabase(tx) {
  await tx.passwordResetToken.deleteMany();
  await tx.supportMessage.deleteMany();
  await tx.report.deleteMany();
  await tx.review.deleteMany();
  await tx.transaction.deleteMany();
  await tx.offer.deleteMany();
  await tx.message.deleteMany();
  await tx.conversation.deleteMany();
  await tx.item.deleteMany();
  await tx.sellerApplication.deleteMany();
  await tx.category.deleteMany();
  await tx.user.deleteMany();
}

async function seed() {
  const data = createInitialData();
  const passwordHash = await hashPassword('emfbai123');

  if (env.NODE_ENV === 'production' && process.env.ALLOW_DESTRUCTIVE_SEED !== 'true') {
    throw new Error('Destructive seeding is disabled in production. Set ALLOW_DESTRUCTIVE_SEED=true to continue.');
  }

  await prisma.$transaction(async (tx) => {
  await clearDatabase(tx);

  for (const user of data.users) {
    await tx.user.create({
      data: {
        id: user.id,
        firstName: user.firstName,
        email: user.email,
        passwordHash,
        role: user.role,
        status: user.status,
        joinedAt: new Date(user.joinedAt),
      },
    });
  }

  for (const application of data.sellerApplications) {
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
        reviewedBy: application.reviewedBy,
        reviewNote: application.reviewNote,
      },
    });
  }

  for (const category of data.categories) {
    await tx.category.create({ data: category });
  }

  for (const item of data.items) {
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
        condition: item.condition,
        status: item.status,
        featured: item.featured,
        moderatedAt: item.moderatedAt ? new Date(item.moderatedAt) : null,
        createdAt: new Date(item.createdAt),
      },
    });
  }

  for (const conversation of data.conversations) {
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

  for (const message of data.messages) {
    await tx.message.create({
      data: {
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        text: message.text,
        readBy: message.readBy,
        createdAt: new Date(message.createdAt),
      },
    });
  }

  for (const offer of data.offers) {
    await tx.offer.create({
      data: {
        id: offer.id,
        negotiationId: offer.negotiationId,
        conversationId: offer.conversationId,
        itemId: offer.itemId,
        buyerId: offer.buyerId,
        sellerId: offer.sellerId,
        amount: offer.amount,
        message: offer.message,
        createdBy: offer.createdBy,
        createdByRole: offer.createdByRole,
        status: offer.status,
        createdAt: new Date(offer.createdAt),
      },
    });
  }

  for (const transaction of data.transactions) {
    await tx.transaction.create({
      data: {
        id: transaction.id,
        itemId: transaction.itemId,
        conversationId: transaction.conversationId,
        offerId: transaction.offerId,
        buyerId: transaction.buyerId,
        sellerId: transaction.sellerId,
        agreedPrice: transaction.agreedPrice,
        status: transaction.status,
        createdAt: new Date(transaction.createdAt),
        completedAt: transaction.completedAt ? new Date(transaction.completedAt) : null,
        disputeReason: transaction.disputeReason,
      },
    });
  }

  for (const review of data.reviews) {
    await tx.review.create({
      data: { ...review, createdAt: new Date(review.createdAt) },
    });
  }

  for (const report of data.reports) {
    await tx.report.create({
      data: {
        id: report.id,
        reporterId: report.reporterId,
        targetType: report.targetType,
        targetId: report.targetId,
        reason: report.reason,
        details: report.details,
        status: report.status,
        createdAt: new Date(report.createdAt),
        resolvedBy: report.resolvedBy,
        resolvedAt: report.resolvedAt ? new Date(report.resolvedAt) : null,
        resolution: report.resolution,
      },
    });
  }

  for (const message of data.supportMessages) {
    await tx.supportMessage.create({
      data: {
        id: message.id,
        userId: message.userId,
        subject: message.subject,
        category: message.category,
        message: message.message,
        status: message.status,
        createdAt: new Date(message.createdAt),
        adminReply: message.adminReply,
        repliedAt: message.repliedAt ? new Date(message.repliedAt) : null,
        repliedBy: message.repliedBy,
      },
    });
  }
  }, { maxWait: 10000, timeout: 120000 });

  console.log(`Seeded ${data.users.length} users, ${data.items.length} items and marketplace data.`);
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

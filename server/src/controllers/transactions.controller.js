import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { publicUser } from '../lib/serialize.js';

export const completeTransaction = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const transaction = await prisma.transaction.findUnique({ where: { id: req.params.id } });
  if (!transaction) throw new ApiError(404, 'Exchange not found.');
  if (transaction.sellerId !== req.user.id) throw new ApiError(403, 'Only the seller can confirm completion.');
  if (transaction.status !== 'AGREED') throw new ApiError(409, 'Only an exchange in progress can be completed.');

  const updated = await prisma.$transaction(async (tx) => {
    const changed = await tx.transaction.updateMany({
      where: { id: transaction.id, sellerId: req.user.id, status: 'AGREED' },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });
    if (changed.count !== 1) throw new ApiError(409, 'Only an exchange in progress can be completed.');

    const item = await tx.item.findUnique({ where: { id: transaction.itemId } });
    if (item && !item.moderatedAt) {
      await tx.item.update({ where: { id: item.id }, data: { status: 'SOLD' } });
    }
    return tx.transaction.findUnique({ where: { id: transaction.id } });
  });

  return ok(res, { transaction: { ...updated, agreedPrice: Number(updated.agreedPrice) } });
});

export const disputeTransaction = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const transaction = await prisma.transaction.findUnique({ where: { id: req.params.id } });
  if (!transaction) throw new ApiError(404, 'Exchange not found.');
  if (transaction.buyerId !== req.user.id) throw new ApiError(403, 'Only the buyer can report this exchange.');
  if (transaction.status !== 'COMPLETED') throw new ApiError(409, 'Only a completed exchange can be reported.');

  const report = await prisma.$transaction(async (tx) => {
    const changed = await tx.transaction.updateMany({
      where: { id: transaction.id, buyerId: req.user.id, status: 'COMPLETED' },
      data: { status: 'DISPUTED', disputeReason: req.body.reason },
    });
    if (changed.count !== 1) throw new ApiError(409, 'Only a completed exchange can be reported.');
    return tx.report.create({
      data: {
        reporterId: req.user.id,
        targetType: 'TRANSACTION',
        targetId: transaction.id,
        reason: 'Exchange did not take place',
        details: req.body.reason,
        status: 'OPEN',
      },
    });
  });

  return ok(res, { report }, 201);
});

export const listUserReviews = asyncHandler(async (req, res) => {
  const reviews = await req.app.locals.prisma.review.findMany({
    where: { reviewedUserId: req.params.userId },
    include: {
      reviewer: { select: { id: true, firstName: true } },
      transaction: { include: { item: { select: { id: true, title: true } } } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const count = reviews.length;
  const average = count ? reviews.reduce((sum, review) => sum + review.rating, 0) / count : 0;
  return ok(res, {
    reviews: reviews.map((review) => ({ ...review, reviewer: publicUser(review.reviewer) })),
    summary: { count, average: Number(average.toFixed(2)) },
  });
});

export const addReview = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const transaction = await prisma.transaction.findUnique({ where: { id: req.body.transactionId } });
  if (!transaction) throw new ApiError(404, 'Exchange not found.');
  if (transaction.status !== 'COMPLETED') throw new ApiError(409, 'Reviews require a completed exchange.');

  const isBuyer = transaction.buyerId === req.user.id;
  const isSeller = transaction.sellerId === req.user.id;
  if (!isBuyer && !isSeller) throw new ApiError(403, 'Only the buyer and seller can review this exchange.');
  const reviewedUserId = isBuyer ? transaction.sellerId : transaction.buyerId;
  if (reviewedUserId === req.user.id) throw new ApiError(409, 'You cannot review yourself.');

  const existing = await prisma.review.findUnique({
    where: { transactionId_reviewerId: { transactionId: transaction.id, reviewerId: req.user.id } },
  });
  if (existing) throw new ApiError(409, 'You have already reviewed this exchange.');

  const review = await prisma.review.create({
    data: {
      transactionId: transaction.id,
      reviewerId: req.user.id,
      reviewedUserId,
      rating: req.body.rating,
      comment: req.body.comment,
    },
  });
  return ok(res, { review }, 201);
});

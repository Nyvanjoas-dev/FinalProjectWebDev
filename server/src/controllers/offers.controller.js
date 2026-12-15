import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { decimalToNumber } from '../lib/serialize.js';

const offerInclude = {
  conversation: { select: { itemId: true, buyerId: true, sellerId: true } },
};

function serializeOffer(offer) {
  return { ...offer, amount: decimalToNumber(offer.amount) };
}

export const createOffer = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Item" WHERE id = ${req.body.itemId} FOR UPDATE`;
    const item = await tx.item.findUnique({ where: { id: req.body.itemId } });
    if (!item) throw new ApiError(404, 'Item not found.');
    if (item.sellerId === req.user.id) throw new ApiError(409, 'You cannot make an offer on your own item.');
    if (item.status !== 'ACTIVE' || item.adminDisabled) {
      throw new ApiError(409, 'This item is no longer for sale.');
    }

    let conversation = await tx.conversation.findUnique({
      where: { itemId_buyerId: { itemId: item.id, buyerId: req.user.id } },
    });
    if (!conversation) {
      conversation = await tx.conversation.create({
        data: { itemId: item.id, buyerId: req.user.id, sellerId: item.sellerId },
      });
    }

    const pendingOffer = await tx.offer.findFirst({
      where: { conversationId: conversation.id, status: 'PENDING' },
      select: { id: true },
    });
    if (pendingOffer) throw new ApiError(409, 'There is already a pending offer in this conversation.');

    const offer = await tx.offer.create({
      data: {
        conversationId: conversation.id,
        amount: req.body.amount,
        message: req.body.message || '',
        status: 'PENDING',
      },
    });
    await tx.conversation.update({
      where: { id: conversation.id },
      data: { lastActivityAt: new Date() },
    });
    return { conversationId: conversation.id, offer };
  });

  return ok(res, {
    conversationId: result.conversationId,
    offer: serializeOffer(result.offer),
  }, 201);
});

export const respondToOffer = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const existing = await prisma.offer.findUnique({
    where: { id: req.params.id },
    include: offerInclude,
  });
  if (!existing) throw new ApiError(404, 'Offer not found.');
  if (existing.conversation.sellerId !== req.user.id) {
    throw new ApiError(403, 'Only the seller can respond to this offer.');
  }
  if (existing.status !== 'PENDING') throw new ApiError(409, 'This offer is no longer awaiting a response.');

  const offer = await prisma.$transaction(async (tx) => {
    if (req.body.action === 'REJECT') {
      const changed = await tx.offer.updateMany({
        where: { id: existing.id, status: 'PENDING' },
        data: { status: 'REJECTED' },
      });
      if (changed.count !== 1) throw new ApiError(409, 'This offer was already handled.');
    } else {
      await tx.$queryRaw`SELECT id FROM "Item" WHERE id = ${existing.conversation.itemId} FOR UPDATE`;
      const item = await tx.item.findUnique({ where: { id: existing.conversation.itemId } });
      if (!item) throw new ApiError(404, 'Item not found.');
      if (item.status !== 'ACTIVE' || item.adminDisabled) {
        throw new ApiError(409, 'This item is no longer for sale.');
      }

      const changedOffer = await tx.offer.updateMany({
        where: { id: existing.id, status: 'PENDING' },
        data: { status: 'ACCEPTED' },
      });
      if (changedOffer.count !== 1) throw new ApiError(409, 'This offer was already handled.');

      const changedItem = await tx.item.updateMany({
        where: { id: item.id, status: 'ACTIVE', adminDisabled: false },
        data: { status: 'SOLD' },
      });
      if (changedItem.count !== 1) throw new ApiError(409, 'This item is no longer for sale.');

      await tx.offer.updateMany({
        where: {
          id: { not: existing.id },
          status: 'PENDING',
          conversation: { itemId: item.id },
        },
        data: { status: 'REJECTED' },
      });
    }

    await tx.conversation.update({
      where: { id: existing.conversationId },
      data: { lastActivityAt: new Date() },
    });
    return tx.offer.findUnique({ where: { id: existing.id } });
  });

  return ok(res, { offer: serializeOffer(offer) });
});

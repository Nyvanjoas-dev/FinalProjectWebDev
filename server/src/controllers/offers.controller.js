import { randomUUID } from 'node:crypto';
import { ApiError, asyncHandler, ok } from '../lib/http.js';

export const createOffer = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const item = await prisma.item.findUnique({ where: { id: req.body.itemId } });
  if (!item) throw new ApiError(404, 'Item not found.');
  if (item.sellerId === req.user.id) throw new ApiError(409, 'You cannot make an offer on your own item.');
  if (item.status !== 'ACTIVE') throw new ApiError(409, 'This item is no longer for sale.');

  const result = await prisma.$transaction(async (tx) => {
    let conversation = await tx.conversation.findUnique({
      where: { itemId_buyerId: { itemId: item.id, buyerId: req.user.id } },
    });
    if (!conversation) {
      conversation = await tx.conversation.create({
        data: { itemId: item.id, buyerId: req.user.id, sellerId: item.sellerId },
      });
    }
    await tx.$queryRaw`SELECT id FROM "Conversation" WHERE id = ${conversation.id} FOR UPDATE`;

    const [existingTransaction, pendingOffer] = await Promise.all([
      tx.transaction.findFirst({ where: { conversationId: conversation.id } }),
      tx.offer.findFirst({ where: { conversationId: conversation.id, status: 'PENDING' } }),
    ]);
    if (existingTransaction) throw new ApiError(409, 'This conversation already has an agreed exchange.');
    if (pendingOffer) throw new ApiError(409, 'There is already a pending offer in this conversation.');

    const offer = await tx.offer.create({
      data: {
        negotiationId: randomUUID(),
        conversationId: conversation.id,
        itemId: item.id,
        buyerId: req.user.id,
        sellerId: item.sellerId,
        amount: req.body.amount,
        message: req.body.message || '',
        createdBy: req.user.id,
        createdByRole: 'BUYER',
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
    offer: { ...result.offer, amount: Number(result.offer.amount) },
  }, 201);
});

export const respondToOffer = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const offer = await prisma.offer.findUnique({ where: { id: req.params.id } });
  if (!offer) throw new ApiError(404, 'Offer not found.');
  if (![offer.buyerId, offer.sellerId].includes(req.user.id)) {
    throw new ApiError(403, 'You are not part of this negotiation.');
  }
  if (offer.status !== 'PENDING') throw new ApiError(409, 'This offer is no longer awaiting a response.');
  if (offer.createdBy === req.user.id) throw new ApiError(409, 'You cannot respond to your own offer.');

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Item" WHERE id = ${offer.itemId} FOR UPDATE`;
    const item = await tx.item.findUnique({ where: { id: offer.itemId } });
    if (!item) throw new ApiError(404, 'Item not found.');

    const changed = await tx.offer.updateMany({
      where: { id: offer.id, status: 'PENDING' },
      data: { status: req.body.action === 'ACCEPT' ? 'ACCEPTED' : req.body.action === 'REJECT' ? 'REJECTED' : 'COUNTERED' },
    });
    if (changed.count !== 1) throw new ApiError(409, 'This offer was already handled.');

    if (req.body.action === 'ACCEPT') {
      if (item.status !== 'ACTIVE') throw new ApiError(409, 'This item is no longer for sale.');
      const [conversationTransaction, activeTransaction] = await Promise.all([
        tx.transaction.findFirst({ where: { conversationId: offer.conversationId } }),
        tx.transaction.findFirst({ where: { itemId: offer.itemId, status: 'AGREED' } }),
      ]);
      if (conversationTransaction) throw new ApiError(409, 'This conversation already has an agreed exchange.');
      if (activeTransaction) throw new ApiError(409, 'This item already has an exchange in progress.');

      const transaction = await tx.transaction.create({
        data: {
          itemId: offer.itemId,
          conversationId: offer.conversationId,
          offerId: offer.id,
          buyerId: offer.buyerId,
          sellerId: offer.sellerId,
          agreedPrice: offer.amount,
          status: 'AGREED',
        },
      });
      await tx.conversation.update({
        where: { id: offer.conversationId },
        data: { lastActivityAt: new Date() },
      });
      return { transaction };
    }

    if (req.body.action === 'COUNTER') {
      if (item.status !== 'ACTIVE') throw new ApiError(409, 'This item is no longer for sale.');
      if (req.body.amount == null) throw new ApiError(422, 'Enter a counter-offer amount.');
      const counter = await tx.offer.create({
        data: {
          negotiationId: offer.negotiationId,
          conversationId: offer.conversationId,
          itemId: offer.itemId,
          buyerId: offer.buyerId,
          sellerId: offer.sellerId,
          amount: req.body.amount,
          message: req.body.message || '',
          createdBy: req.user.id,
          createdByRole: req.user.id === offer.buyerId ? 'BUYER' : 'SELLER',
          status: 'PENDING',
        },
      });
      await tx.conversation.update({
        where: { id: offer.conversationId },
        data: { lastActivityAt: new Date() },
      });
      return { offer: counter };
    }

    await tx.conversation.update({
      where: { id: offer.conversationId },
      data: { lastActivityAt: new Date() },
    });
    return { message: 'Offer rejected.' };
  });

  if (result.transaction) {
    return ok(res, { transaction: { ...result.transaction, agreedPrice: Number(result.transaction.agreedPrice) } });
  }
  if (result.offer) {
    return ok(res, { offer: { ...result.offer, amount: Number(result.offer.amount) } });
  }
  return ok(res, result);
});

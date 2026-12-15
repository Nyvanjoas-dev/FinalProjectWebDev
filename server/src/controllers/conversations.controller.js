import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { publicUser } from '../lib/serialize.js';

const conversationInclude = {
  item: { include: { category: true } },
  buyer: { select: { id: true, firstName: true, role: true, status: true, joinedAt: true } },
  seller: { select: { id: true, firstName: true, role: true, status: true, joinedAt: true } },
};

function serializeConversation(conversation, unreadCount = 0) {
  return {
    ...conversation,
    item: conversation.item
      ? { ...conversation.item, price: conversation.item.price == null ? null : Number(conversation.item.price) }
      : undefined,
    buyer: publicUser(conversation.buyer),
    seller: publicUser(conversation.seller),
    unreadCount,
  };
}

function assertParticipant(conversation, userId) {
  if (![conversation.buyerId, conversation.sellerId].includes(userId)) {
    throw new ApiError(403, 'You are not part of this conversation.');
  }
}

export const listConversations = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const conversations = await prisma.conversation.findMany({
    where: { OR: [{ buyerId: req.user.id }, { sellerId: req.user.id }] },
    include: conversationInclude,
    orderBy: { lastActivityAt: 'desc' },
  });

  const withUnread = await Promise.all(
    conversations.map(async (conversation) => {
      const unreadCount = await prisma.message.count({
        where: {
          conversationId: conversation.id,
          senderId: { not: req.user.id },
          NOT: { readBy: { has: req.user.id } },
        },
      });
      return serializeConversation(conversation, unreadCount);
    }),
  );

  return ok(res, { conversations: withUnread });
});

export const getOrCreateConversation = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const item = await prisma.item.findUnique({ where: { id: req.body.itemId } });
  if (!item) throw new ApiError(404, 'Item not found.');
  if (item.sellerId === req.user.id) throw new ApiError(409, 'This is your own item.');
  if (item.status !== 'ACTIVE') throw new ApiError(409, 'This item is no longer for sale.');

  const existing = await prisma.conversation.findUnique({
    where: { itemId_buyerId: { itemId: item.id, buyerId: req.user.id } },
  });
  if (existing) return ok(res, { conversationId: existing.id });

  const conversation = await prisma.conversation.create({
    data: { itemId: item.id, buyerId: req.user.id, sellerId: item.sellerId },
  });
  return ok(res, { conversationId: conversation.id }, 201);
});

export const getConversation = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const conversation = await prisma.conversation.findUnique({
    where: { id: req.params.id },
    include: conversationInclude,
  });
  if (!conversation) throw new ApiError(404, 'Conversation not found.');
  assertParticipant(conversation, req.user.id);

  const messages = await prisma.message.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: 'asc' },
  });
  const offers = await prisma.offer.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: 'asc' },
  });
  const transactions = await prisma.transaction.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: 'desc' },
  });
  const unreadCount = await prisma.message.count({
    where: {
      conversationId: conversation.id,
      senderId: { not: req.user.id },
      NOT: { readBy: { has: req.user.id } },
    },
  });

  return ok(res, {
    conversation: serializeConversation(conversation, unreadCount),
    messages,
    offers: offers.map((offer) => ({ ...offer, amount: Number(offer.amount) })),
    transactions: transactions.map((transaction) => ({ ...transaction, agreedPrice: Number(transaction.agreedPrice) })),
  });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const conversation = await prisma.conversation.findUnique({ where: { id: req.params.id } });
  if (!conversation) throw new ApiError(404, 'Conversation not found.');
  assertParticipant(conversation, req.user.id);

  const now = new Date();
  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.message.create({
      data: {
        conversationId: conversation.id,
        senderId: req.user.id,
        text: req.body.text,
        readBy: [req.user.id],
      },
    });
    await tx.conversation.update({
      where: { id: conversation.id },
      data: { lastActivityAt: now },
    });
    return created;
  });

  return ok(res, { message }, 201);
});

export const markConversationRead = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const conversation = await prisma.conversation.findUnique({ where: { id: req.params.id } });
  if (!conversation) throw new ApiError(404, 'Conversation not found.');
  assertParticipant(conversation, req.user.id);

  await prisma.message.updateMany({
    where: {
      conversationId: conversation.id,
      senderId: { not: req.user.id },
      NOT: { readBy: { has: req.user.id } },
    },
    data: { readBy: { push: req.user.id } },
  });

  return ok(res, { message: 'Conversation marked as read.' });
});

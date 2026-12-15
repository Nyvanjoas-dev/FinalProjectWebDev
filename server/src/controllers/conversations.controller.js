import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { decimalToNumber, publicProfile } from '../lib/serialize.js';

const conversationInclude = {
  item: {
    include: {
      seller: { select: { id: true, firstName: true, role: true, joinedAt: true } },
    },
  },
  buyer: { select: { id: true, firstName: true, role: true, joinedAt: true } },
  seller: { select: { id: true, firstName: true, role: true, joinedAt: true } },
};

function serializeConversation(conversation, unreadCount = 0) {
  return {
    ...conversation,
    item: conversation.item
      ? {
          ...conversation.item,
          price: decimalToNumber(conversation.item.price),
          seller: publicProfile(conversation.item.seller),
        }
      : undefined,
    buyer: publicProfile(conversation.buyer),
    seller: publicProfile(conversation.seller),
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
  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Item" WHERE id = ${req.body.itemId} FOR UPDATE`;
    const item = await tx.item.findUnique({ where: { id: req.body.itemId } });
    if (!item) throw new ApiError(404, 'Item not found.');
    if (item.sellerId === req.user.id) throw new ApiError(409, 'This is your own item.');
    if (item.status !== 'ACTIVE' || item.adminDisabled) {
      throw new ApiError(409, 'This item is no longer for sale.');
    }

    const existing = await tx.conversation.findUnique({
      where: { itemId_buyerId: { itemId: item.id, buyerId: req.user.id } },
    });
    if (existing) return { conversationId: existing.id, created: false };

    const conversation = await tx.conversation.create({
      data: { itemId: item.id, buyerId: req.user.id, sellerId: item.sellerId },
    });
    return { conversationId: conversation.id, created: true };
  });

  return ok(res, { conversationId: result.conversationId }, result.created ? 201 : 200);
});

export const getConversation = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const conversation = await prisma.conversation.findUnique({
    where: { id: req.params.id },
    include: conversationInclude,
  });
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

  const [messages, offers] = await Promise.all([
    prisma.message.findMany({
      where: { conversationId: conversation.id },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.offer.findMany({
      where: { conversationId: conversation.id },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  return ok(res, {
    conversation: serializeConversation(conversation, 0),
    messages,
    offers: offers.map((offer) => ({ ...offer, amount: decimalToNumber(offer.amount) })),
  });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const conversation = await prisma.conversation.findUnique({ where: { id: req.params.id } });
  if (!conversation) throw new ApiError(404, 'Conversation not found.');
  assertParticipant(conversation, req.user.id);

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
      data: { lastActivityAt: new Date() },
    });
    return created;
  });

  return ok(res, { message }, 201);
});

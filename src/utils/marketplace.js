// Read-only helpers that derive information from the local data.

import { CATEGORIES } from './constants';
import { formatMoney } from './format';

/** Buyers and sellers take part in the marketplace; administrators do not. */
export function isMarketplaceParticipant(user) {
  return !!user && !user.disabled && (user.role === 'BUYER' || user.role === 'SELLER');
}

export function isItemPublic(item) {
  return !!item && item.status === 'ACTIVE' && !item.adminDisabled;
}

export function getUserById(data, userId) {
  return data.users.find((user) => user.id === userId) || null;
}

export function getCategory(categoryId) {
  return CATEGORIES.find((category) => category.id === categoryId) || null;
}

export function getItemSeller(data, item) {
  return getUserById(data, item.sellerId);
}

export function getUnreadCount(data, userId) {
  if (!userId) return 0;
  const myConversationIds = new Set(
    data.conversations
      .filter((conversation) => conversation.buyerId === userId || conversation.sellerId === userId)
      .map((conversation) => conversation.id),
  );
  return data.messages.filter(
    (message) =>
      myConversationIds.has(message.conversationId) &&
      message.senderId !== userId &&
      !message.readBy.includes(userId),
  ).length;
}

/** The other participant in a conversation, relative to `userId`. */
export function getConversationPartner(data, conversation, userId) {
  const partnerId = conversation.buyerId === userId ? conversation.sellerId : conversation.buyerId;
  return getUserById(data, partnerId);
}

/** Text + timestamp shown in the conversation list. */
export function getConversationPreview(data, conversation, viewerId) {
  const entries = [
    ...data.messages
      .filter((message) => message.conversationId === conversation.id)
      .map((message) => ({ kind: 'message', at: message.createdAt, item: message })),
    ...data.offers
      .filter((offer) => offer.conversationId === conversation.id)
      .map((offer) => ({ kind: 'offer', at: offer.createdAt, item: offer })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at));

  if (entries.length === 0) {
    return { text: 'No messages yet', at: conversation.createdAt };
  }

  const latest = entries[0];
  if (latest.kind === 'message') {
    const mine = latest.item.senderId === viewerId;
    const name = mine ? 'You' : getUserById(data, latest.item.senderId)?.firstName || 'User';
    return { text: `${name}: ${latest.item.text}`, at: latest.at };
  }

  const offer = latest.item;
  const mine = offer.buyerId === viewerId;
  const name = mine ? 'You' : getUserById(data, offer.buyerId)?.firstName || 'Buyer';
  return { text: `${name} offered ${formatMoney(offer.amount)}`, at: offer.at };
}

export function getPendingOffer(data, conversationId) {
  return (
    data.offers.find((offer) => offer.conversationId === conversationId && offer.status === 'PENDING') ||
    null
  );
}

export function getLatestOffer(data, conversationId) {
  const offers = data.offers
    .filter((offer) => offer.conversationId === conversationId)
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return offers[0] || null;
}

/** Conversations the user takes part in, most recently active first. */
export function getUserConversations(data, userId) {
  return data.conversations
    .filter((conversation) => conversation.buyerId === userId || conversation.sellerId === userId)
    .slice()
    .sort((a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt));
}

export function getSellerPendingOffers(data, sellerId) {
  return data.offers
    .filter((offer) => offer.sellerId === sellerId && offer.status === 'PENDING')
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

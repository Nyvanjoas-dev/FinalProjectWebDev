// Read-only helpers that derive information from the local data.
// Keeping these here means pages stay small and the same rules apply everywhere.

import { formatMoney } from './format';

/** Buyers and sellers take part in the marketplace; administrators do not. */
export function isMarketplaceParticipant(user) {
  return (
    !!user &&
    user.status === 'ACTIVE' &&
    (user.role === 'BUYER' || user.role === 'SELLER')
  );
}

export function getUserById(data, userId) {
  return data.users.find((user) => user.id === userId) || null;
}

export function getCategory(data, categoryId) {
  return data.categories.find((category) => category.id === categoryId) || null;
}

export function getItemLocation(item) {
  return [item.city, item.neighborhood].filter(Boolean).join(', ');
}

export function getItemSeller(data, item) {
  return getUserById(data, item.sellerId);
}

/** Reviews received by a user (newest first) with a simple average rating. */
export function getReviewSummary(data, userId) {
  const reviews = data.reviews
    .filter((review) => review.reviewedUserId === userId)
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);

  return {
    reviews,
    reviewCount: reviews.length,
    averageRating: reviews.length ? total / reviews.length : 0,
  };
}

/**
 * Returns the most recent completed transaction between two members that the
 * reviewer has not reviewed yet, or null. Used by the profile "Write a review"
 * action so every review stays linked to a transaction.
 */
export function getReviewableTransaction(data, reviewerId, reviewedUserId) {
  if (!reviewerId || reviewerId === reviewedUserId) return null;

  const alreadyReviewed = new Set(
    data.reviews
      .filter((review) => review.reviewerId === reviewerId)
      .map((review) => review.transactionId),
  );

  const eligible = data.transactions
    .filter(
      (transaction) =>
        transaction.status === 'COMPLETED' &&
        !alreadyReviewed.has(transaction.id) &&
        ((transaction.buyerId === reviewerId && transaction.sellerId === reviewedUserId) ||
          (transaction.sellerId === reviewerId && transaction.buyerId === reviewedUserId)),
    )
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));

  return eligible[0] || null;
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

/** The other participant in a conversation (relative to `userId`). */
export function getConversationPartner(data, conversation, userId) {
  const partnerId = conversation.buyerId === userId ? conversation.sellerId : conversation.buyerId;
  return getUserById(data, partnerId);
}

/** Text + timestamp shown in the conversation list. */
export function getConversationPreview(data, conversation, viewerId) {
  const items = [
    ...data.messages
      .filter((message) => message.conversationId === conversation.id)
      .map((message) => ({ kind: 'message', at: message.createdAt, item: message })),
    ...data.offers
      .filter((offer) => offer.conversationId === conversation.id)
      .map((offer) => ({ kind: 'offer', at: offer.createdAt, item: offer })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at));

  if (items.length === 0) {
    return { text: 'No messages yet', at: conversation.createdAt };
  }

  const latest = items[0];
  if (latest.kind === 'message') {
    const mine = latest.item.senderId === viewerId;
    const name = mine ? 'You' : getUserById(data, latest.item.senderId)?.firstName || 'User';
    return { text: `${name}: ${latest.item.text}`, at: latest.at };
  }

  const offer = latest.item;
  const mine = offer.createdBy === viewerId;
  const name = mine ? 'You' : getUserById(data, offer.createdBy)?.firstName || 'User';
  return { text: `${name} offered ${formatMoney(offer.amount)}`, at: offer.at };
}

export function getConversationTransaction(data, conversationId) {
  return (
    data.transactions.find((transaction) => transaction.conversationId === conversationId) || null
  );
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

/** The review left by one reviewer for a transaction, or null. */
export function getTransactionReview(data, transactionId, reviewerId) {
  return (
    data.reviews.find(
      (review) => review.transactionId === transactionId && review.reviewerId === reviewerId,
    ) || null
  );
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
    .filter(
      (offer) =>
        offer.sellerId === sellerId && offer.status === 'PENDING' && offer.createdBy !== sellerId,
    )
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/** Human-readable label for whatever a report points at. */
export function describeReportTarget(data, report) {
  if (report.targetType === 'ITEM') {
    const item = data.items.find((item) => item.id === report.targetId);
    return item ? `Item: ${item.title}` : 'Item: no longer exists';
  }
  if (report.targetType === 'USER') {
    const user = getUserById(data, report.targetId);
    return user ? `User: ${user.firstName}` : 'User: no longer exists';
  }
  const transaction = data.transactions.find((item) => item.id === report.targetId);
  if (!transaction) return 'Exchange: no longer exists';
  const item = data.items.find((item) => item.id === transaction.itemId);
  return `Exchange: ${item ? item.title : 'item'}`;
}

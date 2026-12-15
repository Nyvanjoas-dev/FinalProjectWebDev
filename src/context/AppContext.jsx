import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { createInitialData } from '../data/initialData';
import { SUPPORT_CATEGORIES } from '../utils/constants';
import { toSlug } from '../utils/format';
import { isMarketplaceParticipant } from '../utils/marketplace';

// ============================================================================
// EMFBAI — application state and actions
// ----------------------------------------------------------------------------
// Keeps the application data in React state and exposes the actions used by the UI.
// ============================================================================

const AppContext = createContext(null);

const RESET_TOKEN_LIFETIME_MINUTES = 30;
const nowIso = () => new Date().toISOString();
const fail = (error) => ({ ok: false, error });

let idCounter = 0;
function makeId(prefix) {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

/** Shared validation/normalisation for creating and editing items. */
function prepareItemFields(data, values) {
  const type = values.type;
  if (!['OBJECT', 'SERVICE'].includes(type)) return { error: 'Please choose an item type.' };

  const title = (values.title || '').trim();
  const description = (values.description || '').trim();
  if (title.length < 5) return { error: 'The title must be at least 5 characters long.' };

  const category = data.categories.find(
    (item) =>
      item.id === values.categoryId && (item.appliesTo === type || item.appliesTo === 'BOTH'),
  );
  if (!category) return { error: 'Please choose a valid category for this item type.' };

  const priceType = type === 'OBJECT' ? 'FIXED' : values.priceType;
  if (!['FIXED', 'HOURLY', 'QUOTE'].includes(priceType)) {
    return { error: 'Please choose a valid pricing type.' };
  }

  let price = null;
  if (priceType !== 'QUOTE') {
    price = Number(values.price);
    if (!Number.isFinite(price) || price <= 0) {
      return { error: 'Please enter a price greater than zero.' };
    }
    if (price > 1000000) return { error: 'The price is too large.' };
  }

  let condition = null;
  if (type === 'OBJECT') {
    condition = values.condition;
    if (!['NEW', 'USED'].includes(condition)) {
      return { error: 'Please choose the item condition (new or used).' };
    }
  }

  return {
    fields: {
      title,
      description,
      type,
      categoryId: values.categoryId,
      price,
      priceType,
      condition,
    },
  };
}

export function AppProvider({ children }) {
  const [data, setData] = useState(createInitialData);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [toast, setToast] = useState(null);

  const currentUser = useMemo(
    () => data.users.find((user) => user.id === currentUserId) || null,
    [data.users, currentUserId],
  );

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ id: `${Date.now()}-${Math.random()}`, message, tone });
  }, []);
  const clearToast = useCallback(() => setToast(null), []);

  const adminError = () => {
    if (!currentUser || currentUser.role !== 'ADMIN' || currentUser.status !== 'ACTIVE') {
      return 'Only administrators can perform this action.';
    }
    return null;
  };

  // --------------------------------------------------------------------------
  // AUTHENTICATION & PASSWORD RECOVERY
  // --------------------------------------------------------------------------
  const login = (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();
    const user = data.users.find((item) => item.email.toLowerCase() === normalizedEmail);
    if (!user) return fail('No account was found with this email address.');
    if (user.password !== password) return fail('Incorrect password. Please try again.');
    if (user.status === 'SUSPENDED') {
      return fail('This account is suspended. Please contact EMFBAI support for assistance.');
    }
    if (user.status === 'BANNED') {
      return fail('This account has been permanently banned.');
    }
    setCurrentUserId(user.id);
    return { ok: true, user };
  };

  const logout = () => setCurrentUserId(null);

  const register = ({ firstName, email, password }) => {
    const name = firstName.trim();
    const normalizedEmail = email.trim().toLowerCase();
    if (!name) return fail('First name is required.');
    if (!normalizedEmail) return fail('Email address is required.');
    if (password.length < 8) return fail('Password must be at least 8 characters long.');
    if (data.users.some((user) => user.email.toLowerCase() === normalizedEmail)) {
      return fail('An account with this email address already exists.');
    }
    // Public registration ALWAYS creates an active BUYER. Admin accounts are never
    // created here, and seller rights require a separate approved application.
    const newUser = {
      id: makeId('u'),
      firstName: name,
      email: normalizedEmail,
      password, // test value only
      role: 'BUYER',
      status: 'ACTIVE',
      joinedAt: nowIso(),
    };
    setData((prev) => ({ ...prev, users: [...prev.users, newUser] }));
    setCurrentUserId(newUser.id);
    return { ok: true, user: newUser };
  };

  const requestPasswordReset = (email) => {
    const normalizedEmail = email.trim().toLowerCase();
    const user = data.users.find((item) => item.email.toLowerCase() === normalizedEmail);
    if (!user) return fail('No EMFBAI account uses this email address.');
    if (user.status === 'BANNED') {
      return fail('This account is permanently banned and cannot be recovered.');
    }
    const existing = data.passwordResetRequests.find(
      (request) => request.userId === user.id && request.status === 'PENDING',
    );
    if (existing) return { ok: true, request: existing, existing: true };

    const request = {
      id: makeId('pr'),
      userId: user.id,
      email: user.email,
      status: 'PENDING',
      createdAt: nowIso(),
      token: null,
      expiresAt: null,
      completedAt: null,
    };
    setData((prev) => ({
      ...prev,
      passwordResetRequests: [request, ...prev.passwordResetRequests],
    }));
    return { ok: true, request };
  };

  /**
   * Simulates the administrator starting the reset procedure: creates a
   * one-time token valid for 30 minutes.
   */
  const issueResetToken = (requestId) => {
    const request = data.passwordResetRequests.find((item) => item.id === requestId);
    if (!request) return fail('Reset request not found.');
    if (request.status === 'COMPLETED') return fail('This reset request has already been completed.');
    const token = makeId('reset').replace(/[^a-zA-Z0-9-]/g, '');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_LIFETIME_MINUTES * 60 * 1000).toISOString();
    setData((prev) => ({
      ...prev,
      passwordResetRequests: prev.passwordResetRequests.map((item) =>
        item.id === requestId
          ? { ...item, status: 'LINK_SENT', token, expiresAt, completedAt: null }
          : item,
      ),
    }));
    return { ok: true, token, expiresAt };
  };

  const completePasswordReset = (token, newPassword) => {
    const request = data.passwordResetRequests.find((item) => item.token === token);
    if (!request) return fail('This password reset link is invalid.');
    if (request.status === 'COMPLETED') return fail('This reset link has already been used.');
    if (request.status !== 'LINK_SENT' || !request.expiresAt) {
      return fail('This password reset link is not active.');
    }
    if (new Date(request.expiresAt).getTime() < Date.now()) {
      return fail('This reset link has expired. Please request a new one.');
    }
    if (newPassword.length < 8) return fail('Password must be at least 8 characters long.');

    setData((prev) => ({
      ...prev,
      users: prev.users.map((user) =>
        user.id === request.userId ? { ...user, password: newPassword } : user,
      ),
      passwordResetRequests: prev.passwordResetRequests.map((item) =>
        item.id === request.id ? { ...item, status: 'COMPLETED', completedAt: nowIso() } : item,
      ),
    }));
    return { ok: true };
  };

  // --------------------------------------------------------------------------
  // ITEMS (seller actions)
  // --------------------------------------------------------------------------
  const createItem = (values) => {
    if (!currentUser || currentUser.role !== 'SELLER' || currentUser.status !== 'ACTIVE') {
      return fail('Only approved sellers can publish items.');
    }
    const prepared = prepareItemFields(data, values);
    if (prepared.error) return fail(prepared.error);

    const item = {
      id: makeId('l'),
      ...prepared.fields,
      sellerId: currentUser.id,
      status: 'ACTIVE',
      moderatedAt: null,
      featured: false,
      imageCount: 3,
      createdAt: nowIso(),
    };
    setData((prev) => ({ ...prev, items: [item, ...prev.items] }));
    return { ok: true, item };
  };

  const updateItem = (itemId, values) => {
    const item = data.items.find((item) => item.id === itemId);
    if (!item) return fail('Item not found.');
    if (!currentUser || currentUser.role !== 'SELLER' || item.sellerId !== currentUser.id) {
      return fail('You can only edit your own items.');
    }
    if (item.status === 'SOLD') {
      return fail('Sold items can no longer be edited.');
    }
    const prepared = prepareItemFields(data, values);
    if (prepared.error) return fail(prepared.error);

    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, ...prepared.fields } : item,
      ),
    }));
    return { ok: true };
  };

  /** Seller status changes: ACTIVE -> UNAVAILABLE | SOLD, UNAVAILABLE -> ACTIVE. */
  const setItemStatus = (itemId, status) => {
    const item = data.items.find((item) => item.id === itemId);
    if (!item) return fail('Item not found.');
    if (!currentUser || currentUser.role !== 'SELLER' || item.sellerId !== currentUser.id) {
      return fail('You can only manage your own items.');
    }
    if (item.status === 'SOLD') {
      return fail('Sold items cannot be deactivated or reactivated.');
    }
    if (item.moderatedAt && status === 'ACTIVE') {
      return fail('This item was made unavailable by moderation. Contact support if you have questions.');
    }
    const allowed = {
      ACTIVE: ['UNAVAILABLE', 'SOLD'],
      UNAVAILABLE: ['ACTIVE'],
      SOLD: [],
    };
    if (!(allowed[item.status] || []).includes(status)) {
      return fail('This status change is not allowed.');
    }
    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, status } : item,
      ),
    }));
    return { ok: true };
  };

  /** Permanently removes a item and its conversations, but only when it has no transactions. */
  const deleteItem = (itemId) => {
    const item = data.items.find((item) => item.id === itemId);
    if (!item) return fail('Item not found.');
    if (!currentUser || currentUser.role !== 'SELLER' || item.sellerId !== currentUser.id) {
      return fail('You can only delete your own items.');
    }
    if (item.moderatedAt) {
      return fail('Items made unavailable by moderation are kept for moderation records.');
    }
    if (data.transactions.some((transaction) => transaction.itemId === itemId)) {
      return fail('This item has existing transactions. Deactivate it instead to keep records intact.');
    }
    const conversationIds = new Set(
      data.conversations
        .filter((conversation) => conversation.itemId === itemId)
        .map((conversation) => conversation.id),
    );
    setData((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== itemId),
      conversations: prev.conversations.filter(
        (conversation) => conversation.itemId !== itemId,
      ),
      messages: prev.messages.filter((message) => !conversationIds.has(message.conversationId)),
      offers: prev.offers.filter((offer) => offer.itemId !== itemId),
    }));
    return { ok: true };
  };

  // --------------------------------------------------------------------------
  // MESSAGING
  // --------------------------------------------------------------------------
  /** Returns the existing conversation for (item, buyer) or creates a new one. */
  const getOrCreateConversation = (itemId) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can contact sellers.');
    }
    const item = data.items.find((item) => item.id === itemId);
    if (!item) return fail('Item not found.');
    if (item.sellerId === currentUser.id) return fail('This is your own item.');
    if (item.status !== 'ACTIVE') return fail('This item is no longer active.');

    const existing = data.conversations.find(
      (conversation) =>
        conversation.itemId === itemId && conversation.buyerId === currentUser.id,
    );
    if (existing) return { ok: true, conversationId: existing.id };

    const timestamp = nowIso();
    const conversation = {
      id: makeId('c'),
      itemId,
      buyerId: currentUser.id,
      sellerId: item.sellerId,
      createdAt: timestamp,
      lastActivityAt: timestamp,
    };
    setData((prev) => ({ ...prev, conversations: [conversation, ...prev.conversations] }));
    return { ok: true, conversationId: conversation.id };
  };

  const sendMessage = (conversationId, text) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can send messages.');
    }
    const trimmed = text.trim();
    if (!trimmed) return fail('Write a message before sending.');
    const conversation = data.conversations.find((item) => item.id === conversationId);
    if (!conversation) return fail('Conversation not found.');
    if (![conversation.buyerId, conversation.sellerId].includes(currentUser.id)) {
      return fail('You are not part of this conversation.');
    }
    const timestamp = nowIso();
    const message = {
      id: makeId('m'),
      conversationId,
      senderId: currentUser.id,
      text: trimmed,
      createdAt: timestamp,
      readBy: [currentUser.id],
    };
    setData((prev) => ({
      ...prev,
      messages: [...prev.messages, message],
      conversations: prev.conversations.map((item) =>
        item.id === conversationId ? { ...item, lastActivityAt: timestamp } : item,
      ),
    }));
    return { ok: true, message };
  };

  const markConversationRead = (conversationId) => {
    if (!currentUser) return;
    const userId = currentUser.id;
    setData((prev) => {
      const hasUnread = prev.messages.some(
        (message) =>
          message.conversationId === conversationId &&
          message.senderId !== userId &&
          !message.readBy.includes(userId),
      );
      if (!hasUnread) return prev;
      return {
        ...prev,
        messages: prev.messages.map((message) =>
          message.conversationId === conversationId &&
          message.senderId !== userId &&
          !message.readBy.includes(userId)
            ? { ...message, readBy: [...message.readBy, userId] }
            : message,
        ),
      };
    });
  };

  // --------------------------------------------------------------------------
  // OFFERS (structured negotiation)
  // --------------------------------------------------------------------------
  const createOffer = ({ itemId, amount, message }) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can make offers.');
    }
    const item = data.items.find((item) => item.id === itemId);
    if (!item) return fail('Item not found.');
    if (item.sellerId === currentUser.id) {
      return fail('You cannot make an offer on your own item.');
    }
    if (item.status !== 'ACTIVE') return fail('This item is no longer active.');

    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      return fail('Enter an offer amount greater than zero.');
    }
    if (value > 1000000) return fail('The offer amount is too large.');

    const timestamp = nowIso();
    let conversation = data.conversations.find(
      (item) => item.itemId === itemId && item.buyerId === currentUser.id,
    );
    let newConversation = null;
    if (!conversation) {
      newConversation = {
        id: makeId('c'),
        itemId,
        buyerId: currentUser.id,
        sellerId: item.sellerId,
        createdAt: timestamp,
        lastActivityAt: timestamp,
      };
      conversation = newConversation;
    }
    if (data.transactions.some((transaction) => transaction.conversationId === conversation.id)) {
      return fail('This conversation already has an agreed exchange.');
    }
    if (
      data.offers.some(
        (offer) => offer.conversationId === conversation.id && offer.status === 'PENDING',
      )
    ) {
      return fail('There is already a pending offer in this conversation.');
    }

    const offer = {
      id: makeId('o'),
      negotiationId: makeId('neg'),
      conversationId: conversation.id,
      itemId,
      buyerId: currentUser.id,
      sellerId: item.sellerId,
      amount: value,
      message: (message || '').trim(),
      createdBy: currentUser.id,
      createdByRole: 'BUYER',
      status: 'PENDING',
      createdAt: timestamp,
    };
    setData((prev) => ({
      ...prev,
      conversations: newConversation
        ? [newConversation, ...prev.conversations]
        : prev.conversations.map((item) =>
            item.id === conversation.id ? { ...item, lastActivityAt: timestamp } : item,
          ),
      offers: [...prev.offers, offer],
    }));
    return { ok: true, conversationId: conversation.id, offer };
  };

  /**
   * The recipient of a PENDING offer can ACCEPT, REJECT or COUNTER it.
   * Accepting creates a transaction in status AGREED (exchange in progress).
   */
  const respondToOffer = (offerId, action, payload = {}) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can respond to offers.');
    }
    const offer = data.offers.find((item) => item.id === offerId);
    if (!offer) return fail('Offer not found.');
    if (![offer.buyerId, offer.sellerId].includes(currentUser.id)) {
      return fail('You are not part of this negotiation.');
    }
    if (offer.status !== 'PENDING') return fail('This offer is no longer awaiting a response.');
    if (offer.createdBy === currentUser.id) return fail('You cannot respond to your own offer.');

    const item = data.items.find((item) => item.id === offer.itemId);
    const timestamp = nowIso();
    const responderRole = currentUser.id === offer.buyerId ? 'BUYER' : 'SELLER';

    if (action === 'ACCEPT') {
      if (!item || item.status !== 'ACTIVE') {
        return fail('This item is no longer active, so the offer cannot be accepted.');
      }
      if (
        data.transactions.some((transaction) => transaction.conversationId === offer.conversationId)
      ) {
        return fail('This conversation already has an agreed exchange.');
      }
      if (
        data.transactions.some(
          (transaction) => transaction.itemId === offer.itemId && transaction.status === 'AGREED',
        )
      ) {
        return fail(
          'This item already has an exchange in progress. Complete or resolve it before accepting another offer.',
        );
      }
      const transaction = {
        id: makeId('tr'),
        itemId: offer.itemId,
        conversationId: offer.conversationId,
        offerId: offer.id,
        buyerId: offer.buyerId,
        sellerId: offer.sellerId,
        agreedPrice: offer.amount,
        status: 'AGREED',
        createdAt: timestamp,
        completedAt: null,
        disputeReason: null,
      };
      setData((prev) => ({
        ...prev,
        offers: prev.offers.map((item) =>
          item.id === offer.id ? { ...item, status: 'ACCEPTED' } : item,
        ),
        transactions: [...prev.transactions, transaction],
        conversations: prev.conversations.map((item) =>
          item.id === offer.conversationId ? { ...item, lastActivityAt: timestamp } : item,
        ),
      }));
      return { ok: true, transaction };
    }

    if (action === 'REJECT') {
      setData((prev) => ({
        ...prev,
        offers: prev.offers.map((item) =>
          item.id === offer.id ? { ...item, status: 'REJECTED' } : item,
        ),
        conversations: prev.conversations.map((item) =>
          item.id === offer.conversationId ? { ...item, lastActivityAt: timestamp } : item,
        ),
      }));
      return { ok: true };
    }

    if (action === 'COUNTER') {
      if (!item || item.status !== 'ACTIVE') {
        return fail('This item is no longer active, so a counter-offer cannot be sent.');
      }
      const value = Number(payload.amount);
      if (!Number.isFinite(value) || value <= 0) {
        return fail('Enter a counter-offer amount greater than zero.');
      }
      if (value > 1000000) return fail('The offer amount is too large.');
      const counter = {
        id: makeId('o'),
        negotiationId: offer.negotiationId,
        conversationId: offer.conversationId,
        itemId: offer.itemId,
        buyerId: offer.buyerId,
        sellerId: offer.sellerId,
        amount: value,
        message: (payload.message || '').trim(),
        createdBy: currentUser.id,
        createdByRole: responderRole,
        status: 'PENDING',
        createdAt: timestamp,
      };
      setData((prev) => ({
        ...prev,
        offers: [
          ...prev.offers.map((item) =>
            item.id === offer.id ? { ...item, status: 'COUNTERED' } : item,
          ),
          counter,
        ],
        conversations: prev.conversations.map((item) =>
          item.id === offer.conversationId ? { ...item, lastActivityAt: timestamp } : item,
        ),
      }));
      return { ok: true, offer: counter };
    }

    return fail('Unknown offer action.');
  };

  // --------------------------------------------------------------------------
  // TRANSACTIONS
  // --------------------------------------------------------------------------
  /** Only the seller confirms completion; this also marks the item as SOLD. */
  const completeTransaction = (transactionId) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can manage exchanges.');
    }
    const transaction = data.transactions.find((item) => item.id === transactionId);
    if (!transaction) return fail('Exchange not found.');
    if (transaction.sellerId !== currentUser.id) {
      return fail('Only the seller can confirm that the exchange was completed.');
    }
    if (transaction.status !== 'AGREED') {
      return fail('Only an exchange in progress can be marked as completed.');
    }
    const timestamp = nowIso();
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.map((item) =>
        item.id === transactionId
          ? { ...item, status: 'COMPLETED', completedAt: timestamp }
          : item,
      ),
      items: prev.items.map((item) =>
        item.id === transaction.itemId ? { ...item, status: 'SOLD' } : item,
      ),
    }));
    return { ok: true };
  };

  /** The buyer reports that a completed exchange did not actually happen. */
  const disputeTransaction = (transactionId, reason) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can submit reports.');
    }
    const transaction = data.transactions.find((item) => item.id === transactionId);
    if (!transaction) return fail('Exchange not found.');
    if (transaction.buyerId !== currentUser.id) {
      return fail('Only the buyer can report that an exchange did not happen.');
    }
    if (transaction.status !== 'COMPLETED') {
      return fail('Only a completed exchange can be reported.');
    }
    const details = (reason || '').trim();
    if (details.length < 10) {
      return fail('Please describe what happened (at least 10 characters).');
    }
    const report = {
      id: makeId('rp'),
      reporterId: currentUser.id,
      targetType: 'TRANSACTION',
      targetId: transaction.id,
      reason: 'Exchange did not take place',
      details,
      status: 'OPEN',
      createdAt: nowIso(),
      resolvedBy: null,
      resolvedAt: null,
      resolution: '',
    };
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.map((item) =>
        item.id === transactionId
          ? { ...item, status: 'DISPUTED', disputeReason: details }
          : item,
      ),
      reports: [report, ...prev.reports],
    }));
    return { ok: true, report };
  };

  // --------------------------------------------------------------------------
  // REVIEWS - one review per person per completed transaction
  // Rules: only an authenticated member can review, never their own profile,
  // one review per reviewer per completed transaction, and every review is
  // linked to a transaction. Review fields match the planned database model.
  // --------------------------------------------------------------------------
  const addReview = ({ transactionId, rating, comment }) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can leave reviews.');
    }
    const transaction = data.transactions.find((item) => item.id === transactionId);
    if (!transaction) return fail('Transaction not found.');
    if (transaction.status !== 'COMPLETED') {
      return fail('Reviews can only be left for completed exchanges.');
    }

    const isBuyer = transaction.buyerId === currentUser.id;
    const isSeller = transaction.sellerId === currentUser.id;
    if (!isBuyer && !isSeller) {
      return fail('Only the buyer and seller of this exchange can leave a review.');
    }

    const reviewedUserId = isBuyer ? transaction.sellerId : transaction.buyerId;
    if (reviewedUserId === currentUser.id) {
      return fail('You cannot review your own profile.');
    }

    if (
      data.reviews.some(
        (review) =>
          review.transactionId === transactionId && review.reviewerId === currentUser.id,
      )
    ) {
      return fail('You have already reviewed this transaction.');
    }

    const value = Number(rating);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      return fail('Please choose a rating from 1 to 5 stars.');
    }
    const text = (comment || '').trim();
    if (text.length < 5) return fail('Please write a short comment (at least 5 characters).');

    const review = {
      id: makeId('r'),
      transactionId,
      reviewerId: currentUser.id,
      reviewedUserId,
      rating: value,
      comment: text,
      createdAt: nowIso(),
    };
    setData((prev) => ({ ...prev, reviews: [...prev.reviews, review] }));
    return { ok: true, review };
  };

  // --------------------------------------------------------------------------
  // SELLER APPLICATIONS
  // --------------------------------------------------------------------------
  const submitSellerApplication = (values) => {
    if (!currentUser || currentUser.status !== 'ACTIVE') {
      return fail('Only active accounts can submit a seller application.');
    }
    if (currentUser.role === 'ADMIN') {
      return fail('Administrator accounts cannot apply to become sellers.');
    }
    if (currentUser.role === 'SELLER') {
      return fail('Your account is already an approved seller.');
    }
    const lastName = (values.lastName || '').trim();
    const identityNumber = (values.identityNumber || '').trim();
    const city = values.city || '';
    const neighborhood = (values.neighborhood || '').trim();
    if (!lastName) return fail('Last name is required.');
    if (identityNumber.length < 6) {
      return fail('Please enter a valid identity document number (at least 6 characters).');
    }
    if (!city) return fail('Please choose a city.');
    if (!neighborhood) return fail('Neighborhood is required.');

    const existing = data.sellerApplications.find((item) => item.userId === currentUser.id);
    if (existing && existing.status === 'PENDING') {
      return fail('Your application is already awaiting review.');
    }
    if (existing && existing.status === 'APPROVED') {
      return fail('Your seller application has already been approved.');
    }

    if (existing) {
      // A rejected applicant may correct their details and apply again.
      setData((prev) => ({
        ...prev,
        sellerApplications: prev.sellerApplications.map((item) =>
          item.userId === currentUser.id
            ? {
                ...item,
                lastName,
                identityNumber,
                city,
                neighborhood,
                status: 'PENDING',
                submittedAt: nowIso(),
                reviewedAt: null,
                reviewedBy: null,
                reviewNote: '',
              }
            : item,
        ),
      }));
      return { ok: true, resubmitted: true };
    }

    const application = {
      id: makeId('sa'),
      userId: currentUser.id,
      lastName,
      identityNumber,
      city,
      neighborhood,
      status: 'PENDING',
      submittedAt: nowIso(),
      reviewedAt: null,
      reviewedBy: null,
      reviewNote: '',
    };
    setData((prev) => ({
      ...prev,
      sellerApplications: [application, ...prev.sellerApplications],
    }));
    return { ok: true };
  };

  const reviewSellerApplication = (applicationId, decision, note = '') => {
    const error = adminError();
    if (error) return fail(error);
    const application = data.sellerApplications.find((item) => item.id === applicationId);
    if (!application) return fail('Application not found.');
    if (application.status !== 'PENDING') return fail('This application has already been reviewed.');
    if (!['APPROVED', 'REJECTED'].includes(decision)) return fail('Invalid decision.');
    const applicant = data.users.find((user) => user.id === application.userId);
    if (decision === 'APPROVED' && (!applicant || applicant.status !== 'ACTIVE')) {
      return fail('This applicant account is not active, so it cannot be approved.');
    }
    const timestamp = nowIso();
    setData((prev) => ({
      ...prev,
      sellerApplications: prev.sellerApplications.map((item) =>
        item.id === applicationId
          ? {
              ...item,
              status: decision,
              reviewedAt: timestamp,
              reviewedBy: currentUser.id,
              reviewNote: (note || '').trim(),
            }
          : item,
      ),
      // Approval upgrades the buyer to SELLER. Rejection leaves the buyer account untouched.
      users:
        decision === 'APPROVED'
          ? prev.users.map((user) =>
              user.id === application.userId ? { ...user, role: 'SELLER' } : user,
            )
          : prev.users,
    }));
    return { ok: true };
  };

  // --------------------------------------------------------------------------
  // REPORTS & MODERATION
  // --------------------------------------------------------------------------
  const submitReport = ({ targetType, targetId, reason, details }) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can submit reports.');
    }
    if (!['ITEM', 'USER'].includes(targetType)) return fail('Invalid report type.');
    if (!reason) return fail('Please choose a reason.');
    const text = (details || '').trim();
    if (text.length < 10) return fail('Please describe the problem (at least 10 characters).');

    if (targetType === 'ITEM') {
      const item = data.items.find((item) => item.id === targetId);
      if (!item) return fail('Please choose an item to report.');
      if (item.sellerId === currentUser.id) return fail('You cannot report your own item.');
      if (item.status === 'UNAVAILABLE') return fail('This item is already unavailable.');
    } else {
      const target = data.users.find((user) => user.id === targetId);
      if (!target) return fail('Please choose the user you want to report.');
      if (target.id === currentUser.id) return fail('You cannot report yourself.');
      if (target.role === 'ADMIN') return fail('Administrator accounts cannot be reported.');
    }

    const report = {
      id: makeId('rp'),
      reporterId: currentUser.id,
      targetType,
      targetId,
      reason,
      details: text,
      status: 'OPEN',
      createdAt: nowIso(),
      resolvedBy: null,
      resolvedAt: null,
      resolution: '',
    };
    setData((prev) => ({ ...prev, reports: [report, ...prev.reports] }));
    return { ok: true, report };
  };

  /**
   * Resolve an OPEN report. `action` is one of:
   * DISMISS | REMOVE_ITEM | SUSPEND_USER | BAN_USER
   */
  const resolveReport = ({ reportId, action }) => {
    const error = adminError();
    if (error) return fail(error);
    const report = data.reports.find((item) => item.id === reportId);
    if (!report) return fail('Report not found.');
    if (report.status !== 'OPEN') return fail('This report has already been closed.');

    const timestamp = nowIso();
    let status = 'RESOLVED';
    let resolution = '';
    let itemIdToRemove = null;
    let userUpdate = null;

    if (action === 'DISMISS') {
      status = 'DISMISSED';
      resolution = 'Report dismissed: no violation of EMFBAI rules was found.';
    } else if (action === 'REMOVE_ITEM') {
      let itemId = null;
      if (report.targetType === 'ITEM') itemId = report.targetId;
      if (report.targetType === 'TRANSACTION') {
        itemId =
          data.transactions.find((item) => item.id === report.targetId)?.itemId || null;
      }
      const item = data.items.find((item) => item.id === itemId);
      if (!item) return fail('The reported item no longer exists.');
      if (item.status === 'SOLD') return fail('Sold items cannot be made unavailable.');
      if (item.status === 'UNAVAILABLE') return fail('This item is already unavailable.');
      itemIdToRemove = item.id;
      resolution = `Item "${item.title}" was marked unavailable by administration.`;
    } else if (action === 'SUSPEND_USER' || action === 'BAN_USER') {
      let userId = null;
      if (report.targetType === 'USER') userId = report.targetId;
      if (report.targetType === 'ITEM') {
        userId = data.items.find((item) => item.id === report.targetId)?.sellerId || null;
      }
      if (report.targetType === 'TRANSACTION') {
        userId = data.transactions.find((item) => item.id === report.targetId)?.sellerId || null;
      }
      const user = data.users.find((item) => item.id === userId);
      if (!user) return fail('The reported user no longer exists.');
      if (user.role === 'ADMIN') return fail('Administrator accounts cannot be moderated.');
      if (user.status === 'BANNED') return fail('This account is already permanently banned.');
      const nextStatus = action === 'SUSPEND_USER' ? 'SUSPENDED' : 'BANNED';
      if (user.status === nextStatus) {
        return fail(`This account is already ${nextStatus.toLowerCase()}.`);
      }
      userUpdate = { userId: user.id, status: nextStatus };
      resolution =
        action === 'SUSPEND_USER'
          ? `${user.firstName}'s account was suspended.`
          : `${user.firstName}'s account was permanently banned.`;
    } else {
      return fail('Unknown moderation action.');
    }

    setData((prev) => ({
      ...prev,
      reports: prev.reports.map((item) =>
        item.id === reportId
          ? { ...item, status, resolution, resolvedBy: currentUser.id, resolvedAt: timestamp }
          : item,
      ),
      items: itemIdToRemove
        ? prev.items.map((item) =>
            item.id === itemIdToRemove
              ? { ...item, status: 'UNAVAILABLE', moderatedAt: timestamp }
              : item,
          )
        : prev.items,
      users: userUpdate
        ? prev.users.map((user) =>
            user.id === userUpdate.userId ? { ...user, status: userUpdate.status } : user,
          )
        : prev.users,
    }));
    return { ok: true };
  };

  // --------------------------------------------------------------------------
  // SUPPORT MESSAGES
  // --------------------------------------------------------------------------
  const submitSupportMessage = ({ subject, category, message }) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can contact support.');
    }
    const cleanSubject = (subject || '').trim();
    const cleanMessage = (message || '').trim();
    if (cleanSubject.length < 3) return fail('Please enter a subject (at least 3 characters).');
    if (!SUPPORT_CATEGORIES.includes(category)) return fail('Please choose a category.');
    if (cleanMessage.length < 10) {
      return fail('Please describe your request (at least 10 characters).');
    }
    const item = {
      id: makeId('sp'),
      userId: currentUser.id,
      subject: cleanSubject,
      category,
      message: cleanMessage,
      status: 'OPEN',
      createdAt: nowIso(),
      adminReply: '',
      repliedAt: null,
      repliedBy: null,
    };
    setData((prev) => ({ ...prev, supportMessages: [item, ...prev.supportMessages] }));
    return { ok: true, item };
  };

  const replySupportMessage = (supportId, reply) => {
    const error = adminError();
    if (error) return fail(error);
    const item = data.supportMessages.find((message) => message.id === supportId);
    if (!item) return fail('Support request not found.');
    if (item.status === 'CLOSED') return fail('This request is closed and cannot be edited.');
    const text = (reply || '').trim();
    if (text.length < 5) return fail('Please write a reply (at least 5 characters).');
    setData((prev) => ({
      ...prev,
      supportMessages: prev.supportMessages.map((message) =>
        message.id === supportId
          ? {
              ...message,
              adminReply: text,
              repliedAt: nowIso(),
              repliedBy: currentUser.id,
              status: 'ANSWERED',
            }
          : message,
      ),
    }));
    return { ok: true };
  };

  const closeSupportMessage = (supportId) => {
    const error = adminError();
    if (error) return fail(error);
    const item = data.supportMessages.find((message) => message.id === supportId);
    if (!item) return fail('Support request not found.');
    if (item.status === 'CLOSED') return fail('This request is already closed.');
    setData((prev) => ({
      ...prev,
      supportMessages: prev.supportMessages.map((message) =>
        message.id === supportId ? { ...message, status: 'CLOSED' } : message,
      ),
    }));
    return { ok: true };
  };

  // --------------------------------------------------------------------------
  // ADMIN — USERS
  // --------------------------------------------------------------------------
  /** status: SUSPENDED (temporary, can be reactivated) | ACTIVE | BANNED (permanent) */
  const setUserStatus = (userId, status) => {
    const error = adminError();
    if (error) return fail(error);
    const user = data.users.find((item) => item.id === userId);
    if (!user) return fail('User not found.');
    if (user.role === 'ADMIN') return fail('Administrator accounts cannot be suspended or banned.');
    if (user.status === status) return fail('This account already has that status.');
    if (user.status === 'BANNED') {
      return fail('Permanently banned accounts cannot be changed.');
    }
    setData((prev) => ({
      ...prev,
      users: prev.users.map((item) => (item.id === userId ? { ...item, status } : item)),
    }));
    return { ok: true };
  };

  const suspendUser = (userId) => setUserStatus(userId, 'SUSPENDED');
  const reactivateUser = (userId) => setUserStatus(userId, 'ACTIVE');
  const banUser = (userId) => setUserStatus(userId, 'BANNED');

  // --------------------------------------------------------------------------
  // ADMIN — ITEMS
  // --------------------------------------------------------------------------
  const removeItem = (itemId) => {
    const error = adminError();
    if (error) return fail(error);
    const item = data.items.find((item) => item.id === itemId);
    if (!item) return fail('Item not found.');
    if (item.status === 'SOLD') return fail('Sold items cannot be made unavailable.');
    if (item.moderatedAt) return fail('This item is already unavailable due to moderation.');
    const timestamp = nowIso();
    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, status: 'UNAVAILABLE', moderatedAt: timestamp } : item,
      ),
    }));
    return { ok: true };
  };

  const restoreItem = (itemId) => {
    const error = adminError();
    if (error) return fail(error);
    const item = data.items.find((item) => item.id === itemId);
    if (!item) return fail('Item not found.');
    if (item.status !== 'UNAVAILABLE' || !item.moderatedAt) {
      return fail('Only items made unavailable by moderation can be restored.');
    }
    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, status: 'ACTIVE', moderatedAt: null } : item,
      ),
    }));
    return { ok: true };
  };

  // --------------------------------------------------------------------------
  // ADMIN — CATEGORIES
  // --------------------------------------------------------------------------
  const addCategory = (name, appliesTo) => {
    const error = adminError();
    if (error) return fail(error);
    const cleanName = (name || '').trim();
    if (cleanName.length < 2) return fail('Category name must be at least 2 characters.');
    if (!['OBJECT', 'SERVICE', 'BOTH'].includes(appliesTo)) {
      return fail('Choose whether the category is for objects, services or both.');
    }
    if (data.categories.some((item) => item.name.toLowerCase() === cleanName.toLowerCase())) {
      return fail('A category with this name already exists.');
    }
    let slug = toSlug(cleanName);
    if (!slug) return fail('Please enter a valid category name.');
    if (data.categories.some((item) => item.slug === slug)) {
      slug = `${slug}-${Date.now().toString(36).slice(-3)}`;
    }
    const category = { id: makeId('cat'), name: cleanName, slug, appliesTo };
    setData((prev) => ({ ...prev, categories: [...prev.categories, category] }));
    return { ok: true, category };
  };

  const renameCategory = (categoryId, name) => {
    const error = adminError();
    if (error) return fail(error);
    const category = data.categories.find((item) => item.id === categoryId);
    if (!category) return fail('Category not found.');
    const cleanName = (name || '').trim();
    if (cleanName.length < 2) return fail('Category name must be at least 2 characters.');
    if (
      data.categories.some(
        (item) => item.id !== categoryId && item.name.toLowerCase() === cleanName.toLowerCase(),
      )
    ) {
      return fail('A category with this name already exists.');
    }
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((item) =>
        item.id === categoryId ? { ...item, name: cleanName } : item,
      ),
    }));
    return { ok: true };
  };

  const deleteCategory = (categoryId) => {
    const error = adminError();
    if (error) return fail(error);
    const category = data.categories.find((item) => item.id === categoryId);
    if (!category) return fail('Category not found.');
    if (data.items.some((item) => item.categoryId === categoryId)) {
      return fail('This category is used by existing items and cannot be deleted.');
    }
    setData((prev) => ({
      ...prev,
      categories: prev.categories.filter((item) => item.id !== categoryId),
    }));
    return { ok: true };
  };

  const value = {
    // state
    data,
    currentUser,
    toast,
    showToast,
    clearToast,
    // auth
    login,
    logout,
    register,
    requestPasswordReset,
    issueResetToken,
    completePasswordReset,
    // items
    createItem,
    updateItem,
    setItemStatus,
    deleteItem,
    // messaging
    getOrCreateConversation,
    sendMessage,
    markConversationRead,
    // offers
    createOffer,
    respondToOffer,
    // transactions & reviews
    completeTransaction,
    disputeTransaction,
    addReview,
    // seller application
    submitSellerApplication,
    // reports & moderation
    submitReport,
    resolveReport,
    // support
    submitSupportMessage,
    replySupportMessage,
    closeSupportMessage,
    // admin
    reviewSellerApplication,
    suspendUser,
    reactivateUser,
    banUser,
    removeItem,
    restoreItem,
    addCategory,
    renameCategory,
    deleteCategory,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside <AppProvider>.');
  return context;
}

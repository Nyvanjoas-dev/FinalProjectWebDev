import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createInitialData } from '../data/initialData';
import { CATEGORIES } from '../utils/constants';
import { isMarketplaceParticipant } from '../utils/marketplace';
import { api, clearToken, getToken, isApiMode, setToken } from '../lib/api';

// ============================================================================
// EMFBAI — application state and actions
// ----------------------------------------------------------------------------
// Keeps the application data in React state and exposes the actions used by the UI.
// By default everything is local demo data. When VITE_API_URL is configured the
// same actions talk to the Express/Prisma API and rebuild the local state from it.
// ============================================================================

const AppContext = createContext(null);

const nowIso = () => new Date().toISOString();
const fail = (error) => ({ ok: false, error });

const emptyData = () => ({
  users: [],
  sellerApplications: [],
  items: [],
  conversations: [],
  messages: [],
  offers: [],
});

/** Merge two collections by id, keeping the last value for duplicates. */
function upsertById(existing, incoming) {
  const byId = new Map(existing.map((entry) => [entry.id, entry]));
  incoming.forEach((entry) => {
    if (entry && entry.id) byId.set(entry.id, entry);
  });
  return [...byId.values()];
}

// The API never returns a password. An empty placeholder keeps the shape of the
// demo user objects consistent; it is never used for authentication.
const normalizeUser = (user) => (user ? { ...user, password: '' } : null);
const normalizeItem = (item) => ({
  ...item,
  price: item.price == null ? null : Number(item.price),
  adminDisabled: !!item.adminDisabled,
});
const normalizeMessage = (message) => ({
  ...message,
  readBy: Array.isArray(message.readBy) ? message.readBy : [],
});
const normalizeOffer = (offer) => ({
  ...offer,
  amount: offer.amount == null ? null : Number(offer.amount),
});

let idCounter = 0;
function makeId(prefix) {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

/** Shared validation and normalisation for creating and editing items. */
function prepareItemFields(values) {
  const type = values.type;
  if (!['OBJECT', 'SERVICE'].includes(type)) return { error: 'Please choose an item type.' };

  const title = (values.title || '').trim();
  const description = (values.description || '').trim();
  if (title.length < 5) return { error: 'The title must be at least 5 characters long.' };

  const category = CATEGORIES.find(
    (item) => item.id === values.categoryId && (item.appliesTo === type || item.appliesTo === 'BOTH'),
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
  const [data, setData] = useState(() => (isApiMode ? emptyData() : createInitialData()));
  const [currentUserId, setCurrentUserId] = useState(null);
  const [toast, setToast] = useState(null);
  const bootedRef = useRef(false);

  const currentUser = useMemo(
    () => data.users.find((user) => user.id === currentUserId) || null,
    [data.users, currentUserId],
  );

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ id: `${Date.now()}-${Math.random()}`, message, tone });
  }, []);
  const clearToast = useCallback(() => setToast(null), []);

  const adminError = () => {
    if (!currentUser || currentUser.role !== 'ADMIN' || currentUser.disabled) {
      return 'Only administrators can perform this action.';
    }
    return null;
  };

  /** Rebuild the local collections from the API. `activeUser` avoids stale data after login. */
  const refresh = useCallback(
    async (activeUser) => {
      if (!isApiMode) return;
      const user = activeUser === undefined ? currentUser : activeUser;

      try {
        const next = emptyData();
        const addUser = (candidate) => {
          if (candidate && candidate.id) next.users = upsertById(next.users, [normalizeUser(candidate)]);
        };

        const itemsResult = await api.get('/items?pageSize=48');
        next.items = upsertById([], (itemsResult.items || []).map(normalizeItem));

        if (user) {
          addUser(user);

          // Conversations and seller applications are participant routes; admins
          // manage the marketplace through the /admin endpoints instead.
          if (user.role !== 'ADMIN') {
            const conversationsResult = await api.get('/conversations');
            next.conversations = upsertById(
              [],
              (conversationsResult.conversations || []).map((conversation) => ({ ...conversation })),
            );

            await Promise.all(
              next.conversations.map(async (conversation) => {
                addUser(conversation.buyer);
                addUser(conversation.seller);
                addUser(conversation.item?.seller);
                if (conversation.item) {
                  next.items = upsertById(next.items, [normalizeItem(conversation.item)]);
                }

                // GET /conversations/:id also marks the thread as read on the server.
                const detail = await api.get(`/conversations/${conversation.id}`);
                const detailConversation = detail.conversation;
                if (detailConversation) {
                  next.conversations = upsertById(next.conversations, [
                    { ...conversation, ...detailConversation },
                  ]);
                  addUser(detailConversation.buyer);
                  addUser(detailConversation.seller);
                  if (detailConversation.item) {
                    next.items = upsertById(next.items, [normalizeItem(detailConversation.item)]);
                    addUser(detailConversation.item.seller);
                  }
                }

                // API offers only carry a conversationId; restore the ids used by the UI.
                const offers = (detail.offers || []).map((offer) =>
                  normalizeOffer({
                    ...offer,
                    itemId: conversation.itemId,
                    buyerId: conversation.buyerId,
                    sellerId: conversation.sellerId,
                  }),
                );
                next.messages = upsertById(next.messages, (detail.messages || []).map(normalizeMessage));
                next.offers = upsertById(next.offers, offers);
              }),
            );

            const applicationResult = await api.get('/seller-application/me');
            if (applicationResult.application) {
              next.sellerApplications = upsertById(next.sellerApplications, [
                applicationResult.application,
              ]);
              addUser(applicationResult.application.user);
            }
          }

          if (user.role === 'SELLER') {
            const sellerResult = await api.get('/seller/items');
            (sellerResult.items || []).forEach((item) => {
              next.items = upsertById(next.items, [normalizeItem(item)]);
              addUser(item.seller);
            });
          }

          if (user.role === 'ADMIN') {
            const [usersResult, itemsResultAdmin, applicationsResult] = await Promise.all([
              api.get('/admin/users'),
              api.get('/admin/items'),
              api.get('/admin/seller-applications'),
            ]);
            next.users = upsertById(next.users, (usersResult.users || []).map(normalizeUser));
            next.items = upsertById(next.items, (itemsResultAdmin.items || []).map(normalizeItem));
            next.sellerApplications = upsertById(
              next.sellerApplications,
              (applicationsResult.applications || []).map((application) => application),
            );
            (usersResult.users || []).forEach((listedUser) => {
              if (listedUser.application) {
                next.sellerApplications = upsertById(next.sellerApplications, [listedUser.application]);
              }
            });
          }
        }

        setData(next);
      } catch (error) {
        if (error && (error.status === 401 || error.status === 403)) {
          clearToken();
          setCurrentUserId(null);
          setData(emptyData());
        }
        // Other errors leave the previous data in place so the UI stays usable.
      }
    },
    [currentUser],
  );

  // Restore the session once on mount. The ref prevents a double run in StrictMode.
  useEffect(() => {
    if (!isApiMode || bootedRef.current) return;
    bootedRef.current = true;
    (async () => {
      let user = null;
      if (getToken()) {
        try {
          const result = await api.get('/auth/me');
          user = normalizeUser(result.user);
          setCurrentUserId(user.id);
        } catch {
          clearToken();
        }
      }
      await refresh(user);
    })();
  }, [refresh]);

  // --------------------------------------------------------------------------
  // AUTHENTICATION
  // --------------------------------------------------------------------------
  const login = async (email, password) => {
    if (isApiMode) {
      try {
        const result = await api.post('/auth/login', { email, password });
        const user = normalizeUser(result.user);
        setToken(result.token);
        setCurrentUserId(user.id);
        await refresh(user);
        return { ok: true, user };
      } catch (error) {
        return fail(error.message);
      }
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = data.users.find((item) => item.email.toLowerCase() === normalizedEmail);
    if (!user) return fail('No account was found with this email address.');
    if (user.password !== password) return fail('Incorrect password. Please try again.');
    if (user.disabled) return fail('This account has been disabled.');
    setCurrentUserId(user.id);
    return { ok: true, user };
  };

  const logout = async () => {
    if (isApiMode) {
      clearToken();
      setCurrentUserId(null);
      setData(emptyData());
    } else {
      setCurrentUserId(null);
    }
    return { ok: true };
  };

  const register = async ({ firstName, email, password }) => {
    if (isApiMode) {
      try {
        const result = await api.post('/auth/register', { firstName, email, password });
        const user = normalizeUser(result.user);
        setToken(result.token);
        setCurrentUserId(user.id);
        await refresh(user);
        return { ok: true, user };
      } catch (error) {
        return fail(error.message);
      }
    }

    const name = firstName.trim();
    const normalizedEmail = email.trim().toLowerCase();
    if (!name) return fail('First name is required.');
    if (!normalizedEmail) return fail('Email address is required.');
    if (password.length < 8) return fail('Password must be at least 8 characters long.');
    if (data.users.some((user) => user.email.toLowerCase() === normalizedEmail)) {
      return fail('An account with this email address already exists.');
    }

    // Public registration always creates a BUYER. Seller rights require a
    // separate application that an administrator approves manually.
    const newUser = {
      id: makeId('u'),
      firstName: name,
      email: normalizedEmail,
      password,
      role: 'BUYER',
      disabled: false,
      joinedAt: nowIso(),
    };
    setData((prev) => ({ ...prev, users: [...prev.users, newUser] }));
    setCurrentUserId(newUser.id);
    return { ok: true, user: newUser };
  };

  // --------------------------------------------------------------------------
  // ITEMS
  // --------------------------------------------------------------------------
  const createItem = async (values) => {
    if (!currentUser || currentUser.role !== 'SELLER' || currentUser.disabled) {
      return fail('Only approved sellers can publish items.');
    }
    const prepared = prepareItemFields(values);
    if (prepared.error) return fail(prepared.error);

    if (isApiMode) {
      try {
        const result = await api.post('/seller/items', prepared.fields);
        await refresh();
        return { ok: true, item: normalizeItem(result.item) };
      } catch (error) {
        return fail(error.message);
      }
    }

    const item = {
      id: makeId('l'),
      ...prepared.fields,
      sellerId: currentUser.id,
      status: 'ACTIVE',
      adminDisabled: false,
      createdAt: nowIso(),
    };
    setData((prev) => ({ ...prev, items: [item, ...prev.items] }));
    return { ok: true, item };
  };

  const updateItem = async (itemId, values) => {
    const item = data.items.find((candidate) => candidate.id === itemId);
    if (!item) return fail('Item not found.');
    if (!currentUser || currentUser.role !== 'SELLER' || currentUser.disabled || item.sellerId !== currentUser.id) {
      return fail('You can only edit your own items.');
    }
    if (item.adminDisabled) return fail('This item was hidden by an administrator and cannot be edited.');
    if (item.status === 'SOLD') return fail('Sold items can no longer be edited.');

    const prepared = prepareItemFields(values);
    if (prepared.error) return fail(prepared.error);

    if (isApiMode) {
      try {
        const result = await api.patch(`/seller/items/${itemId}`, prepared.fields);
        await refresh();
        return { ok: true, item: normalizeItem(result.item) };
      } catch (error) {
        return fail(error.message);
      }
    }

    setData((prev) => ({
      ...prev,
      items: prev.items.map((candidate) =>
        candidate.id === itemId ? { ...candidate, ...prepared.fields } : candidate,
      ),
    }));
    return { ok: true };
  };

  /** Seller status changes: ACTIVE -> UNAVAILABLE | SOLD, UNAVAILABLE -> ACTIVE. */
  const setItemStatus = async (itemId, status) => {
    const item = data.items.find((candidate) => candidate.id === itemId);
    if (!item) return fail('Item not found.');
    if (!currentUser || currentUser.role !== 'SELLER' || currentUser.disabled || item.sellerId !== currentUser.id) {
      return fail('You can only manage your own items.');
    }
    if (item.adminDisabled) {
      return fail('This item was hidden by an administrator and cannot be changed.');
    }
    if (item.status === 'SOLD') return fail('Sold items cannot be deactivated or reactivated.');

    const allowed = {
      ACTIVE: ['UNAVAILABLE', 'SOLD'],
      UNAVAILABLE: ['ACTIVE'],
      SOLD: [],
    };
    if (!(allowed[item.status] || []).includes(status)) {
      return fail('This status change is not allowed.');
    }

    if (isApiMode) {
      try {
        await api.patch(`/seller/items/${itemId}/status`, { status });
        await refresh();
        return { ok: true };
      } catch (error) {
        return fail(error.message);
      }
    }

    setData((prev) => ({
      ...prev,
      items: prev.items.map((candidate) =>
        candidate.id === itemId ? { ...candidate, status, adminDisabled: false } : candidate,
      ),
    }));
    return { ok: true };
  };

  // --------------------------------------------------------------------------
  // MESSAGING
  // --------------------------------------------------------------------------
  /** Returns the existing conversation for (item, buyer) or creates a new one. */
  const getOrCreateConversation = async (itemId) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can contact sellers.');
    }
    const item = data.items.find((candidate) => candidate.id === itemId);
    if (!item) return fail('Item not found.');
    if (item.sellerId === currentUser.id) return fail('This is your own item.');
    if (item.status !== 'ACTIVE' || item.adminDisabled) {
      return fail('This item is no longer available.');
    }

    if (isApiMode) {
      try {
        const result = await api.post('/conversations', { itemId });
        await refresh();
        return { ok: true, conversationId: result.conversationId };
      } catch (error) {
        return fail(error.message);
      }
    }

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

  const sendMessage = async (conversationId, text) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can send messages.');
    }
    const trimmed = text.trim();
    if (!trimmed) return fail('Write a message before sending.');
    const conversation = data.conversations.find((candidate) => candidate.id === conversationId);
    if (!conversation) return fail('Conversation not found.');
    if (![conversation.buyerId, conversation.sellerId].includes(currentUser.id)) {
      return fail('You are not part of this conversation.');
    }

    if (isApiMode) {
      try {
        const result = await api.post(`/conversations/${conversationId}/messages`, { text: trimmed });
        await refresh();
        return { ok: true, message: result.message };
      } catch (error) {
        return fail(error.message);
      }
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
      conversations: prev.conversations.map((candidate) =>
        candidate.id === conversationId ? { ...candidate, lastActivityAt: timestamp } : candidate,
      ),
    }));
    return { ok: true, message };
  };

  const markConversationRead = async (conversationId) => {
    if (!isMarketplaceParticipant(currentUser)) return { ok: true };

    if (isApiMode) {
      try {
        await api.get(`/conversations/${conversationId}`);
        await refresh();
      } catch {
        // Reading a thread is best-effort; never block the UI on it.
      }
      return { ok: true };
    }

    const userId = currentUser.id;
    setData((prev) => {
      const conversation = prev.conversations.find((candidate) => candidate.id === conversationId);
      if (!conversation || ![conversation.buyerId, conversation.sellerId].includes(userId)) {
        return prev;
      }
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
    return { ok: true };
  };

  // --------------------------------------------------------------------------
  // OFFERS
  // --------------------------------------------------------------------------
  const createOffer = async ({ itemId, amount, message }) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can make offers.');
    }
    const item = data.items.find((candidate) => candidate.id === itemId);
    if (!item) return fail('Item not found.');
    if (item.sellerId === currentUser.id) return fail('You cannot make an offer on your own item.');
    if (item.status !== 'ACTIVE' || item.adminDisabled) {
      return fail('This item is no longer available for offers.');
    }

    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      return fail('Enter an offer amount greater than zero.');
    }
    if (value > 1000000) return fail('The offer amount is too large.');

    if (isApiMode) {
      try {
        const result = await api.post('/offers', { itemId, amount: value, message: (message || '').trim() });
        await refresh();
        return { ok: true, conversationId: result.conversationId, offer: normalizeOffer(result.offer) };
      } catch (error) {
        return fail(error.message);
      }
    }

    const timestamp = nowIso();
    let conversation = data.conversations.find(
      (candidate) => candidate.itemId === itemId && candidate.buyerId === currentUser.id,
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

    if (
      data.offers.some(
        (offer) => offer.conversationId === conversation.id && offer.status === 'PENDING',
      )
    ) {
      return fail('There is already a pending offer in this conversation.');
    }

    const offer = {
      id: makeId('o'),
      conversationId: conversation.id,
      itemId,
      buyerId: currentUser.id,
      sellerId: item.sellerId,
      amount: value,
      message: (message || '').trim(),
      status: 'PENDING',
      createdAt: timestamp,
    };
    setData((prev) => ({
      ...prev,
      conversations: newConversation
        ? [newConversation, ...prev.conversations]
        : prev.conversations.map((candidate) =>
            candidate.id === conversation.id ? { ...candidate, lastActivityAt: timestamp } : candidate,
          ),
      offers: [...prev.offers, offer],
    }));
    return { ok: true, conversationId: conversation.id, offer };
  };

  /** Only the seller can accept or reject a pending buyer offer. */
  const respondToOffer = async (offerId, action) => {
    if (!isMarketplaceParticipant(currentUser)) {
      return fail('Only registered buyers and sellers can respond to offers.');
    }
    const offer = data.offers.find((candidate) => candidate.id === offerId);
    if (!offer) return fail('Offer not found.');
    if (offer.sellerId !== currentUser.id) return fail('Only the seller can respond to this offer.');
    if (offer.status !== 'PENDING') return fail('This offer is no longer awaiting a response.');
    if (!['ACCEPT', 'REJECT'].includes(action)) return fail('Invalid offer response.');

    const item = data.items.find((candidate) => candidate.id === offer.itemId);
    if (!item) return fail('Item not found.');

    if (isApiMode) {
      try {
        await api.post(`/offers/${offerId}/respond`, { action });
        await refresh();
        return { ok: true };
      } catch (error) {
        return fail(error.message);
      }
    }

    if (action === 'ACCEPT') {
      if (item.status !== 'ACTIVE' || item.adminDisabled) {
        return fail('This item is no longer available, so the offer cannot be accepted.');
      }
      const timestamp = nowIso();
      setData((prev) => ({
        ...prev,
        items: prev.items.map((candidate) =>
          candidate.id === item.id ? { ...candidate, status: 'SOLD' } : candidate,
        ),
        offers: prev.offers.map((candidate) => {
          if (candidate.id === offer.id) return { ...candidate, status: 'ACCEPTED' };
          if (candidate.itemId === item.id && candidate.status === 'PENDING') {
            return { ...candidate, status: 'REJECTED' };
          }
          return candidate;
        }),
        conversations: prev.conversations.map((candidate) =>
          candidate.id === offer.conversationId
            ? { ...candidate, lastActivityAt: timestamp }
            : candidate,
        ),
      }));
      return { ok: true };
    }

    const timestamp = nowIso();
    setData((prev) => ({
      ...prev,
      offers: prev.offers.map((candidate) =>
        candidate.id === offer.id ? { ...candidate, status: 'REJECTED' } : candidate,
      ),
      conversations: prev.conversations.map((candidate) =>
        candidate.id === offer.conversationId
          ? { ...candidate, lastActivityAt: timestamp }
          : candidate,
      ),
    }));
    return { ok: true };
  };

  // --------------------------------------------------------------------------
  // SELLER APPLICATIONS
  // --------------------------------------------------------------------------
  const submitSellerApplication = async (values) => {
    if (!currentUser || currentUser.disabled) {
      return fail('Only active accounts can submit a seller application.');
    }
    if (currentUser.role === 'ADMIN') {
      return fail('Administrator accounts cannot apply to become sellers.');
    }
    if (currentUser.role === 'SELLER') {
      return fail('Your account is already an approved seller.');
    }

    if (isApiMode) {
      try {
        const result = await api.post('/seller-applications', {
          lastName: (values.lastName || '').trim(),
          identityNumber: (values.identityNumber || '').trim(),
          city: values.city || '',
          neighborhood: (values.neighborhood || '').trim(),
        });
        await refresh();
        return { ok: true, resubmitted: !!result.resubmitted };
      } catch (error) {
        return fail(error.message);
      }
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
    if (existing?.status === 'PENDING') {
      return fail('Your application is already awaiting review.');
    }
    if (existing?.status === 'APPROVED') {
      return fail('Your seller application has already been approved.');
    }

    if (existing) {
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

  const reviewSellerApplication = async (applicationId, decision, note = '') => {
    const error = adminError();
    if (error) return fail(error);
    const application = data.sellerApplications.find((item) => item.id === applicationId);
    if (!application) return fail('Application not found.');
    if (application.status !== 'PENDING') return fail('This application has already been reviewed.');
    if (!['APPROVED', 'REJECTED'].includes(decision)) return fail('Invalid decision.');

    if (isApiMode) {
      try {
        await api.post(`/admin/seller-applications/${applicationId}/review`, {
          decision,
          note: (note || '').trim(),
        });
        await refresh();
        return { ok: true };
      } catch (error) {
        return fail(error.message);
      }
    }

    const applicant = data.users.find((user) => user.id === application.userId);
    if (decision === 'APPROVED' && (!applicant || applicant.disabled)) {
      return fail('This applicant account is disabled, so it cannot be approved.');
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
  // BASIC ADMINISTRATION
  // --------------------------------------------------------------------------
  const setUserDisabled = async (userId, disabled) => {
    const error = adminError();
    if (error) return fail(error);
    const user = data.users.find((candidate) => candidate.id === userId);
    if (!user) return fail('User not found.');
    if (user.role === 'ADMIN') return fail('Administrator accounts cannot be disabled.');
    const nextDisabled = Boolean(disabled);
    if (user.disabled === nextDisabled) {
      return fail(nextDisabled ? 'This account is already disabled.' : 'This account is already enabled.');
    }

    if (isApiMode) {
      try {
        await api.patch(`/admin/users/${userId}/status`, { disabled: nextDisabled });
        await refresh();
        return { ok: true };
      } catch (error) {
        return fail(error.message);
      }
    }

    setData((prev) => ({
      ...prev,
      users: prev.users.map((candidate) =>
        candidate.id === userId ? { ...candidate, disabled: nextDisabled } : candidate,
      ),
    }));
    return { ok: true };
  };

  const setAdminItemStatus = async (itemId, adminDisabled) => {
    const error = adminError();
    if (error) return fail(error);
    const item = data.items.find((candidate) => candidate.id === itemId);
    if (!item) return fail('Item not found.');
    const nextDisabled = Boolean(adminDisabled);
    if (item.adminDisabled === nextDisabled) {
      return fail(nextDisabled ? 'This item is already hidden.' : 'This item is already visible.');
    }

    if (isApiMode) {
      try {
        await api.patch(`/admin/items/${itemId}/status`, { adminDisabled: nextDisabled });
        await refresh();
        return { ok: true };
      } catch (error) {
        return fail(error.message);
      }
    }

    setData((prev) => ({
      ...prev,
      items: prev.items.map((candidate) =>
        candidate.id === itemId ? { ...candidate, adminDisabled: nextDisabled } : candidate,
      ),
    }));
    return { ok: true };
  };

  const value = {
    data,
    currentUser,
    toast,
    showToast,
    clearToast,
    login,
    logout,
    register,
    createItem,
    updateItem,
    setItemStatus,
    getOrCreateConversation,
    sendMessage,
    markConversationRead,
    createOffer,
    respondToOffer,
    submitSellerApplication,
    reviewSellerApplication,
    setUserDisabled,
    setAdminItemStatus,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside <AppProvider>.');
  return context;
}

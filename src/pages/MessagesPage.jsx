import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, MessageSquare, Send, Tag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getCategory,
  getConversationPartner,
  getPendingOffer,
  getUserById,
  isItemPublic,
} from '../utils/marketplace';
import { classNames, formatDateTime, formatMoney, formatPrice } from '../utils/format';
import ConversationList from '../components/ConversationList';
import ItemImagePlaceholder from '../components/ItemImagePlaceholder';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';
import OfferModal from '../components/OfferModal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';

function MessageBubble({ message, mine, senderName }) {
  return (
    <div className={classNames('message-row', mine && 'mine')}>
      <div className="message-bubble">
        <p className="message-text">{message.text}</p>
        <span className="message-meta">
          {mine ? 'You' : senderName} · {formatDateTime(message.createdAt)}
        </span>
      </div>
    </div>
  );
}

function OfferCard({ offer, buyer, viewerId, itemActive, onAccept, onReject }) {
  const mine = offer.buyerId === viewerId;
  const actionable = offer.status === 'PENDING' && !mine;

  return (
    <div className={classNames('offer-card', `offer-${offer.status.toLowerCase()}`)}>
      <div className="offer-card-head">
        <span className="offer-card-title">{mine ? 'Your offer' : `${buyer?.firstName || 'Buyer'}'s offer`}</span>
        <StatusBadge value={offer.status} />
      </div>
      <p className="offer-amount">{formatMoney(offer.amount)}</p>
      {offer.message && <p className="offer-message">“{offer.message}”</p>}
      <p className="offer-meta">
        {mine ? 'You' : buyer?.firstName || 'Buyer'} · {formatDateTime(offer.createdAt)}
      </p>

      {offer.status === 'PENDING' &&
        (actionable ? (
          <div className="offer-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onAccept(offer)}
              disabled={!itemActive}
              title={!itemActive ? 'This item is no longer available' : undefined}
            >
              Accept
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onReject(offer)}>
              Reject
            </button>
          </div>
        ) : (
          <p className="offer-waiting">
            <Clock size={14} aria-hidden="true" /> Waiting for the seller to respond.
          </p>
        ))}
    </div>
  );
}

export default function MessagesPage() {
  const { conversationId } = useParams();
  const {
    data,
    currentUser,
    sendMessage,
    markConversationRead,
    respondToOffer,
    createOffer,
    showToast,
  } = useApp();

  const [draft, setDraft] = useState('');
  const [offerOpen, setOfferOpen] = useState(false);
  const [acceptOffer, setAcceptOffer] = useState(null);
  const timelineRef = useRef(null);

  const conversation = data.conversations.find((item) => item.id === conversationId) || null;
  const isParticipant =
    !!conversation &&
    [conversation.buyerId, conversation.sellerId].includes(currentUser.id);

  const item = conversation
    ? data.items.find((candidate) => candidate.id === conversation.itemId) || null
    : null;
  const category = item ? getCategory(item.categoryId) : null;
  const partner = conversation
    ? getConversationPartner(data, conversation, currentUser.id)
    : null;
  const pendingOffer = conversation ? getPendingOffer(data, conversation.id) : null;

  const timeline = useMemo(() => {
    if (!conversation) return [];
    return [
      ...data.messages
        .filter((message) => message.conversationId === conversation.id)
        .map((message) => ({ kind: 'message', at: message.createdAt, item: message })),
      ...data.offers
        .filter((offer) => offer.conversationId === conversation.id)
        .map((offer) => ({ kind: 'offer', at: offer.createdAt, item: offer })),
    ].sort((a, b) => new Date(a.at) - new Date(b.at));
  }, [data.messages, data.offers, conversation]);

  useEffect(() => {
    if (isParticipant) void markConversationRead(conversationId);
    // markConversationRead is intentionally omitted because it changes with each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, isParticipant, currentUser.id]);

  useEffect(() => {
    const node = timelineRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [conversationId, timeline.length]);

  const conversations = data.conversations.filter(
    (candidate) =>
      candidate.buyerId === currentUser.id || candidate.sellerId === currentUser.id,
  );

  const handleSend = async (event) => {
    event.preventDefault();
    if (!draft.trim()) return;
    const result = await sendMessage(conversation.id, draft);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    setDraft('');
  };

  const handleReject = async (offer) => {
    const result = await respondToOffer(offer.id, 'REJECT');
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast('Offer rejected.');
  };

  const handleConfirmAccept = async () => {
    if (!acceptOffer) return;
    const result = await respondToOffer(acceptOffer.id, 'ACCEPT');
    setAcceptOffer(null);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast('Offer accepted. The item is now marked as sold.');
  };

  const handleNewOfferSend = async (amount, message) => {
    const result = await createOffer({ itemId: item.id, amount, message });
    if (result.ok) showToast('Offer sent.');
    return result;
  };

  const canMakeNewOffer =
    isParticipant &&
    currentUser.id === conversation.buyerId &&
    isItemPublic(item) &&
    !pendingOffer;

  const renderThread = () => {
    if (!conversation || !isParticipant || !item || !partner) {
      return (
        <section className="card conversation-placeholder">
          <span className="conversation-placeholder-icon">
            <MessageSquare size={26} />
          </span>
          <h2>{conversationId ? 'Conversation not found' : 'Select a conversation'}</h2>
          <p>
            {conversationId
              ? 'This conversation does not exist or you do not have access to it.'
              : 'Choose a conversation to read messages and respond to offers.'}
          </p>
          {conversationId && (
            <Link to="/messages" className="btn btn-primary">
              Back to messages
            </Link>
          )}
        </section>
      );
    }

    const buyer = getUserById(data, conversation.buyerId);

    return (
      <section className="card thread-panel" aria-label={`Conversation with ${partner.firstName}`}>
        <Link to="/messages" className="thread-back">
          <ArrowLeft size={16} /> All conversations
        </Link>

        <div className="thread-item">
          <Link to={`/items/${item.id}`} className="thread-item-thumb" aria-label={item.title}>
            <ItemImagePlaceholder
              categoryId={category?.id}
              appliesTo={item.type}
              variant="thumb"
            />
          </Link>
          <div className="thread-item-text">
            <Link to={`/items/${item.id}`} className="thread-item-title">
              {item.title}
            </Link>
            <p className="thread-item-meta">
              <span>{formatPrice(item)}</span>
              <span aria-hidden="true">·</span>
              <span>{item.type === 'OBJECT' ? 'Object' : 'Service'}</span>
              <StatusBadge value={item.status} />
              {item.adminDisabled && <span className="badge badge-red">Hidden by admin</span>}
            </p>
          </div>
          <div className="thread-partner">
            <Avatar firstName={partner.firstName} size="sm" />
            <div className="thread-partner-text">
              <Link to={`/profile/${partner.id}`} className="thread-partner-name">
                {partner.firstName}
              </Link>
              <span className="thread-partner-role">
                {currentUser.id === conversation.buyerId ? 'Seller' : 'Buyer'}
              </span>
            </div>
          </div>
        </div>

        {canMakeNewOffer && (
          <div className="thread-offer-bar">
            <p>You can send one offer at a time in this conversation.</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOfferOpen(true)}>
              <Tag size={15} />
              Make an offer
            </button>
          </div>
        )}

        <div className="thread-timeline" ref={timelineRef}>
          {timeline.length === 0 && (
            <p className="thread-empty">
              No messages yet. Say hello to {partner.firstName} to get the conversation started.
            </p>
          )}

          {timeline.map((entry) =>
            entry.kind === 'message' ? (
              <MessageBubble
                key={entry.item.id}
                message={entry.item}
                mine={entry.item.senderId === currentUser.id}
                senderName={getUserById(data, entry.item.senderId)?.firstName || 'Member'}
              />
            ) : (
              <OfferCard
                key={entry.item.id}
                offer={entry.item}
                buyer={buyer}
                viewerId={currentUser.id}
                itemActive={isItemPublic(item)}
                onAccept={setAcceptOffer}
                onReject={handleReject}
              />
            ),
          )}
        </div>

        <form className="thread-composer" onSubmit={handleSend}>
          <label className="sr-only" htmlFor="message-input">
            Write a message
          </label>
          <input
            id="message-input"
            className="input"
            type="text"
            placeholder={`Message ${partner.firstName}...`}
            autoComplete="off"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>
            <Send size={16} />
            Send
          </button>
        </form>
      </section>
    );
  };

  return (
    <div className="container page-section">
      <div
        className={classNames(
          'messages-layout',
          conversationId ? 'messages-layout-detail' : 'messages-layout-list',
        )}
      >
        <aside className="card conversations-panel">
          <div className="conversations-head">
            <h1>Messages</h1>
            <p>
              {conversations.length} {conversations.length === 1 ? 'conversation' : 'conversations'}
            </p>
          </div>
          {conversations.length > 0 ? (
            <ConversationList activeId={conversationId} />
          ) : (
            <EmptyState
              icon={MessageSquare}
              title="No conversations yet"
              description="Contact a seller from any item to start a conversation."
              action={
                <Link to="/explore" className="btn btn-primary btn-sm">
                  Explore items
                </Link>
              }
              compact
            />
          )}
        </aside>

        {renderThread()}
      </div>

      {offerOpen && conversation && item && (
        <OfferModal
          title="Make an offer"
          contextLabel={`${item.title} — listed at ${formatPrice(item)}`}
          hint="The seller can accept or reject your offer."
          submitLabel="Send offer"
          onSend={handleNewOfferSend}
          onClose={() => setOfferOpen(false)}
        />
      )}

      {acceptOffer && (
        <ConfirmDialog
          title="Accept this offer?"
          message={
            <>
              Accept <strong>{formatMoney(acceptOffer.amount)}</strong>? The item will be marked as
              sold and other pending offers for it will be rejected. Arrange the exchange directly
              with the buyer.
            </>
          }
          confirmLabel="Accept offer"
          onConfirm={handleConfirmAccept}
          onCancel={() => setAcceptOffer(null)}
        />
      )}
    </div>
  );
}

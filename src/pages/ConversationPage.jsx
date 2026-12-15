import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flag,
  MessageSquare,
  Send,
  Star,
  Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getCategory,
  getConversationPartner,
  getConversationTransaction,
  getPendingOffer,
  getTransactionReview,
  getUserById,
} from '../utils/marketplace';
import { classNames, formatDateTime, formatMoney, formatPrice } from '../utils/format';
import ConversationList from '../components/ConversationList';
import ItemImagePlaceholder from '../components/ItemImagePlaceholder';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';
import RatingStars from '../components/RatingStars';
import OfferModal from '../components/OfferModal';
import ReviewModal from '../components/ReviewModal';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';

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

function OfferCard({
  offer,
  creator,
  viewerId,
  buyerName,
  sellerName,
  itemActive,
  onAccept,
  onReject,
  onCounter,
}) {
  const mine = offer.createdBy === viewerId;
  const actionable = offer.status === 'PENDING' && !mine;
  const recipientName = offer.createdBy === offer.buyerId ? sellerName : buyerName;
  const kindLabel = offer.createdByRole === 'SELLER' ? 'counter-offer' : 'offer';

  return (
    <div className={classNames('offer-card', `offer-${offer.status.toLowerCase()}`)}>
      <div className="offer-card-head">
        <span className="offer-card-title">
          {mine ? 'Your' : `${creator?.firstName || 'Member'}'s`} {kindLabel}
        </span>
        <StatusBadge value={offer.status} />
      </div>
      <p className="offer-amount">{formatMoney(offer.amount)}</p>
      {offer.message && <p className="offer-message">“{offer.message}”</p>}
      <p className="offer-meta">
        {mine ? 'You' : creator?.firstName || 'Member'} · {formatDateTime(offer.createdAt)}
      </p>

      {offer.status === 'PENDING' &&
        (actionable ? (
          <div className="offer-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onAccept(offer)}
              disabled={!itemActive}
              title={!itemActive ? 'This item is no longer active' : undefined}
            >
              Accept
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onCounter(offer)}
              disabled={!itemActive}
              title={!itemActive ? 'This item is no longer active' : undefined}
            >
              Counter offer
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onReject(offer)}>
              Reject
            </button>
          </div>
        ) : (
          <p className="offer-waiting">
            <Clock size={14} aria-hidden="true" /> Waiting for {recipientName} to respond.
          </p>
        ))}
    </div>
  );
}

export default function ConversationPage() {
  const { conversationId } = useParams();
  const {
    data,
    currentUser,
    sendMessage,
    markConversationRead,
    respondToOffer,
    createOffer,
    completeTransaction,
    disputeTransaction,
    addReview,
    showToast,
  } = useApp();

  const [draft, setDraft] = useState('');
  const [offerModal, setOfferModal] = useState(null); // { mode: 'new' } | { mode: 'counter', offer }
  const [acceptOffer, setAcceptOffer] = useState(null);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeError, setDisputeError] = useState('');
  const timelineRef = useRef(null);

  const conversation = data.conversations.find((item) => item.id === conversationId) || null;
  const isParticipant =
    !!conversation &&
    [conversation.buyerId, conversation.sellerId].includes(currentUser.id);

  const item = conversation
    ? data.items.find((item) => item.id === conversation.itemId) || null
    : null;
  const category = item ? getCategory(data, item.categoryId) : null;
  const partner = conversation
    ? getConversationPartner(data, conversation, currentUser.id)
    : null;
  const transaction = conversation ? getConversationTransaction(data, conversation.id) : null;
  const pendingOffer = conversation ? getPendingOffer(data, conversation.id) : null;

  const timeline = useMemo(() => {
    if (!conversation) return [];
    const items = [
      ...data.messages
        .filter((message) => message.conversationId === conversation.id)
        .map((message) => ({ kind: 'message', at: message.createdAt, item: message })),
      ...data.offers
        .filter((offer) => offer.conversationId === conversation.id)
        .map((offer) => ({ kind: 'offer', at: offer.createdAt, item: offer })),
    ];
    return items.sort((a, b) => new Date(a.at) - new Date(b.at));
  }, [data.messages, data.offers, conversation]);

  // Mark incoming messages as read whenever the conversation is opened.
  useEffect(() => {
    if (isParticipant) markConversationRead(conversationId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, isParticipant, currentUser.id]);

  // Keep the newest message / offer visible.
  useEffect(() => {
    const node = timelineRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [conversationId, timeline.length, transaction?.status]);

  if (!conversation || !isParticipant || !item || !partner) {
    return (
      <div className="container page-section">
        <div className="messages-layout messages-layout-detail">
          <aside className="card conversations-panel">
            <div className="conversations-head">
              <h1>Messages</h1>
            </div>
            <ConversationList activeId={conversationId} />
          </aside>
          <section className="card conversation-placeholder">
            <span className="conversation-placeholder-icon">
              <MessageSquare size={26} />
            </span>
            <h2>Conversation not found</h2>
            <p>This conversation does not exist or you do not have access to it.</p>
            <Link to="/messages" className="btn btn-primary">
              Back to messages
            </Link>
          </section>
        </div>
      </div>
    );
  }

  const isBuyer = currentUser.id === conversation.buyerId;
  const isSeller = currentUser.id === conversation.sellerId;
  const itemActive = item.status === 'ACTIVE';
  const canMakeNewOffer = isBuyer && itemActive && !transaction && !pendingOffer;

  const myReview = transaction
    ? getTransactionReview(data, transaction.id, currentUser.id)
    : null;
  const otherReview = transaction
    ? getTransactionReview(data, transaction.id, partner.id)
    : null;

  // ------------------------------------------------------------- Handlers
  const handleSend = (event) => {
    event.preventDefault();
    if (!draft.trim()) return;
    const result = sendMessage(conversation.id, draft);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    setDraft('');
  };

  const handleReject = (offer) => {
    const result = respondToOffer(offer.id, 'REJECT');
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast('Offer rejected.');
  };

  const handleConfirmAccept = () => {
    if (!acceptOffer) return;
    const result = respondToOffer(acceptOffer.id, 'ACCEPT');
    setAcceptOffer(null);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast('Offer accepted. Arrange the exchange directly with the other party.');
  };

  const handleCounterSend = (amount, message) => {
    const result = respondToOffer(offerModal.offer.id, 'COUNTER', { amount, message });
    if (result.ok) showToast('Counter-offer sent.');
    return result;
  };

  const handleNewOfferSend = (amount, message) => {
    const result = createOffer({ itemId: item.id, amount, message });
    if (result.ok) showToast('Offer sent.');
    return result;
  };

  const handleComplete = () => {
    const result = completeTransaction(transaction.id);
    setCompleteOpen(false);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast('Exchange completed. The item is now marked as sold.');
  };

  const handleReviewSubmit = (rating, comment) => {
    const result = addReview({ transactionId: transaction.id, rating, comment });
    if (result.ok) showToast('Review submitted. Thank you for building trust on EMFBAI.');
    return result;
  };

  const closeDispute = () => {
    setDisputeOpen(false);
    setDisputeError('');
  };

  const handleDisputeSubmit = (event) => {
    event.preventDefault();
    setDisputeError('');
    const result = disputeTransaction(transaction.id, disputeReason);
    if (!result.ok) {
      setDisputeError(result.error);
      return;
    }
    setDisputeReason('');
    setDisputeOpen(false);
    showToast('Report submitted. An administrator will review the exchange.', 'success');
  };

  return (
    <div className="container page-section">
      <div className="messages-layout messages-layout-detail">
        {/* ------------------------------------------------- Conversation list */}
        <aside className="card conversations-panel">
          <div className="conversations-head">
            <h1>Messages</h1>
            <Link to="/messages" className="text-link text-link-sm">
              All conversations
            </Link>
          </div>
          <ConversationList activeId={conversation.id} />
        </aside>

        {/* ------------------------------------------------------ Active thread */}
        <section className="card thread-panel" aria-label={`Conversation with ${partner.firstName}`}>
          <Link to="/messages" className="thread-back">
            <ArrowLeft size={16} /> All conversations
          </Link>

          {/* Item reference */}
          <div className="thread-item">
            <Link
              to={`/items/${item.id}`}
              className="thread-item-thumb"
              aria-label={item.title}
            >
              <ItemImagePlaceholder
                slug={category?.slug}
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
              </p>
            </div>
            <div className="thread-partner">
              <Avatar firstName={partner.firstName} size="sm" />
              <div className="thread-partner-text">
                <Link to={`/profile/${partner.id}`} className="thread-partner-name">
                  {partner.firstName}
                </Link>
                <span className="thread-partner-role">{isBuyer ? 'Seller' : 'Buyer'}</span>
              </div>
            </div>
          </div>

          {/* ------------------------------------- Agreement / transaction panel */}
          {transaction && (
            <section
              className={classNames(
                'transaction-panel',
                `transaction-${transaction.status.toLowerCase()}`,
              )}
              aria-label="Agreement and exchange"
            >
              <div className="transaction-head">
                <div className="transaction-title-row">
                  <h2 className="card-section-title">Agreement</h2>
                  <StatusBadge value={transaction.status} />
                </div>
                <p className="transaction-price">{formatMoney(transaction.agreedPrice)}</p>
              </div>

              {transaction.status === 'AGREED' && (
                <div className="transaction-body">
                  <p>
                    You and {partner.firstName} agreed on{' '}
                    <strong>{formatMoney(transaction.agreedPrice)}</strong>. Arrange the exchange
                    directly between you — EMFBAI does not handle payment or delivery.{' '}
                    {isSeller
                      ? 'Once the exchange is done, confirm it below.'
                      : `${partner.firstName} will confirm once the exchange is completed.`}
                  </p>
                  {isSeller ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setCompleteOpen(true)}
                    >
                      <CheckCircle2 size={16} />
                      Mark exchange as completed
                    </button>
                  ) : (
                    <p className="transaction-wait">
                      <Clock size={15} aria-hidden="true" />
                      Waiting for {partner.firstName} to confirm the exchange. If it never happens,
                      you can report it after it is marked as completed.
                    </p>
                  )}
                </div>
              )}

              {transaction.status === 'COMPLETED' && (
                <div className="transaction-body">
                  <p>
                    Exchange completed on {formatDateTime(transaction.completedAt)}.
                    {myReview
                      ? ' Your review has been submitted.'
                      : ` You can now leave a review for ${partner.firstName}.`}
                  </p>
                  {otherReview && (
                    <p className="transaction-review-note">
                      <Star size={14} aria-hidden="true" />
                      {partner.firstName} rated this exchange {otherReview.rating}/5.
                    </p>
                  )}

                  <div className="transaction-actions">
                    {myReview ? (
                      <div className="my-review">
                        <div className="my-review-head">
                          <strong>Your review</strong>
                          <RatingStars value={myReview.rating} showValue />
                        </div>
                        <p>{myReview.comment}</p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setReviewOpen(true)}
                      >
                        <Star size={16} />
                        Leave a review for {partner.firstName}
                      </button>
                    )}

                    {isBuyer && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-danger-text"
                        onClick={() => setDisputeOpen(true)}
                      >
                        <Flag size={15} />
                        Report that the exchange did not happen
                      </button>
                    )}
                  </div>
                </div>
              )}

              {transaction.status === 'DISPUTED' && (
                <div className="transaction-body">
                  <p>
                    <strong>This exchange was reported as not completed.</strong> An administrator
                    is reviewing the case. Reviews are paused while the report is open.
                  </p>
                  {transaction.disputeReason && (
                    <p className="transaction-reason">Buyer&apos;s report: “{transaction.disputeReason}”</p>
                  )}
                </div>
              )}
            </section>
          )}

          {/* ----------------------------------------------- Start a new offer */}
          {canMakeNewOffer && (
            <div className="thread-offer-bar">
              <p>
                Want to propose a price? Offers are structured and stay linked to this conversation.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setOfferModal({ mode: 'new' })}
              >
                <Tag size={15} />
                Make a new offer
              </button>
            </div>
          )}

          {/* ----------------------------------------------------------- Timeline */}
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
                  creator={getUserById(data, entry.item.createdBy)}
                  viewerId={currentUser.id}
                  buyerName={getUserById(data, entry.item.buyerId)?.firstName || 'Buyer'}
                  sellerName={getUserById(data, entry.item.sellerId)?.firstName || 'Seller'}
                  itemActive={itemActive}
                  onAccept={(offer) => setAcceptOffer(offer)}
                  onReject={handleReject}
                  onCounter={(offer) => setOfferModal({ mode: 'counter', offer })}
                />
              ),
            )}
          </div>

          {/* ----------------------------------------------------------- Composer */}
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
      </div>

      {/* ------------------------------------------------------------- Modals */}
      {offerModal?.mode === 'new' && (
        <OfferModal
          title="Make an offer"
          contextLabel={`${item.title} — listed at ${formatPrice(item)}`}
          hint="The seller can accept, reject or send a counter-offer."
          submitLabel="Send offer"
          onSend={handleNewOfferSend}
          onClose={() => setOfferModal(null)}
        />
      )}

      {offerModal?.mode === 'counter' && (
        <OfferModal
          title="Send a counter-offer"
          contextLabel={`${partner.firstName} offered ${formatMoney(offerModal.offer.amount)}. Propose a different amount.`}
          hint="The other party can then accept, reject or counter again."
          submitLabel="Send counter-offer"
          onSend={handleCounterSend}
          onClose={() => setOfferModal(null)}
        />
      )}

      {acceptOffer && (
        <ConfirmDialog
          title="Accept this offer?"
          message={
            <>
              You are accepting an offer of <strong>{formatMoney(acceptOffer.amount)}</strong>.
              This records an agreement between you and {partner.firstName}. You will then arrange
              the exchange privately. EMFBAI does not process payments.
            </>
          }
          confirmLabel="Accept offer"
          onConfirm={handleConfirmAccept}
          onCancel={() => setAcceptOffer(null)}
        />
      )}

      {completeOpen && transaction && (
        <ConfirmDialog
          title="Confirm completed exchange"
          message={
            <>
              Only confirm once the exchange for <strong>“{item.title}”</strong> has actually
              taken place with {partner.firstName}. The exchange will be marked as completed and the
              item will be marked as sold. The buyer can then leave a review or report that it
              did not happen.
            </>
          }
          confirmLabel="Yes, mark as completed"
          onConfirm={handleComplete}
          onCancel={() => setCompleteOpen(false)}
        />
      )}

      {reviewOpen && transaction && (
        <ReviewModal
          title={`Review ${partner.firstName}`}
          subtitle={`Completed exchange: ${item.title} (${formatMoney(transaction.agreedPrice)})`}
          onSubmit={handleReviewSubmit}
          onClose={() => setReviewOpen(false)}
        />
      )}

      {disputeOpen && transaction && (
        <Modal
          title="Report that the exchange did not happen"
          onClose={closeDispute}
          size="sm"
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={closeDispute}>
                Cancel
              </button>
              <button type="submit" form="dispute-form" className="btn btn-danger">
                Submit report
              </button>
            </>
          }
        >
          <form id="dispute-form" className="form" onSubmit={handleDisputeSubmit} noValidate>
            <p className="modal-context">
              This sends a formal report to EMFBAI administrators about the completed exchange for
              “{item.title}”. Use it only if the exchange truly did not take place.
            </p>
            <div className="form-group">
              <label htmlFor="dispute-reason">What happened?</label>
              <textarea
                id="dispute-reason"
                className="textarea"
                rows={4}
                maxLength={800}
                placeholder="Explain why the exchange did not happen"
                value={disputeReason}
                onChange={(event) => {
                  setDisputeReason(event.target.value);
                  setDisputeError('');
                }}
              />
              {disputeError && (
                <p className="field-error" role="alert">
                  {disputeError}
                </p>
              )}
            </div>
            <p className="form-hint">
              The transaction will be marked as reported and reviews will be paused while an
              administrator reviews the case.
            </p>
          </form>
        </Modal>
      )}
    </div>
  );
}

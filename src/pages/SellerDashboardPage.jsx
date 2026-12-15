import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BadgeCheck,
  Check,
  EyeOff,
  Handshake,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getSellerPendingOffers,
  getUserById,
  getUserConversations,
} from '../utils/marketplace';
import { classNames, formatDate, formatDateTime, formatMoney, formatPrice } from '../utils/format';
import PageHeader from '../components/PageHeader';
import ItemImagePlaceholder from '../components/ItemImagePlaceholder';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import ConversationList from '../components/ConversationList';
import ConfirmDialog from '../components/ConfirmDialog';

const TABS = [
  { id: 'items', label: 'My items' },
  { id: 'offers', label: 'Pending offers' },
  { id: 'conversations', label: 'Recent conversations' },
];

const STATUS_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'ACTIVE', label: 'For sale' },
  { id: 'SOLD', label: 'Sold' },
  { id: 'UNAVAILABLE', label: 'Unavailable' },
];

const CONFIRM_COPY = {
  sell: {
    title: 'Mark item as sold?',
    confirmLabel: 'Mark as sold',
    tone: 'primary',
    message: (item) =>
      `“${item.title}” will stop appearing in Explore and move to your Sold items. If you reached an agreement through an offer, confirm the completed exchange from the conversation page instead.`,
  },
  deactivate: {
    title: 'Deactivate item?',
    confirmLabel: 'Deactivate',
    tone: 'primary',
    message: (item) =>
      `“${item.title}” will be hidden from Explore until you reactivate it. Existing conversations and offers are kept.`,
  },
  activate: {
    title: 'Reactivate item?',
    confirmLabel: 'Reactivate',
    tone: 'primary',
    message: (item) => `“${item.title}” will become visible in Explore again.`,
  },
  delete: {
    title: 'Delete item permanently?',
    confirmLabel: 'Delete permanently',
    tone: 'danger',
    message: (item) =>
      `“${item.title}”, its conversations, messages and offers will be permanently removed. This cannot be undone.`,
  },
};

export default function SellerDashboardPage() {
  const {
    data,
    currentUser,
    setItemStatus,
    deleteItem,
    respondToOffer,
    showToast,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [confirm, setConfirm] = useState(null);

  const rawTab = searchParams.get('tab');
  const tab = TABS.some((item) => item.id === rawTab) ? rawTab : 'items';
  const rawStatus = searchParams.get('status') || 'ALL';
  const statusFilter = STATUS_FILTERS.some((item) => item.id === rawStatus) ? rawStatus : 'ALL';

  const myItems = data.items
    .filter((item) => item.sellerId === currentUser.id)
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const counts = {
    ALL: myItems.length,
    ACTIVE: myItems.filter((item) => item.status === 'ACTIVE').length,
    SOLD: myItems.filter((item) => item.status === 'SOLD').length,
    UNAVAILABLE: myItems.filter((item) => item.status === 'UNAVAILABLE').length,
  };

  const visibleItems = myItems.filter((item) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'UNAVAILABLE') return item.status === 'UNAVAILABLE';
    return item.status === statusFilter;
  });

  const pendingOffers = getSellerPendingOffers(data, currentUser.id);
  const conversations = getUserConversations(data, currentUser.id);

  const setTab = (nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === 'items') next.delete('tab');
    else next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  const setStatusFilter = (nextStatus) => {
    const next = new URLSearchParams(searchParams);
    if (nextStatus === 'ALL') next.delete('status');
    else next.set('status', nextStatus);
    setSearchParams(next, { replace: true });
  };

  const hasTransactions = (itemId) =>
    data.transactions.some((transaction) => transaction.itemId === itemId);

  // ---------------------------------------------------------- Confirm actions
  const handleConfirm = () => {
    if (!confirm) return;
    let result;
    switch (confirm.type) {
      case 'sell':
        result = setItemStatus(confirm.item.id, 'SOLD');
        if (result.ok) showToast('Item marked as sold.');
        break;
      case 'deactivate':
        result = setItemStatus(confirm.item.id, 'UNAVAILABLE');
        if (result.ok) showToast('Item is unavailable and hidden from Explore.');
        break;
      case 'activate':
        result = setItemStatus(confirm.item.id, 'ACTIVE');
        if (result.ok) showToast('Item is for sale again.');
        break;
      case 'delete':
        result = deleteItem(confirm.item.id);
        if (result.ok) showToast('Item deleted.');
        break;
      case 'acceptOffer':
        result = respondToOffer(confirm.offer.id, 'ACCEPT');
        if (result.ok) {
          showToast('Offer accepted. The exchange is now in progress.');
        }
        break;
      case 'rejectOffer':
        result = respondToOffer(confirm.offer.id, 'REJECT');
        if (result.ok) showToast('Offer rejected.');
        break;
      default:
        result = { ok: true };
    }
    setConfirm(null);
    if (!result.ok) showToast(result.error, 'error');
  };

  const renderConfirmDialog = () => {
    if (!confirm) return null;
    if (confirm.type === 'acceptOffer' || confirm.type === 'rejectOffer') {
      const buyer = getUserById(data, confirm.offer.buyerId);
      const item = data.items.find((item) => item.id === confirm.offer.itemId);
      const accepting = confirm.type === 'acceptOffer';
      return (
        <ConfirmDialog
          title={accepting ? 'Accept this offer?' : 'Reject this offer?'}
          message={
            accepting ? (
              <>
                Accept <strong>{buyer?.firstName}&apos;s</strong> offer of{' '}
                <strong>{formatMoney(confirm.offer.amount)}</strong> for “{item?.title}”? This
                records an agreement and creates an exchange in progress. You will arrange the
                exchange privately and confirm it once completed.
              </>
            ) : (
              <>
                Reject <strong>{buyer?.firstName}&apos;s</strong> offer of{' '}
                <strong>{formatMoney(confirm.offer.amount)}</strong> for “{item?.title}”? You can
                still negotiate with the buyer in the conversation.
              </>
            )
          }
          confirmLabel={accepting ? 'Accept offer' : 'Reject offer'}
          tone={accepting ? 'primary' : 'danger'}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      );
    }
    const copy = CONFIRM_COPY[confirm.type];
    return (
      <ConfirmDialog
        title={copy.title}
        message={copy.message(confirm.item)}
        confirmLabel={copy.confirmLabel}
        tone={copy.tone}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    );
  };

  return (
    <div className="container page-section">
      <PageHeader
        title="Seller dashboard"
        description="Manage your items, respond to offers and follow your exchanges."
        actions={
          <Link to="/seller/items/new" className="btn btn-primary">
            <Plus size={16} />
            Publish new item
          </Link>
        }
      />

      {/* Operational summary */}
      <section className="dashboard-stats" aria-label="Item summary">
        <div className="card stat-card">
          <span className="stat-icon">
            <Package size={18} />
          </span>
          <div>
            <p className="stat-label">Items for sale</p>
            <p className="stat-value">{counts.ACTIVE}</p>
          </div>
        </div>
        <div className="card stat-card">
          <span className="stat-icon">
            <BadgeCheck size={18} />
          </span>
          <div>
            <p className="stat-label">Sold items</p>
            <p className="stat-value">{counts.SOLD}</p>
          </div>
        </div>
        <div className="card stat-card">
          <span className="stat-icon">
            <EyeOff size={18} />
          </span>
          <div>
            <p className="stat-label">Unavailable</p>
            <p className="stat-value">{counts.UNAVAILABLE}</p>
          </div>
        </div>
        <div className="card stat-card">
          <span className="stat-icon">
            <Tag size={18} />
          </span>
          <div>
            <p className="stat-label">Pending offers</p>
            <p className="stat-value">{pendingOffers.length}</p>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="tabs" role="tablist" aria-label="Seller dashboard sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={classNames('tab-btn', tab === item.id && 'active')}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            {item.id === 'offers' && pendingOffers.length > 0 && (
              <span className="tab-count">{pendingOffers.length}</span>
            )}
            {item.id === 'conversations' && conversations.length > 0 && (
              <span className="tab-count tab-count-muted">{conversations.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* --------------------------------------------------------- My items */}
      {tab === 'items' && (
        <section className="dashboard-panel" role="tabpanel">
          <div className="pill-row" role="group" aria-label="Filter items by status">
            {STATUS_FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={classNames('pill-btn', statusFilter === item.id && 'active')}
                aria-pressed={statusFilter === item.id}
                onClick={() => setStatusFilter(item.id)}
              >
                {item.label} <span className="pill-count">{counts[item.id]}</span>
              </button>
            ))}
          </div>

          {visibleItems.length > 0 ? (
            <div className="seller-list">
              {visibleItems.map((item) => {
                const category = data.categories.find((item) => item.id === item.categoryId);
                const locked = hasTransactions(item.id);
                const moderated = !!item.moderatedAt;
                return (
                  <article key={item.id} className="card seller-item-row">
                    <Link
                      to={`/items/${item.id}`}
                      className="seller-item-thumb"
                      aria-label={item.title}
                    >
                      <ItemImagePlaceholder
                        slug={category?.slug}
                        appliesTo={item.type}
                        variant="thumb"
                      />
                    </Link>

                    <div className="seller-item-main">
                      <div className="seller-item-title-row">
                        <Link to={`/items/${item.id}`} className="seller-item-title">
                          {item.title}
                        </Link>
                        <StatusBadge value={item.status} />
                      </div>
                      <p className="seller-item-meta">
                        {category?.name || 'Uncategorised'} ·{' '}
                        {item.type === 'OBJECT' ? 'Object' : 'Service'}
                      </p>
                      <p className="seller-item-meta">
                        <strong>{formatPrice(item)}</strong> · Published{' '}
                        {formatDate(item.createdAt)}
                      </p>
                      {item.status === 'UNAVAILABLE' && (
                        <p className="seller-item-note">
                          {moderated
                            ? 'This item was made unavailable by EMFBAI moderation. Contact support if you have questions.'
                            : 'This item is unavailable. Reactivate it from your dashboard when it is ready to be shown again.'}
                        </p>
                      )}
                      {item.status === 'SOLD' && locked && (
                        <p className="seller-item-note">
                          Sold items are kept as records and can no longer be edited.
                        </p>
                      )}
                    </div>

                    <div className="seller-item-actions">
                      {item.status === 'ACTIVE' && (
                        <>
                          <Link
                            to={`/seller/items/${item.id}/edit`}
                            className="btn btn-secondary btn-sm"
                          >
                            <Pencil size={14} /> Edit
                          </Link>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setConfirm({ type: 'sell', item })}
                          >
                            <BadgeCheck size={14} /> Mark as sold
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setConfirm({ type: 'deactivate', item })}
                          >
                            <EyeOff size={14} /> Deactivate
                          </button>
                        </>
                      )}

                      {item.status === 'UNAVAILABLE' && (
                        <>
                          {!moderated && (
                            <>
                              <Link
                                to={`/seller/items/${item.id}/edit`}
                                className="btn btn-secondary btn-sm"
                              >
                                <Pencil size={14} /> Edit
                              </Link>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => setConfirm({ type: 'activate', item })}
                              >
                                <RotateCcw size={14} /> Reactivate
                              </button>
                            </>
                          )}
                        </>
                      )}

                      {['ACTIVE', 'UNAVAILABLE', 'SOLD'].includes(item.status) && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm btn-danger-text"
                          onClick={() => setConfirm({ type: 'delete', item })}
                          disabled={locked || moderated}
                          title={
                            moderated
                              ? 'Items made unavailable by moderation are kept for moderation records.'
                              : locked
                                ? 'This item has existing transactions. Deactivate it instead to keep records intact.'
                                : 'Delete this item permanently'
                          }
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="card">
              <EmptyState
                icon={Package}
                title={
                  myItems.length === 0
                    ? 'You have not published any items yet'
                    : 'No items with this status'
                }
                description={
                  myItems.length === 0
                    ? 'Publish your first object or service so buyers can find you.'
                    : 'Try another status filter to see the rest of your items.'
                }
                action={
                  myItems.length === 0 ? (
                    <Link to="/seller/items/new" className="btn btn-primary">
                      <Plus size={16} /> Publish new item
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setStatusFilter('ALL')}
                    >
                      Show all items
                    </button>
                  )
                }
              />
            </div>
          )}
        </section>
      )}

      {/* ------------------------------------------------------ Pending offers */}
      {tab === 'offers' && (
        <section className="dashboard-panel" role="tabpanel">
          {pendingOffers.length > 0 ? (
            <div className="offer-list">
              {pendingOffers.map((offer) => {
                const item = data.items.find((item) => item.id === offer.itemId);
                const buyer = getUserById(data, offer.buyerId);
                const itemActive = item?.status === 'ACTIVE';
                return (
                  <article key={offer.id} className="card offer-row">
                    <div className="offer-row-main">
                      <div className="offer-row-head">
                        <h3>
                          {buyer?.firstName || 'A buyer'} offered{' '}
                          <span className="offer-row-amount">{formatMoney(offer.amount)}</span>
                        </h3>
                        <StatusBadge value="PENDING" label="Awaiting your response" />
                      </div>
                      <p className="offer-row-item">
                        For “{item ? item.title : 'a removed item'}”{' '}
                        {item && <span className="muted">· {formatPrice(item)}</span>}{' '}
                        {item && <StatusBadge value={item.status} />}
                      </p>
                      {offer.message && <p className="offer-row-message">“{offer.message}”</p>}
                      <p className="offer-row-meta">Received {formatDateTime(offer.createdAt)}</p>
                      {!itemActive && (
                        <p className="seller-item-note">
                          This item is no longer active, so the offer can only be rejected.
                        </p>
                      )}
                    </div>
                    <div className="offer-row-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setConfirm({ type: 'acceptOffer', offer })}
                        disabled={!itemActive}
                      >
                        <Check size={15} /> Accept
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setConfirm({ type: 'rejectOffer', offer })}
                      >
                        <X size={15} /> Reject
                      </button>
                      <Link
                        to={`/messages/${offer.conversationId}`}
                        className="btn btn-ghost btn-sm"
                      >
                        Open conversation
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="card">
              <EmptyState
                icon={Tag}
                title="No offers awaiting your response"
                description="When a buyer sends you an offer on one of your items, it will appear here so you can accept, reject or counter it."
                action={
                  <Link to="/seller?tab=conversations" className="btn btn-secondary">
                    Review recent conversations
                  </Link>
                }
              />
            </div>
          )}
        </section>
      )}

      {/* ----------------------------------------------- Recent conversations */}
      {tab === 'conversations' && (
        <section className="dashboard-panel" role="tabpanel">
          <div className="card dashboard-conversations">
            {conversations.length > 0 ? (
              <ConversationList limit={8} />
            ) : (
              <EmptyState
                icon={MessageSquare}
                title="No conversations yet"
                description="When a buyer contacts you about an item, the conversation will appear here."
                compact
              />
            )}
          </div>
          {conversations.length > 0 && (
            <div className="dashboard-panel-foot">
              <Link to="/messages" className="btn btn-secondary">
                <MessageSquare size={15} /> Open all messages
              </Link>
              <span className="muted">
                <Handshake size={14} aria-hidden="true" /> Agreed exchanges are managed inside each
                conversation.
              </span>
            </div>
          )}
        </section>
      )}

      {renderConfirmDialog()}
    </div>
  );
}

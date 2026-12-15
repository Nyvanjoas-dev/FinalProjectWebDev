import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  ChevronRight,
  Clock,
  Info,
  MessageSquare,
  Search,
  Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategory, getUserById, isItemPublic } from '../utils/marketplace';
import { formatDate, formatMoney, formatPrice } from '../utils/format';
import ItemImagePlaceholder from '../components/ItemImagePlaceholder';
import ItemCard from '../components/ItemCard';
import StatusBadge from '../components/StatusBadge';
import Avatar from '../components/Avatar';
import OfferModal from '../components/OfferModal';
import EmptyState from '../components/EmptyState';

const PRICING_LABELS = {
  FIXED: 'Fixed price',
  HOURLY: 'Hourly rate',
  QUOTE: 'Quote on request',
};

export default function ItemDetailPage() {
  const { itemId } = useParams();
  const { data, currentUser, getOrCreateConversation, createOffer, showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [offerOpen, setOfferOpen] = useState(false);

  const item = data.items.find((candidate) => candidate.id === itemId);

  const otherItems = useMemo(() => {
    if (!item) return [];
    return data.items
      .filter(
        (candidate) =>
          candidate.sellerId === item.sellerId &&
          candidate.id !== item.id &&
          isItemPublic(candidate),
      )
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 3);
  }, [data.items, item]);

  if (!item) {
    return (
      <div className="container page-section">
        <div className="card">
          <EmptyState
            icon={Search}
            title="Item not found"
            description="This item does not exist."
            action={
              <Link to="/explore" className="btn btn-primary">
                Explore items
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const category = getCategory(item.categoryId);
  const seller = getUserById(data, item.sellerId);
  const isOwner = !!currentUser && item.sellerId === currentUser.id;
  const isAdmin = currentUser?.role === 'ADMIN';
  const isPrivilegedViewer = isOwner || isAdmin;

  if (!isItemPublic(item) && !isPrivilegedViewer) {
    return (
      <div className="container page-section">
        <div className="card">
          <EmptyState
            icon={Search}
            title="This item is no longer available"
            description="It is not visible in Explore. Browse other objects and services on EMFBAI."
            action={
              <Link to="/explore" className="btn btn-primary">
                Explore items
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const redirectToLogin = () => {
    navigate('/login', { state: { from: location } });
  };

  const handleContact = async () => {
    if (!currentUser) {
      redirectToLogin();
      return;
    }
    const result = await getOrCreateConversation(item.id);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    navigate(`/messages/${result.conversationId}`);
  };

  const handleOfferClick = () => {
    if (!currentUser) {
      redirectToLogin();
      return;
    }
    if (isOwner || isAdmin) {
      showToast('You cannot make an offer on this item.', 'error');
      return;
    }
    setOfferOpen(true);
  };

  const handleSendOffer = async (amount, message) => {
    const result = await createOffer({ itemId: item.id, amount, message });
    if (result.ok) {
      showToast(`Offer of ${formatMoney(amount)} sent to ${seller?.firstName || 'the seller'}.`);
      navigate(`/messages/${result.conversationId}`);
    }
    return result;
  };

  return (
    <div className="container page-section item-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/explore">Explore</Link>
        <ChevronRight size={14} aria-hidden="true" />
        {category && (
          <>
            <Link to={`/explore?category=${category.id}`}>{category.name}</Link>
            <ChevronRight size={14} aria-hidden="true" />
          </>
        )}
        <span aria-current="page">{item.title}</span>
      </nav>

      {isPrivilegedViewer && !isItemPublic(item) && (
        <div className="info-box info-box-inline status-banner">
          <Info size={17} aria-hidden="true" />
          <span>
            You are viewing this item as {isAdmin ? 'an administrator' : 'the seller'}. It is not
            visible to the public. Current status: <StatusBadge value={item.status} />
            {item.adminDisabled && <span className="badge badge-red">Hidden by admin</span>}
          </span>
        </div>
      )}

      <header className="item-header">
        <div className="item-badges">
          <StatusBadge value={item.status} />
          {item.adminDisabled && <span className="badge badge-red">Hidden by admin</span>}
          <span className="badge badge-gray">{category?.name || 'Uncategorised'}</span>
          <span className="badge badge-gray">{item.type === 'OBJECT' ? 'Object' : 'Service'}</span>
          {item.type === 'OBJECT' && item.condition && <StatusBadge value={item.condition} />}
        </div>
        <h1>{item.title}</h1>
        <div className="item-header-meta">
          <span className="meta-item">
            <Clock size={15} aria-hidden="true" />
            Published {formatDate(item.createdAt)}
          </span>
        </div>
      </header>

      <div className="item-layout">
        <section className="item-gallery card" aria-label="Item photo placeholder">
          <ItemImagePlaceholder
            categoryId={category?.id}
            appliesTo={item.type}
            variant="detail"
          />
        </section>

        <aside className="item-side">
          <section className="card action-card">
            <p className="action-price">{formatPrice(item)}</p>
            {item.priceType === 'QUOTE' && (
              <p className="action-price-note">
                The seller will discuss the scope and price with you directly.
              </p>
            )}

            {isItemPublic(item) &&
              (isOwner ? (
                <div className="owner-box">
                  <p>Edit the details or change the status from your seller dashboard.</p>
                  <Link to="/seller" className="btn btn-primary btn-block">
                    Open seller dashboard
                  </Link>
                </div>
              ) : isAdmin ? (
                <div className="owner-box">
                  <p>Administrator view. Hide or restore this item from the admin area.</p>
                  <Link to="/admin/items" className="btn btn-primary btn-block">
                    Open item management
                  </Link>
                </div>
              ) : (
                <div className="action-buttons">
                  <button type="button" className="btn btn-primary btn-block" onClick={handleContact}>
                    <MessageSquare size={16} />
                    Contact seller
                  </button>
                  <button type="button" className="btn btn-secondary btn-block" onClick={handleOfferClick}>
                    <Tag size={16} />
                    Make an offer
                  </button>
                </div>
              ))}

            {!isItemPublic(item) && isPrivilegedViewer && (
              <div className="owner-box">
                <p>
                  {item.adminDisabled
                    ? 'This item is hidden by an administrator. Only an administrator can restore it.'
                    : item.status === 'SOLD'
                      ? 'This item has been marked as sold.'
                      : 'This item is unavailable. Reactivate it from your seller dashboard.'}
                </p>
                <Link
                  to={isAdmin ? '/admin/items' : '/seller'}
                  className="btn btn-primary btn-block"
                >
                  {isAdmin ? 'Open item management' : 'Open seller dashboard'}
                </Link>
              </div>
            )}

            <p className="trust-note">
              <Info size={15} aria-hidden="true" />
              <span>
                EMFBAI does not process payments or organize deliveries. Agree on the details
                directly and safely.
              </span>
            </p>
          </section>

          {seller && (
            <section className="card seller-card">
              <h2 className="card-section-title">Seller</h2>
              <div className="seller-card-head">
                <Avatar firstName={seller.firstName} size="lg" />
                <div>
                  <Link to={`/profile/${seller.id}`} className="seller-name">
                    {seller.firstName}
                  </Link>
                  {seller.role === 'SELLER' && !seller.disabled ? (
                    <p className="verified-inline">
                      <BadgeCheck size={15} />
                      Approved seller
                    </p>
                  ) : (
                    <p className="muted">EMFBAI member</p>
                  )}
                </div>
              </div>

              <dl className="seller-facts">
                <div>
                  <dt>Member since</dt>
                  <dd>{formatDate(seller.joinedAt)}</dd>
                </div>
              </dl>

              <Link to={`/profile/${seller.id}`} className="btn btn-secondary btn-block">
                View seller profile
              </Link>
            </section>
          )}
        </aside>

        <div className="item-info">
          <section className="card content-card">
            <h2 className="card-section-title">Description</h2>
            <p className="description-text">{item.description || 'No description provided.'}</p>
          </section>

          <section className="card content-card">
            <h2 className="card-section-title">Details</h2>
            <dl className="detail-list">
              <div>
                <dt>Category</dt>
                <dd>{category?.name || 'Uncategorised'}</dd>
              </div>
              <div>
                <dt>Item type</dt>
                <dd>{item.type === 'OBJECT' ? 'Object' : 'Service'}</dd>
              </div>
              {item.type === 'OBJECT' ? (
                <div>
                  <dt>Condition</dt>
                  <dd>
                    <StatusBadge value={item.condition} />
                  </dd>
                </div>
              ) : (
                <div>
                  <dt>Pricing</dt>
                  <dd>{PRICING_LABELS[item.priceType]}</dd>
                </div>
              )}
              <div>
                <dt>Published</dt>
                <dd>{formatDate(item.createdAt)}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <StatusBadge value={item.status} />
                </dd>
              </div>
            </dl>
          </section>

          {otherItems.length > 0 && seller && (
            <section className="more-from-seller">
              <div className="section-head section-head-sm">
                <h2>More from {seller.firstName}</h2>
                <Link to={`/profile/${seller.id}`} className="text-link">
                  View profile <ChevronRight size={15} />
                </Link>
              </div>
              <div className="item-grid item-grid-3">
                {otherItems.map((candidate) => (
                  <ItemCard key={candidate.id} item={candidate} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {offerOpen && seller && (
        <OfferModal
          title="Make an offer"
          contextLabel={`${item.title} — listed at ${formatPrice(item)}`}
          hint="The seller can accept or reject your offer."
          submitLabel="Send offer"
          onSend={handleSendOffer}
          onClose={() => setOfferOpen(false)}
        />
      )}
    </div>
  );
}

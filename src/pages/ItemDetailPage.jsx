import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Info,
  MapPin,
  MessageSquare,
  Search,
  Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getCategory,
  getItemLocation,
  getReviewSummary,
  getUserById,
} from '../utils/marketplace';
import { classNames, formatDate, formatPrice } from '../utils/format';
import ItemImagePlaceholder from '../components/ItemImagePlaceholder';
import ItemCard from '../components/ItemCard';
import StatusBadge from '../components/StatusBadge';
import Avatar from '../components/Avatar';
import RatingStars from '../components/RatingStars';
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
  const [photoIndex, setPhotoIndex] = useState(0);
  const [offerOpen, setOfferOpen] = useState(false);

  // Reset gallery/modal state when navigating between items.
  useEffect(() => {
    setPhotoIndex(0);
    setOfferOpen(false);
  }, [itemId]);

  const item = data.items.find((candidate) => candidate.id === itemId);

  const otherItems = useMemo(() => {
    if (!item) return [];
    return data.items
      .filter(
        (candidate) =>
          candidate.sellerId === item.sellerId &&
          candidate.id !== item.id &&
          candidate.status === 'ACTIVE',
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
            description="This item does not exist or may have been deleted."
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

  const category = getCategory(data, item.categoryId);
  const seller = getUserById(data, item.sellerId);
  const sellerReviews = getReviewSummary(data, item.sellerId);
  const isOwner = !!currentUser && item.sellerId === currentUser.id;
  const isAdmin = currentUser?.role === 'ADMIN';
  const isPrivilegedViewer = isOwner || isAdmin;
  const imageCount = Math.max(1, item.imageCount || 1);
  const activePhoto = Math.min(photoIndex, imageCount - 1);

  // Inactive and removed items are hidden from the public.
  if (['INACTIVE', 'REMOVED'].includes(item.status) && !isPrivilegedViewer) {
    return (
      <div className="container page-section">
        <div className="card">
          <EmptyState
            icon={Search}
            title="This item is no longer available"
            description="It may have been sold, deactivated by the seller or removed. Explore other items on EMFBAI."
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

  const handleContact = () => {
    if (!currentUser) {
      redirectToLogin();
      return;
    }
    const result = getOrCreateConversation(item.id);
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
      showToast('Only buyers can make offers on an item.', 'error');
      return;
    }
    setOfferOpen(true);
  };

  const handleSendOffer = (amount, message) => {
    const result = createOffer({ itemId: item.id, amount, message });
    if (result.ok) {
      showToast(`Offer of $${amount.toLocaleString('en-US')} sent to ${seller.firstName}.`);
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
            <Link to={`/explore?category=${category.slug}`}>{category.name}</Link>
            <ChevronRight size={14} aria-hidden="true" />
          </>
        )}
        <span aria-current="page">{item.title}</span>
      </nav>

      {isPrivilegedViewer && item.status !== 'ACTIVE' && (
        <div className="info-box info-box-inline status-banner">
          <Info size={17} aria-hidden="true" />
          <span>
            You are viewing this item as {isAdmin ? 'an administrator' : 'the seller'}. Public
            visitors only see active items. Current status: <StatusBadge value={item.status} />
          </span>
        </div>
      )}

      <header className="item-header">
        <div className="item-badges">
          <StatusBadge value={item.status} />
          <span className="badge badge-gray">{category?.name || 'Uncategorised'}</span>
          <span className="badge badge-gray">{item.type === 'OBJECT' ? 'Object' : 'Service'}</span>
          {item.type === 'OBJECT' && item.condition && (
            <StatusBadge value={item.condition} />
          )}
        </div>
        <h1>{item.title}</h1>
        <div className="item-header-meta">
          <span className="meta-item">
            <MapPin size={15} aria-hidden="true" />
            {getItemLocation(item)}
          </span>
          <span className="meta-item">
            <Clock size={15} aria-hidden="true" />
            Published {formatDate(item.createdAt)}
          </span>
          {item.featured && item.status === 'ACTIVE' && (
            <span className="meta-item featured-flag">Featured item</span>
          )}
        </div>
      </header>

      <div className="item-layout">
        {/* ------------------------------------------------------------ Gallery */}
        <section className="item-gallery card" aria-label="Item photos">
          <div className="gallery-main">
            <ItemImagePlaceholder
              slug={category?.slug}
              appliesTo={item.type}
              variant="detail"
              index={activePhoto + 1}
              total={imageCount}
            />
            {imageCount > 1 && (
              <>
                <button
                  type="button"
                  className="gallery-nav gallery-prev"
                  onClick={() => setPhotoIndex((activePhoto - 1 + imageCount) % imageCount)}
                  aria-label="Previous photo placeholder"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  className="gallery-nav gallery-next"
                  onClick={() => setPhotoIndex((activePhoto + 1) % imageCount)}
                  aria-label="Next photo placeholder"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}
          </div>

          {imageCount > 1 && (
            <div className="gallery-thumbs" role="tablist" aria-label="Item photo placeholders">
              {Array.from({ length: imageCount }, (_, index) => (
                <button
                  key={index}
                  type="button"
                  role="tab"
                  aria-selected={activePhoto === index}
                  aria-label={`Show photo placeholder ${index + 1}`}
                  className={classNames('gallery-thumb', activePhoto === index && 'active')}
                  onClick={() => setPhotoIndex(index)}
                >
                  <ItemImagePlaceholder
                    slug={category?.slug}
                    appliesTo={item.type}
                    variant="thumb"
                  />
                  <span>Photo {index + 1}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* --------------------------------------------------- Price and actions */}
        <aside className="item-side">
          <section className="card action-card">
            <p className="action-price">{formatPrice(item)}</p>
            {item.priceType === 'QUOTE' && (
              <p className="action-price-note">
                The seller will discuss the scope and price with you directly.
              </p>
            )}

            {item.status === 'ACTIVE' &&
              (isOwner ? (
                <div className="owner-box">
                  <p>
                    This is your item. Edit its details or change its status from your seller
                    dashboard.
                  </p>
                  <Link to="/seller" className="btn btn-primary btn-block">
                    Open seller dashboard
                  </Link>
                </div>
              ) : isAdmin ? (
                <div className="owner-box">
                  <p>Administrator view. Items are moderated from the admin area.</p>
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

            {item.status === 'SOLD' && (
              <div className="info-box">
                This item has been marked as sold and is no longer open for new offers.
              </div>
            )}

            {item.status === 'SOLD' && isOwner && (
              <Link to="/seller" className="btn btn-secondary btn-block">
                Open seller dashboard
              </Link>
            )}

            {item.status === 'SOLD' && isAdmin && (
              <Link to="/admin/items" className="btn btn-secondary btn-block">
                Open item management
              </Link>
            )}

            {['INACTIVE', 'REMOVED'].includes(item.status) && isPrivilegedViewer && (
              <div className="owner-box">
                <p>
                  {item.status === 'REMOVED'
                    ? 'This item was removed by EMFBAI moderation. It is not visible to the public.'
                    : 'This item is deactivated and hidden from Explore. Reactivate it from your seller dashboard.'}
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
                EMFBAI does not process payments, organize deliveries or guarantee exchanges. Agree
                on payment and pickup directly and safely.
              </span>
            </p>

            {item.status === 'ACTIVE' && !isOwner && !isAdmin && (
              <Link to={`/report?type=item&id=${item.id}`} className="report-link">
                <Flag size={14} />
                Report this item
              </Link>
            )}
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
                  {seller.role === 'SELLER' && seller.status === 'ACTIVE' ? (
                    <p className="verified-inline">
                      <BadgeCheck size={15} />
                      Approved seller
                    </p>
                  ) : (
                    <p className="muted">EMFBAI member</p>
                  )}
                </div>
              </div>

              <div className="seller-rating">
                {sellerReviews.reviewCount > 0 ? (
                  <>
                    <RatingStars value={sellerReviews.averageRating} showValue />
                    <span className="muted">
                      Based on {sellerReviews.reviewCount}{' '}
                      {sellerReviews.reviewCount === 1 ? 'review' : 'reviews'}
                    </span>
                  </>
                ) : (
                  <span className="muted">No reviews yet</span>
                )}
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

        {/* --------------------------------------------------- Description & details */}
        <div className="item-info">
          <section className="card content-card">
            <h2 className="card-section-title">Description</h2>
            <p className="description-text">{item.description}</p>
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
                <dt>Location</dt>
                <dd>{getItemLocation(item)}</dd>
              </div>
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
                <div>
                  <h2>More from {seller.firstName}</h2>
                </div>
                <Link to={`/profile/${seller.id}`} className="text-link">
                  View profile <ChevronRight size={15} />
                </Link>
              </div>
              <div className="item-grid item-grid-3">
                {otherItems.map((item) => (
                  <ItemCard key={item.id} item={item} />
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
          hint="The seller can accept, reject or send a counter-offer."
          submitLabel="Send offer"
          onSend={handleSendOffer}
          onClose={() => setOfferOpen(false)}
        />
      )}
    </div>
  );
}

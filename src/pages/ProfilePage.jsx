import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck, Calendar, Flag, MessageSquareQuote, ShieldCheck, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getReviewableTransaction,
  getReviewSummary,
  getUserById,
} from '../utils/marketplace';
import { formatDate, formatMoney } from '../utils/format';
import Avatar from '../components/Avatar';
import RatingStars from '../components/RatingStars';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import ReviewModal from '../components/ReviewModal';

export default function ProfilePage() {
  const { userId } = useParams();
  const { data, currentUser, addReview, showToast } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [reviewOpen, setReviewOpen] = useState(false);

  // /profile without an id → own public profile (login required).
  if (!userId) {
    if (!currentUser) {
      return <Navigate to="/login" state={{ from: location }} replace />;
    }
    return <Navigate to={`/profile/${currentUser.id}`} replace />;
  }

  const user = getUserById(data, userId);

  if (!user) {
    return (
      <div className="container page-section">
        <div className="card">
          <EmptyState
            icon={MessageSquareQuote}
            title="Member not found"
            description="This profile does not exist."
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

  const isOwnProfile = currentUser?.id === user.id;
  const isAdmin = currentUser?.role === 'ADMIN';

  // Simple review summary: average rating + total number of reviews + review list.
  const reviewSummary = getReviewSummary(data, user.id);

  // A review can be written from a profile only when the signed-in member has an
  // unreviewed completed exchange with this user. Visitors are sent to login.
  const canWriteReview = !isOwnProfile && !isAdmin;
  const reviewableTransaction =
    currentUser && canWriteReview ? getReviewableTransaction(data, currentUser.id, user.id) : null;
  const reviewItem = reviewableTransaction
    ? data.items.find((item) => item.id === reviewableTransaction.itemId) || null
    : null;

  // Only this user's own application status is used below (for the "become a seller"
  // card). Private verification data is NEVER rendered on the public profile.
  const ownApplication = isOwnProfile
    ? data.sellerApplications.find((item) => item.userId === user.id) || null
    : null;

  const showSidebar = isOwnProfile && user.role !== 'ADMIN';

  const handleWriteReview = () => {
    if (!currentUser) {
      // Visitors must sign in first and are brought back to this profile afterwards.
      navigate('/login', { state: { from: location } });
      return;
    }
    if (!reviewableTransaction) {
      showToast(
        `You can review ${user.firstName} after completing an exchange together.`,
        'error',
      );
      return;
    }
    setReviewOpen(true);
  };

  const handleSubmitReview = (rating, comment) => {
    const result = addReview({ transactionId: reviewableTransaction.id, rating, comment });
    if (result.ok) showToast(`Review submitted for ${user.firstName}.`);
    return result;
  };

  return (
    <div className="container page-section">
      {/* ------------------------------------------------------- Profile header */}
      <section className="card profile-header">
        <div className="profile-identity">
          <Avatar firstName={user.firstName} size="xl" />
          <div className="profile-identity-text">
            <div className="profile-name-row">
              <h1>{user.firstName}</h1>
              {user.role === 'SELLER' ? (
                user.status === 'ACTIVE' ? (
                  <span className="badge badge-neutral verified-badge">
                    <BadgeCheck size={14} /> Approved seller
                  </span>
                ) : (
                  <StatusBadge
                    value={user.status}
                    label={user.status === 'ACTIVE' ? 'Active' : undefined}
                  />
                )
              ) : user.role === 'ADMIN' ? (
                <StatusBadge value="ADMIN" />
              ) : (
                <StatusBadge value="BUYER" />
              )}
              {user.role !== 'SELLER' && user.status !== 'ACTIVE' && (
                <StatusBadge
                  value={user.status}
                  label={user.status === 'ACTIVE' ? 'Active' : undefined}
                />
              )}
            </div>
            <p className="profile-meta">
              <Calendar size={15} aria-hidden="true" /> Member since {formatDate(user.joinedAt)}
            </p>
            <p className="profile-public-note">
              Public profile information: first name, seller status and reviews.
            </p>
          </div>
        </div>

        <div className="profile-header-actions">
          {isOwnProfile && (
            <span className="badge badge-gray">This is your public profile</span>
          )}
          {canWriteReview && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleWriteReview}>
              <Star size={15} />
              Write a review
            </button>
          )}
          {!isOwnProfile && !isAdmin && (
            <Link to={`/report?type=user&id=${user.id}`} className="btn btn-secondary btn-sm">
              <Flag size={15} />
              Report this user
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin/users" className="btn btn-secondary btn-sm">
              Manage users
            </Link>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------ Rating summary */}
      <section className="card review-summary" aria-label="Rating summary">
        {reviewSummary.reviewCount > 0 ? (
          <>
            <div className="review-summary-score">
              <p className="review-summary-average">
                {reviewSummary.averageRating.toFixed(1)} <span>/ 5</span>
              </p>
              <RatingStars value={reviewSummary.averageRating} size={17} />
            </div>
            <p className="review-summary-count">
              Based on {reviewSummary.reviewCount}{' '}
              {reviewSummary.reviewCount === 1 ? 'review' : 'reviews'}
            </p>
          </>
        ) : (
          <>
            <p className="review-summary-count">No reviews yet</p>
            <p className="review-summary-empty">
              {user.firstName} has not received any reviews yet.
            </p>
          </>
        )}
      </section>

      <div className={showSidebar ? 'profile-grid' : 'profile-grid profile-grid-single'}>
        {/* ------------------------------------------------------------ Reviews */}
        <section className="profile-main">
          <div className="section-head section-head-sm">
            <div>
              <h2>Reviews for {user.firstName}</h2>
            </div>
          </div>

          {reviewSummary.reviews.length > 0 ? (
            <div className="review-list">
              {reviewSummary.reviews.map((review) => {
                const reviewer = getUserById(data, review.reviewerId);
                return (
                  <article key={review.id} className="card review-card">
                    <div className="review-head">
                      <div className="review-author">
                        <Avatar firstName={reviewer?.firstName} size="sm" />
                        <div>
                          <strong>
                            {reviewer ? (
                              <Link to={`/profile/${reviewer.id}`}>{reviewer.firstName}</Link>
                            ) : (
                              'EMFBAI member'
                            )}
                          </strong>
                          <span className="review-date">{formatDate(review.createdAt)}</span>
                        </div>
                      </div>
                      <RatingStars value={review.rating} showValue />
                    </div>
                    <p className="review-text">{review.comment}</p>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="card">
              <EmptyState
                icon={Star}
                title="No reviews yet"
                description={`Reviews left for ${user.firstName} will appear here.`}
                compact
              />
            </div>
          )}
        </section>

        {/* --------------------------------------------- Own-profile seller card */}
        {showSidebar && (
          <aside className="profile-side">
            <section className="card own-profile-card">
              {user.role === 'SELLER' ? (
                <>
                  <h2 className="card-section-title">Seller tools</h2>
                  <p>Manage your items, offers and exchanges from your seller dashboard.</p>
                  <div className="stack-actions">
                    <Link to="/seller" className="btn btn-primary btn-block">
                      Open seller dashboard
                    </Link>
                    <Link to="/seller/items/new" className="btn btn-secondary btn-block">
                      Publish a new item
                    </Link>
                  </div>
                </>
              ) : ownApplication?.status === 'PENDING' ? (
                <>
                  <h2 className="card-section-title">Seller application pending</h2>
                  <p>
                    An administrator is reviewing your seller application. You can keep browsing,
                    messaging and making offers while you wait.
                  </p>
                  <Link to="/seller/apply" className="btn btn-secondary btn-block">
                    View application status
                  </Link>
                </>
              ) : ownApplication?.status === 'REJECTED' ? (
                <>
                  <h2 className="card-section-title">Seller application not approved</h2>
                  <p>
                    Your buyer account is still active. You can review the feedback, correct your
                    details and apply again.
                  </p>
                  <Link to="/seller/apply" className="btn btn-secondary btn-block">
                    Review and reapply
                  </Link>
                </>
              ) : (
                <>
                  <h2 className="card-section-title">Want to sell on EMFBAI?</h2>
                  <p>
                    Seller accounts are verified manually by an administrator. Submit an application
                    with your last name, identity document number, city and neighborhood.
                  </p>
                  <Link to="/seller/apply" className="btn btn-primary btn-block">
                    Apply to become a seller
                  </Link>
                </>
              )}
              <p className="privacy-note">
                <ShieldCheck size={15} aria-hidden="true" />
                <span>
                  Your identity document number and seller verification details are private and
                  never appear on this page.
                </span>
              </p>
            </section>
          </aside>
        )}
      </div>

      {reviewOpen && reviewableTransaction && (
        <ReviewModal
          title={`Review ${user.firstName}`}
          subtitle={`Completed exchange: ${
            reviewItem ? reviewItem.title : 'EMFBAI exchange'
          } (${formatMoney(reviewableTransaction.agreedPrice)})`}
          onSubmit={handleSubmitReview}
          onClose={() => setReviewOpen(false)}
        />
      )}
    </div>
  );
}

import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { BadgeCheck, Calendar, MessageSquareQuote, Package, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getUserById, isItemPublic } from '../utils/marketplace';
import { formatDate } from '../utils/format';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import ItemCard from '../components/ItemCard';

export default function ProfilePage() {
  const { userId } = useParams();
  const { data, currentUser } = useApp();
  const location = useLocation();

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
  const ownApplication = isOwnProfile
    ? data.sellerApplications.find((item) => item.userId === user.id) || null
    : null;
  const showSidebar = isOwnProfile && user.role !== 'ADMIN';
  const publicItems = data.items
    .filter((item) => item.sellerId === user.id && isItemPublic(item))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return (
    <div className="container page-section">
      <section className="card profile-header">
        <div className="profile-identity">
          <Avatar firstName={user.firstName} size="xl" />
          <div className="profile-identity-text">
            <div className="profile-name-row">
              <h1>{user.firstName}</h1>
              {user.role === 'SELLER' && !user.disabled ? (
                <span className="badge badge-neutral verified-badge">
                  <BadgeCheck size={14} /> Approved seller
                </span>
              ) : (
                <StatusBadge value={user.role} />
              )}
              {user.disabled && <StatusBadge value="DISABLED" label="Disabled" tone="red" />}
            </div>
            <p className="profile-meta">
              <Calendar size={15} aria-hidden="true" /> Member since {formatDate(user.joinedAt)}
            </p>
            <p className="profile-public-note">
              Public profile information: first name, account role and current items.
            </p>
          </div>
        </div>

        <div className="profile-header-actions">
          {isOwnProfile && <span className="badge badge-gray">This is your public profile</span>}
          {isAdmin && (
            <Link to="/admin/users" className="btn btn-secondary btn-sm">
              Manage users
            </Link>
          )}
        </div>
      </section>

      <div className={showSidebar ? 'profile-grid' : 'profile-grid profile-grid-single'}>
        <section className="profile-main">
          <div className="section-head section-head-sm">
            <h2>Items by {user.firstName}</h2>
          </div>

          {publicItems.length > 0 ? (
            <div className="item-grid">
              {publicItems.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="card">
              <EmptyState
                icon={Package}
                title="No public items yet"
                description={`${user.firstName} has no items currently for sale.`}
                compact
              />
            </div>
          )}
        </section>

        {showSidebar && (
          <aside className="profile-side">
            <section className="card own-profile-card">
              {user.role === 'SELLER' ? (
                <>
                  <h2 className="card-section-title">Seller tools</h2>
                  <p>Manage your items, conversations and buyer offers.</p>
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
                    Your buyer account remains active. Review the feedback, correct your details and
                    apply again.
                  </p>
                  <Link to="/seller/apply" className="btn btn-secondary btn-block">
                    Review and reapply
                  </Link>
                </>
              ) : (
                <>
                  <h2 className="card-section-title">Want to sell on EMFBAI?</h2>
                  <p>
                    Seller accounts are verified manually. Submit an application with your last
                    name, identity document number, city and neighborhood.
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
    </div>
  );
}

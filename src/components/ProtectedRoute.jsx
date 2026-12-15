import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';

function AccessDenied({ title, message, actions }) {
  return (
    <div className="container page-section">
      <div className="card access-denied">
        <span className="access-denied-icon">
          <ShieldAlert size={26} />
        </span>
        <h1>{title}</h1>
        <p>{message}</p>
        <div className="access-denied-actions">{actions}</div>
        <p className="access-denied-note">
          The backend must enforce this restriction as well.
        </p>
      </div>
    </div>
  );
}

/**
 * Visual route guard.
 * - visitors  -> redirected to /login and sent back after signing in
 * - adminOnly -> only ADMIN
 * - sellerOnly-> only SELLER (buyers are redirected to the seller application page)
 * - roles     -> any of the listed roles
 */
export default function ProtectedRoute({ children, roles, sellerOnly = false, adminOnly = false }) {
  const { currentUser } = useApp();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (currentUser.disabled) {
    return (
      <AccessDenied
        title="Account disabled"
        message="This account cannot access EMFBAI pages."
        actions={
          <Link to="/" className="btn btn-primary">
            Back to home
          </Link>
        }
      />
    );
  }

  if (adminOnly) {
    if (currentUser.role === 'ADMIN') return children;
    return (
      <AccessDenied
        title="Administrator access required"
        message="This area is reserved for EMFBAI administrators. Your account does not have permission to view this page."
        actions={
          <>
            {currentUser.role === 'SELLER' && (
              <Link to="/seller" className="btn btn-primary">
                Go to seller dashboard
              </Link>
            )}
            <Link to="/" className={currentUser.role === 'BUYER' ? 'btn btn-primary' : 'btn btn-secondary'}>
              Back to home
            </Link>
          </>
        }
      />
    );
  }

  if (sellerOnly) {
    if (currentUser.role === 'SELLER') return children;
    if (currentUser.role === 'BUYER') {
      // Buyers must apply (or wait for approval) before using seller tools.
      return <Navigate to="/seller/apply" replace />;
    }
    return (
      <AccessDenied
        title="Seller access required"
        message="Only approved sellers can access the seller dashboard and item tools."
        actions={
          <Link to="/admin/seller-applications" className="btn btn-primary">
            Open administration
          </Link>
        }
      />
    );
  }

  if (roles && !roles.includes(currentUser.role)) {
    if (currentUser.role === 'ADMIN') {
      return (
        <AccessDenied
          title="Buyer or seller account required"
          message="Administrator accounts manage the platform from the admin area and do not take part in buying, selling or messaging."
          actions={
            <>
              <Link to="/admin/seller-applications" className="btn btn-primary">
                Open administration
              </Link>
              <Link to="/explore" className="btn btn-secondary">
                Browse items
              </Link>
            </>
          }
        />
      );
    }
    return (
      <AccessDenied
        title="Access restricted"
        message="Your account does not have permission to view this page."
        actions={
          <Link to="/" className="btn btn-primary">
            Back to home
          </Link>
        }
      />
    );
  }

  return children;
}

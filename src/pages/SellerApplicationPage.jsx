import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Clock, ShieldCheck, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CITIES } from '../utils/constants';
import { formatDateTime } from '../utils/format';
import StatusBadge from '../components/StatusBadge';

function ApplicationDetails({ application, firstName }) {
  return (
    <dl className="detail-list detail-list-compact">
      <div>
        <dt>First name</dt>
        <dd>{firstName}</dd>
      </div>
      <div>
        <dt>Last name</dt>
        <dd>{application.lastName}</dd>
      </div>
      <div>
        <dt>Identity document number</dt>
        <dd>{application.identityNumber}</dd>
      </div>
      <div>
        <dt>City</dt>
        <dd>{application.city}</dd>
      </div>
      <div>
        <dt>Neighborhood</dt>
        <dd>{application.neighborhood}</dd>
      </div>
      <div>
        <dt>Submitted</dt>
        <dd>{formatDateTime(application.submittedAt)}</dd>
      </div>
      {application.reviewedAt && (
        <div>
          <dt>Reviewed</dt>
          <dd>{formatDateTime(application.reviewedAt)}</dd>
        </div>
      )}
    </dl>
  );
}

export default function SellerApplicationPage() {
  const { data, currentUser, submitSellerApplication, showToast } = useApp();
  const application = data.sellerApplications.find((item) => item.userId === currentUser.id) || null;

  const [reapplying, setReapplying] = useState(false);
  const [values, setValues] = useState({
    lastName: application?.lastName || '',
    identityNumber: application?.identityNumber || '',
    city: application?.city || '',
    neighborhood: application?.neighborhood || '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const setField = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const isApprovedSeller = currentUser.role === 'SELLER';
  const showForm =
    !isApprovedSeller && (!application || (application.status === 'REJECTED' && reapplying));

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError('');
    const next = {};
    if (!values.lastName.trim()) next.lastName = 'Last name is required.';
    if (values.identityNumber.trim().length < 6) {
      next.identityNumber = 'Enter a valid identity document number (at least 6 characters).';
    }
    if (!values.city) next.city = 'Choose a city.';
    if (!values.neighborhood.trim()) next.neighborhood = 'Neighborhood is required.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const result = submitSellerApplication(values);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setReapplying(false);
    showToast('Seller application submitted for administrator review.');
  };

  // ------------------------------------------------------------ Approved seller
  if (isApprovedSeller) {
    return (
      <div className="container page-section">
        <div className="narrow-page">
          <section className="card status-card">
            <span className="auth-icon auth-icon-success">
              <BadgeCheck size={24} />
            </span>
            <div className="status-card-badges">
              <StatusBadge value="APPROVED" />
            </div>
            <h1>Seller application approved</h1>
            <p className="auth-subtitle">
              You are an approved seller on EMFBAI. You can publish items and manage them from
              your seller dashboard.
            </p>
            {application && (
              <div className="status-card-section">
                <h2 className="card-section-title">Your verification details</h2>
                <ApplicationDetails application={application} firstName={currentUser.firstName} />
                <p className="privacy-note">
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>
                    These details are private. Identity document numbers never appear on your public
                    profile.
                  </span>
                </p>
              </div>
            )}
            <div className="auth-actions">
              <Link to="/seller" className="btn btn-primary">
                Open seller dashboard
              </Link>
              <Link to="/seller/items/new" className="btn btn-secondary">
                Publish an item
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------ Pending review
  if (!showForm && application?.status === 'PENDING') {
    return (
      <div className="container page-section">
        <div className="narrow-page">
          <section className="card status-card">
            <span className="auth-icon auth-icon-warning">
              <Clock size={24} />
            </span>
            <div className="status-card-badges">
              <StatusBadge value="PENDING" label="Pending review" />
            </div>
            <h1>Application under review</h1>
            <p className="auth-subtitle">
              An administrator is reviewing your seller application. You will be able to publish
              advertisements once it is approved. Your buyer account stays active while you wait.
            </p>

            <div className="status-card-section">
              <h2 className="card-section-title">Submitted details</h2>
              <ApplicationDetails application={application} firstName={currentUser.firstName} />
              <p className="privacy-note">
                <ShieldCheck size={15} aria-hidden="true" />
                <span>
                  Only EMFBAI administrators can see these verification details. They cannot be
                  edited while the application is being reviewed.
                </span>
              </p>
            </div>

            <div className="auth-actions">
              <Link to="/explore" className="btn btn-primary">
                Browse items
              </Link>
              <Link to="/messages" className="btn btn-secondary">
                Go to messages
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------------- Rejected (view)
  if (!showForm && application?.status === 'REJECTED') {
    return (
      <div className="container page-section">
        <div className="narrow-page">
          <section className="card status-card">
            <span className="auth-icon auth-icon-danger">
              <XCircle size={24} />
            </span>
            <div className="status-card-badges">
              <StatusBadge value="REJECTED" />
            </div>
            <h1>Application not approved</h1>
            <p className="auth-subtitle">
              Unfortunately your seller application was not approved. This does <strong>not</strong>{' '}
              suspend or delete your buyer account — you can still buy, message sellers and leave
              reviews.
            </p>

            <div className="info-box">
              <strong>Reviewer&apos;s note:</strong>{' '}
              {application.reviewNote || 'No specific reason was provided.'}
            </div>

            <div className="status-card-section">
              <h2 className="card-section-title">Your submitted details</h2>
              <ApplicationDetails application={application} firstName={currentUser.firstName} />
            </div>

            <div className="auth-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setReapplying(true);
                  setErrors({});
                  setFormError('');
                }}
              >
                Update details and reapply
              </button>
              <Link to="/explore" className="btn btn-secondary">
                Continue browsing
              </Link>
            </div>
            <p className="form-hint">
              Your buyer account remains fully active. Reapplying sends your corrected details to an
              administrator for another manual review.
            </p>
          </section>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------- Apply form
  return (
    <div className="container page-section">
      <div className="narrow-page">
        <div className="page-header">
          <div className="page-header-text">
            <h1>{reapplying ? 'Update and reapply' : 'Become a seller on EMFBAI'}</h1>
            <p>
              Sellers are verified manually by an administrator. Once approved, you can publish
              objects and services, receive offers and manage your advertisements.
            </p>
          </div>
        </div>

        <section className="card form-card">
          <h2 className="form-card-title">Seller verification application</h2>
          <p className="form-card-subtitle">
            Your first name is already on file. Complete the remaining details below.
          </p>

          {reapplying && application?.status === 'REJECTED' && application.reviewNote && (
            <div className="info-box">
              <strong>Previous reviewer note:</strong> {application.reviewNote}
            </div>
          )}

          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="apply-first-name">First name</label>
                <input
                  id="apply-first-name"
                  className="input"
                  type="text"
                  value={currentUser.firstName}
                  disabled
                  readOnly
                />
                <p className="form-hint">Collected during registration and shown on your profile.</p>
              </div>

              <div className="form-group">
                <label htmlFor="apply-last-name">Last name</label>
                <input
                  id="apply-last-name"
                  className="input"
                  type="text"
                  maxLength={60}
                  placeholder="e.g. Chidiac"
                  value={values.lastName}
                  onChange={(event) => setField('lastName', event.target.value)}
                />
                {errors.lastName && <p className="field-error">{errors.lastName}</p>}
              </div>

              <div className="form-group span-2">
                <label htmlFor="apply-identity">National identity document number</label>
                <input
                  id="apply-identity"
                  className="input"
                  type="text"
                  maxLength={40}
                  placeholder="e.g. NID-000-123456"
                  value={values.identityNumber}
                  onChange={(event) => setField('identityNumber', event.target.value)}
                />
                {errors.identityNumber && <p className="field-error">{errors.identityNumber}</p>}
              </div>

              <div className="form-group">
                <label htmlFor="apply-city">City</label>
                <select
                  id="apply-city"
                  className="select"
                  value={values.city}
                  onChange={(event) => setField('city', event.target.value)}
                >
                  <option value="">Select a city</option>
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                {errors.city && <p className="field-error">{errors.city}</p>}
              </div>

              <div className="form-group">
                <label htmlFor="apply-neighborhood">Neighborhood</label>
                <input
                  id="apply-neighborhood"
                  className="input"
                  type="text"
                  maxLength={60}
                  placeholder="e.g. Old Souk"
                  value={values.neighborhood}
                  onChange={(event) => setField('neighborhood', event.target.value)}
                />
                {errors.neighborhood && <p className="field-error">{errors.neighborhood}</p>}
              </div>
            </div>

            <div className="info-box info-box-inline">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>
                Your identity document number, city and neighborhood are used only to verify your
                application. Only administrators can access them — they never appear on your public
                profile or on your items.
              </span>
            </div>

            {formError && (
              <p className="form-error-banner" role="alert">
                {formError}
              </p>
            )}

            <div className="form-actions">
              {reapplying ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setReapplying(false);
                    setErrors({});
                    setFormError('');
                  }}
                >
                  Cancel
                </button>
              ) : (
                <Link to="/" className="btn btn-secondary">
                  Cancel
                </Link>
              )}
              <button type="submit" className="btn btn-primary">
                {reapplying ? 'Reapply for verification' : 'Submit application'}
              </button>
            </div>
          </form>
        </section>

        <section className="card info-panel apply-notes">
          <h2 className="card-section-title">What happens after you apply?</h2>
          <ol className="numbered-list">
            <li>Your application is stored with status <strong>Pending</strong>.</li>
            <li>An administrator reviews your details manually and approves or rejects it.</li>
            <li>
              If approved, your account becomes a <strong>Seller</strong> account and you can
              publish items.
            </li>
            <li>
              If rejected, your account simply stays a <strong>Buyer</strong> account — nothing is
              deleted or suspended. You can correct your details and apply again.
            </li>
          </ol>
          <p className="form-hint">
            Tip: submit the application, then log in as the administrator (admin@emfbai.test)
            to approve or reject it under “Seller applications”. Log back in as this user to see the
            result.
          </p>
        </section>
      </div>
    </div>
  );
}

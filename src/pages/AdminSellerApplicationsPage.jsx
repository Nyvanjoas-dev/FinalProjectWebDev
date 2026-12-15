import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ClipboardList, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getUserById } from '../utils/marketplace';
import { classNames, formatDateTime } from '../utils/format';
import PageHeader from '../components/PageHeader';
import AdminTabs from '../components/AdminTabs';
import StatusBadge from '../components/StatusBadge';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';

const FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
];

const STATUS_ORDER = { PENDING: 0, APPROVED: 1, REJECTED: 2 };

export default function AdminSellerApplicationsPage() {
  const { data, reviewSellerApplication, showToast } = useApp();
  const [filter, setFilter] = useState('ALL');
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [rejectError, setRejectError] = useState('');

  const applications = data.sellerApplications
    .slice()
    .sort((a, b) => {
      const byStatus = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
      if (byStatus !== 0) return byStatus;
      return new Date(b.submittedAt) - new Date(a.submittedAt);
    });

  const counts = {
    ALL: applications.length,
    PENDING: applications.filter((item) => item.status === 'PENDING').length,
    APPROVED: applications.filter((item) => item.status === 'APPROVED').length,
    REJECTED: applications.filter((item) => item.status === 'REJECTED').length,
  };

  const visible = applications.filter((item) => filter === 'ALL' || item.status === filter);

  const handleApprove = () => {
    if (!approveTarget) return;
    const result = reviewSellerApplication(approveTarget.id, 'APPROVED');
    setApproveTarget(null);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast('Application approved. The account is now a seller.');
  };

  const openReject = (application) => {
    setRejectTarget(application);
    setRejectNote('');
    setRejectError('');
  };

  const handleRejectSubmit = (event) => {
    event.preventDefault();
    if (!rejectTarget) return;
    const result = reviewSellerApplication(rejectTarget.id, 'REJECTED', rejectNote);
    if (!result.ok) {
      setRejectError(result.error);
      return;
    }
    setRejectTarget(null);
    showToast('Application rejected. The buyer account remains active.');
  };

  return (
    <div className="container page-section admin-page">
      <PageHeader
        title="Seller applications"
        description="Review seller verification requests manually. Approving upgrades the buyer account to a seller; rejecting leaves the buyer account untouched."
      />
      <AdminTabs />

      <div className="info-box info-box-inline">
        <ShieldCheck size={17} aria-hidden="true" />
        <span>
          Identity verification data on this page is private. Only administrators can access seller
          application details — they never appear on public profiles.
        </span>
      </div>

      <div className="pill-row" role="group" aria-label="Filter applications by status">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={classNames('pill-btn', filter === item.id && 'active')}
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label} <span className="pill-count">{counts[item.id]}</span>
          </button>
        ))}
      </div>

      {visible.length > 0 ? (
        <div className="application-list">
          {visible.map((application) => {
            const applicant = getUserById(data, application.userId);
            const reviewer = application.reviewedBy
              ? getUserById(data, application.reviewedBy)
              : null;
            return (
              <article key={application.id} className="card application-card">
                <div className="application-head">
                  <Avatar
                    firstName={applicant?.firstName}
                    lastName={application.lastName}
                    size="md"
                  />
                  <div className="application-head-text">
                    <h2>
                      {applicant?.firstName} {application.lastName}
                    </h2>
                    <p className="muted">
                      {applicant?.email} · Account role:{' '}
                      {applicant?.role === 'SELLER' ? 'Seller' : 'Buyer'} · Submitted{' '}
                      {formatDateTime(application.submittedAt)}
                    </p>
                  </div>
                  <StatusBadge value={application.status} />
                </div>

                <dl className="application-details">
                  <div>
                    <dt>First name</dt>
                    <dd>{applicant?.firstName || '—'}</dd>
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
                    <dt>Reviewed</dt>
                    <dd>
                      {application.reviewedAt
                        ? `${formatDateTime(application.reviewedAt)}${
                            reviewer ? ` by ${reviewer.firstName}` : ''
                          }`
                        : 'Not reviewed yet'}
                    </dd>
                  </div>
                </dl>

                {application.reviewNote && (
                  <p className="application-note">
                    <strong>Reviewer note:</strong> {application.reviewNote}
                  </p>
                )}

                <div className="application-actions">
                  {application.status === 'PENDING' ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setApproveTarget(application)}
                      >
                        <Check size={15} /> Approve seller
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm btn-danger-text"
                        onClick={() => openReject(application)}
                      >
                        <X size={15} /> Reject
                      </button>
                    </>
                  ) : (
                    <span className="muted application-closed">
                      {application.status === 'APPROVED'
                        ? 'Approved — this account can publish items.'
                        : 'Rejected — this account remains a buyer and may reapply.'}
                    </span>
                  )}
                  {applicant && (
                    <Link to={`/profile/${applicant.id}`} className="btn btn-ghost btn-sm">
                      View public profile
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={ClipboardList}
            title="No applications in this view"
            description="Try another status filter to see more applications."
            compact
          />
        </div>
      )}

      {/* Approve confirmation */}
      {approveTarget && (
        <ConfirmDialog
          title="Approve seller application?"
          message={
            <>
              Approve{' '}
              <strong>
                {getUserById(data, approveTarget.userId)?.firstName} {approveTarget.lastName}
              </strong>
              ? Their account will be upgraded from Buyer to Seller and they will be able to publish
              items immediately.
            </>
          }
          confirmLabel="Approve seller"
          onConfirm={handleApprove}
          onCancel={() => setApproveTarget(null)}
        />
      )}

      {/* Reject with optional note */}
      {rejectTarget && (
        <Modal
          title="Reject seller application"
          onClose={() => setRejectTarget(null)}
          size="sm"
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </button>
              <button type="submit" form="reject-application-form" className="btn btn-danger">
                Reject application
              </button>
            </>
          }
        >
          <form id="reject-application-form" className="form" onSubmit={handleRejectSubmit} noValidate>
            <p className="modal-context">
              Reject the application from{' '}
              <strong>
                {getUserById(data, rejectTarget.userId)?.firstName} {rejectTarget.lastName}
              </strong>
              ? Their buyer account stays active — rejecting does not suspend or delete it — and
              they can correct their details and apply again.
            </p>
            <div className="form-group">
              <label htmlFor="reject-note">
                Reason for rejection <span className="optional">(optional, shown to the applicant)</span>
              </label>
              <textarea
                id="reject-note"
                className="textarea"
                rows={3}
                maxLength={300}
                placeholder="e.g. The identity document number could not be verified."
                value={rejectNote}
                onChange={(event) => {
                  setRejectNote(event.target.value);
                  setRejectError('');
                }}
              />
            </div>
            {rejectError && (
              <p className="form-error" role="alert">
                {rejectError}
              </p>
            )}
          </form>
        </Modal>
      )}
    </div>
  );
}

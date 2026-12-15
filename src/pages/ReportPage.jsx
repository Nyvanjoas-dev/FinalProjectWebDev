import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Flag, LifeBuoy, Package, UserRound } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ITEM_REPORT_REASONS, USER_REPORT_REASONS } from '../utils/constants';
import { classNames, formatDate, formatDateTime, formatPrice } from '../utils/format';
import { describeReportTarget, getCategory, getUserById } from '../utils/marketplace';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import Avatar from '../components/Avatar';
import ItemImagePlaceholder from '../components/ItemImagePlaceholder';
import EmptyState from '../components/EmptyState';

export default function ReportPage() {
  const { data, currentUser, submitReport } = useApp();
  const [searchParams] = useSearchParams();

  const paramType = (searchParams.get('type') || '').toUpperCase();
  const paramId = searchParams.get('id') || '';

  const [targetType, setTargetType] = useState(
    ['ITEM', 'USER'].includes(paramType) ? paramType : 'ITEM',
  );
  const [targetId, setTargetId] = useState(paramId);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Keep the form in sync when arriving from a item or profile "Report" link.
  useEffect(() => {
    if (['ITEM', 'USER'].includes(paramType)) {
      setTargetType(paramType);
      setReason('');
    }
    if (paramId) setTargetId(paramId);
  }, [paramType, paramId]);

  const itemTargets = data.items.filter(
    (item) => item.status !== 'UNAVAILABLE' && item.sellerId !== currentUser.id,
  );
  const userTargets = data.users.filter(
    (user) => user.id !== currentUser.id && user.role !== 'ADMIN',
  );

  const validTargets = targetType === 'ITEM' ? itemTargets : userTargets;
  const validTargetId = validTargets.some((item) => item.id === targetId) ? targetId : '';
  const selectedItem =
    targetType === 'ITEM' && validTargetId
      ? data.items.find((item) => item.id === validTargetId)
      : null;
  const selectedUser =
    targetType === 'USER' && validTargetId
      ? data.users.find((user) => user.id === validTargetId)
      : null;

  const myReports = data.reports
    .filter((report) => report.reporterId === currentUser.id)
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const changeTargetType = (nextType) => {
    setTargetType(nextType);
    setTargetId('');
    setReason('');
    setErrors({});
    setFormError('');
    setSubmitted(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError('');
    setSubmitted(false);

    const reasonOptions = targetType === 'ITEM' ? ITEM_REPORT_REASONS : USER_REPORT_REASONS;
    const nextErrors = {};
    if (!validTargetId) {
      nextErrors.targetId = targetType === 'ITEM' ? 'Choose an item.' : 'Choose a user.';
    }
    if (!reason || !reasonOptions.includes(reason)) nextErrors.reason = 'Choose a reason.';
    if (details.trim().length < 10) {
      nextErrors.details = 'Describe the problem in at least 10 characters.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const result = submitReport({ targetType, targetId: validTargetId, reason, details });
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setReason('');
    setDetails('');
    setSubmitted(true);
  };

  const reasonOptions = targetType === 'ITEM' ? ITEM_REPORT_REASONS : USER_REPORT_REASONS;

  return (
    <div className="container page-section">
      <PageHeader
        title="Report an item or user"
        description="Reports are formal complaints reviewed by EMFBAI moderators. False or invalid reports may be dismissed."
      />

      <div className="support-layout">
        <section className="card form-card">
          <h2 className="form-card-title">Report details</h2>

          {submitted && (
            <p className="form-success" role="status">
              Report submitted. Administrators will review it — you can follow its status under
              “Your reports” below.
            </p>
          )}

          <form className="form" onSubmit={handleSubmit} noValidate>
            <fieldset className="form-group">
              <legend className="label">What are you reporting?</legend>
              <div className="choice-grid">
                <label className={classNames('choice-card', targetType === 'ITEM' && 'selected')}>
                  <input
                    type="radio"
                    name="report-target-type"
                    checked={targetType === 'ITEM'}
                    onChange={() => changeTargetType('ITEM')}
                  />
                  <span className="choice-content">
                    <Package size={19} />
                    <span>
                      <strong>Item</strong>
                      <small>An advertisement that breaks the rules or looks suspicious.</small>
                    </span>
                  </span>
                </label>
                <label className={classNames('choice-card', targetType === 'USER' && 'selected')}>
                  <input
                    type="radio"
                    name="report-target-type"
                    checked={targetType === 'USER'}
                    onChange={() => changeTargetType('USER')}
                  />
                  <span className="choice-content">
                    <UserRound size={19} />
                    <span>
                      <strong>User</strong>
                      <small>A buyer or seller behaving suspiciously or abusively.</small>
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>

            <div className="form-group">
              <label htmlFor="report-target">
                {targetType === 'ITEM' ? 'Item to report' : 'User to report'}
              </label>
              <select
                id="report-target"
                className="select"
                value={validTargetId}
                onChange={(event) => {
                  setTargetId(event.target.value);
                  setErrors((prev) => ({ ...prev, targetId: undefined }));
                }}
              >
                <option value="">
                  {targetType === 'ITEM' ? 'Select an item' : 'Select a user'}
                </option>
                {targetType === 'ITEM'
                  ? itemTargets.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title} — by {getUserById(data, item.sellerId)?.firstName} (
                        {item.status === 'ACTIVE' ? 'For sale' : item.status === 'SOLD' ? 'Sold' : 'Unavailable'})
                      </option>
                    ))
                  : userTargets.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.firstName} — {user.email} (
                        {user.role === 'SELLER' ? 'Seller' : 'Buyer'}
                        {user.status !== 'ACTIVE' ? `, ${user.status.toLowerCase()}` : ''})
                      </option>
                    ))}
              </select>
              {errors.targetId && <p className="field-error">{errors.targetId}</p>}
            </div>

            {selectedItem && (
              <div className="report-target-preview">
                <span className="report-target-thumb">
                  <ItemImagePlaceholder
                    slug={getCategory(data, selectedItem.categoryId)?.slug}
                    appliesTo={selectedItem.type}
                    variant="thumb"
                  />
                </span>
                <div>
                  <strong>{selectedItem.title}</strong>
                  <p className="muted">
                    {formatPrice(selectedItem)} · Seller:{' '}
                    {getUserById(data, selectedItem.sellerId)?.firstName}
                  </p>
                </div>
                <StatusBadge value={selectedItem.status} />
              </div>
            )}

            {selectedUser && (
              <div className="report-target-preview">
                <Avatar firstName={selectedUser.firstName} size="md" />
                <div>
                  <strong>{selectedUser.firstName}</strong>
                  <p className="muted">
                    {selectedUser.email} · {selectedUser.role === 'SELLER' ? 'Seller' : 'Buyer'} ·
                    Member since {formatDate(selectedUser.joinedAt)}
                  </p>
                </div>
                <StatusBadge
                  value={selectedUser.status}
                  label={selectedUser.status === 'ACTIVE' ? 'Active' : undefined}
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="report-reason">Reason</label>
              <select
                id="report-reason"
                className="select"
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  setErrors((prev) => ({ ...prev, reason: undefined }));
                }}
              >
                <option value="">Choose a reason</option>
                {reasonOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {errors.reason && <p className="field-error">{errors.reason}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="report-details">What happened?</label>
              <textarea
                id="report-details"
                className="textarea"
                rows={5}
                maxLength={1200}
                placeholder="Describe the problem with as much detail as possible. Include dates or message details if relevant."
                value={details}
                onChange={(event) => {
                  setDetails(event.target.value);
                  setErrors((prev) => ({ ...prev, details: undefined }));
                }}
              />
              {errors.details && <p className="field-error">{errors.details}</p>}
            </div>

            {formError && (
              <p className="form-error-banner" role="alert">
                {formError}
              </p>
            )}

            <div className="form-actions form-actions-start">
              <button type="submit" className="btn btn-primary">
                <Flag size={16} />
                Submit report
              </button>
            </div>
          </form>
        </section>

        <aside className="support-side">
          <section className="card info-panel">
            <h2 className="card-section-title">Reports are formal complaints</h2>
            <p>
              Administrators review every report. After reviewing, they may ignore invalid reports,
              remove items, suspend accounts or permanently ban accounts.
            </p>
            <p>
              Reports and support messages are separate. If you only need help, contact support
              instead.
            </p>
            <Link to="/support" className="btn btn-secondary btn-block">
              <LifeBuoy size={15} />
              Contact support
            </Link>
          </section>

          <section className="card info-panel">
            <h2 className="card-section-title">What can I report?</h2>
            <ul className="check-list plain">
              <li>Items that are prohibited, misleading or fraudulent</li>
              <li>Buyers or sellers behaving abusively or suspiciously</li>
              <li>Fake profiles or spam accounts</li>
              <li>
                Completed exchanges that did not happen — use the button inside the conversation
                page
              </li>
            </ul>
          </section>
        </aside>
      </div>

      <section className="support-requests">
        <div className="section-head section-head-sm">
          <div>
            <h2>Your reports</h2>
            <p>Formal reports you have submitted and how moderators resolved them.</p>
          </div>
        </div>

        {myReports.length > 0 ? (
          <div className="support-list">
            {myReports.map((report) => (
              <article key={report.id} className="card support-card">
                <div className="support-card-head">
                  <div>
                    <h3>{describeReportTarget(data, report)}</h3>
                    <p className="support-meta">
                      {report.reason} · Submitted {formatDateTime(report.createdAt)}
                    </p>
                  </div>
                  <StatusBadge value={report.status} />
                </div>
                <p className="support-message">{report.details}</p>
                {report.resolution && (
                  <div className="support-reply">
                    <div className="support-reply-head">
                      <Flag size={15} aria-hidden="true" />
                      <strong>Moderation outcome</strong>
                      <span>{report.resolvedAt ? formatDateTime(report.resolvedAt) : ''}</span>
                    </div>
                    <p>{report.resolution}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="card">
            <EmptyState
              icon={Flag}
              title="No reports submitted"
              description="Formal reports you submit will appear here with their moderation status."
              compact
            />
          </div>
        )}
      </section>
    </div>
  );
}

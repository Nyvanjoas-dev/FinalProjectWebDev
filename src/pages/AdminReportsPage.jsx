import { useState } from 'react';
import { Ban, Flag, Handshake, Package, UserRound } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  describeReportTarget,
  getCategory,
  getUserById,
} from '../utils/marketplace';
import { classNames, formatDate, formatDateTime, formatMoney, formatPrice } from '../utils/format';
import PageHeader from '../components/PageHeader';
import AdminTabs from '../components/AdminTabs';
import StatusBadge from '../components/StatusBadge';
import Avatar from '../components/Avatar';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import ItemImagePlaceholder from '../components/ItemImagePlaceholder';

const FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'OPEN', label: 'Open' },
  { id: 'RESOLVED', label: 'Resolved' },
  { id: 'DISMISSED', label: 'Dismissed' },
];

function TargetSummary({ data, report }) {
  if (report.targetType === 'ITEM') {
    const item = data.items.find((item) => item.id === report.targetId);
    if (!item) {
      return <p className="muted">The reported item no longer exists.</p>;
    }
    const category = getCategory(data, item.categoryId);
    const seller = getUserById(data, item.sellerId);
    return (
      <div className="report-target-card">
        <span className="report-target-thumb">
          <ItemImagePlaceholder
            slug={category?.slug}
            appliesTo={item.type}
            variant="thumb"
          />
        </span>
        <div className="report-target-text">
          <strong>{item.title}</strong>
          <span className="muted">
            {formatPrice(item)}
          </span>
          <span className="muted">
            Seller: {seller?.firstName || '—'} ({seller?.email || 'no email'})
          </span>
        </div>
        <StatusBadge value={item.status} />
      </div>
    );
  }

  if (report.targetType === 'USER') {
    const user = data.users.find((item) => item.id === report.targetId);
    if (!user) {
      return <p className="muted">The reported user no longer exists.</p>;
    }
    const application = data.sellerApplications.find((item) => item.userId === user.id);
    return (
      <div className="report-target-card">
        <Avatar firstName={user.firstName} size="md" />
        <div className="report-target-text">
          <strong>{user.firstName}</strong>
          <span className="muted">
            {user.email} · Member since {formatDate(user.joinedAt)}
          </span>
          <span className="report-target-badges">
            <StatusBadge value={user.role} />
            <StatusBadge
              value={user.status}
              label={user.status === 'ACTIVE' ? 'Active' : undefined}
            />
            {application && (
              <StatusBadge
                value={application.status}
                label={`Seller application: ${application.status.toLowerCase()}`}
              />
            )}
          </span>
        </div>
      </div>
    );
  }

  const transaction = data.transactions.find((item) => item.id === report.targetId);
  if (!transaction) {
    return <p className="muted">The reported exchange no longer exists.</p>;
  }
  const item = data.items.find((item) => item.id === transaction.itemId);
  const buyer = getUserById(data, transaction.buyerId);
  const seller = getUserById(data, transaction.sellerId);
  return (
    <div className="report-target-card report-target-card-stack">
      <div className="report-target-card-head">
        <strong>{item ? item.title : 'Item no longer exists'}</strong>
        <StatusBadge value={transaction.status} />
      </div>
      <p className="muted">
        Buyer: {buyer?.firstName || '—'} · Seller: {seller?.firstName || '—'} · Agreed price:{' '}
        <strong>{formatMoney(transaction.agreedPrice)}</strong>
      </p>
      <p className="muted">
        Agreement created {formatDate(transaction.createdAt)}
        {transaction.completedAt
          ? ` · Marked completed by the seller on ${formatDateTime(transaction.completedAt)}`
          : ''}
      </p>
      {transaction.disputeReason && (
        <p className="transaction-reason">Buyer&apos;s report: “{transaction.disputeReason}”</p>
      )}
    </div>
  );
}

/** Which moderation buttons make sense for this open report. */
function buildActions(data, report) {
  if (report.status !== 'OPEN') return [];
  const actions = [];
  let subject = null;

  if (report.targetType === 'ITEM') {
    const item = data.items.find((item) => item.id === report.targetId);
    subject = item ? getUserById(data, item.sellerId) : null;
    if (item && item.status === 'ACTIVE') {
      actions.push({ id: 'REMOVE_ITEM', label: 'Remove item', tone: 'danger' });
    }
  } else if (report.targetType === 'USER') {
    subject = getUserById(data, report.targetId);
  } else {
    const transaction = data.transactions.find((item) => item.id === report.targetId);
    subject = transaction ? getUserById(data, transaction.sellerId) : null;
  }

  if (subject && subject.role !== 'ADMIN') {
    if (subject.status === 'ACTIVE') {
      actions.push({ id: 'SUSPEND_USER', label: `Suspend ${subject.firstName}`, tone: 'secondary' });
    }
    if (subject.status !== 'BANNED') {
      actions.push({
        id: 'BAN_USER',
        label: `Ban ${subject.firstName} permanently`,
        tone: 'danger-text',
      });
    }
  }

  actions.push({ id: 'DISMISS', label: 'Dismiss report', tone: 'secondary' });
  return actions;
}

export default function AdminReportsPage() {
  const { data, resolveReport, showToast } = useApp();
  const [filter, setFilter] = useState('OPEN');
  const [selectedId, setSelectedId] = useState(null);

  const reports = data.reports
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const counts = {
    ALL: reports.length,
    OPEN: reports.filter((item) => item.status === 'OPEN').length,
    RESOLVED: reports.filter((item) => item.status === 'RESOLVED').length,
    DISMISSED: reports.filter((item) => item.status === 'DISMISSED').length,
  };

  const visible = reports.filter((item) => filter === 'ALL' || item.status === filter);
  const selected = reports.find((item) => item.id === selectedId) || null;
  const selectedReporter = selected ? getUserById(data, selected.reporterId) : null;
  const selectedResolver = selected?.resolvedBy ? getUserById(data, selected.resolvedBy) : null;
  const actions = selected ? buildActions(data, selected) : [];

  const handleAction = (actionId) => {
    if (!selected) return;
    const result = resolveReport({ reportId: selected.id, action: actionId });
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    setSelectedId(null);
    showToast(
      actionId === 'DISMISS'
        ? 'Report dismissed. No action was taken.'
        : 'Report resolved and moderation action applied.',
    );
  };

  return (
    <div className="container page-section admin-page">
      <PageHeader
        title="Reports management"
        description="Review formal reports about items, users and completed exchanges. For each report you can dismiss it as invalid, remove an item, suspend an account or permanently ban an account."
      />
      <AdminTabs />

      <div className="pill-row" role="group" aria-label="Filter reports by status">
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
        <div className="report-list">
          {visible.map((report) => {
            const reporter = getUserById(data, report.reporterId);
            return (
              <article key={report.id} className="card report-row">
                <span className="report-row-icon">
                  <Flag size={17} />
                </span>
                <div className="report-row-main">
                  <div className="report-row-head">
                    <h3>{describeReportTarget(data, report)}</h3>
                    <StatusBadge value={report.status} />
                  </div>
                  <p className="report-row-meta">
                    {report.reason} · Reported by {reporter?.firstName || 'a member'} ·{' '}
                    {formatDateTime(report.createdAt)}
                  </p>
                  <p className="report-row-excerpt">{report.details}</p>
                </div>
                <div className="report-row-action">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedId(report.id)}
                  >
                    {report.status === 'OPEN' ? 'Review report' : 'View details'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={Flag}
            title="No reports in this view"
            description="Try another status filter to see the other reports."
            action={
              <button type="button" className="btn btn-secondary" onClick={() => setFilter('ALL')}>
                Show all reports
              </button>
            }
            compact
          />
        </div>
      )}

      {selected && (
        <Modal
          title="Report details"
          onClose={() => setSelectedId(null)}
          size="lg"
          footer={
            <button type="button" className="btn btn-secondary" onClick={() => setSelectedId(null)}>
              Close
            </button>
          }
        >
          <div className="report-detail">
            <div className="report-detail-top">
              <StatusBadge value={selected.status} />
              <span className="muted">
                Reported by {selectedReporter?.firstName || 'a member'} (
                {selectedReporter?.email || 'unknown email'}) on {formatDateTime(selected.createdAt)}
              </span>
            </div>

            <div className="report-detail-block">
              <h3>Reason</h3>
              <p>{selected.reason}</p>
            </div>

            <div className="report-detail-block">
              <h3>Description</h3>
              <p>{selected.details}</p>
            </div>

            <div className="report-detail-block">
              <h3>
                {selected.targetType === 'ITEM' ? (
                  <>
                    <Package size={16} /> Reported item
                  </>
                ) : selected.targetType === 'USER' ? (
                  <>
                    <UserRound size={16} /> Reported user
                  </>
                ) : (
                  <>
                    <Handshake size={16} /> Reported exchange
                  </>
                )}
              </h3>
              <TargetSummary data={data} report={selected} />
            </div>

            {selected.status === 'OPEN' ? (
              <div className="report-detail-block">
                <h3>Moderation actions</h3>
                <p className="form-hint">
                  Choose what to do about this report. The report will be closed with your decision
                  and the outcome is recorded.
                </p>
                <div className="report-actions">
                  {actions.map((action) => (
                    <button
                      key={action.id}
                      type="button"
                      className={classNames(
                        'btn',
                        action.tone === 'danger' && 'btn-danger',
                        action.tone === 'secondary' && 'btn-secondary',
                        action.tone === 'danger-text' && 'btn-ghost btn-danger-text',
                      )}
                      onClick={() => handleAction(action.id)}
                    >
                      {action.id === 'REMOVE_ITEM' && <Ban size={15} />}
                      {action.id === 'DISMISS' && <Flag size={15} />}
                      {action.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="report-detail-block">
                <h3>Moderation outcome</h3>
                <div className="support-reply">
                  <div className="support-reply-head">
                    <Flag size={15} aria-hidden="true" />
                    <strong>{selected.resolution}</strong>
                  </div>
                  <p className="muted">
                    Closed {selected.resolvedAt ? formatDateTime(selected.resolvedAt) : ''}
                    {selectedResolver ? ` by ${selectedResolver.firstName}` : ''}
                  </p>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

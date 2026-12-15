import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ClipboardList,
  Clock,
  Flag,
  KeyRound,
  LifeBuoy,
  Package,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { describeReportTarget, getUserById } from '../utils/marketplace';
import { formatDateTime } from '../utils/format';
import PageHeader from '../components/PageHeader';
import AdminTabs from '../components/AdminTabs';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import Avatar from '../components/Avatar';

export default function AdminDashboardPage() {
  const { data, issueResetToken, showToast } = useApp();

  const pendingApplications = data.sellerApplications
    .filter((item) => item.status === 'PENDING')
    .slice()
    .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  const openReports = data.reports
    .filter((item) => item.status === 'OPEN')
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const openSupport = data.supportMessages
    .filter((item) => item.status === 'OPEN')
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const resetRequests = data.passwordResetRequests
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const pendingResets = resetRequests.filter((item) => item.status === 'PENDING').length;

  const stats = [
    {
      label: 'Pending seller applications',
      value: pendingApplications.length,
      icon: ClipboardList,
      to: '/admin/seller-applications',
    },
    { label: 'Open reports', value: openReports.length, icon: Flag, to: '/admin/reports' },
    { label: 'Open support requests', value: openSupport.length, icon: LifeBuoy, to: '/admin/support' },
    {
      label: 'Items for sale',
      value: data.items.filter((item) => item.status === 'ACTIVE').length,
      icon: Package,
      to: '/admin/items',
    },
    {
      label: 'Registered users',
      value: data.users.filter((item) => item.role !== 'ADMIN').length,
      icon: Users,
      to: '/admin/users',
    },
    {
      label: 'Pending password resets',
      value: pendingResets,
      icon: KeyRound,
      to: '/admin#password-reset-requests',
      anchor: true,
    },
  ];

  const handleGenerateLink = (requestId) => {
    const result = issueResetToken(requestId);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast('One-time reset link generated.');
  };

  return (
    <div className="container page-section admin-page">
      <PageHeader
        title="Admin dashboard"
        description="Review verification requests, moderation queues and support messages. Changes are kept in local state."
      />
      <AdminTabs />

      {/* Overview counters */}
      <section className="dashboard-stats admin-stats" aria-label="Platform overview">
        {stats.map(({ label, value, icon: Icon, to, anchor }) =>
          anchor ? (
            <a key={label} href={to} className="card stat-card stat-card-link">
              <span className="stat-icon">
                <Icon size={18} />
              </span>
              <div>
                <p className="stat-label">{label}</p>
                <p className="stat-value">{value}</p>
              </div>
            </a>
          ) : (
            <Link key={label} to={to} className="card stat-card stat-card-link">
              <span className="stat-icon">
                <Icon size={18} />
              </span>
              <div>
                <p className="stat-label">{label}</p>
                <p className="stat-value">{value}</p>
              </div>
            </Link>
          ),
        )}
      </section>

      {/* Queues */}
      <div className="admin-overview-grid">
        {/* Pending seller applications */}
        <section className="card admin-panel">
          <div className="admin-panel-head">
            <h2>Seller applications to review</h2>
            <Link to="/admin/seller-applications" className="text-link text-link-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {pendingApplications.length > 0 ? (
            <ul className="admin-mini-list">
              {pendingApplications.slice(0, 3).map((application) => {
                const applicant = getUserById(data, application.userId);
                return (
                  <li key={application.id} className="admin-mini-item">
                    <Avatar
                      firstName={applicant?.firstName}
                      lastName={application.lastName}
                      size="sm"
                    />
                    <div className="admin-mini-text">
                      <strong>
                        {applicant?.firstName} {application.lastName}
                      </strong>
                      <span className="muted">
                        {application.city}, {application.neighborhood} ·{' '}
                        {formatDateTime(application.submittedAt)}
                      </span>
                    </div>
                    <StatusBadge value="PENDING" />
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="No applications waiting"
              description="New seller applications will appear here."
              compact
            />
          )}
        </section>

        {/* Open reports */}
        <section className="card admin-panel">
          <div className="admin-panel-head">
            <h2>Open reports</h2>
            <Link to="/admin/reports" className="text-link text-link-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {openReports.length > 0 ? (
            <ul className="admin-mini-list">
              {openReports.slice(0, 3).map((report) => (
                <li key={report.id} className="admin-mini-item">
                  <span className="admin-mini-icon">
                    <Flag size={15} />
                  </span>
                  <div className="admin-mini-text">
                    <strong>{describeReportTarget(data, report)}</strong>
                    <span className="muted">
                      {report.reason} · {formatDateTime(report.createdAt)}
                    </span>
                  </div>
                  <StatusBadge value="OPEN" />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Flag}
              title="No open reports"
              description="New reports from users will appear here."
              compact
            />
          )}
        </section>

        {/* Open support requests */}
        <section className="card admin-panel">
          <div className="admin-panel-head">
            <h2>Open support requests</h2>
            <Link to="/admin/support" className="text-link text-link-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {openSupport.length > 0 ? (
            <ul className="admin-mini-list">
              {openSupport.slice(0, 3).map((item) => {
                const user = getUserById(data, item.userId);
                return (
                  <li key={item.id} className="admin-mini-item">
                    <span className="admin-mini-icon">
                      <LifeBuoy size={15} />
                    </span>
                    <div className="admin-mini-text">
                      <strong>{item.subject}</strong>
                      <span className="muted">
                        {user?.firstName || 'User'} · {item.category}
                      </span>
                    </div>
                    <StatusBadge value="OPEN" />
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={LifeBuoy}
              title="No open support requests"
              description="New requests from the contact page will appear here."
              compact
            />
          )}
        </section>
      </div>

      {/* Password reset requests */}
      <section className="card admin-panel" id="password-reset-requests">
        <div className="admin-panel-head">
          <div>
            <h2>Password reset requests</h2>
            <p className="admin-panel-subtitle">
              Users never receive their existing password by email. The user submits a request →
              the administrator is notified → the administrator generates a secure one-time link →
              the user receives a time-limited link (valid 30 minutes).
            </p>
          </div>
        </div>

        {resetRequests.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Requested</th>
                  <th>Status</th>
                  <th>One-time reset link</th>
                </tr>
              </thead>
              <tbody>
                {resetRequests.map((request) => (
                  <tr key={request.id}>
                    <td>{request.email}</td>
                    <td>{formatDateTime(request.createdAt)}</td>
                    <td>
                      <StatusBadge value={request.status} />
                    </td>
                    <td>
                      {request.status === 'PENDING' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleGenerateLink(request.id)}
                        >
                          <KeyRound size={14} /> Generate reset link
                        </button>
                      )}
                      {request.status === 'LINK_SENT' && request.token && (
                        <div className="reset-link-box">
                          <code>/reset-password?token={request.token}</code>
                          <span className="form-hint">
                            <Clock size={12} aria-hidden="true" /> Expires{' '}
                            {formatDateTime(request.expiresAt)}. This link can be used once.
                          </span>
                        </div>
                      )}
                      {request.status === 'COMPLETED' && (
                        <span className="muted">
                          Completed{' '}
                          {request.completedAt ? formatDateTime(request.completedAt) : ''}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={KeyRound}
            title="No password reset requests"
            description="Requests submitted from the Forgot password page will appear here."
            compact
          />
        )}
      </section>
    </div>
  );
}

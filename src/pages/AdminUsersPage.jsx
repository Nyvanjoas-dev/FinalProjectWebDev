import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDate } from '../utils/format';
import PageHeader from '../components/PageHeader';
import AdminTabs from '../components/AdminTabs';
import StatusBadge from '../components/StatusBadge';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';

const ACTION_COPY = {
  suspend: {
    title: 'Suspend this account?',
    confirmLabel: 'Suspend account',
    tone: 'danger',
    message: (user) =>
      `Suspend ${user.firstName}'s account? Suspended users cannot log in or use EMFBAI until an administrator reactivates the account. Suspended and banned accounts are different statuses: a suspension can be reversed.`,
  },
  reactivate: {
    title: 'Reactivate this account?',
    confirmLabel: 'Reactivate account',
    tone: 'primary',
    message: (user) =>
      `Reactivate ${user.firstName}'s account? They will be able to log in and use EMFBAI again.`,
  },
  ban: {
    title: 'Permanently ban this account?',
    confirmLabel: 'Ban permanently',
    tone: 'danger',
    message: (user) =>
      `Permanently ban ${user.firstName}'s account? Banned accounts cannot log in and cannot be reactivated or unbanned in EMFBAI. Their items and past transactions remain for moderation records.`,
  },
};

export default function AdminUsersPage() {
  const { data, suspendUser, reactivateUser, banUser, showToast } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [confirm, setConfirm] = useState(null); // { type, user }

  const users = useMemo(
    () =>
      data.users
        .slice()
        .sort((a, b) => new Date(b.joinedAt) - new Date(a.joinedAt)),
    [data.users],
  );

  const filtered = users.filter((user) => {
    const term = search.trim().toLowerCase();
    if (
      term &&
      !user.firstName.toLowerCase().includes(term) &&
      !user.email.toLowerCase().includes(term)
    ) {
      return false;
    }
    if (statusFilter !== 'ALL' && user.status !== statusFilter) return false;
    if (roleFilter !== 'ALL' && user.role !== roleFilter) return false;
    return true;
  });

  const handleConfirm = () => {
    if (!confirm) return;
    const { type, user } = confirm;
    let result;
    if (type === 'suspend') result = suspendUser(user.id);
    else if (type === 'reactivate') result = reactivateUser(user.id);
    else result = banUser(user.id);
    setConfirm(null);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    if (type === 'suspend') showToast(`${user.firstName}'s account has been suspended.`);
    else if (type === 'reactivate') showToast(`${user.firstName}'s account has been reactivated.`);
    else showToast(`${user.firstName}'s account has been permanently banned.`);
  };

  const copy = confirm ? ACTION_COPY[confirm.type] : null;

  return (
    <div className="container page-section admin-page">
      <PageHeader
        title="User management"
        description="Review accounts and apply moderation statuses. Active accounts work normally; suspended accounts are temporarily blocked and can be reactivated; banned accounts are permanently disabled."
      />
      <AdminTabs />

      <div className="card table-card">
        <div className="toolbar">
          <div className="input-icon toolbar-search">
            <Search size={16} aria-hidden="true" />
            <input
              className="input"
              type="search"
              placeholder="Search by first name or email"
              aria-label="Search users"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <select
            className="select toolbar-select"
            aria-label="Filter by account status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="BANNED">Banned</option>
          </select>
          <select
            className="select toolbar-select"
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
          >
            <option value="ALL">All roles</option>
            <option value="BUYER">Buyers</option>
            <option value="SELLER">Sellers</option>
            <option value="ADMIN">Administrators</option>
          </select>
          <span className="toolbar-count">
            {filtered.length} of {users.length} users
          </span>
        </div>

        {filtered.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Seller application</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => {
                  const application = data.sellerApplications.find(
                    (item) => item.userId === user.id,
                  );
                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="table-user">
                          <Avatar firstName={user.firstName} size="sm" />
                          <div>
                            <Link to={`/profile/${user.id}`} className="table-user-name">
                              {user.firstName}
                            </Link>
                            <span className="table-user-email">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <StatusBadge value={user.role} />
                      </td>
                      <td>
                        {application ? (
                          <StatusBadge value={application.status} />
                        ) : (
                          <span className="muted">None</span>
                        )}
                      </td>
                      <td>
                        <StatusBadge
                          value={user.status}
                          label={user.status === 'ACTIVE' ? 'Active' : undefined}
                        />
                      </td>
                      <td className="nowrap">{formatDate(user.joinedAt)}</td>
                      <td>
                        {user.role === 'ADMIN' ? (
                          <span className="muted">Protected account</span>
                        ) : user.status === 'ACTIVE' ? (
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setConfirm({ type: 'suspend', user })}
                            >
                              Suspend
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm btn-danger-text"
                              onClick={() => setConfirm({ type: 'ban', user })}
                            >
                              Ban
                            </button>
                          </div>
                        ) : user.status === 'SUSPENDED' ? (
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setConfirm({ type: 'reactivate', user })}
                            >
                              Reactivate
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm btn-danger-text"
                              onClick={() => setConfirm({ type: 'ban', user })}
                            >
                              Ban
                            </button>
                          </div>
                        ) : (
                          <span className="muted">Permanently banned</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="No users match these filters"
            description="Try a different search term or reset the filters."
            action={
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                  setRoleFilter('ALL');
                }}
              >
                Reset filters
              </button>
            }
            compact
          />
        )}
      </div>

      {confirm && copy && (
        <ConfirmDialog
          title={copy.title}
          message={copy.message(confirm.user)}
          confirmLabel={copy.confirmLabel}
          tone={copy.tone}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}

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
  disable: {
    title: 'Disable this account?',
    confirmLabel: 'Disable account',
    tone: 'danger',
    message: (user) =>
      `Disable ${user.firstName}'s account? They will not be able to log in until an administrator enables it again.`,
  },
  enable: {
    title: 'Enable this account?',
    confirmLabel: 'Enable account',
    tone: 'primary',
    message: (user) => `Enable ${user.firstName}'s account? They will be able to log in again.`,
  },
};

export default function AdminUsersPage() {
  const { data, setUserDisabled, showToast } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [confirm, setConfirm] = useState(null);

  const users = useMemo(
    () => data.users.slice().sort((a, b) => new Date(b.joinedAt) - new Date(a.joinedAt)),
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
    if (statusFilter === 'DISABLED' && !user.disabled) return false;
    if (statusFilter === 'ENABLED' && user.disabled) return false;
    if (roleFilter !== 'ALL' && user.role !== roleFilter) return false;
    return true;
  });

  const handleConfirm = async () => {
    if (!confirm) return;
    const { type, user } = confirm;
    const result = await setUserDisabled(user.id, type === 'disable');
    setConfirm(null);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast(
      type === 'disable'
        ? `${user.firstName}'s account has been disabled.`
        : `${user.firstName}'s account has been enabled.`,
    );
  };

  const copy = confirm ? ACTION_COPY[confirm.type] : null;

  return (
    <div className="container page-section admin-page">
      <PageHeader
        title="User management"
        description="Review buyer, seller and administrator accounts. Disabled accounts cannot log in until they are enabled again."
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
            <option value="ALL">All accounts</option>
            <option value="ENABLED">Enabled</option>
            <option value="DISABLED">Disabled</option>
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
                  <th>Account</th>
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
                          value={user.disabled ? 'DISABLED' : 'ENABLED'}
                          label={user.disabled ? 'Disabled' : 'Enabled'}
                          tone={user.disabled ? 'red' : 'green'}
                        />
                      </td>
                      <td className="nowrap">{formatDate(user.joinedAt)}</td>
                      <td>
                        {user.role === 'ADMIN' ? (
                          <span className="muted">Protected account</span>
                        ) : (
                          <button
                            type="button"
                            className={user.disabled ? 'btn btn-secondary btn-sm' : 'btn btn-ghost btn-sm btn-danger-text'}
                            onClick={() => setConfirm({ type: user.disabled ? 'enable' : 'disable', user })}
                          >
                            {user.disabled ? 'Enable' : 'Disable'}
                          </button>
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

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Package, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategory, getUserById } from '../utils/marketplace';
import { formatDate, formatPrice } from '../utils/format';
import PageHeader from '../components/PageHeader';
import AdminTabs from '../components/AdminTabs';
import StatusBadge from '../components/StatusBadge';
import ItemImagePlaceholder from '../components/ItemImagePlaceholder';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';

export default function AdminItemsPage() {
  const { data, setAdminItemStatus, showToast } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [confirm, setConfirm] = useState(null);

  const items = data.items
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const filtered = items.filter((item) => {
    const term = search.trim().toLowerCase();
    const seller = getUserById(data, item.sellerId);
    if (
      term &&
      !item.title.toLowerCase().includes(term) &&
      !(seller?.firstName || '').toLowerCase().includes(term)
    ) {
      return false;
    }
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
    if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
    return true;
  });

  const handleConfirm = async () => {
    if (!confirm) return;
    const hiding = confirm.type === 'hide';
    const result = await setAdminItemStatus(confirm.item.id, hiding);
    const item = confirm.item;
    setConfirm(null);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast(
      hiding
        ? `“${item.title}” is now hidden from the public.`
        : `“${item.title}” is no longer hidden by an administrator.`,
    );
  };

  return (
    <div className="container page-section admin-page">
      <PageHeader
        title="Item management"
        description="Review every item. Hiding an item removes it from public pages while keeping its seller status unchanged."
      />
      <AdminTabs />

      <div className="card table-card">
        <div className="toolbar">
          <div className="input-icon toolbar-search">
            <Search size={16} aria-hidden="true" />
            <input
              className="input"
              type="search"
              placeholder="Search by title or seller"
              aria-label="Search items"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <select
            className="select toolbar-select"
            aria-label="Filter by item status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">For sale</option>
            <option value="SOLD">Sold</option>
            <option value="UNAVAILABLE">Unavailable</option>
          </select>
          <select
            className="select toolbar-select"
            aria-label="Filter by item type"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="ALL">All types</option>
            <option value="OBJECT">Objects</option>
            <option value="SERVICE">Services</option>
          </select>
          <span className="toolbar-count">
            {filtered.length} of {items.length} items
          </span>
        </div>

        {filtered.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Seller</th>
                  <th>Type</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Published</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const category = getCategory(item.categoryId);
                  const seller = getUserById(data, item.sellerId);
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="table-item">
                          <span className="table-item-thumb">
                            <ItemImagePlaceholder
                              categoryId={category?.id}
                              appliesTo={item.type}
                              variant="thumb"
                            />
                          </span>
                          <div>
                            <Link to={`/items/${item.id}`} className="table-user-name">
                              {item.title}
                            </Link>
                            <span className="table-user-email">
                              {category?.name || 'Uncategorised'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>{seller?.firstName || '—'}</td>
                      <td>{item.type === 'OBJECT' ? 'Object' : 'Service'}</td>
                      <td className="nowrap">{formatPrice(item)}</td>
                      <td>
                        <div className="table-actions">
                          <StatusBadge value={item.status} />
                          {item.adminDisabled && <span className="badge badge-red">Hidden by admin</span>}
                        </div>
                      </td>
                      <td className="nowrap">{formatDate(item.createdAt)}</td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/items/${item.id}`} className="btn btn-ghost btn-sm">
                            <Eye size={14} /> View
                          </Link>
                          {item.adminDisabled ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setConfirm({ type: 'restore', item })}
                            >
                              <Eye size={14} /> Restore
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm btn-danger-text"
                              onClick={() => setConfirm({ type: 'hide', item })}
                            >
                              <EyeOff size={14} /> Hide
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Package}
            title="No items match these filters"
            description="Try a different search term or filter."
            action={
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                  setTypeFilter('ALL');
                }}
              >
                Reset filters
              </button>
            }
            compact
          />
        )}
      </div>

      {confirm && (
        <ConfirmDialog
          title={confirm.type === 'hide' ? 'Hide this item?' : 'Restore this item?'}
          message={
            confirm.type === 'hide' ? (
              <>
                Hide <strong>“{confirm.item.title}”</strong> from the public? Its seller status stays
                unchanged, and the seller cannot edit or reactivate it while it is hidden.
              </>
            ) : (
              <>
                Stop hiding <strong>“{confirm.item.title}”</strong>? It will follow its normal seller
                status again.
              </>
            )
          }
          confirmLabel={confirm.type === 'hide' ? 'Hide item' : 'Restore item'}
          tone={confirm.type === 'hide' ? 'danger' : 'primary'}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}

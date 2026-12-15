import { useState } from 'react';
import { Check, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { classNames } from '../utils/format';
import PageHeader from '../components/PageHeader';
import AdminTabs from '../components/AdminTabs';
import CategoryIcon from '../components/CategoryIcon';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';

export default function AdminCategoriesPage() {
  const { data, addCategory, renameCategory, deleteCategory, showToast } = useApp();

  const [newName, setNewName] = useState('');
  const [newAppliesTo, setNewAppliesTo] = useState('OBJECT');
  const [addError, setAddError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);

  const typeRank = { OBJECT: 0, SERVICE: 1, BOTH: 2 };

  const categories = data.categories
    .slice()
    .sort((a, b) => {
      if (a.appliesTo !== b.appliesTo) return typeRank[a.appliesTo] - typeRank[b.appliesTo];
      return a.name.localeCompare(b.name);
    })
    .map((category) => ({
      ...category,
      itemCount: data.items.filter((item) => item.categoryId === category.id).length,
    }));

  const handleAdd = (event) => {
    event.preventDefault();
    setAddError('');
    const result = addCategory(newName, newAppliesTo);
    if (!result.ok) {
      setAddError(result.error);
      return;
    }
    setNewName('');
    showToast(`Category “${result.category.name}” added.`);
  };

  const startEdit = (category) => {
    setEditingId(category.id);
    setEditName(category.name);
    setEditError('');
  };

  const handleRename = (event) => {
    event.preventDefault();
    setEditError('');
    const result = renameCategory(editingId, editName);
    if (!result.ok) {
      setEditError(result.error);
      return;
    }
    setEditingId(null);
    showToast('Category renamed.');
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const result = deleteCategory(deleteTarget.id);
    const name = deleteTarget.name;
    setDeleteTarget(null);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast(`Category “${name}” deleted.`);
  };

  return (
    <div className="container page-section admin-page">
      <PageHeader
        title="Category management"
        description="Categories organise objects and services in Explore and in the item form. Each category belongs to one item type."
      />
      <AdminTabs />

      <section className="card form-card">
        <h2 className="form-card-title">Add a category</h2>
        <form className="category-add-form" onSubmit={handleAdd} noValidate>
          <div className="form-group">
            <label htmlFor="category-name">Category name</label>
            <input
              id="category-name"
              className="input"
              type="text"
              maxLength={40}
              placeholder="e.g. Sports Equipment"
              value={newName}
              onChange={(event) => {
                setNewName(event.target.value);
                setAddError('');
              }}
            />
          </div>
          <div className="form-group">
            <label htmlFor="category-type">Applies to</label>
            <select
              id="category-type"
              className="select"
              value={newAppliesTo}
              onChange={(event) => setNewAppliesTo(event.target.value)}
            >
              <option value="OBJECT">Objects (physical items)</option>
              <option value="SERVICE">Services</option>
              <option value="BOTH">Objects and services</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">
            <Plus size={16} /> Add category
          </button>
        </form>
        {addError && (
          <p className="form-error" role="alert">
            {addError}
          </p>
        )}
        <p className="form-hint">
          New categories appear immediately in the Explore filters and in the seller item form.
          New categories use a generic icon based on their type.
        </p>
      </section>

      <div className="card table-card">
        {categories.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Applies to</th>
                  <th>Items using it</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>
                      {editingId === category.id ? (
                        <form className="inline-edit" onSubmit={handleRename}>
                          <input
                            className="input"
                            type="text"
                            maxLength={40}
                            aria-label={`New name for ${category.name}`}
                            value={editName}
                            onChange={(event) => {
                              setEditName(event.target.value);
                              setEditError('');
                            }}
                            autoFocus
                          />
                          <button
                            type="submit"
                            className="btn btn-primary btn-sm"
                            aria-label="Save new name"
                          >
                            <Check size={15} /> Save
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel rename"
                          >
                            <X size={15} /> Cancel
                          </button>
                          {editError && (
                            <p className="field-error inline-edit-error" role="alert">
                              {editError}
                            </p>
                          )}
                        </form>
                      ) : (
                        <div className="table-category">
                          <span className="table-category-icon">
                            <CategoryIcon
                              slug={category.slug}
                              appliesTo={category.appliesTo}
                              size={17}
                            />
                          </span>
                          <div>
                            <strong>{category.name}</strong>
                            <span className="table-user-email">/{category.slug}</span>
                          </div>
                        </div>
                      )}
                    </td>
                    <td>
                      <StatusBadge
                        value={category.appliesTo}
                        label={
                          category.appliesTo === 'OBJECT'
                            ? 'Objects'
                            : category.appliesTo === 'SERVICE'
                              ? 'Services'
                              : 'Objects & Services'
                        }
                        tone={category.appliesTo === 'SERVICE' ? 'neutral' : 'gray'}
                      />
                    </td>
                    <td>
                      {category.itemCount > 0 ? (
                        `${category.itemCount} ${category.itemCount === 1 ? 'item' : 'items'}`
                      ) : (
                        <span className="muted">Not used</span>
                      )}
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => startEdit(category)}
                          disabled={editingId === category.id}
                        >
                          <Pencil size={14} /> Rename
                        </button>
                        <button
                          type="button"
                          className={classNames('btn btn-ghost btn-sm', 'btn-danger-text')}
                          onClick={() => setDeleteTarget(category)}
                          disabled={category.itemCount > 0}
                          title={
                            category.itemCount > 0
                              ? 'Categories used by existing items cannot be deleted.'
                              : 'Delete this category'
                          }
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Tag}
            title="No categories yet"
            description="Add a category above so sellers can classify their items."
            compact
          />
        )}
      </div>

      <p className="form-hint">
        Categories that are used by any item (including sold or removed ones) cannot be deleted,
        so existing items never lose their category. Renaming a category updates it everywhere
        automatically.
      </p>

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this category?"
          message={
            <>
              Delete the category <strong>“{deleteTarget.name}”</strong>? This cannot be undone.
            </>
          }
          confirmLabel="Delete category"
          tone="danger"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

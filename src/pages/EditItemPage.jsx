import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import ItemForm from '../components/ItemForm';
import EmptyState from '../components/EmptyState';

export default function EditItemPage() {
  const { itemId } = useParams();
  const { data, currentUser, updateItem, showToast } = useApp();
  const navigate = useNavigate();

  const item = data.items.find((item) => item.id === itemId);

  const breadcrumb = (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <Link to="/seller">Seller dashboard</Link>
      <ChevronRight size={14} aria-hidden="true" />
      <span aria-current="page">Edit item</span>
    </nav>
  );

  if (!item) {
    return (
      <div className="container page-section">
        {breadcrumb}
        <div className="card">
          <EmptyState
            icon={ShieldAlert}
            title="Item not found"
            description="This item does not exist or may have been deleted."
            action={
              <Link to="/seller" className="btn btn-primary">
                Back to seller dashboard
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (item.sellerId !== currentUser.id) {
    return (
      <div className="container page-section">
        {breadcrumb}
        <div className="card">
          <EmptyState
            icon={ShieldAlert}
            title="You can only edit your own items"
            description="This item belongs to another seller."
            action={
              <Link to="/seller" className="btn btn-primary">
                Back to seller dashboard
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (item.moderatedAt) {
    return (
      <div className="container page-section">
        {breadcrumb}
        <div className="card">
          <EmptyState
            icon={ShieldAlert}
            title="This item cannot be edited"
            description="This item was made unavailable by EMFBAI moderation. Contact support if you have questions."
            action={
              <Link to="/seller" className="btn btn-primary">
                Back to seller dashboard
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (item.status === 'SOLD') {
    return (
      <div className="container page-section">
        {breadcrumb}
        <div className="card">
          <EmptyState
            icon={ShieldAlert}
            title="This item can no longer be edited"
            description="Sold items are kept unchanged for existing transactions and reviews. You can publish a new item instead."
            action={
              <Link to="/seller" className="btn btn-primary">
                Back to seller dashboard
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const initialValues = {
    type: item.type,
    title: item.title,
    categoryId: item.categoryId,
    description: item.description,
    price: item.price == null ? '' : String(item.price),
    priceType: item.priceType,
    condition: item.condition || 'USED',
  };

  const handleSubmit = (values) => {
    const result = updateItem(item.id, values);
    if (result.ok) {
      showToast('Item updated.');
      navigate('/seller', { replace: true });
    }
    return result;
  };

  return (
    <div className="container page-section">
      {breadcrumb}

      <PageHeader
        title="Edit item"
        description={
          item.status === 'UNAVAILABLE'
            ? 'This item is currently unavailable. You can update it and reactivate it from your dashboard.'
            : 'Update the details of your item. Changes are visible immediately.'
        }
      />

      <ItemForm
        initialValues={initialValues}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/seller')}
      />
    </div>
  );
}

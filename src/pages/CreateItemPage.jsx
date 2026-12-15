import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import ItemForm from '../components/ItemForm';

export default function CreateItemPage() {
  const { createItem, showToast } = useApp();
  const navigate = useNavigate();

  const handleSubmit = async (values) => {
    const result = await createItem(values);
    if (result.ok) {
      showToast('Item published successfully.');
      navigate('/seller', { replace: true });
    }
    return result;
  };

  return (
    <div className="container page-section">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/seller">Seller dashboard</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">New item</span>
      </nav>

      <PageHeader
        title="Publish a new item"
        description="Describe what you are selling. Clear, honest items get more responses."
      />

      <ItemForm
        submitLabel="Publish item"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/seller')}
      />
    </div>
  );
}

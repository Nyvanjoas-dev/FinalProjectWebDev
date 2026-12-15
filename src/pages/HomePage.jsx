import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isItemPublic } from '../utils/marketplace';
import ItemCard from '../components/ItemCard';
import EmptyState from '../components/EmptyState';

/** Homepage: the product grid comes first — no promotional sections. */
export default function HomePage() {
  const { data } = useApp();

  const activeItems = useMemo(
    () =>
      data.items
        .filter(isItemPublic)
        .slice()
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [data.items],
  );

  return (
    <div className="container page-section">
      <div className="home-head">
        <h1>Recently listed</h1>
        <Link to="/explore" className="text-link">
          Explore all items <ArrowRight size={14} />
        </Link>
      </div>

      {activeItems.length > 0 ? (
        <div className="item-grid">
          {activeItems.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={Search}
            title="No items yet"
            description="New items will appear here as soon as sellers publish them."
            compact
          />
        </div>
      )}
    </div>
  );
}

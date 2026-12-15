import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getCategory } from '../utils/marketplace';
import { formatPrice } from '../utils/format';
import ItemImagePlaceholder from './ItemImagePlaceholder';
import StatusBadge from './StatusBadge';

/**
 * Product card: image area, name, price and sale status only.
 * Clicking the card opens the full item details page.
 */
export default function ItemCard({ item }) {
  const { data } = useApp();
  const category = getCategory(data, item.categoryId);

  return (
    <article className="item-card">
      <Link to={`/items/${item.id}`} className="item-card-link">
        <div className="item-card-media">
          <ItemImagePlaceholder
            slug={category?.slug}
            appliesTo={item.type}
            variant="card"
            index={1}
            total={item.imageCount}
          />
        </div>
        <div className="item-card-body">
          <h3 className="item-card-title">{item.title}</h3>
          <p className="item-card-price">{formatPrice(item)}</p>
          <p className="item-card-status">
            <StatusBadge value={item.status} />
          </p>
        </div>
      </Link>
    </article>
  );
}

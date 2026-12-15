import CategoryIcon from './CategoryIcon';
import { classNames } from '../utils/format';

/** Neutral image placeholder used everywhere instead of real photos. */
export default function ItemImagePlaceholder({
  categoryId,
  appliesTo,
  variant = 'card',
}) {
  const iconSize = variant === 'thumb' ? 20 : variant === 'detail' ? 44 : 28;

  return (
    <div className={classNames('img-placeholder', `img-placeholder-${variant}`)} aria-hidden="true">
      <span className="img-placeholder-icon">
        <CategoryIcon categoryId={categoryId} appliesTo={appliesTo} size={iconSize} />
      </span>
      {variant === 'detail' && <span className="img-placeholder-label">Photo placeholder</span>}
    </div>
  );
}

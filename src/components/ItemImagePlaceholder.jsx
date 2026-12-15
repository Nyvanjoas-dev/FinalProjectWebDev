import CategoryIcon from './CategoryIcon';
import { classNames } from '../utils/format';

/**
 * Neutral image placeholder used everywhere instead of real photos.
 * Dimensions stay consistent through CSS (4:3 on cards, 16:10 on detail pages).
 * The "Photo placeholder" label is only shown on the details page so product
 * cards stay clean.
 */
export default function ItemImagePlaceholder({
  slug,
  appliesTo,
  variant = 'card',
  index = 1,
  total = 1,
}) {
  const iconSize = variant === 'thumb' ? 20 : variant === 'detail' ? 44 : 28;
  const label =
    variant === 'detail'
      ? total > 1
        ? `Photo placeholder ${index} of ${total}`
        : 'Photo placeholder'
      : '';

  return (
    <div className={classNames('img-placeholder', `img-placeholder-${variant}`)} aria-hidden="true">
      <span className="img-placeholder-icon">
        <CategoryIcon slug={slug} appliesTo={appliesTo} size={iconSize} />
      </span>
      {label && <span className="img-placeholder-label">{label}</span>}
    </div>
  );
}

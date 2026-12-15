import { Star } from 'lucide-react';
import { classNames } from '../utils/format';

const STARS = [1, 2, 3, 4, 5];

/** Read-only star rating; supports fractional fills for average ratings. */
export default function RatingStars({ value = 0, size = 14, showValue = false, className }) {
  const clamped = Math.max(0, Math.min(5, value));
  const fillWidth = `${(clamped / 5) * 100}%`;

  return (
    <span
      className={classNames('rating', className)}
      role="img"
      aria-label={`${clamped.toFixed(1)} out of 5 stars`}
    >
      <span className="rating-stars" aria-hidden="true">
        <span className="rating-stars-base">
          {STARS.map((star) => (
            <Star key={star} size={size} />
          ))}
        </span>
        <span className="rating-stars-fill" style={{ width: fillWidth }}>
          {STARS.map((star) => (
            <Star key={star} size={size} />
          ))}
        </span>
      </span>
      {showValue && <span className="rating-value">{clamped.toFixed(1)}</span>}
    </span>
  );
}

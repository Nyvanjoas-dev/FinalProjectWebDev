import { useState } from 'react';
import { Star } from 'lucide-react';
import Modal from './Modal';
import { classNames } from '../utils/format';

const RATING_LABELS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' };

/**
 * Simple review form: 1–5 stars + written comment, linked to a completed
 * transaction. Only rendered inside protected pages for a member's own
 * eligible transaction; `addReview` checks every rule again (and the future
 * backend will validate them a second time).
 * `onSubmit(rating, comment)` returns { ok, error } from the context action.
 */
export default function ReviewModal({ title, subtitle, onSubmit, onClose }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');
    if (!rating) {
      setError('Choose a rating from 1 to 5 stars.');
      return;
    }
    if (comment.trim().length < 5) {
      setError('Write a short comment (at least 5 characters).');
      return;
    }
    const result = onSubmit(rating, comment);
    if (result && !result.ok) {
      setError(result.error || 'Something went wrong. Please try again.');
      return;
    }
    onClose();
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="review-form" className="btn btn-primary">
            Submit review
          </button>
        </>
      }
    >
      <form id="review-form" className="form" onSubmit={handleSubmit} noValidate>
        {subtitle && <p className="modal-context">{subtitle}</p>}

        <fieldset className="rating-fieldset">
          <legend>Your rating</legend>
          <div className="rating-picker" role="radiogroup" aria-label="Rating from 1 to 5 stars">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} star${value > 1 ? 's' : ''} — ${RATING_LABELS[value]}`}
                className={classNames('rating-pick', value <= rating && 'selected')}
                onClick={() => {
                  setRating(value);
                  setError('');
                }}
              >
                <Star size={24} fill={value <= rating ? 'currentColor' : 'none'} />
              </button>
            ))}
            <span className="rating-pick-label">
              {rating ? `${rating}/5 — ${RATING_LABELS[rating]}` : 'Select a rating'}
            </span>
          </div>
        </fieldset>

        <div className="form-group">
          <label htmlFor="review-comment">Comment</label>
          <textarea
            id="review-comment"
            className="textarea"
            rows={4}
            maxLength={600}
            placeholder="Describe how the exchange went"
            value={comment}
            onChange={(event) => {
              setComment(event.target.value);
              setError('');
            }}
          />
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <p className="form-hint">
          Reviews are public. Only the buyer and seller of a completed exchange can leave a review,
          and each person can review a transaction once.
        </p>
      </form>
    </Modal>
  );
}

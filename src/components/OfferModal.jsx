import { useState } from 'react';
import Modal from './Modal';

/**
 * Used both for a buyer's first offer and for counter-offers from either party.
 * `onSubmit(amount, message)` returns { ok, error } from the context action.
 */
export default function OfferModal({
  title,
  contextLabel,
  hint,
  submitLabel = 'Send offer',
  onSend,
  onClose,
}) {
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');
    const value = Number(amount);
    if (!amount || !Number.isFinite(value) || value <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (value > 1000000) {
      setError('The amount is too large.');
      return;
    }
    const result = onSend(value, message);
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
          <button type="submit" form="offer-form" className="btn btn-primary">
            {submitLabel}
          </button>
        </>
      }
    >
      <form id="offer-form" className="form" onSubmit={handleSubmit} noValidate>
        {contextLabel && <p className="modal-context">{contextLabel}</p>}

        <div className="form-group">
          <label htmlFor="offer-amount">Amount (USD)</label>
          <div className="input-money">
            <span aria-hidden="true">$</span>
            <input
              id="offer-amount"
              className="input"
              type="number"
              min="1"
              step="0.01"
              inputMode="decimal"
              placeholder="0"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              autoFocus
            />
          </div>
          {hint && <p className="form-hint">{hint}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="offer-message">
            Message <span className="optional">(optional)</span>
          </label>
          <textarea
            id="offer-message"
            className="textarea"
            rows={3}
            maxLength={300}
            placeholder="Add a short note for the other party"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <p className="form-hint">
          An offer only becomes an agreement once the other party accepts it. EMFBAI does not
          collect payments.
        </p>
      </form>
    </Modal>
  );
}

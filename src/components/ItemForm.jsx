import { useMemo, useState } from 'react';
import { Briefcase, Package } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { classNames } from '../utils/format';

const EMPTY_VALUES = {
  type: 'OBJECT',
  title: '',
  categoryId: '',
  description: '',
  price: '',
  priceType: 'FIXED',
  condition: 'USED',
};

/** Shared form for creating and editing an item. */
export default function ItemForm({
  initialValues,
  submitLabel = 'Publish item',
  onSubmit,
  onCancel,
}) {
  const { data } = useApp();
  const [values, setValues] = useState({ ...EMPTY_VALUES, ...(initialValues || {}) });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const categories = useMemo(
    () =>
      data.categories.filter(
        (category) => category.appliesTo === values.type || category.appliesTo === 'BOTH',
      ),
    [data.categories, values.type],
  );

  const isService = values.type === 'SERVICE';
  const isQuote = isService && values.priceType === 'QUOTE';

  const setField = (field, value) => {
    setValues((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'type') {
        next.priceType = 'FIXED';
        next.condition = 'USED';
        next.price = '';
        const categoryStillValid = data.categories.some(
          (category) =>
            category.id === prev.categoryId &&
            (category.appliesTo === value || category.appliesTo === 'BOTH'),
        );
        if (!categoryStillValid) next.categoryId = '';
      }
      if (field === 'priceType' && value === 'QUOTE') next.price = '';
      return next;
    });
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (values.title.trim().length < 5) next.title = 'Title must be at least 5 characters.';
    if (!values.categoryId) next.categoryId = 'Choose a category.';
    if (!isService && !['NEW', 'USED'].includes(values.condition)) {
      next.condition = 'Choose the condition.';
    }
    if (!isQuote) {
      const price = Number(values.price);
      if (values.price === '' || !Number.isFinite(price) || price <= 0) {
        next.price = 'Enter a price greater than zero.';
      } else if (price > 1000000) {
        next.price = 'The price is too large.';
      }
    }
    return next;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError('');
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError('Please fix the highlighted fields before continuing.');
      return;
    }
    const result = onSubmit({
      ...values,
      priceType: isService ? values.priceType : 'FIXED',
      condition: isService ? null : values.condition,
      price: isQuote ? null : values.price,
    });
    if (result && !result.ok) {
      setFormError(result.error || 'Something went wrong. Please try again.');
    }
  };

  const priceLabel = isService && values.priceType === 'HOURLY' ? 'Hourly rate (USD)' : 'Price (USD)';

  return (
    <form className="form item-form" onSubmit={handleSubmit} noValidate>
      <section className="card form-card">
        <h2 className="form-card-title">Item type</h2>
        <p className="form-card-subtitle">
          Choose whether you are selling a physical object or offering a service.
        </p>
        <div className="choice-grid" role="radiogroup" aria-label="Item type">
          <label className={classNames('choice-card', values.type === 'OBJECT' && 'selected')}>
            <input
              type="radio"
              name="item-type"
              value="OBJECT"
              checked={values.type === 'OBJECT'}
              onChange={() => setField('type', 'OBJECT')}
            />
            <span className="choice-content">
              <Package size={20} />
              <span>
                <strong>Object</strong>
                <small>Physical item such as electronics, clothing, furniture or books.</small>
              </span>
            </span>
          </label>
          <label className={classNames('choice-card', values.type === 'SERVICE' && 'selected')}>
            <input
              type="radio"
              name="item-type"
              value="SERVICE"
              checked={values.type === 'SERVICE'}
              onChange={() => setField('type', 'SERVICE')}
            />
            <span className="choice-content">
              <Briefcase size={20} />
              <span>
                <strong>Service</strong>
                <small>Work you offer such as design, programming, photography, repairs or tutoring.</small>
              </span>
            </span>
          </label>
        </div>
      </section>

      <section className="card form-card">
        <h2 className="form-card-title">Item details</h2>

        <div className="form-grid">
          <div className="form-group span-2">
            <label htmlFor="item-title">Title</label>
            <input
              id="item-title"
              className="input"
              type="text"
              maxLength={90}
              placeholder={isService ? 'e.g. Logo & Brand Identity Design' : 'e.g. iPhone 13 128GB — Midnight'}
              value={values.title}
              onChange={(event) => setField('title', event.target.value)}
            />
            {errors.title && <p className="field-error">{errors.title}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="item-category">Category</label>
            <select
              id="item-category"
              className="select"
              value={values.categoryId}
              onChange={(event) => setField('categoryId', event.target.value)}
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.categoryId && <p className="field-error">{errors.categoryId}</p>}
          </div>

          {isService ? (
            <div className="form-group">
              <label htmlFor="item-price-type">Pricing type</label>
              <select
                id="item-price-type"
                className="select"
                value={values.priceType}
                onChange={(event) => setField('priceType', event.target.value)}
              >
                <option value="FIXED">Fixed price</option>
                <option value="HOURLY">Hourly rate</option>
                <option value="QUOTE">Quote on request</option>
              </select>
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="item-condition">Condition</label>
              <select
                id="item-condition"
                className="select"
                value={values.condition}
                onChange={(event) => setField('condition', event.target.value)}
              >
                <option value="USED">Used</option>
                <option value="NEW">New</option>
              </select>
              {errors.condition && <p className="field-error">{errors.condition}</p>}
            </div>
          )}

          {isQuote ? (
            <div className="form-group">
              <span className="label">Price</span>
              <div className="info-box">
                Quote on request — no price is displayed. Buyers will message you to discuss the
                scope and cost.
              </div>
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="item-price">{priceLabel}</label>
              <div className="input-money">
                <span aria-hidden="true">$</span>
                <input
                  id="item-price"
                  className="input"
                  type="number"
                  min="1"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0"
                  value={values.price}
                  onChange={(event) => setField('price', event.target.value)}
                />
              </div>
              {errors.price && <p className="field-error">{errors.price}</p>}
            </div>
          )}

          <div className="form-group span-2">
            <label htmlFor="item-description">
              Description <span className="optional">(optional)</span>
            </label>
            <textarea
              id="item-description"
              className="textarea"
              rows={6}
              maxLength={2000}
              placeholder="Describe the item or service, its condition or scope, and how you would like the exchange to happen."
              value={values.description}
              onChange={(event) => setField('description', event.target.value)}
            />
            <div className="field-foot">
              <span className="form-hint">Optional. Be clear and honest.</span>
              <span className="form-hint">{values.description.trim().length}/2000</span>
            </div>
            {errors.description && <p className="field-error">{errors.description}</p>}
          </div>
        </div>
      </section>

      {formError && (
        <p className="form-error-banner" role="alert">
          {formError}
        </p>
      )}

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

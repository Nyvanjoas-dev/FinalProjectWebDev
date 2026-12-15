import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { classNames } from '../utils/format';
import ItemCard from '../components/ItemCard';
import EmptyState from '../components/EmptyState';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];

export default function ExplorePage() {
  const { data } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const query = searchParams.get('q') || '';
  const rawType = searchParams.get('type') || 'ALL';
  const type = ['OBJECT', 'SERVICE'].includes(rawType) ? rawType : 'ALL';
  const categorySlug = searchParams.get('category') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = SORT_OPTIONS.some((option) => option.value === searchParams.get('sort'))
    ? searchParams.get('sort')
    : 'newest';

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === '' || value == null) next.delete(key);
      else next.set(key, value);
    });
    setSearchParams(next, { replace: true });
  };

  const handleTypeChange = (nextType) => {
    const changes = { type: nextType === 'ALL' ? '' : nextType };
    const selectedCategory = data.categories.find((category) => category.slug === categorySlug);
    if (
      nextType !== 'ALL' &&
      selectedCategory &&
      selectedCategory.appliesTo !== 'BOTH' &&
      selectedCategory.appliesTo !== nextType
    ) {
      changes.category = '';
    }
    updateParams(changes);
  };

  const handleCategoryChange = (nextSlug) => {
    const category = data.categories.find((item) => item.slug === nextSlug);
    if (category) {
      // A "BOTH" category (Others) applies to objects and services, so no type filter is forced.
      updateParams({
        category: nextSlug,
        type: category.appliesTo === 'BOTH' ? '' : category.appliesTo,
      });
    } else {
      updateParams({ category: '' });
    }
  };

  const hasActiveFilters =
    query || type !== 'ALL' || categorySlug || minPrice || maxPrice || sort !== 'newest';

  const results = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    let items = data.items.filter((item) => item.status === 'ACTIVE');

    if (type !== 'ALL') {
      items = items.filter((item) => item.type === type);
    }

    if (categorySlug) {
      const category = data.categories.find((item) => item.slug === categorySlug);
      items = items.filter((item) => category && item.categoryId === category.id);
    }

    if (keyword) {
      const terms = keyword.split(/\s+/).filter(Boolean);
      items = items.filter((item) => {
        const category = data.categories.find((item) => item.id === item.categoryId);
        const haystack = [item.title, item.description, category?.name || '']
          .join(' ')
          .toLowerCase();
        return terms.every((term) => haystack.includes(term));
      });
    }

    if (minPrice !== '' || maxPrice !== '') {
      const min = minPrice !== '' ? Number(minPrice) : null;
      const max = maxPrice !== '' ? Number(maxPrice) : null;
      items = items.filter((item) => {
        if (item.price == null) return false; // "Quote on request" has no numeric price
        if (min != null && Number.isFinite(min) && item.price < min) return false;
        if (max != null && Number.isFinite(max) && item.price > max) return false;
        return true;
      });
    }

    const sorted = [...items];
    if (sort === 'price-asc') {
      sorted.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    } else if (sort === 'price-desc') {
      sorted.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
    } else {
      sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return sorted;
  }, [data, query, type, categorySlug, minPrice, maxPrice, sort]);

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  return (
    <div className="container page-section">
      <div className="explore-head">
        <div>
          <h1>Explore items</h1>
          <p>Objects and services posted by EMFBAI members.</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary filters-toggle"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
        >
          <SlidersHorizontal size={16} />
          {filtersOpen ? 'Hide filters' : 'Filters'}
        </button>
      </div>

      <div className="explore-layout">
        <aside
          className={classNames('card filters-panel', !filtersOpen && 'collapsed')}
          aria-label="Filter items"
        >
          <div className="filters-header">
            <h2>Filters</h2>
            {hasActiveFilters && (
              <button type="button" className="text-btn" onClick={clearFilters}>
                <RotateCcw size={13} /> Clear all
              </button>
            )}
          </div>

          <div className="filter-group">
            <span className="label">Item type</span>
            <div className="segmented" role="group" aria-label="Item type">
              {[
                { value: 'ALL', label: 'All' },
                { value: 'OBJECT', label: 'Objects' },
                { value: 'SERVICE', label: 'Services' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={classNames('segmented-btn', type === option.value && 'active')}
                  aria-pressed={type === option.value}
                  onClick={() => handleTypeChange(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="label" htmlFor="filter-keyword">
              Keyword
            </label>
            <div className="input-icon">
              <Search size={16} aria-hidden="true" />
              <input
                id="filter-keyword"
                className="input"
                type="search"
                placeholder="Keyword or title"
                value={query}
                onChange={(event) => updateParams({ q: event.target.value })}
              />
            </div>
          </div>

          <div className="filter-group">
            <label className="label" htmlFor="filter-category">
              Category
            </label>
            <select
              id="filter-category"
              className="select"
              value={data.categories.some((category) => category.slug === categorySlug) ? categorySlug : ''}
              onChange={(event) => handleCategoryChange(event.target.value)}
            >
              <option value="">All categories</option>
              {data.categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <span className="label">Price range (USD)</span>
            <div className="price-range">
              <input
                className="input"
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="Min"
                aria-label="Minimum price"
                value={minPrice}
                onChange={(event) => updateParams({ minPrice: event.target.value })}
              />
              <span aria-hidden="true">–</span>
              <input
                className="input"
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="Max"
                aria-label="Maximum price"
                value={maxPrice}
                onChange={(event) => updateParams({ maxPrice: event.target.value })}
              />
            </div>
            <p className="form-hint">
              Quote-on-request services are hidden while a price range is set.
            </p>
          </div>

          <div className="filter-group">
            <label className="label" htmlFor="filter-sort">
              Sort by
            </label>
            <select
              id="filter-sort"
              className="select"
              value={sort}
              onChange={(event) => updateParams({ sort: event.target.value === 'newest' ? '' : event.target.value })}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </aside>

        <section className="explore-results" aria-label="Search results">
          <div className="results-bar">
            <p>
              <strong>{results.length}</strong> {results.length === 1 ? 'item' : 'items'} found
            </p>
          </div>

          {results.length > 0 ? (
            <div className="item-grid explore-grid">
              {results.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="card">
              <EmptyState
                icon={Search}
                title="No items match your filters"
                description="Try a different keyword, a wider price range or another category."
                action={
                  <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                    Clear all filters
                  </button>
                }
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

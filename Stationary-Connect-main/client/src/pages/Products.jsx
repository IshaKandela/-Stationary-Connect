import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function Products() {
  const [data, setData] = useState({ products: [], total: 0 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('latest');
  const [page, setPage] = useState(1);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (category) params.set('category', category);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    params.set('sort', sort);
    params.set('page', page);
    params.set('limit', '12');
    api(`/api/catalog?${params}`)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [debouncedSearch, category, minPrice, maxPrice, sort, page]);

  useEffect(() => {
    api('/api/categories').then(setCategories).catch(() => {});
  }, []);

  const hasActiveFilters = category || minPrice || maxPrice || debouncedSearch;
  const activeFilterCount = [category, minPrice, maxPrice, debouncedSearch].filter(Boolean).length;

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    setPage(1);
  };

  return (
    <div className="products-page">
      <h1 className="page-title">Browse products</h1>
      <p className="page-subtitle">Search and filter stationery listed by students on your campus.</p>

      <div className="filters-bar">
        <div className="filters-search-wrap">
          <div className="filters-search-icon-wrap" aria-hidden>
            <svg className="filters-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </div>
          <input
            type="search"
            className="filters-search-input"
            placeholder="Search by name or keyword…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            aria-label="Search products"
          />
        </div>

        <div className="filters-row">
          <div className="filters-categories">
            <span className="filters-label">Category</span>
            <div className="filter-chips">
              <button
                type="button"
                className={`filter-chip ${!category ? 'active' : ''}`}
                onClick={() => { setCategory(''); setPage(1); }}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`filter-chip ${category === c ? 'active' : ''}`}
                  onClick={() => { setCategory(c); setPage(1); }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="filters-sort-wrap">
            <label htmlFor="sort-select" className="filters-label">Sort</label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1); }}
              className="filters-sort-select"
              aria-label="Sort order"
            >
              <option value="latest">Latest first</option>
              <option value="price">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </div>
        </div>

        <div className="filters-more-row">
          <button
            type="button"
            className="filters-more-toggle"
            onClick={() => setShowMoreFilters((v) => !v)}
            aria-expanded={showMoreFilters}
          >
            {showMoreFilters ? 'Less filters' : 'More filters'}
            {activeFilterCount > 0 && (
              <span className="filters-badge">{activeFilterCount}</span>
            )}
          </button>
          {hasActiveFilters && (
            <button type="button" className="filters-clear" onClick={clearFilters}>
              Clear all
            </button>
          )}
        </div>

        {showMoreFilters && (
          <div className="filters-expanded">
            <div className="filters-price-row">
              <label className="filters-price-label">
                <span>Min price (₹)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0"
                  value={minPrice}
                  onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
                  aria-label="Minimum price"
                />
              </label>
              <label className="filters-price-label">
                <span>Max price (₹)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Any"
                  value={maxPrice}
                  onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                  aria-label="Maximum price"
                />
              </label>
            </div>
          </div>
        )}

        {hasActiveFilters && (
          <div className="filters-active">
            {debouncedSearch && (
              <span className="filter-tag">
                Search: {debouncedSearch}
                <button type="button" onClick={() => setSearch('')} aria-label="Clear search">×</button>
              </span>
            )}
            {category && (
              <span className="filter-tag">
                {category}
                <button type="button" onClick={() => setCategory('')} aria-label={`Clear ${category}`}>×</button>
              </span>
            )}
            {(minPrice || maxPrice) && (
              <span className="filter-tag">
                ₹{minPrice || '0'}–{maxPrice || '∞'}
                <button type="button" onClick={() => { setMinPrice(''); setMaxPrice(''); }} aria-label="Clear price">×</button>
              </span>
            )}
          </div>
        )}
      </div>
      {loading ? (
        <p style={{ color: 'var(--ink-muted)' }}>Loading…</p>
      ) : (
        <>
          <p className="results-count">{data.total} product{data.total !== 1 ? 's' : ''}</p>
          <div className="product-grid">
            {data.products.map((p) => (
              <Link key={p._id} to={`/products/${p._id}`} className="product-card">
                {p.images?.[0] ? (
                  <div className="product-card-image-wrap">
                    <img src={p.images[0]} alt="" className="product-card-image" />
                  </div>
                ) : (
                  <div className="product-card-image-placeholder" />
                )}
                <h3 className="product-card-title">{p.name}</h3>
                <p className="product-card-price">₹{p.price}</p>
                <p className="product-card-meta">{p.category}</p>
                <p className="product-card-quantity">
                  {p.quantityType === 'pack' ? `${p.quantity ?? 1} pack(s) × ${p.packSize ?? '?'}` : `${p.quantity ?? 1} available`}
                </p>
                <span className={p.availability ? 'available' : 'unavailable'}>
                  {p.availability ? 'Available' : 'Unavailable'}
                </span>
              </Link>
            ))}
          </div>
          {data.total > 12 && (
            <div className="pagination">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.9375rem', color: 'var(--ink-muted)' }}>Page {page}</span>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page * 12 >= data.total}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { api } from '../lib/api';

function PlaceOrder({ productId, maxPrice, maxQty, quantityType, packSize }) {
  const [pricePerUnit, setPricePerUnit] = useState(String(maxPrice));
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const isPack = quantityType === 'pack';
  const unitWord = isPack ? 'pack' : 'unit';
  const priceNum = Number(pricePerUnit);
  const totalItems = isPack ? qty * (packSize ?? 1) : qty;
  const totalPrice = priceNum * qty;
  const isValid = !isNaN(priceNum) && priceNum > 0 && priceNum <= maxPrice && qty >= 1 && qty <= maxQty;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isValid) return;
    setLoading(true);
    try {
      await api('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ productId, agreedPrice: priceNum, quantity: qty }),
      });
      navigate('/orders');
    } catch (err) {
      alert(err.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="place-order-form">
      {/* Quantity row */}
      <div className="place-order-row">
        <label className="place-order-label">
          <span>How many {isPack ? 'packs' : 'units'}?</span>
          <span className="place-order-hint">
            {maxQty} {unitWord}{maxQty !== 1 ? 's' : ''} available
            {isPack && ` · ${packSize} items each`}
          </span>
        </label>
        <div className="place-order-qty-wrap">
          <button type="button" className="qty-btn" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease">−</button>
          <span className="qty-value">
            {qty} {unitWord}{qty > 1 ? 's' : ''}
            {isPack && <span className="qty-items-total">&nbsp;({totalItems} items)</span>}
          </span>
          <button type="button" className="qty-btn" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="Increase">+</button>
        </div>
      </div>

      {/* Price row */}
      <div className="place-order-row">
        <label className="place-order-label">
          <span>Price per {unitWord} (₹)</span>
          <span className="place-order-hint">Listed at ₹{maxPrice} — negotiate in chat if needed</span>
        </label>
        <input
          type="number"
          className="form-input"
          step="0.01"
          min="1"
          max={maxPrice}
          value={pricePerUnit}
          onChange={(e) => setPricePerUnit(e.target.value)}
          aria-label={`Price per ${unitWord} in rupees`}
        />
      </div>

      {/* Total summary + submit */}
      <div className="place-order-summary">
        <span className="place-order-total">
          {qty} {unitWord}{qty > 1 ? 's' : ''} × ₹{isNaN(priceNum) ? '—' : priceNum} = <strong>₹{isNaN(priceNum) ? '—' : totalPrice.toFixed(2)}</strong>
        </span>
        <button type="submit" className="btn btn-primary" disabled={loading || !isValid}>
          {loading ? 'Placing…' : 'Place order'}
        </button>
      </div>
    </form>
  );
}

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { openChat } = useChat();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api(`/api/catalog/${id}`)
      .then(setProduct)
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p style={{ color: 'var(--ink-muted)' }}>Loading…</p>;
  if (!product) return <p>Product not found. <Link to="/products">Back to products</Link></p>;

  const seller = product.sellerId;
  const canMessage = user && user.activeRole === 'Buyer' && seller?._id !== (user.id || user._id);

  return (
    <div className="product-detail-page">
      <Link to="/products" className="btn btn-ghost product-detail-back">
        ← Back to products
      </Link>

      <div className="product-detail-layout">
        <div className="product-detail-main card">
          {product.images?.[0] && (
            <div className="product-detail-image-wrap">
              <img src={product.images[0]} alt={product.name} className="product-detail-image" />
            </div>
          )}
          <div className="product-detail-header">
            <h1 className="product-detail-title">{product.name}</h1>
            <span className={`availability-badge ${product.availability ? 'available' : 'unavailable'}`}>
              {product.availability ? 'Available' : 'Unavailable'}
            </span>
          </div>
          <p className="product-detail-price">
            ₹{product.price}
            <span className="product-detail-price-unit">
              {product.quantityType === 'pack' ? ' / pack' : ' / unit'}
            </span>
          </p>
          <p className="product-detail-category">{product.category}</p>
          <p className="product-detail-quantity">
            {product.quantityType === 'pack' ? (
              <>
                <span className="qty-stock-pill">{product.quantity ?? 1} pack{(product.quantity ?? 1) !== 1 ? 's' : ''} in stock</span>
                <span className="qty-stock-breakdown">
                  {product.packSize ?? '?'} items per pack &nbsp;&middot;&nbsp; {(product.quantity ?? 1) * (product.packSize ?? 1)} items total
                </span>
              </>
            ) : (
              <span className="qty-stock-pill">{product.quantity ?? 1} unit{(product.quantity ?? 1) !== 1 ? 's' : ''} in stock</span>
            )}
          </p>
          {product.description && (
            <p className="product-detail-desc">{product.description}</p>
          )}
        </div>

        <aside className="product-detail-sidebar">
          <div className="product-detail-actions card">
            <h3 className="product-detail-actions-title">Buy this item</h3>
            {user?.activeRole === 'Buyer' && product.availability && seller?._id !== (user?.id || user?._id) && (
              <PlaceOrder
                productId={product._id}
                maxPrice={product.price}
                maxQty={product.quantity ?? 1}
                quantityType={product.quantityType}
                packSize={product.packSize}
              />
            )}
            {canMessage && (
              <button
                type="button"
                className="btn btn-secondary btn-message-seller"
                onClick={() => openChat(product._id, product.name)}
              >
                Message seller
              </button>
            )}
          </div>

          {seller && (
            <div className="product-detail-seller card">
              <h3 className="product-detail-seller-title">Seller</h3>
              <p className="product-detail-seller-name">{seller.name}</p>
              {seller.email && (
                <p className="product-detail-seller-email">{seller.email}</p>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

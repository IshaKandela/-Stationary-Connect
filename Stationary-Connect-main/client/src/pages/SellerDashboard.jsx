import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { useSocketEvent } from '../lib/socket';

const MAX_IMAGES = 3;

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      let result = reader.result;
      if (result.length > 350000) {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let w = img.width, h = img.height;
          while (w * h > 600 * 600 && (w > 1 || h > 1)) {
            w = Math.floor(w * 0.8);
            h = Math.floor(h * 0.8);
          }
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.75));
        };
        img.onerror = () => resolve(result);
        img.src = result;
      } else resolve(result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function SellerDashboard() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '', description: '', price: '', category: '', categoryOther: '',
    availability: true, quantity: '1', quantityType: 'individual', packSize: '',
    images: [],
  });

  const handleProductDeleted = useCallback(({ productId }) => {
    setProducts((prev) => prev.filter((p) => String(p._id) !== String(productId)));
  }, []);

  useSocketEvent('productDeleted', handleProductDeleted);

  useEffect(() => {
    if (user?.activeRole !== 'Seller') return;
    Promise.all([api('/api/products'), api('/api/categories')])
      .then(([prods, cats]) => {
        setProducts(prods);
        setCategories(cats);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user?.activeRole]);

  const resetForm = () => {
    setForm({
      name: '', description: '', price: '', category: '', categoryOther: '',
      availability: true, quantity: '1', quantityType: 'individual', packSize: '',
      images: [],
    });
    setEditing(null);
  };

  const getCategoryValue = () => {
    if (form.category === 'Other' && form.categoryOther?.trim()) return form.categoryOther.trim();
    return form.category || '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const category = getCategoryValue();
    if (!category) {
      alert('Please select or specify a category.');
      return;
    }
    const payload = {
      name: form.name.trim(),
      description: (form.description || '').trim(),
      price: Number(form.price) || 0,
      category,
      availability: form.availability,
      quantity: Number(form.quantity) || 1,
      quantityType: form.quantityType,
      packSize: form.quantityType === 'pack' && form.packSize ? Number(form.packSize) : undefined,
      images: form.images,
    };
    try {
      if (editing) {
        await api(`/api/products/${editing._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setProducts((prev) =>
          prev.map((p) => (p._id === editing._id ? { ...p, ...payload, price: Number(payload.price) } : p))
        );
      } else {
        const created = await api('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setProducts((prev) => [created, ...prev]);
      }
      resetForm();
    } catch (err) {
      const msg = err.message || err.errors?.[0]?.msg || 'Failed to save';
      alert(msg);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    try {
      await api(`/api/products/${id}`, { method: 'DELETE' });
      setProducts((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      alert(err.message || 'Delete failed');
    }
  };

  const startEdit = (p) => {
    setEditing(p);
    const inList = categories.includes(p.category);
    const isOther = p.category === 'Other' || !inList;
    setForm({
      name: p.name,
      description: p.description || '',
      price: String(p.price),
      category: inList ? p.category : 'Other',
      categoryOther: isOther ? (p.category === 'Other' ? '' : p.category) : '',
      availability: p.availability !== false,
      quantity: String(p.quantity ?? 1),
      quantityType: p.quantityType || 'individual',
      packSize: p.packSize ? String(p.packSize) : '',
      images: p.images || [],
    });
  };

  const handleImageAdd = async (e) => {
    const files = Array.from(e.target.files || []);
    if (form.images.length + files.length > MAX_IMAGES) {
      alert(`Max ${MAX_IMAGES} images allowed`);
      return;
    }
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue;
      try {
        const b64 = await fileToBase64(f);
        setForm((prev) => ({ ...prev, images: [...prev.images, b64].slice(0, MAX_IMAGES) }));
      } catch (err) {
        console.error(err);
      }
    }
    e.target.value = '';
  };

  const removeImage = (i) => {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, idx) => idx !== i) }));
  };

  if (user?.activeRole !== 'Seller') {
    return (
      <p className="page-subtitle">Switch to Seller role to manage products.</p>
    );
  }

  if (loading) return <p style={{ color: 'var(--ink-muted)' }}>Loading…</p>;

  return (
    <div className="seller-dashboard">
      <h1 className="page-title">My products</h1>
      <p className="page-subtitle">Add, edit, or remove your listings.</p>
      <form onSubmit={handleSubmit} className="product-form card">
        <div className="input-group">
          <label htmlFor="prod-name">Product name</label>
          <input
            id="prod-name"
            type="text"
            className="form-input"
            placeholder="e.g. Blue ballpoint pen"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
        </div>
        <div className="input-group">
          <label htmlFor="prod-desc">Description</label>
          <textarea
            id="prod-desc"
            className="form-input"
            placeholder="Condition, details…"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={3}
          />
        </div>
        <div className="product-form-row product-form-row-three">
          <div className="input-group">
            <label htmlFor="prod-price">Price (₹)</label>
            <input
              id="prod-price"
              type="number"
              className="form-input"
              step="0.01"
              min="0"
              placeholder="0"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              required
            />
          </div>
          <div className="input-group">
            <label htmlFor="prod-cat">Category</label>
            <select
              id="prod-cat"
              className="form-input"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value, categoryOther: e.target.value === 'Other' ? f.categoryOther : '' }))}
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="input-group product-quantity-inline">
            <label>Quantity</label>
            <div className="quantity-fields">
              <select
                className="form-input quantity-type-select"
                value={form.quantityType}
                onChange={(e) => setForm((f) => ({ ...f, quantityType: e.target.value }))}
              >
                <option value="individual">Individual</option>
                <option value="pack">Pack of</option>
              </select>
              {form.quantityType === 'pack' && (
                <>
                  <input
                    type="number"
                    className="form-input quantity-input"
                    min="1"
                    placeholder="10"
                    value={form.packSize}
                    onChange={(e) => setForm((f) => ({ ...f, packSize: e.target.value }))}
                  />
                  <span className="quantity-label">×</span>
                </>
              )}
              <input
                type="number"
                className="form-input quantity-input"
                min="1"
                placeholder="1"
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
              />
              <span className="quantity-label">{form.quantityType === 'pack' ? 'packs' : 'available'}</span>
            </div>
          </div>
        </div>
        {form.category === 'Other' && (
          <div className="input-group">
            <label htmlFor="prod-cat-other">Specify category</label>
            <input
              id="prod-cat-other"
              type="text"
              className="form-input"
              placeholder="e.g. Binders, Clips, Sticky notes"
              value={form.categoryOther}
              onChange={(e) => setForm((f) => ({ ...f, categoryOther: e.target.value }))}
            />
          </div>
        )}
        <div className="input-group">
          <label>Product images</label>
          <div className="product-images-upload">
            {form.images.map((src, i) => (
              <div key={i} className="product-image-preview">
                <img src={src} alt="" />
                <button type="button" className="product-image-remove" onClick={() => removeImage(i)} aria-label="Remove">×</button>
              </div>
            ))}
            {form.images.length < MAX_IMAGES && (
              <label className="product-image-add">
                <input type="file" accept="image/*" multiple onChange={handleImageAdd} style={{ display: 'none' }} />
                <span className="product-image-add-icon">+</span>
                <span>Add image</span>
              </label>
            )}
          </div>
        </div>
        <div className="input-group checkbox-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              className="checkbox-input"
              checked={form.availability}
              onChange={(e) => setForm((f) => ({ ...f, availability: e.target.checked }))}
            />
            <span className="checkbox-custom" aria-hidden />
            <span className="checkbox-text">Available</span>
          </label>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
          <button type="submit" className="btn btn-primary">
            {editing ? 'Update' : 'Add'} product
          </button>
          {editing && (
            <button type="button" className="btn btn-ghost" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', marginTop: '2rem', marginBottom: '0.75rem' }}>Listings</h2>
      <ul className="product-list">
        {products.map((p) => (
          <li key={p._id}>
            <div className="product-list-item-content">
              {p.images?.[0] && (
                <img src={p.images[0]} alt="" className="product-list-thumb" />
              )}
              <div>
                <div className="product-list-name-row">
                  <strong>{p.name}</strong>
                  <span className="product-list-price">₹{p.price}</span>
                </div>
                <div className="product-list-meta-row">
                  <span className="product-list-tag">{p.category}</span>
                  <span>
                    {p.quantityType === 'pack'
                      ? `${p.quantity ?? 1} pack(s) of ${p.packSize ?? '?'}`
                      : `${p.quantity ?? 1} units`}
                  </span>
                  <span className={`availability-badge ${p.availability ? 'available' : 'unavailable'}`}>
                    {p.availability ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => startEdit(p)}>
                Edit
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => handleDelete(p._id)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

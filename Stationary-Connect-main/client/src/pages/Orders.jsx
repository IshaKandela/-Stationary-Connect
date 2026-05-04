import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../context/OrderContext';
import { api } from '../lib/api';
import { useSocketEvent } from '../lib/socket';

export default function Orders() {
  const { user } = useAuth();
  const { markOrdersRead } = useOrders();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = () => {
    if (!user) return;
    api('/api/orders')
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchOrders();
    markOrdersRead();
  }, [user]);

  useSocketEvent('orderStatusChanged', (updated) => {
    setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
  });

  const updateStatus = async (orderId, status) => {
    try {
      const updated = await api(`/api/orders/${orderId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? updated : o)));
    } catch (err) {
      alert(err.message || 'Failed');
    }
  };

  if (!user) {
    return (
      <p className="page-subtitle">Please log in to view orders.</p>
    );
  }

  if (loading) return <p style={{ color: 'var(--ink-muted)' }}>Loading…</p>;

  const isSeller = user.activeRole === 'Seller';
  const title = isSeller ? 'Incoming orders' : 'My orders';

  return (
    <div className="orders-page">
      <h1 className="page-title">{title}</h1>
      <p className="page-subtitle">
        {isSeller ? 'Confirm, reject, or mark orders complete.' : 'Track your orders and pickup.'}
      </p>
      <Link to="/products" className="btn btn-secondary" style={{ marginBottom: '1.5rem' }}>
        Browse products
      </Link>
      {orders.length === 0 ? (
        <p style={{ color: 'var(--ink-muted)' }}>No orders yet.</p>
      ) : (
        <ul className="order-list">
          {orders.map((o) => (
            <li key={o._id}>
              <div>
                <div style={{ marginBottom: '0.25rem' }}>
                  <strong>{o.productId?.name}</strong>
                  <span style={{ marginLeft: '0.5rem', fontSize: '0.8125rem', color: 'var(--ink-faint)' }}>— {o.status}</span>
                </div>
                <div style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                  {(() => {
                    const isPack = o.productId?.quantityType === 'pack';
                    const ps = o.productId?.packSize ?? 1;
                    const qty = o.quantity ?? 1;
                    const unitWord = isPack ? `pack${qty > 1 ? 's' : ''}` : `unit${qty > 1 ? 's' : ''}`;
                    const totalItems = isPack ? qty * ps : qty;
                    const total = (o.agreedPrice * qty).toFixed(2);
                    return (
                      <>
                        <span>{qty} {unitWord}{isPack && ` · ${totalItems} items`}</span>
                        <span style={{ color: 'var(--border-strong)' }}>|</span>
                        <span>₹{o.agreedPrice}/{isPack ? 'pack' : 'unit'}</span>
                        <span style={{ color: 'var(--border-strong)' }}>|</span>
                        <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Total ₹{total}</span>
                      </>
                    );
                  })()}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                {isSeller ? (
                  <>
                    <span style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>Buyer: {o.buyerId?.name}</span>
                    {o.status === 'Pending' && (
                      <>
                        <button type="button" className="btn btn-primary" onClick={() => updateStatus(o._id, 'Confirmed')}>
                          Confirm
                        </button>
                        <button type="button" className="btn btn-ghost" onClick={() => updateStatus(o._id, 'Rejected')}>
                          Reject
                        </button>
                      </>
                    )}
                    {o.status === 'Confirmed' && (
                      <button type="button" className="btn btn-primary" onClick={() => updateStatus(o._id, 'Completed')}>
                        Mark completed
                      </button>
                    )}
                  </>
                ) : (
                  <span style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>Seller: {o.sellerId?.name}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

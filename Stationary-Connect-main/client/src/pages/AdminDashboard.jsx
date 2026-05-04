import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

const STAT_ICONS = {
  users: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  products: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  ),
  orders: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
  revenue: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  ),
};

const ORDER_COLORS = {
  Pending: '#FCA311',
  Confirmed: '#3d4f6d',
  Completed: '#22c55e',
  Rejected: '#ef4444',
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('stats');
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.activeRole !== 'Admin') return;
    if (tab === 'users') {
      setLoading(true);
      api('/api/admin/users').then(setUsers).catch(() => []).finally(() => setLoading(false));
    } else if (tab === 'products') {
      setLoading(true);
      api('/api/admin/products').then(setProducts).catch(() => []).finally(() => setLoading(false));
    } else if (tab === 'transactions') {
      setLoading(true);
      api('/api/admin/transactions').then(setTransactions).catch(() => []).finally(() => setLoading(false));
    } else if (tab === 'stats') {
      setLoading(true);
      api('/api/admin/stats').then(setStats).catch(() => null).finally(() => setLoading(false));
    }
  }, [user?.activeRole, tab]);

  const blockUser = async (id) => {
    try {
      await api(`/api/admin/users/${id}/block`, { method: 'PATCH' });
      setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, isBlocked: true } : u)));
    } catch (e) {
      alert(e.message || 'Failed');
    }
  };

  const unblockUser = async (id) => {
    try {
      await api(`/api/admin/users/${id}/unblock`, { method: 'PATCH' });
      setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, isBlocked: false } : u)));
    } catch (e) {
      alert(e.message || 'Failed');
    }
  };

  const deleteProduct = async (id) => {
    if (!confirm('Delete this product?')) return;
    try {
      await api(`/api/admin/products/${id}`, { method: 'DELETE' });
      setProducts((prev) => prev.filter((p) => p._id !== id));
    } catch (e) {
      alert(e.message || 'Failed');
    }
  };

  if (user?.activeRole !== 'Admin') {
    return <p className="page-subtitle">Admin access only.</p>;
  }

  const pieData = stats?.statusBreakdown
    ? Object.entries(stats.statusBreakdown).map(([name, value]) => ({
        name,
        value,
        fill: ORDER_COLORS[name] || '#94a3b8',
      }))
    : [];

  const barData = stats
    ? [
        { name: 'Users', count: stats.userCount, fill: 'var(--prussian-blue)' },
        { name: 'Products', count: stats.productCount, fill: 'var(--accent)' },
        { name: 'Orders', count: stats.orderCount, fill: 'var(--ink-muted)' },
        { name: 'Completed', count: stats.completedOrders, fill: '#22c55e' },
      ]
    : [];

  return (
    <div className="admin-dashboard">
      <h1 className="page-title admin-title">Admin</h1>
      <p className="page-subtitle">Users, products, and transactions.</p>
      <div className="admin-tabs">
        {['stats', 'users', 'products', 'transactions'].map((t) => (
          <button
            key={t}
            type="button"
            className={`admin-tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {loading && (
        <div className="admin-loading">
          <div className="admin-loading-spinner" />
          <p>Loading…</p>
        </div>
      )}

      {tab === 'stats' && stats && !loading && (
        <div className="admin-stats-grid">
          <div className="admin-stat-card" style={{ animationDelay: '0ms' }}>
            <div className="admin-stat-icon users">{STAT_ICONS.users}</div>
            <div className="admin-stat-content">
              <span className="admin-stat-value">{stats.userCount}</span>
              <span className="admin-stat-label">Users</span>
            </div>
          </div>
          <div className="admin-stat-card" style={{ animationDelay: '50ms' }}>
            <div className="admin-stat-icon products">{STAT_ICONS.products}</div>
            <div className="admin-stat-content">
              <span className="admin-stat-value">{stats.productCount}</span>
              <span className="admin-stat-label">Products</span>
            </div>
          </div>
          <div className="admin-stat-card" style={{ animationDelay: '100ms' }}>
            <div className="admin-stat-icon orders">{STAT_ICONS.orders}</div>
            <div className="admin-stat-content">
              <span className="admin-stat-value">{stats.orderCount}</span>
              <span className="admin-stat-label">Orders</span>
            </div>
          </div>
          <div className="admin-stat-card" style={{ animationDelay: '150ms' }}>
            <div className="admin-stat-icon revenue">{STAT_ICONS.revenue}</div>
            <div className="admin-stat-content">
              <span className="admin-stat-value">₹{stats.totalRevenue?.toFixed(2) ?? '0.00'}</span>
              <span className="admin-stat-label">Revenue</span>
            </div>
          </div>

          <div className="admin-chart-card admin-chart-bar" style={{ animationDelay: '200ms' }}>
            <h3 className="admin-chart-title">Overview</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip cursor={false} />
                <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} animationDuration={600} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="admin-chart-card admin-chart-pie" style={{ animationDelay: '250ms' }}>
            <h3 className="admin-chart-title">Orders by Status</h3>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    animationDuration={600}
                    animationBegin={100}
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [v, 'Orders']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="admin-chart-empty">No orders yet</p>
            )}
          </div>
        </div>
      )}

      {tab === 'users' && !loading && (
        <div className="admin-list-wrap">
          {users.length === 0 ? (
            <p className="admin-empty">No users yet.</p>
          ) : (
          <div className="admin-table admin-table-users">
            <div className="admin-table-header admin-table-row">
              <span className="admin-col-name">Name</span>
              <span className="admin-col-email">Email</span>
              <span className="admin-col-roles">Roles</span>
              <span className="admin-col-actions">Actions</span>
            </div>
            {users.map((u, i) => (
              <div key={u._id} className="admin-table-row admin-list-item" style={{ animationDelay: `${i * 30}ms` }}>
                <span className="admin-col-name">{u.name}</span>
                <span className="admin-col-email">{u.email}</span>
                <span className="admin-col-roles">{u.roles?.slice().sort().join(' and ') || ''}</span>
                <span className="admin-col-actions">
                  {u.isBlocked ? (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => unblockUser(u._id)}>Unblock</button>
                  ) : (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => blockUser(u._id)}>Block</button>
                  )}
                </span>
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {tab === 'products' && !loading && (
        <div className="admin-list-wrap">
          {products.length === 0 ? (
            <p className="admin-empty">No products yet.</p>
          ) : (
          <div className="admin-table admin-table-products">
            <div className="admin-table-header admin-table-row">
              <span className="admin-col-product">Product</span>
              <span className="admin-col-price">Price</span>
              <span className="admin-col-seller">Seller</span>
              <span className="admin-col-actions">Actions</span>
            </div>
            {products.map((p, i) => (
              <div key={p._id} className="admin-table-row admin-list-item" style={{ animationDelay: `${i * 30}ms` }}>
                <span className="admin-col-product">{p.name}</span>
                <span className="admin-col-price">₹{p.price}</span>
                <span className="admin-col-seller">{p.sellerId?.name}</span>
                <span className="admin-col-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => deleteProduct(p._id)}>Delete</button>
                </span>
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {tab === 'transactions' && !loading && (
        <div className="admin-list-wrap">
          {transactions.length === 0 ? (
            <p className="admin-empty">No transactions yet.</p>
          ) : (
          <div className="admin-table admin-table-transactions">
            <div className="admin-table-header admin-table-row">
              <span className="admin-col-product">Product</span>
              <span className="admin-col-price">Price</span>
              <span className="admin-col-status">Status</span>
              <span className="admin-col-buyer">Buyer</span>
              <span className="admin-col-seller">Seller</span>
            </div>
            {transactions.map((o, i) => (
              <div key={o._id} className="admin-table-row admin-list-item" style={{ animationDelay: `${i * 30}ms` }}>
                <span className="admin-col-product">{o.productId?.name}</span>
                <span className="admin-col-price">₹{o.agreedPrice}</span>
                <span className="admin-col-status">
                  <span className={`admin-status-badge admin-status-${o.status?.toLowerCase()}`}>{o.status}</span>
                </span>
                <span className="admin-col-buyer">{o.buyerId?.name}</span>
                <span className="admin-col-seller">{o.sellerId?.name}</span>
              </div>
            ))}
          </div>
          )}
        </div>
      )}
    </div>
  );
}

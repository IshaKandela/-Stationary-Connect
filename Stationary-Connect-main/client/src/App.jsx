import { useState, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Outlet } from 'react-router-dom';
import { AuthNav } from './components/RoleSwitcher';
import StationeryBackground from './components/StationeryBackground';
import ChatModal from './components/ChatModal';
import { useSocketEvent } from './lib/socket';
import { useAuth } from './context/AuthContext';

export default function App() {
  const location = useLocation();
  const { user } = useAuth();
  const [sysNotice, setSysNotice] = useState(null);

  const showNotice = useCallback((msg) => {
    setSysNotice(msg);
    setTimeout(() => setSysNotice(null), 6000);
  }, []);

  const handleProductDeleted = useCallback(({ productName }) => {
    showNotice(`Admin removed your listing: "${productName}"`);
  }, [showNotice]);

  const handleNewOrder = useCallback(({ productId, buyerId, quantity, agreedPrice }) => {
    const product = productId?.name ?? 'a product';
    const buyer = buyerId?.name ?? 'A buyer';
    showNotice(`${buyer} placed an order for "${product}" ×${quantity} at ₹${agreedPrice} each`);
  }, [showNotice]);

  const handleOrderStatusChanged = useCallback(({ productId, status, quantity, agreedPrice }) => {
    const product = productId?.name ?? 'your order';
    const statusLabel = status === 'Confirmed' ? '✅ confirmed' : status === 'Rejected' ? '❌ rejected' : '✓ marked completed';
    showNotice(`Your order for "${product}" was ${statusLabel}`);
  }, [showNotice]);

  useSocketEvent('productDeleted', handleProductDeleted);
  useSocketEvent('newOrder', handleNewOrder);
  useSocketEvent('orderStatusChanged', handleOrderStatusChanged);

  return (
    <div className="app">
      <StationeryBackground />
      <ChatModal />
      <header className="app-header">
        <h1>
          <Link to="/">Stationary Connect</Link>
        </h1>
        <nav>
          <Link
            to="/"
            className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
          >
            Home
          </Link>
          <Link
            to="/products"
            className={`nav-link ${location.pathname.startsWith('/products') ? 'active' : ''}`}
          >
            Products
          </Link>
          <AuthNav />
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      {sysNotice && (
        <div className="sys-notice" role="alert">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, color: 'var(--accent)' }} aria-hidden>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{sysNotice}</span>
          <button className="sys-notice-close" onClick={() => setSysNotice(null)} aria-label="Dismiss">×</button>
        </div>
      )}
    </div>
  );
}

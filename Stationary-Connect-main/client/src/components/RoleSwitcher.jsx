import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { useOrders } from '../context/OrderContext';
import ProfileDropdown from './ProfileDropdown';

export default function RoleSwitcher() {
  const { user, switchRole, addRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  if (!user?.roles?.length) return null;

  const buyerSeller = user.roles.filter((r) => r !== 'Admin');
  const hasBoth = buyerSeller.length >= 2;
  const isAdmin = user.roles?.includes('Admin');

  useEffect(() => {
    function handleClickOutside(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleAddAndSwitch = async (newRole) => {
    if (adding) return;
    setAdding(true);
    try {
      await addRole(newRole);
      await switchRole(newRole);
      if (newRole === 'Seller') navigate('/seller');
      else navigate('/products');
    } catch (err) {
      alert(err.message || 'Failed to add role');
    } finally {
      setAdding(false);
    }
  };

  const handleSwitch = async (r) => {
    setProfileOpen(false);
    if (user.activeRole === r) return;
    await switchRole(r);
    if (r === 'Seller') navigate('/seller');
    else if (r === 'Buyer') navigate('/products');
    else if (r === 'Admin') navigate('/admin');
  };

  return (
    <div className="role-switcher">
      {isAdmin && (
        <Link
          to="/admin"
          className={`nav-link ${location.pathname === '/admin' ? 'active' : ''}`}
        >
          Admin
        </Link>
      )}
      {!hasBoth && buyerSeller.length === 1 && (
        <button
          type="button"
          className="nav-btn nav-btn-switch-profile"
          onClick={() => handleAddAndSwitch(buyerSeller[0] === 'Buyer' ? 'Seller' : 'Buyer')}
          disabled={adding}
        >
          {adding ? '…' : `Add ${buyerSeller[0] === 'Buyer' ? 'Seller' : 'Buyer'} role`}
        </button>
      )}
      {hasBoth && (
        <div className="switch-profile-dropdown" ref={profileRef}>
          <button
            type="button"
            className={`nav-btn switch-profile-btn ${profileOpen ? 'active' : ''}`}
            onClick={() => setProfileOpen((o) => !o)}
            aria-expanded={profileOpen}
            aria-haspopup="true"
          >
            Switch Profile
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="switch-profile-chevron">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          {profileOpen && (
            <div className="switch-profile-menu" role="menu">
              {isAdmin && (
                <button
                  type="button"
                  className={`switch-profile-item ${user.activeRole === 'Admin' ? 'active' : ''}`}
                  onClick={() => handleSwitch('Admin')}
                  role="menuitem"
                >
                  Admin
                </button>
              )}
              {buyerSeller.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`switch-profile-item ${user.activeRole === r ? 'active' : ''}`}
                  onClick={() => handleSwitch(r)}
                  role="menuitem"
                >
                  {r}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function AuthNav() {
  const { user, logout, loading } = useAuth();
  const { unreadCount } = useChat();
  const { orderUnreadCount } = useOrders();
  const location = useLocation();

  if (loading) {
    return <span className="user-name">Loading…</span>;
  }

  if (user) {
    const hasBoth = user.roles?.filter((r) => r !== 'Admin').length >= 2;
    const showSellerLink = user.roles?.includes('Seller') && (user.activeRole === 'Seller' || !hasBoth);
    return (
      <>
        <RoleSwitcher />
        {showSellerLink && (
          <Link
            to="/seller"
            className={`nav-link ${location.pathname === '/seller' ? 'active' : ''}`}
          >
            My products
          </Link>
        )}
        {(user.roles?.includes('Buyer') || user.roles?.includes('Seller')) && (
          <Link
            to="/orders"
            className={`nav-link nav-link-orders ${location.pathname === '/orders' ? 'active' : ''}`}
            aria-label={`Orders${orderUnreadCount > 0 ? `, ${orderUnreadCount} unread` : ''}`}
          >
            Orders
            {orderUnreadCount > 0 && (
              <span className="nav-badge" aria-label={`${orderUnreadCount} new`}>
                {orderUnreadCount > 99 ? '99+' : orderUnreadCount}
              </span>
            )}
          </Link>
        )}
        {(user.roles?.includes('Buyer') || user.roles?.includes('Seller')) && (
          <Link
            to="/messages"
            className={`nav-link nav-link-messages ${location.pathname === '/messages' ? 'active' : ''}`}
            title="Messages"
            aria-label={`Messages${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            {unreadCount > 0 && (
              <span className="nav-badge" aria-label={`${unreadCount} unread`}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>
        )}
        <ProfileDropdown userName={user.name} onLogout={logout} />
      </>
    );
  }

  return (
    <Link to="/login" className="nav-btn nav-btn-primary">
      Login / Sign up
    </Link>
  );
}

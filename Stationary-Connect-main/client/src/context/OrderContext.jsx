import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../lib/api';
import { useSocketEvent } from '../lib/socket';

const OrderContext = createContext(null);

export function OrderProvider({ children }) {
  const { user } = useAuth();
  const [orderUnreadCount, setOrderUnreadCount] = useState(0);

  const refreshOrderUnread = useCallback(() => {
    if (!user || !['Buyer', 'Seller'].includes(user.activeRole)) {
      setOrderUnreadCount(0);
      return;
    }
    api('/api/orders/unread-count')
      .then((res) => setOrderUnreadCount(res.count ?? 0))
      .catch(() => setOrderUnreadCount(0));
  }, [user]);

  const markOrdersRead = useCallback(() => {
    if (!user) return;
    api('/api/orders/mark-read', { method: 'POST' }).catch(() => {});
    setOrderUnreadCount(0);
  }, [user]);

  useEffect(() => {
    refreshOrderUnread();
    if (!user) return;
    const interval = setInterval(refreshOrderUnread, 30000);
    return () => clearInterval(interval);
  }, [refreshOrderUnread, user]);

  // Seller: new order arrives → bump badge
  useSocketEvent('newOrder', () => {
    if (user?.activeRole === 'Seller') setOrderUnreadCount((c) => c + 1);
  });

  // Buyer: their order status changed → bump badge
  useSocketEvent('orderStatusChanged', () => {
    if (user?.activeRole === 'Buyer') setOrderUnreadCount((c) => c + 1);
  });

  return (
    <OrderContext.Provider value={{ orderUnreadCount, refreshOrderUnread, markOrdersRead }}>
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error('useOrders must be used within OrderProvider');
  return ctx;
}

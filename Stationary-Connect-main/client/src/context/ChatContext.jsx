import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';

const ChatContext = createContext(null);

export function ChatProvider({ children }) {
  const { user } = useAuth();
  const [state, setState] = useState({ open: false, productId: null, productName: null });
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnread = useCallback(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    api('/api/chat/unread-count')
      .then((res) => setUnreadCount(res.count ?? 0))
      .catch(() => setUnreadCount(0));
  }, [user]);

  useEffect(() => {
    refreshUnread();
    if (!user) return;
    const interval = setInterval(refreshUnread, 30000);
    return () => clearInterval(interval);
  }, [refreshUnread, user]);

  // Join a user-specific socket room so the server can push notifications (e.g. productDeleted)
  useEffect(() => {
    const id = user?._id || user?.id;
    if (!id) return;
    getSocket().emit('joinUserRoom', id);
  }, [user?._id, user?.id]);

  const openChat = (productId, productName) => {
    setState({ open: true, productId, productName });
  };

  const closeChat = () => {
    setState({ open: false, productId: null, productName: null });
    refreshUnread();
  };

  return (
    <ChatContext.Provider value={{ ...state, openChat, closeChat, unreadCount, refreshUnread }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
}

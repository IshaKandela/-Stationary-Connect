import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { api } from '../lib/api';

export default function Messages() {
  const { user } = useAuth();
  const { openChat } = useChat();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  const { refreshUnread } = useChat();

  useEffect(() => {
    if (!user) return;
    api('/api/chat/conversations')
      .then(setConversations)
      .catch(() => setConversations([]))
      .finally(() => setLoading(false));
    refreshUnread();
  }, [user, refreshUnread]);

  if (!user) return <p className="page-subtitle">Please log in to view messages.</p>;
  if (loading) return <p style={{ color: 'var(--ink-muted)' }}>Loading…</p>;

  const otherUser = (conv) => {
    const isBuyer = (conv.buyerId?._id || conv.buyerId)?.toString() === (user?.id || user?._id)?.toString();
    return isBuyer ? conv.sellerId : conv.buyerId;
  };

  return (
    <div className="messages-page">
      <h1 className="page-title">Messages</h1>
      <p className="page-subtitle">Your conversations with buyers and sellers.</p>
      {conversations.length === 0 ? (
        <p className="messages-empty">No conversations yet. Message a seller from a product page to start.</p>
      ) : (
        <ul className="conversation-list">
          {conversations.map((conv) => (
            <li key={conv._id} className="conversation-item">
              <button
                type="button"
                className="conversation-btn"
                onClick={() => openChat(conv.productId?._id || conv.productId, conv.productId?.name || 'Product')}
              >
                <div className="conversation-info">
                  <strong>{conv.productId?.name || 'Product'}</strong>
                  <span className="conversation-with">With {otherUser(conv)?.name || 'User'}</span>
                </div>
                <span className="conversation-arrow">→</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

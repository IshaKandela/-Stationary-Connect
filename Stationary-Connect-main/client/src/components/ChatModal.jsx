import { useState, useEffect, useRef, useCallback } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';

function markConversationRead(convId) {
  api(`/api/chat/conversation/${convId}/read`, { method: 'POST' }).catch(() => {});
}

function Avatar({ name, size = 36 }) {
  const initial = name?.charAt(0)?.toUpperCase() || '?';
  return (
    <div className="chat-avatar" style={{ width: size, height: size, fontSize: size * 0.45 }}>
      {initial}
    </div>
  );
}

export default function ChatModal() {
  const { open, productId, productName, closeChat, refreshUnread } = useChat();
  const { user } = useAuth();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const typingThrottleRef = useRef(null);

  useEffect(() => {
    if (!open || !productId || !user) return;
    setLoading(true);
    setConversation(null);
    setMessages([]);
    api(`/api/chat/conversation/product/${productId}`)
      .then((conv) => {
        setConversation(conv);
        return api(`/api/chat/conversation/${conv._id}/messages`).then((msgs) => {
          markConversationRead(conv._id);
          return msgs;
        });
      })
      .then((msgs) => {
        setMessages(msgs);
        refreshUnread();
      })
      .catch(() => setConversation(null))
      .finally(() => setLoading(false));
  }, [open, productId, user]);

  useEffect(() => {
    if (!conversation?._id) return;
    const socket = getSocket();
    socket.emit('joinConversation', conversation._id);
    const msgHandler = (msg) => {
      if (String(msg.conversationId) !== String(conversation._id)) return;
      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
      // If the incoming message is from the other person, mark as read immediately
      const isOwn = (msg.senderId?._id || msg.senderId)?.toString() === (user?.id || user?._id)?.toString();
      if (!isOwn) {
        markConversationRead(conversation._id);
        refreshUnread();
      }
    };
    const typingHandler = ({ userId }) => {
      if (userId === (user?.id || user?._id)) return;
      setOtherTyping(true);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => setOtherTyping(false), 2500);
    };
    socket.on('newMessage', msgHandler);
    socket.on('userTyping', typingHandler);
    return () => {
      socket.off('newMessage', msgHandler);
      socket.off('userTyping', typingHandler);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [conversation?._id, user?.id, user?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const emitTyping = useCallback(() => {
    if (!conversation?._id) return;
    if (typingThrottleRef.current) return;
    typingThrottleRef.current = true;
    getSocket().emit('typing', {
      conversationId: conversation._id,
      userId: user?.id || user?._id,
    });
    setTimeout(() => { typingThrottleRef.current = false; }, 800);
  }, [conversation?._id, user?.id, user?._id]);

  const sendMessage = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || !conversation) return;
    setText('');
    try {
      const msg = await api(`/api/chat/conversation/${conversation._id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text: t }),
      });
      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    } catch (err) {
      alert(err.message || 'Failed to send');
    }
  };

  const handleInputChange = (e) => {
    setText(e.target.value);
    emitTyping();
  };

  if (!open) return null;

  const other =
    conversation &&
    (conversation.buyerId?._id || conversation.buyerId)?.toString() === (user?.id || user?._id)?.toString()
      ? conversation.sellerId
      : conversation?.buyerId;

  return (
    <div className="chat-modal-overlay" onClick={closeChat}>
      <div className="chat-modal" onClick={(e) => e.stopPropagation()}>
        <div className="chat-modal-header">
          <div className="chat-modal-header-info">
            <Avatar name={other?.name} size={40} />
            <div>
              <h3 className="chat-modal-title">Chat</h3>
              <p className="chat-modal-subtitle">
                {productName && <>Re: {productName}</>}
                {productName && ' · '}
                With: {other?.name || '…'}
              </p>
            </div>
          </div>
          <button type="button" className="chat-modal-close" onClick={closeChat} aria-label="Close chat">
            ×
          </button>
        </div>
        <div className="chat-modal-body">
          {loading ? (
            <p className="chat-modal-loading">Loading…</p>
          ) : !conversation ? (
            <p className="chat-modal-loading">Could not load conversation.</p>
          ) : (
            <>
              <div className="chat-modal-messages">
                {messages.map((m) => {
                  const isOwn = (m.senderId?._id || m.senderId)?.toString() === (user?.id || user?._id)?.toString();
                  return (
                    <div
                      key={m._id}
                      className={`chat-message ${isOwn ? 'own' : ''}`}
                    >
                      {!isOwn && <Avatar name={m.senderId?.name} size={28} />}
                      <div className="chat-message-bubble">
                        {!isOwn && <span className="chat-message-sender">{m.senderId?.name}</span>}
                        <span className="chat-message-text">{m.text}</span>
                      </div>
                      {isOwn && <Avatar name={user?.name} size={28} />}
                    </div>
                  );
                })}
                {otherTyping && (
                  <div className="chat-message typing-indicator">
                    <Avatar name={other?.name} size={28} />
                    <div className="chat-typing-dots">
                      <span /><span /><span />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
              <form onSubmit={sendMessage} className="chat-modal-form">
                <input
                  value={text}
                  onChange={handleInputChange}
                  placeholder="Type a message…"
                  className="chat-modal-input"
                  aria-label="Message"
                />
                <button type="submit" className="btn btn-primary chat-send-btn">Send</button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

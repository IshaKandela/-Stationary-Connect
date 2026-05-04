import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';

export default function Chat() {
  const { productId } = useParams();
  const { user } = useAuth();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!user || !productId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api(`/api/chat/conversation/product/${productId}`)
      .then((conv) => {
        setConversation(conv);
        return api(`/api/chat/conversation/${conv._id}/messages`);
      })
      .then(setMessages)
      .catch(() => setConversation(null))
      .finally(() => setLoading(false));
  }, [user, productId]);

  useEffect(() => {
    if (!conversation?._id) return;
    const socket = getSocket();
    socket.emit('joinConversation', conversation._id);
    const handler = (msg) => {
      if (String(msg.conversationId) === String(conversation._id)) setMessages((prev) => [...prev, msg]);
    };
    socket.on('newMessage', handler);
    return () => {
      socket.off('newMessage', handler);
    };
  }, [conversation?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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
      setMessages((prev) => [...prev, msg]);
    } catch (err) {
      alert(err.message || 'Failed to send');
    }
  };

  if (!user) return <p className="page-subtitle">Please log in to chat.</p>;
  if (loading) return <p style={{ color: 'var(--ink-muted)' }}>Loading…</p>;
  if (!conversation) {
    return (
      <p>Conversation not found. <Link to="/products" className="btn btn-ghost">Back to products</Link></p>
    );
  }

  const other =
    (conversation.buyerId?._id || conversation.buyerId)?.toString() === (user.id || user._id)?.toString()
      ? conversation.sellerId
      : conversation.buyerId;

  return (
    <div className="chat-page">
      <Link to={productId ? `/products/${productId}` : '/products'} className="btn btn-ghost" style={{ marginBottom: '1rem' }}>
        ← Back to product
      </Link>
      <h1 className="page-title">Chat</h1>
      <p className="page-subtitle">
        {conversation.productId?.name && <>Re: {conversation.productId.name}</>}
        {conversation.productId?.name && ' · '}
        With: {other?.name || 'User'}
      </p>
      <div className="messages">
        {messages.map((m) => (
          <div
            key={m._id}
            className={`message ${m.senderId?._id === (user.id || user._id) ? 'own' : ''}`}
          >
            <strong>{m.senderId?.name}:</strong> {m.text}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={sendMessage} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message…"
          style={{ flex: 1 }}
          aria-label="Message"
        />
        <button type="submit" className="btn btn-primary">Send</button>
      </form>
    </div>
  );
}

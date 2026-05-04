import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <section className="hero" aria-labelledby="hero-title">

      <p className="hero-badge">Campus marketplace</p>
      <h1 id="hero-title" className="hero-title">
        Buy and sell stationery
        <span> inside your campus.</span>
      </h1>
      <p className="hero-desc">
        Discover listings, negotiate quickly in chat, and meet for pickup. Fast, local, and built for student life.
      </p>

      <div className="hero-actions">
        <Link to="/products" className="btn btn-primary hero-cta-btn">
          Browse products
        </Link>
      </div>

      <section className="how-it-works" aria-labelledby="how-it-works-title">
        <div className="how-it-works-card">
          <span className="how-it-works-badge">🔄 Switch roles anytime</span>
          <h2 id="how-it-works-title">Register Once. Buy & Sell Easily.</h2>
          <p>Start as a buyer or seller, and add the other role anytime from your dashboard.</p>

          <div className="role-grid">
            <div className="role-card buyer-card">
              <div className="role-icon">🛒</div>
              <h3>Buyer</h3>
              <p>Browse listings, message sellers, and purchase what you need.</p>
              <p className="role-note">➕ <span className="role-note-strong">You can add Seller access anytime.</span></p>
            </div>
            <div className="role-card seller-card">
              <div className="role-icon">📦</div>
              <h3>Seller</h3>
              <p>List items, manage orders, and connect with buyers on campus.</p>
              <p className="role-note">➕ <span className="role-note-strong">You can add Buyer access anytime.</span></p>
            </div>
          </div>

          <div className="flow-steps" aria-label="How it works workflow">
            <div className="flow-step">1. Register as Buyer or Seller</div>
            <span className="flow-arrow">→</span>
            <div className="flow-step">2. Access your dashboard</div>
            <span className="flow-arrow">→</span>
            <div className="flow-step">3. Add the other role anytime</div>
            <span className="flow-arrow">→</span>
            <div className="flow-step">4. Buy, sell, and connect easily</div>
          </div>
        </div>
      </section>

      <div className="hero-features">
        <article className="hero-feature-card">
          <h3>Discover</h3>
          <p>Search by item, category, and price in seconds.</p>
        </article>
        <article className="hero-feature-card">
          <h3>Negotiate</h3>
          <p>Chat directly with sellers and agree your price.</p>
        </article>
        <article className="hero-feature-card">
          <h3>Exchange</h3>
          <p>Complete hand-to-hand pickup anywhere on campus.</p>
        </article>
      </div>
    </section>
  );
}

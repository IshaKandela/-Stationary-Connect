/**
 * Decorative stationery elements in the background — pens, notebooks, paper.
 * Creates a welcoming stationery-shop feel with soft shadows.
 */
export default function StationeryBackground() {
  return (
    <div className="stationery-bg" aria-hidden>
      {/* Pen */}
      <div className="stationery-item stationery-pen">
        <svg viewBox="0 0 40 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="20" cy="110" rx="8" ry="4" fill="var(--prussian-blue)" opacity="0.15" />
          <rect x="14" y="10" width="12" height="95" rx="2" fill="var(--prussian-blue)" opacity="0.12" />
          <polygon points="14,10 26,10 24,0 16,0" fill="var(--orange)" opacity="0.25" />
        </svg>
      </div>
      {/* Notebook stack */}
      <div className="stationery-item stationery-notebook">
        <svg viewBox="0 0 80 60" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="5" y="15" width="50" height="40" rx="2" fill="var(--white)" stroke="var(--alabaster)" strokeWidth="1" opacity="0.9" filter="drop-shadow(0 4px 8px rgba(20,33,61,0.08))" />
          <rect x="8" y="18" width="44" height="34" rx="1" fill="var(--alabaster)" opacity="0.5" />
          <line x1="20" y1="25" x2="40" y2="25" stroke="var(--prussian-blue)" strokeOpacity="0.1" strokeWidth="1" />
          <line x1="20" y1="32" x2="38" y2="32" stroke="var(--prussian-blue)" strokeOpacity="0.08" strokeWidth="1" />
        </svg>
      </div>
      {/* Paper sheet */}
      <div className="stationery-item stationery-paper">
        <svg viewBox="0 0 60 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 5h45l10 10v60H5V5z" fill="var(--white)" stroke="var(--alabaster)" strokeWidth="1" opacity="0.95" filter="drop-shadow(0 3px 6px rgba(20,33,61,0.06))" />
          <line x1="15" y1="25" x2="45" y2="25" stroke="var(--prussian-blue)" strokeOpacity="0.08" strokeWidth="1" />
          <line x1="15" y1="35" x2="42" y2="35" stroke="var(--prussian-blue)" strokeOpacity="0.06" strokeWidth="1" />
          <line x1="15" y1="45" x2="38" y2="45" stroke="var(--prussian-blue)" strokeOpacity="0.05" strokeWidth="1" />
        </svg>
      </div>
      {/* Highlighter */}
      <div className="stationery-item stationery-highlighter">
        <svg viewBox="0 0 30 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="15" cy="92" rx="6" ry="3" fill="var(--orange)" opacity="0.2" />
          <rect x="8" y="5" width="14" height="82" rx="2" fill="var(--orange)" opacity="0.15" />
          <rect x="9" y="6" width="12" height="80" rx="1" fill="var(--orange)" opacity="0.08" />
        </svg>
      </div>
      {/* Ruler */}
      <div className="stationery-item stationery-ruler">
        <svg viewBox="0 0 120 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="2" y="4" width="116" height="16" rx="2" fill="var(--white)" stroke="var(--alabaster)" strokeWidth="1" opacity="0.85" filter="drop-shadow(0 2px 4px rgba(20,33,61,0.06))" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
            <line key={i} x1={12 + i * 10} y1="8" x2={12 + i * 10} y2="16" stroke="var(--prussian-blue)" strokeOpacity="0.12" strokeWidth="0.5" />
          ))}
        </svg>
      </div>
    </div>
  );
}

import { useState, useRef, useEffect } from 'react';

export default function ProfileDropdown({ userName, onLogout, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <div className="profile-dropdown" ref={ref}>
      <button
        type="button"
        className="profile-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <span className="profile-avatar" aria-hidden>
          {userName?.charAt(0)?.toUpperCase() || '?'}
        </span>
        <span className="profile-name">{userName}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="profile-chevron">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="profile-menu" role="menu">
          {children}
          <button
            type="button"
            className="profile-menu-item profile-logout"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            role="menuitem"
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}

import { createContext, useContext, useState, useEffect } from 'react';
import { getToken, setToken, getStoredUser, setStoredUser, api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser());
  const [token, setTokenState] = useState(getToken());
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (!token) {
      setUser(null);
      setStoredUser(null);
      setLoading(false);
      return;
    }
    api('/api/auth/me')
      .then(({ user: u, activeRole }) => {
        setUser({ ...u, activeRole });
        setStoredUser({ ...u, activeRole });
      })
      .catch(() => {
        setToken(null);
        setTokenState(null);
        setUser(null);
        setStoredUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const login = (userData, newToken) => {
    setToken(newToken);
    setTokenState(newToken);
    setUser(userData);
    setStoredUser(userData);
  };

  const logout = () => {
    setToken(null);
    setTokenState(null);
    setUser(null);
    setStoredUser(null);
  };

  const switchRole = async (activeRole) => {
    const { token: newToken } = await api('/api/auth/switch-role', {
      method: 'POST',
      body: JSON.stringify({ activeRole }),
    });
    setToken(newToken);
    setTokenState(newToken);
    const nextUser = user ? { ...user, activeRole } : null;
    setUser(nextUser);
    setStoredUser(nextUser);
  };

  const addRole = async (newRole) => {
    const { user: updated } = await api('/api/auth/me/roles', {
      method: 'PATCH',
      body: JSON.stringify({ role: newRole }),
    });
    const merged = { ...updated, activeRole: updated.activeRole ?? user?.activeRole };
    setUser(merged);
    setStoredUser(merged);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, switchRole, addRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

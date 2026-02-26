import { createContext, useContext, useState, useCallback, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    try {
      const u = localStorage.getItem('user');
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!token) return;
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => d.user && setUser(d.user))
      .catch(() => {
        setTokenState(null);
        setUser(null);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      });
  }, [token]);

  const setToken = useCallback((newToken, newUser) => {
    setTokenState(newToken);
    setUser(newUser ?? null);
    if (newToken) localStorage.setItem('token', newToken);
    else localStorage.removeItem('token');
    if (newUser) localStorage.setItem('user', JSON.stringify(newUser));
    else localStorage.removeItem('user');
  }, []);

  const logout = useCallback(() => {
    setToken(null, null);
  }, [setToken]);

  return (
    <AuthContext.Provider value={{ token, user, setToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

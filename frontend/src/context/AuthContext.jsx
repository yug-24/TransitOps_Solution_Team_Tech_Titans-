import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { apiClient } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('transitops_token'));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('transitops_user');
    return raw ? JSON.parse(raw) : null;
  });

  const persist = useCallback((tok, usr) => {
    setToken(tok);
    setUser(usr);
    localStorage.setItem('transitops_token', tok);
    localStorage.setItem('transitops_user', JSON.stringify(usr));
  }, []);

  const login = useCallback(async (email, password) => {
    const client = apiClient(null);
    const data = await client.post('/api/auth/login', { email, password });
    persist(data.token, data.user);
    return data.user;
  }, [persist]);

  const signup = useCallback(async (name, email, password, role) => {
    const client = apiClient(null);
    const data = await client.post('/api/auth/signup', { name, email, password, role });
    persist(data.token, data.user);
    return data.user;
  }, [persist]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('transitops_token');
    localStorage.removeItem('transitops_user');
  }, []);

  const api = useMemo(() => apiClient(token), [token]);

  const value = useMemo(
    () => ({ token, user, login, signup, logout, api, isAuthenticated: !!token }),
    [token, user, login, signup, logout, api]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

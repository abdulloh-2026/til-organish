import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    authService
      .me()
      .then((u) => alive && setUser(u))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  // refresh muvaffaqiyatsiz bo'lsa api.js shu hodisani yuboradi
  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, []);

  const login = useCallback(async (credential) => {
    const u = await authService.google(credential);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    try { await authService.logout(); } catch { /* baribir chiqamiz */ }
    setUser(null);
  }, []);

  const saveSettings = useCallback(async (settings) => {
    const u = await authService.updateSettings(settings);
    setUser(u);
    return u;
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout, saveSettings }), [user, loading, login, logout, saveSettings]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

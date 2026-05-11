import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, setAccessToken, getAccessToken } from '@/lib/api';

const AuthContext = createContext(null);

/**
 * Module-scoped bootstrap promise.
 *
 * React 18 Strict Mode double-invokes effects in development, which would
 * otherwise fire two `/auth/refresh` calls on every page load. Caching the
 * bootstrap at module scope means the second invocation reuses the in-flight
 * (or already-resolved) promise and never hits the network a second time.
 */
let bootstrapPromise = null;

async function bootstrap() {
  // If we already have an access token from a prior successful login, just verify
  // it by hitting /auth/me. No refresh roundtrip needed.
  if (getAccessToken()) {
    try {
      const r = await api.get('/auth/me');
      return r.data?.data || null;
    } catch {
      // Token rejected — fall through to refresh attempt
      setAccessToken(null);
    }
  }

  // Try a silent refresh exactly once.
  try {
    const r = await api.post('/auth/refresh');
    const t = r.data?.data?.accessToken;
    if (!t) return null;
    setAccessToken(t);
    const me = await api.get('/auth/me');
    return me.data?.data || null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!bootstrapPromise) bootstrapPromise = bootstrap();
    bootstrapPromise.then((u) => {
      if (cancelled) return;
      setUser(u);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (email, password) => {
    const r = await api.post('/auth/login', { email, password });
    const { accessToken, user: u } = r.data.data;
    setAccessToken(accessToken);
    setUser(u);
    // Mark bootstrap as resolved so any future effect re-runs don't refetch.
    bootstrapPromise = Promise.resolve(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    setAccessToken(null);
    setUser(null);
    // Reset bootstrap so a subsequent login flow starts cleanly.
    bootstrapPromise = Promise.resolve(null);
  }, []);

  const register = useCallback(async (payload) => {
    const r = await api.post('/auth/register', payload);
    return r.data.data;
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const r = await api.get('/auth/me');
      setUser(r.data.data);
      bootstrapPromise = Promise.resolve(r.data.data);
    } catch {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

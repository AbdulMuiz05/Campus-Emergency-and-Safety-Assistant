import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import type { User } from '@campus/shared';
import { authApi, setUnauthorizedHandler } from '../lib/api';
import { translate, type Language, type MessageKey } from '../lib/i18n';
import { clearSession, loadSession, saveToken, saveUser } from '../lib/storage';
import { registerForPushNotifications, unregisterPushNotifications } from '../lib/push';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (partial: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
  t: (key: MessageKey) => string;
  language: Language;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const session = await loadSession();
      if (!session.token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const response = await authApi.me();
        if (!active) return;
        setUser(response.data);
        await saveUser(response.data);
        void registerForPushNotifications();
      } catch {
        await clearSession();
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback(async (nextUser: User, token?: string) => {
    // Persist the token before publishing the user: the route guard redirects
    // as soon as `user` is set, and the first dashboard request must already
    // carry the new token or its 401 logs the session straight back out.
    if (token) await saveToken(token);
    await saveUser(nextUser);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await authApi.login({ email: email.trim().toLowerCase(), password });
      await persist(response.data.user, response.data.token);
      void registerForPushNotifications();
    },
    [persist],
  );

  const register = useCallback(
    async (payload: Record<string, unknown>) => {
      const response = await authApi.register(payload);
      await persist(response.data.user, response.data.token);
      void registerForPushNotifications();
    },
    [persist],
  );

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => undefined);
    await unregisterPushNotifications();
    await clearSession();
    setUser(null);
  }, []);

  const updateUser = useCallback(
    async (partial: Partial<User>) => {
      const current = user;
      if (!current) return;
      const next = { ...current, ...partial };
      setUser(next);
      await saveUser(next);
    },
    [user],
  );

  const refreshUser = useCallback(async () => {
    const response = await authApi.me();
    setUser(response.data);
    await saveUser(response.data);
  }, []);

  const language: Language = user?.language === 'ur' ? 'ur' : 'en';
  const t = useCallback((key: MessageKey) => translate(language, key), [language]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, updateUser, refreshUser, t, language }),
    [user, loading, login, register, logout, updateUser, refreshUser, t, language],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

export function useRequireAuth() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  return { user, loading };
}

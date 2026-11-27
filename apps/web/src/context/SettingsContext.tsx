import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getSettings, saveSettings, type StoredSettings } from '../lib/storage';
import { isRtl, translate, type Language } from '../lib/i18n';
import { useAuth } from './AuthContext';

interface SettingsContextValue {
  settings: StoredSettings;
  language: Language;
  t: (key: string) => string;
  updateSettings: (partial: Partial<StoredSettings>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function applyToDocument(settings: StoredSettings) {
  const root = document.documentElement;
  root.lang = settings.language;
  root.dir = isRtl(settings.language) ? 'rtl' : 'ltr';
  root.classList.toggle('high-contrast', settings.highContrast);
  root.classList.toggle('reduce-motion', settings.reducedMotion);
  root.classList.toggle('text-large', settings.textScale >= 1.15);
  root.classList.toggle('text-larger', settings.textScale >= 1.3);
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<StoredSettings>(() => getSettings());

  useEffect(() => {
    applyToDocument(settings);
  }, [settings]);

  useEffect(() => {
    if (!user) return;
    setSettings((current) => {
      const next: StoredSettings = {
        language: user.language === 'ur' ? 'ur' : 'en',
        textScale: user.accessibility?.textScale ?? current.textScale,
        highContrast: user.accessibility?.highContrast ?? current.highContrast,
        reducedMotion: user.accessibility?.reducedMotion ?? current.reducedMotion,
      };
      saveSettings(next);
      return next;
    });
  }, [user?.id]);

  const updateSettings = useCallback((partial: Partial<StoredSettings>) => {
    setSettings((current) => {
      const next = { ...current, ...partial };
      saveSettings(next);
      return next;
    });
  }, []);

  const t = useCallback((key: string) => translate(settings.language, key), [settings.language]);

  const value = useMemo(
    () => ({ settings, language: settings.language, t, updateSettings }),
    [settings, t, updateSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used inside SettingsProvider');
  return context;
}

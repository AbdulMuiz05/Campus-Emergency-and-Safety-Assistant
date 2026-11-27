const KEYS = {
  token: 'csa.token',
  onboarding: 'csa.onboarding',
  settings: 'csa.settings',
  campus: 'csa.campus',
} as const;

export type StoredSettings = {
  language: 'en' | 'ur';
  textScale: number;
  highContrast: boolean;
  reducedMotion: boolean;
};

export function getToken(): string | null {
  try {
    return localStorage.getItem(KEYS.token);
  } catch {
    return null;
  }
}

export function setToken(token: string) {
  localStorage.setItem(KEYS.token, token);
}

export function clearSession() {
  localStorage.removeItem(KEYS.token);
}

export function isOnboardingComplete(): boolean {
  try {
    return localStorage.getItem(KEYS.onboarding) === 'done';
  } catch {
    return false;
  }
}

export function completeOnboarding() {
  localStorage.setItem(KEYS.onboarding, 'done');
}

export function getSettings(): StoredSettings {
  const fallback: StoredSettings = {
    language: 'en',
    textScale: 1,
    highContrast: false,
    reducedMotion: false,
  };
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<StoredSettings>) };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: StoredSettings) {
  localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

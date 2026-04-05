import type { UserPreferences } from '../types';

const STORAGE_KEY = 'durus-preferences';

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  arabicFont: "'Scheherazade New', serif",
  arabicFontSize: 20,
  defaultModel: 'large-v3',
  defaultSourceLang: 'ar',
  defaultTranslateTo: 'en',
  useDiacritics: true,
  honorificStyle: 'unicode',
  subhanStyle: 'transliteration',
  addHarakat: false,
  customWordOverrides: [],
  keyboardPosition: null,
};

export function getPreferences(): UserPreferences {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_PREFERENCES;
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...(parsed as Partial<UserPreferences>) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}

export function resetPreferences(): void {
  localStorage.removeItem(STORAGE_KEY);
}

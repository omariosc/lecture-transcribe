import { useState, useCallback, useEffect } from 'react';
import type { UserPreferences } from '../types';
import { getPreferences, savePreferences, resetPreferences, DEFAULT_PREFERENCES } from '../lib/preferences';
import { getResolvedTheme, THEME_VARS } from '../lib/theme';

export function usePreferences() {
  const [preferences, setPreferences] = useState<UserPreferences>(getPreferences);

  const update = useCallback((partial: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...partial };
      savePreferences(next);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    resetPreferences();
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  useEffect(() => {
    const resolved = getResolvedTheme(preferences.theme);
    const vars = THEME_VARS[resolved];
    const root = document.documentElement;
    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value);
    }
  }, [preferences.theme]);

  return { preferences, update, reset } as const;
}

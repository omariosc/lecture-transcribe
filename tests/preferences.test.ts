import { describe, it, expect, beforeEach } from 'vitest';
import {
  getPreferences,
  savePreferences,
  resetPreferences,
  DEFAULT_PREFERENCES,
} from '../src/lib/preferences';
import type { UserPreferences } from '../src/types';

beforeEach(() => {
  localStorage.clear();
});

describe('preferences', () => {
  it('returns default preferences when nothing is stored', () => {
    const prefs = getPreferences();
    expect(prefs).toEqual(DEFAULT_PREFERENCES);
  });

  it('saves and retrieves preferences from localStorage', () => {
    const custom: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      theme: 'light',
      arabicFont: 'Amiri',
      useDiacritics: false,
    };
    savePreferences(custom);
    const loaded = getPreferences();
    expect(loaded.theme).toBe('light');
    expect(loaded.arabicFont).toBe('Amiri');
    expect(loaded.useDiacritics).toBe(false);
  });

  it('resets to defaults', () => {
    savePreferences({ ...DEFAULT_PREFERENCES, theme: 'light' });
    resetPreferences();
    expect(getPreferences()).toEqual(DEFAULT_PREFERENCES);
  });

  it('handles corrupted localStorage gracefully', () => {
    localStorage.setItem('durus-preferences', 'not-json');
    const prefs = getPreferences();
    expect(prefs).toEqual(DEFAULT_PREFERENCES);
  });

  it('merges partial saved data with defaults for forward compatibility', () => {
    localStorage.setItem('durus-preferences', JSON.stringify({ theme: 'light' }));
    const prefs = getPreferences();
    expect(prefs.theme).toBe('light');
    expect(prefs.arabicFont).toBe("'Scheherazade New', serif");
    expect(prefs.customWordOverrides).toEqual([]);
  });
});

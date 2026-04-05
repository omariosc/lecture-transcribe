import type { Theme } from '../types';

export function getResolvedTheme(theme: Theme): 'dark' | 'light' {
  if (theme === 'system') {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  }
  return theme;
}

export const THEME_VARS = {
  dark: {
    '--bg': '#0a0a0a',
    '--bg-panel': '#141414',
    '--bg-elevated': '#1e1e1e',
    '--border': '#2a2a2a',
    '--text': '#e0e0e0',
    '--text-secondary': '#888',
    '--text-muted': '#555',
    '--accent': '#FF0000',
    '--accent-hover': '#dd0000',
  },
  light: {
    '--bg': '#ffffff',
    '--bg-panel': '#fafafa',
    '--bg-elevated': '#ffffff',
    '--border': '#e0e0e0',
    '--text': '#1a1a1a',
    '--text-secondary': '#666',
    '--text-muted': '#999',
    '--accent': '#FF0000',
    '--accent-hover': '#dd0000',
  },
} as const;

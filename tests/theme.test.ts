import { describe, it, expect } from 'vitest';
import { getResolvedTheme, THEME_VARS } from '../src/lib/theme';

describe('getResolvedTheme', () => {
  it('returns dark when theme is dark', () => {
    expect(getResolvedTheme('dark')).toBe('dark');
  });

  it('returns light when theme is light', () => {
    expect(getResolvedTheme('light')).toBe('light');
  });

  it('returns dark or light when theme is system', () => {
    const result = getResolvedTheme('system');
    expect(['dark', 'light']).toContain(result);
  });
});

describe('THEME_VARS', () => {
  it('has dark theme with black backgrounds', () => {
    expect(THEME_VARS.dark['--bg']).toBe('#0a0a0a');
    expect(THEME_VARS.dark['--bg-panel']).toBe('#141414');
    expect(THEME_VARS.dark['--accent']).toBe('#FF0000');
  });

  it('has light theme with white backgrounds', () => {
    expect(THEME_VARS.light['--bg']).toBe('#ffffff');
    expect(THEME_VARS.light['--bg-panel']).toBe('#fafafa');
    expect(THEME_VARS.light['--accent']).toBe('#FF0000');
  });
});

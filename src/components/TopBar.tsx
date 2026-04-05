import { Moon, Settings, Keyboard } from 'lucide-react';
import type { Theme } from '../types';

interface TopBarProps {
  readonly theme: Theme;
  readonly onToggleTheme: () => void;
  readonly onOpenPreferences: () => void;
  readonly onToggleKeyboard: () => void;
}

export function TopBar({ theme, onToggleTheme, onOpenPreferences, onToggleKeyboard }: TopBarProps) {
  return (
    <div style={{
      background: 'var(--bg-panel)',
      padding: '12px 20px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderBottom: '1px solid var(--border)',
    }}>
      <div style={{ fontSize: 20, fontWeight: 600, color: 'var(--accent)' }}>
        دُرُوس{' '}
        <span style={{ color: 'var(--text-secondary)', fontSize: 14, marginLeft: 8 }}>Durūs</span>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button
          title="Toggle theme"
          onClick={onToggleTheme}
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '8px 10px',
            display: 'flex',
            alignItems: 'center',
            color: 'var(--text)',
          }}
        >
          <Moon size={18} fill={theme === 'dark' ? 'currentColor' : 'none'} />
        </button>
        <button
          onClick={onOpenPreferences}
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '8px 14px',
            fontSize: 13,
            color: 'var(--text)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Settings size={18} />
          Preferences
        </button>
        <button
          onClick={onToggleKeyboard}
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '8px 14px',
            fontSize: 13,
            color: 'var(--text)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Keyboard size={18} />
          Arabic Keyboard
        </button>
      </div>
    </div>
  );
}

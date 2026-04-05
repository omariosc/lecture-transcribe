import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PreferencesPanel } from '../src/components/PreferencesPanel';
import type { UserPreferences } from '../src/types';

const defaultPreferences: UserPreferences = {
  theme: 'dark',
  arabicFont: 'Amiri',
  arabicFontSize: 20,
  defaultModel: 'large-v3',
  defaultSourceLang: 'ar',
  defaultTranslateTo: 'en',
  useDiacritics: true,
  honorificStyle: 'unicode',
  subhanStyle: 'arabic',
  addHarakat: false,
  customWordOverrides: [],
  keyboardPosition: null,
};

const defaultProps = {
  preferences: defaultPreferences,
  onUpdate: vi.fn(),
  onReset: vi.fn(),
  onClose: vi.fn(),
};

describe('PreferencesPanel', () => {
  it('renders "Transliteration Style" section title', () => {
    render(<PreferencesPanel {...defaultProps} />);
    expect(screen.getByText('Transliteration Style')).toBeInTheDocument();
  });

  it('renders "Custom Word Preferences" section title', () => {
    render(<PreferencesPanel {...defaultProps} />);
    expect(screen.getByText('Custom Word Preferences')).toBeInTheDocument();
  });

  it('renders "Quran Translation" section title', () => {
    render(<PreferencesPanel {...defaultProps} />);
    expect(screen.getByText('Quran Translation')).toBeInTheDocument();
  });

  it('renders "Defaults" section title', () => {
    render(<PreferencesPanel {...defaultProps} />);
    expect(screen.getByText('Defaults')).toBeInTheDocument();
  });

  it('renders diacritics toggle', () => {
    render(<PreferencesPanel {...defaultProps} />);
    expect(screen.getByLabelText(/diacritics/i)).toBeInTheDocument();
  });

  it('diacritics toggle is checked when useDiacritics is true', () => {
    render(<PreferencesPanel {...defaultProps} />);
    const toggle = screen.getByLabelText(/diacritics/i);
    expect(toggle).toBeChecked();
  });

  it('diacritics toggle is unchecked when useDiacritics is false', () => {
    render(
      <PreferencesPanel
        {...defaultProps}
        preferences={{ ...defaultPreferences, useDiacritics: false }}
      />
    );
    const toggle = screen.getByLabelText(/diacritics/i);
    expect(toggle).not.toBeChecked();
  });

  it('renders honorific style dropdown', () => {
    render(<PreferencesPanel {...defaultProps} />);
    expect(screen.getByLabelText(/honorific style/i)).toBeInTheDocument();
  });

  it('honorific dropdown has unicode option selected by default', () => {
    render(<PreferencesPanel {...defaultProps} />);
    const dropdown = screen.getByLabelText(/honorific style/i) as HTMLSelectElement;
    expect(dropdown.value).toBe('unicode');
  });

  it('renders Muhsin Khan as fixed Quran translation source', () => {
    render(<PreferencesPanel {...defaultProps} />);
    expect(screen.getByText(/muhsin khan/i)).toBeInTheDocument();
  });

  it('renders "Show ayah reference in translation" toggle', () => {
    render(<PreferencesPanel {...defaultProps} />);
    expect(screen.getByLabelText(/ayah reference/i)).toBeInTheDocument();
  });

  it('renders default Whisper model dropdown', () => {
    render(<PreferencesPanel {...defaultProps} />);
    expect(screen.getByLabelText(/whisper model/i)).toBeInTheDocument();
  });

  it('renders theme dropdown', () => {
    render(<PreferencesPanel {...defaultProps} />);
    expect(screen.getByLabelText(/theme/i)).toBeInTheDocument();
  });

  it('close button calls onClose', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<PreferencesPanel {...defaultProps} onClose={onClose} />);
    await user.click(screen.getByTitle('Close preferences'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('save button calls onUpdate', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(<PreferencesPanel {...defaultProps} onUpdate={onUpdate} />);
    await user.click(screen.getByRole('button', { name: /save preferences/i }));
    expect(onUpdate).toHaveBeenCalledOnce();
  });

  it('reset button calls onReset', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    render(<PreferencesPanel {...defaultProps} onReset={onReset} />);
    await user.click(screen.getByRole('button', { name: /reset to defaults/i }));
    expect(onReset).toHaveBeenCalledOnce();
  });

  it('renders Add button for custom word overrides', () => {
    render(<PreferencesPanel {...defaultProps} />);
    expect(screen.getByRole('button', { name: /^add$/i })).toBeInTheDocument();
  });

  it('renders custom word override row with delete button when override exists', () => {
    render(
      <PreferencesPanel
        {...defaultProps}
        preferences={{
          ...defaultPreferences,
          customWordOverrides: [{ from: 'allah', to: 'Allah', learned: false }],
        }}
      />
    );
    expect(screen.getByText('allah')).toBeInTheDocument();
    expect(screen.getByText('Allah')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
  });

  it('renders Learned badge for auto-detected overrides', () => {
    render(
      <PreferencesPanel
        {...defaultProps}
        preferences={{
          ...defaultPreferences,
          customWordOverrides: [{ from: 'test', to: 'Test', learned: true }],
        }}
      />
    );
    expect(screen.getByText(/learned/i)).toBeInTheDocument();
  });
});

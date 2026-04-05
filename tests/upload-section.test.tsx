import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UploadSection } from '../src/components/UploadSection';
import type { UserPreferences } from '../src/types';

const defaultPreferences: UserPreferences = {
  theme: 'dark',
  arabicFont: 'Noto Naskh Arabic',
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

describe('UploadSection', () => {
  it('renders URL input with placeholder "Paste YouTube URL here..."', () => {
    render(<UploadSection preferences={defaultPreferences} status="idle" onTranscribe={vi.fn()} />);
    expect(screen.getByPlaceholderText('Paste YouTube URL here...')).toBeInTheDocument();
  });

  it('renders file drop zone with format hints', () => {
    render(<UploadSection preferences={defaultPreferences} status="idle" onTranscribe={vi.fn()} />);
    const formats = ['mp3', 'mp4', 'wav', 'm4a', 'ogg', 'webm', 'flac'];
    const dropZoneText = screen.getByText((content) =>
      formats.every(fmt => content.includes(fmt))
    );
    expect(dropZoneText).toBeInTheDocument();
  });

  it('renders "Add harakat" toggle off by default', () => {
    render(<UploadSection preferences={defaultPreferences} status="idle" onTranscribe={vi.fn()} />);
    expect(screen.getByText('Add harakat')).toBeInTheDocument();
    const toggle = screen.getByRole('switch', { name: /add harakat/i });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  it('renders Model dropdown with correct options', () => {
    render(<UploadSection preferences={defaultPreferences} status="idle" onTranscribe={vi.fn()} />);
    const modelSelect = screen.getByRole('combobox', { name: /model/i });
    expect(modelSelect).toBeInTheDocument();
    const options = Array.from((modelSelect as HTMLSelectElement).options).map(o => o.value);
    expect(options).toContain('large-v3');
    expect(options).toContain('large-v3-turbo');
    expect(options).toContain('medium');
    expect(options).toContain('small');
    expect(options).toContain('base');
  });

  it('renders Source dropdown with Arabic (default) and Auto-detect', () => {
    render(<UploadSection preferences={defaultPreferences} status="idle" onTranscribe={vi.fn()} />);
    const sourceSelect = screen.getByRole('combobox', { name: /source language/i });
    expect(sourceSelect).toBeInTheDocument();
    const options = Array.from((sourceSelect as HTMLSelectElement).options).map(o => o.text);
    expect(options).toContain('Arabic');
    expect(options).toContain('Auto-detect');
    expect((sourceSelect as HTMLSelectElement).value).toBe('ar');
  });

  it('renders "Translate to" dropdown with None, English (default), and other languages', () => {
    render(<UploadSection preferences={defaultPreferences} status="idle" onTranscribe={vi.fn()} />);
    const translateSelect = screen.getByRole('combobox', { name: /translate to/i });
    expect(translateSelect).toBeInTheDocument();
    const options = Array.from((translateSelect as HTMLSelectElement).options).map(o => o.value);
    expect(options).toContain('none');
    expect(options).toContain('en');
    expect(options).toContain('fr');
    expect(options).toContain('tr');
    expect(options).toContain('ur');
    expect((translateSelect as HTMLSelectElement).value).toBe('en');
  });

  it('renders Transcribe button', () => {
    render(<UploadSection preferences={defaultPreferences} status="idle" onTranscribe={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Transcribe' })).toBeInTheDocument();
  });

  it('calls onTranscribe when Transcribe button is clicked with valid URL', async () => {
    const user = userEvent.setup();
    const onTranscribe = vi.fn();
    render(<UploadSection preferences={defaultPreferences} status="idle" onTranscribe={onTranscribe} />);
    await user.type(screen.getByPlaceholderText('Paste YouTube URL here...'), 'https://youtube.com/watch?v=test');
    await user.click(screen.getByRole('button', { name: 'Transcribe' }));
    expect(onTranscribe).toHaveBeenCalledOnce();
  });

  it('passes correct params to onTranscribe based on current form state', async () => {
    const user = userEvent.setup();
    const onTranscribe = vi.fn();
    render(<UploadSection preferences={defaultPreferences} status="idle" onTranscribe={onTranscribe} />);

    await user.type(screen.getByPlaceholderText('Paste YouTube URL here...'), 'https://youtube.com/watch?v=test');
    await user.click(screen.getByRole('button', { name: 'Transcribe' }));

    expect(onTranscribe).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://youtube.com/watch?v=test',
      model: 'large-v3',
      language: 'ar',
      translateTo: 'en',
      addHarakat: false,
    }));
  });

  it('uses preferences.addHarakat as initial value for toggle', () => {
    const prefs: UserPreferences = { ...defaultPreferences, addHarakat: true };
    render(<UploadSection preferences={prefs} status="idle" onTranscribe={vi.fn()} />);
    const toggle = screen.getByRole('switch', { name: /add harakat/i });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });

  it('toggles addHarakat when toggle is clicked', async () => {
    const user = userEvent.setup();
    render(<UploadSection preferences={defaultPreferences} status="idle" onTranscribe={vi.fn()} />);
    const toggle = screen.getByRole('switch', { name: /add harakat/i });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });
});

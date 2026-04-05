import { useState, useRef, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import type { UserPreferences, WhisperModel, TranscriptionStatus } from '../types';

interface UploadSectionProps {
  readonly preferences: UserPreferences;
  readonly status: TranscriptionStatus;
  readonly onPreferenceChange?: (partial: Partial<UserPreferences>) => void;
  readonly onTranscribe: (params: {
    url?: string;
    file?: File;
    model: WhisperModel;
    language: string;
    translateTo: string;
    addHarakat: boolean;
  }) => void;
}

const WHISPER_MODELS: WhisperModel[] = ['large-v3', 'large-v3-turbo', 'medium', 'small', 'base'];

const SOURCE_LANGUAGES = [
  { value: 'ar', label: 'Arabic' },
  { value: 'auto', label: 'Auto-detect' },
];

const TRANSLATE_TO_OPTIONS = [
  { value: 'none', label: 'None (transcribe only)' },
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'French · Français' },
  { value: 'tr', label: 'Turkish · Türkçe' },
  { value: 'ur', label: 'Urdu · اردو' },
  { value: 'fa', label: 'Persian · فارسی' },
  { value: 'ms', label: 'Malay · Bahasa Melayu' },
  { value: 'id', label: 'Indonesian · Bahasa Indonesia' },
  { value: 'bn', label: 'Bengali · বাংলা' },
  { value: 'es', label: 'Spanish · Español' },
  { value: 'de', label: 'German · Deutsch' },
  { value: 'so', label: 'Somali · Soomaali' },
  { value: 'sw', label: 'Swahili · Kiswahili' },
];

const ACCEPTED_FORMATS = ['.mp3', '.mp4', '.wav', '.m4a', '.ogg', '.webm', '.flac'];
const FORMAT_HINTS = ['mp3', 'mp4', 'wav', 'm4a', 'ogg', 'webm', 'flac'];

const selectStyle: React.CSSProperties = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 6,
  padding: '0 10px',
  height: 32,
  fontSize: 13,
  color: 'var(--text)',
  cursor: 'pointer',
  outline: 'none',
};

export function UploadSection({ preferences, status, onPreferenceChange, onTranscribe }: UploadSectionProps) {
  const isLoading = status !== 'idle' && status !== 'complete' && status !== 'error';
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | undefined>(undefined);
  const [model, setModel] = useState<WhisperModel>(preferences.defaultModel);
  const [language, setLanguage] = useState(preferences.defaultSourceLang);
  const [translateTo, setTranslateTo] = useState(preferences.defaultTranslateTo);
  const [addHarakat, setAddHarakat] = useState(preferences.addHarakat);

  const handleModelChange = (m: WhisperModel) => { setModel(m); onPreferenceChange?.({ defaultModel: m }); };
  const handleLanguageChange = (l: string) => { setLanguage(l); onPreferenceChange?.({ defaultSourceLang: l }); };
  const handleTranslateToChange = (t: string) => { setTranslateTo(t); onPreferenceChange?.({ defaultTranslateTo: t }); };
  const handleHarakatChange = () => { setAddHarakat(v => { const next = !v; onPreferenceChange?.({ addHarakat: next }); return next; }); };
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback((incoming: File | null | undefined) => {
    if (incoming) {
      setFile(incoming);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    handleFileChange(dropped);
  }, [handleFileChange]);

  const handleDropZoneClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const isValidUrl = url.trim() !== '' && (url.includes('youtube.com') || url.includes('youtu.be'));
  const hasInput = isValidUrl || !!file;
  const canTranscribe = hasInput && !isLoading;

  const handleTranscribe = useCallback(() => {
    if (!hasInput) return;
    onTranscribe({
      url: url || undefined,
      file,
      model,
      language,
      translateTo,
      addHarakat,
    });
  }, [url, file, model, language, translateTo, addHarakat, onTranscribe]);

  return (
    <div style={{
      background: 'var(--bg-panel)',
      borderBottom: '1px solid var(--border)',
      padding: '12px 20px',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
    }}>
      {/* Row 1: URL input | or | Drop zone */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        height: 42,
      }}>
        <input
          type="text"
          placeholder="Paste YouTube URL here..."
          value={url}
          onChange={e => setUrl(e.target.value)}
          style={{
            flex: '1 1 0',
            minWidth: 0,
            height: '100%',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '0 12px',
            fontSize: 13,
            color: 'var(--text)',
            outline: 'none',
          }}
        />

        <span style={{ color: 'var(--text-secondary)', fontSize: 13, flexShrink: 0 }}>or</span>

        {/* Drop zone */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Drop audio or video file here"
          onClick={handleDropZoneClick}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') handleDropZoneClick(); }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          style={{
            flex: '1 1 0',
            minWidth: 0,
            height: '100%',
            background: isDragging ? 'var(--bg-elevated)' : 'var(--bg)',
            border: `1px dashed ${isDragging ? 'var(--accent)' : 'var(--border)'}`,
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            cursor: 'pointer',
            fontSize: 13,
            color: 'var(--text-secondary)',
            userSelect: 'none',
            transition: 'border-color 0.15s, background 0.15s',
          }}
        >
          {file ? (
            <span style={{ color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%', padding: '0 8px' }}>
              {file.name}
            </span>
          ) : (
            <>
              <span>Drop file or browse</span>
              <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                {FORMAT_HINTS.join(', ')}
              </span>
            </>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_FORMATS.join(',')}
          style={{ display: 'none' }}
          onChange={e => handleFileChange(e.target.files?.[0])}
          aria-hidden="true"
        />
      </div>

      {/* Row 2: Options row */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        flexWrap: 'wrap',
      }}>
        {/* Add harakat toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>Add harakat</span>
          <div
            role="switch"
            aria-checked={addHarakat}
            aria-label="Add harakat"
            tabIndex={0}
            onClick={handleHarakatChange}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') handleHarakatChange(); }}
            style={{
              width: 40,
              height: 22,
              borderRadius: 11,
              background: addHarakat ? 'var(--accent)' : 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              cursor: 'pointer',
              position: 'relative',
              transition: 'background 0.2s',
              flexShrink: 0,
            }}
          >
            <div style={{
              position: 'absolute',
              top: 2,
              left: addHarakat ? 20 : 2,
              width: 16,
              height: 16,
              borderRadius: '50%',
              background: addHarakat ? '#fff' : 'var(--text-muted)',
              transition: 'left 0.2s, background 0.2s',
            }} />
          </div>
        </div>

        {/* Model dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <label style={{ fontSize: 13, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }} htmlFor="model-select">Model</label>
          <select
            id="model-select"
            value={model}
            onChange={e => handleModelChange(e.target.value as WhisperModel)}
            style={selectStyle}
            aria-label="Model"
          >
            {WHISPER_MODELS.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        {/* Source dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <label style={{ fontSize: 13, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }} htmlFor="source-select">Source</label>
          <select
            id="source-select"
            value={language}
            onChange={e => handleLanguageChange(e.target.value)}
            style={selectStyle}
            aria-label="Source language"
          >
            {SOURCE_LANGUAGES.map(lang => (
              <option key={lang.value} value={lang.value}>{lang.label}</option>
            ))}
          </select>
        </div>

        {/* Translate to dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <label style={{ fontSize: 13, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }} htmlFor="translate-select">Translate to</label>
          <select
            id="translate-select"
            value={translateTo}
            onChange={e => handleTranslateToChange(e.target.value)}
            style={selectStyle}
            aria-label="Translate to"
          >
            {TRANSLATE_TO_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Transcribe button */}
        <button
          onClick={handleTranscribe}
          disabled={!canTranscribe}
          style={{
            background: 'var(--accent)',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            padding: '0 20px',
            height: 32,
            fontSize: 13,
            fontWeight: 600,
            cursor: canTranscribe ? 'pointer' : 'default',
            flexShrink: 0,
            transition: 'background 0.15s, opacity 0.15s',
            opacity: canTranscribe ? 1 : 0.4,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
          onMouseEnter={e => { if (canTranscribe) e.currentTarget.style.background = 'var(--accent-hover)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'var(--accent)'; }}
        >
          {isLoading && <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />}
          {isLoading ? 'Processing...' : 'Transcribe'}
        </button>
      </div>
    </div>
  );
}

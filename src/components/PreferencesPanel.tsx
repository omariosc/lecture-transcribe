import React, { useState, useEffect } from 'react';
import type { UserPreferences, WordOverride } from '../types';

interface PreferencesPanelProps {
  readonly preferences: UserPreferences;
  readonly onUpdate: (partial: Partial<UserPreferences>) => void;
  readonly onReset: () => void;
  readonly onClose: () => void;
}

const WHISPER_MODELS = [
  { value: 'large-v3', label: 'large-v3' },
  { value: 'large-v3-turbo', label: 'large-v3-turbo' },
  { value: 'medium', label: 'medium' },
  { value: 'small', label: 'small' },
  { value: 'base', label: 'base' },
];

const HONORIFIC_OPTIONS = [
  { value: 'unicode', label: 'ﷺ (Unicode)' },
  { value: 'arabic', label: 'صلى الله عليه وسلم (Arabic)' },
  { value: 'transliteration', label: 'ṣallallāhu ʿalayhi wa sallam (transliteration)' },
];

const SUBHAN_OPTIONS = [
  { value: 'arabic', label: 'سبحانه وتعالى (Arabic)' },
  { value: 'transliteration', label: 'subḥānahu wa taʿālā (transliteration)' },
];

const THEME_OPTIONS = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
];

const sectionTitle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 700,
  color: 'var(--text)',
  marginBottom: 12,
  paddingBottom: 6,
  borderBottom: '1px solid var(--border)',
};

const labelStyle: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--text-secondary)',
  marginBottom: 4,
  display: 'block',
};

const inputStyle: React.CSSProperties = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 5,
  color: 'var(--text)',
  fontSize: 13,
  padding: '6px 10px',
  width: '100%',
};

const selectStyle: React.CSSProperties = {
  ...inputStyle,
  cursor: 'pointer',
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 12,
};

const fieldGroup: React.CSSProperties = {
  marginBottom: 14,
};

export function PreferencesPanel({ preferences, onUpdate, onReset, onClose }: PreferencesPanelProps) {
  // Local editable state — committed on Save
  const [useDiacritics, setUseDiacritics] = useState(preferences.useDiacritics);
  const [honorificStyle, setHonorificsStyle] = useState(preferences.honorificStyle);
  const [subhanStyle, setSubhanStyle] = useState(preferences.subhanStyle);
  const [showAyahRef, setShowAyahRef] = useState(true);
  const [defaultModel, setDefaultModel] = useState(preferences.defaultModel);
  const [defaultSourceLang, setDefaultSourceLang] = useState(preferences.defaultSourceLang);
  const [defaultTranslateTo, setDefaultTranslateTo] = useState(preferences.defaultTranslateTo);
  const [theme, setTheme] = useState(preferences.theme);
  const [overrides, setOverrides] = useState<WordOverride[]>([...preferences.customWordOverrides]);
  const [newFrom, setNewFrom] = useState('');
  const [newTo, setNewTo] = useState('');
  const [cacheStats, setCacheStats] = useState<{ fileCount: number; totalBytes: number } | null>(null);
  const [clearingCache, setClearingCache] = useState(false);

  useEffect(() => {
    fetch('/api/cache/stats')
      .then(r => r.json())
      .then((data: { fileCount: number; totalBytes: number }) => setCacheStats(data))
      .catch(() => {});
  }, []);

  function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  async function handleClearCache() {
    setClearingCache(true);
    try {
      await fetch('/api/cache/clear', { method: 'POST' });
      setCacheStats({ fileCount: 0, totalBytes: 0 });
    } catch { /* ignore */ }
    setClearingCache(false);
  }

  function handleSave() {
    onUpdate({
      useDiacritics,
      honorificStyle,
      subhanStyle,
      defaultModel,
      defaultSourceLang,
      defaultTranslateTo,
      theme,
      customWordOverrides: overrides,
    });
    onClose();
  }

  function handleAddOverride() {
    if (!newFrom.trim()) return;
    setOverrides((prev) => [...prev, { from: newFrom.trim(), to: newTo.trim(), learned: false }]);
    setNewFrom('');
    setNewTo('');
  }

  function handleDeleteOverride(idx: number) {
    setOverrides((prev) => prev.filter((_, i) => i !== idx));
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.5)',
      }}
    >
      <div
        style={{
          background: 'var(--bg-panel)',
          border: '1px solid var(--border)',
          borderRadius: 10,
          boxShadow: '0 8px 40px rgba(0,0,0,0.4)',
          width: 560,
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Modal header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid var(--border)',
            background: 'var(--bg-elevated)',
          }}
        >
          <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>Preferences</span>
          <button
            title="Close preferences"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              fontSize: 18,
              lineHeight: 1,
              padding: '2px 6px',
            }}
          >
            ×
          </button>
        </div>

        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* Section 1: Transliteration Style */}
          <section>
            <div style={sectionTitle}>Transliteration Style</div>

            <div style={rowStyle}>
              <label htmlFor="pref-diacritics" style={{ fontSize: 13, color: 'var(--text)' }}>
                Use diacritics in English
              </label>
              <input
                id="pref-diacritics"
                type="checkbox"
                checked={useDiacritics}
                onChange={(e) => setUseDiacritics(e.target.checked)}
                aria-label="Use diacritics in English"
              />
            </div>

            <div style={fieldGroup}>
              <label htmlFor="pref-honorific" style={labelStyle}>Honorific style</label>
              <select
                id="pref-honorific"
                value={honorificStyle}
                onChange={(e) => setHonorificsStyle(e.target.value as typeof honorificStyle)}
                style={selectStyle}
                aria-label="Honorific style"
              >
                {HONORIFIC_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div style={fieldGroup}>
              <label htmlFor="pref-subhan" style={labelStyle}>Subḥānahu wa taʿālā style</label>
              <select
                id="pref-subhan"
                value={subhanStyle}
                onChange={(e) => setSubhanStyle(e.target.value as typeof subhanStyle)}
                style={selectStyle}
                aria-label="Subḥānahu wa taʿālā style"
              >
                {SUBHAN_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </section>

          {/* Section 2: Custom Word Preferences */}
          <section>
            <div style={sectionTitle}>Custom Word Preferences</div>

            {overrides.length > 0 && (
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 12, fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ textAlign: 'left', padding: '4px 8px', color: 'var(--text-secondary)', fontWeight: 500 }}>Default</th>
                    <th style={{ textAlign: 'left', padding: '4px 8px', color: 'var(--text-secondary)', fontWeight: 500 }}>Your preference</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {overrides.map((ov, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '6px 8px', color: 'var(--text)' }}>
                        {ov.from}
                        {ov.learned && (
                          <span
                            style={{
                              marginLeft: 6,
                              fontSize: 10,
                              background: 'var(--accent)',
                              color: '#fff',
                              borderRadius: 3,
                              padding: '1px 5px',
                            }}
                          >
                            Learned
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '6px 8px', color: 'var(--text)' }}>{ov.to}</td>
                      <td style={{ padding: '6px 8px' }}>
                        <button
                          aria-label="Delete override"
                          onClick={() => handleDeleteOverride(idx)}
                          style={{
                            background: 'none',
                            border: '1px solid var(--border)',
                            borderRadius: 4,
                            cursor: 'pointer',
                            color: 'var(--text-secondary)',
                            fontSize: 12,
                            padding: '2px 8px',
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Add row */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Default word"
                value={newFrom}
                onChange={(e) => setNewFrom(e.target.value)}
                style={{ ...inputStyle, flex: 1 }}
              />
              <input
                type="text"
                placeholder="Your preference"
                value={newTo}
                onChange={(e) => setNewTo(e.target.value)}
                style={{ ...inputStyle, flex: 1 }}
              />
              <button
                aria-label="Add"
                onClick={handleAddOverride}
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border)',
                  borderRadius: 5,
                  color: 'var(--text)',
                  cursor: 'pointer',
                  fontSize: 13,
                  padding: '6px 14px',
                  whiteSpace: 'nowrap',
                }}
              >
                Add
              </button>
            </div>
          </section>

          {/* Section 3: Quran Translation */}
          <section>
            <div style={sectionTitle}>Quran Translation</div>
            <div style={fieldGroup}>
              <label style={labelStyle}>Translation source</label>
              <div style={{ fontSize: 13, color: 'var(--text)', padding: '6px 0' }}>
                Muhsin Khan <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>(not editable)</span>
              </div>
            </div>
            <div style={rowStyle}>
              <label htmlFor="pref-ayah-ref" style={{ fontSize: 13, color: 'var(--text)' }}>
                Show ayah reference in translation
              </label>
              <input
                id="pref-ayah-ref"
                type="checkbox"
                checked={showAyahRef}
                onChange={(e) => setShowAyahRef(e.target.checked)}
                aria-label="Show ayah reference in translation"
              />
            </div>
          </section>

          {/* Section 4: Defaults */}
          <section>
            <div style={sectionTitle}>Defaults</div>

            <div style={fieldGroup}>
              <label htmlFor="pref-model" style={labelStyle}>Default Whisper model</label>
              <select
                id="pref-model"
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value as typeof defaultModel)}
                style={selectStyle}
                aria-label="Default Whisper model"
              >
                {WHISPER_MODELS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div style={fieldGroup}>
              <label htmlFor="pref-source-lang" style={labelStyle}>Default source language</label>
              <input
                id="pref-source-lang"
                type="text"
                value={defaultSourceLang}
                onChange={(e) => setDefaultSourceLang(e.target.value)}
                style={inputStyle}
                aria-label="Default source language"
              />
            </div>

            <div style={fieldGroup}>
              <label htmlFor="pref-translate-to" style={labelStyle}>Default translation language</label>
              <input
                id="pref-translate-to"
                type="text"
                value={defaultTranslateTo}
                onChange={(e) => setDefaultTranslateTo(e.target.value)}
                style={inputStyle}
                aria-label="Default translation language"
              />
            </div>

            <div style={fieldGroup}>
              <label htmlFor="pref-theme" style={labelStyle}>Theme</label>
              <select
                id="pref-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value as typeof theme)}
                style={selectStyle}
                aria-label="Theme"
              >
                {THEME_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </section>

          {/* Cache */}
          <section style={{ marginBottom: 20 }}>
            <div style={sectionTitle}>Audio Cache</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 13, color: 'var(--text)' }}>
                  {cacheStats
                    ? `${cacheStats.fileCount} file${cacheStats.fileCount !== 1 ? 's' : ''} — ${formatBytes(cacheStats.totalBytes)}`
                    : 'Loading...'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                  Downloaded YouTube audio is cached locally to avoid re-downloading
                </div>
              </div>
              <button
                onClick={handleClearCache}
                disabled={clearingCache || !cacheStats || cacheStats.fileCount === 0}
                style={{
                  background: 'none',
                  border: '1px solid var(--border)',
                  borderRadius: 5,
                  color: cacheStats && cacheStats.fileCount > 0 ? 'var(--text-secondary)' : 'var(--text-muted)',
                  cursor: cacheStats && cacheStats.fileCount > 0 ? 'pointer' : 'default',
                  fontSize: 12,
                  padding: '5px 12px',
                  transition: 'border-color 0.15s, color 0.15s',
                  opacity: clearingCache ? 0.5 : 1,
                }}
                onMouseEnter={e => { if (cacheStats && cacheStats.fileCount > 0) { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; } }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
              >
                {clearingCache ? 'Clearing...' : 'Clear cache'}
              </button>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 20px',
            borderTop: '1px solid var(--border)',
            background: 'var(--bg-elevated)',
          }}
        >
          <button
            onClick={onReset}
            style={{
              background: 'none',
              border: '1px solid var(--border)',
              borderRadius: 5,
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: 13,
              padding: '7px 14px',
              transition: 'border-color 0.15s, color 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
          >
            Reset to defaults
          </button>
          <button
            onClick={handleSave}
            style={{
              background: 'var(--accent)',
              border: '1px solid var(--accent)',
              borderRadius: 5,
              color: '#fff',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600,
              padding: '7px 18px',
            }}
          >
            Save preferences
          </button>
        </div>
      </div>
    </div>
  );
}

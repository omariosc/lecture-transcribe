import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import type { Segment, VideoLanguage, VideoResolution, VideoBackground } from '../types';

interface VideoExportDialogProps {
  readonly audioPath: string;
  readonly segments: readonly Segment[];
  readonly arabicFont: string;
  readonly onClose: () => void;
}

type VideoFormat = 'mp4' | 'webm';

const ARABIC_FONTS = ['Scheherazade New', 'Amiri', 'Noto Naskh Arabic', 'Lateef', 'Noto Kufi Arabic'];
const ENGLISH_FONTS = ['Inter', 'Georgia', 'Palatino', 'Times New Roman', 'Arial'];

const LANGUAGE_OPTIONS: Array<{ value: VideoLanguage; label: string }> = [
  { value: 'arabic', label: 'Arabic only' },
  { value: 'both', label: 'Arabic + English' },
  { value: 'english', label: 'English only' },
];

const RESOLUTION_OPTIONS: Array<{ value: VideoResolution; label: string }> = [
  { value: '1920x1080', label: '1920\u00d71080 (Full HD)' },
  { value: '1280x720', label: '1280\u00d7720 (HD)' },
  { value: '1080x1920', label: '1080\u00d71920 (Vertical)' },
  { value: '1080x1080', label: '1080\u00d71080 (Square)' },
];

const BACKGROUND_OPTIONS: Array<{ value: VideoBackground; label: string }> = [
  { value: 'white', label: 'White' },
  { value: 'black', label: 'Black' },
  { value: 'cream', label: 'Cream' },
];

const FORMAT_OPTIONS: Array<{ value: VideoFormat; label: string }> = [
  { value: 'mp4', label: 'MP4' },
  { value: 'webm', label: 'WebM' },
];

const BG_COLORS: Record<VideoBackground, string> = { white: '#ffffff', black: '#1a1a1a', cream: '#fdf6e3' };
const TEXT_COLORS: Record<VideoBackground, string> = { white: '#1a1a1a', black: '#f5f5f5', cream: '#2c1e0f' };

const labelStyle: React.CSSProperties = { fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4, display: 'block' };
const selectStyle: React.CSSProperties = { background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 5, color: 'var(--text)', fontSize: 13, padding: '6px 10px', width: '100%', cursor: 'pointer' };
const fieldGroup: React.CSSProperties = { marginBottom: 12 };
const sectionTitle: React.CSSProperties = { fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 12, paddingBottom: 6, borderBottom: '1px solid var(--border)' };
const inputStyle: React.CSSProperties = { background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 5, color: 'var(--text)', fontSize: 13, padding: '6px 10px', width: 64, textAlign: 'center' };

function getAspectRatio(res: VideoResolution): number {
  const [w, h] = res.split('x').map(Number) as [number, number];
  return w / h;
}

function extractFontName(cssFont: string): string {
  const match = /^'([^']+)'/.exec(cssFont.trim());
  return match ? match[1] : cssFont.split(',')[0]!.trim().replace(/'/g, '');
}

export function VideoExportDialog({ audioPath, segments, arabicFont, onClose }: VideoExportDialogProps) {
  const [language, setLanguage] = useState<VideoLanguage>('both');
  const [font, setFont] = useState(() => {
    const name = extractFontName(arabicFont);
    return ARABIC_FONTS.includes(name) ? name : 'Scheherazade New';
  });
  const [arabicFontSize, setArabicFontSize] = useState(60);
  const [englishFont, setEnglishFont] = useState('Inter');
  const [englishFontSize, setEnglishFontSize] = useState(36);
  const [showTimestamps, setShowTimestamps] = useState(false);
  const [resolution, setResolution] = useState<VideoResolution>('1920x1080');
  const [background, setBackground] = useState<VideoBackground>('white');
  const [format, setFormat] = useState<VideoFormat>('mp4');
  const [generating, setGenerating] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [videoPath, setVideoPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewIdx, setPreviewIdx] = useState(0);

  const previewSegment = segments[previewIdx] ?? segments[0] ?? null;
  const bgColor = BG_COLORS[background];
  const textColor = TEXT_COLORS[background];
  const aspect = getAspectRatio(resolution);

  async function handleGenerate() {
    setGenerating(true);
    setProgressPct(0);
    setVideoPath(null);
    setError(null);
    try {
      const res = await fetch('/api/video/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioPath,
          segments,
          language,
          arabicFont: font,
          arabicFontSize,
          englishFont,
          englishFontSize,
          showTimestamps,
          resolution,
          background,
          format,
        }),
      });
      const data = await res.json() as { videoPath?: string; error?: string };
      if (data.videoPath) {
        setVideoPath(data.videoPath);
        setProgressPct(100);
      } else {
        setError(data.error ?? 'Generation failed');
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setGenerating(false);
    }
  }

  function handlePreviewNext() {
    setPreviewIdx((i) => Math.min(i + 1, segments.length - 1));
  }

  function handlePreviewPrev() {
    setPreviewIdx((i) => Math.max(i - 1, 0));
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)' }}>
      <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 10, boxShadow: '0 8px 40px rgba(0,0,0,0.4)', width: 640, maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elevated)' }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>Export Video</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 18, padding: '2px 6px' }}>×</button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Text Display */}
          <section>
            <div style={sectionTitle}>Text Display</div>
            <div style={fieldGroup}>
              <label style={labelStyle}>Language</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value as VideoLanguage)} style={selectStyle}>{LANGUAGE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </div>

            {/* Arabic font + size */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
              <div style={{ flex: 1 }}>
                <label style={labelStyle}>Arabic font</label>
                <select value={font} onChange={(e) => setFont(e.target.value)} style={selectStyle}>
                  {ARABIC_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Size (px)</label>
                <input
                  type="number"
                  min={20}
                  max={200}
                  value={arabicFontSize}
                  onChange={(e) => setArabicFontSize(Number(e.target.value))}
                  style={inputStyle}
                  aria-label="Arabic font size"
                />
              </div>
            </div>

            {/* English font + size */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
              <div style={{ flex: 1 }}>
                <label style={labelStyle}>English font</label>
                <select value={englishFont} onChange={(e) => setEnglishFont(e.target.value)} style={selectStyle}>
                  {ENGLISH_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Size (px)</label>
                <input
                  type="number"
                  min={12}
                  max={120}
                  value={englishFontSize}
                  onChange={(e) => setEnglishFontSize(Number(e.target.value))}
                  style={inputStyle}
                  aria-label="English font size"
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <label style={{ fontSize: 13, color: 'var(--text)' }}>Show timestamps</label>
              <input type="checkbox" checked={showTimestamps} onChange={(e) => setShowTimestamps(e.target.checked)} />
            </div>
          </section>

          {/* Video Settings */}
          <section>
            <div style={sectionTitle}>Video Settings</div>
            <div style={fieldGroup}>
              <label style={labelStyle}>Resolution</label>
              <select value={resolution} onChange={(e) => setResolution(e.target.value as VideoResolution)} style={selectStyle}>{RESOLUTION_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </div>
            <div style={fieldGroup}>
              <label style={labelStyle}>Background</label>
              <select value={background} onChange={(e) => setBackground(e.target.value as VideoBackground)} style={selectStyle}>{BACKGROUND_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </div>
            <div style={fieldGroup}>
              <label style={labelStyle}>Format</label>
              <select value={format} onChange={(e) => setFormat(e.target.value as VideoFormat)} style={selectStyle}>{FORMAT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </div>
          </section>

          {/* Preview — aspect ratio matches resolution */}
          <section>
            <div style={sectionTitle}>Preview</div>
            <div
              data-testid="video-preview"
              style={{
                background: bgColor,
                borderRadius: 6,
                border: '1px solid var(--border)',
                padding: '24px 20px',
                aspectRatio: String(aspect),
                height: aspect >= 1 ? 250 : 350,
                margin: '0 auto',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                overflow: 'hidden',
              }}
            >
              {previewSegment ? (
                <>
                  {(language === 'arabic' || language === 'both') && (
                    <div style={{ fontSize: Math.round(arabicFontSize * 0.4), fontFamily: `'${font}', serif`, color: textColor, direction: 'rtl', textAlign: 'center' }}>
                      {previewSegment.arabicText}
                    </div>
                  )}
                  {(language === 'english' || language === 'both') && previewSegment.englishText && (
                    <div style={{ fontSize: Math.round(englishFontSize * 0.4), fontFamily: `'${englishFont}', sans-serif`, color: textColor, textAlign: 'center' }}>
                      {previewSegment.englishText}
                    </div>
                  )}
                  {showTimestamps && (
                    <div style={{ fontSize: 11, color: textColor, opacity: 0.6 }}>{previewSegment.start.toFixed(1)}s – {previewSegment.end.toFixed(1)}s</div>
                  )}
                </>
              ) : (
                <div style={{ color: '#aaa', fontSize: 13 }}>No segments to preview</div>
              )}
            </div>
            {/* Preview navigation */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 8 }}>
              <button onClick={handlePreviewPrev} disabled={previewIdx <= 0} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 4, padding: '4px 12px', fontSize: 12, color: 'var(--text-secondary)', cursor: previewIdx > 0 ? 'pointer' : 'default', opacity: previewIdx > 0 ? 1 : 0.4 }}>
                ← Prev
              </button>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                Segment {previewIdx + 1} / {segments.length}
              </span>
              <button onClick={handlePreviewNext} disabled={previewIdx >= segments.length - 1} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 4, padding: '4px 12px', fontSize: 12, color: 'var(--text-secondary)', cursor: previewIdx < segments.length - 1 ? 'pointer' : 'default', opacity: previewIdx < segments.length - 1 ? 1 : 0.4 }}>
                Next →
              </button>
            </div>
          </section>

          {/* Error */}
          {error && (
            <div style={{ color: 'var(--accent)', fontSize: 13, padding: '8px 12px', background: 'rgba(255,0,0,0.05)', borderRadius: 4 }}>
              Error: {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '12px 20px', borderTop: '1px solid var(--border)', background: 'var(--bg-elevated)' }}>
          {/* Left: progress bar when generating */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {generating && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ background: 'var(--bg)', borderRadius: 4, height: 6, overflow: 'hidden' }}>
                  <div style={{ width: `${progressPct}%`, height: '100%', background: 'var(--accent)', transition: 'width 0.2s' }} />
                </div>
              </div>
            )}
          </div>

          {/* Right: action button */}
          {videoPath && !generating ? (
            <a
              href={`/api/video/download?path=${encodeURIComponent(videoPath)}`}
              download
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'var(--accent)', color: '#fff', padding: '7px 18px',
                borderRadius: 5, textDecoration: 'none', fontSize: 13, fontWeight: 600,
              }}
            >
              <Download size={14} /> Download Video
            </a>
          ) : (
            <button
              onClick={handleGenerate}
              disabled={generating}
              style={{
                background: 'var(--accent)',
                border: '1px solid var(--accent)',
                borderRadius: 5,
                color: '#fff',
                cursor: generating ? 'not-allowed' : 'pointer',
                fontSize: 13,
                fontWeight: 600,
                padding: '7px 18px',
                opacity: generating ? 0.8 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                whiteSpace: 'nowrap',
              }}
            >
              {generating && <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />}
              {generating ? 'Generating video...' : 'Generate'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

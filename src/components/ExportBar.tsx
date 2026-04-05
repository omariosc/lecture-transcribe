import { useState } from 'react';
import { Download } from 'lucide-react';
import type { Segment, ExportFormat } from '../types';

interface ExportBarProps {
  readonly segments: readonly Segment[];
}

type ExportMode = 'arabic' | 'english' | 'both';

const FORMAT_OPTIONS: { label: string; value: ExportFormat }[] = [
  { label: 'TXT', value: 'txt' },
  { label: 'SRT', value: 'srt' },
  { label: 'JSON', value: 'json' },
];

async function triggerExport(
  segments: readonly Segment[],
  format: ExportFormat,
  mode: ExportMode
): Promise<void> {
  const response = await fetch('/api/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ segments, format, mode }),
  });

  if (!response.ok) return;

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `export-${mode}.${format}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ExportBar({ segments }: ExportBarProps) {
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('txt');

  const pillBase: React.CSSProperties = {
    padding: '5px 14px',
    borderRadius: 20,
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    border: '1px solid var(--border)',
    transition: 'background 0.15s, color 0.15s',
  };

  const pillActive: React.CSSProperties = {
    ...pillBase,
    background: 'var(--accent)',
    color: '#fff',
    border: '1px solid var(--accent)',
  };

  const pillInactive: React.CSSProperties = {
    ...pillBase,
    background: 'var(--bg-elevated)',
    color: 'var(--text-secondary)',
  };

  const exportButtonBase: React.CSSProperties = {
    padding: '8px 16px',
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
    color: 'var(--text)',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  };

  const bothButtonStyle: React.CSSProperties = {
    ...exportButtonBase,
  };

  return (
    <div
      style={{
        background: 'var(--bg-panel)',
        padding: '10px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        borderTop: '1px solid var(--border)',
        flexWrap: 'wrap',
      }}
    >
      {/* Format pills */}
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        {FORMAT_OPTIONS.map(({ label, value }) => (
          <button
            key={value}
            aria-pressed={selectedFormat === value}
            onClick={() => setSelectedFormat(value)}
            style={selectedFormat === value ? pillActive : pillInactive}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Divider */}
      <div
        style={{
          width: 1,
          height: 24,
          background: 'var(--border)',
        }}
      />

      {/* Export buttons */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          aria-label="Arabic only"
          style={exportButtonBase}
          onClick={() => triggerExport(segments, selectedFormat, 'arabic')}
        >
          <Download size={14} /> Arabic only
        </button>
        <button
          aria-label="English only"
          style={exportButtonBase}
          onClick={() => triggerExport(segments, selectedFormat, 'english')}
        >
          <Download size={14} /> English only
        </button>
        <button
          aria-label="Both side by side"
          style={bothButtonStyle}
          onClick={() => triggerExport(segments, selectedFormat, 'both')}
        >
          <Download size={14} /> Both
        </button>
      </div>
    </div>
  );
}

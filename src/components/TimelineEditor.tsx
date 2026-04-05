import { useState, useRef, useEffect } from 'react';
import { Scissors, Merge, Undo2, Clapperboard } from 'lucide-react';
import type { Segment } from '../types';

interface TimelineEditorProps {
  readonly segments: readonly Segment[];
  readonly onGenerateVideo: () => void;
  readonly currentTime?: number;
  readonly duration?: number;
  readonly onSeek?: (time: number) => void;
  readonly onSplitAtPlayhead?: () => void;
  readonly onMergeSegments?: (id1: string, id2: string) => void;
  readonly onUndo?: () => void;
  readonly canUndo?: boolean;
}

function formatTs(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function buildTimeMarkers(duration: number): number[] {
  if (duration <= 0) return [0];
  let interval: number;
  if (duration <= 30) interval = 5;
  else if (duration <= 120) interval = 15;
  else if (duration <= 300) interval = 30;
  else if (duration <= 600) interval = 60;
  else interval = 120;
  const markers: number[] = [];
  for (let t = 0; t <= duration; t += interval) markers.push(t);
  if (markers[markers.length - 1]! < duration) markers.push(duration);
  return markers;
}

function barHeight(i: number): number {
  return 20 + ((i * 37 + 17) % 60);
}

const NUM_BARS = 80;

export function TimelineEditor({
  segments,
  onGenerateVideo,
  currentTime = 0,
  duration = 0,
  onSeek,
  onSplitAtPlayhead,
  onMergeSegments,
  onUndo,
  canUndo,
}: TimelineEditorProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [mergeMode, setMergeMode] = useState(false);
  const waveformRef = useRef<HTMLDivElement>(null);
  const markers = buildTimeMarkers(duration);
  const playheadPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Esc cancels merge mode
  useEffect(() => {
    if (!mergeMode) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMergeMode(false); setSelectedIds([]); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [mergeMode]);

  // Find which segment the playhead is in (for split)
  const playheadSegment = segments.find((s) => currentTime >= s.start && currentTime < s.end);
  const canSplit = !!playheadSegment && currentTime > playheadSegment.start + 0.5 && currentTime < playheadSegment.end - 0.5;

  // Merge: need exactly 2 adjacent selected segments
  const canMerge = selectedIds.length === 2 && (() => {
    const idx0 = segments.findIndex((s) => s.id === selectedIds[0]);
    const idx1 = segments.findIndex((s) => s.id === selectedIds[1]);
    return Math.abs(idx0 - idx1) === 1;
  })();

  const handleWaveformClick = (e: React.MouseEvent) => {
    if (!waveformRef.current || duration <= 0) return;
    const rect = waveformRef.current.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    onSeek?.(Math.max(0, Math.min(duration, pct * duration)));
  };

  const handleSegmentClick = (id: string) => {
    if (mergeMode) {
      setSelectedIds((prev) => {
        if (prev.includes(id)) return prev.filter((x) => x !== id);
        if (prev.length >= 2) return [prev[1]!, id];
        return [...prev, id];
      });
    } else {
      setSelectedIds([id]);
      const seg = segments.find((s) => s.id === id);
      if (seg) onSeek?.(seg.start);
    }
  };

  const handleMerge = () => {
    if (canMerge && selectedIds[0] && selectedIds[1]) {
      onMergeSegments?.(selectedIds[0], selectedIds[1]);
      setSelectedIds([]);
      setMergeMode(false);
    }
  };

  const handleSplit = () => {
    if (canSplit) {
      onSplitAtPlayhead?.();
      setSelectedIds([]);
    }
  };

  const btn: React.CSSProperties = {
    padding: '6px 12px', borderRadius: 5, fontSize: 12, fontWeight: 500,
    cursor: 'pointer', border: '1px solid var(--border)', background: 'var(--bg-elevated)',
    color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 5,
  };
  const btnDisabled: React.CSSProperties = { ...btn, opacity: 0.35, cursor: 'default' };
  const btnActive: React.CSSProperties = { ...btn, borderColor: 'var(--accent)', color: 'var(--accent)' };

  return (
    <div style={{ background: 'var(--bg-panel)', borderTop: '1px solid var(--border)' }}>
      {/* Header */}
      <div style={{ padding: '8px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)' }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Timeline Editor</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            aria-label="Undo"
            style={canUndo ? btn : btnDisabled}
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo last action"
          >
            <Undo2 size={14} /> Undo
          </button>
          <button
            aria-label="Split"
            style={canSplit ? btn : btnDisabled}
            onClick={handleSplit}
            disabled={!canSplit}
            title="Split segment at playhead position"
          >
            <Scissors size={14} /> Split
          </button>
          <button
            aria-label="Merge"
            style={mergeMode ? btnActive : btn}
            onClick={() => {
              if (mergeMode && canMerge) {
                handleMerge();
              } else {
                setMergeMode(!mergeMode);
                if (!mergeMode) setSelectedIds([]);
              }
            }}
            title={mergeMode ? (canMerge ? 'Click to merge selected' : 'Select 2 adjacent segments') : 'Enter merge mode — click two adjacent segments'}
          >
            <Merge size={14} /> {mergeMode ? (canMerge ? 'Merge selected' : `Select ${2 - selectedIds.length} more`) : 'Merge'}
          </button>
          <button
            aria-label="Generate Video"
            style={{ ...btn, background: 'var(--accent)', borderColor: 'var(--accent)', color: '#fff' }}
            onClick={onGenerateVideo}
          >
            <Clapperboard size={14} /> Generate Video
          </button>
        </div>
      </div>

      {/* Segment lane */}
      {duration > 0 && (
        <div style={{ padding: '6px 20px 0', position: 'relative', height: 32 }}>
          {segments.map((seg) => {
            const left = (seg.start / duration) * 100;
            const w = ((seg.end - seg.start) / duration) * 100;
            const isSelected = selectedIds.includes(seg.id);
            const label = `${formatTs(seg.start)}–${formatTs(seg.end)}`;
            return (
              <div
                key={seg.id}
                onClick={(e) => { e.stopPropagation(); handleSegmentClick(seg.id); }}
                title={label}
                style={{
                  position: 'absolute',
                  left: `calc(${left}% + 0.5px)`,
                  width: `calc(${w}% - 1px)`,
                  top: 2, height: 26,
                  background: isSelected ? 'rgba(255,0,0,0.25)' : 'rgba(255,255,255,0.05)',
                  border: isSelected ? '2px solid var(--accent)' : '1px solid var(--border)',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontSize: 10, color: isSelected ? 'var(--accent)' : 'var(--text-secondary)',
                  overflow: 'hidden',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'background 0.15s, border-color 0.15s',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {w > 6 ? label : (w > 3 ? formatTs(seg.start) : '')}
              </div>
            );
          })}
        </div>
      )}

      {/* Waveform */}
      <div style={{ padding: '6px 20px 0' }}>
        <div
          ref={waveformRef}
          data-testid="waveform"
          onClick={handleWaveformClick}
          style={{
            position: 'relative', height: 64,
            background: 'var(--bg-elevated)', borderRadius: 4,
            border: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', overflow: 'hidden',
            padding: '0 2px', cursor: 'pointer',
          }}
        >
          {Array.from({ length: NUM_BARS }, (_, i) => (
            <div
              key={i}
              style={{
                flex: 1, height: barHeight(i),
                background: (i / NUM_BARS) * 100 <= playheadPct ? 'var(--accent)' : 'var(--border)',
                borderRadius: 1, margin: '0 0.5px', opacity: 0.7,
              }}
            />
          ))}
          <div
            data-testid="playhead"
            style={{
              position: 'absolute', top: 0, bottom: 0,
              left: `${playheadPct}%`, width: 2,
              background: 'var(--accent)', zIndex: 2,
            }}
          />
        </div>
      </div>

      {/* Time markers */}
      <div style={{ padding: '3px 20px 8px', position: 'relative', height: 20 }}>
        {markers.map((t) => (
          <span
            key={t}
            style={{
              position: 'absolute',
              left: `${duration > 0 ? (t / duration) * 100 : 0}%`,
              transform: 'translateX(-50%)',
              fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap',
            }}
          >
            {formatTs(t)}
          </span>
        ))}
      </div>

      {/* Merge mode hint */}
      {mergeMode && (
        <div style={{ padding: '0 20px 8px', fontSize: 11, color: 'var(--accent)' }}>
          Click two adjacent segments in the lane above to merge them. Press Merge again to confirm, or Esc to cancel.
        </div>
      )}
    </div>
  );
}

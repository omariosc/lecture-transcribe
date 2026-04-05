import { useState, useEffect, useRef } from 'react';
import { RefreshCw, Pencil, Check, X, Merge } from 'lucide-react';
import type { Segment, WhisperModel } from '../types';

const WHISPER_MODELS: WhisperModel[] = ['large-v3', 'large-v3-turbo', 'medium', 'small', 'base'];

const FONT_OPTIONS = [
  { label: 'Scheherazade', value: "'Scheherazade New', serif" },
  { label: 'Amiri', value: "'Amiri', serif" },
  { label: 'Noto Naskh', value: "'Noto Naskh Arabic', serif" },
  { label: 'Lateef', value: "'Lateef', serif" },
  { label: 'Noto Kufi', value: "'Noto Kufi Arabic', sans-serif" },
];

const FONT_SIZE_MIN = 12;
const FONT_SIZE_MAX = 36;

function formatTimestamp(seconds: number): string {
  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

interface RetranscribeParams {
  readonly segmentId: string;
  readonly start: number;
  readonly end: number;
  readonly model: WhisperModel;
}

interface ArabicColumnProps {
  readonly segments: readonly Segment[];
  readonly activeSegmentId: string | null;
  readonly onSegmentClick: (id: string) => void;
  readonly onSegmentEdit?: (id: string, arabicText: string) => void;
  readonly onMergeSegments?: (id1: string, id2: string) => void;
  readonly arabicFont: string;
  readonly arabicFontSize: number;
  readonly onFontChange: (font: string) => void;
  readonly onFontSizeChange: (size: number) => void;
  readonly isStreaming: boolean;
  readonly retranscribingIds?: ReadonlySet<string>;
  readonly onRetranscribe?: (params: RetranscribeParams) => void;
  readonly currentModel?: WhisperModel;
}

export function ArabicColumn({
  segments,
  activeSegmentId,
  onSegmentClick,
  onSegmentEdit,
  onMergeSegments,
  arabicFont,
  arabicFontSize,
  onFontChange,
  onFontSizeChange,
  isStreaming,
  retranscribingIds,
  onRetranscribe,
  currentModel,
}: ArabicColumnProps) {
  const [hoveredSegmentId, setHoveredSegmentId] = useState<string | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const activeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeSegmentId && activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeSegmentId]);
  const currentFontLabel =
    FONT_OPTIONS.find(f => f.value === arabicFont)?.label ??
    FONT_OPTIONS[0].label;

  const handleDecrease = () => {
    if (arabicFontSize > FONT_SIZE_MIN) onFontSizeChange(arabicFontSize - 1);
  };

  const handleIncrease = () => {
    if (arabicFontSize < FONT_SIZE_MAX) onFontSizeChange(arabicFontSize + 1);
  };

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        direction: 'rtl',
        minWidth: 0,
        borderRight: '1px solid var(--border)',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '10px 12px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          direction: 'ltr',
        }}
      >
        <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)', flex: 1 }}>
          Arabic Transcript
        </span>

        {/* Font selector */}
        <select
          value={arabicFont}
          onChange={e => onFontChange(e.target.value)}
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '0 8px',
            height: 28,
            fontSize: 12,
            color: 'var(--text)',
            cursor: 'pointer',
          }}
          aria-label="Arabic font"
        >
          {FONT_OPTIONS.map(f => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        {/* Font size controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            onClick={handleDecrease}
            disabled={arabicFontSize <= FONT_SIZE_MIN}
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 4,
              width: 24,
              height: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: arabicFontSize <= FONT_SIZE_MIN ? 'default' : 'pointer',
              color: 'var(--text)',
              fontSize: 14,
              lineHeight: 1,
            }}
            aria-label="Decrease font size"
          >
            -
          </button>
          <span
            style={{ fontSize: 12, color: 'var(--text-secondary)', minWidth: 36, textAlign: 'center' }}
          >
            {arabicFontSize}px
          </span>
          <button
            onClick={handleIncrease}
            disabled={arabicFontSize >= FONT_SIZE_MAX}
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 4,
              width: 24,
              height: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: arabicFontSize >= FONT_SIZE_MAX ? 'default' : 'pointer',
              color: 'var(--text)',
              fontSize: 14,
              lineHeight: 1,
            }}
            aria-label="Increase font size"
          >
            +
          </button>
        </div>
      </div>

      {/* Segments */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {segments.map((segment, index) => {
          const isActive = segment.id === activeSegmentId;
          const isLastStreaming = isStreaming && index === segments.length - 1;
          const isRetranscribing = retranscribingIds?.has(segment.id) ?? false;
          const isHovered = hoveredSegmentId === segment.id;
          const isDropdownOpen = openDropdownId === segment.id;

          return (
            <div
              key={segment.id}
              ref={isActive ? activeRef : undefined}
              onClick={() => {
                if (!isDropdownOpen) onSegmentClick(segment.id);
              }}
              onMouseEnter={() => setHoveredSegmentId(segment.id)}
              onMouseLeave={() => {
                setHoveredSegmentId(null);
                if (openDropdownId === segment.id) setOpenDropdownId(null);
              }}
              style={{
                padding: '10px 14px',
                cursor: 'pointer',
                background: isActive ? 'rgba(255,0,0,0.2)' : 'transparent',
                borderBottom: isRetranscribing
                  ? '1px solid rgba(255,160,0,0.7)'
                  : '1px solid var(--border)',
                outline: isRetranscribing ? '1px solid rgba(255,160,0,0.4)' : 'none',
                outlineOffset: -1,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                transition: 'background 0.15s, border-color 0.15s',
                position: 'relative',
              }}
            >
              {/* Timestamp row (LTR) with retranscribe button */}
              <div
                style={{
                  direction: 'ltr',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    color: 'red',
                    fontVariantNumeric: 'tabular-nums',
                    flex: 1,
                  }}
                >
                  {formatTimestamp(segment.start)}
                </span>

                {/* Edit button — shown on hover */}
                {isHovered && editingId !== segment.id && onSegmentEdit && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingId(segment.id);
                      setEditText(segment.arabicText);
                    }}
                    title="Edit this segment"
                    style={{
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      width: 22,
                      height: 22,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'var(--text-secondary)',
                      padding: 0,
                    }}
                    aria-label="Edit segment"
                  >
                    <Pencil size={12} />
                  </button>
                )}

                {/* Merge with previous — shown on hover if not first segment */}
                {isHovered && onMergeSegments && index > 0 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onMergeSegments(segments[index - 1]!.id, segment.id);
                    }}
                    title="Merge with segment above"
                    style={{
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      width: 22,
                      height: 22,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'var(--text-secondary)',
                      padding: 0,
                    }}
                    aria-label="Merge with segment above"
                  >
                    <Merge size={12} />
                  </button>
                )}

                {/* Retranscribe button — shown on hover or when loading */}
                {onRetranscribe && (isHovered || isRetranscribing) && (
                  <div style={{ position: 'relative' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isRetranscribing) return;
                        setOpenDropdownId(isDropdownOpen ? null : segment.id);
                      }}
                      disabled={isRetranscribing}
                      title="Retranscribe this segment with a different model"
                      style={{
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border)',
                        borderRadius: 4,
                        width: 22,
                        height: 22,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: isRetranscribing ? 'default' : 'pointer',
                        color: isRetranscribing ? 'rgba(255,160,0,0.8)' : 'var(--text-secondary)',
                        padding: 0,
                      }}
                      aria-label="Retranscribe segment"
                    >
                      <RefreshCw
                        size={12}
                        style={isRetranscribing ? { animation: 'spin 1s linear infinite' } : undefined}
                      />
                    </button>

                    {/* Model selection dropdown */}
                    {isDropdownOpen && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          position: 'absolute',
                          top: 26,
                          left: 0,
                          zIndex: 1200,
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border)',
                          borderRadius: 6,
                          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                          minWidth: 160,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            padding: '6px 10px',
                            fontSize: 10,
                            color: 'var(--text-secondary)',
                            borderBottom: '1px solid var(--border)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                          }}
                        >
                          Retranscribe with
                        </div>
                        {WHISPER_MODELS.map((m) => (
                          <button
                            key={m}
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenDropdownId(null);
                              onRetranscribe({
                                segmentId: segment.id,
                                start: segment.start,
                                end: segment.end,
                                model: m,
                              });
                            }}
                            style={{
                              display: 'block',
                              width: '100%',
                              textAlign: 'left',
                              padding: '6px 10px',
                              background: m === currentModel ? 'rgba(255,0,0,0.1)' : 'transparent',
                              border: 'none',
                              color: m === currentModel ? 'red' : 'var(--text)',
                              fontSize: 12,
                              cursor: 'pointer',
                            }}
                          >
                            {m}
                            {m === currentModel && (
                              <span style={{ marginLeft: 6, fontSize: 10, color: 'var(--text-secondary)' }}>
                                current
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Arabic words / edit mode */}
              {editingId === segment.id ? (
                <div style={{ direction: 'rtl' }} onClick={(e) => e.stopPropagation()}>
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    style={{
                      width: '100%',
                      fontFamily: arabicFont,
                      fontSize: arabicFontSize,
                      lineHeight: 1.8,
                      color: 'var(--text)',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--accent)',
                      borderRadius: 4,
                      padding: 8,
                      direction: 'rtl',
                      resize: 'vertical',
                      minHeight: 60,
                      outline: 'none',
                    }}
                    autoFocus
                  />
                  <div style={{ display: 'flex', gap: 4, marginTop: 4, direction: 'ltr' }}>
                    <button
                      onClick={() => {
                        onSegmentEdit?.(segment.id, editText);
                        setEditingId(null);
                      }}
                      style={{
                        background: 'var(--accent)',
                        border: 'none',
                        borderRadius: 4,
                        color: '#fff',
                        padding: '4px 10px',
                        fontSize: 11,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        cursor: 'pointer',
                      }}
                    >
                      <Check size={12} /> Save
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      style={{
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border)',
                        borderRadius: 4,
                        color: 'var(--text-secondary)',
                        padding: '4px 10px',
                        fontSize: 11,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        cursor: 'pointer',
                      }}
                    >
                      <X size={12} /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    fontFamily: arabicFont,
                    fontSize: arabicFontSize,
                    lineHeight: 2,
                    color: 'var(--text)',
                    direction: 'rtl',
                    opacity: isRetranscribing ? 0.5 : 1,
                    transition: 'opacity 0.2s',
                    wordSpacing: '0.1em',
                    ...(isLastStreaming ? { animation: 'pulse 1.5s ease-in-out infinite' } : {}),
                  }}
                >
                  {segment.arabicText}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Keyframe styles */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

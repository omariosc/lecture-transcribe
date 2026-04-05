import { useState, useEffect, useRef } from 'react';
import { Pencil, Check, X } from 'lucide-react';
import type { Segment } from '../types';

function formatTimestamp(seconds: number): string {
  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

interface EnglishColumnProps {
  readonly segments: readonly Segment[];
  readonly activeSegmentId: string | null;
  readonly onSegmentClick: (id: string) => void;
  readonly onSegmentEdit?: (id: string, englishText: string) => void;
  readonly isStreaming: boolean;
}

export function EnglishColumn({
  segments,
  activeSegmentId,
  onSegmentClick,
  onSegmentEdit,
  isStreaming,
}: EnglishColumnProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const activeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeSegmentId && activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeSegmentId]);

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        direction: 'ltr',
        minWidth: 0,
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
        }}
      >
        <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)', flex: 1 }}>
          English Translation
        </span>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          Click a segment to seek
        </span>
      </div>

      {/* Segments */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {segments.map((segment, index) => {
          const isActive = segment.id === activeSegmentId;
          const isPending = isStreaming && index === segments.length - 1 && !segment.englishText;
          const isHovered = hoveredId === segment.id;

          return (
            <div
              key={segment.id}
              ref={isActive ? activeRef : undefined}
              onClick={() => onSegmentClick(segment.id)}
              onMouseEnter={() => setHoveredId(segment.id)}
              onMouseLeave={() => setHoveredId(null)}
              style={{
                padding: '10px 14px',
                cursor: 'pointer',
                background: isActive ? 'rgba(255,0,0,0.2)' : 'transparent',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                transition: 'background 0.15s',
              }}
            >
              {/* Timestamp row with edit button */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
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
                {isHovered && editingId !== segment.id && onSegmentEdit && segment.englishText && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingId(segment.id);
                      setEditText(segment.englishText ?? '');
                    }}
                    title="Edit translation"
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
                    aria-label="Edit translation"
                  >
                    <Pencil size={12} />
                  </button>
                )}
              </div>

              {/* English text / edit mode */}
              {editingId === segment.id ? (
                <div onClick={(e) => e.stopPropagation()}>
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    style={{
                      width: '100%',
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: 'var(--text)',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--accent)',
                      borderRadius: 4,
                      padding: 8,
                      resize: 'vertical',
                      minHeight: 50,
                      outline: 'none',
                      fontFamily: 'inherit',
                    }}
                    autoFocus
                  />
                  <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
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
                    fontSize: 14,
                    lineHeight: 1.6,
                    color: 'var(--text)',
                  }}
                >
                  {isPending ? (
                    <span style={{ color: 'var(--text-secondary)', letterSpacing: 2 }}>
                      <span style={{ animation: 'dotPulse 1.2s ease-in-out infinite 0s' }}>.</span>
                      <span style={{ animation: 'dotPulse 1.2s ease-in-out infinite 0.4s' }}>.</span>
                      <span style={{ animation: 'dotPulse 1.2s ease-in-out infinite 0.8s' }}>.</span>
                    </span>
                  ) : (
                    segment.englishText ?? ''
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes dotPulse {
          0%, 80%, 100% { opacity: 0.2; }
          40% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

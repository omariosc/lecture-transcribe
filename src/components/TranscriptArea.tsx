import type { Segment, WhisperModel } from '../types';
import { ArabicColumn } from './ArabicColumn';
import { EnglishColumn } from './EnglishColumn';

interface RetranscribeParams {
  readonly segmentId: string;
  readonly start: number;
  readonly end: number;
  readonly model: WhisperModel;
}

interface TranscriptAreaProps {
  readonly segments: readonly Segment[];
  readonly activeSegmentId: string | null;
  readonly onSegmentClick: (id: string) => void;
  readonly onArabicEdit?: (id: string, text: string) => void;
  readonly onEnglishEdit?: (id: string, text: string) => void;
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

export function TranscriptArea({
  segments,
  activeSegmentId,
  onSegmentClick,
  onArabicEdit,
  onEnglishEdit,
  onMergeSegments,
  arabicFont,
  arabicFontSize,
  onFontChange,
  onFontSizeChange,
  isStreaming,
  retranscribingIds,
  onRetranscribe,
  currentModel,
}: TranscriptAreaProps) {
  return (
    <div
      style={{
        display: 'flex',
        height: '50vh',
        overflow: 'hidden',
        background: 'var(--bg)',
      }}
    >
      <ArabicColumn
        segments={segments}
        activeSegmentId={activeSegmentId}
        onSegmentClick={onSegmentClick}
        onSegmentEdit={onArabicEdit}
        onMergeSegments={onMergeSegments}
        arabicFont={arabicFont}
        arabicFontSize={arabicFontSize}
        onFontChange={onFontChange}
        onFontSizeChange={onFontSizeChange}
        isStreaming={isStreaming}
        retranscribingIds={retranscribingIds}
        onRetranscribe={onRetranscribe}
        currentModel={currentModel}
      />
      <EnglishColumn
        segments={segments}
        activeSegmentId={activeSegmentId}
        onSegmentClick={onSegmentClick}
        onSegmentEdit={onEnglishEdit}
        isStreaming={isStreaming}
      />
    </div>
  );
}

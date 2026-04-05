import { useState, useEffect, useCallback, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { UploadSection } from './components/UploadSection';
import { ProgressBar } from './components/ProgressBar';
import { TranscriptArea } from './components/TranscriptArea';
import { ExportBar } from './components/ExportBar';
import { PlaybackControls } from './components/PlaybackControls';
import { TimelineEditor } from './components/TimelineEditor';
import { ArabicKeyboard } from './components/ArabicKeyboard';
import { PreferencesPanel } from './components/PreferencesPanel';
import { VideoExportDialog } from './components/VideoExportDialog';
import { usePreferences } from './hooks/usePreferences';
import { useWebSocket } from './hooks/useWebSocket';
import { useTranscript, hasSavedEdits } from './hooks/useTranscript';
import type { WhisperModel } from './types';

export function App() {
  const { preferences, update: updatePrefs, reset: resetPrefs } = usePreferences();
  const ws = useWebSocket();
  const transcript = useTranscript(ws.segments);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [showVideoExport, setShowVideoExport] = useState(false);
  const [audioPath, setAudioPath] = useState<string | null>(null);
  const [currentModel, setCurrentModel] = useState<WhisperModel | undefined>(undefined);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const seekRef = useRef<((time: number) => void) | null>(null);

  // Warn before closing if there's unsaved transcript work
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (transcript.segments.length > 0) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [transcript.segments.length]);

  useEffect(() => {
    if (ws.segments.length > 0) {
      transcript.setAllSegments(ws.segments);
    }
  }, [ws.segments, transcript.setAllSegments]);

  // Auto-highlight segment based on playback time
  const handleTimeUpdate = useCallback((time: number, dur: number) => {
    setCurrentTime(time);
    if (dur > 0) setDuration(dur);
    const activeSegment = transcript.segments.find(
      (s) => time >= s.start && time < s.end
    );
    if (activeSegment) {
      transcript.setActiveSegmentId(activeSegment.id);
    }
  }, [transcript.segments, transcript.setActiveSegmentId]);

  // Seek audio when clicking a segment
  const handleSegmentClick = useCallback((id: string) => {
    transcript.setActiveSegmentId(id);
    const seg = transcript.segments.find((s) => s.id === id);
    if (seg && seekRef.current) {
      seekRef.current(seg.start);
    }
  }, [transcript.segments, transcript.setActiveSegmentId]);

  const handleToggleTheme = () => {
    const next = preferences.theme === 'dark' ? 'light' : 'dark';
    updatePrefs({ theme: next });
  };

  const handleTranscribe = async (params: {
    url?: string;
    file?: File;
    model: WhisperModel;
    language: string;
    translateTo: string;
    addHarakat: boolean;
  }) => {
    // Set loading state immediately so button changes
    ws.setProgressStatus('downloading', 'Preparing audio...');

    let path: string | undefined;

    if (params.url) {
      const res = await fetch('/api/youtube', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: params.url }),
      });
      const data = await res.json() as { audioPath: string };
      path = data.audioPath;
    } else if (params.file) {
      const formData = new FormData();
      formData.append('file', params.file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json() as { audioPath: string };
      path = data.audioPath;
    }

    if (!path) return;
    setAudioPath(path);
    setCurrentModel(params.model);

    ws.startTranscription({
      audioPath: path,
      model: params.model,
      language: params.language,
      translateTo: params.translateTo,
      addHarakat: params.addHarakat,
      preferences,
    });
  };

  const handleRetranscribe = (params: {
    segmentId: string;
    start: number;
    end: number;
    model: WhisperModel;
  }) => {
    if (!audioPath) return;
    ws.retranscribeSegment({
      audioPath,
      segmentId: params.segmentId,
      start: params.start,
      end: params.end,
      model: params.model,
      language: preferences.defaultSourceLang,
      addHarakat: preferences.addHarakat,
      preferences,
    });
  };

  return (
    <div>
      <TopBar
        theme={preferences.theme}
        onToggleTheme={handleToggleTheme}
        onOpenPreferences={() => setShowPreferences(true)}
        onToggleKeyboard={() => setShowKeyboard((v) => !v)}
      />
      <UploadSection
        preferences={preferences}
        status={ws.progress.status}
        onPreferenceChange={updatePrefs}
        onTranscribe={handleTranscribe}
      />
      {/* Restore from browser button */}
      {transcript.segments.length === 0 && hasSavedEdits() && (
        <div style={{ padding: '8px 20px', background: 'var(--bg-panel)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <RotateCcw size={14} style={{ color: 'var(--accent)' }} />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>You have unsaved work from a previous session.</span>
          <button
            onClick={() => transcript.restoreFromBrowser()}
            style={{ background: 'var(--accent)', border: 'none', borderRadius: 4, color: '#fff', padding: '4px 12px', fontSize: 12, cursor: 'pointer' }}
          >
            Restore
          </button>
        </div>
      )}
      {ws.progress.status !== 'idle' && (
        <ProgressBar progress={ws.progress} />
      )}
      {transcript.segments.length > 0 && (
        <>
          <TranscriptArea
            segments={transcript.segments}
            activeSegmentId={transcript.activeSegmentId}
            onSegmentClick={handleSegmentClick}
            onArabicEdit={(id, text) => transcript.updateSegment(id, { arabicText: text })}
            onEnglishEdit={(id, text) => transcript.updateSegment(id, { englishText: text })}
            onMergeSegments={transcript.mergeSegments}
            arabicFont={preferences.arabicFont}
            arabicFontSize={preferences.arabicFontSize}
            onFontChange={(font) => updatePrefs({ arabicFont: font })}
            onFontSizeChange={(size) => updatePrefs({ arabicFontSize: size })}
            isStreaming={ws.progress.status === 'transcribing'}
            retranscribingIds={ws.retranscribingIds}
            onRetranscribe={handleRetranscribe}
            currentModel={currentModel}
          />
          <ExportBar segments={transcript.segments} />
          <PlaybackControls audioPath={audioPath} onTimeUpdate={handleTimeUpdate} seekRef={seekRef} />
          <TimelineEditor
            segments={transcript.segments}
            onGenerateVideo={() => setShowVideoExport(true)}
            currentTime={currentTime}
            duration={duration}
            onSeek={(t) => seekRef.current?.(t)}
            onSplitAtPlayhead={() => {
              const seg = transcript.segments.find(s => currentTime >= s.start && currentTime < s.end);
              if (seg) transcript.splitSegment(seg.id, currentTime);
            }}
            onMergeSegments={transcript.mergeSegments}
            onUndo={transcript.undo}
            canUndo={transcript.canUndo}
          />
        </>
      )}
      {showKeyboard && (
        <ArabicKeyboard
          position={preferences.keyboardPosition}
          onPositionChange={(pos) => updatePrefs({ keyboardPosition: pos })}
          onClose={() => setShowKeyboard(false)}
          onKeyPress={(char) => {
            const el = document.activeElement;
            if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
              const start = el.selectionStart ?? el.value.length;
              const end = el.selectionEnd ?? el.value.length;
              const before = el.value.slice(0, start);
              const after = el.value.slice(end);
              const proto = el instanceof HTMLTextAreaElement
                ? HTMLTextAreaElement.prototype
                : HTMLInputElement.prototype;
              const nativeInputValueSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              nativeInputValueSetter?.call(el, before + char + after);
              el.dispatchEvent(new Event('input', { bubbles: true }));
              setTimeout(() => el.setSelectionRange(start + char.length, start + char.length), 0);
            }
          }}
        />
      )}
      {showPreferences && (
        <PreferencesPanel
          preferences={preferences}
          onUpdate={updatePrefs}
          onReset={resetPrefs}
          onClose={() => setShowPreferences(false)}
        />
      )}
      {showVideoExport && audioPath && (
        <VideoExportDialog
          audioPath={audioPath}
          segments={transcript.segments}
          arabicFont={preferences.arabicFont}
          onClose={() => setShowVideoExport(false)}
        />
      )}
    </div>
  );
}

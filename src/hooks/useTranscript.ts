import { useState, useCallback, useRef, useEffect } from 'react';
import type { Segment } from '../types';

const STORAGE_KEY = 'durus-transcript-edits';

function loadSavedEdits(): readonly Segment[] | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as Segment[];
  } catch {
    return null;
  }
}

function saveEdits(segments: readonly Segment[]): void {
  if (segments.length === 0) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(segments));
}

export function clearSavedEdits(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function hasSavedEdits(): boolean {
  return localStorage.getItem(STORAGE_KEY) !== null;
}

export function useTranscript(initialSegments: readonly Segment[]) {
  const [segments, setSegments] = useState<readonly Segment[]>(initialSegments);
  const [activeSegmentId, setActiveSegmentId] = useState<string | null>(null);
  const historyRef = useRef<readonly Segment[][]>([]);

  // Save to localStorage whenever segments change (debounced)
  useEffect(() => {
    if (segments.length === 0) return;
    const timer = setTimeout(() => saveEdits(segments), 500);
    return () => clearTimeout(timer);
  }, [segments]);

  const pushHistory = useCallback(() => {
    historyRef.current = [...historyRef.current.slice(-20), segments];
  }, [segments]);

  const undo = useCallback(() => {
    const prev = historyRef.current.pop();
    if (prev) setSegments(prev);
  }, []);

  const canUndo = historyRef.current.length > 0;

  const updateSegment = useCallback((id: string, updates: Partial<Segment>) => {
    pushHistory();
    setSegments((prev) => prev.map((s) => s.id === id ? { ...s, ...updates } : s));
  }, [pushHistory]);

  const setAllSegments = useCallback((segs: readonly Segment[]) => {
    setSegments(segs);
  }, []);

  const restoreFromBrowser = useCallback(() => {
    const saved = loadSavedEdits();
    if (saved) setSegments(saved);
    return saved !== null;
  }, []);

  const splitSegment = useCallback((segmentId: string, atTime: number) => {
    pushHistory();
    setSegments((prev) => {
      const idx = prev.findIndex((s) => s.id === segmentId);
      if (idx === -1) return prev;
      const seg = prev[idx]!;
      if (atTime <= seg.start || atTime >= seg.end) return prev;

      const arabicWords = seg.arabicText.split(' ');
      const segDuration = seg.end - seg.start;
      const splitRatio = (atTime - seg.start) / segDuration;
      const splitWordIdx = Math.round(arabicWords.length * splitRatio);

      const arabicBefore = arabicWords.slice(0, splitWordIdx).join(' ');
      const arabicAfter = arabicWords.slice(splitWordIdx).join(' ');

      let englishBefore: string | null = null;
      let englishAfter: string | null = null;
      if (seg.englishText) {
        const englishWords = seg.englishText.split(' ');
        const splitEnIdx = Math.round(englishWords.length * splitRatio);
        englishBefore = englishWords.slice(0, splitEnIdx).join(' ');
        englishAfter = englishWords.slice(splitEnIdx).join(' ');
      }

      const seg1: Segment = {
        ...seg,
        end: atTime,
        arabicText: arabicBefore || seg.arabicText,
        englishText: englishBefore,
        words: seg.words.filter((w) => w.end <= atTime),
      };
      const seg2: Segment = {
        ...seg,
        id: crypto.randomUUID(),
        start: atTime,
        arabicText: arabicAfter || seg.arabicText,
        englishText: englishAfter,
        words: seg.words.filter((w) => w.start >= atTime),
      };

      return [...prev.slice(0, idx), seg1, seg2, ...prev.slice(idx + 1)];
    });
  }, [pushHistory]);

  const mergeSegments = useCallback((id1: string, id2: string) => {
    pushHistory();
    setSegments((prev) => {
      const idx1 = prev.findIndex((s) => s.id === id1);
      const idx2 = prev.findIndex((s) => s.id === id2);
      if (idx1 === -1 || idx2 === -1) return prev;
      const first = idx1 < idx2 ? prev[idx1]! : prev[idx2]!;
      const second = idx1 < idx2 ? prev[idx2]! : prev[idx1]!;
      const merged: Segment = {
        id: first.id,
        start: first.start,
        end: second.end,
        arabicText: `${first.arabicText} ${second.arabicText}`,
        englishText: first.englishText && second.englishText
          ? `${first.englishText} ${second.englishText}`
          : first.englishText ?? second.englishText,
        words: [...first.words, ...second.words],
        quranRef: first.quranRef,
        quranConfident: first.quranConfident,
      };
      const minIdx = Math.min(idx1, idx2);
      const maxIdx = Math.max(idx1, idx2);
      return [...prev.slice(0, minIdx), merged, ...prev.slice(minIdx + 1, maxIdx), ...prev.slice(maxIdx + 1)];
    });
  }, [pushHistory]);

  const deleteSegment = useCallback((id: string) => {
    pushHistory();
    setSegments((prev) => prev.filter((s) => s.id !== id));
  }, [pushHistory]);

  return {
    segments, activeSegmentId, setActiveSegmentId,
    updateSegment, setAllSegments,
    splitSegment, mergeSegments, deleteSegment,
    restoreFromBrowser,
    undo, canUndo,
  } as const;
}

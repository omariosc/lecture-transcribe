import { useCallback, useEffect, useRef, useState } from 'react';
import type { Segment, TranscriptionProgress, UserPreferences, WhisperModel } from '../types';

interface TranscribeParams {
  readonly audioPath: string;
  readonly model: WhisperModel;
  readonly language: string;
  readonly translateTo: string;
  readonly addHarakat: boolean;
  readonly preferences: UserPreferences;
}

interface RetranscribeSegmentParams {
  readonly audioPath: string;
  readonly segmentId: string;
  readonly start: number;
  readonly end: number;
  readonly model: WhisperModel;
  readonly language: string;
  readonly addHarakat: boolean;
  readonly preferences: UserPreferences;
}

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [segments, setSegments] = useState<readonly Segment[]>([]);
  const [progress, setProgress] = useState<TranscriptionProgress>({
    status: 'idle', percent: 0, estimatedRemaining: null, message: '',
  });
  const [retranscribingIds, setRetranscribingIds] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    const ws = new WebSocket(`ws://${window.location.hostname}:3001/ws`);
    wsRef.current = ws;
    ws.onopen = () => setIsConnected(true);
    ws.onclose = () => setIsConnected(false);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data as string) as Record<string, unknown>;
      switch (data['type']) {
        case 'segment':
          setSegments((prev) => [...prev, data['segment'] as Segment]);
          break;
        case 'progress':
          setProgress((prev) => ({ ...prev, percent: data['percent'] as number, status: (data['status'] as TranscriptionProgress['status']) ?? prev.status }));
          break;
        case 'status':
          setProgress((prev) => ({ ...prev, status: data['status'] as TranscriptionProgress['status'], message: data['message'] as string }));
          break;
        case 'cleaned':
          setSegments(data['segments'] as Segment[]);
          break;
        case 'translated':
          setSegments(data['segments'] as Segment[]);
          break;
        case 'complete':
          setSegments(data['segments'] as Segment[]);
          setProgress({ status: 'complete', percent: 100, estimatedRemaining: null, message: 'Complete' });
          break;
        case 'retranscribe-status': {
          const segId = data['segmentId'] as string;
          const retStatus = data['status'] as string;
          if (retStatus === 'extracting' || retStatus === 'transcribing') {
            setRetranscribingIds((prev) => new Set([...prev, segId]));
          }
          break;
        }
        case 'retranscribed': {
          const segId = data['segmentId'] as string;
          const newSegments = data['segments'] as Segment[];
          setSegments((prev) => {
            const idx = prev.findIndex((s) => s.id === segId);
            if (idx === -1) return prev;
            return [
              ...prev.slice(0, idx),
              ...newSegments,
              ...prev.slice(idx + 1),
            ];
          });
          setRetranscribingIds((prev) => {
            const next = new Set(prev);
            next.delete(segId);
            return next;
          });
          break;
        }
        case 'error':
          setProgress((prev) => ({ ...prev, status: 'error', message: data['message'] as string }));
          break;
      }
    };

    return () => ws.close();
  }, []);

  const setProgressStatus = useCallback((status: TranscriptionProgress['status'], message: string) => {
    setProgress({ status, percent: 0, estimatedRemaining: null, message });
  }, []);

  const startTranscription = useCallback((params: TranscribeParams) => {
    setSegments([]);
    setProgress({ status: 'downloading', percent: 0, estimatedRemaining: null, message: 'Starting...' });
    wsRef.current?.send(JSON.stringify({ type: 'transcribe', ...params }));
  }, []);

  const retranscribeSegment = useCallback((params: RetranscribeSegmentParams) => {
    wsRef.current?.send(JSON.stringify({ type: 'retranscribe-segment', ...params }));
  }, []);

  return { isConnected, startTranscription, retranscribeSegment, setProgressStatus, segments, progress, retranscribingIds } as const;
}

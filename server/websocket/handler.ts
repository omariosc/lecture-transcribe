import { WebSocketServer, WebSocket } from 'ws';
import type { IncomingMessage } from 'http';
import type { Server } from 'http';
import { spawn } from 'child_process';
import { randomUUID } from 'crypto';
import { tmpdir } from 'os';
import { join } from 'path';
import type { Segment, UserPreferences, WhisperModel } from '../../src/types';
import { runWhisper } from '../services/whisper';
import {
  callClaude,
  buildCleanupPrompt,
  buildTranslationPrompt,
  parseClaudeCleanupResponse,
  parseClaudeTranslationResponse,
  needsIntermediateEnglish,
  type QuranMatch,
} from '../services/claude';
import { lookupRange } from '../services/quran-lookup';
import { getCachedTranscript, saveCachedTranscript } from '../services/transcript-cache';

// ---------------------------------------------------------------------------
// Message types received from the client
// ---------------------------------------------------------------------------

interface TranscribeMessage {
  type: 'transcribe';
  audioPath: string;
  model: string;
  language: string;
  translateTo: string;
  addHarakat: boolean;
  preferences: UserPreferences;
}

interface RetranscribeMessage {
  readonly type: 'retranscribe-segment';
  readonly audioPath: string;
  readonly segmentId: string;
  readonly start: number;
  readonly end: number;
  readonly model: WhisperModel;
  readonly language: string;
  readonly addHarakat: boolean;
  readonly preferences: UserPreferences;
}

type ClientMessage = TranscribeMessage | RetranscribeMessage;

// ---------------------------------------------------------------------------
// Helpers: send typed messages to a WebSocket
// ---------------------------------------------------------------------------

function send(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

// ---------------------------------------------------------------------------
// Transcription pipeline
// ---------------------------------------------------------------------------

async function runTranscriptionPipeline(
  ws: WebSocket,
  msg: TranscribeMessage,
): Promise<void> {
  const { audioPath, model, language, translateTo, addHarakat, preferences } = msg;

  // ── Check transcript cache ────────────────────────────────────────────────

  const cached = getCachedTranscript(audioPath, model);
  let cleanedSegments: Segment[];

  if (cached) {
    send(ws, { type: 'status', status: 'transcribing', message: 'Loading from cache...' });
    for (const seg of cached.segments) {
      send(ws, { type: 'segment', segment: seg });
    }
    if (cached.hasTranslation || translateTo === 'none') {
      send(ws, { type: 'progress', percent: 100, status: 'complete' });
      send(ws, { type: 'status', status: 'complete', message: 'Loaded from cache' });
      send(ws, { type: 'complete', segments: cached.segments });
      return;
    }
    // Cached Arabic but no translation yet — skip to translation
    cleanedSegments = [...cached.segments];
    send(ws, { type: 'cleaned', segments: cleanedSegments });
    send(ws, { type: 'progress', percent: 65, status: 'cleaning' });
  } else {
    // ── Phase 1: Whisper transcription ──────────────────────────────────────

    send(ws, { type: 'status', status: 'transcribing', message: 'Starting transcription…' });
    send(ws, { type: 'progress', percent: 0, status: 'transcribing' });

    const segments: Segment[] = await new Promise((resolve, reject) => {
      const collected: Segment[] = [];

      const handle = runWhisper(audioPath, model as import('../../src/types').WhisperModel, language, {
        onSegment(segment) {
          collected.push(segment);
          send(ws, { type: 'segment', segment });
        },
        onProgress(percent) {
          send(ws, { type: 'progress', percent: Math.round(percent * 0.5), status: 'transcribing' });
        },
        onError(err) {
          reject(err);
        },
        onComplete() {
          resolve(collected);
        },
      });

      ws.on('close', () => handle.cancel());
    });

    // ── Phase 2: Claude cleanup ────────────────────────────────────────────

    send(ws, { type: 'status', status: 'cleaning', message: 'Cleaning up transcription…' });
    send(ws, { type: 'progress', percent: 50, status: 'cleaning' });

    const cleanupPrompt = buildCleanupPrompt(segments, addHarakat);
    const cleanupResponse = await callClaude(cleanupPrompt);
    const cleanupResults = parseClaudeCleanupResponse(cleanupResponse);

    cleanedSegments = segments.map((seg) => {
      const result = cleanupResults.find((r) => r.id === seg.id);
      if (!result) return seg;
      return {
        ...seg,
        arabicText: result.arabicText,
        quranRef: result.quranRef,
        quranConfident: result.quranConfident,
      };
    });

    send(ws, { type: 'cleaned', segments: cleanedSegments });
    send(ws, { type: 'progress', percent: 65, status: 'cleaning' });

    // Cache the cleaned Arabic transcript (no translation yet)
    saveCachedTranscript(audioPath, model, cleanedSegments, false);
  }

  // ── Phase 3: Quran lookup for identified ayat ──────────────────────────────

  const quranMatches: QuranMatch[] = [];

  for (const seg of cleanedSegments) {
    if (seg.quranRef && seg.quranConfident) {
      const { surah, ayahStart, ayahEnd } = seg.quranRef;
      const results = lookupRange(surah, ayahStart, ayahEnd);
      if (results.length > 0) {
        const combinedEnglish = results.map((r) => r.english).join(' ');
        quranMatches.push({
          segmentId: seg.id,
          surah,
          ayahStart,
          ayahEnd,
          english: combinedEnglish,
        });
      }
    }
  }

  // ── Phase 4: Translation ───────────────────────────────────────────────────

  if (translateTo === 'none') {
    send(ws, { type: 'progress', percent: 100, status: 'complete' });
    send(ws, { type: 'status', status: 'complete', message: 'Done' });
    send(ws, { type: 'complete', segments: cleanedSegments });
    return;
  }

  send(ws, { type: 'status', status: 'translating', message: 'Translating…' });
  send(ws, { type: 'progress', percent: 70, status: 'translating' });

  let translatedSegments: Segment[];

  if (needsIntermediateEnglish(translateTo)) {
    // Tier 3: Arabic → English first, then English → target language

    // Step A: Arabic → English
    const englishPrompt = buildTranslationPrompt(cleanedSegments, 'en', preferences, quranMatches);
    const englishResponse = await callClaude(englishPrompt);
    const englishResults = parseClaudeTranslationResponse(englishResponse);

    const intermediateSegments: Segment[] = cleanedSegments.map((seg) => {
      const result = englishResults.find((r) => r.id === seg.id);
      return result ? { ...seg, englishText: result.englishText } : seg;
    });

    send(ws, { type: 'progress', percent: 82, status: 'translating' });

    // Step B: English → target language (pass English text as arabicText for the prompt)
    const tier3Segments: Segment[] = intermediateSegments.map((seg) => ({
      ...seg,
      arabicText: seg.englishText ?? seg.arabicText,
    }));

    const tier3Prompt = buildTranslationPrompt(tier3Segments, translateTo, preferences, []);
    const tier3Response = await callClaude(tier3Prompt);
    const tier3Results = parseClaudeTranslationResponse(tier3Response);

    translatedSegments = cleanedSegments.map((seg) => {
      const result = tier3Results.find((r) => r.id === seg.id);
      return result ? { ...seg, englishText: result.englishText } : seg;
    });
  } else {
    // Standard: Arabic → target language directly
    const translationPrompt = buildTranslationPrompt(
      cleanedSegments,
      translateTo,
      preferences,
      quranMatches,
    );
    const translationResponse = await callClaude(translationPrompt);
    const translationResults = parseClaudeTranslationResponse(translationResponse);

    translatedSegments = cleanedSegments.map((seg) => {
      const result = translationResults.find((r) => r.id === seg.id);
      return result ? { ...seg, englishText: result.englishText } : seg;
    });
  }

  send(ws, { type: 'translated', segments: translatedSegments });

  // ── Complete ───────────────────────────────────────────────────────────────

  // Cache with translation
  saveCachedTranscript(audioPath, model, translatedSegments, true);

  send(ws, { type: 'progress', percent: 100, status: 'complete' });
  send(ws, { type: 'status', status: 'complete', message: 'Done' });
  send(ws, { type: 'complete', segments: translatedSegments });
}

// ---------------------------------------------------------------------------
// Retranscription helpers
// ---------------------------------------------------------------------------

function adjustTimestamps(segment: Segment, offset: number): Segment {
  return {
    ...segment,
    start: segment.start + offset,
    end: segment.end + offset,
    words: segment.words.map((w) => ({
      ...w,
      start: w.start + offset,
      end: w.end + offset,
    })),
  };
}

function extractAudioClip(
  audioPath: string,
  start: number,
  end: number,
  clipPath: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', [
      '-i', audioPath,
      '-ss', String(start),
      '-to', String(end),
      '-ar', '16000',
      '-ac', '1',
      '-y',
      clipPath,
    ]);

    proc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`ffmpeg exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to spawn ffmpeg: ${err.message}`));
    });
  });
}

async function runRetranscribePipeline(
  ws: WebSocket,
  msg: RetranscribeMessage,
): Promise<void> {
  const { audioPath, segmentId, start, end, model, language } = msg;

  send(ws, { type: 'retranscribe-status', segmentId, status: 'extracting' });

  const clipPath = join(tmpdir(), `durus-clip-${randomUUID()}.wav`);

  await extractAudioClip(audioPath, start, end, clipPath);

  send(ws, { type: 'retranscribe-status', segmentId, status: 'transcribing' });

  const segments: Segment[] = await new Promise((resolve, reject) => {
    const collected: Segment[] = [];

    const handle = runWhisper(clipPath, model, language, {
      onSegment(segment) {
        collected.push(segment);
      },
      onProgress(_percent) {
        // Progress for individual segment retranscription is not surfaced separately
      },
      onError(err) {
        reject(err);
      },
      onComplete() {
        resolve(collected);
      },
    });

    ws.on('close', () => handle.cancel());
  });

  const adjustedSegments = segments.map((seg) => adjustTimestamps(seg, start));

  send(ws, { type: 'retranscribed', segmentId, segments: adjustedSegments });
}

// ---------------------------------------------------------------------------
// WebSocket setup
// ---------------------------------------------------------------------------

export function setupWebSocket(server: Server): void {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket, _req: IncomingMessage) => {
    ws.on('message', (raw) => {
      let msg: ClientMessage;

      try {
        msg = JSON.parse(raw.toString()) as ClientMessage;
      } catch {
        send(ws, { type: 'error', message: 'Invalid JSON message' });
        return;
      }

      if (msg.type === 'transcribe') {
        runTranscriptionPipeline(ws, msg).catch((err: unknown) => {
          const message = err instanceof Error ? err.message : String(err);
          send(ws, { type: 'error', message });
        });
      } else if (msg.type === 'retranscribe-segment') {
        runRetranscribePipeline(ws, msg).catch((err: unknown) => {
          const message = err instanceof Error ? err.message : String(err);
          send(ws, { type: 'error', message });
        });
      } else {
        send(ws, { type: 'error', message: `Unknown message type: ${(msg as unknown as Record<string, unknown>)['type']}` });
      }
    });
  });
}

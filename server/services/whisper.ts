import { spawn } from 'child_process';
import { randomUUID } from 'crypto';
import type { Segment, WhisperModel } from '../../src/types';

export function buildWhisperScript(
  audioPath: string,
  model: WhisperModel,
  language: string,
): string {
  const languageLine =
    language === 'auto'
      ? 'result = model.transcribe(audio_path, word_timestamps=True, fp16=False)'
      : `result = model.transcribe(audio_path, word_timestamps=True, fp16=False, language="${language}")`;

  return `
import whisper
import json
import sys

model = whisper.load_model("${model}")
audio_path = "${audioPath}"

${languageLine}

segments = result["segments"]
total = len(segments)

for i, seg in enumerate(segments):
    words = []
    for w in seg.get("words", []):
        words.append({"word": w["word"].strip(), "start": w["start"], "end": w["end"]})
    data = {
        "id": seg["id"],
        "start": seg["start"],
        "end": seg["end"],
        "text": seg["text"].strip(),
        "words": words,
    }
    print("SEGMENT:" + json.dumps(data, ensure_ascii=False), flush=True)
    progress = int(((i + 1) / total) * 100) if total > 0 else 100
    print("PROGRESS:" + str(progress), flush=True)

print("DONE", flush=True)
`.trimStart();
}

interface RawWord {
  word: string;
  start: number;
  end: number;
}

interface RawSegment {
  id: number | string;
  start: number;
  end: number;
  text: string;
  words: RawWord[];
}

export function parseWhisperOutput(line: string): Segment | null {
  if (!line.startsWith('SEGMENT:')) return null;

  try {
    const json = line.slice('SEGMENT:'.length);
    const raw: RawSegment = JSON.parse(json);

    const words = (raw.words ?? []).map((w) => ({
      text: w.word,
      start: w.start,
      end: w.end,
    }));

    const segment: Segment = {
      id: String(raw.id),
      start: raw.start,
      end: raw.end,
      arabicText: raw.text,
      englishText: null,
      words,
      quranRef: null,
      quranConfident: false,
    };

    return segment;
  } catch {
    return null;
  }
}

export function parseProgress(line: string): number | null {
  if (!line.startsWith('PROGRESS:')) return null;
  const value = Number(line.slice('PROGRESS:'.length));
  return isNaN(value) ? null : value;
}

export interface WhisperCallbacks {
  onSegment: (segment: Segment) => void;
  onProgress: (percent: number) => void;
  onError: (err: Error) => void;
  onComplete: () => void;
}

export interface WhisperHandle {
  cancel: () => void;
}

export function runWhisper(
  audioPath: string,
  model: WhisperModel,
  language: string,
  callbacks: WhisperCallbacks,
): WhisperHandle {
  const script = buildWhisperScript(audioPath, model, language);
  const proc = spawn('python3.12', ['-c', script]);

  let buffer = '';

  const processLine = (line: string) => {
    const segment = parseWhisperOutput(line);
    if (segment) {
      callbacks.onSegment(segment);
      return;
    }
    const progress = parseProgress(line);
    if (progress !== null) {
      callbacks.onProgress(progress);
      return;
    }
    if (line === 'DONE') {
      callbacks.onComplete();
    }
  };

  proc.stdout.on('data', (data: Buffer) => {
    buffer += data.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed) processLine(trimmed);
    }
  });

  proc.stderr.on('data', (data: Buffer) => {
    // Whisper logs progress to stderr — ignore non-fatal messages
    const msg = data.toString().trim();
    if (msg) {
      // Only surface genuine errors after the process exits
    }
  });

  proc.on('close', (code) => {
    // Flush any remaining buffered output
    if (buffer.trim()) processLine(buffer.trim());
    if (code !== 0 && code !== null) {
      callbacks.onError(new Error(`python3.12 exited with code ${code}`));
    }
  });

  proc.on('error', (err) => {
    callbacks.onError(new Error(`Failed to spawn python3.12: ${err.message}`));
  });

  return {
    cancel: () => {
      proc.kill('SIGTERM');
    },
  };
}

import { describe, it, expect } from 'vitest';
import { buildWhisperScript, parseWhisperOutput, parseProgress } from '../server/services/whisper';

describe('buildWhisperScript', () => {
  it('generates python script for given audio path and model', () => {
    const script = buildWhisperScript('/tmp/audio.wav', 'large-v3', 'ar');
    expect(script).toContain('import whisper');
    expect(script).toContain('large-v3');
    expect(script).toContain('/tmp/audio.wav');
    expect(script).toContain('word_timestamps=True');
    expect(script).toContain('language="ar"');
  });

  it('omits language param when set to auto', () => {
    const script = buildWhisperScript('/tmp/audio.wav', 'large-v3', 'auto');
    expect(script).not.toContain('language=');
  });
});

describe('parseWhisperOutput', () => {
  it('parses a SEGMENT JSON line into a Segment', () => {
    const line = 'SEGMENT:' + JSON.stringify({
      id: 0, start: 0.0, end: 2.5,
      text: 'بسم الله الرحمن الرحيم',
      words: [
        { word: 'بسم', start: 0.0, end: 0.3 },
        { word: 'الله', start: 0.3, end: 0.6 },
        { word: 'الرحمن', start: 0.6, end: 1.0 },
        { word: 'الرحيم', start: 1.0, end: 2.5 },
      ],
    });
    const segment = parseWhisperOutput(line);
    expect(segment).not.toBeNull();
    expect(segment!.arabicText).toBe('بسم الله الرحمن الرحيم');
    expect(segment!.words).toHaveLength(4);
    expect(segment!.start).toBe(0.0);
    expect(segment!.end).toBe(2.5);
    expect(segment!.englishText).toBeNull();
    expect(segment!.quranRef).toBeNull();
  });

  it('returns null for non-segment lines', () => {
    expect(parseWhisperOutput('Loading model...')).toBeNull();
    expect(parseWhisperOutput('PROGRESS:45')).toBeNull();
  });
});

describe('parseProgress', () => {
  it('parses PROGRESS lines', () => {
    expect(parseProgress('PROGRESS:67')).toBe(67);
    expect(parseProgress('PROGRESS:100')).toBe(100);
  });

  it('returns null for non-progress lines', () => {
    expect(parseProgress('Loading model...')).toBeNull();
    expect(parseProgress('SEGMENT:{}')).toBeNull();
  });
});

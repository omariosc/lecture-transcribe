import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Segment } from '../src/types';

// ---------------------------------------------------------------------------
// adjustTimestamps — extracted logic mirrored here for unit testing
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

// ---------------------------------------------------------------------------
// buildFfmpegArgs — mirrors the args built in handler.ts
// ---------------------------------------------------------------------------

function buildFfmpegArgs(
  audioPath: string,
  start: number,
  end: number,
  clipPath: string,
): string[] {
  return [
    '-i', audioPath,
    '-ss', String(start),
    '-to', String(end),
    '-ar', '16000',
    '-ac', '1',
    '-y',
    clipPath,
  ];
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('buildFfmpegArgs', () => {
  it('forms the correct ffmpeg clip extraction command', () => {
    const args = buildFfmpegArgs('/audio/lecture.mp3', 10.0, 15.0, '/tmp/clip.wav');

    expect(args[0]).toBe('-i');
    expect(args[1]).toBe('/audio/lecture.mp3');
    expect(args[2]).toBe('-ss');
    expect(args[3]).toBe('10');
    expect(args[4]).toBe('-to');
    expect(args[5]).toBe('15');
    expect(args[6]).toBe('-ar');
    expect(args[7]).toBe('16000');
    expect(args[8]).toBe('-ac');
    expect(args[9]).toBe('1');
    expect(args[10]).toBe('-y');
    expect(args[11]).toBe('/tmp/clip.wav');
  });

  it('converts fractional timestamps to strings', () => {
    const args = buildFfmpegArgs('/audio/lecture.mp3', 10.5, 15.75, '/tmp/clip.wav');
    expect(args[3]).toBe('10.5');
    expect(args[5]).toBe('15.75');
  });
});

describe('adjustTimestamps', () => {
  const baseSegment: Segment = {
    id: '0',
    start: 0.0,
    end: 5.0,
    arabicText: 'بسم الله الرحمن الرحيم',
    englishText: null,
    quranRef: null,
    quranConfident: false,
    words: [
      { text: 'بسم', start: 0.0, end: 0.5 },
      { text: 'الله', start: 0.5, end: 1.0 },
      { text: 'الرحمن', start: 1.0, end: 2.0 },
      { text: 'الرحيم', start: 2.0, end: 5.0 },
    ],
  };

  it('adds the offset to segment start and end', () => {
    const adjusted = adjustTimestamps(baseSegment, 10.0);
    expect(adjusted.start).toBe(10.0);
    expect(adjusted.end).toBe(15.0);
  });

  it('adds the offset to each word start and end', () => {
    const adjusted = adjustTimestamps(baseSegment, 10.0);
    expect(adjusted.words[0].start).toBe(10.0);
    expect(adjusted.words[0].end).toBe(10.5);
    expect(adjusted.words[1].start).toBe(10.5);
    expect(adjusted.words[1].end).toBe(11.0);
    expect(adjusted.words[2].start).toBe(11.0);
    expect(adjusted.words[2].end).toBe(12.0);
    expect(adjusted.words[3].start).toBe(12.0);
    expect(adjusted.words[3].end).toBe(15.0);
  });

  it('preserves all other segment fields unchanged', () => {
    const adjusted = adjustTimestamps(baseSegment, 10.0);
    expect(adjusted.id).toBe(baseSegment.id);
    expect(adjusted.arabicText).toBe(baseSegment.arabicText);
    expect(adjusted.englishText).toBeNull();
    expect(adjusted.quranRef).toBeNull();
    expect(adjusted.quranConfident).toBe(false);
    expect(adjusted.words).toHaveLength(4);
  });

  it('handles a zero offset (no change)', () => {
    const adjusted = adjustTimestamps(baseSegment, 0);
    expect(adjusted.start).toBe(baseSegment.start);
    expect(adjusted.end).toBe(baseSegment.end);
    expect(adjusted.words[0].start).toBe(baseSegment.words[0].start);
  });

  it('handles segments with no words', () => {
    const noWords: Segment = { ...baseSegment, words: [] };
    const adjusted = adjustTimestamps(noWords, 5.0);
    expect(adjusted.start).toBe(5.0);
    expect(adjusted.end).toBe(10.0);
    expect(adjusted.words).toHaveLength(0);
  });

  it('does not mutate the original segment', () => {
    adjustTimestamps(baseSegment, 10.0);
    expect(baseSegment.start).toBe(0.0);
    expect(baseSegment.end).toBe(5.0);
    expect(baseSegment.words[0].start).toBe(0.0);
  });
});

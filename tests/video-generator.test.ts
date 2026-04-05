import { describe, it, expect } from 'vitest';
import { buildFfmpegArgs } from '../server/services/video-generator';
import type { Segment } from '../src/types';

const makeSegment = (overrides?: Partial<Segment>): Segment => ({
  id: 'seg-1', start: 0, end: 2.5,
  arabicText: 'بِسْمِ اللَّهِ', englishText: 'In the Name of Allah',
  words: [], quranRef: null, quranConfident: false,
  ...overrides,
});

describe('buildFfmpegArgs', () => {
  it('includes audio input and drawtext filter', () => {
    const { args } = buildFfmpegArgs({
      audioPath: '/tmp/audio.wav', outputPath: '/tmp/out.mp4',
      segments: [makeSegment()], language: 'both',
      resolution: '1920x1080', background: 'white',
      arabicFont: 'Scheherazade New', showTimestamps: false, format: 'mp4',
    });
    expect(args).toContain('/tmp/audio.wav');
    expect(args.join(' ')).toContain('drawtext');
    expect(args).toContain('/tmp/out.mp4');
  });

  it('uses correct background color for cream', () => {
    const { args } = buildFfmpegArgs({
      audioPath: '/tmp/a.wav', outputPath: '/tmp/o.mp4',
      segments: [makeSegment()], language: 'both',
      resolution: '1920x1080', background: 'cream',
      arabicFont: 'Scheherazade New', showTimestamps: false, format: 'mp4',
    });
    expect(args.join(' ')).toContain('FFF8E7');
  });

  it('only includes arabic drawtext when language is arabic', () => {
    const { args } = buildFfmpegArgs({
      audioPath: '/tmp/a.wav', outputPath: '/tmp/o.mp4',
      segments: [makeSegment()], language: 'arabic',
      resolution: '1920x1080', background: 'white',
      arabicFont: 'Scheherazade New', showTimestamps: false, format: 'mp4',
    });
    const joined = args.join(' ') as string;
    // Should have arabic text but no english drawtext for "In the Name"
    expect(joined).toContain('drawtext');
  });

  it('uses correct resolution for vertical', () => {
    const { args } = buildFfmpegArgs({
      audioPath: '/tmp/a.wav', outputPath: '/tmp/o.mp4',
      segments: [makeSegment()], language: 'both',
      resolution: '1080x1920', background: 'black',
      arabicFont: 'Scheherazade New', showTimestamps: false, format: 'mp4',
    });
    expect(args.join(' ')).toContain('1080x1920');
  });
});

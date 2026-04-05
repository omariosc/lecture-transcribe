import { describe, it, expect } from 'vitest';
import {
  buildCleanupPrompt,
  buildTranslationPrompt,
  parseClaudeCleanupResponse,
  parseClaudeTranslationResponse,
  needsIntermediateEnglish,
} from '../server/services/claude';
import type { Segment } from '../src/types';
import { DEFAULT_PREFERENCES } from '../src/lib/preferences';

const makeSegment = (overrides?: Partial<Segment>): Segment => ({
  id: 'seg-1',
  start: 0,
  end: 2.5,
  arabicText: 'بسم الله الرحمن الرحيم',
  englishText: null,
  words: [{ text: 'بسم', start: 0, end: 0.3 }],
  quranRef: null,
  quranConfident: false,
  ...overrides,
});

describe('buildCleanupPrompt', () => {
  it('includes segment text and honorific instructions', () => {
    const prompt = buildCleanupPrompt([makeSegment()], true);
    expect(prompt).toContain('بسم الله الرحمن الرحيم');
    expect(prompt).toContain('tashkīl');
    expect(prompt).toContain('ﷺ');
  });

  it('omits harakat instructions when disabled', () => {
    const prompt = buildCleanupPrompt([makeSegment()], false);
    expect(prompt).not.toContain('Add full tashkīl');
  });
});

describe('buildTranslationPrompt', () => {
  it('includes user preferences', () => {
    const prompt = buildTranslationPrompt([makeSegment()], 'en', DEFAULT_PREFERENCES, []);
    expect(prompt).toContain('English');
    expect(prompt).toContain('diacritics');
    expect(prompt).toContain('ﷺ');
  });

  it('includes Muhsin Khan ayat when provided', () => {
    const quranMatches = [{ segmentId: 'seg-1', surah: 1, ayahStart: 1, ayahEnd: 1, english: 'In the Name of Allah' }];
    const prompt = buildTranslationPrompt([makeSegment()], 'en', DEFAULT_PREFERENCES, quranMatches);
    expect(prompt).toContain('Muhsin Khan');
    expect(prompt).toContain('In the Name of Allah');
  });
});

describe('parseClaudeCleanupResponse', () => {
  it('parses JSON response', () => {
    const response = JSON.stringify({
      segments: [{ id: 'seg-1', arabicText: 'بِسْمِ اللَّهِ', quranRef: { surah: 1, ayahStart: 1, ayahEnd: 1 }, quranConfident: true }],
    });
    const result = parseClaudeCleanupResponse(response);
    expect(result).toHaveLength(1);
    expect(result[0]!.quranConfident).toBe(true);
  });

  it('returns empty array for invalid response', () => {
    expect(parseClaudeCleanupResponse('garbage')).toEqual([]);
  });
});

describe('parseClaudeTranslationResponse', () => {
  it('parses JSON response', () => {
    const response = JSON.stringify({
      segments: [{ id: 'seg-1', englishText: 'In the Name of Allah' }],
    });
    const result = parseClaudeTranslationResponse(response);
    expect(result).toHaveLength(1);
    expect(result[0]!.englishText).toContain('Allah');
  });
});

describe('needsIntermediateEnglish', () => {
  it('returns true for Somali and Swahili', () => {
    expect(needsIntermediateEnglish('so')).toBe(true);
    expect(needsIntermediateEnglish('sw')).toBe(true);
  });

  it('returns false for tier 1/2 languages', () => {
    expect(needsIntermediateEnglish('en')).toBe(false);
    expect(needsIntermediateEnglish('fr')).toBe(false);
    expect(needsIntermediateEnglish('tr')).toBe(false);
  });
});

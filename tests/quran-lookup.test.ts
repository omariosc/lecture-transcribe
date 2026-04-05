import { describe, it, expect } from 'vitest';
import { lookupAyah, lookupRange } from '../server/services/quran-lookup';

describe('lookupAyah', () => {
  it('returns Muhsin Khan translation for Al-Fatiha 1:1', () => {
    const result = lookupAyah(1, 1);
    expect(result).not.toBeNull();
    expect(result!.arabic).toBeTruthy();
    expect(result!.english).toBeTruthy();
  });

  it('returns null for invalid surah', () => {
    expect(lookupAyah(0, 1)).toBeNull();
    expect(lookupAyah(115, 1)).toBeNull();
  });

  it('returns null for invalid ayah', () => {
    expect(lookupAyah(1, 0)).toBeNull();
    expect(lookupAyah(1, 999)).toBeNull();
  });
});

describe('lookupRange', () => {
  it('returns multiple ayat for a range', () => {
    const results = lookupRange(1, 1, 3);
    expect(results).toHaveLength(3);
  });

  it('returns empty array for invalid range', () => {
    expect(lookupRange(1, 5, 3)).toEqual([]);
  });
});

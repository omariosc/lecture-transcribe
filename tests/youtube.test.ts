import { describe, it, expect } from 'vitest';
import { isYouTubeUrl } from '../server/services/youtube';

describe('isYouTubeUrl', () => {
  it('accepts youtube.com watch URLs', () => {
    expect(isYouTubeUrl('https://www.youtube.com/watch?v=abc123')).toBe(true);
  });

  it('accepts youtu.be short URLs', () => {
    expect(isYouTubeUrl('https://youtu.be/abc123')).toBe(true);
  });

  it('rejects non-YouTube URLs', () => {
    expect(isYouTubeUrl('https://example.com/video')).toBe(false);
  });

  it('rejects empty strings', () => {
    expect(isYouTubeUrl('')).toBe(false);
  });
});

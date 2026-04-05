import path from 'path';
import fs from 'fs';
import type { Segment } from '../../src/types';

const CACHE_DIR = path.resolve(import.meta.dirname, '../../.cache/transcripts');

function ensureCacheDir(): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

function cacheKeyFromPath(audioPath: string, model: string): string {
  // Use the audio filename (which is already a hash for YT) + model as key
  const audioName = path.basename(audioPath, path.extname(audioPath));
  return `${audioName}_${model}`;
}

export function getCachedTranscript(
  audioPath: string,
  model: string,
): { segments: Segment[]; hasTranslation: boolean } | null {
  ensureCacheDir();
  const key = cacheKeyFromPath(audioPath, model);
  const filePath = path.join(CACHE_DIR, `${key}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(raw) as { segments: Segment[]; hasTranslation: boolean };
    return data;
  } catch {
    return null;
  }
}

export function saveCachedTranscript(
  audioPath: string,
  model: string,
  segments: readonly Segment[],
  hasTranslation: boolean,
): void {
  ensureCacheDir();
  const key = cacheKeyFromPath(audioPath, model);
  const filePath = path.join(CACHE_DIR, `${key}.json`);
  fs.writeFileSync(filePath, JSON.stringify({ segments, hasTranslation }, null, 2));
}

export function getTranscriptCacheStats(): { fileCount: number; totalBytes: number } {
  ensureCacheDir();
  const files = fs.readdirSync(CACHE_DIR);
  let totalBytes = 0;
  let fileCount = 0;
  for (const file of files) {
    const stat = fs.statSync(path.join(CACHE_DIR, file));
    if (stat.isFile()) {
      totalBytes += stat.size;
      fileCount++;
    }
  }
  return { fileCount, totalBytes };
}

export function clearTranscriptCache(): void {
  ensureCacheDir();
  const files = fs.readdirSync(CACHE_DIR);
  for (const file of files) {
    const filePath = path.join(CACHE_DIR, file);
    if (fs.statSync(filePath).isFile()) {
      fs.unlinkSync(filePath);
    }
  }
}

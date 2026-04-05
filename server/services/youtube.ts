import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { createHash } from 'crypto';

const CACHE_DIR = path.resolve(import.meta.dirname, '../../.cache/audio');

function ensureCacheDir(): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

export function urlToHash(url: string): string {
  return createHash('sha256').update(url.trim()).digest('hex').slice(0, 16);
}

export function getCachePath(url: string): string {
  return path.join(CACHE_DIR, `${urlToHash(url)}.wav`);
}

export function isCached(url: string): boolean {
  return fs.existsSync(getCachePath(url));
}

export function isYouTubeUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === 'www.youtube.com' ||
      parsed.hostname === 'youtube.com' ||
      parsed.hostname === 'youtu.be' ||
      parsed.hostname === 'm.youtube.com'
    );
  } catch {
    return false;
  }
}

export function extractAudio(
  url: string,
  onProgress?: (message: string) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!isYouTubeUrl(url)) {
      reject(new Error('Invalid YouTube URL'));
      return;
    }

    ensureCacheDir();
    const outputPath = getCachePath(url);

    // Return cached file if it exists
    if (fs.existsSync(outputPath)) {
      if (onProgress) onProgress('Using cached audio');
      resolve(outputPath);
      return;
    }

    const proc = spawn('yt-dlp', [
      '-x',
      '--audio-format', 'wav',
      '-o', outputPath,
      '--no-playlist',
      url,
    ]);

    let stderr = '';

    proc.stderr.on('data', (data: Buffer) => {
      const line = data.toString().trim();
      stderr += line + '\n';
      if (onProgress && line) onProgress(line);
    });

    proc.stdout.on('data', (data: Buffer) => {
      const line = data.toString().trim();
      if (onProgress && line) onProgress(line);
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve(outputPath);
      } else {
        reject(new Error(`yt-dlp exited with code ${code}: ${stderr}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to spawn yt-dlp: ${err.message}`));
    });
  });
}

export function getCacheStats(): { fileCount: number; totalBytes: number } {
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

export function clearCache(): void {
  ensureCacheDir();
  const files = fs.readdirSync(CACHE_DIR);
  for (const file of files) {
    const filePath = path.join(CACHE_DIR, file);
    const stat = fs.statSync(filePath);
    if (stat.isFile()) {
      fs.unlinkSync(filePath);
    }
  }
}

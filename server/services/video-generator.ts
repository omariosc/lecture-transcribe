import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { randomUUID } from 'crypto';
import type { Segment, VideoLanguage, VideoResolution, VideoBackground } from '../../src/types';

export interface VideoConfig {
  readonly audioPath: string;
  readonly outputPath: string;
  readonly segments: readonly Segment[];
  readonly language: VideoLanguage;
  readonly resolution: VideoResolution;
  readonly background: VideoBackground;
  readonly arabicFont: string;
  readonly englishFont?: string;
  readonly arabicFontSize?: number;
  readonly englishFontSize?: number;
  readonly showTimestamps: boolean;
  readonly format: string;
}

const BACKGROUND_COLORS: Record<VideoBackground, string> = {
  white: 'FFFFFF',
  black: '000000',
  cream: 'FFF8E7',
};

const TEXT_COLORS: Record<VideoBackground, string> = {
  white: '1a1a1a',
  black: 'e0e0e0',
  cream: '1a1a1a',
};

// Local font files downloaded for ffmpeg (browser fonts aren't available to CLI tools)
const FONTS_DIR = path.resolve(import.meta.dirname, '../../data/fonts');

const ARABIC_FONT_FILES: Record<string, string> = {
  'Scheherazade New': path.join(FONTS_DIR, 'ScheherazadeNew-Regular.ttf'),
  'Amiri': path.join(FONTS_DIR, 'Amiri-Regular.ttf'),
  'Noto Naskh Arabic': path.join(FONTS_DIR, 'NotoNaskhArabic.ttf'),
  'Lateef': path.join(FONTS_DIR, 'Lateef-Regular.ttf'),
  'Noto Kufi Arabic': path.join(FONTS_DIR, 'NotoKufiArabic.ttf'),
};

const ENGLISH_FONT_FILES: Record<string, string> = {
  'Inter': path.join(FONTS_DIR, 'Inter.ttf'),
};

function getArabicFontPath(fontName: string): string {
  if (ARABIC_FONT_FILES[fontName]) return ARABIC_FONT_FILES[fontName]!;
  for (const [name, filePath] of Object.entries(ARABIC_FONT_FILES)) {
    if (fontName.includes(name) || name.includes(fontName)) return filePath;
  }
  // Fallback to Scheherazade
  return ARABIC_FONT_FILES['Scheherazade New']!;
}

function getEnglishFontPath(fontName?: string): string {
  if (fontName && ENGLISH_FONT_FILES[fontName]) return ENGLISH_FONT_FILES[fontName]!;
  // Default to Inter
  return ENGLISH_FONT_FILES['Inter']!;
}

export function escapeDrawtext(text: string): string {
  // For filter_complex: escape ', :, \, and % for drawtext
  return text
    .replace(/\\/g, '\\\\')
    .replace(/'/g, '\u2019')  // Replace with Unicode right single quote (safe for ffmpeg)
    .replace(/:/g, '\\:')
    .replace(/%/g, '%%')
    .replace(/\n/g, ' ');
}

/**
 * Wrap text at word boundaries to avoid going off-screen.
 * Returns an array of lines.
 */
export function wrapText(text: string, maxCharsPerLine: number): readonly string[] {
  if (text.length <= maxCharsPerLine) return [text];

  const words = text.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if (!word) continue;
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      currentLine = candidate;
    } else {
      if (currentLine) lines.push(currentLine);
      // If a single word is longer than the limit, push it as its own line
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

/**
 * Write text to a temp file and return the path. Using textfile= instead of text=
 * avoids all quoting/escaping issues with Arabic text and special characters.
 */
function writeTextFile(text: string): string {
  const tmpDir = path.join(os.tmpdir(), 'durus', 'textfiles');
  if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
  const filePath = path.join(tmpDir, `${randomUUID()}.txt`);
  fs.writeFileSync(filePath, text, 'utf-8');
  return filePath;
}

export function buildFfmpegArgs(config: VideoConfig): { args: readonly string[]; tempFiles: readonly string[] } {
  const {
    audioPath, outputPath, segments, language, resolution, background,
    arabicFont, englishFont, arabicFontSize, englishFontSize, showTimestamps,
  } = config;
  const bgColor = BACKGROUND_COLORS[background];
  const textColor = TEXT_COLORS[background];
  const [width, height] = resolution.split('x').map(Number) as [number, number];

  const arabicFontPath = getArabicFontPath(arabicFont);
  const englishFontPath = getEnglishFontPath(englishFont);

  const arabicFs = arabicFontSize ?? Math.round(height * 0.055);
  const englishFs = englishFontSize ?? Math.round(height * 0.035);

  const arabicMaxChars = Math.floor((width * 0.85) / (arabicFs * 0.55));
  const englishMaxChars = Math.floor((width * 0.85) / (englishFs * 0.5));

  const drawtextFilters: string[] = [];
  const tempFiles: string[] = [];

  for (const seg of segments) {
    const enable = `between(t\\,${seg.start}\\,${seg.end})`;

    if (language === 'arabic' || language === 'both') {
      const arabicLines = wrapText(seg.arabicText, arabicMaxChars);
      const totalH = arabicLines.length * (arabicFs * 1.4);
      const baseY = language === 'both'
        ? Math.round(height * 0.35) - Math.round(totalH / 2)
        : Math.round(height * 0.5) - Math.round(totalH / 2);

      arabicLines.forEach((line, idx) => {
        const yPos = baseY + Math.round(idx * arabicFs * 1.4);
        const tf = writeTextFile(line);
        tempFiles.push(tf);
        drawtextFilters.push(
          `drawtext=fontfile='${arabicFontPath}':textfile='${tf}':fontcolor=0x${textColor}:fontsize=${arabicFs}:x=(w-text_w)/2:y=${yPos}:text_shaping=1:enable='${enable}'`
        );
      });
    }

    if ((language === 'english' || language === 'both') && seg.englishText) {
      const englishLines = wrapText(seg.englishText, englishMaxChars);
      const totalH = englishLines.length * (englishFs * 1.4);
      const baseY = language === 'both'
        ? Math.round(height * 0.65) - Math.round(totalH / 2)
        : Math.round(height * 0.5) - Math.round(totalH / 2);

      englishLines.forEach((line, idx) => {
        const yPos = baseY + Math.round(idx * englishFs * 1.4);
        const tf = writeTextFile(line);
        tempFiles.push(tf);
        drawtextFilters.push(
          `drawtext=fontfile='${englishFontPath}':textfile='${tf}':fontcolor=0x${textColor}:fontsize=${englishFs}:x=(w-text_w)/2:y=${yPos}:enable='${enable}'`
        );
      });
    }

    if (showTimestamps) {
      const tsFontSize = Math.round(height * 0.025);
      const tsText = `${seg.start.toFixed(1)}s - ${seg.end.toFixed(1)}s`;
      const tf = writeTextFile(tsText);
      tempFiles.push(tf);
      drawtextFilters.push(
        `drawtext=fontfile='${englishFontPath}':textfile='${tf}':fontcolor=0x${textColor}88:fontsize=${tsFontSize}:x=10:y=10:enable='${enable}'`
      );
    }
  }

  const filterChain = drawtextFilters.length > 0
    ? `color=c=0x${bgColor}:s=${resolution}:r=25[bg];[bg]${drawtextFilters.join(',')}[v]`
    : `color=c=0x${bgColor}:s=${resolution}:r=25[v]`;

  return {
    args: [
      '-y',
      '-i', audioPath,
      '-filter_complex', filterChain,
      '-map', '[v]',
      '-map', '0:a',
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-c:a', 'aac',
      '-shortest',
      outputPath,
    ],
    tempFiles,
  };
}

export type ProgressCallback = (percent: number) => void;

export function generateVideo(
  config: VideoConfig,
  onProgress?: ProgressCallback,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const { args, tempFiles } = buildFfmpegArgs(config);

    function cleanup() {
      for (const f of tempFiles) {
        try { fs.unlinkSync(f); } catch { /* ignore */ }
      }
    }

    const proc = spawn('ffmpeg', args as string[]);
    let stderr = '';

    proc.stderr.on('data', (data: Buffer) => {
      const chunk = data.toString();
      stderr += chunk;
      if (onProgress) {
        const timeMatch = /time=(\d+):(\d+):([\d.]+)/.exec(chunk);
        if (timeMatch) {
          const elapsed = Number(timeMatch[1]) * 3600 + Number(timeMatch[2]) * 60 + Number(timeMatch[3]);
          const totalDuration = config.segments.at(-1)?.end ?? 1;
          onProgress(Math.min(100, Math.round((elapsed / totalDuration) * 100)));
        }
      }
    });

    proc.on('close', (code) => {
      cleanup();
      if (code === 0) resolve(config.outputPath);
      else reject(new Error(`ffmpeg exited with code ${code}:\n${stderr.slice(-500)}`));
    });

    proc.on('error', (err: Error) => {
      cleanup();
      reject(new Error(`Failed to spawn ffmpeg: ${err.message}`));
    });
  });
}

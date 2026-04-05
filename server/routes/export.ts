import { Router } from 'express';
import type { Segment, ExportFormat } from '../../src/types';

export const exportRouter = Router();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toHHMMSSmmm(seconds: number): string {
  const totalMs = Math.round(seconds * 1000);
  const ms = totalMs % 1000;
  const totalSecs = Math.floor(totalMs / 1000);
  const secs = totalSecs % 60;
  const totalMins = Math.floor(totalSecs / 60);
  const mins = totalMins % 60;
  const hours = Math.floor(totalMins / 60);

  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  const mmm = String(ms).padStart(3, '0');

  return `${hh}:${mm}:${ss},${mmm}`;
}

type ExportMode = 'arabic' | 'english' | 'both';

function getSegmentText(seg: Segment, mode: ExportMode): string {
  if (mode === 'arabic') return seg.arabicText;
  if (mode === 'english') return seg.englishText ?? '';
  // both: arabic on first line, english on second
  const lines: string[] = [seg.arabicText];
  if (seg.englishText) lines.push(seg.englishText);
  return lines.join('\n');
}

function buildTxt(segments: readonly Segment[], mode: ExportMode): string {
  return segments
    .map((seg) => getSegmentText(seg, mode))
    .join('\n\n');
}

function buildSrt(segments: readonly Segment[], mode: ExportMode): string {
  return segments
    .map((seg, index) => {
      const start = toHHMMSSmmm(seg.start);
      const end = toHHMMSSmmm(seg.end);
      const text = getSegmentText(seg, mode);
      return `${index + 1}\n${start} --> ${end}\n${text}`;
    })
    .join('\n\n');
}

interface JsonSegmentBoth {
  start: number;
  end: number;
  arabic: string;
  english: string | undefined;
}

interface JsonSegmentArabic {
  start: number;
  end: number;
  arabic: string;
}

interface JsonSegmentEnglish {
  start: number;
  end: number;
  english: string | undefined;
}

function buildJson(segments: readonly Segment[], mode: ExportMode): string {
  let data: unknown[];

  if (mode === 'arabic') {
    data = segments.map((seg): JsonSegmentArabic => ({
      start: seg.start,
      end: seg.end,
      arabic: seg.arabicText,
    }));
  } else if (mode === 'english') {
    data = segments.map((seg): JsonSegmentEnglish => ({
      start: seg.start,
      end: seg.end,
      english: seg.englishText ?? undefined,
    }));
  } else {
    data = segments.map((seg): JsonSegmentBoth => ({
      start: seg.start,
      end: seg.end,
      arabic: seg.arabicText,
      english: seg.englishText ?? undefined,
    }));
  }

  return JSON.stringify(data, null, 2);
}

// ---------------------------------------------------------------------------
// POST /api/export
// ---------------------------------------------------------------------------

exportRouter.post('/api/export', (req, res) => {
  try {
    const { segments, format, mode } = req.body as {
      segments?: Segment[];
      format?: ExportFormat;
      mode?: ExportMode;
    };

    if (!Array.isArray(segments)) {
      res.status(400).json({ error: 'segments must be an array' });
      return;
    }

    const exportFormat: ExportFormat = format ?? 'txt';
    const exportMode: ExportMode = mode ?? 'both';

    let content: string;
    let contentType: string;
    let filename: string;

    if (exportFormat === 'srt') {
      content = buildSrt(segments, exportMode);
      contentType = 'text/plain; charset=utf-8';
      filename = 'transcript.srt';
    } else if (exportFormat === 'json') {
      content = buildJson(segments, exportMode);
      contentType = 'application/json; charset=utf-8';
      filename = 'transcript.json';
    } else {
      // txt (default)
      content = buildTxt(segments, exportMode);
      contentType = 'text/plain; charset=utf-8';
      filename = 'transcript.txt';
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(content);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

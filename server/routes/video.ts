import { Router } from 'express';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { randomUUID } from 'crypto';
import { generateVideo, type VideoConfig } from '../services/video-generator';
import type { Segment, VideoLanguage, VideoResolution, VideoBackground } from '../../src/types';

export const videoRouter = Router();

// ---------------------------------------------------------------------------
// POST /api/video/generate
// ---------------------------------------------------------------------------

videoRouter.post('/api/video/generate', async (req, res) => {
  try {
    const body = req.body as {
      audioPath?: string;
      segments?: Segment[];
      language?: VideoLanguage;
      resolution?: VideoResolution;
      background?: VideoBackground;
      arabicFont?: string;
      englishFont?: string;
      arabicFontSize?: number;
      englishFontSize?: number;
      showTimestamps?: boolean;
      format?: string;
    };

    const {
      audioPath,
      segments,
      language = 'both',
      resolution = '1920x1080',
      background = 'black',
      arabicFont = 'Scheherazade New',
      englishFont = 'Inter',
      arabicFontSize,
      englishFontSize,
      showTimestamps = false,
      format = 'mp4',
    } = body;

    if (!audioPath || typeof audioPath !== 'string') {
      res.status(400).json({ error: 'audioPath is required' });
      return;
    }

    if (!Array.isArray(segments)) {
      res.status(400).json({ error: 'segments must be an array' });
      return;
    }

    const outputDir = path.join(os.tmpdir(), 'durus');
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
    const outputPath = path.join(outputDir, `${randomUUID()}.${format}`);

    const config: VideoConfig = {
      audioPath,
      outputPath,
      segments,
      language,
      resolution,
      background,
      arabicFont,
      englishFont,
      arabicFontSize,
      englishFontSize,
      showTimestamps,
      format,
    };

    const videoPath = await generateVideo(config);
    res.json({ videoPath });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// GET /api/video/download?path=...
// ---------------------------------------------------------------------------

videoRouter.get('/api/video/download', (req, res) => {
  try {
    const filePath = req.query['path'];

    if (!filePath || typeof filePath !== 'string') {
      res.status(400).json({ error: 'path query parameter is required' });
      return;
    }

    // Security: only serve files that live inside the OS temp directory
    const resolved = path.resolve(filePath);
    const tmpdir = os.tmpdir();

    if (!resolved.startsWith(tmpdir)) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const filename = path.basename(resolved);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.download(resolved, filename, (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'File not found' });
      }
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

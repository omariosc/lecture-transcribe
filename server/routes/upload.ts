import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import os from 'os';
import { randomUUID } from 'crypto';
import { spawn } from 'child_process';
import { isYouTubeUrl, extractAudio } from '../services/youtube';

const tmpDir = path.join(os.tmpdir(), 'durus', 'uploads');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, tmpDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.bin';
    cb(null, `${randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB
});

export const uploadRouter = Router();

// ---------------------------------------------------------------------------
// POST /api/upload — multipart file upload, converts to wav if needed
// ---------------------------------------------------------------------------

uploadRouter.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const uploadedPath = req.file.path;
    const ext = path.extname(req.file.originalname).toLowerCase();

    // If already a WAV file, return as-is
    if (ext === '.wav') {
      res.json({ audioPath: uploadedPath });
      return;
    }

    // Convert to WAV using ffmpeg spawn
    const wavPath = path.join(tmpDir, `${randomUUID()}.wav`);

    await new Promise<void>((resolve, reject) => {
      const proc = spawn('ffmpeg', [
        '-y',
        '-i', uploadedPath,
        '-ar', '16000',
        '-ac', '1',
        '-c:a', 'pcm_s16le',
        wavPath,
      ]);

      let stderr = '';
      proc.stderr.on('data', (data: Buffer) => {
        stderr += data.toString();
      });

      proc.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`ffmpeg exited with code ${code}: ${stderr}`));
        }
      });

      proc.on('error', (err: Error) => {
        reject(new Error(`Failed to spawn ffmpeg: ${err.message}`));
      });
    });

    res.json({ audioPath: wavPath });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// POST /api/youtube — download audio from a YouTube URL
// ---------------------------------------------------------------------------

uploadRouter.post('/api/youtube', async (req, res) => {
  try {
    const { url } = req.body as { url?: string };

    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: 'url is required' });
      return;
    }

    if (!isYouTubeUrl(url)) {
      res.status(400).json({ error: 'Invalid YouTube URL' });
      return;
    }

    const audioPath = await extractAudio(url);
    res.json({ audioPath });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

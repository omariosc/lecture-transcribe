import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { setupWebSocket } from './websocket/handler';
import { uploadRouter } from './routes/upload';
import { exportRouter } from './routes/export';
import { videoRouter } from './routes/video';
import path from 'path';
import os from 'os';
import fs from 'fs';

const tmpDir = path.join(os.tmpdir(), 'durus');
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
const uploadsDir = path.join(tmpDir, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

app.use(uploadRouter);
app.use(exportRouter);
app.use(videoRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Cache management
import { getCacheStats, clearCache } from './services/youtube';
import { getTranscriptCacheStats, clearTranscriptCache } from './services/transcript-cache';

app.get('/api/cache/stats', (_req, res) => {
  const audio = getCacheStats();
  const transcripts = getTranscriptCacheStats();
  res.json({
    fileCount: audio.fileCount + transcripts.fileCount,
    totalBytes: audio.totalBytes + transcripts.totalBytes,
    audio,
    transcripts,
  });
});

app.post('/api/cache/clear', (_req, res) => {
  clearCache();
  clearTranscriptCache();
  res.json({ cleared: true });
});

// Serve audio files by server-side path (with range request support for seeking)
app.get('/api/audio', (req, res) => {
  const filePath = req.query['path'] as string | undefined;
  if (!filePath) {
    res.status(400).json({ error: 'path query param required' });
    return;
  }
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'File not found' });
    return;
  }
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0]!, 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': 'audio/wav',
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'audio/wav',
      'Accept-Ranges': 'bytes',
    });
    fs.createReadStream(filePath).pipe(res);
  }
});

const server = createServer(app);
setupWebSocket(server);

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Durūs server running on port ${PORT}`);
});

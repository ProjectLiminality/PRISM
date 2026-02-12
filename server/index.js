import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import WebTorrent from 'webtorrent';
import { randomUUID } from 'crypto';
import { spawn } from 'child_process';

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const client = new WebTorrent();

app.use(express.json());

// Track active torrents: id -> { torrent, magnetURI }
const torrents = new Map();

// Formats the browser can play natively
const NATIVE_FORMATS = ['.mp4', '.webm', '.m4v', '.mov'];

function needsTranscode(filename) {
  const ext = filename.slice(filename.lastIndexOf('.')).toLowerCase();
  return !NATIVE_FORMATS.includes(ext);
}

function getStreamUrl(id, torrent, videoFile) {
  const fileIndex = torrent.files.indexOf(videoFile);
  if (needsTranscode(videoFile.name)) {
    return `/api/transcode/${id}/${fileIndex}`;
  }
  return `/api/stream/${id}/${fileIndex}`;
}

// Broadcast to all connected WebSocket clients
function broadcast(data) {
  const msg = JSON.stringify(data);
  for (const ws of wss.clients) {
    if (ws.readyState === 1) ws.send(msg);
  }
}

// POST /api/add — accept magnet URI, start downloading
app.post('/api/add', (req, res) => {
  const { magnet } = req.body;
  if (!magnet || !magnet.startsWith('magnet:')) {
    return res.status(400).json({ error: 'Invalid magnet URI' });
  }

  // Check if we already have this magnet
  for (const [id, entry] of torrents) {
    if (entry.magnetURI === magnet) {
      const videoFile = findVideoFile(entry.torrent);
      return res.json({
        id,
        streamUrl: videoFile ? getStreamUrl(id, entry.torrent, videoFile) : null,
        name: entry.torrent.name,
        ready: videoFile != null,
      });
    }
  }

  const id = randomUUID().slice(0, 8);

  try {
    const torrent = client.add(magnet, {
      strategy: 'sequential',
    });

    torrents.set(id, { torrent, magnetURI: magnet });

    broadcast({ type: 'loading', id, magnet });

    torrent.on('metadata', () => {
      torrent.files.forEach(f => f.deselect());
      const videoFile = findVideoFile(torrent);
      if (videoFile) {
        videoFile.select();
      }

      broadcast({
        type: 'metadata',
        id,
        name: torrent.name,
        files: torrent.files.map((f, i) => ({
          index: i,
          name: f.name,
          length: f.length,
          type: getMediaType(f.name),
        })),
      });
    });

    torrent.on('ready', () => {
      const videoFile = findVideoFile(torrent);
      if (!videoFile) {
        broadcast({ type: 'error', id, message: 'No video file found in torrent' });
        return;
      }

      broadcast({
        type: 'ready',
        id,
        name: torrent.name,
        fileName: videoFile.name,
        fileSize: videoFile.length,
        streamUrl: getStreamUrl(id, torrent, videoFile),
      });
    });

    torrent.on('download', () => {
      broadcast({
        type: 'progress',
        id,
        downloaded: torrent.downloaded,
        total: torrent.length,
        progress: torrent.progress,
        downloadSpeed: torrent.downloadSpeed,
        uploadSpeed: torrent.uploadSpeed,
        numPeers: torrent.numPeers,
        timeRemaining: torrent.timeRemaining,
      });
    });

    torrent.on('done', () => {
      broadcast({ type: 'done', id });
    });

    torrent.on('error', (err) => {
      broadcast({ type: 'error', id, message: err.message });
    });

    // Wait briefly for metadata, then respond
    const timeout = setTimeout(() => {
      const videoFile = findVideoFile(torrent);
      res.json({
        id,
        streamUrl: videoFile ? getStreamUrl(id, torrent, videoFile) : null,
        name: torrent.name || 'Loading...',
        ready: false,
      });
    }, 500);

    torrent.on('ready', () => {
      clearTimeout(timeout);
      const videoFile = findVideoFile(torrent);
      if (!res.headersSent) {
        res.json({
          id,
          streamUrl: videoFile ? getStreamUrl(id, torrent, videoFile) : null,
          name: torrent.name,
          ready: true,
        });
      }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stream/:torrentId/:fileIndex — direct HTTP range-request streaming (native formats)
app.get('/api/stream/:torrentId/:fileIndex', (req, res) => {
  const { torrentId, fileIndex } = req.params;
  const entry = torrents.get(torrentId);

  if (!entry) {
    return res.status(404).json({ error: 'Torrent not found' });
  }

  const file = entry.torrent.files[parseInt(fileIndex)];
  if (!file) {
    return res.status(404).json({ error: 'File not found' });
  }

  const fileSize = file.length;
  const range = req.headers.range;
  const mimeType = getMimeType(file.name);

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': mimeType,
    });

    const stream = file.createReadStream({ start, end });
    stream.pipe(res);
    stream.on('error', () => res.end());
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': mimeType,
      'Accept-Ranges': 'bytes',
    });

    const stream = file.createReadStream();
    stream.pipe(res);
    stream.on('error', () => res.end());
  }
});

// GET /api/transcode/:torrentId/:fileIndex — ffmpeg remux to fragmented MP4
app.get('/api/transcode/:torrentId/:fileIndex', (req, res) => {
  const { torrentId, fileIndex } = req.params;
  const entry = torrents.get(torrentId);

  if (!entry) {
    return res.status(404).json({ error: 'Torrent not found' });
  }

  const file = entry.torrent.files[parseInt(fileIndex)];
  if (!file) {
    return res.status(404).json({ error: 'File not found' });
  }

  // Fragmented MP4 — no seeking via range requests, but streams immediately.
  // The browser handles seeking within the stream via its media source buffer.
  res.writeHead(200, {
    'Content-Type': 'video/mp4',
    'Transfer-Encoding': 'chunked',
    'Cache-Control': 'no-cache',
  });

  const torrentStream = file.createReadStream();

  // Remux: copy video codec, transcode audio to AAC, output fragmented MP4
  const ffmpeg = spawn('ffmpeg', [
    '-i', 'pipe:0',           // read from stdin
    '-c:v', 'copy',           // copy video (no re-encode)
    '-c:a', 'aac',            // transcode audio to AAC (browser compat)
    '-b:a', '192k',
    '-f', 'mp4',              // output format
    '-movflags', 'frag_keyframe+empty_moov+faststart', // fragmented MP4 for streaming
    '-preset', 'ultrafast',   // only affects audio encode
    '-y',                     // overwrite
    'pipe:1',                 // write to stdout
  ], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  torrentStream.pipe(ffmpeg.stdin);
  ffmpeg.stdout.pipe(res);

  // Log ffmpeg errors for debugging
  let stderrChunks = [];
  ffmpeg.stderr.on('data', (chunk) => {
    stderrChunks.push(chunk.toString());
  });

  ffmpeg.on('error', (err) => {
    console.error('ffmpeg spawn error:', err.message);
    if (!res.writableEnded) res.end();
  });

  ffmpeg.on('close', (code) => {
    if (code !== 0 && code !== 255) {
      console.error(`ffmpeg exited with code ${code}`);
      // Log last few lines of stderr
      const stderr = stderrChunks.join('');
      const lines = stderr.split('\n').filter(l => l.trim()).slice(-5);
      console.error('ffmpeg stderr (last 5 lines):', lines.join('\n'));
    }
    if (!res.writableEnded) res.end();
  });

  // If client disconnects, kill ffmpeg
  res.on('close', () => {
    torrentStream.destroy();
    ffmpeg.kill('SIGTERM');
  });
});

// POST /api/stop/:torrentId — stop and cleanup
app.post('/api/stop/:torrentId', (req, res) => {
  const { torrentId } = req.params;
  const entry = torrents.get(torrentId);

  if (!entry) {
    return res.status(404).json({ error: 'Torrent not found' });
  }

  entry.torrent.destroy(() => {
    torrents.delete(torrentId);
    broadcast({ type: 'stopped', id: torrentId });
    res.json({ success: true });
  });
});

// GET /api/status — list active torrents
app.get('/api/status', (_req, res) => {
  const status = [];
  for (const [id, entry] of torrents) {
    const t = entry.torrent;
    status.push({
      id,
      name: t.name,
      progress: t.progress,
      downloadSpeed: t.downloadSpeed,
      numPeers: t.numPeers,
      done: t.done,
    });
  }
  res.json(status);
});

// WebSocket connection
wss.on('connection', (ws) => {
  for (const [id, entry] of torrents) {
    const t = entry.torrent;
    const videoFile = findVideoFile(t);
    if (t.ready && videoFile) {
      ws.send(JSON.stringify({
        type: 'ready',
        id,
        name: t.name,
        fileName: videoFile.name,
        fileSize: videoFile.length,
        streamUrl: getStreamUrl(id, t, videoFile),
      }));
    }
    ws.send(JSON.stringify({
      type: 'progress',
      id,
      downloaded: t.downloaded,
      total: t.length,
      progress: t.progress,
      downloadSpeed: t.downloadSpeed,
      uploadSpeed: t.uploadSpeed,
      numPeers: t.numPeers,
    }));
  }
});

// Helpers
function findVideoFile(torrent) {
  if (!torrent.files || torrent.files.length === 0) return null;
  const videoExts = ['.mp4', '.mkv', '.webm', '.avi', '.mov', '.m4v'];
  let best = null;
  for (const f of torrent.files) {
    const ext = f.name.slice(f.name.lastIndexOf('.')).toLowerCase();
    if (videoExts.includes(ext)) {
      if (!best || f.length > best.length) best = f;
    }
  }
  return best;
}

function getMimeType(filename) {
  const ext = filename.slice(filename.lastIndexOf('.')).toLowerCase();
  const types = {
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mkv': 'video/x-matroska',
    '.avi': 'video/x-msvideo',
    '.mov': 'video/quicktime',
    '.m4v': 'video/mp4',
  };
  return types[ext] || 'application/octet-stream';
}

function getMediaType(filename) {
  const ext = filename.slice(filename.lastIndexOf('.')).toLowerCase();
  const video = ['.mp4', '.mkv', '.webm', '.avi', '.mov', '.m4v'];
  const audio = ['.mp3', '.flac', '.ogg', '.wav', '.m4a'];
  if (video.includes(ext)) return 'video';
  if (audio.includes(ext)) return 'audio';
  return 'other';
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`TorrentPlayer server running on http://localhost:${PORT}`);
});

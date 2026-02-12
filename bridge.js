/**
 * PRISM Electron Bridge — Hybrid WebTorrent for Electron/Obsidian
 *
 * When PRISM's index.html runs inside an Electron app (like Obsidian),
 * this bridge provides TCP/UDP torrent access via a local HTTP server.
 * The iframe communicates with the bridge via postMessage to get a
 * stream URL, then plays video via standard HTTP range requests.
 *
 * Browser users (GitHub Pages) never touch this file — index.html
 * falls back to browser WebTorrent automatically.
 *
 * Usage (from an Electron renderer with Node.js access):
 *   const { PRISMBridge } = require('/path/to/PRISM/bridge.js');
 *   const bridge = new PRISMBridge();
 *   const port = await bridge.start();
 *   // Send port to PRISM iframe via postMessage
 *   // bridge.destroy() on cleanup
 */

const http = require('http');
const path = require('path');

class PRISMBridge {
  constructor() {
    this.client = null;
    this.server = null;
    this.port = null;
    this.torrents = new Map(); // infoHash -> { torrent, file }
  }

  /**
   * Start the bridge. Creates a WebTorrent client and HTTP server.
   * @returns {Promise<number>} The port the HTTP server is listening on.
   */
  async start() {
    // webtorrent v1.x is CJS — works with require() in Electron
    const WebTorrent = require(path.join(__dirname, 'node_modules', 'webtorrent'));

    // Electron has Chromium's WebRTC built in. Set globalThis.WRTC so
    // webtorrent's tracker uses it — bridging TCP/UDP and WebRTC worlds.
    if (typeof window !== 'undefined' && window.RTCPeerConnection && !globalThis.WRTC) {
      globalThis.WRTC = {
        RTCPeerConnection: window.RTCPeerConnection,
        RTCSessionDescription: window.RTCSessionDescription,
        RTCIceCandidate: window.RTCIceCandidate
      };
    }

    this.client = new WebTorrent();

    return new Promise((resolve, reject) => {
      this.server = http.createServer((req, res) => {
        // CORS headers for blob URL iframe
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (req.method === 'OPTIONS') {
          res.writeHead(204);
          res.end();
          return;
        }

        const url = new URL(req.url, `http://127.0.0.1`);

        if (req.method === 'POST' && url.pathname === '/add') {
          this._handleAdd(req, res);
        } else if (req.method === 'GET' && url.pathname.startsWith('/stream/')) {
          this._handleStream(req, res);
        } else if (req.method === 'GET' && url.pathname.startsWith('/status/')) {
          this._handleStatus(req, res);
        } else if (req.method === 'GET' && url.pathname === '/ping') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true }));
        } else {
          res.writeHead(404);
          res.end('Not found');
        }
      });

      this.server.listen(0, '127.0.0.1', () => {
        this.port = this.server.address().port;
        console.log(`[PRISM Bridge] listening on 127.0.0.1:${this.port}`);
        resolve(this.port);
      });

      this.server.on('error', reject);
    });
  }

  /**
   * POST /add — Add a torrent by magnet link.
   * Body: { magnet: "magnet:?..." }
   * Response: { infoHash: "...", name: "...", length: 123 }
   */
  _handleAdd(req, res) {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const { magnet } = JSON.parse(body);
        if (!magnet || !magnet.startsWith('magnet:')) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid magnet link' }));
          return;
        }

        // Check if already added
        for (const [hash, entry] of this.torrents) {
          if (entry.magnet === magnet) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              infoHash: hash,
              name: entry.file ? entry.file.name : null,
              length: entry.file ? entry.file.length : null
            }));
            return;
          }
        }

        // Ensure WSS trackers are always included so the bridge is
        // discoverable by browser WebRTC peers (the whole point).
        // WebTorrent v1.x may replace magnet trackers with its own defaults.
        const wssTrackers = [
          'wss://tracker.openwebtorrent.com',
          'wss://tracker.webtorrent.dev',
          'wss://tracker.btorrent.xyz'
        ];
        const torrent = this.client.add(magnet, { announce: wssTrackers });
        const infoHash = torrent.infoHash || 'pending';

        torrent.on('infoHash', () => {
          // Re-key if hash changed from 'pending'
          if (infoHash === 'pending' && torrent.infoHash) {
            this.torrents.delete('pending');
            this.torrents.set(torrent.infoHash, { torrent, file: null, magnet });
          }
        });

        torrent.on('ready', () => {
          const file = torrent.files.reduce((a, b) => a.length > b.length ? a : b);
          const entry = this.torrents.get(torrent.infoHash);
          if (entry) entry.file = file;
        });

        torrent.on('error', (err) => {
          console.error(`[PRISM Bridge] torrent error:`, err.message);
        });

        this.torrents.set(torrent.infoHash || 'pending', { torrent, file: null, magnet });

        // Respond immediately — client will poll /status for readiness
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ infoHash: torrent.infoHash || 'pending' }));

      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
  }

  /**
   * GET /status/:infoHash — Torrent status for polling.
   * Response: { ready, progress, downloadSpeed, numPeers, name, length }
   */
  _handleStatus(req, res) {
    const infoHash = req.url.split('/status/')[1];
    const entry = this.torrents.get(infoHash);

    if (!entry) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Torrent not found' }));
      return;
    }

    const { torrent, file } = entry;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      ready: !!file,
      progress: torrent.progress,
      downloadSpeed: torrent.downloadSpeed,
      uploadSpeed: torrent.uploadSpeed,
      numPeers: torrent.numPeers,
      name: file ? file.name : null,
      length: file ? file.length : null
    }));
  }

  /**
   * GET /stream/:infoHash — Stream video with HTTP range request support.
   */
  _handleStream(req, res) {
    const infoHash = req.url.split('/stream/')[1];
    const entry = this.torrents.get(infoHash);

    if (!entry || !entry.file) {
      res.writeHead(404);
      res.end('File not ready');
      return;
    }

    const file = entry.file;
    const fileSize = file.length;

    // Determine MIME type from extension
    const ext = path.extname(file.name).toLowerCase();
    const mimeTypes = {
      '.mp4': 'video/mp4', '.webm': 'video/webm', '.mkv': 'video/x-matroska',
      '.avi': 'video/x-msvideo', '.mov': 'video/quicktime', '.ogg': 'video/ogg'
    };
    const contentType = mimeTypes[ext] || 'video/mp4';

    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = end - start + 1;

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType
      });

      const stream = file.createReadStream({ start, end });
      stream.pipe(res);
      stream.on('error', () => { res.end(); });
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes'
      });

      const stream = file.createReadStream();
      stream.pipe(res);
      stream.on('error', () => { res.end(); });
    }
  }

  /**
   * Remove a specific torrent.
   */
  removeTorrent(infoHash) {
    const entry = this.torrents.get(infoHash);
    if (entry) {
      entry.torrent.destroy();
      this.torrents.delete(infoHash);
    }
  }

  /**
   * Shut down the bridge — destroy all torrents, close server.
   */
  destroy() {
    if (this.client) {
      this.client.destroy();
      this.client = null;
    }
    if (this.server) {
      this.server.close();
      this.server = null;
    }
    this.torrents.clear();
    this.port = null;
    console.log('[PRISM Bridge] destroyed');
  }
}

module.exports = { PRISMBridge };

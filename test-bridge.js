#!/usr/bin/env node
/**
 * Test script: runs the PRISM bridge standalone (outside Electron).
 *
 * Usage:
 *   node test-bridge.js
 *
 * Then open index.html in a browser (via a local HTTP server).
 * The bridge announces on WSS trackers, so browser WebTorrent
 * peers should discover it and download through it.
 *
 * NOTE: Outside Electron, there's no native WebRTC. This means
 * the bridge can only connect to TCP/UDP peers (traditional BitTorrent).
 * It CANNOT serve browser WebRTC peers because WebRTC requires
 * RTCPeerConnection which only exists in a browser/Electron context.
 *
 * This test verifies the bridge's HTTP server works. For the full
 * bridge-to-browser flow, the bridge must run inside Electron (Obsidian).
 */

const { PRISMBridge } = require('./bridge.js');

async function main() {
  const bridge = new PRISMBridge();

  console.log('[test] Starting PRISM bridge...');
  const port = await bridge.start();
  console.log(`[test] Bridge running on http://127.0.0.1:${port}`);
  console.log(`[test] Has WebRTC: ${!!globalThis.WRTC}`);
  console.log('');
  console.log('[test] The bridge HTTP API:');
  console.log(`  POST http://127.0.0.1:${port}/add       — add a magnet`);
  console.log(`  GET  http://127.0.0.1:${port}/status/:h  — check torrent status`);
  console.log(`  GET  http://127.0.0.1:${port}/stream/:h  — stream video`);
  console.log(`  GET  http://127.0.0.1:${port}/ping       — health check`);
  console.log('');
  console.log('[test] IMPORTANT: Without Electron, this bridge has NO WebRTC.');
  console.log('[test] Browser peers cannot discover it via WSS trackers.');
  console.log('[test] For browser-to-bridge testing, use Obsidian.');
  console.log('');
  console.log('[test] Press Ctrl+C to stop.');

  // Add the Big Buck Bunny test magnet automatically
  const testMagnet = 'magnet:?xt=urn:btih:dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c&dn=Big+Buck+Bunny&tr=udp%3A%2F%2Fexplodie.org%3A6969&tr=udp%3A%2F%2Ftracker.coppersurfer.tk%3A6969&tr=udp%3A%2F%2Ftracker.empire-js.us%3A1337&tr=udp%3A%2F%2Ftracker.leechers-paradise.org%3A6969&tr=udp%3A%2F%2Ftracker.opentrackr.org%3A1337&tr=wss%3A%2F%2Ftracker.btorrent.xyz&tr=wss%3A%2F%2Ftracker.fastcast.nz&tr=wss%3A%2F%2Ftracker.openwebtorrent.com';

  console.log('[test] Auto-adding Big Buck Bunny test magnet...');

  const torrent = bridge.client.add(testMagnet, {
    announce: [
      'wss://tracker.openwebtorrent.com',
      'wss://tracker.webtorrent.dev',
      'wss://tracker.btorrent.xyz'
    ]
  });

  torrent.on('infoHash', () => {
    console.log('[test] infoHash:', torrent.infoHash);
    bridge.torrents.set(torrent.infoHash, { torrent, file: null, magnet: testMagnet });
  });

  torrent.on('metadata', () => {
    console.log('[test] metadata received — files:');
    torrent.files.forEach(f => console.log(`  ${f.name} (${(f.length / 1024 / 1024).toFixed(1)} MB)`));
  });

  torrent.on('ready', () => {
    const file = torrent.files.reduce((a, b) => a.length > b.length ? a : b);
    const entry = bridge.torrents.get(torrent.infoHash);
    if (entry) entry.file = file;
    console.log(`[test] READY — streaming available at: http://127.0.0.1:${port}/stream/${torrent.infoHash}`);
  });

  torrent.on('wire', (wire) => {
    console.log('[test] peer connected:', wire.remoteAddress || 'unknown', wire.type || '');
  });

  // Log progress every 5 seconds
  setInterval(() => {
    if (torrent.infoHash) {
      console.log(`[test] peers: ${torrent.numPeers}, progress: ${(torrent.progress * 100).toFixed(1)}%, down: ${(torrent.downloadSpeed / 1024).toFixed(0)} KB/s, up: ${(torrent.uploadSpeed / 1024).toFixed(0)} KB/s`);
    }
  }, 5000);

  torrent.on('done', () => {
    console.log('[test] Download complete! Seeding...');
  });

  torrent.on('error', (err) => {
    console.error('[test] torrent error:', err.message);
  });

  process.on('SIGINT', () => {
    console.log('\n[test] Shutting down...');
    bridge.destroy();
    process.exit(0);
  });
}

main().catch(err => {
  console.error('[test] Fatal:', err);
  process.exit(1);
});

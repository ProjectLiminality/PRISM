/**
 * PRISM Service Worker — Range-request proxy for WebTorrent streams.
 *
 * Browser video elements need HTTP range requests to play unfragmented MP4s
 * (they seek to the end to read the moov atom, then seek back to stream).
 * WebTorrent's renderTo/videostream can't handle this for large files.
 *
 * This service worker intercepts fetch requests to a virtual URL pattern
 * (/prism-stream/:id) and fulfills them using data posted from the main
 * page via MessageChannel. The main page reads from WebTorrent's file
 * using createReadStream and sends the bytes back through the channel.
 */

const STREAM_PREFIX = '/prism-stream/';

// Active streams: id -> { fileSize, mimeType, port (MessagePort) }
const streams = new Map();

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(clients.claim());
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'register-stream') {
    const { id, fileSize, mimeType } = e.data;
    const port = e.ports[0];
    streams.set(id, { fileSize, mimeType, port });
    console.log(`[PRISM SW] registered stream ${id} (${fileSize} bytes, ${mimeType})`);
  } else if (e.data && e.data.type === 'unregister-stream') {
    streams.delete(e.data.id);
    console.log(`[PRISM SW] unregistered stream ${e.data.id}`);
  }
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);

  // Only intercept /prism-stream/ requests — let everything else pass through
  if (!url.pathname.startsWith(STREAM_PREFIX)) return;

  const id = url.pathname.slice(STREAM_PREFIX.length);
  const stream = streams.get(id);

  if (!stream) {
    e.respondWith(new Response('Stream not found', { status: 404 }));
    return;
  }

  e.respondWith(handleStreamRequest(e.request, stream));
});

async function handleStreamRequest(request, stream) {
  const { fileSize, mimeType, port } = stream;
  const range = request.headers.get('range');

  // No Range header = initial probe. Return headers only to tell
  // the browser this resource supports range requests.
  if (!range) {
    console.log(`[PRISM SW] initial probe — returning headers only`);
    return new Response('', {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Length': String(fileSize),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-cache'
      }
    });
  }

  const match = range.match(/bytes=(\d+)-(\d*)/);
  if (!match) {
    return new Response('Invalid range', { status: 416 });
  }

  let start = parseInt(match[1], 10);
  // For open-ended ranges (bytes=X-), serve a reasonable chunk, not the whole file.
  // The browser will make follow-up requests for more data.
  let end = match[2] ? parseInt(match[2], 10) : Math.min(start + 2 * 1024 * 1024 - 1, fileSize - 1);

  // Clamp
  if (end >= fileSize) end = fileSize - 1;
  if (start > end) {
    return new Response('Range not satisfiable', {
      status: 416,
      headers: { 'Content-Range': `bytes */${fileSize}` }
    });
  }

  const chunkSize = end - start + 1;
  console.log(`[PRISM SW] range request: bytes ${start}-${end} (${(chunkSize / 1024).toFixed(0)} KB)`);

  // Request data from main thread via MessageChannel
  const data = await requestData(port, start, end);

  if (!data) {
    return new Response('Data not available yet', { status: 503 });
  }

  return new Response(data, {
    status: 206,
    headers: {
      'Content-Type': mimeType,
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(chunkSize),
      'Cache-Control': 'no-cache'
    }
  });
}

function requestData(port, start, end) {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timeout = setTimeout(() => {
      console.warn(`[PRISM SW] data request timed out (bytes ${start}-${end})`);
      resolve(null);
    }, 30000);

    channel.port1.onmessage = (e) => {
      clearTimeout(timeout);
      if (e.data && e.data.error) {
        console.error(`[PRISM SW] data error:`, e.data.error);
        resolve(null);
      } else {
        resolve(e.data.buffer);
      }
    };

    port.postMessage({ type: 'read', start, end, responsePort: true }, [channel.port2]);
  });
}

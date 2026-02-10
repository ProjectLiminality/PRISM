# TorrentPlayer

A streaming video player that plays torrent magnet links. Drop a `.webloc` file or paste a magnet URI and it starts streaming immediately.

Proof of concept for the DreamOS transport layer (Git + BitTorrent).

## Quick Start

```bash
npm install
cd server && npm install && cd ..
npm run dev
```

Opens at http://localhost:5173. Backend runs on port 3000 (proxied by Vite).

## Usage

1. Drag a `.webloc` file containing a magnet link onto the drop zone
2. Or paste a magnet URI directly and press Play
3. Video streams as it downloads — seek bar shows download progress
4. Pulsing teal dot indicates active streaming

## Architecture

- **Frontend**: Vanilla TypeScript + Vite. Custom video player with state machine (EMPTY → LOADING → STREAMING → POST_PLAY)
- **Backend**: Node.js + WebTorrent (TCP/UDP BitTorrent) + Express (HTTP range streaming) + WebSocket (progress events)
- Vite proxies `/api` and `/ws` to the backend during development

## Test Magnet

Big Buck Bunny (public domain):
```
magnet:?xt=urn:btih:dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c&dn=Big+Buck+Bunny&tr=udp%3A%2F%2Fexplodie.org%3A6969&tr=udp%3A%2F%2Ftracker.coppersurfer.tk%3A6969&tr=udp%3A%2F%2Ftracker.empire-js.us%3A1337&tr=udp%3A%2F%2Ftracker.leechers-paradise.org%3A6969&tr=udp%3A%2F%2Ftracker.opentrackr.org%3A1337&tr=wss%3A%2F%2Ftracker.btorrent.xyz&tr=wss%3A%2F%2Ftracker.fastcast.nz&tr=wss%3A%2F%2Ftracker.openwebtorrent.com
```

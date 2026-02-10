// WebSocket + HTTP bridge to the Node.js WebTorrent backend

export type TorrentEvent =
  | { type: 'loading'; id: string; magnet: string }
  | { type: 'metadata'; id: string; name: string; files: FileInfo[] }
  | { type: 'ready'; id: string; name: string; fileName: string; fileSize: number; streamUrl: string }
  | { type: 'progress'; id: string; downloaded: number; total: number; progress: number; downloadSpeed: number; uploadSpeed: number; numPeers: number; timeRemaining?: number }
  | { type: 'done'; id: string }
  | { type: 'error'; id: string; message: string }
  | { type: 'stopped'; id: string }
  | { type: 'connected' }
  | { type: 'disconnected' };

export interface FileInfo {
  index: number;
  name: string;
  length: number;
  type: 'video' | 'audio' | 'other';
}

export interface AddResponse {
  id: string;
  streamUrl: string;
  name: string;
  ready: boolean;
}

type Listener = (event: TorrentEvent) => void;

export class TorrentBridge {
  private ws: WebSocket | null = null;
  private listeners: Set<Listener> = new Set();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  connect() {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${location.host}/ws`;

    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      this.emit({ type: 'connected' });
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.emit(data);
      } catch {
        // ignore malformed messages
      }
    };

    this.ws.onclose = () => {
      this.emit({ type: 'disconnected' });
      this.scheduleReconnect();
    };

    this.ws.onerror = () => {
      this.ws?.close();
    };
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 2000);
  }

  on(listener: Listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: TorrentEvent) {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  async addMagnet(magnet: string): Promise<AddResponse> {
    const res = await fetch('/api/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ magnet }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to add torrent');
    }
    return res.json();
  }

  async stop(torrentId: string): Promise<void> {
    await fetch(`/api/stop/${torrentId}`, { method: 'POST' });
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }
}

// Parse macOS .webloc file (XML plist) to extract URL
export function parseWebloc(xmlText: string): string | null {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const keys = doc.getElementsByTagName('key');
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].textContent === 'URL') {
      const next = keys[i].nextElementSibling;
      if (next && next.tagName === 'string') {
        return next.textContent;
      }
    }
  }
  return null;
}

import { TorrentBridge, parseWebloc, type TorrentEvent } from './torrent-bridge';
import { Player } from './player';
import './style.css';

// State machine
type State = 'EMPTY' | 'LOADING' | 'STREAMING' | 'POST_PLAY';

const app = document.getElementById('app')!;
const bridge = new TorrentBridge();

let state: State = 'EMPTY';
let currentTorrentId: string | null = null;
let player: Player | null = null;

// Render the correct view for current state
function render() {
  // Don't destroy player DOM during STREAMING ↔ POST_PLAY transitions
  if (state === 'POST_PLAY' && player) {
    // Keep player, overlay post-play UI
    removeOverlay();
    app.className = `app app--post_play`;
    renderPostPlay();
    return;
  }
  if (state === 'STREAMING' && player) {
    // Player already in DOM, just remove overlay
    removeOverlay();
    app.className = `app app--streaming`;
    return;
  }

  // For EMPTY and LOADING, full re-render
  if (player) {
    player.destroy();
    player = null;
  }
  app.innerHTML = '';
  app.className = `app app--${state.toLowerCase()}`;

  switch (state) {
    case 'EMPTY':
      renderEmpty();
      break;
    case 'LOADING':
      renderLoading();
      break;
    case 'STREAMING':
      renderStreaming();
      break;
  }
}

function removeOverlay() {
  const existing = app.querySelector('.post-play');
  if (existing) existing.remove();
}

function renderEmpty() {
  const dropzone = document.createElement('div');
  dropzone.className = 'dropzone';

  const icon = document.createElement('div');
  icon.className = 'dropzone__icon';
  icon.textContent = '▶';
  dropzone.appendChild(icon);

  const title = document.createElement('h1');
  title.className = 'dropzone__title';
  title.textContent = 'TorrentPlayer';
  dropzone.appendChild(title);

  const hint = document.createElement('p');
  hint.className = 'dropzone__hint';
  hint.textContent = 'Drop a .webloc file or paste a magnet link';
  dropzone.appendChild(hint);

  // Magnet link input
  const inputRow = document.createElement('div');
  inputRow.className = 'dropzone__input-row';

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'dropzone__input';
  input.placeholder = 'magnet:?xt=urn:btih:...';
  inputRow.appendChild(input);

  const goBtn = document.createElement('button');
  goBtn.className = 'dropzone__go';
  goBtn.textContent = 'Play';
  goBtn.onclick = () => {
    const magnet = input.value.trim();
    if (magnet) startMagnet(magnet);
  };
  inputRow.appendChild(goBtn);

  input.onkeydown = (e) => {
    if (e.key === 'Enter') {
      const magnet = input.value.trim();
      if (magnet) startMagnet(magnet);
    }
  };

  dropzone.appendChild(inputRow);

  // Drag and drop handlers
  dropzone.ondragover = (e) => {
    e.preventDefault();
    dropzone.classList.add('dropzone--active');
  };
  dropzone.ondragleave = () => {
    dropzone.classList.remove('dropzone--active');
  };
  dropzone.ondrop = (e) => {
    e.preventDefault();
    dropzone.classList.remove('dropzone--active');
    handleDrop(e);
  };

  app.appendChild(dropzone);
}

function renderLoading() {
  const loader = document.createElement('div');
  loader.className = 'loader';

  const spinner = document.createElement('div');
  spinner.className = 'loader__spinner';
  loader.appendChild(spinner);

  const text = document.createElement('p');
  text.className = 'loader__text';
  text.textContent = 'Connecting to peers...';
  text.id = 'loader-text';
  loader.appendChild(text);

  const peers = document.createElement('p');
  peers.className = 'loader__peers';
  peers.id = 'loader-peers';
  loader.appendChild(peers);

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'loader__cancel';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.onclick = () => {
    if (currentTorrentId) {
      bridge.stop(currentTorrentId);
    }
    transition('EMPTY');
  };
  loader.appendChild(cancelBtn);

  app.appendChild(loader);
}

function renderStreaming() {
  // Player is created and managed separately
  if (!player) {
    player = new Player(app);
    player.onEnded = () => transition('POST_PLAY');
    player.onError = (msg) => {
      showError(msg);
      cleanup();
      transition('EMPTY');
    };
  }
}

function renderPostPlay() {
  const postPlay = document.createElement('div');
  postPlay.className = 'post-play';

  const msg = document.createElement('h2');
  msg.className = 'post-play__title';
  msg.textContent = 'Playback finished';
  postPlay.appendChild(msg);

  const actions = document.createElement('div');
  actions.className = 'post-play__actions';

  const replayBtn = document.createElement('button');
  replayBtn.className = 'post-play__btn';
  replayBtn.textContent = 'Replay';
  replayBtn.onclick = () => {
    if (player) {
      player.load(player.currentSrc());
      player.play();
      transition('STREAMING');
    }
  };
  actions.appendChild(replayBtn);

  const newBtn = document.createElement('button');
  newBtn.className = 'post-play__btn post-play__btn--primary';
  newBtn.textContent = 'Load New';
  newBtn.onclick = () => {
    cleanup();
    transition('EMPTY');
  };
  actions.appendChild(newBtn);

  postPlay.appendChild(actions);
  app.appendChild(postPlay);
}

function transition(newState: State) {
  state = newState;
  render();
}

async function startMagnet(magnet: string) {
  if (!magnet.startsWith('magnet:')) {
    showError('Not a valid magnet link');
    return;
  }

  transition('LOADING');

  try {
    const res = await bridge.addMagnet(magnet);
    currentTorrentId = res.id;

    if (res.ready && res.streamUrl) {
      startPlayback(res.streamUrl);
    }
    // Otherwise wait for 'ready' WebSocket event
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to add torrent';
    showError(message);
    transition('EMPTY');
  }
}

function startPlayback(streamUrl: string) {
  transition('STREAMING');
  if (player) {
    player.load(streamUrl);
    player.play();
    player.setStreaming(true);
  }
}

function handleDrop(e: DragEvent) {
  // Check for text data first (magnet link dragged from browser)
  const textData = e.dataTransfer?.getData('text/plain') || e.dataTransfer?.getData('text/uri-list') || '';
  if (textData.startsWith('magnet:')) {
    startMagnet(textData.trim());
    return;
  }

  const files = e.dataTransfer?.files;
  if (!files || files.length === 0) {
    if (textData) {
      showError('Not a magnet link');
    }
    return;
  }

  const file = files[0];

  if (file.name.endsWith('.webloc')) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = reader.result as string;
      const url = parseWebloc(text);
      if (url && url.startsWith('magnet:')) {
        startMagnet(url);
      } else {
        showError('No magnet link found in .webloc file');
      }
    };
    reader.readAsText(file);
  } else if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
    // Plain text file — might contain a magnet link
    const reader = new FileReader();
    reader.onload = () => {
      const text = (reader.result as string).trim();
      if (text.startsWith('magnet:')) {
        startMagnet(text);
      } else {
        showError('No magnet link found in file');
      }
    };
    reader.readAsText(file);
  } else {
    showError('Drop a .webloc file or drag a magnet link');
  }
}

function cleanup() {
  if (currentTorrentId) {
    bridge.stop(currentTorrentId);
    currentTorrentId = null;
  }
  if (player) {
    player.destroy();
    player = null;
  }
}

function showError(message: string) {
  const existing = document.querySelector('.error-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'error-toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

// WebSocket event handler
bridge.on((event: TorrentEvent) => {
  // Only handle events for our current torrent
  if ('id' in event && event.id !== currentTorrentId) return;

  switch (event.type) {
    case 'ready': {
      if (state === 'LOADING') {
        startPlayback(event.streamUrl);
      }
      break;
    }

    case 'progress':
      if (state === 'LOADING') {
        const loaderText = document.getElementById('loader-text');
        const loaderPeers = document.getElementById('loader-peers');
        if (loaderText && event.numPeers > 0) {
          loaderText.textContent = 'Buffering...';
        }
        if (loaderPeers) {
          loaderPeers.textContent = `${event.numPeers} peer${event.numPeers !== 1 ? 's' : ''} · ${formatSpeed(event.downloadSpeed)}`;
        }
      }
      if (state === 'STREAMING' && player) {
        player.setDownloadProgress(event.progress);
      }
      break;

    case 'done':
      if (player) {
        player.setDownloadProgress(1);
        player.setStreaming(false);
      }
      break;

    case 'error':
      showError(event.message);
      if (state === 'LOADING') {
        transition('EMPTY');
      }
      break;
  }
});

function formatSpeed(bytesPerSec: number): string {
  if (bytesPerSec < 1024) return `${bytesPerSec} B/s`;
  if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
  return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
}

// Prevent browser default drag behavior globally (prevents navigation on drop)
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => {
  e.preventDefault();
  // If we're in EMPTY state and the drop lands outside the dropzone, still handle it
  if (state === 'EMPTY') {
    handleDrop(e);
  }
});

// Init
bridge.connect();
render();

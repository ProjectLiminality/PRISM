// Custom video player with controls and download progress overlay

export class Player {
  private container: HTMLElement;
  private video: HTMLVideoElement;
  private controls: HTMLElement;
  private playBtn: HTMLButtonElement;
  private seekBar: HTMLInputElement;
  private progressOverlay: HTMLElement;
  private timeDisplay: HTMLElement;
  private volumeBtn: HTMLButtonElement;
  private volumeSlider: HTMLInputElement;
  private fullscreenBtn: HTMLButtonElement;
  private statusDot: HTMLElement;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  onEnded: (() => void) | null = null;
  onError: ((message: string) => void) | null = null;

  constructor(parent: HTMLElement) {
    this.container = document.createElement('div');
    this.container.className = 'player';
    parent.appendChild(this.container);

    // Video element
    this.video = document.createElement('video');
    this.video.className = 'player__video';
    this.container.appendChild(this.video);

    // Controls bar
    this.controls = document.createElement('div');
    this.controls.className = 'player__controls';
    this.container.appendChild(this.controls);

    // Status indicator (pulsing teal dot)
    this.statusDot = document.createElement('div');
    this.statusDot.className = 'player__status-dot';
    this.controls.appendChild(this.statusDot);

    // Play/Pause
    this.playBtn = document.createElement('button');
    this.playBtn.className = 'player__btn';
    this.playBtn.textContent = '▶';
    this.playBtn.onclick = () => this.togglePlay();
    this.controls.appendChild(this.playBtn);

    // Seek bar wrapper (for progress overlay)
    const seekWrapper = document.createElement('div');
    seekWrapper.className = 'player__seek-wrapper';
    this.controls.appendChild(seekWrapper);

    // Download progress overlay
    this.progressOverlay = document.createElement('div');
    this.progressOverlay.className = 'player__download-progress';
    seekWrapper.appendChild(this.progressOverlay);

    // Seek bar
    this.seekBar = document.createElement('input');
    this.seekBar.type = 'range';
    this.seekBar.className = 'player__seek';
    this.seekBar.min = '0';
    this.seekBar.max = '1000';
    this.seekBar.value = '0';
    this.seekBar.oninput = () => {
      if (this.video.duration) {
        this.video.currentTime = (parseInt(this.seekBar.value) / 1000) * this.video.duration;
      }
    };
    seekWrapper.appendChild(this.seekBar);

    // Time display
    this.timeDisplay = document.createElement('span');
    this.timeDisplay.className = 'player__time';
    this.timeDisplay.textContent = '0:00 / 0:00';
    this.controls.appendChild(this.timeDisplay);

    // Volume button
    this.volumeBtn = document.createElement('button');
    this.volumeBtn.className = 'player__btn';
    this.volumeBtn.textContent = '🔊';
    this.volumeBtn.onclick = () => this.toggleMute();
    this.controls.appendChild(this.volumeBtn);

    // Volume slider
    this.volumeSlider = document.createElement('input');
    this.volumeSlider.type = 'range';
    this.volumeSlider.className = 'player__volume';
    this.volumeSlider.min = '0';
    this.volumeSlider.max = '100';
    this.volumeSlider.value = '100';
    this.volumeSlider.oninput = () => {
      this.video.volume = parseInt(this.volumeSlider.value) / 100;
      this.updateVolumeIcon();
    };
    this.controls.appendChild(this.volumeSlider);

    // Fullscreen
    this.fullscreenBtn = document.createElement('button');
    this.fullscreenBtn.className = 'player__btn';
    this.fullscreenBtn.textContent = '⛶';
    this.fullscreenBtn.onclick = () => this.toggleFullscreen();
    this.controls.appendChild(this.fullscreenBtn);

    // Video events
    this.video.ontimeupdate = () => this.updateSeek();
    this.video.onended = () => {
      this.playBtn.textContent = '▶';
      this.setStreaming(false);
      this.onEnded?.();
    };
    this.video.onclick = () => this.togglePlay();
    this.video.onerror = () => {
      const err = this.video.error;
      const msg = err ? `Playback error: ${err.message || 'unknown codec or format issue'}` : 'Playback error';
      this.onError?.(msg);
    };

    // Auto-hide controls
    this.container.onmousemove = () => this.showControls();
    this.container.onmouseleave = () => this.scheduleHide();
  }

  load(url: string) {
    this.video.src = url;
    this.video.load();
  }

  play() {
    this.video.play().catch(() => {
      // Autoplay blocked — user needs to interact
    });
    this.playBtn.textContent = '⏸';
  }

  private togglePlay() {
    if (this.video.paused) {
      this.video.play();
      this.playBtn.textContent = '⏸';
    } else {
      this.video.pause();
      this.playBtn.textContent = '▶';
    }
  }

  private toggleMute() {
    this.video.muted = !this.video.muted;
    this.updateVolumeIcon();
  }

  private updateVolumeIcon() {
    if (this.video.muted || this.video.volume === 0) {
      this.volumeBtn.textContent = '🔇';
    } else if (this.video.volume < 0.5) {
      this.volumeBtn.textContent = '🔉';
    } else {
      this.volumeBtn.textContent = '🔊';
    }
  }

  private toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      this.container.requestFullscreen();
    }
  }

  private updateSeek() {
    if (this.video.duration) {
      this.seekBar.value = String(Math.floor((this.video.currentTime / this.video.duration) * 1000));
      this.timeDisplay.textContent = `${formatTime(this.video.currentTime)} / ${formatTime(this.video.duration)}`;
    }
  }

  setDownloadProgress(fraction: number) {
    this.progressOverlay.style.width = `${fraction * 100}%`;
  }

  setStreaming(active: boolean) {
    this.statusDot.classList.toggle('player__status-dot--active', active);
  }

  private showControls() {
    this.controls.classList.add('player__controls--visible');
    this.scheduleHide();
  }

  private scheduleHide() {
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => {
      if (!this.video.paused) {
        this.controls.classList.remove('player__controls--visible');
      }
    }, 3000);
  }

  currentSrc(): string {
    return this.video.src;
  }

  destroy() {
    this.video.pause();
    this.video.src = '';
    this.container.remove();
  }
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

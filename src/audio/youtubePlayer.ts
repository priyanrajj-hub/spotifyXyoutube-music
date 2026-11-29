declare global {
  interface Window {
    YT?: {
      Player: new (
        el: string | HTMLElement,
        opts: {
          height?: string;
          width?: string;
          videoId?: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (e: { target: YTPlayer }) => void;
            onStateChange?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayer;
      PlayerState?: { ENDED: number; PLAYING: number; PAUSED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayer {
  loadVideoById(id: string): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(vol: number): void;
  setPlaybackRate(rate: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
}

class YouTubeEmbedBridge {
  private player: YTPlayer | null = null;
  private readyPromise: Promise<YTPlayer> | null = null;
  private onEndedCb: (() => void) | null = null;

  public setOnEnded(cb: () => void) {
    this.onEndedCb = cb;
  }

  public setVideoVisible(visible: boolean) {
    const el = document.getElementById('aizen-yt-embed-host');
    if (!el) return;
    if (visible) {
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.width = '320px';
      el.style.height = '180px';
      el.style.bottom = '96px';
      el.style.right = '24px';
      el.style.border = '2px solid #00f5d4';
      el.style.boxShadow = '0 0 28px rgba(0, 245, 212, 0.45)';
    } else {
      el.style.opacity = '0.01';
      el.style.pointerEvents = 'none';
      el.style.width = '200px';
      el.style.height = '112px';
      el.style.border = 'none';
      el.style.boxShadow = 'none';
    }
  }

  private ensurePlayer(): Promise<YTPlayer> {
    if (this.player) return Promise.resolve(this.player);
    if (this.readyPromise) return this.readyPromise;

    this.readyPromise = new Promise((resolve) => {
      const mount = () => {
        let el = document.getElementById('aizen-yt-embed-host');
        if (!el) {
          el = document.createElement('div');
          el.id = 'aizen-yt-embed-host';
          el.style.position = 'fixed';
          el.style.bottom = '88px';
          el.style.right = '16px';
          el.style.width = '200px';
          el.style.height = '112px';
          el.style.zIndex = '40';
          el.style.borderRadius = '12px';
          el.style.overflow = 'hidden';
          el.style.opacity = '0.01';
          el.style.pointerEvents = 'none';
          document.body.appendChild(el);
        }

        const inner = document.createElement('div');
        inner.id = 'aizen-yt-player-frame';
        el.appendChild(inner);

        const p = new window.YT!.Player(inner, {
          height: '112',
          width: '200',
          playerVars: { autoplay: 1, controls: 1, playsinline: 1 },
          events: {
            onReady: () => {
              this.player = p;
              resolve(p);
            },
            onStateChange: (ev) => {
              if (ev.data === 0 && this.onEndedCb) {
                this.onEndedCb();
              }
            },
          },
        });
      };

      if (window.YT?.Player) {
        mount();
      } else {
        window.onYouTubeIframeAPIReady = mount;
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(script);
      }
    });

    return this.readyPromise;
  }

  public async play(videoId: string): Promise<void> {
    const p = await this.ensurePlayer();
    p.loadVideoById(videoId);
    p.playVideo();
  }

  public pause(): void {
    this.player?.pauseVideo();
  }

  public resume(): void {
    this.player?.playVideo();
  }

  public seek(sec: number): void {
    this.player?.seekTo(Math.max(0, sec), true);
  }

  public setVolume(vol0to1: number): void {
    this.player?.setVolume(Math.round(vol0to1 * 100));
  }

  public setPlaybackRate(rate: number): void {
    this.player?.setPlaybackRate(rate);
  }

  public getCurrentTime(): number {
    return this.player?.getCurrentTime() || 0;
  }

  public getDuration(): number {
    return this.player?.getDuration() || 0;
  }
}

export const youtubeBridge = new YouTubeEmbedBridge();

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
            onError?: (e: { data: number }) => void;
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
  loadPlaylist(opts: { listType: string; list: string; index?: number }): void;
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
  private currentQuery: string | null = null;

  public setOnEnded(cb: () => void) {
    this.onEndedCb = cb;
  }

  public setVideoVisible(visible: boolean, rect?: { top: number; left: number; width: number; height: number }) {
    const el = document.getElementById('aizen-yt-embed-host');
    if (!el) return;
    const slot = document.getElementById('aizen-video-slot');
    const targetRect = rect || (slot ? slot.getBoundingClientRect() : null);

    if (visible && targetRect && targetRect.width > 0 && targetRect.height > 0) {
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.position = 'fixed';
      el.style.top = `${targetRect.top}px`;
      el.style.left = `${targetRect.left}px`;
      el.style.bottom = 'auto';
      el.style.right = 'auto';
      el.style.width = `${targetRect.width}px`;
      el.style.height = `${targetRect.height}px`;
      el.style.border = '2px solid #00f5d4';
      el.style.boxShadow = '0 0 32px rgba(0, 245, 212, 0.45)';
      el.style.borderRadius = '24px';
      el.style.zIndex = '35';
    } else {
      el.style.opacity = '0.01';
      el.style.pointerEvents = 'none';
      el.style.position = 'fixed';
      el.style.top = 'auto';
      el.style.left = 'auto';
      el.style.bottom = '-9999px';
      el.style.right = '-9999px';
      el.style.width = '1px';
      el.style.height = '1px';
      el.style.border = 'none';
      el.style.boxShadow = 'none';
      el.style.zIndex = '10';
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
          el.style.bottom = '-9999px';
          el.style.right = '-9999px';
          el.style.width = '1px';
          el.style.height = '1px';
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
          playerVars: {
            autoplay: 1,
            controls: 1,
            playsinline: 1,
            origin: window.location.origin,
            enablejsapi: 1,
            rel: 0,
          },
          events: {
            onReady: () => {
              this.player = p;
              resolve(p);
            },
            onStateChange: (ev) => {
              // 0 is ENDED
              if (ev.data === 0 && this.onEndedCb) {
                this.onEndedCb();
              }
            },
            onError: (err) => {
              console.warn('YouTube IFrame player error code:', err?.data);
              // Fallback to search playlist if video ID had embed restrictions
              if (this.currentQuery && err?.data && (err.data === 101 || err.data === 150)) {
                try {
                  p.loadPlaylist({ listType: 'search', list: this.currentQuery });
                } catch {
                  // ignore
                }
              }
            },
          },
        });
      };

      if (window.YT?.Player) {
        mount();
      } else {
        window.onYouTubeIframeAPIReady = mount;
        if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
          const script = document.createElement('script');
          script.src = 'https://www.youtube.com/iframe_api';
          document.head.appendChild(script);
        }
      }
    });

    return this.readyPromise;
  }

  public async play(videoId: string, fallbackQuery?: string): Promise<void> {
    this.currentQuery = fallbackQuery || null;
    const p = await this.ensurePlayer();
    p.loadVideoById(videoId);
    p.playVideo();
  }

  public async playSearch(query: string): Promise<void> {
    this.currentQuery = query;
    const p = await this.ensurePlayer();
    try {
      if (typeof p.loadPlaylist === 'function') {
        p.loadPlaylist({ listType: 'search', list: query });
        p.playVideo();
      }
    } catch {
      // ignore
    }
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

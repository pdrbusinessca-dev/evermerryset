"use client";
import Image from "next/image";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";
import type { ProductVideo } from "@/config/product-video";

export type GalleryVideoHandle = { pause: () => void };

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const glassBtn =
  "flex size-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-md transition-[background-color,transform] duration-200 hover:bg-white/25 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-candle";

/**
 * The product video as one gallery slide. Nothing is downloaded until the
 * customer presses play (preload="none", poster only). No autoplay, sound only
 * after a deliberate tap. Glass controls: play/pause, progress, mute + volume,
 * fullscreen, and a way back to the photos.
 */
export const GalleryVideo = forwardRef<GalleryVideoHandle, { video: ProductVideo; onBackToPhotos: () => void; active: boolean }>(function GalleryVideo(
  { video, onBackToPhotos, active },
  ref,
) {
  const frame = useRef<HTMLDivElement>(null);
  const el = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState<number>(video.durationSeconds);
  const [full, setFull] = useState(false);

  useImperativeHandle(ref, () => ({ pause: () => el.current?.pause() }), []);

  // Leaving the slide (swipe, arrows, thumbnails) pauses the video.
  useEffect(() => {
    if (!active) el.current?.pause();
  }, [active]);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggle = () => {
    const v = el.current;
    if (!v) return;
    if (v.paused) {
      setStarted(true);
      void v.play().catch(() => setPlaying(false));
    } else v.pause();
  };
  const setVol = (x: number) => {
    const v = el.current;
    if (!v) return;
    v.volume = x;
    v.muted = x === 0;
    setVolume(x);
    setMuted(x === 0);
  };
  const toggleMute = () => {
    const v = el.current;
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted && v.volume === 0) v.volume = 1;
    setMuted(v.muted);
    setVolume(v.volume);
  };
  const toggleFull = async () => {
    const f = frame.current;
    const v = el.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!f || !v) return;
    if (document.fullscreenElement) return void document.exitFullscreen();
    if (f.requestFullscreen) return void f.requestFullscreen().catch(() => v.webkitEnterFullscreen?.());
    v.webkitEnterFullscreen?.(); // iPhone Safari: native video fullscreen
  };

  return (
    <div
      ref={frame}
      className={`group/video relative h-full w-full overflow-hidden bg-night ${full ? "" : "sm:rounded-(--radius-media)"}`}
      data-testid="gallery-video"
      data-state={playing ? "playing" : started ? "paused" : "idle"}
    >
      <video
        ref={el}
        className="absolute inset-0 h-full w-full object-contain"
        poster={video.poster}
        preload="none"
        playsInline
        controlsList="nodownload"
        aria-label={video.title}
        width={video.width}
        height={video.height}
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onVolumeChange={(e) => {
          setMuted(e.currentTarget.muted);
          setVolume(e.currentTarget.volume);
        }}
      >
        {video.sources.map((s) => (
          <source key={s.src} src={s.src} type={s.type} {...("media" in s ? { media: s.media } : {})} />
        ))}
      </video>

      {/* Before the first play: poster with one large glass play button. */}
      {!started && (
        <button
          type="button"
          onClick={toggle}
          className="absolute inset-0 grid place-items-center bg-gradient-to-t from-night/45 via-transparent to-transparent"
          aria-label="Play the product video"
          data-testid="video-play-large"
        >
          <span className="flex size-[4.5rem] items-center justify-center rounded-full border border-white/40 bg-white/20 shadow-[0_18px_40px_-16px_rgb(0_0_0/0.6)] backdrop-blur-md transition-transform duration-300 group-hover/video:scale-105 sm:size-20">
            <svg aria-hidden viewBox="0 0 24 24" className="ml-1 size-8 fill-white">
              <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
            </svg>
          </span>
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-night/60 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            Watch the video · {fmt(video.durationSeconds)}
          </span>
        </button>
      )}

      {/* Back to the photos */}
      <button type="button" onClick={onBackToPhotos} className={`${glassBtn} absolute left-3 top-3 h-9 w-auto gap-1.5 px-3.5 text-xs font-semibold`} data-testid="video-back">
        <svg aria-hidden viewBox="0 0 20 20" className="size-4 fill-none stroke-current" strokeWidth="1.8">
          <rect x="3" y="4" width="14" height="12" rx="2" />
          <path d="M3 13l4-4 3 3 2-2 5 5" />
        </svg>
        Photos
      </button>

      {/* Control bar */}
      {started && (
        <div
          className={`absolute inset-x-2 bottom-2 flex items-center gap-2 rounded-full border border-white/20 bg-night/45 p-1.5 pr-3 backdrop-blur-xl transition-opacity duration-300 sm:inset-x-3 sm:bottom-3 ${
            playing ? "opacity-100 sm:opacity-0 sm:group-hover/video:opacity-100 sm:group-focus-within/video:opacity-100" : "opacity-100"
          }`}
          data-testid="video-controls"
        >
          <button type="button" onClick={toggle} className={glassBtn} aria-label={playing ? "Pause video" : "Play video"} data-testid="video-toggle">
            {playing ? (
              <svg aria-hidden viewBox="0 0 24 24" className="size-4.5 fill-white">
                <rect x="6" y="5" width="4" height="14" rx="1.2" />
                <rect x="14" y="5" width="4" height="14" rx="1.2" />
              </svg>
            ) : (
              <svg aria-hidden viewBox="0 0 24 24" className="ml-0.5 size-4.5 fill-white">
                <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
              </svg>
            )}
          </button>
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.1}
            value={time}
            onChange={(e) => {
              if (el.current) el.current.currentTime = Number(e.target.value);
            }}
            aria-label="Video position"
            aria-valuetext={`${fmt(time)} of ${fmt(duration)}`}
            className="em-range min-w-0 flex-1"
            style={{ "--p": `${(time / (duration || 1)) * 100}%` } as CSSProperties}
          />
          <span className="shrink-0 text-[0.75rem] font-medium tabular-nums text-white/90">
            {fmt(time)} / {fmt(duration)}
          </span>
          <button type="button" onClick={toggleMute} className={glassBtn} aria-label={muted ? "Unmute" : "Mute"} data-testid="video-mute">
            <svg aria-hidden viewBox="0 0 24 24" className="size-4.5 fill-none stroke-white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="white" stroke="none" />
              {muted ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />}
            </svg>
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => setVol(Number(e.target.value))}
            aria-label="Volume"
            className="em-range hidden w-20 sm:block"
            style={{ "--p": `${(muted ? 0 : volume) * 100}%` } as CSSProperties}
            data-testid="video-volume"
          />
          <button type="button" onClick={toggleFull} className={glassBtn} aria-label={full ? "Exit full screen" : "Full screen"} data-testid="video-fullscreen">
            <svg aria-hidden viewBox="0 0 24 24" className="size-4.5 fill-none stroke-white" strokeWidth="1.8" strokeLinecap="round">
              {full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
            </svg>
          </button>
        </div>
      )}
    </div>
  );
});

/** Thumbnail for the video: poster with a small glass play badge. */
export function VideoThumb({ video }: { video: ProductVideo }) {
  return (
    <>
      <Image src={video.poster} alt="" fill sizes="(min-width: 640px) 84px, 64px" className="object-cover" />
      {/* Soft bottom shade so the badge reads, no dark square over the poster. */}
      <span className="absolute inset-0 bg-gradient-to-t from-night/35 via-transparent to-transparent" />
      <span className="absolute inset-0 grid place-items-center">
        <span className="flex size-7 items-center justify-center rounded-full border border-white/70 bg-white/35 shadow-[0_4px_12px_-4px_rgba(14,36,29,0.5)] backdrop-blur-md sm:size-8">
          <svg aria-hidden viewBox="0 0 24 24" className="ml-0.5 size-3.5 fill-white drop-shadow-[0_1px_1px_rgba(14,36,29,0.4)] sm:size-4">
            <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
          </svg>
        </span>
      </span>
      <span aria-hidden className="absolute bottom-1 right-1 rounded-full bg-white/80 px-1.5 text-[0.625rem] font-semibold leading-4 tabular-nums text-pine backdrop-blur-sm">
        {fmt(video.durationSeconds)}
      </span>
    </>
  );
}

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '@/lib/stores/app-store';
import { cn } from '@/lib/utils';
import { resolvePlayableSubtitles } from '@/lib/subtitles';

interface RealVideoPlayerProps {
  channelId: string;
  className?: string;
  controls?: boolean;
  muted?: boolean;
  autoPlay?: boolean;
  showSubtitlePicker?: boolean;
}

/**
 * MVP playout: real HTML5 video + WebVTT soft subtitles from asset tracks / channel policy.
 */
export function RealVideoPlayer({
  channelId,
  className,
  controls = false,
  muted = false,
  autoPlay = true,
  showSubtitlePicker = true,
}: RealVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const session = useAppStore((s) => s.playoutSessions.find((p) => p.channelId === channelId));
  const channel = useAppStore((s) => s.channels.find((c) => c.id === channelId));
  const assets = useAppStore((s) => s.assets);
  const reportPlayoutProgress = useAppStore((s) => s.reportPlayoutProgress);
  const advancePlayout = useAppStore((s) => s.advancePlayout);
  const loadPlaylistItem = useAppStore((s) => s.loadPlaylistItem);
  const ensurePlayoutSession = useAppStore((s) => s.ensurePlayoutSession);

  const src = session?.currentSrc;
  const asset = assets.find((a) => a.id === session?.currentAssetId);
  const subTracks = useMemo(
    () => resolvePlayableSubtitles(asset, channel),
    [asset, channel]
  );

  const defaultLang =
    channel?.defaultSubtitleLanguage ||
    subTracks.find((t) => t.isDefault)?.language ||
    subTracks[0]?.language ||
    'off';

  const [subLang, setSubLang] = useState<string>(defaultLang);
  const playing = session?.status === 'playing' || session?.status === 'emergency';
  const paused = session?.status === 'paused';
  const isAd =
    session?.currentAssetName?.startsWith('AD ·') ||
    session?.currentAssetName?.toLowerCase().includes('samplelib');

  useEffect(() => {
    ensurePlayoutSession(channelId);
    if (!session?.currentSrc) {
      loadPlaylistItem(channelId, session?.currentIndex ?? 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId]);

  // Reset / apply default language when asset or channel policy changes
  useEffect(() => {
    if (!channel?.subtitlesEnabled || isAd) {
      setSubLang('off');
      return;
    }
    const preferred =
      channel.defaultSubtitleLanguage &&
      subTracks.some((t) => t.language === channel.defaultSubtitleLanguage)
        ? channel.defaultSubtitleLanguage
        : subTracks[0]?.language || 'off';
    setSubLang(preferred);
  }, [session?.currentAssetId, channel?.id, channel?.defaultSubtitleLanguage, channel?.subtitlesEnabled, subTracks, isAd]);

  // Load source when it changes
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !src) return;
    if (v.getAttribute('data-src') !== src) {
      v.setAttribute('data-src', src);
      v.src = src;
      v.load();
      if (playing && autoPlay) {
        v.play().catch(() => {});
      }
    }
  }, [src, playing, autoPlay]);

  // Apply text track mode
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const tracks = v.textTracks;
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i];
      const lang = t.language || '';
      t.mode = subLang !== 'off' && lang === subLang ? 'showing' : 'disabled';
    }
  }, [subLang, src, subTracks]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (playing && autoPlay) {
      v.play().catch(() => {});
    } else if (paused || session?.status === 'stopped') {
      v.pause();
    }
  }, [playing, paused, session?.status, autoPlay]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const onTime = () => {
      reportPlayoutProgress(channelId, v.currentTime, Number.isFinite(v.duration) ? v.duration : undefined);
    };
    const onEnded = () => advancePlayout(channelId);
    const onLoaded = () => {
      if (Number.isFinite(v.duration)) {
        reportPlayoutProgress(channelId, v.currentTime, v.duration);
      }
    };
    const onError = () => setTimeout(() => advancePlayout(channelId), 800);

    v.addEventListener('timeupdate', onTime);
    v.addEventListener('ended', onEnded);
    v.addEventListener('loadedmetadata', onLoaded);
    v.addEventListener('error', onError);
    return () => {
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('ended', onEnded);
      v.removeEventListener('loadedmetadata', onLoaded);
      v.removeEventListener('error', onError);
    };
  }, [channelId, reportPlayoutProgress, advancePlayout]);

  return (
    <div className={cn('relative overflow-hidden bg-black', className)}>
      {src ? (
        <video
          ref={videoRef}
          className="h-full w-full object-contain"
          playsInline
          controls={controls}
          muted={muted}
          crossOrigin="anonymous"
        >
          {!isAd &&
            subTracks.map((t) =>
              t.src ? (
                <track
                  key={t.id}
                  kind="subtitles"
                  srcLang={t.language}
                  label={t.label || t.language}
                  src={t.src}
                  default={t.language === (channel?.defaultSubtitleLanguage || 'vi')}
                />
              ) : null
            )}
        </video>
      ) : (
        <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-2 p-4 text-center text-white/80">
          <div className="text-sm font-medium">No playable source</div>
          <div className="max-w-sm text-[11px] text-white/50">
            Add assets with video URLs and put them on this channel&apos;s schedule, then Start Channel.
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap items-center gap-1.5">
        {channel?.status === 'ON_AIR' && playing && (
          <span className="flex items-center gap-1 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            ON AIR
          </span>
        )}
        <span className="rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-white/90">
          MVP · Queue
        </span>
        {channel?.subtitlesEnabled && !isAd && subTracks.length > 0 && (
          <span className="rounded bg-sky-600/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
            SUB · {subTracks.map((t) => t.language).join('/')}
          </span>
        )}
      </div>

      {showSubtitlePicker && channel?.subtitlesEnabled && !isAd && subTracks.length > 0 && (
        <div className="absolute right-2 top-2 z-10">
          <select
            value={subLang}
            onChange={(e) => setSubLang(e.target.value)}
            className="rounded border border-white/20 bg-black/70 px-1.5 py-1 text-[10px] text-white outline-none"
            title="Subtitles"
          >
            <option value="off">Subs off</option>
            {subTracks.map((t) => (
              <option key={t.id} value={t.language}>
                {t.label || t.language}
              </option>
            ))}
          </select>
        </div>
      )}

      {session?.currentAssetName && (
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-end justify-between gap-2">
          <div className="min-w-0 truncate rounded bg-black/55 px-2 py-1 text-[11px] text-white">
            {session.currentAssetName}
          </div>
          {isAd && (
            <span className="shrink-0 rounded bg-orange-500 px-2 py-1 text-[10px] font-bold text-white shadow">
              AD · QUẢNG CÁO
            </span>
          )}
        </div>
      )}
    </div>
  );
}

import type { Channel, MediaAsset, SubtitleTrack } from './types';
import { generateId } from './utils';

export const SUBTITLE_LANG_OPTIONS = [
  { code: 'vi', label: 'Vietnamese' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: 'Chinese' },
  { code: 'ko', label: 'Korean' },
  { code: 'ja', label: 'Japanese' },
  { code: 'th', label: 'Thai' },
] as const;

/** Build a data: URL for WebVTT (works with HTML5 <track>). */
export function vttToDataUrl(vtt: string): string {
  return `data:text/vtt;charset=utf-8,${encodeURIComponent(vtt)}`;
}

export function formatVttTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function buildSimpleVtt(
  cues: { start: number; end: number; text: string }[]
): string {
  const lines = ['WEBVTT', ''];
  cues.forEach((c, i) => {
    lines.push(String(i + 1));
    lines.push(`${formatVttTime(c.start)} --> ${formatVttTime(c.end)}`);
    lines.push(c.text);
    lines.push('');
  });
  return lines.join('\n');
}

/** Demo bilingual cues for a given duration (capped). */
export function sampleCuesForLanguage(
  language: string,
  durationSec: number
): { start: number; end: number; text: string }[] {
  const d = Math.min(Math.max(durationSec, 8), 120);
  const mid = Math.floor(d / 2);
  if (language === 'vi') {
    return [
      { start: 0.2, end: Math.min(4, d - 0.5), text: 'Phụ đề tiếng Việt · FAST Demo' },
      { start: Math.min(4.2, d - 3), end: Math.min(8, d - 0.2), text: 'Kênh linear · multi-language subtitles' },
      {
        start: Math.min(mid, d - 4),
        end: Math.min(mid + 4, d - 0.1),
        text: 'Nội dung đang phát trên FAST Channel',
      },
    ].filter((c) => c.end > c.start);
  }
  if (language === 'en') {
    return [
      { start: 0.2, end: Math.min(4, d - 0.5), text: 'English subtitles · FAST Demo' },
      { start: Math.min(4.2, d - 3), end: Math.min(8, d - 0.2), text: 'Linear channel · soft WebVTT tracks' },
      {
        start: Math.min(mid, d - 4),
        end: Math.min(mid + 4, d - 0.1),
        text: 'Now playing on your FAST channel',
      },
    ].filter((c) => c.end > c.start);
  }
  return [
    { start: 0.5, end: Math.min(5, d - 0.5), text: `[${language}] Subtitle track sample` },
  ];
}

export function createSubtitleTrack(
  language: string,
  opts?: Partial<SubtitleTrack> & { durationSec?: number }
): SubtitleTrack {
  const label =
    opts?.label ||
    SUBTITLE_LANG_OPTIONS.find((l) => l.code === language)?.label ||
    language;
  const durationSec = opts?.durationSec ?? 60;
  const vttContent =
    opts?.vttContent ||
    buildSimpleVtt(sampleCuesForLanguage(language, durationSec));
  const src = opts?.src || vttToDataUrl(vttContent);
  return {
    id: opts?.id || generateId('sub'),
    language,
    label,
    format: opts?.format || 'WebVTT',
    forced: opts?.forced ?? false,
    src,
    vttContent,
    isDefault: opts?.isDefault,
  };
}

/** Attach default vi+en sample subs if asset has none (for demo playability). */
export function ensureSampleSubtitles(asset: MediaAsset): MediaAsset {
  if (asset.subtitleTracks?.some((t) => t.src || t.vttContent)) return asset;
  const dur = asset.duration || 60;
  return {
    ...asset,
    subtitleTracks: [
      createSubtitleTrack('vi', { durationSec: dur, isDefault: true }),
      createSubtitleTrack('en', { durationSec: dur }),
    ],
  };
}

/** Tracks available for a channel given asset + channel policy. */
export function resolvePlayableSubtitles(
  asset: MediaAsset | undefined,
  channel: Channel | undefined
): SubtitleTrack[] {
  if (!channel?.subtitlesEnabled) return [];
  const tracks = (asset?.subtitleTracks || []).filter((t) => t.src || t.vttContent);
  if (!tracks.length) return [];
  const allowed = new Set(channel.subtitleLanguages || [channel.language, 'en']);
  const filtered = tracks.filter((t) => allowed.has(t.language));
  return (filtered.length ? filtered : tracks).map((t) => ({
    ...t,
    src: t.src || (t.vttContent ? vttToDataUrl(t.vttContent) : undefined),
  }));
}

export function parseVttFileText(text: string): string {
  const trimmed = text.trim();
  if (!trimmed.toUpperCase().startsWith('WEBVTT')) {
    return `WEBVTT\n\n${trimmed}`;
  }
  return trimmed;
}

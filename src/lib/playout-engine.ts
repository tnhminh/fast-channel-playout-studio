import type { MediaAsset, Schedule, ScheduleItem, Channel } from './types';

export interface PlaylistEntry {
  index: number;
  item: ScheduleItem;
  asset?: MediaAsset;
  src?: string;
  title: string;
  duration: number;
  playable: boolean;
}

/** Build ordered playable queue from channel schedule (skips items without video src). */
export function buildPlaylist(
  schedule: Schedule | undefined,
  assets: MediaAsset[]
): PlaylistEntry[] {
  if (!schedule?.items?.length) return [];
  const sorted = [...schedule.items].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );
  return sorted.map((item, index) => {
    const asset = assets.find((a) => a.id === item.assetId);
    const src = asset?.src;
    return {
      index,
      item,
      asset,
      src,
      title: item.assetName,
      duration: asset?.duration || item.duration,
      playable: Boolean(src),
    };
  });
}

/** Prefer playable entries; re-index 0..n-1 for the queue player. */
export function playablePlaylist(entries: PlaylistEntry[]): PlaylistEntry[] {
  const playable = entries.filter((e) => e.playable);
  const list = playable.length ? playable : entries;
  return list.map((e, index) => ({ ...e, index }));
}

export function resolveEntry(
  entries: PlaylistEntry[],
  index: number
): PlaylistEntry | undefined {
  if (!entries.length) return undefined;
  const i = ((index % entries.length) + entries.length) % entries.length;
  return entries[i];
}

export function nextIndex(
  entries: PlaylistEntry[],
  current: number,
  loop: boolean
): number | null {
  if (!entries.length) return null;
  const next = current + 1;
  if (next < entries.length) return next;
  return loop ? 0 : null;
}

export function channelCanPlay(
  channel: Channel | undefined,
  entries: PlaylistEntry[]
): { ok: boolean; reason?: string } {
  if (!channel) return { ok: false, reason: 'No channel selected' };
  if (!entries.length) return { ok: false, reason: 'No schedule items — build a schedule first' };
  if (!entries.some((e) => e.playable)) {
    return { ok: false, reason: 'No playable video URLs on scheduled assets' };
  }
  return { ok: true };
}

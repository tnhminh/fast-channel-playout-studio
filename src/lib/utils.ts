import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO, addSeconds, differenceInSeconds } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatDurationLong(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const parts: string[] = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (s > 0 || parts.length === 0) parts.push(`${s}s`);
  return parts.join(' ');
}

export function formatTime(iso: string): string {
  try {
    return format(parseISO(iso), 'HH:mm:ss');
  } catch {
    return iso;
  }
}

export function formatTimeShort(iso: string): string {
  try {
    return format(parseISO(iso), 'HH:mm');
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return format(parseISO(iso), 'yyyy-MM-dd HH:mm:ss');
  } catch {
    return iso;
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-US').format(n);
}

export function formatBitrate(kbps: number): string {
  if (kbps >= 1000) return `${(kbps / 1000).toFixed(1)} Mbps`;
  return `${kbps} kbps`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export function secondsToISO(baseDate: string, secondsFromMidnight: number): string {
  const d = new Date(`${baseDate}T00:00:00`);
  return addSeconds(d, secondsFromMidnight).toISOString();
}

export function getSecondsFromMidnight(iso: string): number {
  const d = parseISO(iso);
  return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
}

export function getPositionInItem(startISO: string, now: Date = new Date()): number {
  return Math.max(0, differenceInSeconds(now, parseISO(startISO)));
}

export function statusColor(status: string): string {
  const map: Record<string, string> = {
    ON_AIR: 'text-status-onair',
    STARTING: 'text-status-warning',
    OFFLINE: 'text-muted-foreground',
    WARNING: 'text-status-warning',
    ERROR: 'text-status-error',
    LIVE: 'text-status-onair',
    STANDBY: 'text-muted-foreground',
    DEGRADED: 'text-status-warning',
    DOWN: 'text-status-error',
    healthy: 'text-status-onair',
    warning: 'text-status-warning',
    critical: 'text-status-error',
    unknown: 'text-muted-foreground',
    PASSED: 'text-status-onair',
    PROCESSING: 'text-status-info',
    FAILED: 'text-status-error',
    INFO: 'text-status-info',
    DEBUG: 'text-muted-foreground',
    CRITICAL: 'text-status-error',
    playing: 'text-status-onair',
    paused: 'text-status-warning',
    stopped: 'text-muted-foreground',
    scheduled: 'text-status-info',
    triggered: 'text-status-warning',
    completed: 'text-status-onair',
    cancelled: 'text-muted-foreground',
    failed: 'text-status-error',
    draft: 'text-muted-foreground',
    validated: 'text-status-info',
    published: 'text-status-onair',
    live: 'text-status-onair',
  };
  return map[status] || 'text-muted-foreground';
}

export function statusBg(status: string): string {
  const map: Record<string, string> = {
    ON_AIR: 'bg-emerald-50 text-status-onair border-emerald-200',
    STARTING: 'bg-amber-50 text-status-warning border-amber-200',
    OFFLINE: 'bg-slate-100 text-muted-foreground border-slate-200',
    WARNING: 'bg-amber-50 text-status-warning border-amber-200',
    ERROR: 'bg-red-50 text-status-error border-red-200',
    LIVE: 'bg-emerald-50 text-status-onair border-emerald-200',
    healthy: 'bg-emerald-50 text-status-onair border-emerald-200',
    warning: 'bg-amber-50 text-status-warning border-amber-200',
    critical: 'bg-red-50 text-status-error border-red-200',
    PASSED: 'bg-emerald-50 text-status-onair border-emerald-200',
    PROCESSING: 'bg-sky-50 text-status-info border-sky-200',
    FAILED: 'bg-red-50 text-status-error border-red-200',
    program: 'bg-sky-50 text-track-program border-sky-200',
    promo: 'bg-violet-50 text-track-promo border-violet-200',
    ad_break: 'bg-orange-50 text-track-ad border-orange-200',
    filler: 'bg-slate-100 text-track-filler border-slate-200',
    live: 'bg-emerald-50 text-track-live border-emerald-200',
    movie: 'bg-sky-50 text-track-program border-sky-200',
    series: 'bg-sky-50 text-track-program border-sky-200',
    episode: 'bg-sky-50 text-track-program border-sky-200',
    clip: 'bg-sky-50 text-status-info border-sky-200',
    bumper: 'bg-violet-50 text-track-promo border-violet-200',
    advertisement: 'bg-orange-50 text-track-ad border-orange-200',
  };
  return map[status] || 'bg-slate-100 text-muted-foreground border-slate-200';
}

export function itemTypeColor(type: string): string {
  const map: Record<string, string> = {
    program: 'bg-track-program',
    promo: 'bg-track-promo',
    ad_break: 'bg-track-ad',
    filler: 'bg-track-filler',
    live: 'bg-track-live',
  };
  return map[type] || 'bg-muted';
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomFloat(min: number, max: number, decimals = 1): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

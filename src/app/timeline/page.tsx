'use client';

import { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Magnet } from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import { useClientNow } from '@/lib/hooks/use-client-now';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  formatDuration,
  formatTimeShort,
  itemTypeColor,
  cn,
  getSecondsFromMidnight,
} from '@/lib/utils';
import type { ScheduleItem } from '@/lib/types';

const TRACKS = [
  { id: 'video', label: 'Video Track', height: 56 },
  { id: 'graphics', label: 'Graphics Track', height: 40 },
  { id: 'ad_break', label: 'Ad Break Track', height: 40 },
  { id: 'scte35', label: 'SCTE-35 Track', height: 36 },
  { id: 'overlay', label: 'Overlay Track', height: 36 },
] as const;

export default function TimelinePage() {
  const channels = useAppStore((s) => s.channels);
  const selectedChannelId = useAppStore((s) => s.selectedChannelId);
  const setSelectedChannelId = useAppStore((s) => s.setSelectedChannelId);
  const getSchedule = useAppStore((s) => s.getSchedule);
  const selectedScheduleItemId = useAppStore((s) => s.selectedScheduleItemId);
  const setSelectedScheduleItemId = useAppStore((s) => s.setSelectedScheduleItemId);
  const scte35Events = useAppStore((s) => s.scte35Events);

  const [zoom, setZoom] = useState(1); // px per second scale factor
  const [snap, setSnap] = useState(true);
  const now = useClientNow(500);
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    item: ScheduleItem;
  } | null>(null);

  const schedule = getSchedule(selectedChannelId);
  const pxPerSec = 0.08 * zoom; // at zoom 1, ~288 px per hour
  const totalWidth = 86400 * pxPerSec;

  const playheadX = now ? getSecondsFromMidnight(now.toISOString()) * pxPerSec : 0;

  const trackItems = useMemo(() => {
    const items = schedule?.items || [];
    const map: Record<string, ScheduleItem[]> = {
      video: [],
      graphics: [],
      ad_break: [],
      scte35: [],
      overlay: [],
    };
    items.forEach((it) => {
      if (it.type === 'ad_break') map.ad_break.push(it);
      else if (it.type === 'promo') map.overlay.push(it);
      else map.video.push(it);
    });
    // SCTE-35 markers as short events
    scte35Events
      .filter((e) => e.channelId === selectedChannelId)
      .forEach((e) => {
        map.scte35.push({
          id: e.id,
          scheduleId: schedule?.id || '',
          assetId: e.eventId,
          assetName: e.eventType,
          type: 'ad_break',
          startTime: e.triggerTime,
          endTime: e.triggerTime,
          duration: e.duration || 2,
          transition: 'cut',
          track: 'scte35',
        });
      });
    return map;
  }, [schedule, scte35Events, selectedChannelId]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="flex items-center gap-2">
          <h1 className="text-sm font-semibold">Advanced Timeline Editor</h1>
          <Select value={selectedChannelId} onValueChange={setSelectedChannelId}>
            <SelectTrigger className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {channels.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.max(0.25, z / 1.25))}>
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="mono w-12 text-center text-[11px]">{Math.round(zoom * 100)}%</span>
          <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.min(8, z * 1.25))}>
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setZoom(1)}>
            <Maximize2 className="h-3.5 w-3.5" /> Fit
          </Button>
          <Button
            variant={snap ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setSnap(!snap)}
          >
            <Magnet className="h-3.5 w-3.5" /> Snap
          </Button>
          <div className="ml-2 mono text-[11px] text-muted-foreground" suppressHydrationWarning>
            Playhead{' '}
            {now
              ? `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
              : '--:--:--'}
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 overflow-auto scrollbar-thin">
        {/* Track labels */}
        <div className="sticky left-0 z-30 w-32 shrink-0 border-r border-border bg-card">
          <div className="h-8 border-b border-border bg-muted/50" />
          {TRACKS.map((t) => (
            <div
              key={t.id}
              className="flex items-center border-b border-border px-2 text-[11px] font-medium text-muted-foreground"
              style={{ height: t.height }}
            >
              {t.label}
            </div>
          ))}
        </div>

        {/* Timeline canvas */}
        <div className="relative min-w-0 flex-1">
          <div style={{ width: totalWidth, minWidth: '100%' }}>
            {/* Ruler */}
            <div className="sticky top-0 z-20 flex h-8 border-b border-border bg-muted/80">
              {Array.from({ length: 24 }, (_, h) => (
                <div
                  key={h}
                  className="relative border-l border-border/60"
                  style={{ width: 3600 * pxPerSec }}
                >
                  <span className="absolute left-1 top-1 mono text-[10px] text-muted-foreground">
                    {String(h).padStart(2, '0')}:00
                  </span>
                </div>
              ))}
            </div>

            {/* Tracks */}
            {TRACKS.map((track) => (
              <div
                key={track.id}
                className="relative border-b border-border timeline-grid"
                style={{
                  height: track.height,
                  backgroundSize: `${60 * pxPerSec}px ${track.height}px`,
                }}
              >
                {(trackItems[track.id] || []).map((item) => {
                  const start = getSecondsFromMidnight(item.startTime);
                  const width = Math.max(item.duration * pxPerSec, 4);
                  const left = start * pxPerSec;
                  const isScte = track.id === 'scte35';
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'absolute top-1 bottom-1 cursor-pointer overflow-hidden rounded-sm border border-white/10 px-1 text-white',
                        isScte ? 'bg-status-warning/80' : itemTypeColor(item.type),
                        selectedScheduleItemId === item.id && 'ring-2 ring-white'
                      )}
                      style={{ left, width }}
                      onClick={() => setSelectedScheduleItemId(item.id)}
                      onMouseEnter={(e) =>
                        setTooltip({ x: e.clientX, y: e.clientY, item })
                      }
                      onMouseLeave={() => setTooltip(null)}
                      onMouseMove={(e) =>
                        setTooltip({ x: e.clientX, y: e.clientY, item })
                      }
                    >
                      {width > 40 && (
                        <div className="truncate text-[10px] font-medium leading-tight">
                          {item.assetName}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}

            {/* Playhead — only after client clock is ready */}
            {now && (
              <div
                className="pointer-events-none absolute top-0 bottom-0 z-40 w-0.5 bg-status-error"
                style={{ left: playheadX }}
              >
                <div className="absolute -left-1.5 top-0 h-0 w-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-status-error" />
              </div>
            )}
          </div>
        </div>
      </div>

      {tooltip && (
        <div
          className="pointer-events-none fixed z-50 rounded border border-border bg-card px-2 py-1.5 text-[11px] shadow-lg"
          style={{ left: tooltip.x + 12, top: tooltip.y + 12 }}
        >
          <div className="font-semibold">{tooltip.item.assetName}</div>
          <div className="mono text-muted-foreground">
            {formatTimeShort(tooltip.item.startTime)} · {formatDuration(tooltip.item.duration)}
          </div>
          <div className="capitalize text-muted-foreground">
            {tooltip.item.type.replace('_', ' ')} · {tooltip.item.assetId}
          </div>
        </div>
      )}
    </div>
  );
}

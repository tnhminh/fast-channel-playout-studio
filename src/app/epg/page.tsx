'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Crosshair } from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import { useClientNow } from '@/lib/hooks/use-client-now';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  formatTimeShort,
  formatDuration,
  itemTypeColor,
  cn,
  getSecondsFromMidnight,
} from '@/lib/utils';
import type { ScheduleItem } from '@/lib/types';

export default function EPGPage() {
  const channels = useAppStore((s) => s.channels);
  const schedules = useAppStore((s) => s.schedules);
  const scheduleDate = useAppStore((s) => s.scheduleDate);
  const [zoom, setZoom] = useState(1);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState<ScheduleItem | null>(null);
  const now = useClientNow(1000);
  const scrollRef = useRef<HTMLDivElement>(null);

  const pxPerMin = 4 * zoom;
  const totalWidth = 24 * 60 * pxPerMin;
  const nowLeft = now ? (getSecondsFromMidnight(now.toISOString()) / 60) * pxPerMin : 0;

  const filteredChannels = channels.filter((c) =>
    c.name.toLowerCase().includes(filter.toLowerCase())
  );

  const jumpToNow = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = Math.max(0, nowLeft - scrollRef.current.clientWidth / 3);
    }
  };

  useEffect(() => {
    if (now) jumpToNow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now === null]);

  const hours = useMemo(() => Array.from({ length: 48 }, (_, i) => i * 0.5), []);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div>
          <h1 className="text-sm font-semibold">FAST Channel EPG</h1>
          <p className="text-[11px] text-muted-foreground">Electronic Program Guide · {scheduleDate}</p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            className="w-40"
            placeholder="Filter channel..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="mono w-10 text-center text-[11px]">{Math.round(zoom * 100)}%</span>
          <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.min(3, z + 0.25))}>
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button variant="secondary" size="sm" onClick={jumpToNow}>
            <Crosshair className="h-3.5 w-3.5" /> Jump to Now
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto scrollbar-thin">
            <div className="flex" style={{ minWidth: 160 + totalWidth }}>
              {/* Channel column */}
              <div className="sticky left-0 z-20 w-40 shrink-0 border-r border-border bg-card">
                <div className="h-8 border-b border-border bg-muted/50" />
                {filteredChannels.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex h-16 items-center gap-2 border-b border-border px-2"
                  >
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-[9px] font-bold text-white"
                      style={{ backgroundColor: ch.logoColor }}
                    >
                      {ch.logo}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-medium">{ch.name}</div>
                      <div className="truncate text-[9px] text-muted-foreground">{ch.channelId}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Grid */}
              <div className="relative" style={{ width: totalWidth }}>
                {/* Time header */}
                <div className="sticky top-0 z-10 flex h-8 border-b border-border bg-muted/80">
                  {hours.map((h) => (
                    <div
                      key={h}
                      className="shrink-0 border-l border-border/50 mono text-[10px] text-muted-foreground"
                      style={{ width: 30 * pxPerMin }}
                    >
                      <span className="pl-1">
                        {String(Math.floor(h)).padStart(2, '0')}:
                        {h % 1 === 0 ? '00' : '30'}
                      </span>
                    </div>
                  ))}
                </div>

                {filteredChannels.map((ch) => {
                  const schedule = schedules.find(
                    (s) => s.channelId === ch.id && s.date === scheduleDate
                  );
                  const items = schedule?.items.filter((it) => it.type !== 'ad_break' || it.duration >= 60) || [];
                  return (
                    <div key={ch.id} className="relative h-16 border-b border-border bg-background/50">
                      {items.map((it) => {
                        const startMin = getSecondsFromMidnight(it.startTime) / 60;
                        const widthMin = it.duration / 60;
                        return (
                          <button
                            key={it.id}
                            onClick={() => setSelected(it)}
                            className={cn(
                              'absolute top-1 bottom-1 overflow-hidden rounded-sm border border-white/10 px-1.5 text-left text-white transition-opacity hover:opacity-90',
                              itemTypeColor(it.type),
                              selected?.id === it.id && 'ring-2 ring-white'
                            )}
                            style={{
                              left: startMin * pxPerMin,
                              width: Math.max(widthMin * pxPerMin, 2),
                            }}
                          >
                            <div className="truncate text-[10px] font-semibold leading-tight">
                              {it.assetName}
                            </div>
                            {widthMin * pxPerMin > 60 && (
                              <div className="truncate font-mono text-[9px] opacity-80">
                                {formatTimeShort(it.startTime)} · {formatDuration(it.duration)}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}

                {/* NOW indicator — client clock only */}
                {now && (
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 z-30 w-0.5 bg-status-error"
                    style={{ left: nowLeft }}
                  >
                    <div className="absolute -left-3 top-0 rounded bg-status-error px-1 text-[8px] font-bold text-white">
                      NOW
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {selected && (
          <div className="w-64 shrink-0 border-l border-border bg-card p-3">
            <div className="text-[10px] font-semibold uppercase text-muted-foreground">
              Program Details
            </div>
            <h2 className="mt-1 text-sm font-semibold">{selected.assetName}</h2>
            <div className="mt-3 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Start</span>
                <span className="mono">{formatTimeShort(selected.startTime)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">End</span>
                <span className="mono">{formatTimeShort(selected.endTime)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Duration</span>
                <span className="mono">{formatDuration(selected.duration)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Type</span>
                <span className="capitalize">{selected.type.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Asset</span>
                <span className="mono text-[10px]">{selected.assetId}</span>
              </div>
            </div>
            <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

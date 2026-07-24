'use client';

import { useEffect, useMemo, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useClientNow } from '@/lib/hooks/use-client-now';
import {
  ChevronLeft,
  ChevronRight,
  Wand2,
  CheckCircle2,
  Upload,
  Search,
  Trash2,
  Copy,
  Scissors,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { addDays, format, parseISO, subDays } from 'date-fns';
import { useAppStore } from '@/lib/stores/app-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import type { MediaAsset, ScheduleItem, ScheduleItemType } from '@/lib/types';
import { StatusBadge } from '@/components/shared/status-badge';

const HOUR_HEIGHT = 80; // px per hour
const DAY_SECONDS = 86400;

export default function SchedulePage() {
  return (
    <Suspense fallback={<div className="p-4 text-xs text-muted-foreground">Loading scheduler...</div>}>
      <SchedulePageInner />
    </Suspense>
  );
}

function SchedulePageInner() {
  const searchParams = useSearchParams();
  const channels = useAppStore((s) => s.channels);
  const assets = useAppStore((s) => s.assets);
  const selectedChannelId = useAppStore((s) => s.selectedChannelId);
  const setSelectedChannelId = useAppStore((s) => s.setSelectedChannelId);
  const scheduleDate = useAppStore((s) => s.scheduleDate);
  const setScheduleDate = useAppStore((s) => s.setScheduleDate);
  const getSchedule = useAppStore((s) => s.getSchedule);
  const addScheduleItem = useAppStore((s) => s.addScheduleItem);
  const updateScheduleItem = useAppStore((s) => s.updateScheduleItem);
  const deleteScheduleItem = useAppStore((s) => s.deleteScheduleItem);
  const selectedScheduleItemId = useAppStore((s) => s.selectedScheduleItemId);
  const setSelectedScheduleItemId = useAppStore((s) => s.setSelectedScheduleItemId);
  const validateSchedule = useAppStore((s) => s.validateSchedule);
  const fillGaps = useAppStore((s) => s.fillGaps);
  const publishSchedule = useAppStore((s) => s.publishSchedule);
  const autoSchedule = useAppStore((s) => s.autoSchedule);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [activeDrag, setActiveDrag] = useState<MediaAsset | null>(null);
  const now = useClientNow(1000);

  useEffect(() => {
    const ch = searchParams.get('channel');
    if (ch) setSelectedChannelId(ch);
  }, [searchParams, setSelectedChannelId]);

  const schedule = getSchedule(selectedChannelId);
  const items = schedule?.items || [];
  const selectedItem = items.find((i) => i.id === selectedScheduleItemId);

  const libraryAssets = useMemo(() => {
    let list = assets.filter((a) => a.qcStatus === 'PASSED' || a.qcStatus === 'WARNING');
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((a) => a.name.toLowerCase().includes(q) || a.assetId.toLowerCase().includes(q));
    }
    if (typeFilter !== 'all') list = list.filter((a) => a.type === typeFilter);
    return list;
  }, [assets, search, typeFilter]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const handleDragStart = (e: DragStartEvent) => {
    const asset = assets.find((a) => a.id === e.active.id);
    if (asset) setActiveDrag(asset);
  };

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveDrag(null);
    const asset = assets.find((a) => a.id === e.active.id);
    if (!asset || !e.over || e.over.id !== 'timeline-drop') return;

    // Place at end of last item or at current drop approximation (noon default offset)
    const sorted = [...items].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
    let start: Date;
    if (sorted.length) {
      start = new Date(sorted[sorted.length - 1].endTime);
    } else {
      start = new Date(`${scheduleDate}T00:00:00`);
    }
    const endOfDay = new Date(`${scheduleDate}T23:59:59`);
    if (start >= endOfDay) {
      toast.error('Schedule day is full');
      return;
    }
    const duration = Math.min(asset.duration, Math.floor((endOfDay.getTime() - start.getTime()) / 1000));
    const end = new Date(start.getTime() + duration * 1000);

    const typeMap: Record<string, ScheduleItemType> = {
      movie: 'program',
      series: 'program',
      episode: 'program',
      program: 'program',
      clip: 'program',
      promo: 'promo',
      bumper: 'promo',
      advertisement: 'ad_break',
      filler: 'filler',
    };

    addScheduleItem(selectedChannelId, {
      assetId: asset.id,
      assetName: asset.name,
      type: typeMap[asset.type] || 'program',
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      duration,
      transition: 'cut',
      track: asset.type === 'advertisement' ? 'ad_break' : 'video',
      adBreakConfig:
        asset.type === 'advertisement'
          ? { enabled: true, maxAds: 4, type: 'mid-roll' }
          : undefined,
      scte35Config:
        asset.type === 'advertisement'
          ? { enabled: true, eventType: 'splice_insert' }
          : undefined,
    });
    toast.success(`Added ${asset.name} to schedule`);
  };

  const nowOffset =
    now && scheduleDate === format(now, 'yyyy-MM-dd')
      ? ((now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / DAY_SECONDS) *
        (24 * HOUR_HEIGHT)
      : null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="flex items-center gap-2">
          <h1 className="text-sm font-semibold">24/7 Channel Scheduler</h1>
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
          {schedule && <StatusBadge status={schedule.status} />}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setScheduleDate(format(subDays(parseISO(scheduleDate), 1), 'yyyy-MM-dd'))}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setScheduleDate(format(new Date(), 'yyyy-MM-dd'))}
          >
            Today
          </Button>
          <Input
            type="date"
            className="w-36"
            value={scheduleDate}
            onChange={(e) => setScheduleDate(e.target.value)}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => setScheduleDate(format(addDays(parseISO(scheduleDate), 1), 'yyyy-MM-dd'))}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
          <div className="mx-1 h-5 w-px bg-border" />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              autoSchedule(selectedChannelId);
              toast.success('Auto schedule generated');
            }}
          >
            <Wand2 className="h-3.5 w-3.5" /> Auto Schedule
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              fillGaps(selectedChannelId);
              toast.success('Gaps filled with filler');
            }}
          >
            Fill Gaps
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const r = validateSchedule(selectedChannelId);
              if (r.gaps === 0 && r.overlaps === 0) toast.success('Schedule valid — no gaps or overlaps');
              else toast.warning(`${r.gaps} gaps, ${r.overlaps} overlaps found`);
            }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Validate
          </Button>
          <Button
            size="sm"
            onClick={() => {
              publishSchedule(selectedChannelId);
              toast.success('Schedule published');
            }}
          >
            <Upload className="h-3.5 w-3.5" /> Publish
          </Button>
        </div>
      </div>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex min-h-0 flex-1">
          {/* Library */}
          <div className="flex w-56 shrink-0 flex-col border-r border-border">
            <div className="border-b border-border p-2">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Content Library
              </div>
              <div className="relative mb-1.5">
                <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="h-7 pl-7 text-[11px]"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="h-7 text-[11px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="movie">Movie</SelectItem>
                  <SelectItem value="program">Program</SelectItem>
                  <SelectItem value="episode">Episode</SelectItem>
                  <SelectItem value="promo">Promo</SelectItem>
                  <SelectItem value="bumper">Bumper</SelectItem>
                  <SelectItem value="filler">Filler</SelectItem>
                  <SelectItem value="advertisement">Ad</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 space-y-1 overflow-y-auto p-1.5 scrollbar-thin">
              {libraryAssets.map((a) => (
                <DraggableAsset key={a.id} asset={a} />
              ))}
            </div>
          </div>

          {/* Timeline */}
          <div className="relative min-w-0 flex-1 overflow-auto scrollbar-thin">
            <TimelineDropZone>
              <div className="relative" style={{ height: 24 * HOUR_HEIGHT }}>
                {/* Hour grid */}
                {Array.from({ length: 24 }, (_, h) => (
                  <div
                    key={h}
                    className="absolute left-0 right-0 border-t border-border/50"
                    style={{ top: h * HOUR_HEIGHT }}
                  >
                    <div className="sticky left-0 w-12 -translate-y-2 bg-background/80 px-1 font-mono text-[10px] text-muted-foreground">
                      {String(h).padStart(2, '0')}:00
                    </div>
                  </div>
                ))}

                {/* Now line */}
                {nowOffset !== null && (
                  <div
                    className="pointer-events-none absolute left-12 right-0 z-20 border-t-2 border-status-error"
                    style={{ top: nowOffset }}
                  >
                    <span className="absolute -top-2.5 right-2 rounded bg-status-error px-1 text-[9px] font-bold text-white">
                      NOW
                    </span>
                  </div>
                )}

                {/* Items */}
                {items.map((item) => {
                  const startSec = getSecondsFromMidnight(item.startTime);
                  const top = (startSec / 3600) * HOUR_HEIGHT;
                  const height = Math.max((item.duration / 3600) * HOUR_HEIGHT, 18);
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedScheduleItemId(item.id)}
                      className={cn(
                        'absolute left-14 right-3 overflow-hidden rounded border px-2 py-0.5 text-left transition-shadow',
                        itemTypeColor(item.type),
                        'border-white/10 text-white shadow-sm hover:brightness-110',
                        selectedScheduleItemId === item.id && 'ring-2 ring-white/60'
                      )}
                      style={{ top, height }}
                    >
                      <div className="truncate text-[11px] font-semibold leading-tight">
                        {item.assetName}
                      </div>
                      {height > 28 && (
                        <div className="truncate font-mono text-[9px] opacity-80">
                          {formatTimeShort(item.startTime)} – {formatTimeShort(item.endTime)} ·{' '}
                          {formatDuration(item.duration)}
                        </div>
                      )}
                      {height > 44 && (
                        <div className="truncate font-mono text-[9px] opacity-60">{item.assetId}</div>
                      )}
                    </button>
                  );
                })}

                {items.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
                    Drag assets from the library to build the schedule
                  </div>
                )}
              </div>
            </TimelineDropZone>
          </div>

          {/* Inspector */}
          <div className="flex w-64 shrink-0 flex-col border-l border-border">
            <div className="panel-header">
              <span className="panel-title">Schedule Inspector</span>
            </div>
            {selectedItem ? (
              <ItemInspector
                item={selectedItem}
                scheduleId={schedule!.id}
                onUpdate={(data) => updateScheduleItem(schedule!.id, selectedItem.id, data)}
                onDelete={() => {
                  deleteScheduleItem(schedule!.id, selectedItem.id);
                  toast.success('Item deleted');
                }}
                onDuplicate={() => {
                  const end = new Date(selectedItem.endTime);
                  addScheduleItem(selectedChannelId, {
                    ...selectedItem,
                    startTime: end.toISOString(),
                    endTime: new Date(end.getTime() + selectedItem.duration * 1000).toISOString(),
                  });
                  toast.success('Item duplicated after');
                }}
                onSplit={() => {
                  if (selectedItem.duration < 60) {
                    toast.error('Item too short to split');
                    return;
                  }
                  const half = Math.floor(selectedItem.duration / 2);
                  const mid = new Date(new Date(selectedItem.startTime).getTime() + half * 1000);
                  updateScheduleItem(schedule!.id, selectedItem.id, {
                    endTime: mid.toISOString(),
                    duration: half,
                    assetName: `${selectedItem.assetName} (1)`,
                  });
                  addScheduleItem(selectedChannelId, {
                    assetId: selectedItem.assetId,
                    assetName: `${selectedItem.assetName} (2)`,
                    type: selectedItem.type,
                    startTime: mid.toISOString(),
                    endTime: selectedItem.endTime,
                    duration: selectedItem.duration - half,
                    transition: selectedItem.transition,
                    track: selectedItem.track,
                  });
                  toast.success('Item split');
                }}
              />
            ) : (
              <div className="p-4 text-center text-[11px] text-muted-foreground">
                Select a timeline block to inspect
                <div className="mt-4 space-y-1 text-left">
                  <Legend color="bg-track-program" label="Program" />
                  <Legend color="bg-track-promo" label="Promo / Bumper" />
                  <Legend color="bg-track-ad" label="Ad Break" />
                  <Legend color="bg-track-filler" label="Filler" />
                  <Legend color="bg-track-live" label="Live Input" />
                </div>
                {schedule && (
                  <div className="mt-4 space-y-1 border-t border-border pt-3 text-left text-[11px]">
                    <div className="flex justify-between">
                      <span>Items</span>
                      <span className="font-mono">{schedule.items.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Gaps</span>
                      <span className="font-mono">{schedule.gaps}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Overlaps</span>
                      <span className="font-mono">{schedule.overlaps}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Ad Load</span>
                      <span className="font-mono">{schedule.adLoad}%</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <DragOverlay>
          {activeDrag && (
            <div className="rounded border border-primary bg-card px-2 py-1.5 text-xs shadow-lg">
              {activeDrag.name}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function DraggableAsset({ asset }: { asset: MediaAsset }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: asset.id });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        'cursor-grab rounded border border-border bg-muted/30 px-2 py-1.5 active:cursor-grabbing',
        isDragging && 'opacity-40'
      )}
    >
      <div className="truncate text-[11px] font-medium">{asset.name}</div>
      <div className="flex justify-between text-[9px] text-muted-foreground">
        <span className="capitalize">{asset.type}</span>
        <span className="font-mono">{formatDuration(asset.duration)}</span>
      </div>
    </div>
  );
}

function TimelineDropZone({ children }: { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'timeline-drop' });
  return (
    <div
      ref={setNodeRef}
      className={cn('min-h-full', isOver && 'bg-primary/5')}
    >
      {children}
    </div>
  );
}

function ItemInspector({
  item,
  onUpdate,
  onDelete,
  onDuplicate,
  onSplit,
}: {
  item: ScheduleItem;
  scheduleId: string;
  onUpdate: (data: Partial<ScheduleItem>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onSplit: () => void;
}) {
  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-3 scrollbar-thin">
      <div>
        <div className="text-sm font-semibold">{item.assetName}</div>
        <div className="mono text-[10px] text-muted-foreground">{item.assetId}</div>
        <div className="mt-1">
          <span
            className={cn(
              'rounded border px-1.5 py-0.5 text-[10px] capitalize text-white',
              itemTypeColor(item.type)
            )}
          >
            {item.type.replace('_', ' ')}
          </span>
        </div>
      </div>

      <Field label="Start Time">
        <Input
          type="time"
          step={1}
          value={format(parseISO(item.startTime), 'HH:mm:ss')}
          onChange={(e) => {
            const [h, m, s] = e.target.value.split(':').map(Number);
            const d = parseISO(item.startTime);
            d.setHours(h, m, s || 0);
            const end = new Date(d.getTime() + item.duration * 1000);
            onUpdate({ startTime: d.toISOString(), endTime: end.toISOString() });
          }}
        />
      </Field>
      <Field label="End Time">
        <div className="mono text-xs">{format(parseISO(item.endTime), 'HH:mm:ss')}</div>
      </Field>
      <Field label="Duration">
        <div className="mono text-xs">{formatDuration(item.duration)}</div>
      </Field>
      <Field label="Transition">
        <Select
          value={item.transition}
          onValueChange={(v) => onUpdate({ transition: v as ScheduleItem['transition'] })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cut">Cut</SelectItem>
            <SelectItem value="fade">Fade</SelectItem>
            <SelectItem value="dissolve">Dissolve</SelectItem>
            <SelectItem value="wipe">Wipe</SelectItem>
          </SelectContent>
        </Select>
      </Field>

      <div className="rounded border border-border p-2">
        <div className="mb-1 text-[10px] font-semibold uppercase text-muted-foreground">
          Ad Break Configuration
        </div>
        <div className="text-[11px]">
          {item.adBreakConfig?.enabled
            ? `Enabled · ${item.adBreakConfig.type} · max ${item.adBreakConfig.maxAds} ads`
            : 'Not configured'}
        </div>
      </div>

      <div className="rounded border border-border p-2">
        <div className="mb-1 text-[10px] font-semibold uppercase text-muted-foreground">
          SCTE-35 Configuration
        </div>
        <div className="text-[11px]">
          {item.scte35Config?.enabled
            ? `Enabled · ${item.scte35Config.eventType}`
            : 'Not configured'}
        </div>
      </div>

      <div className="flex flex-col gap-1.5 pt-2">
        <Button variant="outline" size="sm" onClick={onDuplicate}>
          <Copy className="h-3 w-3" /> Duplicate After
        </Button>
        <Button variant="outline" size="sm" onClick={onSplit}>
          <Scissors className="h-3 w-3" /> Split
        </Button>
        <Button variant="danger" size="sm" onClick={onDelete}>
          <Trash2 className="h-3 w-3" /> Delete
        </Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-[10px] font-medium uppercase text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className={cn('h-2.5 w-2.5 rounded-sm', color)} />
      {label}
    </div>
  );
}

'use client';

import { useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  SkipForward,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/lib/stores/app-store';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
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
  formatNumber,
  formatBitrate,
  itemTypeColor,
  cn,
} from '@/lib/utils';
import { RealVideoPlayer } from '@/components/playout/RealVideoPlayer';

export default function PlayoutPage() {
  return (
    <Suspense fallback={<div className="p-4 text-xs text-muted-foreground">Loading playout...</div>}>
      <PlayoutInner />
    </Suspense>
  );
}

function PlayoutInner() {
  const searchParams = useSearchParams();
  const channels = useAppStore((s) => s.channels);
  const selectedChannelId = useAppStore((s) => s.selectedChannelId);
  const setSelectedChannelId = useAppStore((s) => s.setSelectedChannelId);
  const playoutSessions = useAppStore((s) => s.playoutSessions);
  const getSchedule = useAppStore((s) => s.getSchedule);
  const setPlayoutStatus = useAppStore((s) => s.setPlayoutStatus);
  const skipNext = useAppStore((s) => s.skipNext);
  const emergencySwitch = useAppStore((s) => s.emergencySwitch);
  const startChannel = useAppStore((s) => s.startChannel);
  const stopChannel = useAppStore((s) => s.stopChannel);
  const seedMvpPlaylist = useAppStore((s) => s.seedMvpPlaylist);

  useEffect(() => {
    const ch = searchParams.get('channel');
    if (ch) setSelectedChannelId(ch);
  }, [searchParams, setSelectedChannelId]);

  const channel = channels.find((c) => c.id === selectedChannelId) || channels[0];
  const session = playoutSessions.find((p) => p.channelId === channel?.id);
  const schedule = getSchedule(channel?.id || '');
  const sortedItems = [...(schedule?.items || [])].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );
  const currentIdx = session?.currentIndex ?? 0;
  const upcoming = sortedItems.slice(currentIdx + 1, currentIdx + 6);
  const currentItem = sortedItems[currentIdx] || sortedItems.find((it) => it.id === session?.currentItemId);

  const progress = session
    ? Math.min(100, (session.currentPosition / Math.max(1, session.currentDuration)) * 100)
    : 0;
  const remaining = session
    ? Math.max(0, session.currentDuration - session.currentPosition)
    : 0;

  if (!channel || !session) {
    return <div className="p-4 text-xs text-muted-foreground">No playout session</div>;
  }

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-semibold">Live Playout Control</h1>
          <Select value={channel.id} onValueChange={setSelectedChannelId}>
            <SelectTrigger className="w-56">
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
          <StatusBadge status={channel.status} pulse />
          <StatusBadge status={session.status} pulse />
        </div>
        <div className="flex items-center gap-3 mono text-[11px] text-muted-foreground">
          <span>
            {formatNumber(session.viewers)} viewers · {formatBitrate(session.bitrate)}
          </span>
          <Button variant="outline" size="xs" asChild>
            <Link href={`/watch/${channel.id}`} target="_blank">
              <ExternalLink className="h-3 w-3" /> Public watch
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-900">
        <div>
          <strong>MVP real playout:</strong> HTML5 queue from schedule. Internet sample MP4s are
          preloaded in Content Library. Start → plays real video; end → next; loop if enabled.
        </div>
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            const n = seedMvpPlaylist(channel.id);
            toast.success(`Seeded ${n} short internet clips into today’s schedule`);
            startChannel(channel.id);
          }}
        >
          Load internet playlist & start
        </Button>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-3">
        {/* Player */}
        <div className="flex flex-col gap-3 lg:col-span-2">
          <div className="panel relative aspect-video overflow-hidden bg-black">
            <RealVideoPlayer channelId={channel.id} className="absolute inset-0 h-full w-full" />
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
              <Progress value={progress} className="h-1" indicatorClassName="bg-status-onair" />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-white/70">
                <span>{formatDuration(Math.floor(session.currentPosition))}</span>
                <span>-{formatDuration(remaining)}</span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="panel flex flex-wrap items-center justify-center gap-2 p-3">
            <Button
              variant="success"
              size="lg"
              onClick={() => {
                if (channel.status === 'OFFLINE') startChannel(channel.id);
                else setPlayoutStatus(channel.id, 'playing');
                toast.success('Playing real video queue');
              }}
            >
              <Play className="h-4 w-4" /> Play
            </Button>
            <Button
              variant="warning"
              size="lg"
              onClick={() => {
                setPlayoutStatus(channel.id, 'paused');
                toast.info('Paused');
              }}
            >
              <Pause className="h-4 w-4" /> Pause
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => {
                stopChannel(channel.id);
                toast.warning('Stopped');
              }}
            >
              <Square className="h-4 w-4" /> Stop
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => {
                setPlayoutStatus(channel.id, 'playing');
                toast.info('Restarted item');
              }}
            >
              <RotateCcw className="h-4 w-4" /> Restart
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => {
                skipNext(channel.id);
                toast.info('Skipped to next');
              }}
            >
              <SkipForward className="h-4 w-4" /> Skip Next
            </Button>
            <Button
              variant="danger"
              size="lg"
              onClick={() => {
                if (confirm('Activate emergency content override?')) {
                  emergencySwitch(channel.id);
                  toast.error('EMERGENCY SWITCH activated');
                }
              }}
            >
              <AlertTriangle className="h-4 w-4" /> Emergency Switch
            </Button>
          </div>
        </div>

        {/* Side panels */}
        <div className="flex flex-col gap-3">
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Current Item</span>
            </div>
            <div className="space-y-1.5 p-3 text-[11px]">
              <Row label="Program" value={session.currentAssetName || '—'} />
              <Row label="Asset" value={currentItem?.assetId || channel.currentProgramId || '—'} mono />
              <Row
                label="Start Time"
                value={currentItem ? formatTimeShort(currentItem.startTime) : '—'}
                mono
              />
              <Row
                label="End Time"
                value={currentItem ? formatTimeShort(currentItem.endTime) : '—'}
                mono
              />
              <Row label="Duration" value={formatDuration(session.currentDuration)} mono />
              <Row label="Position" value={formatDuration(session.currentPosition)} mono />
              <Row label="Remaining" value={formatDuration(remaining)} mono />
              <Row label="Bitrate" value={formatBitrate(session.bitrate)} mono />
              <Row label="Audio Level" value={`${session.audioLevel}%`} mono />
            </div>
          </div>

          <div className="panel min-h-0 flex-1">
            <div className="panel-header">
              <span className="panel-title">Up Next</span>
            </div>
            <div className="divide-y divide-border/50">
              {currentItem && (
                <div className="flex items-center gap-2 bg-status-onair/10 px-3 py-2">
                  <span className="mono w-10 text-[10px] text-status-onair">
                    {formatTimeShort(currentItem.startTime)}
                  </span>
                  <span
                    className={cn('h-2 w-2 shrink-0 rounded-sm', itemTypeColor(currentItem.type))}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium">{currentItem.assetName}</div>
                    <div className="text-[10px] text-status-onair">CURRENT</div>
                  </div>
                </div>
              )}
              {upcoming.map((it) => (
                <div key={it.id} className="flex items-center gap-2 px-3 py-2">
                  <span className="mono w-10 text-[10px] text-muted-foreground">
                    {formatTimeShort(it.startTime)}
                  </span>
                  <span className={cn('h-2 w-2 shrink-0 rounded-sm', itemTypeColor(it.type))} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs">{it.assetName}</div>
                    <div className="text-[10px] capitalize text-muted-foreground">
                      {it.type.replace('_', ' ')} · {formatDuration(it.duration)}
                    </div>
                  </div>
                </div>
              ))}
              {upcoming.length === 0 && (
                <div className="p-4 text-center text-[11px] text-muted-foreground">
                  No upcoming items
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn('font-medium', mono && 'font-mono')}>{value}</span>
    </div>
  );
}

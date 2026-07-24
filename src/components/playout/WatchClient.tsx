'use client';

import Link from 'next/link';
import { ArrowLeft, Radio } from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import { RealVideoPlayer } from '@/components/playout/RealVideoPlayer';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { formatDuration, formatNumber } from '@/lib/utils';
import { buildPlaylist, playablePlaylist } from '@/lib/playout-engine';

export function WatchClient({ channelId }: { channelId: string }) {
  const channel = useAppStore((s) => s.channels.find((c) => c.id === channelId));
  const session = useAppStore((s) => s.playoutSessions.find((p) => p.channelId === channelId));
  const getSchedule = useAppStore((s) => s.getSchedule);
  const assets = useAppStore((s) => s.assets);
  const startChannel = useAppStore((s) => s.startChannel);
  const setPlayoutStatus = useAppStore((s) => s.setPlayoutStatus);

  const schedule = getSchedule(channelId);
  const queue = playablePlaylist(buildPlaylist(schedule, assets));

  if (!channel) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6">
        <div className="text-sm font-medium">Channel not found</div>
        <p className="max-w-sm text-center text-[11px] text-muted-foreground">
          Open Demo tour or create a channel, then use Watch from Channels. Known demo id:{' '}
          <code className="mono">ch_demo_fast</code>
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/channels">Back to channels</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/channels">
              <ArrowLeft className="h-3.5 w-3.5" /> Channels
            </Link>
          </Button>
          <div
            className="flex h-9 w-9 items-center justify-center rounded text-[10px] font-bold text-white"
            style={{ backgroundColor: channel.logoColor }}
          >
            {channel.logo}
          </div>
          <div>
            <h1 className="text-sm font-semibold">{channel.name}</h1>
            <div className="mono text-[10px] text-muted-foreground">
              {channel.channelId} · Public watch
            </div>
          </div>
          <StatusBadge status={channel.status} pulse />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-muted-foreground">
            {formatNumber(session?.viewers || 0)} viewers
          </span>
          {channel.status === 'OFFLINE' ? (
            <Button size="sm" onClick={() => startChannel(channel.id)}>
              <Radio className="h-3.5 w-3.5" /> Start & watch
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setPlayoutStatus(channel.id, 'playing')}>
              Resume
            </Button>
          )}
          <Button variant="outline" size="sm" asChild>
            <Link href={`/playout?channel=${channel.id}`}>Operator desk</Link>
          </Button>
        </div>
      </div>

      <div className="panel mx-auto w-full max-w-5xl overflow-hidden">
        <div className="aspect-video bg-black">
          <RealVideoPlayer channelId={channel.id} className="h-full w-full" controls autoPlay />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2 text-[11px]">
          <div>
            <span className="text-muted-foreground">Now: </span>
            <span className="font-medium">{session?.currentAssetName || '—'}</span>
            {session && (
              <span className="mono ml-2 text-muted-foreground">
                {formatDuration(Math.floor(session.currentPosition))} /{' '}
                {formatDuration(Math.floor(session.currentDuration))}
              </span>
            )}
          </div>
          <div className="text-muted-foreground">
            Queue {queue.length} playable · MVP browser playout
          </div>
        </div>
      </div>

      <div className="panel mx-auto w-full max-w-5xl overflow-hidden">
        <div className="panel-header">
          <span className="panel-title">Up next on this channel</span>
        </div>
        <div className="divide-y divide-border/60">
          {queue.slice(0, 12).map((e) => (
            <div
              key={`${e.item.id}-${e.index}`}
              className={`flex items-center justify-between px-3 py-1.5 text-[11px] ${
                e.index === session?.currentIndex ? 'bg-primary/10 font-medium' : ''
              }`}
            >
              <span>
                {e.index + 1}. {e.title}
                {!e.playable && (
                  <span className="ml-2 text-status-warning">(no video src)</span>
                )}
              </span>
              <span className="mono text-muted-foreground">{formatDuration(e.duration)}</span>
            </div>
          ))}
          {queue.length === 0 && (
            <div className="p-4 text-center text-[11px] text-muted-foreground">
              No schedule items. Run Demo tour or build a schedule first.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

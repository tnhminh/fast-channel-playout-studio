'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAppStore } from '@/lib/stores/app-store';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import {
  formatDuration,
  formatNumber,
  formatBitrate,
  cn,
} from '@/lib/utils';

type Layout = '2x2' | '3x3' | '4x4';

export default function MonitorPage() {
  const channels = useAppStore((s) => s.channels);
  const playoutSessions = useAppStore((s) => s.playoutSessions);
  const [layout, setLayout] = useState<Layout>('3x3');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 200);
    return () => clearInterval(t);
  }, []);

  const gridClass =
    layout === '2x2'
      ? 'grid-cols-2'
      : layout === '3x3'
        ? 'grid-cols-2 md:grid-cols-3'
        : 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4';

  const count = layout === '2x2' ? 4 : layout === '3x3' ? 9 : 12;
  const display = [...channels];
  while (display.length < Math.min(count, 12)) {
    // pad with existing if needed
    break;
  }

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold">Live Monitoring Wall</h1>
          <p className="text-[11px] text-muted-foreground">
            Multi-channel playout surveillance · Master Control
          </p>
        </div>
        <div className="flex gap-1">
          {(['2x2', '3x3', '4x4'] as Layout[]).map((l) => (
            <Button
              key={l}
              variant={layout === l ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setLayout(l)}
            >
              {l}
            </Button>
          ))}
        </div>
      </div>

      <div className={cn('grid min-h-0 flex-1 gap-2', gridClass)}>
        {channels.slice(0, count).map((ch) => {
          const session = playoutSessions.find((p) => p.channelId === ch.id);
          const bars = Array.from({ length: 12 }, (_, i) => {
            const base = (session?.audioLevel || 50) / 100;
            return Math.max(0.1, Math.min(1, base * (0.5 + Math.sin(tick * 0.3 + i) * 0.5 + Math.random() * 0.2)));
          });
          return (
            <Link
              key={ch.id}
              href={`/playout?channel=${ch.id}`}
              className="panel group relative flex flex-col overflow-hidden"
            >
              <div
                className="relative aspect-video bg-black"
                style={{
                  background: `linear-gradient(145deg, ${ch.logoColor}33 0%, #000 60%)`,
                }}
              >
                <div className="absolute left-2 top-2 flex items-center gap-1.5">
                  {ch.status === 'ON_AIR' && (
                    <span className="flex items-center gap-1 rounded bg-status-error px-1 py-0.5 text-[8px] font-bold text-white">
                      <span className="h-1 w-1 animate-pulse-dot rounded-full bg-white" />
                      LIVE
                    </span>
                  )}
                  <span className="rounded bg-black/60 px-1 py-0.5 font-mono text-[8px] text-white/80">
                    {ch.channelId}
                  </span>
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                  <div
                    className="mb-1 flex h-10 w-10 items-center justify-center rounded text-xs font-bold"
                    style={{ backgroundColor: ch.logoColor }}
                  >
                    {ch.logo}
                  </div>
                  <div className="max-w-[90%] truncate px-2 text-center text-[11px] font-medium drop-shadow">
                    {session?.currentAssetName || ch.currentProgram || '—'}
                  </div>
                  {session && (
                    <div className="mono text-[10px] text-white/60">
                      {formatDuration(session.currentPosition)}
                    </div>
                  )}
                </div>
                {/* Audio meters */}
                <div className="absolute bottom-2 right-2 flex h-10 items-end gap-px">
                  {bars.map((h, i) => (
                    <div
                      key={i}
                      className={cn(
                        'w-0.5 rounded-sm',
                        h > 0.85 ? 'bg-status-error' : h > 0.65 ? 'bg-status-warning' : 'bg-status-onair'
                      )}
                      style={{ height: `${h * 100}%` }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border px-2 py-1.5">
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-medium">{ch.name}</div>
                  <div className="mono text-[9px] text-muted-foreground">
                    {formatBitrate(session?.bitrate || ch.videoBitrate)} ·{' '}
                    {formatNumber(session?.viewers || ch.currentViewers)} vw
                  </div>
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  <StatusBadge status={ch.outputStatus} />
                  <StatusBadge status={ch.health} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

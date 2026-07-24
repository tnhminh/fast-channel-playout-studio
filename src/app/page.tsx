'use client';

import Link from 'next/link';
import {
  Tv2,
  Radio,
  CalendarClock,
  Megaphone,
  AlertTriangle,
  Activity,
} from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import { KpiCard } from '@/components/shared/kpi-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { formatDuration, formatNumber, formatTime } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { StartTourButton } from '@/components/tour/StartTourButton';
import { StartDemoButton } from '@/components/tour/DemoTour';

export default function DashboardPage() {
  const channels = useAppStore((s) => s.channels);
  const schedules = useAppStore((s) => s.schedules);
  const adBreaks = useAppStore((s) => s.adBreaks);
  const scte35Events = useAppStore((s) => s.scte35Events);
  const alerts = useAppStore((s) => s.alerts);
  const systemEvents = useAppStore((s) => s.systemEvents);
  const playoutSessions = useAppStore((s) => s.playoutSessions);

  const onAir = channels.filter((c) => c.status === 'ON_AIR').length;
  const scheduledPrograms = schedules.reduce(
    (n, s) => n + s.items.filter((i) => i.type === 'program').length,
    0
  );
  const activeAds = adBreaks.filter((a) =>
    ['scheduled', 'triggered', 'pending'].includes(a.scte35Status)
  ).length;
  const activeScte = scte35Events.filter((e) =>
    ['scheduled', 'triggered'].includes(e.status)
  ).length;
  const unacked = alerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold tracking-wide">Operations Dashboard</h1>
          <p className="text-[11px] text-muted-foreground">
            Broadcast Operations Center · Real-time channel overview
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StartDemoButton />
          <StartTourButton label="Operator tour" variant="outline" />
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Master Control · Live
          </div>
        </div>
      </div>

      <div className="rounded-md border border-primary/25 bg-primary/5 px-3 py-2.5 text-[12px] text-foreground">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="text-primary">Demo Next-only:</strong> content → ad →{' '}
            <strong>SCTE-35</strong> → <strong>HLS interstitial / SGAI</strong> → kênh phát.
          </div>
          <StartDemoButton label="Chạy demo (Next)" />
        </div>
      </div>

      <div className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] text-sky-950">
        <strong>MVP scope:</strong> HTML5 queue playout + ads in playlist +{' '}
        <code className="mono">/watch/ch_demo_fast</code>. Not full broadcast plant (encoder/CDN/SCTE wire).
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="Total Channels" value={channels.length} icon={Tv2} accent="blue" />
        <KpiCard label="Channels On Air" value={onAir} icon={Radio} accent="green" />
        <KpiCard
          label="Scheduled Programs"
          value={scheduledPrograms}
          icon={CalendarClock}
          accent="blue"
        />
        <KpiCard label="Active Ad Breaks" value={activeAds} icon={Megaphone} accent="orange" />
        <KpiCard label="SCTE-35 Events" value={activeScte} icon={Activity} accent="purple" />
        <KpiCard label="System Alerts" value={unacked} icon={AlertTriangle} accent="red" />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="panel flex min-h-0 flex-col xl:col-span-8">
          <div className="panel-header">
            <span className="panel-title">Channel Operations Overview</span>
            <span className="text-[10px] text-muted-foreground">
              {onAir}/{channels.length} on air
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-auto scrollbar-thin">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Channel</th>
                  <th>Status</th>
                  <th>Current Program</th>
                  <th>Position</th>
                  <th>Next Program</th>
                  <th>Next Ad Break</th>
                  <th>Output</th>
                  <th>Health</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {channels.map((ch) => {
                  const session = playoutSessions.find((p) => p.channelId === ch.id);
                  const pos = session
                    ? `${formatDuration(session.currentPosition)} / ${formatDuration(session.currentDuration)}`
                    : '—';
                  return (
                    <tr key={ch.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div
                            className="flex h-7 w-7 items-center justify-center rounded text-[9px] font-bold text-white"
                            style={{ backgroundColor: ch.logoColor }}
                          >
                            {ch.logo}
                          </div>
                          <div>
                            <div className="font-medium">{ch.name}</div>
                            <div className="font-mono text-[10px] text-muted-foreground">
                              {ch.channelId}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={ch.status} pulse />
                      </td>
                      <td className="max-w-[140px] truncate">{ch.currentProgram || '—'}</td>
                      <td className="mono text-[11px] text-muted-foreground">{pos}</td>
                      <td className="max-w-[120px] truncate text-muted-foreground">
                        {ch.nextProgram || '—'}
                      </td>
                      <td className="mono text-status-warning">{ch.nextAdBreak || '—'}</td>
                      <td>
                        <StatusBadge status={ch.outputStatus} />
                      </td>
                      <td>
                        <StatusBadge status={ch.health} pulse />
                      </td>
                      <td>
                        <div className="flex gap-1">
                          <Link
                            href={`/playout?channel=${ch.id}`}
                            className="rounded border border-border px-1.5 py-0.5 text-[10px] hover:bg-accent"
                          >
                            Playout
                          </Link>
                          <Link
                            href={`/schedule?channel=${ch.id}`}
                            className="rounded border border-border px-1.5 py-0.5 text-[10px] hover:bg-accent"
                          >
                            Schedule
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel flex min-h-0 flex-col xl:col-span-4">
          <div className="panel-header">
            <span className="panel-title">System Events</span>
            <span className="flex items-center gap-1 text-[10px] text-status-onair">
              <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-status-onair" />
              Live
            </span>
          </div>
          <ScrollArea className="min-h-0 flex-1">
            <div className="divide-y divide-border/50">
              {systemEvents.slice(0, 40).map((evt) => (
                <div key={evt.id} className="px-3 py-2 hover:bg-accent/30">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <SeverityDot severity={evt.severity} />
                      <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                        {evt.component}
                      </span>
                    </div>
                    <span className="mono shrink-0 text-[10px] text-muted-foreground">
                      {formatTime(evt.timestamp)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs leading-snug">{evt.message}</div>
                  {evt.channelName && (
                    <div className="mt-0.5 text-[10px] text-muted-foreground">{evt.channelName}</div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {channels.slice(0, 4).map((ch) => (
          <div key={ch.id} className="panel flex items-center gap-2 px-3 py-2">
            <div
              className="flex h-8 w-8 items-center justify-center rounded text-[10px] font-bold text-white"
              style={{ backgroundColor: ch.logoColor }}
            >
              {ch.logo}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium">{ch.name}</div>
              <div className="mono text-[10px] text-muted-foreground">
                {formatNumber(ch.currentViewers)} viewers
              </div>
            </div>
            <StatusBadge status={ch.status} pulse />
          </div>
        ))}
      </div>
    </div>
  );
}

function SeverityDot({ severity }: { severity: string }) {
  return (
    <span
      className={cn(
        'mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full',
        severity === 'CRITICAL' && 'bg-status-error',
        severity === 'ERROR' && 'bg-status-error',
        severity === 'WARNING' && 'bg-status-warning',
        severity === 'INFO' && 'bg-status-info',
        severity === 'DEBUG' && 'bg-muted-foreground'
      )}
    />
  );
}

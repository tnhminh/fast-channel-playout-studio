'use client';

import { cn, statusBg } from '@/lib/utils';

export function StatusBadge({
  status,
  pulse,
  className,
}: {
  status: string;
  pulse?: boolean;
  className?: string;
}) {
  const label = status.replace(/_/g, ' ');
  const isLive = ['ON_AIR', 'LIVE', 'playing', 'healthy', 'PASSED', 'triggered'].includes(status);
  const isWarn = ['WARNING', 'warning', 'STARTING', 'DEGRADED', 'paused'].includes(status);
  const isErr = ['ERROR', 'critical', 'FAILED', 'CRITICAL', 'DOWN', 'emergency'].includes(status);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
        statusBg(status),
        className
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          isLive && 'bg-status-onair',
          isWarn && 'bg-status-warning',
          isErr && 'bg-status-error',
          !isLive && !isWarn && !isErr && 'bg-muted-foreground',
          pulse && isLive && 'animate-pulse-dot',
          pulse && isWarn && 'animate-pulse-dot',
          pulse && isErr && 'animate-pulse-dot'
        )}
      />
      {label}
    </span>
  );
}

export function StatusDot({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const isLive = ['ON_AIR', 'LIVE', 'playing', 'healthy', 'PASSED'].includes(status);
  const isWarn = ['WARNING', 'warning', 'STARTING', 'DEGRADED'].includes(status);
  const isErr = ['ERROR', 'critical', 'FAILED', 'CRITICAL', 'DOWN'].includes(status);
  return (
    <span
      className={cn(
        'inline-block h-2 w-2 rounded-full',
        isLive && 'bg-status-onair animate-pulse-dot',
        isWarn && 'bg-status-warning animate-pulse-dot',
        isErr && 'bg-status-error animate-pulse-dot',
        !isLive && !isWarn && !isErr && 'bg-muted-foreground',
        className
      )}
    />
  );
}

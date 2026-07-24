'use client';

import { format } from 'date-fns';
import { Bell, User, Wifi } from 'lucide-react';
import { useAppStore } from '@/lib/stores/app-store';
import { cn } from '@/lib/utils';
import { useClientNow } from '@/lib/hooks/use-client-now';
import { HeaderTourButton } from '@/components/tour/StartTourButton';
import { useDemoTourStore } from '@/lib/stores/demo-tour-store';

export function Header() {
  const channels = useAppStore((s) => s.channels);
  const alerts = useAppStore((s) => s.alerts);
  // null until mount — avoids SSR/CSR clock hydration mismatch
  const now = useClientNow(1000);

  const onAir = channels.filter((c) => c.status === 'ON_AIR').length;
  const active = channels.filter((c) => c.status !== 'OFFLINE').length;
  const warnings = alerts.filter((a) => !a.acknowledged && a.severity === 'warning').length;
  const criticals = alerts.filter((a) => !a.acknowledged && a.severity === 'critical').length;
  const healthOk = criticals === 0 && warnings < 3;

  const localTime = now ? format(now, 'HH:mm:ss') : '--:--:--';
  const utcTime = now
    ? `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}:${String(now.getUTCSeconds()).padStart(2, '0')}`
    : '--:--:--';
  const dateStr = now ? format(now, 'yyyy-MM-dd') : '----/--/--';

  return (
    <header className="flex h-11 shrink-0 items-center justify-between border-b border-border bg-header px-4 shadow-sm">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3 font-mono text-xs" suppressHydrationWarning>
          <div>
            <span className="text-[9px] uppercase text-muted-foreground">Local</span>
            <div
              className="text-sm font-semibold tabular-nums tracking-wide text-foreground"
              suppressHydrationWarning
            >
              {localTime}
            </div>
          </div>
          <div className="h-6 w-px bg-border" />
          <div>
            <span className="text-[9px] uppercase text-muted-foreground">UTC</span>
            <div
              className="text-sm font-semibold tabular-nums tracking-wide text-muted-foreground"
              suppressHydrationWarning
            >
              {utcTime}
            </div>
          </div>
          <div className="h-6 w-px bg-border" />
          <div>
            <span className="text-[9px] uppercase text-muted-foreground">Date</span>
            <div
              className="text-xs tabular-nums text-muted-foreground"
              suppressHydrationWarning
            >
              {dateStr}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <HeaderStat label="Active" value={active} />
        <HeaderStat label="On Air" value={onAir} accent="green" />
        <HeaderStat label="Warnings" value={warnings} accent={warnings > 0 ? 'orange' : 'default'} />
        <HeaderStat label="Critical" value={criticals} accent={criticals > 0 ? 'red' : 'default'} />

        <div className="mx-1 h-6 w-px bg-border" />

        <div
          className={cn(
            'flex items-center gap-1.5 rounded border px-2 py-1 text-[10px] font-semibold uppercase',
            healthOk
              ? 'border-emerald-200 bg-emerald-50 text-status-onair'
              : 'border-red-200 bg-red-50 text-status-error'
          )}
        >
          <Wifi className="h-3 w-3" />
          {healthOk ? 'Healthy' : 'Degraded'}
        </div>

        <button
          type="button"
          onClick={() => useDemoTourStore.getState().startDemo()}
          title="Demo tour — bấm Next"
          className="rounded border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary hover:bg-primary/15"
        >
          Demo
        </button>
        <HeaderTourButton />

        <button className="relative rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
          <Bell className="h-4 w-4" />
          {warnings + criticals > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-status-error px-0.5 text-[9px] font-bold text-white">
              {warnings + criticals}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2 rounded border border-border bg-muted/30 px-2 py-1">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20">
            <User className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="leading-tight">
            <div className="text-[11px] font-medium">Ops Lead</div>
            <div className="text-[9px] text-muted-foreground">Master Control</div>
          </div>
        </div>
      </div>
    </header>
  );
}

function HeaderStat({
  label,
  value,
  accent = 'default',
}: {
  label: string;
  value: number;
  accent?: 'green' | 'orange' | 'red' | 'default';
}) {
  const color =
    accent === 'green'
      ? 'text-status-onair'
      : accent === 'orange'
        ? 'text-status-warning'
        : accent === 'red'
          ? 'text-status-error'
          : 'text-foreground';
  return (
    <div className="text-center">
      <div className="text-[9px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={cn('font-mono text-sm font-semibold tabular-nums', color)}>{value}</div>
    </div>
  );
}

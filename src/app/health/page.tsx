'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { useAppStore } from '@/lib/stores/app-store';
import { StatusBadge } from '@/components/shared/status-badge';
import { cn } from '@/lib/utils';

export default function HealthPage() {
  const metrics = useAppStore((s) => s.systemMetrics);
  const alerts = useAppStore((s) => s.alerts);
  const acknowledgeAlert = useAppStore((s) => s.acknowledgeAlert);

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div>
        <h1 className="text-sm font-semibold">System Health</h1>
        <p className="text-[11px] text-muted-foreground">
          Infrastructure monitoring · Scheduler through CDN
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.component} className="panel p-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold">{m.component}</div>
              <StatusBadge status={m.status} pulse />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
              <Meter label="CPU" value={m.cpu} unit="%" warn={75} crit={90} />
              <Meter label="Memory" value={m.memory} unit="%" warn={80} crit={92} />
              <Meter label="Network" value={m.network} unit="%" warn={85} crit={95} />
              <div>
                <div className="text-muted-foreground">Latency</div>
                <div className="mono font-semibold">{m.latency.toFixed(0)} ms</div>
              </div>
              <div>
                <div className="text-muted-foreground">Error Rate</div>
                <div
                  className={cn(
                    'mono font-semibold',
                    m.errorRate > 0.1 && 'text-status-warning',
                    m.errorRate > 0.5 && 'text-status-error'
                  )}
                >
                  {m.errorRate.toFixed(2)}%
                </div>
              </div>
              <div>
                <div className="text-muted-foreground">RPS</div>
                <div className="mono font-semibold">{Math.round(m.rps)}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-2">
        {metrics.slice(0, 4).map((m) => (
          <div key={m.component} className="panel flex min-h-[200px] flex-col">
            <div className="panel-header">
              <span className="panel-title">{m.component} · Metrics</span>
              <StatusBadge status={m.status} />
            </div>
            <div className="min-h-0 flex-1 p-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={m.history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(214 18% 88%)" />
                  <XAxis
                    dataKey="time"
                    tick={{ fill: 'hsl(215 14% 42%)', fontSize: 9 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis tick={{ fill: 'hsl(215 14% 42%)', fontSize: 9 }} width={30} />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(0 0% 100%)',
                      border: '1px solid hsl(214 18% 88%)',
                      borderRadius: 6,
                      fontSize: 11,
                      boxShadow: '0 4px 12px rgb(15 23 42 / 0.08)',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="cpu"
                    stroke="hsl(214 85% 48%)"
                    dot={false}
                    strokeWidth={1.5}
                    name="CPU"
                  />
                  <Line
                    type="monotone"
                    dataKey="memory"
                    stroke="hsl(270 55% 52%)"
                    dot={false}
                    strokeWidth={1.5}
                    name="Memory"
                  />
                  <Line
                    type="monotone"
                    dataKey="latency"
                    stroke="hsl(28 90% 48%)"
                    dot={false}
                    strokeWidth={1.5}
                    name="Latency"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">Active Alerts</span>
          <span className="text-[10px] text-muted-foreground">
            {alerts.filter((a) => !a.acknowledged).length} unacknowledged
          </span>
        </div>
        <div className="divide-y divide-border/50">
          {alerts.map((a) => (
            <div key={a.id} className="flex items-center gap-3 px-3 py-2">
              <StatusBadge
                status={
                  a.severity === 'critical' ? 'critical' : a.severity === 'warning' ? 'warning' : 'INFO'
                }
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium">{a.title}</div>
                <div className="truncate text-[11px] text-muted-foreground">{a.message}</div>
              </div>
              <div className="mono text-[10px] text-muted-foreground">
                {a.component}
              </div>
              {!a.acknowledged && (
                <button
                  onClick={() => acknowledgeAlert(a.id)}
                  className="rounded border border-border px-2 py-0.5 text-[10px] hover:bg-accent"
                >
                  Ack
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Meter({
  label,
  value,
  unit,
  warn,
  crit,
}: {
  label: string;
  value: number;
  unit: string;
  warn: number;
  crit: number;
}) {
  const color =
    value >= crit
      ? 'bg-status-error'
      : value >= warn
        ? 'bg-status-warning'
        : 'bg-status-onair';
  return (
    <div>
      <div className="flex justify-between text-muted-foreground">
        <span>{label}</span>
        <span
          className={cn(
            'mono font-semibold text-foreground',
            value >= warn && 'text-status-warning',
            value >= crit && 'text-status-error'
          )}
        >
          {value.toFixed(0)}
          {unit}
        </span>
      </div>
      <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-muted">
        <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${Math.min(100, value)}%` }} />
      </div>
    </div>
  );
}

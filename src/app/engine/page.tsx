'use client';

import { useState } from 'react';
import { mockPipeline } from '@/lib/mock-data';
import { useAppStore } from '@/lib/stores/app-store';
import { StatusBadge } from '@/components/shared/status-badge';
import { cn } from '@/lib/utils';
import type { PipelineComponent } from '@/lib/types';

export default function EnginePage() {
  const systemMetrics = useAppStore((s) => s.systemMetrics);
  const [selected, setSelected] = useState<PipelineComponent | null>(null);

  const components = mockPipeline.map((c) => {
    const metric = systemMetrics.find(
      (m) =>
        m.component.toLowerCase().includes(c.name.toLowerCase().split(' ')[0]) ||
        c.name.toLowerCase().includes(m.component.toLowerCase().split(' ')[0])
    );
    return {
      ...c,
      status: metric?.status || c.status,
      latency: metric?.latency ?? c.latency,
      throughput: metric?.rps ?? c.throughput,
      errorRate: metric?.errorRate ?? c.errorRate,
    };
  });

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div>
        <h1 className="text-sm font-semibold">Playout Engine Visualization</h1>
        <p className="text-[11px] text-muted-foreground">
          End-to-end media pipeline · Content → Player
        </p>
      </div>

      <div className="panel relative min-h-0 flex-1 overflow-auto p-6 scrollbar-thin">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-0">
          {components.map((comp, idx) => (
            <div key={comp.id} className="flex w-full flex-col items-center">
              <button
                onClick={() => setSelected(comp)}
                className={cn(
                  'relative w-full max-w-md rounded border px-4 py-3 text-left transition-all hover:border-primary/50',
                  'bg-card',
                  selected?.id === comp.id && 'border-primary ring-1 ring-primary/40',
                  comp.status === 'healthy' && 'border-status-onair/30',
                  comp.status === 'warning' && 'border-status-warning/40',
                  comp.status === 'critical' && 'border-status-error/40'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold">{comp.name}</div>
                    <div className="text-[10px] text-muted-foreground">{comp.description}</div>
                  </div>
                  <StatusBadge status={comp.status} pulse />
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-[10px]">
                  <Metric label="Latency" value={`${comp.latency.toFixed(0)} ms`} />
                  <Metric label="Throughput" value={`${Math.round(comp.throughput)}/s`} />
                  <Metric label="Error Rate" value={`${comp.errorRate.toFixed(2)}%`} warn={comp.errorRate > 0.1} />
                </div>
                {/* Animated flow dots */}
                <div className="absolute -right-1 top-1/2 hidden -translate-y-1/2 md:block">
                  <span className="block h-2 w-2 animate-pulse-dot rounded-full bg-status-onair/60" />
                </div>
              </button>

              {idx < components.length - 1 && (
                <div className="relative flex h-8 w-0.5 items-center justify-center bg-border">
                  <div className="absolute h-full w-0.5 overflow-hidden">
                    <div className="h-3 w-full animate-scan bg-status-onair/80" />
                  </div>
                  <div className="absolute -bottom-1 h-0 w-0 border-l-[4px] border-r-[4px] border-t-[6px] border-l-transparent border-r-transparent border-t-status-onair/60" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <div className="panel p-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm font-semibold">{selected.name}</div>
              <div className="text-[11px] text-muted-foreground">{selected.description}</div>
            </div>
            <StatusBadge status={selected.status} pulse />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Detail label="Status" value={selected.status} />
            <Detail label="Latency" value={`${selected.latency.toFixed(1)} ms`} />
            <Detail label="Throughput" value={`${Math.round(selected.throughput)} rps`} />
            <Detail label="Error Rate" value={`${selected.errorRate.toFixed(3)}%`} />
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Click components to inspect live metrics. Pipeline data refreshes with system health ticks.
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded bg-muted/40 px-2 py-1">
      <div className="text-muted-foreground">{label}</div>
      <div className={cn('mono font-medium', warn && 'text-status-warning')}>{value}</div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-border px-3 py-2">
      <div className="text-[10px] uppercase text-muted-foreground">{label}</div>
      <div className="mono text-sm font-semibold capitalize">{value}</div>
    </div>
  );
}

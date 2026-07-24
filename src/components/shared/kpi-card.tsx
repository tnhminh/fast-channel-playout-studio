'use client';

import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

export function KpiCard({
  label,
  value,
  icon: Icon,
  accent,
  sub,
  className,
}: {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  accent?: 'green' | 'orange' | 'red' | 'blue' | 'purple' | 'default';
  sub?: string;
  className?: string;
}) {
  const accentMap = {
    green: 'border-l-status-onair text-status-onair',
    orange: 'border-l-status-warning text-status-warning',
    red: 'border-l-status-error text-status-error',
    blue: 'border-l-status-info text-status-info',
    purple: 'border-l-track-promo text-track-promo',
    default: 'border-l-border text-foreground',
  };

  return (
    <div
      className={cn(
        'panel flex items-center gap-3 border-l-[3px] px-3 py-2.5',
        accentMap[accent || 'default'],
        className
      )}
    >
      {Icon && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
          <Icon className="h-4 w-4 opacity-80" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </div>
        <div className="font-mono text-lg font-semibold leading-tight text-foreground">{value}</div>
        {sub && <div className="truncate text-[10px] text-muted-foreground">{sub}</div>}
      </div>
    </div>
  );
}

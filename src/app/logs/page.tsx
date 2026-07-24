'use client';

import { useMemo, useState } from 'react';
import { Pause, Play, Download, Search } from 'lucide-react';
import { toast } from 'sonner';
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
import { formatDateTime, cn } from '@/lib/utils';
import type { EventSeverity } from '@/lib/types';

const SEVERITIES: EventSeverity[] = ['DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL'];

export default function LogsPage() {
  const events = useAppStore((s) => s.systemEvents);
  const channels = useAppStore((s) => s.channels);
  const liveLogPaused = useAppStore((s) => s.liveLogPaused);
  const setLiveLogPaused = useAppStore((s) => s.setLiveLogPaused);

  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('all');
  const [componentFilter, setComponentFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');

  const components = useMemo(
    () => Array.from(new Set(events.map((e) => e.component))).sort(),
    [events]
  );

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (channelFilter !== 'all' && e.channelId !== channelFilter) return false;
      if (componentFilter !== 'all' && e.component !== componentFilter) return false;
      if (severityFilter !== 'all' && e.severity !== severityFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (
          !e.message.toLowerCase().includes(q) &&
          !e.event.toLowerCase().includes(q) &&
          !(e.channelName || '').toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [events, channelFilter, componentFilter, severityFilter, search]);

  const exportLogs = () => {
    const header = ['Timestamp', 'Severity', 'Channel', 'Component', 'Event', 'Message'].join('\t');
    const lines = filtered.map(
      (e) =>
        `${e.timestamp}\t${e.severity}\t${e.channelName || '-'}\t${e.component}\t${e.event}\t${e.message}`
    );
    const blob = new Blob([[header, ...lines].join('\n')], {
      type: 'text/tab-separated-values',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fast-playout-logs-${Date.now()}.tsv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} log entries`);
  };

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-sm font-semibold">Events & System Logs</h1>
          <p className="text-[11px] text-muted-foreground">
            {filtered.length} entries · {liveLogPaused ? 'Paused' : 'Streaming live'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="w-48 pl-7"
              placeholder="Search logs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={channelFilter} onValueChange={setChannelFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Channel" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Channels</SelectItem>
              {channels.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={componentFilter} onValueChange={setComponentFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Component" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Components</SelectItem>
              {components.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="w-28">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {SEVERITIES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant={liveLogPaused ? 'success' : 'outline'}
            size="sm"
            onClick={() => setLiveLogPaused(!liveLogPaused)}
          >
            {liveLogPaused ? (
              <>
                <Play className="h-3.5 w-3.5" /> Resume
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause
              </>
            )}
          </Button>
          <Button variant="outline" size="sm" onClick={exportLogs}>
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
        </div>
      </div>

      <div className="panel min-h-0 flex-1 overflow-auto scrollbar-thin">
        <table className="data-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Severity</th>
              <th>Channel</th>
              <th>Component</th>
              <th>Event</th>
              <th>Message</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 200).map((e) => (
              <tr key={e.id}>
                <td className="mono whitespace-nowrap text-[10px] text-muted-foreground">
                  {formatDateTime(e.timestamp)}
                </td>
                <td>
                  <SeverityBadge severity={e.severity} />
                </td>
                <td className="max-w-[120px] truncate text-muted-foreground">
                  {e.channelName || '—'}
                </td>
                <td className="font-medium">{e.component}</td>
                <td className="mono text-[10px] text-muted-foreground">{e.event}</td>
                <td className="max-w-md truncate">{e.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-16 text-center text-xs text-muted-foreground">
            No log entries match current filters
          </div>
        )}
      </div>
    </div>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const styles: Record<string, string> = {
    CRITICAL: 'bg-red-50 text-status-error border-red-200',
    ERROR: 'bg-red-50 text-status-error border-red-200',
    WARNING: 'bg-amber-50 text-status-warning border-amber-200',
    INFO: 'bg-sky-50 text-status-info border-sky-200',
    DEBUG: 'bg-slate-100 text-muted-foreground border-slate-200',
  };
  return (
    <span
      className={cn(
        'inline-flex rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase',
        styles[severity] || styles.DEBUG
      )}
    >
      {severity}
    </span>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Copy, Download, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/lib/stores/app-store';
import { generateManifest } from '@/lib/mock-data';
import { DEMO_CHANNEL_ID, buildDemoSgaiGuidance } from '@/lib/demo-tour';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatDateTime, cn } from '@/lib/utils';

export default function ManifestPage() {
  const channels = useAppStore((s) => s.channels);
  const selectedChannelId = useAppStore((s) => s.selectedChannelId);
  const setSelectedChannelId = useAppStore((s) => s.setSelectedChannelId);
  const autoRefresh = useAppStore((s) => s.manifestAutoRefresh);
  const setAutoRefresh = useAppStore((s) => s.setManifestAutoRefresh);
  const interval = useAppStore((s) => s.manifestRefreshInterval);
  const setInterval_ = useAppStore((s) => s.setManifestRefreshInterval);

  const [seq, setSeq] = useState(18234);
  const [search, setSearch] = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const refresh = () => {
    setSeq((s) => s + 1);
    setLastRefresh(new Date());
  };

  // Seed last-refresh only on client
  useEffect(() => {
    setLastRefresh(new Date());
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(refresh, interval * 1000);
    return () => clearInterval(t);
  }, [autoRefresh, interval]);

  const isDemo = selectedChannelId === DEMO_CHANNEL_ID;
  const manifest = useMemo(
    () =>
      generateManifest(selectedChannelId, seq, lastRefresh ?? undefined, {
        demoMode: isDemo,
        breakDurationSec: 30,
      }),
    [selectedChannelId, seq, lastRefresh, isDemo]
  );
  const sgaiJson = useMemo(
    () => (isDemo ? buildDemoSgaiGuidance('FAST-DEMO-001', 'BRK-DEMO-001') : null),
    [isDemo]
  );

  const lines = manifest.raw.split('\n');
  const filteredLines = search
    ? lines.map((l, i) => ({ l, i })).filter(({ l }) => l.toLowerCase().includes(search.toLowerCase()))
    : lines.map((l, i) => ({ l, i }));

  const highlight = (line: string) => {
    if (line.startsWith('#')) {
      if (line.includes('SCTE35') || line.includes('DATERANGE')) {
        return 'text-status-warning';
      }
      if (line.includes('DISCONTINUITY') || line.includes('INTERSTITIAL') || line.includes('interstitial')) {
        return 'text-track-promo';
      }
      return 'text-status-info';
    }
    return 'text-status-onair';
  };

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      {isDemo && (
        <div
          data-tour="demo-hls-sgai"
          className="rounded-md border border-violet-300 bg-violet-50 px-3 py-2 text-[11px] text-violet-950"
        >
          <strong>Demo · HLS interstitial + SGAI:</strong> Look for yellow{' '}
          <code className="mono">SCTE35-OUT</code> / <code className="mono">SCTE35-IN</code> and
          purple <code className="mono">com.apple.hls.interstitial</code> with{' '}
          <code className="mono">X-ASSET-LIST</code> → SGAI guidance URL. Tags are simulated for
          walkthrough (not live packager output).
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-sm font-semibold">HLS Manifest Viewer</h1>
          <p className="text-[11px] text-muted-foreground">
            Live media playlist inspection · SCTE-35 & interstitials
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs">
            <Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} />
            Auto Refresh
          </label>
          <Select value={String(interval)} onValueChange={(v) => setInterval_(Number(v))}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[2, 4, 6, 10].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}s
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard.writeText(manifest.raw);
              toast.success('Manifest copied');
            }}
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const blob = new Blob([manifest.raw], { type: 'application/vnd.apple.mpegurl' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${selectedChannelId}.m3u8`;
              a.click();
              URL.revokeObjectURL(url);
              toast.success('Manifest downloaded');
            }}
          >
            <Download className="h-3.5 w-3.5" /> Download
          </Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-12">
        <div className="panel flex flex-col p-3 lg:col-span-2">
          <div className="mb-2 text-[10px] font-semibold uppercase text-muted-foreground">
            Channel
          </div>
          <div className="space-y-1">
            {channels.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedChannelId(c.id)}
                className={cn(
                  'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs transition-colors',
                  selectedChannelId === c.id
                    ? 'bg-primary/15 text-primary'
                    : 'hover:bg-accent text-muted-foreground'
                )}
              >
                <div
                  className="flex h-6 w-6 items-center justify-center rounded text-[8px] font-bold text-white"
                  style={{ backgroundColor: c.logoColor }}
                >
                  {c.logo}
                </div>
                <span className="truncate">{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="panel flex min-h-0 flex-col lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search className="h-3.5 w-3.5 text-muted-foreground" />
            <Input
              className="h-7 border-0 bg-transparent shadow-none focus-visible:ring-0"
              placeholder="Search manifest..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="mono shrink-0 text-[10px] text-muted-foreground" suppressHydrationWarning>
              Updated {lastRefresh ? formatDateTime(lastRefresh.toISOString()).slice(11) : '--:--:--'}
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-auto bg-slate-50 p-3 scrollbar-thin">
            <pre className="manifest-code">
              {filteredLines.map(({ l, i }) => (
                <div key={i} className="flex hover:bg-slate-200/50">
                  <span className="mr-3 w-8 shrink-0 select-none text-right text-muted-foreground/60">
                    {i + 1}
                  </span>
                  <span className={highlight(l)}>{l || ' '}</span>
                </div>
              ))}
            </pre>
          </div>
        </div>

        <div className="panel flex flex-col lg:col-span-3">
          <div className="panel-header">
            <span className="panel-title">Manifest Analysis</span>
          </div>
          <div className="space-y-2 p-3 text-[11px]">
            <Stat label="Segment Count" value={String(manifest.segments.length)} />
            <Stat label="Target Duration" value={`${manifest.targetDuration}s`} />
            <Stat label="Media Sequence" value={String(manifest.mediaSequence)} />
            <Stat label="EXT-X-VERSION" value={String(manifest.version)} />
            <Stat label="SCTE-35 Events" value={String(manifest.scte35Events.length)} />
            <Stat label="Interstitial Events" value={String(manifest.interstitials.length)} />
            <Stat
              label="Manifest Errors"
              value={String(manifest.errors.length)}
              alert={manifest.errors.length > 0}
            />
            <Stat
              label="Manifest Warnings"
              value={String(manifest.warnings.length)}
              warn={manifest.warnings.length > 0}
            />
            {manifest.warnings.map((w, i) => (
              <div key={i} className="rounded border border-status-warning/30 bg-status-warning/10 px-2 py-1 text-status-warning">
                {w}
              </div>
            ))}
            {manifest.errors.map((e, i) => (
              <div key={i} className="rounded border border-status-error/30 bg-status-error/10 px-2 py-1 text-status-error">
                {e}
              </div>
            ))}
            {sgaiJson && (
              <div className="mt-2 border-t border-border pt-2">
                <div className="mb-1 text-[10px] font-semibold uppercase text-violet-700">
                  SGAI guidance (mock)
                </div>
                <pre className="max-h-40 overflow-auto rounded border border-violet-200 bg-violet-50/80 p-2 font-mono text-[9px] leading-snug text-violet-950">
                  {JSON.stringify(sgaiJson, null, 2)}
                </pre>
              </div>
            )}
            <div className="border-t border-border pt-2 text-[10px] text-muted-foreground">
              Last updated: {formatDateTime(manifest.lastUpdated)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  alert,
  warn,
}: {
  label: string;
  value: string;
  alert?: boolean;
  warn?: boolean;
}) {
  return (
    <div className="flex justify-between border-b border-border/40 py-1">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          'mono font-semibold',
          alert && 'text-status-error',
          warn && 'text-status-warning'
        )}
      >
        {value}
      </span>
    </div>
  );
}

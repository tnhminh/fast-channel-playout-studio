'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronRight, X, Play, Sparkles } from 'lucide-react';
import { DEMO_STEPS, DEMO_CHANNEL_ID, buildDemoSgaiGuidance } from '@/lib/demo-tour';
import { useDemoTourStore } from '@/lib/stores/demo-tour-store';
import { useAppStore } from '@/lib/stores/app-store';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

/**
 * Next-only demo: content → schedule → on air → ad → SCTE-35 → HLS interstitial / SGAI.
 */
export function DemoTour() {
  const router = useRouter();
  const pathname = usePathname();
  const active = useDemoTourStore((s) => s.active);
  const stepIndex = useDemoTourStore((s) => s.stepIndex);
  const hydrated = useDemoTourStore((s) => s.hydrated);
  const completed = useDemoTourStore((s) => s.completed);
  const dontShowAgain = useDemoTourStore((s) => s.dontShowAgain);
  const busy = useDemoTourStore((s) => s.busy);
  const hydrate = useDemoTourStore((s) => s.hydrate);
  const startDemo = useDemoTourStore((s) => s.startDemo);
  const next = useDemoTourStore((s) => s.next);
  const skip = useDemoTourStore((s) => s.skip);
  const finish = useDemoTourStore((s) => s.finish);
  const setBusy = useDemoTourStore((s) => s.setBusy);
  const setDontShowAgain = useDemoTourStore((s) => s.setDontShowAgain);

  const importInternetSamples = useAppStore((s) => s.importInternetSamples);
  const runFastDemo = useAppStore((s) => s.runFastDemo);
  const jumpToAdBreak = useAppStore((s) => s.jumpToAdBreak);
  const injectDemoScte35 = useAppStore((s) => s.injectDemoScte35);
  const startChannel = useAppStore((s) => s.startChannel);
  const setPlayoutStatus = useAppStore((s) => s.setPlayoutStatus);
  const setSelectedChannelId = useAppStore((s) => s.setSelectedChannelId);
  const session = useAppStore((s) =>
    s.playoutSessions.find((p) => p.channelId === DEMO_CHANNEL_ID)
  );
  const scteCount = useAppStore(
    (s) => s.scte35Events.filter((e) => e.channelId === DEMO_CHANNEL_ID).length
  );

  const step = DEMO_STEPS[stepIndex];
  const ranForStep = useRef<number>(-1);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated) return;
    if (completed || dontShowAgain) return;
    const t = setTimeout(() => startDemo(), 700);
    return () => clearTimeout(t);
  }, [hydrated, completed, dontShowAgain, startDemo]);

  useEffect(() => {
    if (!active || !step) return;
    if (step.route && pathname !== step.route) {
      router.push(step.route);
    }
    if (ranForStep.current === stepIndex) return;
    ranForStep.current = stepIndex;

    const run = async () => {
      setBusy(true);
      try {
        if (step.id === 'content') {
          const n = importInternetSamples();
          toast.success(n > 0 ? `Đã nạp ${n} video từ internet` : 'Content mẫu đã sẵn sàng');
        }
        if (step.id === 'schedule' || step.id === 'onair') {
          runFastDemo();
          toast.success('FAST Demo Live · playlist + ads + SCTE prepared');
        }
        if (step.id === 'onair') {
          startChannel(DEMO_CHANNEL_ID);
          setPlayoutStatus(DEMO_CHANNEL_ID, 'playing');
        }
        if (step.id === 'ads') {
          const ok = jumpToAdBreak(DEMO_CHANNEL_ID);
          if (ok) toast.warning('AD break · video quảng cáo đang phát');
          else toast.info('Không tìm thấy ad — giữ item hiện tại');
          setPlayoutStatus(DEMO_CHANNEL_ID, 'playing');
        }
        if (step.id === 'scte35') {
          setSelectedChannelId(DEMO_CHANNEL_ID);
          const n = injectDemoScte35(DEMO_CHANNEL_ID);
          toast.success(`SCTE-35: ${n} markers (splice_insert + break_start/end)`);
        }
        if (step.id === 'hls_sgai') {
          setSelectedChannelId(DEMO_CHANNEL_ID);
          injectDemoScte35(DEMO_CHANNEL_ID);
          toast.success('HLS interstitial + SGAI X-ASSET-LIST sẵn sàng trên Manifest');
        }
      } finally {
        setTimeout(() => setBusy(false), 400);
      }
    };
    const t = setTimeout(run, 350);
    return () => clearTimeout(t);
  }, [
    active,
    step,
    stepIndex,
    pathname,
    router,
    importInternetSamples,
    runFastDemo,
    jumpToAdBreak,
    injectDemoScte35,
    startChannel,
    setPlayoutStatus,
    setSelectedChannelId,
    setBusy,
  ]);

  if (!active || !step) return null;

  const isLast = stepIndex === DEMO_STEPS.length - 1;
  const total = DEMO_STEPS.length;
  const isAdNow =
    session?.currentAssetName?.startsWith('AD ·') ||
    session?.currentAssetName?.toLowerCase().includes('samplelib');

  const sgaiPreview =
    step.id === 'hls_sgai'
      ? buildDemoSgaiGuidance('FAST-DEMO-001', 'BRK-DEMO-001')
      : null;

  return (
    <div
      className={cn(
        'pointer-events-none fixed z-[220] flex',
        step.compact
          ? 'bottom-4 right-4 left-4 sm:left-auto sm:w-[400px]'
          : 'inset-0 items-center justify-center bg-slate-900/45 p-4'
      )}
      role="dialog"
      aria-label="Demo tour"
    >
      <div
        className={cn(
          'pointer-events-auto w-full max-w-md rounded-xl border border-border bg-card p-4 shadow-2xl',
          step.compact && 'max-w-none border-primary/30 shadow-lg'
        )}
      >
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-primary">
            <Play className="h-3.5 w-3.5 fill-primary" />
            Demo tour
            <span className="font-mono font-normal text-muted-foreground">
              {stepIndex + 1}/{total}
            </span>
          </div>
          <button
            type="button"
            onClick={skip}
            className="rounded p-0.5 text-muted-foreground hover:bg-accent"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${((stepIndex + 1) / total) * 100}%` }}
          />
        </div>

        <h2 className="text-base font-semibold text-foreground">{step.title}</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{step.body}</p>

        {(step.id === 'onair' || step.id === 'ads') && (
          <div
            className={cn(
              'mt-3 rounded-md border px-2.5 py-2 text-[11px]',
              step.id === 'ads' || isAdNow
                ? 'border-orange-300 bg-orange-50 text-orange-950'
                : 'border-emerald-200 bg-emerald-50 text-emerald-950'
            )}
          >
            <div className="font-semibold">
              {step.id === 'ads' || isAdNow ? 'AD BREAK · đang phát quảng cáo' : 'ON AIR · chương trình'}
            </div>
            <div className="mt-0.5 mono truncate">{session?.currentAssetName || 'Đang load…'}</div>
          </div>
        )}

        {step.id === 'scte35' && (
          <div className="mt-3 space-y-1.5 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-2 text-[11px] text-sky-950">
            <div className="font-semibold">SCTE-35 demo events: {scteCount}</div>
            <div className="mono text-[10px] leading-relaxed">
              splice_insert · break_start · break_end · time_signal
              <br />
              UPID 0x0E:FPT:DEMO:BRK-DEMO-001 · status triggered
            </div>
          </div>
        )}

        {step.id === 'hls_sgai' && sgaiPreview && (
          <div className="mt-3 space-y-1.5 rounded-md border border-violet-200 bg-violet-50 px-2.5 py-2 text-[11px] text-violet-950">
            <div className="font-semibold">SGAI guidance (mock response)</div>
            <pre className="max-h-28 overflow-auto rounded bg-white/80 p-1.5 font-mono text-[9px] leading-snug text-violet-900">
              {JSON.stringify(sgaiPreview, null, 2)}
            </pre>
            <div className="text-[10px] text-violet-800">
              Manifest: CLASS=&quot;com.apple.hls.interstitial&quot; + X-ASSET-LIST → guidance URL
            </div>
          </div>
        )}

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
          <Checkbox
            checked={dontShowAgain}
            onCheckedChange={(v) => setDontShowAgain(!!v)}
          />
          Không tự mở demo lần sau
        </label>

        <div className="mt-4 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={skip}>
            Bỏ qua
          </Button>
          <Button
            size="default"
            className="min-w-[140px]"
            disabled={busy}
            onClick={() => {
              if (isLast) finish();
              else next();
            }}
          >
            {busy ? 'Đang chạy…' : step.nextLabel}
            {!busy && !isLast && <ChevronRight className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function StartDemoButton({
  className,
  label = 'Demo: Next → kênh + SCTE + SGAI',
}: {
  className?: string;
  label?: string;
}) {
  const startDemo = useDemoTourStore((s) => s.startDemo);
  return (
    <Button size="sm" className={className} onClick={() => startDemo()}>
      <Sparkles className="h-3.5 w-3.5" />
      {label}
    </Button>
  );
}

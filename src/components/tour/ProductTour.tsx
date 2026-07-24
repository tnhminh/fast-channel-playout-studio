'use client';

import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  MapPin,
} from 'lucide-react';
import { TOUR_STEPS } from '@/lib/tour-steps';
import { useTourStore } from '@/lib/stores/tour-store';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type { CSSProperties } from 'react';

const PAD = 8;

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function ProductTour() {
  const router = useRouter();
  const pathname = usePathname();
  const active = useTourStore((s) => s.active);
  const stepIndex = useTourStore((s) => s.stepIndex);
  const dontShowAgain = useTourStore((s) => s.dontShowAgain);
  const hydrate = useTourStore((s) => s.hydrate);
  const next = useTourStore((s) => s.next);
  const prev = useTourStore((s) => s.prev);
  const skip = useTourStore((s) => s.skip);
  const finish = useTourStore((s) => s.finish);
  const setDontShowAgain = useTourStore((s) => s.setDontShowAgain);

  const step = TOUR_STEPS[stepIndex];
  const [rect, setRect] = useState<Rect | null>(null);
  const [ready, setReady] = useState(false);

  // Load prefs — operator tour is manual only (DemoTour auto-starts instead)
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Navigate to step route
  useEffect(() => {
    if (!active || !step) return;
    setReady(false);
    if (pathname !== step.route) {
      router.push(step.route);
    }
  }, [active, step, stepIndex, pathname, router]);

  const measure = useCallback(() => {
    if (!active || !step) return;
    if (!step.target) {
      setRect(null);
      setReady(true);
      return;
    }
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
    if (!el) {
      setRect(null);
      setReady(false);
      return;
    }
    // Expand sidebar target into view
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const r = el.getBoundingClientRect();
    setRect({
      top: r.top - PAD,
      left: r.left - PAD,
      width: r.width + PAD * 2,
      height: r.height + PAD * 2,
    });
    setReady(true);
  }, [active, step]);

  useLayoutEffect(() => {
    if (!active) return;
    // Wait for route/content paint
    const timers = [50, 200, 450, 800].map((ms) => setTimeout(measure, ms));
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [active, stepIndex, pathname, measure]);

  // Keyboard
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') skip();
      if (e.key === 'ArrowRight' || e.key === 'Enter') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, next, prev, skip]);

  if (!active || !step) return null;

  const total = TOUR_STEPS.length;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === total - 1;
  const isCenter = step.placement === 'center' || !step.target;

  const cardStyle = getCardStyle(rect, step.placement || 'right', isCenter);

  return (
    <div className="pointer-events-none fixed inset-0 z-[200]" aria-modal role="dialog" aria-label="Product tour">
      {/* Backdrop with spotlight hole */}
      <svg className="pointer-events-auto absolute inset-0 h-full w-full" style={{ width: '100%', height: '100%' }}>
        <defs>
          <mask id="tour-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {rect && ready && (
              <rect
                x={rect.left}
                y={rect.top}
                width={rect.width}
                height={rect.height}
                rx="6"
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(15, 23, 42, 0.55)"
          mask="url(#tour-mask)"
          className="pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        />
      </svg>

      {/* Spotlight ring */}
      {rect && ready && (
        <div
          className="pointer-events-none absolute rounded-md ring-2 ring-primary ring-offset-2 ring-offset-transparent transition-all duration-200"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.05)',
          }}
        />
      )}

      {/* Card */}
      <div
        className={cn(
          'pointer-events-auto absolute z-[210] w-[min(360px,calc(100vw-24px))] rounded-lg border border-border bg-card p-4 shadow-2xl transition-all duration-200',
          isCenter && 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2'
        )}
        style={isCenter ? undefined : cardStyle}
      >
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            Operator tour
            <span className="font-mono text-muted-foreground">
              {stepIndex + 1}/{total}
            </span>
          </div>
          <button
            type="button"
            onClick={skip}
            className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Close tour"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress */}
        <div className="mb-3 h-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${((stepIndex + 1) / total) * 100}%` }}
          />
        </div>

        <h2 className="text-sm font-semibold leading-snug text-foreground">{step.title}</h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">{step.description}</p>
        {step.tip && (
          <div className="mt-2 flex gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2 py-1.5 text-[11px] text-sky-900">
            <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
            <span>{step.tip}</span>
          </div>
        )}

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
          <Checkbox
            checked={dontShowAgain}
            onCheckedChange={(v) => setDontShowAgain(!!v)}
          />
          Don’t show this tour automatically again
        </label>

        <div className="mt-3 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={skip}>
            Skip tour
          </Button>
          <div className="flex gap-1.5">
            <Button variant="outline" size="sm" disabled={isFirst} onClick={prev}>
              <ChevronLeft className="h-3.5 w-3.5" />
              Back
            </Button>
            {isLast ? (
              <Button size="sm" onClick={finish}>
                Finish
              </Button>
            ) : (
              <Button size="sm" onClick={next}>
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function getCardStyle(
  rect: Rect | null,
  placement: string,
  isCenter: boolean
): CSSProperties {
  if (isCenter || !rect) {
    return {};
  }

  const gap = 12;
  const cardW = 360;
  const approxH = 280;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

  let top = rect.top;
  let left = rect.left + rect.width + gap;

  if (placement === 'left') {
    left = rect.left - cardW - gap;
  } else if (placement === 'bottom') {
    top = rect.top + rect.height + gap;
    left = rect.left;
  } else if (placement === 'top') {
    top = rect.top - approxH - gap;
    left = rect.left;
  }

  // Clamp into viewport
  left = Math.max(12, Math.min(left, vw - cardW - 12));
  top = Math.max(12, Math.min(top, vh - approxH - 12));

  // If right placement would overflow, flip left
  if (placement === 'right' && rect.left + rect.width + gap + cardW > vw - 8) {
    left = Math.max(12, rect.left - cardW - gap);
  }

  return { top, left };
}

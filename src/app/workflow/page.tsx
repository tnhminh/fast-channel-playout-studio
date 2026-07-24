'use client';

import Link from 'next/link';
import {
  Tv2,
  Upload,
  ShieldCheck,
  CalendarClock,
  CheckCircle2,
  Megaphone,
  Radio,
  Send,
  Clapperboard,
  Film,
  Cpu,
  Package,
  Server,
  Globe,
  Play,
  DollarSign,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const STEPS = [
  { n: 1, title: 'Create FAST Channel', desc: 'Define channel identity, codecs, and output protocols', href: '/channels', icon: Tv2 },
  { n: 2, title: 'Upload / Register VOD', desc: 'Ingest media assets into the content library', href: '/content', icon: Upload },
  { n: 3, title: 'Analyze & QC', desc: 'Automated technical QC and metadata extraction', href: '/content', icon: ShieldCheck },
  { n: 4, title: 'Build 24/7 Schedule', desc: 'Drag assets onto the linear timeline', href: '/schedule', icon: CalendarClock },
  { n: 5, title: 'Validate Timeline', desc: 'Detect gaps, overlaps, and continuity issues', href: '/schedule', icon: CheckCircle2 },
  { n: 6, title: 'Insert Ad Breaks', desc: 'Configure mid-roll pods and ADS endpoints', href: '/ad-breaks', icon: Megaphone },
  { n: 7, title: 'Create SCTE-35 Events', desc: 'Splice markers for SSAI / SGAI signaling', href: '/scte35', icon: Radio },
  { n: 8, title: 'Publish Schedule', desc: 'Lock and push schedule to playout engine', href: '/schedule', icon: Send },
  { n: 9, title: 'Playout Reads Schedule', desc: 'Engine loads published rundown', href: '/playout', icon: Clapperboard },
  { n: 10, title: 'Sequential VOD Play', desc: 'Assets play in timeline order with transitions', href: '/playout', icon: Film },
  { n: 11, title: 'Process & Encode', desc: 'Decode, process, and encode ABR ladder', href: '/engine', icon: Cpu },
  { n: 12, title: 'Insert SCTE-35', desc: 'Markers injected into elementary stream', href: '/scte35', icon: Radio },
  { n: 13, title: 'Package HLS/DASH', desc: 'Segment packaging and playlist generation', href: '/engine', icon: Package },
  { n: 14, title: 'Publish to Origin', desc: 'Manifest and segments written to origin', href: '/manifest', icon: Server },
  { n: 15, title: 'CDN Distribution', desc: 'Edge nodes cache and deliver stream', href: '/engine', icon: Globe },
  { n: 16, title: 'FAST Player', desc: 'Linear stream consumption by end users', href: '/monitor', icon: Play },
  { n: 17, title: 'SSAI / SGAI Ads', desc: 'Ad decisioning during break windows', href: '/ad-breaks', icon: DollarSign },
];

export default function WorkflowPage() {
  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div>
        <h1 className="text-sm font-semibold">FAST Channel Workflow</h1>
        <p className="text-[11px] text-muted-foreground">
          End-to-end operational path · Content → Schedule → Playout → CDN → Player
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-auto scrollbar-thin">
        <div className="relative mx-auto max-w-3xl space-y-0 pb-8">
          <div className="absolute bottom-8 left-[27px] top-4 w-0.5 bg-border" />
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div key={step.n} className="relative flex gap-4 py-2">
                <div
                  className={cn(
                    'relative z-10 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full border-2 bg-card',
                    idx < 8
                      ? 'border-status-onair/50 text-status-onair'
                      : idx < 14
                        ? 'border-status-info/50 text-status-info'
                        : 'border-track-promo/50 text-track-promo'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span className="mono text-[9px] font-bold">{step.n}</span>
                </div>
                <Link
                  href={step.href}
                  className="panel flex-1 px-4 py-3 transition-colors hover:border-primary/40"
                >
                  <div className="text-xs font-semibold">{step.title}</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">{step.desc}</div>
                  <div className="mt-1 text-[10px] text-primary">Open →</div>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

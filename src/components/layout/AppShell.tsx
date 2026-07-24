'use client';

import { useEffect, useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ProductTour } from '@/components/tour/ProductTour';
import { DemoTour } from '@/components/tour/DemoTour';
import { useAppStore } from '@/lib/stores/app-store';
import { Toaster } from 'sonner';

export function AppShell({ children }: { children: React.ReactNode }) {
  const tickPlayout = useAppStore((s) => s.tickPlayout);
  const tickMetrics = useAppStore((s) => s.tickMetrics);
  const addSystemEvent = useAppStore((s) => s.addSystemEvent);
  const liveLogPaused = useAppStore((s) => s.liveLogPaused);
  const channels = useAppStore((s) => s.channels);
  const [liveReady, setLiveReady] = useState(false);

  // Start live simulation only after mount so first paint matches SSR.
  useEffect(() => {
    setLiveReady(true);
  }, []);

  useEffect(() => {
    if (!liveReady) return;
    const playoutTimer = setInterval(() => tickPlayout(), 1000);
    const metricsTimer = setInterval(() => tickMetrics(), 3000);
    return () => {
      clearInterval(playoutTimer);
      clearInterval(metricsTimer);
    };
  }, [liveReady, tickPlayout, tickMetrics]);

  useEffect(() => {
    if (!liveReady || liveLogPaused) return;
    const events = [
      { severity: 'DEBUG' as const, component: 'Packager', event: 'segment_generated', message: 'Segment generated and published' },
      { severity: 'INFO' as const, component: 'Origin', event: 'cdn_push', message: 'Manifest pushed to CDN edge' },
      { severity: 'DEBUG' as const, component: 'Playout Engine', event: 'frame_advance', message: 'Playhead advanced' },
      { severity: 'INFO' as const, component: 'Encoder', event: 'keyframe', message: 'Keyframe interval maintained (2s)' },
    ];
    const timer = setInterval(() => {
      const ch = channels[Math.floor(Math.random() * channels.length)];
      const t = events[Math.floor(Math.random() * events.length)];
      if (Math.random() > 0.4) {
        addSystemEvent({
          ...t,
          channelId: ch?.id,
          channelName: ch?.name,
        });
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [liveReady, liveLogPaused, addSystemEvent, channels]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 overflow-auto scrollbar-thin">{children}</main>
      </div>
      <Toaster
        theme="light"
        position="bottom-right"
        toastOptions={{
          className: 'border border-border bg-card text-foreground text-xs shadow-md',
        }}
      />
      <DemoTour />
      <ProductTour />
    </div>
  );
}

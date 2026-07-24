'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Tv2,
  Library,
  CalendarClock,
  Clapperboard,
  Megaphone,
  Radio,
  MonitorPlay,
  Activity,
  ScrollText,
  HeartPulse,
  Settings,
  Sparkles,
  GitBranch,
  Film,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard, tourId: 'nav-dashboard' },
  { href: '/channels', label: 'Channels', icon: Tv2, tourId: 'nav-channels' },
  { href: '/content', label: 'Content Library', icon: Library, tourId: 'nav-content' },
  { href: '/schedule', label: 'Schedule', icon: CalendarClock, tourId: 'nav-schedule' },
  { href: '/timeline', label: 'Timeline Editor', icon: Film, tourId: 'nav-timeline' },
  { href: '/playout', label: 'Playout', icon: Clapperboard, tourId: 'nav-playout' },
  { href: '/ad-breaks', label: 'Ad Breaks', icon: Megaphone, tourId: 'nav-ad-breaks' },
  { href: '/scte35', label: 'SCTE-35', icon: Radio, tourId: 'nav-scte35' },
  { href: '/monitor', label: 'Live Monitor', icon: MonitorPlay, tourId: 'nav-monitor' },
  { href: '/epg', label: 'EPG Guide', icon: CalendarClock, tourId: 'nav-epg' },
  { href: '/engine', label: 'Playout Engine', icon: GitBranch, tourId: 'nav-engine' },
  { href: '/manifest', label: 'HLS Manifest', icon: ScrollText, tourId: 'nav-manifest' },
  { href: '/logs', label: 'Events & Logs', icon: Activity, tourId: 'nav-logs' },
  { href: '/health', label: 'System Health', icon: HeartPulse, tourId: 'nav-health' },
  { href: '/ai-scheduler', label: 'AI Scheduler', icon: Sparkles, tourId: 'nav-ai' },
  { href: '/workflow', label: 'Workflow', icon: GitBranch, tourId: 'nav-workflow' },
  { href: '/settings', label: 'Settings', icon: Settings, tourId: 'nav-settings' },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        'flex h-screen shrink-0 flex-col border-r border-border bg-sidebar shadow-sm transition-all duration-200',
        collapsed ? 'w-[52px]' : 'w-[200px]'
      )}
    >
      <div className="flex h-12 items-center gap-2 border-b border-border px-3">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-[10px] font-bold text-primary-foreground shadow-sm">
          FP
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold tracking-wide text-foreground">
              FAST Playout
            </div>
            <div className="truncate text-[9px] uppercase tracking-wider text-muted-foreground">
              Studio · Ops
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? <PanelLeft className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-2 scrollbar-thin">
        <ul className="space-y-0.5 px-1.5">
          {navItems.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(item.href + '/');
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  title={item.label}
                  data-tour={item.tourId}
                  className={cn(
                    'flex items-center gap-2.5 rounded px-2 py-1.5 text-xs transition-colors',
                    active
                      ? 'bg-primary/10 text-primary font-medium shadow-sm ring-1 ring-primary/15'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  )}
                >
                  <Icon className={cn('h-3.5 w-3.5 shrink-0', active && 'text-primary')} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {active && !collapsed && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border p-2">
        {!collapsed ? (
          <div className="rounded-md border border-border bg-muted/50 px-2 py-1.5 text-[10px] text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-status-onair" />
              System Online
            </div>
            <div className="mt-0.5 font-mono">v1.0.0-ops</div>
          </div>
        ) : (
          <div className="flex justify-center">
            <span className="h-2 w-2 animate-pulse-dot rounded-full bg-status-onair" />
          </div>
        )}
      </div>
    </aside>
  );
}

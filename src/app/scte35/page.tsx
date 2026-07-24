'use client';

import { useState } from 'react';
import { Plus, Zap, Calendar, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/lib/stores/app-store';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatDuration, formatTime, formatDateTime, cn, getSecondsFromMidnight } from '@/lib/utils';
import type { SCTE35Type } from '@/lib/types';
import { DEMO_CHANNEL_ID } from '@/lib/demo-tour';

export default function SCTE35Page() {
  const events = useAppStore((s) => s.scte35Events);
  const channels = useAppStore((s) => s.channels);
  const addSCTE35Event = useAppStore((s) => s.addSCTE35Event);
  const triggerSCTE35Event = useAppStore((s) => s.triggerSCTE35Event);
  const cancelSCTE35Event = useAppStore((s) => s.cancelSCTE35Event);
  const selectedChannelId = useAppStore((s) => s.selectedChannelId);
  const setSelectedChannelId = useAppStore((s) => s.setSelectedChannelId);
  const injectDemoScte35 = useAppStore((s) => s.injectDemoScte35);
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState({
    channelId: 'ch_fpt_ent',
    eventType: 'splice_insert' as SCTE35Type,
    duration: 120,
    triggerTime: '',
  });

  const filtered =
    selectedChannelId === 'all'
      ? events
      : events.filter((e) => e.channelId === selectedChannelId);
  const selected = events.find((e) => e.id === selectedId);

  const isDemo = selectedChannelId === DEMO_CHANNEL_ID;

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      {isDemo && (
        <div
          data-tour="demo-scte35"
          className="rounded-md border border-sky-300 bg-sky-50 px-3 py-2 text-[11px] text-sky-950"
        >
          <strong>Demo · SCTE-35:</strong> Events with prefix <code className="mono">SCTE-DEMO-*</code>{' '}
          were injected for ad pod <code className="mono">BRK-DEMO-001</code> (splice_insert,
          break_start, break_end, time_signal). Mock control-plane only — not wire insert into
          encoder TS.
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-sm font-semibold">SCTE-35 Event Manager</h1>
          <p className="text-[11px] text-muted-foreground">
            Splice markers, time signals, and break boundaries
          </p>
        </div>
        <div className="flex gap-2">
          <Select
            value={selectedChannelId === 'all' ? 'all' : selectedChannelId}
            onValueChange={(v) => setSelectedChannelId(v === 'all' ? channels[0]?.id : v)}
          >
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {channels.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isDemo && (
            <Button
              variant="secondary"
              onClick={() => {
                const n = injectDemoScte35(DEMO_CHANNEL_ID);
                toast.success(`Re-injected ${n} demo SCTE-35 events`);
              }}
            >
              Re-inject demo SCTE
            </Button>
          )}
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Insert SCTE-35 Event
          </Button>
        </div>
      </div>

      {/* Visual timeline */}
      <div className="panel p-3">
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          SCTE-35 Timeline · Today
        </div>
        <div className="relative h-12 rounded bg-muted/40">
          {Array.from({ length: 25 }, (_, h) => (
            <div
              key={h}
              className="absolute bottom-0 top-0 border-l border-border/40"
              style={{ left: `${(h / 24) * 100}%` }}
            >
              {h < 24 && (
                <span className="absolute top-0.5 left-0.5 mono text-[8px] text-muted-foreground">
                  {String(h).padStart(2, '0')}
                </span>
              )}
            </div>
          ))}
          {filtered.map((e) => {
            const left = (getSecondsFromMidnight(e.triggerTime) / 86400) * 100;
            const width = Math.max((e.duration / 86400) * 100, 0.4);
            return (
              <button
                key={e.id}
                title={`${e.eventType} @ ${formatTime(e.triggerTime)}`}
                onClick={() => setSelectedId(e.id)}
                className={cn(
                  'absolute top-4 h-5 rounded-sm border border-white/20',
                  e.status === 'triggered' && 'bg-status-warning',
                  e.status === 'completed' && 'bg-status-onair',
                  e.status === 'scheduled' && 'bg-status-info',
                  e.status === 'cancelled' && 'bg-muted-foreground',
                  e.status === 'failed' && 'bg-status-error',
                  selectedId === e.id && 'ring-2 ring-white'
                )}
                style={{ left: `${left}%`, width: `${width}%` }}
              />
            );
          })}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-3">
        <div className="panel min-h-0 overflow-auto xl:col-span-2 scrollbar-thin">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event ID</th>
                <th>Channel</th>
                <th>Event Type</th>
                <th>Trigger Time</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Source</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr
                  key={e.id}
                  className={cn('cursor-pointer', selectedId === e.id && 'selected')}
                  onClick={() => setSelectedId(e.id)}
                >
                  <td className="mono text-[11px]">{e.eventId}</td>
                  <td>{e.channelName}</td>
                  <td>
                    <span className="rounded border border-status-info/40 bg-status-info/15 px-1.5 py-0.5 font-mono text-[10px] text-status-info">
                      {e.eventType}
                    </span>
                  </td>
                  <td className="mono">{formatTime(e.triggerTime)}</td>
                  <td className="mono">{formatDuration(e.duration)}</td>
                  <td>
                    <StatusBadge status={e.status} pulse={e.status === 'triggered'} />
                  </td>
                  <td className="capitalize text-muted-foreground">{e.source.replace('_', ' ')}</td>
                  <td>
                    <div className="flex gap-1">
                      <Button
                        variant="warning"
                        size="xs"
                        disabled={e.status === 'triggered' || e.status === 'completed'}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          triggerSCTE35Event(e.id);
                          toast.warning(`Triggered ${e.eventId}`);
                        }}
                      >
                        <Zap className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        disabled={e.status === 'cancelled' || e.status === 'completed'}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          cancelSCTE35Event(e.id);
                          toast.info('Event cancelled');
                        }}
                      >
                        <XCircle className="h-3 w-3" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel flex flex-col">
          <div className="panel-header">
            <span className="panel-title">Event Detail</span>
          </div>
          {selected ? (
            <div className="space-y-2 p-3 text-[11px]">
              <Row label="Event ID" value={selected.eventId} mono />
              <Row label="SCTE-35 Type" value={selected.eventType} mono />
              <Row label="PTS Time" value={String(selected.ptsTime || '—')} mono />
              <Row label="UTC Time" value={formatDateTime(selected.utcTime)} mono />
              <Row label="Break Duration" value={formatDuration(selected.breakDuration || 0)} />
              <Row label="Segmentation Type" value={selected.segmentationType || '—'} mono />
              <Row label="Segmentation UPID" value={selected.segmentationUpid || '—'} mono />
              <Row label="Status" value={selected.status} />
              <Row label="Source" value={selected.source} />
              <div className="flex flex-col gap-1.5 pt-3">
                <Button
                  variant="warning"
                  size="sm"
                  onClick={() => {
                    triggerSCTE35Event(selected.id);
                    toast.warning('Triggered immediately');
                  }}
                >
                  <Zap className="h-3.5 w-3.5" /> Trigger Immediately
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    cancelSCTE35Event(selected.id);
                    toast.info('Event cancelled');
                  }}
                >
                  <XCircle className="h-3.5 w-3.5" /> Cancel Event
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-[11px] text-muted-foreground">
              Select an event to view SCTE-35 details
            </div>
          )}
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Insert SCTE-35 Event</DialogTitle>
            <DialogDescription>Schedule or prepare a splice marker for insertion.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Field label="Channel">
              <Select
                value={form.channelId}
                onValueChange={(v) => setForm({ ...form, channelId: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {channels.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Event Type">
              <Select
                value={form.eventType}
                onValueChange={(v) => setForm({ ...form, eventType: v as SCTE35Type })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['splice_insert', 'time_signal', 'break_start', 'break_end'].map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Duration (s)">
              <Input
                type="number"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })}
              />
            </Field>
            <Field label="Trigger Time (optional ISO)">
              <Input
                value={form.triggerTime}
                onChange={(e) => setForm({ ...form, triggerTime: e.target.value })}
                placeholder="Defaults to now"
              />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                addSCTE35Event({
                  channelId: form.channelId,
                  eventType: form.eventType,
                  duration: form.duration,
                  triggerTime: form.triggerTime || new Date().toISOString(),
                  source: 'manual',
                });
                toast.success('SCTE-35 event scheduled');
                setOpen(false);
              }}
            >
              <Calendar className="h-3.5 w-3.5" /> Schedule Event
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-2 border-b border-border/40 py-1">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn('text-right font-medium', mono && 'font-mono text-[10px]')}>{value}</span>
    </div>
  );
}

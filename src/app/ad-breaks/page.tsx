'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/lib/stores/app-store';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
import { formatDuration, formatTime } from '@/lib/utils';
import type { AdBreakType } from '@/lib/types';

export default function AdBreaksPage() {
  const adBreaks = useAppStore((s) => s.adBreaks);
  const channels = useAppStore((s) => s.channels);
  const addAdBreak = useAppStore((s) => s.addAdBreak);
  const deleteAdBreak = useAppStore((s) => s.deleteAdBreak);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    breakId: '',
    channelId: 'ch_fpt_ent',
    programName: '',
    duration: 120,
    type: 'mid-roll' as AdBreakType,
    maxAds: 4,
    minAdDuration: 15,
    maxAdDuration: 30,
    allowDynamicAds: true,
    allowFiller: true,
    adsEndpoint: 'https://ads.fptplay.vn/v1/decision',
    vastEndpoint: 'https://ads.fptplay.vn/vast',
    vmapEndpoint: 'https://ads.fptplay.vn/vmap',
    sgaiGuidanceUrl: 'https://sgai.fptplay.vn/v1/guidance',
    trackingEndpoint: 'https://track.fptplay.vn/beacon',
  });

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold">Ad Break Management</h1>
          <p className="text-[11px] text-muted-foreground">
            Configure ad pods, SSAI/SGAI endpoints, and decision status
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> Create Ad Break
        </Button>
      </div>

      <div className="panel min-h-0 flex-1 overflow-auto scrollbar-thin">
        <table className="data-table">
          <thead>
            <tr>
              <th>Break ID</th>
              <th>Channel</th>
              <th>Program</th>
              <th>Start Time</th>
              <th>Duration</th>
              <th>Type</th>
              <th>SCTE-35 Status</th>
              <th>Ad Decision</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {adBreaks.map((ab) => (
              <tr key={ab.id}>
                <td className="mono font-medium">{ab.breakId}</td>
                <td>{ab.channelName}</td>
                <td className="max-w-[140px] truncate">{ab.programName}</td>
                <td className="mono">{formatTime(ab.startTime)}</td>
                <td className="mono">{formatDuration(ab.duration)}</td>
                <td>
                  <span className="rounded border border-track-ad/40 bg-track-ad/15 px-1.5 py-0.5 text-[10px] text-track-ad">
                    {ab.type}
                  </span>
                </td>
                <td>
                  <StatusBadge status={ab.scte35Status} />
                </td>
                <td>
                  <StatusBadge
                    status={
                      ab.adDecisionStatus === 'filled'
                        ? 'PASSED'
                        : ab.adDecisionStatus === 'error'
                          ? 'FAILED'
                          : ab.adDecisionStatus === 'partial'
                            ? 'WARNING'
                            : 'PROCESSING'
                    }
                  />
                  <span className="ml-1 text-[10px] capitalize text-muted-foreground">
                    {ab.adDecisionStatus}
                  </span>
                </td>
                <td>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => {
                      deleteAdBreak(ab.id);
                      toast.success('Ad break deleted');
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Ad Break</DialogTitle>
            <DialogDescription>
              Define pod timing, ad constraints, and ADS integration endpoints.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Break ID">
                <Input
                  value={form.breakId}
                  onChange={(e) => setForm({ ...form, breakId: e.target.value })}
                  placeholder="Auto-generated if empty"
                />
              </Field>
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
              <Field label="Program">
                <Input
                  value={form.programName}
                  onChange={(e) => setForm({ ...form, programName: e.target.value })}
                />
              </Field>
              <Field label="Type">
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm({ ...form, type: v as AdBreakType })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['pre-roll', 'mid-roll', 'post-roll', 'fixed-pod', 'dynamic-pod'].map((t) => (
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
              <Field label="Maximum Ads">
                <Input
                  type="number"
                  value={form.maxAds}
                  onChange={(e) => setForm({ ...form, maxAds: Number(e.target.value) })}
                />
              </Field>
              <Field label="Min Ad Duration (s)">
                <Input
                  type="number"
                  value={form.minAdDuration}
                  onChange={(e) => setForm({ ...form, minAdDuration: Number(e.target.value) })}
                />
              </Field>
              <Field label="Max Ad Duration (s)">
                <Input
                  type="number"
                  value={form.maxAdDuration}
                  onChange={(e) => setForm({ ...form, maxAdDuration: Number(e.target.value) })}
                />
              </Field>
            </div>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-xs">
                <Switch
                  checked={form.allowDynamicAds}
                  onCheckedChange={(v) => setForm({ ...form, allowDynamicAds: v })}
                />
                Allow Dynamic Ads
              </label>
              <label className="flex items-center gap-2 text-xs">
                <Switch
                  checked={form.allowFiller}
                  onCheckedChange={(v) => setForm({ ...form, allowFiller: v })}
                />
                Allow Filler
              </label>
            </div>
            <div className="border-t border-border pt-3">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                ADS Integration
              </div>
              <div className="space-y-2">
                {(
                  [
                    ['adsEndpoint', 'ADS Endpoint'],
                    ['vastEndpoint', 'VAST Endpoint'],
                    ['vmapEndpoint', 'VMAP Endpoint'],
                    ['sgaiGuidanceUrl', 'SGAI Guidance Service URL'],
                    ['trackingEndpoint', 'Tracking Endpoint'],
                  ] as const
                ).map(([key, label]) => (
                  <Field key={key} label={label}>
                    <Input
                      className="font-mono text-[11px]"
                      value={form[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    />
                  </Field>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                addAdBreak(form);
                toast.success('Ad break created');
                setOpen(false);
              }}
            >
              Create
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

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Play, Square, Copy, Pencil, Calendar, Eye, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/lib/stores/app-store';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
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
import { formatNumber, formatBitrate } from '@/lib/utils';
import type { Channel } from '@/lib/types';
import { SUBTITLE_LANG_OPTIONS } from '@/lib/subtitles';

export default function ChannelsPage() {
  const channels = useAppStore((s) => s.channels);
  const addChannel = useAppStore((s) => s.addChannel);
  const updateChannel = useAppStore((s) => s.updateChannel);
  const duplicateChannel = useAppStore((s) => s.duplicateChannel);
  const startChannel = useAppStore((s) => s.startChannel);
  const stopChannel = useAppStore((s) => s.stopChannel);
  const [createOpen, setCreateOpen] = useState(false);
  const [editChannel, setEditChannel] = useState<Channel | null>(null);

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold">Channel Management</h1>
          <p className="text-[11px] text-muted-foreground">
            Configure FAST channels, codecs, and output protocols
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Create Channel
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {channels.map((ch) => (
          <div key={ch.id} className="panel flex flex-col">
            <div className="flex items-start gap-3 border-b border-border p-3">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded text-sm font-bold text-white"
                style={{ backgroundColor: ch.logoColor }}
              >
                {ch.logo}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-sm font-semibold">{ch.name}</h2>
                  <StatusBadge status={ch.status} pulse />
                </div>
                <div className="mono mt-0.5 text-[10px] text-muted-foreground">{ch.channelId}</div>
                <div className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                  {ch.description}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 p-3 text-[11px]">
              <Meta label="Resolution" value={ch.resolution} />
              <Meta label="Frame Rate" value={`${ch.frameRate} fps`} />
              <Meta label="Video" value={`${ch.videoCodec} · ${formatBitrate(ch.videoBitrate)}`} />
              <Meta label="Audio" value={`${ch.audioCodec} · ${formatBitrate(ch.audioBitrate)}`} />
              <Meta label="Output" value={ch.outputProtocols.join(' / ')} />
              <Meta label="Viewers" value={formatNumber(ch.currentViewers)} />
              <Meta
                label="Subtitles"
                value={
                  ch.subtitlesEnabled
                    ? `${(ch.subtitleLanguages || []).join(', ') || ch.language} · def ${ch.defaultSubtitleLanguage || ch.language}`
                    : 'Off'
                }
              />
              <div className="col-span-2">
                <Meta label="Now Playing" value={ch.currentProgram || '—'} />
              </div>
            </div>

            <div className="mt-auto flex flex-wrap gap-1.5 border-t border-border p-2.5">
              <Button variant="outline" size="xs" asChild>
                <Link href={`/schedule?channel=${ch.id}`}>
                  <Calendar className="h-3 w-3" /> Schedule
                </Link>
              </Button>
              <Button variant="outline" size="xs" asChild>
                <Link href={`/playout?channel=${ch.id}`}>
                  <Play className="h-3 w-3" /> Playout
                </Link>
              </Button>
              <Button variant="outline" size="xs" asChild>
                <Link href={`/watch/${ch.id}`}>
                  <ExternalLink className="h-3 w-3" /> Watch
                </Link>
              </Button>
              <Button variant="outline" size="xs" asChild>
                <Link href={`/monitor`}>
                  <Eye className="h-3 w-3" /> Monitor
                </Link>
              </Button>
              <Button variant="outline" size="xs" onClick={() => setEditChannel(ch)}>
                <Pencil className="h-3 w-3" /> Edit
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  duplicateChannel(ch.id);
                  toast.success(`Duplicated ${ch.name}`);
                }}
              >
                <Copy className="h-3 w-3" /> Duplicate
              </Button>
              {ch.status === 'OFFLINE' || ch.status === 'ERROR' ? (
                <Button
                  variant="success"
                  size="xs"
                  onClick={() => {
                    startChannel(ch.id);
                    toast.success(`Starting ${ch.name}`);
                  }}
                >
                  <Play className="h-3 w-3" /> Start
                </Button>
              ) : (
                <Button
                  variant="danger"
                  size="xs"
                  onClick={() => {
                    stopChannel(ch.id);
                    toast.warning(`Stopped ${ch.name}`);
                  }}
                >
                  <Square className="h-3 w-3" /> Stop
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <ChannelFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={(data) => {
          const ch = addChannel(data);
          toast.success(`Channel created: ${ch.name}`);
          setCreateOpen(false);
        }}
      />

      <ChannelFormDialog
        open={!!editChannel}
        onOpenChange={(o) => !o && setEditChannel(null)}
        initial={editChannel || undefined}
        onSubmit={(data) => {
          if (editChannel) {
            updateChannel(editChannel.id, data);
            toast.success('Channel updated');
            setEditChannel(null);
          }
        }}
      />
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[9px] uppercase text-muted-foreground">{label}</div>
      <div className="truncate font-medium">{value}</div>
    </div>
  );
}

function ChannelFormDialog({
  open,
  onOpenChange,
  initial,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial?: Channel;
  onSubmit: (data: Partial<Channel>) => void;
}) {
  const [form, setForm] = useState<Partial<Channel>>({});

  // Reset form when dialog opens
  const handleOpen = (o: boolean) => {
    if (o) {
      setForm(
        initial || {
          name: '',
          channelId: '',
          description: '',
          timezone: 'Asia/Ho_Chi_Minh',
          language: 'vi',
          subtitlesEnabled: true,
          subtitleLanguages: ['vi', 'en'],
          defaultSubtitleLanguage: 'vi',
          burnInSubtitles: false,
          resolution: '1920x1080',
          frameRate: 25,
          videoCodec: 'H.264',
          videoBitrate: 4500,
          audioCodec: 'AAC',
          audioBitrate: 192,
          audioChannels: 2,
          outputProtocols: ['HLS'],
          segmentDuration: 6,
          playlistWindow: 60,
          dvrWindow: 7200,
          lowLatency: false,
        }
      );
    }
    onOpenChange(o);
  };

  const set = <K extends keyof Channel>(key: K, value: Channel[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const protocols = form.outputProtocols || [];

  const toggleProtocol = (p: 'HLS' | 'DASH' | 'RTMP' | 'SRT') => {
    const next = protocols.includes(p)
      ? protocols.filter((x) => x !== p)
      : [...protocols, p];
    set('outputProtocols', next as Channel['outputProtocols']);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit Channel' : 'Create Channel'}</DialogTitle>
          <DialogDescription>
            Configure general, video, audio, and output settings for the FAST channel.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Section title="General Information">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Channel Name">
                <Input value={form.name || ''} onChange={(e) => set('name', e.target.value)} />
              </Field>
              <Field label="Channel ID">
                <Input
                  value={form.channelId || ''}
                  onChange={(e) => set('channelId', e.target.value)}
                  className="font-mono"
                />
              </Field>
              <div className="col-span-2">
                <Field label="Description">
                  <Textarea
                    value={form.description || ''}
                    onChange={(e) => set('description', e.target.value)}
                    rows={2}
                  />
                </Field>
              </div>
              <Field label="Timezone">
                <Select value={form.timezone} onValueChange={(v) => set('timezone', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh</SelectItem>
                    <SelectItem value="UTC">UTC</SelectItem>
                    <SelectItem value="Asia/Singapore">Asia/Singapore</SelectItem>
                    <SelectItem value="America/New_York">America/New_York</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Language">
                <Select value={form.language} onValueChange={(v) => set('language', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="vi">Vietnamese</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="zh">Chinese</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </Section>

          <Section title="Subtitle policy (FAST soft-sub)">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Switch
                  checked={!!form.subtitlesEnabled}
                  onCheckedChange={(v) => set('subtitlesEnabled', v)}
                />
                <Label>Enable subtitles on this channel</Label>
              </div>
              {form.subtitlesEnabled && (
                <>
                  <div>
                    <Label>Available languages</Label>
                    <div className="mt-1.5 flex flex-wrap gap-3">
                      {SUBTITLE_LANG_OPTIONS.map((l) => {
                        const langs = form.subtitleLanguages || [];
                        const on = langs.includes(l.code);
                        return (
                          <label key={l.code} className="flex items-center gap-1.5 text-xs">
                            <Checkbox
                              checked={on}
                              onCheckedChange={() => {
                                const next = on
                                  ? langs.filter((x) => x !== l.code)
                                  : [...langs, l.code];
                                set(
                                  'subtitleLanguages',
                                  next.length ? next : [form.language || 'vi']
                                );
                              }}
                            />
                            {l.label} ({l.code})
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Default subtitle language">
                      <Select
                        value={form.defaultSubtitleLanguage || form.language || 'vi'}
                        onValueChange={(v) => set('defaultSubtitleLanguage', v)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(form.subtitleLanguages || ['vi', 'en']).map((code) => (
                            <SelectItem key={code} value={code}>
                              {code}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                    <div className="flex items-end gap-2 pb-1">
                      <Switch
                        checked={!!form.burnInSubtitles}
                        onCheckedChange={(v) => set('burnInSubtitles', v)}
                      />
                      <Label>Burn-in intent (MVP still soft-sub)</Label>
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Soft WebVTT from assets is filtered by this policy at playout. Attach .vtt on
                    Content Library per asset.
                  </p>
                </>
              )}
            </div>
          </Section>

          <Section title="Video Configuration">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Resolution">
                <Select value={form.resolution} onValueChange={(v) => set('resolution', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1920x1080">1920×1080 (1080p)</SelectItem>
                    <SelectItem value="1280x720">1280×720 (720p)</SelectItem>
                    <SelectItem value="3840x2160">3840×2160 (4K)</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Frame Rate">
                <Select
                  value={String(form.frameRate)}
                  onValueChange={(v) => set('frameRate', Number(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[24, 25, 30, 50, 60].map((f) => (
                      <SelectItem key={f} value={String(f)}>
                        {f} fps
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Video Codec">
                <Select value={form.videoCodec} onValueChange={(v) => set('videoCodec', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="H.264">H.264 / AVC</SelectItem>
                    <SelectItem value="H.265">H.265 / HEVC</SelectItem>
                    <SelectItem value="AV1">AV1</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Video Bitrate (kbps)">
                <Input
                  type="number"
                  value={form.videoBitrate || ''}
                  onChange={(e) => set('videoBitrate', Number(e.target.value))}
                />
              </Field>
            </div>
          </Section>

          <Section title="Audio Configuration">
            <div className="grid grid-cols-3 gap-3">
              <Field label="Audio Codec">
                <Select value={form.audioCodec} onValueChange={(v) => set('audioCodec', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AAC">AAC</SelectItem>
                    <SelectItem value="AC-3">AC-3</SelectItem>
                    <SelectItem value="E-AC-3">E-AC-3</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Audio Bitrate (kbps)">
                <Input
                  type="number"
                  value={form.audioBitrate || ''}
                  onChange={(e) => set('audioBitrate', Number(e.target.value))}
                />
              </Field>
              <Field label="Channels">
                <Select
                  value={String(form.audioChannels)}
                  onValueChange={(v) => set('audioChannels', Number(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">Stereo (2.0)</SelectItem>
                    <SelectItem value="6">5.1 Surround</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </Section>

          <Section title="Output Configuration">
            <div className="flex flex-wrap gap-4">
              {(['HLS', 'DASH', 'RTMP', 'SRT'] as const).map((p) => (
                <label key={p} className="flex items-center gap-2 text-xs">
                  <Checkbox
                    checked={protocols.includes(p)}
                    onCheckedChange={() => toggleProtocol(p)}
                  />
                  {p}
                </label>
              ))}
            </div>
          </Section>

          <Section title="Advanced Configuration">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Segment Duration (s)">
                <Input
                  type="number"
                  value={form.segmentDuration || ''}
                  onChange={(e) => set('segmentDuration', Number(e.target.value))}
                />
              </Field>
              <Field label="Playlist Window (s)">
                <Input
                  type="number"
                  value={form.playlistWindow || ''}
                  onChange={(e) => set('playlistWindow', Number(e.target.value))}
                />
              </Field>
              <Field label="DVR Window (s)">
                <Input
                  type="number"
                  value={form.dvrWindow || ''}
                  onChange={(e) => set('dvrWindow', Number(e.target.value))}
                />
              </Field>
              <div className="flex items-end gap-2 pb-1">
                <Switch
                  checked={!!form.lowLatency}
                  onCheckedChange={(v) => set('lowLatency', v)}
                />
                <Label>Low Latency Mode</Label>
              </div>
            </div>
          </Section>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (!form.name) {
                toast.error('Channel name is required');
                return;
              }
              onSubmit(form);
            }}
          >
            {initial ? 'Save Changes' : 'Create Channel'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </div>
      {children}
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

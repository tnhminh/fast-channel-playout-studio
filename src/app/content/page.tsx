'use client';

import { useMemo, useState } from 'react';
import {
  Search,
  Upload,
  Link2,
  LayoutGrid,
  List,
  X,
  Film,
} from 'lucide-react';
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
import {
  formatDuration,
  formatFileSize,
  formatBitrate,
  formatDateTime,
  statusBg,
  cn,
} from '@/lib/utils';
import type { ContentType, MediaAsset } from '@/lib/types';

const CONTENT_TYPES: ContentType[] = [
  'movie',
  'series',
  'episode',
  'program',
  'clip',
  'promo',
  'bumper',
  'advertisement',
  'filler',
];

export default function ContentPage() {
  const assets = useAppStore((s) => s.assets);
  const addAsset = useAppStore((s) => s.addAsset);
  const deleteAsset = useAppStore((s) => s.deleteAsset);
  const importInternetSamples = useAppStore((s) => s.importInternetSamples);
  const attachSubtitleToAsset = useAppStore((s) => s.attachSubtitleToAsset);
  const ensureAssetSubtitles = useAppStore((s) => s.ensureAssetSubtitles);
  const selectedAssetId = useAppStore((s) => s.selectedAssetId);
  const setSelectedAssetId = useAppStore((s) => s.setSelectedAssetId);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [qcFilter, setQcFilter] = useState<string>('all');
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [sort, setSort] = useState('name');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    type: 'program' as ContentType,
    duration: 1800,
    url: '',
    file: null as File | null,
  });

  const filtered = useMemo(() => {
    let list = [...assets];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.assetId.toLowerCase().includes(q) ||
          a.type.includes(q)
      );
    }
    if (typeFilter !== 'all') list = list.filter((a) => a.type === typeFilter);
    if (qcFilter !== 'all') list = list.filter((a) => a.qcStatus === qcFilter);
    list.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (sort === 'duration') return b.duration - a.duration;
      if (sort === 'date') return b.createdAt.localeCompare(a.createdAt);
      return 0;
    });
    return list;
  }, [assets, search, typeFilter, qcFilter, sort]);

  const selected = assets.find((a) => a.id === selectedAssetId);

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-sm font-semibold">Content Library</h1>
          <p className="text-[11px] text-muted-foreground">
            Media Asset Management · {assets.length} assets ·{' '}
            {assets.filter((a) => a.src).length} playable
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="w-48 pl-7"
              placeholder="Search assets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {CONTENT_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={qcFilter} onValueChange={setQcFilter}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="QC" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All QC</SelectItem>
              <SelectItem value="PASSED">Passed</SelectItem>
              <SelectItem value="PROCESSING">Processing</SelectItem>
              <SelectItem value="WARNING">Warning</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="duration">Duration</SelectItem>
              <SelectItem value="date">Date</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex rounded border border-border">
            <button
              className={cn('p-1.5', view === 'list' && 'bg-accent')}
              onClick={() => setView('list')}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              className={cn('p-1.5', view === 'grid' && 'bg-accent')}
              onClick={() => setView('grid')}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const n = importInternetSamples();
              if (n > 0) toast.success(`Imported ${n} public internet videos`);
              else toast.info('Internet samples already in library');
            }}
          >
            <Link2 className="h-3.5 w-3.5" /> Load internet samples
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setForm({ name: '', type: 'program', duration: 1800, url: '', file: null });
              setUploadOpen(true);
            }}
          >
            <Upload className="h-3.5 w-3.5" /> Upload Asset
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setForm({ name: '', type: 'program', duration: 1800, url: '', file: null });
              setRegisterOpen(true);
            }}
          >
            <Link2 className="h-3.5 w-3.5" /> Register URL
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 gap-3">
        <div className={cn('panel flex min-h-0 flex-col', selected ? 'flex-1' : 'w-full')}>
          {view === 'list' ? (
            <div className="min-h-0 flex-1 overflow-auto scrollbar-thin">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Thumbnail</th>
                    <th>Asset Name</th>
                    <th>Asset ID</th>
                    <th>Type</th>
                    <th>Duration</th>
                    <th>Resolution</th>
                    <th>Codec</th>
                    <th>File Size</th>
                    <th>QC Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a) => (
                    <tr
                      key={a.id}
                      className={cn('cursor-pointer', selectedAssetId === a.id && 'selected')}
                      onClick={() => setSelectedAssetId(a.id)}
                    >
                      <td>
                        <div
                          className="flex h-8 w-12 items-center justify-center rounded text-[9px] font-bold text-white"
                          style={{ backgroundColor: a.thumbnailColor }}
                        >
                          {a.thumbnail}
                        </div>
                      </td>
                      <td className="font-medium">{a.name}</td>
                      <td className="mono text-muted-foreground">{a.assetId}</td>
                      <td>
                        <span className={cn('rounded border px-1.5 py-0.5 text-[10px] capitalize', statusBg(a.type))}>
                          {a.type}
                        </span>
                      </td>
                      <td className="mono">{formatDuration(a.duration)}</td>
                      <td className="mono text-muted-foreground">{a.resolution}</td>
                      <td>{a.codec}</td>
                      <td className="mono text-muted-foreground">{formatFileSize(a.fileSize)}</td>
                      <td>
                        <StatusBadge status={a.qcStatus} />
                      </td>
                      <td className="mono text-[10px] text-muted-foreground">
                        {formatDateTime(a.createdAt).slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <Film className="mb-2 h-8 w-8 opacity-40" />
                  <div className="text-xs">No assets match your filters</div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 overflow-auto p-3 md:grid-cols-3 xl:grid-cols-4 scrollbar-thin">
              {filtered.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setSelectedAssetId(a.id)}
                  className={cn(
                    'panel flex flex-col overflow-hidden text-left transition-colors hover:border-primary/40',
                    selectedAssetId === a.id && 'border-primary/50 ring-1 ring-primary/30'
                  )}
                >
                  <div
                    className="flex h-24 items-center justify-center text-lg font-bold text-white/90"
                    style={{ backgroundColor: a.thumbnailColor }}
                  >
                    {a.thumbnail}
                  </div>
                  <div className="space-y-1 p-2">
                    <div className="truncate text-xs font-medium">{a.name}</div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] capitalize text-muted-foreground">{a.type}</span>
                      <span className="mono text-[10px]">{formatDuration(a.duration)}</span>
                    </div>
                    <StatusBadge status={a.qcStatus} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {selected && (
          <AssetDrawer asset={selected} onClose={() => setSelectedAssetId(null)} onDelete={() => {
            deleteAsset(selected.id);
            setSelectedAssetId(null);
            toast.success('Asset deleted');
          }} />
        )}
      </div>

      <AssetDialog
        open={uploadOpen}
        title="Upload Asset"
        description="Upload a local video file for MVP playout (blob URL — not persisted across full browser restarts)."
        form={form}
        setForm={setForm}
        onOpenChange={setUploadOpen}
        onSubmit={() => {
          if (!form.file && !form.url) {
            toast.error('Choose a video file or paste a URL');
            return;
          }
          const isBlob = Boolean(form.file);
          const src = form.file ? URL.createObjectURL(form.file) : form.url;
          addAsset({
            name: form.name || form.file?.name || 'Uploaded Asset',
            type: form.type,
            duration: form.duration,
            src,
            isBlob,
            fileSize: form.file?.size || 1e9,
            description: isBlob ? 'Local upload (blob URL)' : `Source: ${form.url}`,
          });
          toast.success('Asset ready for MVP playout (QC processing…)');
          setUploadOpen(false);
        }}
        showUrl={false}
        showFile
      />
      <AssetDialog
        open={registerOpen}
        title="Register URL"
        description="Register a progressive MP4/WebM URL. Sample: Google GTV sample bucket works for demo."
        form={form}
        setForm={setForm}
        onOpenChange={setRegisterOpen}
        onSubmit={() => {
          if (!form.url) {
            toast.error('Video URL is required for real playout');
            return;
          }
          addAsset({
            name: form.name || 'Registered Asset',
            type: form.type,
            duration: form.duration,
            src: form.url,
            isBlob: false,
            description: `Source: ${form.url}`,
          });
          toast.success('Playable URL registered — QC processing…');
          setRegisterOpen(false);
        }}
        showUrl
        showFile={false}
      />
    </div>
  );
}

function AssetDrawer({
  asset,
  onClose,
  onDelete,
}: {
  asset: MediaAsset;
  onClose: () => void;
  onDelete: () => void;
}) {
  const attachSubtitleToAsset = useAppStore((s) => s.attachSubtitleToAsset);
  const ensureAssetSubtitles = useAppStore((s) => s.ensureAssetSubtitles);

  return (
    <div className="panel flex w-[340px] shrink-0 flex-col overflow-hidden">
      <div className="panel-header">
        <span className="panel-title">Asset Detail</span>
        <button onClick={onClose} className="rounded p-1 hover:bg-accent">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3 scrollbar-thin">
        <div
          className="relative mb-3 flex h-40 items-center justify-center rounded text-2xl font-bold text-white"
          style={{ backgroundColor: asset.thumbnailColor }}
        >
          {asset.thumbnail}
          <div className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px]">
            {formatDuration(asset.duration)}
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40">
              <div className="ml-0.5 h-0 w-0 border-y-[6px] border-l-[10px] border-y-transparent border-l-white" />
            </div>
          </div>
        </div>

        <h2 className="text-sm font-semibold">{asset.name}</h2>
        <div className="mono mt-0.5 text-[11px] text-muted-foreground">{asset.assetId}</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className={cn('rounded border px-1.5 py-0.5 text-[10px] capitalize', statusBg(asset.type))}>
            {asset.type}
          </span>
          <StatusBadge status={asset.qcStatus} />
        </div>

        {asset.description && (
          <p className="mt-3 text-[11px] text-muted-foreground">{asset.description}</p>
        )}

        <Section title="Technical Metadata">
          <Row label="Duration" value={formatDuration(asset.duration)} />
          <Row label="Resolution" value={asset.resolution} />
          <Row label="Codec" value={asset.codec} />
          <Row label="Bitrate" value={formatBitrate(asset.bitrate)} />
          <Row label="File Size" value={formatFileSize(asset.fileSize)} />
          <Row label="Language" value={asset.language} />
          <Row label="Usage Count" value={String(asset.usageCount)} />
          <Row label="Playable" value={asset.src ? (asset.isBlob ? 'Yes (blob)' : 'Yes (URL)') : 'No'} />
          {asset.src && <Row label="Source" value={asset.src.slice(0, 48) + (asset.src.length > 48 ? '…' : '')} />}
        </Section>
        {asset.src && (
          <Section title="Preview">
            <video
              src={asset.src}
              controls
              className="mt-1 w-full rounded border border-border bg-black"
              preload="metadata"
            />
          </Section>
        )}

        <Section title="Audio Tracks">
          {asset.audioTracks.map((t) => (
            <div key={t.id} className="mb-1 rounded bg-muted/40 px-2 py-1 text-[11px]">
              {t.language} · {t.codec} · {t.channels}ch · {formatBitrate(t.bitrate)}
            </div>
          ))}
          {asset.audioTracks.length === 0 && (
            <div className="text-[11px] text-muted-foreground">None</div>
          )}
        </Section>

        <Section title="Subtitle Tracks">
          {asset.subtitleTracks.map((t) => (
            <div key={t.id} className="mb-1 rounded bg-muted/40 px-2 py-1 text-[11px]">
              <span className="font-medium">{t.label || t.language}</span>
              {' · '}
              {t.format}
              {t.src ? ' · playable' : ''}
              {t.forced ? ' · forced' : ''}
              {t.isDefault ? ' · default' : ''}
            </div>
          ))}
          {asset.subtitleTracks.length === 0 && (
            <div className="text-[11px] text-muted-foreground">None</div>
          )}
          <div className="mt-2 space-y-2 border-t border-border pt-2">
            <div className="text-[10px] font-semibold uppercase text-muted-foreground">
              Attach WebVTT
            </div>
            <select
              id={`sub-lang-${asset.id}`}
              className="h-8 w-full rounded border border-border bg-background px-2 text-xs"
              defaultValue="vi"
            >
              <option value="vi">Vietnamese (vi)</option>
              <option value="en">English (en)</option>
              <option value="zh">Chinese (zh)</option>
              <option value="ko">Korean (ko)</option>
            </select>
            <Input
              type="file"
              accept=".vtt,text/vtt"
              className="text-[11px]"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                const sel = document.getElementById(
                  `sub-lang-${asset.id}`
                ) as HTMLSelectElement | null;
                const language = sel?.value || 'vi';
                attachSubtitleToAsset(asset.id, {
                  language,
                  vttContent: text,
                  fileName: file.name,
                });
                toast.success(`Subtitle ${language} attached`);
                e.target.value = '';
              }}
            />
            <Button
              variant="outline"
              size="xs"
              className="w-full"
              onClick={() => {
                ensureAssetSubtitles(asset.id);
                toast.success('Sample VI/EN WebVTT attached');
              }}
            >
              Add sample VI + EN subs
            </Button>
          </div>
        </Section>

        <Section title="Ad Break Markers">
          {asset.adBreakMarkers.length ? (
            <div className="flex flex-wrap gap-1">
              {asset.adBreakMarkers.map((m) => (
                <span key={m} className="rounded border border-track-ad/40 bg-track-ad/15 px-1.5 py-0.5 font-mono text-[10px] text-track-ad">
                  {formatDuration(m)}
                </span>
              ))}
            </div>
          ) : (
            <div className="text-[11px] text-muted-foreground">No markers</div>
          )}
        </Section>

        <Section title="Usage History">
          <div className="text-[11px] text-muted-foreground">
            Used {asset.usageCount} times across FAST schedules
          </div>
          <div className="mt-1 text-[10px] text-muted-foreground">
            Created {formatDateTime(asset.createdAt)}
          </div>
        </Section>

        <Button variant="danger" size="sm" className="mt-4 w-full" onClick={onDelete}>
          Delete Asset
        </Button>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </div>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border/40 py-1 text-[11px]">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono font-medium">{value}</span>
    </div>
  );
}

function AssetDialog({
  open,
  title,
  description,
  form,
  setForm,
  onOpenChange,
  onSubmit,
  showUrl,
  showFile,
}: {
  open: boolean;
  title: string;
  description: string;
  form: {
    name: string;
    type: ContentType;
    duration: number;
    url: string;
    file: File | null;
  };
  setForm: React.Dispatch<React.SetStateAction<typeof form>>;
  onOpenChange: (o: boolean) => void;
  onSubmit: () => void;
  showUrl: boolean;
  showFile?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Asset Name</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="space-y-1">
            <Label>Type</Label>
            <Select
              value={form.type}
              onValueChange={(v) => setForm((f) => ({ ...f, type: v as ContentType }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONTENT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Duration (seconds)</Label>
            <Input
              type="number"
              value={form.duration}
              onChange={(e) => setForm((f) => ({ ...f, duration: Number(e.target.value) }))}
            />
          </div>
          {showFile && (
            <div className="space-y-1">
              <Label>Video file</Label>
              <Input
                type="file"
                accept="video/mp4,video/webm,video/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setForm((f) => ({
                    ...f,
                    file,
                    name: f.name || file?.name || '',
                  }));
                }}
              />
            </div>
          )}
          {showUrl && (
            <div className="space-y-1">
              <Label>Source URL (mp4/webm)</Label>
              <Input
                value={form.url}
                onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                placeholder="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
              />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={onSubmit}>Confirm</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

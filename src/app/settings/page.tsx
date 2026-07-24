'use client';

import { toast } from 'sonner';
import { useAppStore } from '@/lib/stores/app-store';
import { useTourStore } from '@/lib/stores/tour-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { STORAGE_KEY } from '@/lib/mock-data';
import { StartTourButton } from '@/components/tour/StartTourButton';

export default function SettingsPage() {
  const manifestAutoRefresh = useAppStore((s) => s.manifestAutoRefresh);
  const setManifestAutoRefresh = useAppStore((s) => s.setManifestAutoRefresh);
  const manifestRefreshInterval = useAppStore((s) => s.manifestRefreshInterval);
  const setManifestRefreshInterval = useAppStore((s) => s.setManifestRefreshInterval);
  const dontShowAgain = useTourStore((s) => s.dontShowAgain);
  const setDontShowAgain = useTourStore((s) => s.setDontShowAgain);
  const completed = useTourStore((s) => s.completed);
  const resetTourPrefs = useTourStore((s) => s.resetTourPrefs);

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div>
        <h1 className="text-sm font-semibold">Settings</h1>
        <p className="text-[11px] text-muted-foreground">
          Operator preferences and advanced FAST features
        </p>
      </div>

      <div className="grid max-w-3xl gap-3">
        <Section title="Operator Tour">
          <p className="mb-3 text-[11px] text-muted-foreground">
            Step-by-step walkthrough of the go-live path: channel setup, content, schedule, ads,
            SCTE-35, playout, and monitoring. Status:{' '}
            <span className="font-medium text-foreground">
              {completed ? 'Completed / skipped' : 'Not completed'}
            </span>
            .
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <StartTourButton label="Restart operator tour" />
            <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <Switch checked={dontShowAgain} onCheckedChange={setDontShowAgain} />
              Don’t auto-start tour on load
            </label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                resetTourPrefs();
                toast.success('Tour preferences reset — will auto-start on next load');
              }}
            >
              Reset tour prefs
            </Button>
          </div>
        </Section>

        <Section title="Manifest Viewer">
          <Row
            label="Auto Refresh"
            control={
              <Switch checked={manifestAutoRefresh} onCheckedChange={setManifestAutoRefresh} />
            }
          />
          <Row
            label="Refresh Interval (seconds)"
            control={
              <Input
                type="number"
                className="w-24"
                value={manifestRefreshInterval}
                onChange={(e) => setManifestRefreshInterval(Number(e.target.value) || 6)}
              />
            }
          />
        </Section>

        <Section title="Advanced FAST Features">
          <FeatureRow title="Loop Channels" desc="Continuously loop schedule when day ends" enabled />
          <FeatureRow title="Start-over TV" desc="Allow viewers to restart current program" enabled />
          <FeatureRow title="Catch-up TV" desc="DVR window catch-up playback" enabled />
          <FeatureRow title="DVR Window" desc="Origin retention for timeshift" enabled />
          <FeatureRow title="Multi-language Audio" desc="Alternate audio track switching" enabled />
          <FeatureRow title="Subtitle Management" desc="WebVTT / TTML subtitle tracks" enabled />
          <FeatureRow title="Emergency Content Override" desc="Instant slate / filler switch" enabled />
          <FeatureRow title="Live Input Switching" desc="Hot-switch to live contribution" enabled />
          <FeatureRow title="Backup Asset" desc="Automatic failover media" enabled />
          <FeatureRow title="Failover Channel" desc="Channel-level redundancy" enabled />
          <FeatureRow title="Redundant Playout" desc="Primary + backup playout engines" enabled />
          <FeatureRow title="Black Frame Detection" desc="Video quality monitor" enabled />
          <FeatureRow title="Silence Detection" desc="Audio dropout alerts" enabled />
          <FeatureRow title="Frozen Video Detection" desc="Still-frame detection" enabled />
        </Section>

        <Section title="Data">
          <p className="mb-3 text-[11px] text-muted-foreground">
            Prototype data is persisted in localStorage under key <code className="mono">{STORAGE_KEY}</code>.
          </p>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              if (confirm('Reset all prototype data to factory defaults?')) {
                localStorage.removeItem(STORAGE_KEY);
                toast.success('Data cleared — reloading…');
                setTimeout(() => window.location.reload(), 600);
              }
            }}
          >
            Reset Prototype Data
          </Button>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="panel p-3">
      <div className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </div>
      {children}
    </div>
  );
}

function Row({ label, control }: { label: string; control: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/40 py-2">
      <Label className="text-xs text-foreground">{label}</Label>
      {control}
    </div>
  );
}

function FeatureRow({
  title,
  desc,
  enabled,
}: {
  title: string;
  desc: string;
  enabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/40 py-2">
      <div>
        <div className="text-xs font-medium">{title}</div>
        <div className="text-[10px] text-muted-foreground">{desc}</div>
      </div>
      <Switch defaultChecked={enabled} />
    </div>
  );
}

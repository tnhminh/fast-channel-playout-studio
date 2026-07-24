'use client';

import { useState } from 'react';
import { Sparkles, RefreshCw, Zap, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/lib/stores/app-store';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatDuration, formatTimeShort, itemTypeColor, cn } from '@/lib/utils';
import type { AIScheduleProposal } from '@/lib/types';

const PROMPTS = [
  'Create a 24-hour movie channel schedule with action movies during prime time and family content during daytime.',
  'Build a kids-friendly loop with educational blocks in the morning and cartoons in the afternoon.',
  'Generate a news-heavy schedule with 30-minute news desks and short ad pods between hours.',
  'Design a lifestyle channel day with cooking shows midday and travel content in the evening.',
];

export default function AISchedulerPage() {
  const channels = useAppStore((s) => s.channels);
  const selectedChannelId = useAppStore((s) => s.selectedChannelId);
  const setSelectedChannelId = useAppStore((s) => s.setSelectedChannelId);
  const generateAISchedule = useAppStore((s) => s.generateAISchedule);
  const applyAISchedule = useAppStore((s) => s.applyAISchedule);
  const aiProposals = useAppStore((s) => s.aiProposals);

  const [prompt, setPrompt] = useState(PROMPTS[0]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState<AIScheduleProposal | null>(null);

  const generate = async (optimize = false) => {
    setLoading(true);
    // Simulate AI thinking
    await new Promise((r) => setTimeout(r, 1200));
    const p = optimize && active
      ? `${active.prompt}\n\n[Optimize: reduce ad load slightly, improve prime-time diversity]`
      : prompt;
    const proposal = generateAISchedule(selectedChannelId, p);
    setActive(proposal);
    setLoading(false);
    toast.success(optimize ? 'Schedule optimized' : 'AI schedule generated');
  };

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div>
        <h1 className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-track-promo" />
          AI FAST Channel Scheduler
        </h1>
        <p className="text-[11px] text-muted-foreground">
          Experimental assistant · Prompt-driven 24/7 schedule generation
        </p>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-5">
        <div className="flex flex-col gap-3 lg:col-span-2">
          <div className="panel p-3">
            <div className="mb-2 text-[10px] font-semibold uppercase text-muted-foreground">
              Target Channel
            </div>
            <Select value={selectedChannelId} onValueChange={setSelectedChannelId}>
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

            <div className="mb-1 mt-3 text-[10px] font-semibold uppercase text-muted-foreground">
              Prompt
            </div>
            <Textarea
              rows={5}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="text-xs"
            />

            <div className="mt-2 flex flex-wrap gap-1">
              {PROMPTS.map((p, i) => (
                <button
                  key={i}
                  onClick={() => setPrompt(p)}
                  className="rounded border border-border px-1.5 py-0.5 text-[9px] text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  Example {i + 1}
                </button>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <Button size="sm" disabled={loading || !prompt.trim()} onClick={() => generate(false)}>
                <Sparkles className="h-3.5 w-3.5" />
                {loading ? 'Generating…' : 'Generate Schedule'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={loading || !active}
                onClick={() => generate(false)}
              >
                <RefreshCw className="h-3.5 w-3.5" /> Regenerate
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={loading || !active}
                onClick={() => generate(true)}
              >
                <Zap className="h-3.5 w-3.5" /> Optimize
              </Button>
              <Button
                variant="success"
                size="sm"
                disabled={!active}
                onClick={() => {
                  if (!active) return;
                  applyAISchedule(active.id);
                  toast.success('AI schedule applied as draft — open Schedule to publish');
                }}
              >
                <Check className="h-3.5 w-3.5" /> Apply to Channel
              </Button>
            </div>
          </div>

          {aiProposals.length > 0 && (
            <div className="panel min-h-0 flex-1 overflow-auto scrollbar-thin">
              <div className="panel-header">
                <span className="panel-title">Proposal History</span>
              </div>
              <div className="divide-y divide-border/50">
                {aiProposals.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setActive(p)}
                    className={cn(
                      'w-full px-3 py-2 text-left hover:bg-accent/40',
                      active?.id === p.id && 'bg-primary/10'
                    )}
                  >
                    <div className="line-clamp-2 text-[11px]">{p.prompt}</div>
                    <div className="mt-0.5 mono text-[9px] text-muted-foreground">
                      {p.items.length} items · ad load {p.adLoad}%
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex min-h-0 flex-col gap-3 lg:col-span-3">
          {active ? (
            <>
              <div className="panel p-3">
                <div className="text-[10px] font-semibold uppercase text-muted-foreground">
                  AI Reasoning Summary
                </div>
                <pre className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed text-muted-foreground">
                  {active.reasoning}
                </pre>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="panel p-3">
                  <div className="text-[10px] font-semibold uppercase text-muted-foreground">
                    Content Distribution
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {active.contentDistribution.map((d) => (
                      <div key={d.type}>
                        <div className="flex justify-between text-[11px]">
                          <span className="capitalize">{d.type.replace('_', ' ')}</span>
                          <span className="mono">
                            {d.count} ({d.percentage}%)
                          </span>
                        </div>
                        <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn('h-full rounded-full', itemTypeColor(d.type))}
                            style={{ width: `${d.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="panel p-3">
                  <div className="text-[10px] font-semibold uppercase text-muted-foreground">
                    Ad Load
                  </div>
                  <div className="mt-2 mono text-3xl font-bold text-track-ad">{active.adLoad}%</div>
                  <div className="text-[11px] text-muted-foreground">
                    of total airtime allocated to ad pods
                  </div>
                </div>
                <div className="panel p-3">
                  <div className="text-[10px] font-semibold uppercase text-muted-foreground">
                    Prime Time Analysis
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                    {active.primeTimeAnalysis}
                  </p>
                </div>
              </div>

              <div className="panel min-h-0 flex-1 overflow-auto scrollbar-thin">
                <div className="panel-header">
                  <span className="panel-title">Generated Schedule</span>
                  <span className="text-[10px] text-muted-foreground">
                    {active.items.length} items
                  </span>
                </div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Start</th>
                      <th>End</th>
                      <th>Title</th>
                      <th>Type</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {active.items.slice(0, 80).map((it) => (
                      <tr key={it.id}>
                        <td className="mono">{formatTimeShort(it.startTime)}</td>
                        <td className="mono text-muted-foreground">
                          {formatTimeShort(it.endTime)}
                        </td>
                        <td className="font-medium">{it.assetName}</td>
                        <td>
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px] capitalize text-white',
                              itemTypeColor(it.type)
                            )}
                          >
                            {it.type.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="mono">{formatDuration(it.duration)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="panel flex flex-1 items-center justify-center p-8 text-center">
              <div>
                <Sparkles className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
                <div className="text-sm font-medium">No proposal yet</div>
                <div className="mt-1 max-w-sm text-[11px] text-muted-foreground">
                  Enter a natural-language prompt describing the channel daypart strategy, then
                  generate a schedule.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

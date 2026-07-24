'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Channel,
  MediaAsset,
  Schedule,
  ScheduleItem,
  AdBreak,
  SCTE35Event,
  PlayoutSession,
  SystemEvent,
  SystemMetric,
  Alert,
  AIScheduleProposal,
  ChannelStatus,
  ContentType,
  AdBreakType,
  SCTE35Type,
} from '../types';
import {
  mockChannels,
  mockAssets,
  mockSchedules,
  mockAdBreaks,
  mockSCTE35Events,
  mockPlayoutSessions,
  mockSystemEvents,
  mockSystemMetrics,
  mockAlerts,
  STORAGE_KEY,
} from '../mock-data';
import { generateId, todayISO, randomBetween, randomFloat } from '../utils';
import { addSeconds, format } from 'date-fns';
import { buildPlaylist, playablePlaylist, nextIndex, resolveEntry } from '../playout-engine';
import { buildSampleAssets } from '../mvp-samples';
import { DEMO_CHANNEL_ID } from '../demo-tour';
import { createSubtitleTrack, ensureSampleSubtitles, parseVttFileText, vttToDataUrl } from '../subtitles';

interface AppState {
  hydrated: boolean;
  channels: Channel[];
  assets: MediaAsset[];
  schedules: Schedule[];
  adBreaks: AdBreak[];
  scte35Events: SCTE35Event[];
  playoutSessions: PlayoutSession[];
  systemEvents: SystemEvent[];
  systemMetrics: SystemMetric[];
  alerts: Alert[];
  selectedChannelId: string;
  selectedScheduleItemId: string | null;
  selectedAssetId: string | null;
  scheduleDate: string;
  aiProposals: AIScheduleProposal[];
  liveLogPaused: boolean;
  manifestAutoRefresh: boolean;
  manifestRefreshInterval: number;

  setHydrated: (v: boolean) => void;
  setSelectedChannelId: (id: string) => void;
  setSelectedScheduleItemId: (id: string | null) => void;
  setSelectedAssetId: (id: string | null) => void;
  setScheduleDate: (date: string) => void;
  setLiveLogPaused: (v: boolean) => void;
  setManifestAutoRefresh: (v: boolean) => void;
  setManifestRefreshInterval: (n: number) => void;

  // Channels
  addChannel: (data: Partial<Channel>) => Channel;
  updateChannel: (id: string, data: Partial<Channel>) => void;
  duplicateChannel: (id: string) => void;
  startChannel: (id: string) => void;
  stopChannel: (id: string) => void;
  deleteChannel: (id: string) => void;

  // Assets
  addAsset: (data: Partial<MediaAsset>) => MediaAsset;
  updateAsset: (id: string, data: Partial<MediaAsset>) => void;
  deleteAsset: (id: string) => void;
  importInternetSamples: () => number;
  /** Build a short real-playable schedule from internet sample assets */
  seedMvpPlaylist: (channelId: string) => number;
  attachSubtitleToAsset: (
    assetId: string,
    track: { language: string; label?: string; vttContent?: string; src?: string; fileName?: string }
  ) => void;
  ensureAssetSubtitles: (assetId: string) => void;
  /** One-shot demo: ensure demo channel + content + ads playlist + on air */
  runFastDemo: () => string;
  /** Jump playout queue to next advertisement item */
  jumpToAdBreak: (channelId: string) => boolean;
  /** Insert SCTE-35 events for demo ad pods */
  injectDemoScte35: (channelId: string) => number;

  // Schedule
  getSchedule: (channelId: string, date?: string) => Schedule | undefined;
  addScheduleItem: (channelId: string, item: Omit<ScheduleItem, 'id' | 'scheduleId'>) => void;
  updateScheduleItem: (scheduleId: string, itemId: string, data: Partial<ScheduleItem>) => void;
  deleteScheduleItem: (scheduleId: string, itemId: string) => void;
  reorderScheduleItems: (scheduleId: string, items: ScheduleItem[]) => void;
  validateSchedule: (channelId: string) => { gaps: number; overlaps: number; messages: string[] };
  fillGaps: (channelId: string) => void;
  publishSchedule: (channelId: string) => void;
  autoSchedule: (channelId: string) => void;

  // Ad Breaks
  addAdBreak: (data: Partial<AdBreak>) => void;
  updateAdBreak: (id: string, data: Partial<AdBreak>) => void;
  deleteAdBreak: (id: string) => void;

  // SCTE-35
  addSCTE35Event: (data: Partial<SCTE35Event>) => void;
  updateSCTE35Event: (id: string, data: Partial<SCTE35Event>) => void;
  triggerSCTE35Event: (id: string) => void;
  cancelSCTE35Event: (id: string) => void;

  // Playout (MVP real queue)
  setPlayoutStatus: (channelId: string, status: PlayoutSession['status']) => void;
  skipNext: (channelId: string) => void;
  emergencySwitch: (channelId: string) => void;
  tickPlayout: () => void;
  loadPlaylistItem: (channelId: string, index: number) => void;
  advancePlayout: (channelId: string) => void;
  reportPlayoutProgress: (channelId: string, position: number, duration?: number) => void;
  ensurePlayoutSession: (channelId: string) => void;

  // Events & metrics
  addSystemEvent: (event: Omit<SystemEvent, 'id' | 'timestamp'>) => void;
  tickMetrics: () => void;
  acknowledgeAlert: (id: string) => void;

  // AI Scheduler
  generateAISchedule: (channelId: string, prompt: string) => AIScheduleProposal;
  applyAISchedule: (proposalId: string) => void;
}

const defaultChannel = (): Partial<Channel> => ({
  description: '',
  logo: 'CH',
  logoColor: '#3b82f6',
  status: 'OFFLINE',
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
  currentViewers: 0,
  outputStatus: 'STANDBY',
  health: 'unknown',
  loopChannel: true,
  startOverEnabled: true,
  catchUpEnabled: false,
});

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      channels: mockChannels,
      assets: mockAssets,
      schedules: mockSchedules,
      adBreaks: mockAdBreaks,
      scte35Events: mockSCTE35Events,
      playoutSessions: mockPlayoutSessions,
      systemEvents: mockSystemEvents,
      systemMetrics: mockSystemMetrics,
      alerts: mockAlerts,
      selectedChannelId: 'ch_fpt_ent',
      selectedScheduleItemId: null,
      selectedAssetId: null,
      scheduleDate: todayISO(),
      aiProposals: [],
      liveLogPaused: false,
      manifestAutoRefresh: true,
      manifestRefreshInterval: 6,

      setHydrated: (v) => set({ hydrated: v }),
      setSelectedChannelId: (id) => set({ selectedChannelId: id }),
      setSelectedScheduleItemId: (id) => set({ selectedScheduleItemId: id }),
      setSelectedAssetId: (id) => set({ selectedAssetId: id }),
      setScheduleDate: (date) => set({ scheduleDate: date }),
      setLiveLogPaused: (v) => set({ liveLogPaused: v }),
      setManifestAutoRefresh: (v) => set({ manifestAutoRefresh: v }),
      setManifestRefreshInterval: (n) => set({ manifestRefreshInterval: n }),

      addChannel: (data) => {
        const ch: Channel = {
          id: generateId('ch'),
          name: data.name || 'New Channel',
          channelId: data.channelId || `CH-${Date.now().toString(36).toUpperCase()}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...defaultChannel(),
          ...data,
        } as Channel;
        set((s) => ({
          channels: [...s.channels, ch],
          playoutSessions: [
            ...s.playoutSessions,
            {
              id: `playout_${ch.id}`,
              channelId: ch.id,
              channelName: ch.name,
              status: 'stopped',
              currentIndex: 0,
              currentPosition: 0,
              currentDuration: 0,
              startTime: new Date().toISOString(),
              bitrate: ch.videoBitrate,
              audioLevel: 70,
              viewers: 0,
              mode: 'queue',
            },
          ],
        }));
        get().addSystemEvent({
          severity: 'INFO',
          channelId: ch.id,
          channelName: ch.name,
          component: 'Channels',
          event: 'channel_created',
          message: `Channel created: ${ch.name} (${ch.channelId})`,
        });
        return ch;
      },

      updateChannel: (id, data) => {
        set((s) => ({
          channels: s.channels.map((c) =>
            c.id === id ? { ...c, ...data, updatedAt: new Date().toISOString() } : c
          ),
        }));
      },

      duplicateChannel: (id) => {
        const src = get().channels.find((c) => c.id === id);
        if (!src) return;
        get().addChannel({
          ...src,
          id: undefined,
          name: `${src.name} (Copy)`,
          channelId: `${src.channelId}-COPY`,
          status: 'OFFLINE',
          currentViewers: 0,
          outputStatus: 'STANDBY',
        });
      },

      startChannel: (id) => {
        get().ensurePlayoutSession(id);
        get().loadPlaylistItem(id, 0);
        set((s) => ({
          channels: s.channels.map((c) =>
            c.id === id
              ? { ...c, status: 'STARTING' as ChannelStatus, outputStatus: 'STANDBY' as const }
              : c
          ),
          playoutSessions: s.playoutSessions.map((p) =>
            p.channelId === id ? { ...p, status: 'playing' as const } : p
          ),
        }));
        get().addSystemEvent({
          severity: 'INFO',
          channelId: id,
          channelName: get().channels.find((c) => c.id === id)?.name,
          component: 'Playout Engine',
          event: 'channel_starting',
          message: `Channel starting MVP queue playout...`,
        });
        setTimeout(() => {
          set((s) => ({
            channels: s.channels.map((c) =>
              c.id === id
                ? {
                    ...c,
                    status: 'ON_AIR' as ChannelStatus,
                    outputStatus: 'LIVE' as const,
                    health: 'healthy' as const,
                  }
                : c
            ),
          }));
          get().addSystemEvent({
            severity: 'INFO',
            channelId: id,
            channelName: get().channels.find((c) => c.id === id)?.name,
            component: 'Playout Engine',
            event: 'channel_on_air',
            message: `Channel is now ON AIR (real HTML5 queue playout)`,
          });
        }, 600);
      },

      stopChannel: (id) => {
        set((s) => ({
          channels: s.channels.map((c) =>
            c.id === id
              ? {
                  ...c,
                  status: 'OFFLINE' as ChannelStatus,
                  outputStatus: 'STANDBY' as const,
                  currentViewers: 0,
                }
              : c
          ),
          playoutSessions: s.playoutSessions.map((p) =>
            p.channelId === id ? { ...p, status: 'stopped' as const } : p
          ),
        }));
        get().addSystemEvent({
          severity: 'WARNING',
          channelId: id,
          channelName: get().channels.find((c) => c.id === id)?.name,
          component: 'Playout Engine',
          event: 'channel_stopped',
          message: `Channel stopped by operator`,
        });
      },

      deleteChannel: (id) => {
        set((s) => ({
          channels: s.channels.filter((c) => c.id !== id),
          schedules: s.schedules.filter((sch) => sch.channelId !== id),
        }));
      },

      addAsset: (data) => {
        let asset: MediaAsset = {
          id: generateId('asset'),
          name: data.name || 'New Asset',
          assetId: data.assetId || `AST-${Date.now().toString(36).toUpperCase()}`,
          type: (data.type as ContentType) || 'program',
          duration: data.duration || 1800,
          resolution: data.resolution || '1920x1080',
          codec: data.codec || 'H.264',
          bitrate: data.bitrate || 5000,
          fileSize: data.fileSize || 1e9,
          qcStatus: 'PROCESSING',
          thumbnail: (data.name || 'NA').slice(0, 3).toUpperCase(),
          thumbnailColor: '#3b82f6',
          audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
          subtitleTracks: [],
          adBreakMarkers: [],
          language: 'vi',
          createdAt: new Date().toISOString(),
          usageCount: 0,
          ...data,
        } as MediaAsset;
        if (!asset.subtitleTracks?.length) {
          asset = ensureSampleSubtitles(asset);
        }
        set((s) => ({ assets: [asset, ...s.assets] }));
        get().addSystemEvent({
          severity: 'INFO',
          component: 'Content Library',
          event: 'asset_registered',
          message: `Asset registered: ${asset.name} (${asset.assetId}) — QC processing`,
        });
        setTimeout(() => {
          set((s) => ({
            assets: s.assets.map((a) =>
              a.id === asset.id ? { ...a, qcStatus: 'PASSED' as const } : a
            ),
          }));
          get().addSystemEvent({
            severity: 'INFO',
            component: 'QC',
            event: 'qc_passed',
            message: `QC PASSED: ${asset.name}`,
          });
        }, 3000);
        return asset;
      },

      updateAsset: (id, data) => {
        set((s) => ({
          assets: s.assets.map((a) => (a.id === id ? { ...a, ...data } : a)),
        }));
      },

      deleteAsset: (id) => {
        set((s) => ({ assets: s.assets.filter((a) => a.id !== id) }));
      },

      importInternetSamples: () => {
        const samples = buildSampleAssets().map(ensureSampleSubtitles);
        const existingIds = new Set(get().assets.map((a) => a.id));
        const existingSrc = new Set(get().assets.map((a) => a.src).filter(Boolean));
        const fresh = samples.filter((s) => !existingIds.has(s.id) && !existingSrc.has(s.src));
        if (fresh.length) {
          set((s) => ({ assets: [...fresh, ...s.assets] }));
          get().addSystemEvent({
            severity: 'INFO',
            component: 'Content Library',
            event: 'internet_samples_imported',
            message: `Imported ${fresh.length} public internet VOD samples (real MP4 URLs + VTT subs)`,
          });
        }
        return fresh.length;
      },

      attachSubtitleToAsset: (assetId, track) => {
        const asset = get().assets.find((a) => a.id === assetId);
        if (!asset) return;
        let vttContent = track.vttContent;
        let src = track.src;
        if (vttContent) {
          vttContent = parseVttFileText(vttContent);
          src = vttToDataUrl(vttContent);
        }
        const sub = createSubtitleTrack(track.language, {
          label: track.label,
          vttContent,
          src,
          durationSec: asset.duration,
        });
        set((s) => ({
          assets: s.assets.map((a) =>
            a.id === assetId
              ? {
                  ...a,
                  subtitleTracks: [
                    ...a.subtitleTracks.filter((t) => t.language !== track.language),
                    sub,
                  ],
                }
              : a
          ),
        }));
        get().addSystemEvent({
          severity: 'INFO',
          component: 'Content Library',
          event: 'subtitle_attached',
          message: `Subtitle ${track.language} attached to ${asset.name}${track.fileName ? ` (${track.fileName})` : ''}`,
        });
      },

      ensureAssetSubtitles: (assetId) => {
        set((s) => ({
          assets: s.assets.map((a) => (a.id === assetId ? ensureSampleSubtitles(a) : a)),
        }));
      },

      seedMvpPlaylist: (channelId) => {
        get().importInternetSamples();
        const playable = get()
          .assets.filter(
            (a) =>
              a.src &&
              a.qcStatus === 'PASSED' &&
              a.duration > 0 &&
              a.duration <= 120 &&
              !a.isBlob
          )
          .slice(0, 16);
        if (!playable.length) return 0;
        const date = get().scheduleDate;
        const scheduleId = generateId('sch');
        let cursor = new Date(`${date}T00:00:00`);
        const items: ScheduleItem[] = [];
        // Repeat samples to fill ~30–60 min of continuous demo queue
        for (let round = 0; round < 4; round++) {
          for (const asset of playable) {
            const start = cursor.toISOString();
            const end = addSeconds(cursor, asset.duration).toISOString();
            const typeMap: Record<string, ScheduleItem['type']> = {
              movie: 'program',
              program: 'program',
              episode: 'program',
              clip: 'program',
              promo: 'promo',
              bumper: 'promo',
              advertisement: 'ad_break',
              filler: 'filler',
            };
            items.push({
              id: generateId('si'),
              scheduleId,
              assetId: asset.id,
              assetName: asset.name,
              type: typeMap[asset.type] || 'program',
              startTime: start,
              endTime: end,
              duration: asset.duration,
              transition: 'cut',
              track: asset.type === 'advertisement' ? 'ad_break' : 'video',
            });
            cursor = addSeconds(cursor, asset.duration);
          }
        }
        set((s) => ({
          schedules: [
            ...s.schedules.filter((sch) => !(sch.channelId === channelId && sch.date === date)),
            {
              id: scheduleId,
              channelId,
              date,
              status: 'published',
              items,
              publishedAt: new Date().toISOString(),
              gaps: 0,
              overlaps: 0,
              adLoad: 8,
            },
          ],
        }));
        get().loadPlaylistItem(channelId, 0);
        get().addSystemEvent({
          severity: 'INFO',
          channelId,
          channelName: get().channels.find((c) => c.id === channelId)?.name,
          component: 'Scheduler',
          event: 'mvp_playlist_seeded',
          message: `Seeded MVP playlist with ${items.length} internet sample items`,
        });
        return items.length;
      },

      runFastDemo: () => {
        get().importInternetSamples();
        const existing = get().channels.find((c) => c.id === DEMO_CHANNEL_ID);
        if (!existing) {
          get().addChannel({
            id: DEMO_CHANNEL_ID,
            name: 'FAST Demo Live',
            channelId: 'FAST-DEMO-001',
            description: 'Auto demo channel — real internet VOD + ad pods + multi-language subtitles',
            logo: 'DEMO',
            logoColor: '#2563eb',
            loopChannel: true,
            status: 'OFFLINE',
            subtitlesEnabled: true,
            subtitleLanguages: ['vi', 'en'],
            defaultSubtitleLanguage: 'vi',
            burnInSubtitles: false,
            language: 'vi',
          });
        }
        set({ selectedChannelId: DEMO_CHANNEL_ID });

        // Build explicit demo sequence: program → promo → AD → program → AD → filler
        const assets = get().assets.filter((a) => a.src && a.qcStatus === 'PASSED' && !a.isBlob);
        const programs = assets.filter((a) =>
          ['movie', 'program', 'clip', 'episode'].includes(a.type)
        );
        const promos = assets.filter((a) => ['promo', 'bumper'].includes(a.type));
        const ads = assets.filter((a) => a.type === 'advertisement');
        const fillers = assets.filter((a) => a.type === 'filler');

        const pick = <T,>(arr: T[], i: number) => arr[i % Math.max(arr.length, 1)];
        const sequence: { asset: (typeof assets)[0]; type: ScheduleItem['type'] }[] = [];
        for (let i = 0; i < 8; i++) {
          if (programs.length) sequence.push({ asset: pick(programs, i), type: 'program' });
          if (promos.length) sequence.push({ asset: pick(promos, i), type: 'promo' });
          if (ads.length) sequence.push({ asset: pick(ads, i), type: 'ad_break' });
          if (programs.length) sequence.push({ asset: pick(programs, i + 3), type: 'program' });
          if (ads.length) sequence.push({ asset: pick(ads, i + 1), type: 'ad_break' });
          if (fillers.length) sequence.push({ asset: pick(fillers, i), type: 'filler' });
        }

        const date = get().scheduleDate;
        const scheduleId = generateId('sch');
        let cursor = new Date(`${date}T00:00:00`);
        const items: ScheduleItem[] = sequence.map((s) => {
          const start = cursor.toISOString();
          const dur = Math.min(s.asset.duration || 15, 90);
          const end = addSeconds(cursor, dur).toISOString();
          cursor = addSeconds(cursor, dur);
          return {
            id: generateId('si'),
            scheduleId,
            assetId: s.asset.id,
            assetName: s.type === 'ad_break' ? `AD · ${s.asset.name}` : s.asset.name,
            type: s.type,
            startTime: start,
            endTime: end,
            duration: dur,
            transition: 'cut' as const,
            track: s.type === 'ad_break' ? ('ad_break' as const) : ('video' as const),
            adBreakConfig:
              s.type === 'ad_break'
                ? { enabled: true, maxAds: 3, type: 'mid-roll' as const }
                : undefined,
          };
        });

        set((s) => ({
          schedules: [
            ...s.schedules.filter(
              (sch) => !(sch.channelId === DEMO_CHANNEL_ID && sch.date === date)
            ),
            {
              id: scheduleId,
              channelId: DEMO_CHANNEL_ID,
              date,
              status: 'published',
              items,
              publishedAt: new Date().toISOString(),
              gaps: 0,
              overlaps: 0,
              adLoad: 25,
            },
          ],
          selectedChannelId: DEMO_CHANNEL_ID,
        }));

        get().ensurePlayoutSession(DEMO_CHANNEL_ID);
        get().loadPlaylistItem(DEMO_CHANNEL_ID, 0);
        get().startChannel(DEMO_CHANNEL_ID);
        get().injectDemoScte35(DEMO_CHANNEL_ID);
        get().addSystemEvent({
          severity: 'INFO',
          channelId: DEMO_CHANNEL_ID,
          channelName: 'FAST Demo Live',
          component: 'Demo',
          event: 'fast_demo_started',
          message: `FAST demo live with ${items.length} items + SCTE-35/SGAI tags prepared`,
        });
        return DEMO_CHANNEL_ID;
      },

      jumpToAdBreak: (channelId) => {
        const schedule = get().getSchedule(channelId);
        const entries = playablePlaylist(buildPlaylist(schedule, get().assets));
        const session = get().playoutSessions.find((p) => p.channelId === channelId);
        if (!entries.length || !session) return false;
        const from = session.currentIndex + 1;
        let idx = entries.findIndex((e, i) => i >= from && e.item.type === 'ad_break');
        if (idx < 0) idx = entries.findIndex((e) => e.item.type === 'ad_break');
        if (idx < 0) return false;
        get().loadPlaylistItem(channelId, idx);
        set((s) => ({
          playoutSessions: s.playoutSessions.map((p) =>
            p.channelId === channelId ? { ...p, status: 'playing' as const } : p
          ),
        }));
        // Pair ad jump with SCTE markers for demo continuity
        get().injectDemoScte35(channelId);
        get().addSystemEvent({
          severity: 'WARNING',
          channelId,
          channelName: get().channels.find((c) => c.id === channelId)?.name,
          component: 'Demo',
          event: 'demo_ad_break',
          message: `Jumped to ad break: ${entries[idx].title}`,
        });
        return true;
      },

      injectDemoScte35: (channelId) => {
        const ch = get().channels.find((c) => c.id === channelId);
        const channelName = ch?.name || 'FAST Demo Live';
        const now = new Date();
        const breakId = 'BRK-DEMO-001';
        const duration = 30;
        const base = {
          channelId,
          channelName,
          source: 'scheduler' as const,
          segmentationUpid: `0x0E:FPT:DEMO:${breakId}`,
        };
        const events: SCTE35Event[] = [
          {
            id: generateId('scte'),
            eventId: `SCTE-DEMO-${format(now, 'HHmmss')}-OUT`,
            ...base,
            eventType: 'splice_insert',
            triggerTime: now.toISOString(),
            duration,
            status: 'triggered',
            ptsTime: 3_400_000_000 + randomBetween(1000, 9999),
            utcTime: now.toISOString(),
            breakDuration: duration,
            segmentationType: '0x34',
          },
          {
            id: generateId('scte'),
            eventId: `SCTE-DEMO-${format(now, 'HHmmss')}-START`,
            ...base,
            eventType: 'break_start',
            triggerTime: now.toISOString(),
            duration,
            status: 'triggered',
            ptsTime: 3_400_000_100 + randomBetween(1000, 9999),
            utcTime: now.toISOString(),
            breakDuration: duration,
            segmentationType: '0x22',
          },
          {
            id: generateId('scte'),
            eventId: `SCTE-DEMO-${format(now, 'HHmmss')}-END`,
            ...base,
            eventType: 'break_end',
            triggerTime: addSeconds(now, duration).toISOString(),
            duration: 0,
            status: 'scheduled',
            ptsTime: 3_400_030_000 + randomBetween(1000, 9999),
            utcTime: addSeconds(now, duration).toISOString(),
            breakDuration: 0,
            segmentationType: '0x23',
          },
          {
            id: generateId('scte'),
            eventId: `SCTE-DEMO-${format(now, 'HHmmss')}-TS`,
            ...base,
            eventType: 'time_signal',
            triggerTime: now.toISOString(),
            duration,
            status: 'triggered',
            ptsTime: 3_400_000_200 + randomBetween(1000, 9999),
            utcTime: now.toISOString(),
            breakDuration: duration,
            segmentationType: '0x30',
          },
        ];
        set((s) => ({
          scte35Events: [...events, ...s.scte35Events.filter((e) => !e.eventId.startsWith('SCTE-DEMO-'))],
          selectedChannelId: channelId,
        }));
        // Also ensure an ad break row exists for ADS/SGAI UI
        const hasAb = get().adBreaks.some((a) => a.breakId === breakId && a.channelId === channelId);
        if (!hasAb) {
          get().addAdBreak({
            breakId,
            channelId,
            programName: 'FAST Demo Live · Mid-roll',
            startTime: now.toISOString(),
            duration,
            type: 'mid-roll',
            maxAds: 2,
            minAdDuration: 15,
            maxAdDuration: 15,
            allowDynamicAds: true,
            allowFiller: true,
            adsEndpoint: 'https://ads.fptplay.vn/v1/decision',
            vastEndpoint: 'https://ads.fptplay.vn/vast',
            vmapEndpoint: 'https://ads.fptplay.vn/vmap',
            sgaiGuidanceUrl: `https://sgai.fptplay.vn/v1/guidance?channel=${ch?.channelId || 'FAST-DEMO-001'}&break=${breakId}`,
            trackingEndpoint: 'https://track.fptplay.vn/beacon',
          });
          set((s) => ({
            adBreaks: s.adBreaks.map((a) =>
              a.breakId === breakId
                ? {
                    ...a,
                    scte35Status: 'triggered' as const,
                    adDecisionStatus: 'filled' as const,
                  }
                : a
            ),
          }));
        } else {
          set((s) => ({
            adBreaks: s.adBreaks.map((a) =>
              a.breakId === breakId
                ? {
                    ...a,
                    scte35Status: 'triggered' as const,
                    adDecisionStatus: 'filled' as const,
                  }
                : a
            ),
          }));
        }
        get().addSystemEvent({
          severity: 'INFO',
          channelId,
          channelName,
          component: 'SCTE-35',
          event: 'demo_scte35_injected',
          message: `Demo SCTE-35: splice_insert + break_start/end + time_signal for ${breakId}`,
        });
        get().addSystemEvent({
          severity: 'INFO',
          channelId,
          channelName,
          component: 'SGAI',
          event: 'guidance_prepared',
          message: `SGAI guidance URL ready for interstitial X-ASSET-LIST (${breakId})`,
        });
        return events.length;
      },

      getSchedule: (channelId, date) => {
        const d = date || get().scheduleDate;
        return get().schedules.find((s) => s.channelId === channelId && s.date === d);
      },

      addScheduleItem: (channelId, itemData) => {
        const date = get().scheduleDate;
        set((s) => {
          let schedules = [...s.schedules];
          let schedule = schedules.find((sch) => sch.channelId === channelId && sch.date === date);
          if (!schedule) {
            schedule = {
              id: generateId('sch'),
              channelId,
              date,
              status: 'draft',
              items: [],
              gaps: 0,
              overlaps: 0,
              adLoad: 0,
            };
            schedules.push(schedule);
          }
          const newItem: ScheduleItem = {
            ...itemData,
            id: generateId('si'),
            scheduleId: schedule.id,
          };
          schedules = schedules.map((sch) =>
            sch.id === schedule!.id
              ? {
                  ...sch,
                  status: sch.status === 'live' ? 'draft' : sch.status,
                  items: [...sch.items, newItem].sort(
                    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
                  ),
                }
              : sch
          );
          return { schedules };
        });
        get().addSystemEvent({
          severity: 'INFO',
          channelId,
          channelName: get().channels.find((c) => c.id === channelId)?.name,
          component: 'Scheduler',
          event: 'item_added',
          message: `Schedule item added: ${itemData.assetName}`,
        });
      },

      updateScheduleItem: (scheduleId, itemId, data) => {
        set((s) => ({
          schedules: s.schedules.map((sch) =>
            sch.id === scheduleId
              ? {
                  ...sch,
                  items: sch.items.map((it) => (it.id === itemId ? { ...it, ...data } : it)),
                }
              : sch
          ),
        }));
      },

      deleteScheduleItem: (scheduleId, itemId) => {
        set((s) => ({
          schedules: s.schedules.map((sch) =>
            sch.id === scheduleId
              ? { ...sch, items: sch.items.filter((it) => it.id !== itemId) }
              : sch
          ),
          selectedScheduleItemId:
            s.selectedScheduleItemId === itemId ? null : s.selectedScheduleItemId,
        }));
      },

      reorderScheduleItems: (scheduleId, items) => {
        set((s) => ({
          schedules: s.schedules.map((sch) =>
            sch.id === scheduleId ? { ...sch, items } : sch
          ),
        }));
      },

      validateSchedule: (channelId) => {
        const schedule = get().getSchedule(channelId);
        const messages: string[] = [];
        let gaps = 0;
        let overlaps = 0;
        if (!schedule || schedule.items.length === 0) {
          return { gaps: 1, overlaps: 0, messages: ['Schedule is empty'] };
        }
        const sorted = [...schedule.items].sort(
          (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
        );
        for (let i = 0; i < sorted.length - 1; i++) {
          const curEnd = new Date(sorted[i].endTime).getTime();
          const nextStart = new Date(sorted[i + 1].startTime).getTime();
          const diff = (nextStart - curEnd) / 1000;
          if (diff > 1) {
            gaps++;
            messages.push(
              `Gap of ${Math.round(diff)}s between "${sorted[i].assetName}" and "${sorted[i + 1].assetName}"`
            );
          } else if (diff < -1) {
            overlaps++;
            messages.push(
              `Overlap of ${Math.round(-diff)}s between "${sorted[i].assetName}" and "${sorted[i + 1].assetName}"`
            );
          }
        }
        set((s) => ({
          schedules: s.schedules.map((sch) =>
            sch.id === schedule.id
              ? {
                  ...sch,
                  gaps,
                  overlaps,
                  status: gaps === 0 && overlaps === 0 ? 'validated' : sch.status,
                }
              : sch
          ),
        }));
        get().addSystemEvent({
          severity: gaps || overlaps ? 'WARNING' : 'INFO',
          channelId,
          channelName: get().channels.find((c) => c.id === channelId)?.name,
          component: 'Scheduler',
          event: 'schedule_validated',
          message: `Validation: ${gaps} gaps, ${overlaps} overlaps`,
        });
        return { gaps, overlaps, messages };
      },

      fillGaps: (channelId) => {
        const schedule = get().getSchedule(channelId);
        if (!schedule) return;
        const filler = get().assets.find((a) => a.type === 'filler');
        if (!filler) return;
        const sorted = [...schedule.items].sort(
          (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
        );
        const newItems: ScheduleItem[] = [];
        for (let i = 0; i < sorted.length - 1; i++) {
          newItems.push(sorted[i]);
          const curEnd = new Date(sorted[i].endTime);
          const nextStart = new Date(sorted[i + 1].startTime);
          const gapSec = (nextStart.getTime() - curEnd.getTime()) / 1000;
          if (gapSec > 1) {
            newItems.push({
              id: generateId('si'),
              scheduleId: schedule.id,
              assetId: filler.id,
              assetName: filler.name,
              type: 'filler',
              startTime: curEnd.toISOString(),
              endTime: nextStart.toISOString(),
              duration: gapSec,
              transition: 'cut',
              track: 'video',
            });
          }
        }
        if (sorted.length) newItems.push(sorted[sorted.length - 1]);
        set((s) => ({
          schedules: s.schedules.map((sch) =>
            sch.id === schedule.id ? { ...sch, items: newItems, gaps: 0 } : sch
          ),
        }));
        get().addSystemEvent({
          severity: 'INFO',
          channelId,
          channelName: get().channels.find((c) => c.id === channelId)?.name,
          component: 'Scheduler',
          event: 'gaps_filled',
          message: `Automatic filler insertion completed`,
        });
      },

      publishSchedule: (channelId) => {
        const result = get().validateSchedule(channelId);
        if (result.overlaps > 0) return;
        const schedule = get().getSchedule(channelId);
        if (!schedule) return;
        set((s) => ({
          schedules: s.schedules.map((sch) =>
            sch.id === schedule.id
              ? { ...sch, status: 'published', publishedAt: new Date().toISOString() }
              : sch
          ),
        }));
        get().addSystemEvent({
          severity: 'INFO',
          channelId,
          channelName: get().channels.find((c) => c.id === channelId)?.name,
          component: 'Scheduler',
          event: 'schedule_published',
          message: `Schedule published for ${format(new Date(), 'yyyy-MM-dd')}`,
        });
      },

      autoSchedule: (channelId) => {
        const assets = get().assets.filter(
          (a) => a.qcStatus === 'PASSED' && ['movie', 'program', 'episode', 'promo', 'filler'].includes(a.type)
        );
        const programs = assets.filter((a) => ['movie', 'program', 'episode'].includes(a.type));
        const promos = assets.filter((a) => a.type === 'promo');
        const fillers = assets.filter((a) => a.type === 'filler');
        const date = get().scheduleDate;
        const scheduleId = generateId('sch');
        const items: ScheduleItem[] = [];
        let cursor = new Date(`${date}T00:00:00`);
        const endOfDay = new Date(`${date}T23:59:59`);
        let i = 0;
        while (cursor < endOfDay && i < 60) {
          const prog = programs[i % programs.length];
          const start = cursor.toISOString();
          const end = addSeconds(cursor, prog.duration).toISOString();
          if (new Date(end) > endOfDay) break;
          items.push({
            id: generateId('si'),
            scheduleId,
            assetId: prog.id,
            assetName: prog.name,
            type: 'program',
            startTime: start,
            endTime: end,
            duration: prog.duration,
            transition: 'cut',
            track: 'video',
          });
          cursor = addSeconds(cursor, prog.duration);
          if (promos.length && i % 2 === 0) {
            const promo = promos[i % promos.length];
            const ps = cursor.toISOString();
            const pe = addSeconds(cursor, promo.duration).toISOString();
            items.push({
              id: generateId('si'),
              scheduleId,
              assetId: promo.id,
              assetName: promo.name,
              type: 'promo',
              startTime: ps,
              endTime: pe,
              duration: promo.duration,
              transition: 'cut',
              track: 'video',
            });
            cursor = addSeconds(cursor, promo.duration);
          }
          if (i % 3 === 2) {
            const adDur = 90;
            const as_ = cursor.toISOString();
            const ae = addSeconds(cursor, adDur).toISOString();
            items.push({
              id: generateId('si'),
              scheduleId,
              assetId: 'asset_ad_01',
              assetName: 'Ad Break Pod',
              type: 'ad_break',
              startTime: as_,
              endTime: ae,
              duration: adDur,
              transition: 'cut',
              track: 'ad_break',
              adBreakConfig: { enabled: true, maxAds: 3, type: 'mid-roll' },
              scte35Config: { enabled: true, eventType: 'splice_insert' },
            });
            cursor = addSeconds(cursor, adDur);
          }
          i++;
        }
        if (cursor < endOfDay && fillers.length) {
          const remaining = Math.floor((endOfDay.getTime() - cursor.getTime()) / 1000);
          items.push({
            id: generateId('si'),
            scheduleId,
            assetId: fillers[0].id,
            assetName: fillers[0].name,
            type: 'filler',
            startTime: cursor.toISOString(),
            endTime: endOfDay.toISOString(),
            duration: remaining,
            transition: 'cut',
            track: 'video',
          });
        }
        set((s) => ({
          schedules: [
            ...s.schedules.filter((sch) => !(sch.channelId === channelId && sch.date === date)),
            {
              id: scheduleId,
              channelId,
              date,
              status: 'draft',
              items,
              gaps: 0,
              overlaps: 0,
              adLoad: 6.5,
            },
          ],
        }));
        get().addSystemEvent({
          severity: 'INFO',
          channelId,
          channelName: get().channels.find((c) => c.id === channelId)?.name,
          component: 'Scheduler',
          event: 'auto_schedule',
          message: `Auto-generated schedule with ${items.length} items`,
        });
      },

      addAdBreak: (data) => {
        const ch = get().channels.find((c) => c.id === data.channelId) || get().channels[0];
        const ab: AdBreak = {
          id: generateId('ab'),
          breakId: data.breakId || `BRK-${Date.now().toString(36).toUpperCase()}`,
          channelId: ch.id,
          channelName: ch.name,
          programName: data.programName || 'Unknown',
          startTime: data.startTime || new Date().toISOString(),
          duration: data.duration || 120,
          type: (data.type as AdBreakType) || 'mid-roll',
          scte35Status: 'pending',
          adDecisionStatus: 'pending',
          maxAds: data.maxAds || 4,
          minAdDuration: data.minAdDuration || 15,
          maxAdDuration: data.maxAdDuration || 30,
          allowDynamicAds: data.allowDynamicAds ?? true,
          allowFiller: data.allowFiller ?? true,
          adsEndpoint: data.adsEndpoint,
          vastEndpoint: data.vastEndpoint,
          vmapEndpoint: data.vmapEndpoint,
          sgaiGuidanceUrl: data.sgaiGuidanceUrl,
          trackingEndpoint: data.trackingEndpoint,
        };
        set((s) => ({ adBreaks: [ab, ...s.adBreaks] }));
        get().addSystemEvent({
          severity: 'INFO',
          channelId: ch.id,
          channelName: ch.name,
          component: 'ADS',
          event: 'ad_break_created',
          message: `Ad break created: ${ab.breakId} (${ab.type}, ${ab.duration}s)`,
        });
      },

      updateAdBreak: (id, data) => {
        set((s) => ({
          adBreaks: s.adBreaks.map((a) => (a.id === id ? { ...a, ...data } : a)),
        }));
      },

      deleteAdBreak: (id) => {
        set((s) => ({ adBreaks: s.adBreaks.filter((a) => a.id !== id) }));
      },

      addSCTE35Event: (data) => {
        const ch = get().channels.find((c) => c.id === data.channelId) || get().channels[0];
        const evt: SCTE35Event = {
          id: generateId('scte'),
          eventId: data.eventId || `SCTE-${format(new Date(), 'yyyyMMdd')}-${randomBetween(100, 999)}`,
          channelId: ch.id,
          channelName: ch.name,
          eventType: (data.eventType as SCTE35Type) || 'splice_insert',
          triggerTime: data.triggerTime || new Date().toISOString(),
          duration: data.duration || 120,
          status: 'scheduled',
          source: data.source || 'manual',
          ptsTime: data.ptsTime || randomBetween(3000000000, 4000000000),
          utcTime: data.triggerTime || new Date().toISOString(),
          breakDuration: data.breakDuration || data.duration || 120,
          segmentationType: data.segmentationType || '0x34',
          segmentationUpid: data.segmentationUpid || `0x0E:FPT:MANUAL:${Date.now().toString(36)}`,
        };
        set((s) => ({ scte35Events: [evt, ...s.scte35Events] }));
        get().addSystemEvent({
          severity: 'INFO',
          channelId: ch.id,
          channelName: ch.name,
          component: 'SCTE-35',
          event: 'scte35_created',
          message: `SCTE-35 ${evt.eventType} scheduled: ${evt.eventId}`,
        });
      },

      updateSCTE35Event: (id, data) => {
        set((s) => ({
          scte35Events: s.scte35Events.map((e) => (e.id === id ? { ...e, ...data } : e)),
        }));
      },

      triggerSCTE35Event: (id) => {
        set((s) => ({
          scte35Events: s.scte35Events.map((e) =>
            e.id === id ? { ...e, status: 'triggered' as const } : e
          ),
        }));
        const evt = get().scte35Events.find((e) => e.id === id);
        if (evt) {
          get().addSystemEvent({
            severity: 'WARNING',
            channelId: evt.channelId,
            channelName: evt.channelName,
            component: 'SCTE-35',
            event: 'scte35_triggered',
            message: `SCTE-35 ${evt.eventType} triggered immediately: ${evt.eventId}`,
          });
        }
      },

      cancelSCTE35Event: (id) => {
        set((s) => ({
          scte35Events: s.scte35Events.map((e) =>
            e.id === id ? { ...e, status: 'cancelled' as const } : e
          ),
        }));
      },

      setPlayoutStatus: (channelId, status) => {
        set((s) => ({
          playoutSessions: s.playoutSessions.map((p) =>
            p.channelId === channelId ? { ...p, status } : p
          ),
        }));
        if (status === 'stopped') get().stopChannel(channelId);
        if (status === 'playing') {
          const ch = get().channels.find((c) => c.id === channelId);
          if (ch && ch.status === 'OFFLINE') get().startChannel(channelId);
          else {
            get().ensurePlayoutSession(channelId);
            const session = get().playoutSessions.find((p) => p.channelId === channelId);
            if (session && !session.currentSrc) get().loadPlaylistItem(channelId, session.currentIndex || 0);
          }
        }
      },

      ensurePlayoutSession: (channelId) => {
        const ch = get().channels.find((c) => c.id === channelId);
        if (!ch) return;
        const exists = get().playoutSessions.some((p) => p.channelId === channelId);
        if (exists) return;
        set((s) => ({
          playoutSessions: [
            ...s.playoutSessions,
            {
              id: `playout_${channelId}`,
              channelId,
              channelName: ch.name,
              status: 'stopped',
              currentIndex: 0,
              currentPosition: 0,
              currentDuration: 0,
              startTime: new Date().toISOString(),
              bitrate: ch.videoBitrate,
              audioLevel: 70,
              viewers: 0,
              mode: 'queue',
            },
          ],
        }));
      },

      loadPlaylistItem: (channelId, index) => {
        const schedule = get().getSchedule(channelId);
        const entries = playablePlaylist(buildPlaylist(schedule, get().assets));
        const entry = resolveEntry(entries, index);
        if (!entry) return;
        set((s) => ({
          playoutSessions: s.playoutSessions.map((p) =>
            p.channelId === channelId
              ? {
                  ...p,
                  currentIndex: entry.index,
                  currentItemId: entry.item.id,
                  currentAssetId: entry.asset?.id,
                  currentAssetName: entry.title,
                  currentSrc: entry.src,
                  currentPosition: 0,
                  currentDuration: entry.duration,
                }
              : p
          ),
          channels: s.channels.map((c) =>
            c.id === channelId
              ? {
                  ...c,
                  currentProgram: entry.title,
                  currentProgramId: entry.asset?.id,
                }
              : c
          ),
        }));
      },

      advancePlayout: (channelId) => {
        const ch = get().channels.find((c) => c.id === channelId);
        const session = get().playoutSessions.find((p) => p.channelId === channelId);
        if (!session) return;
        const schedule = get().getSchedule(channelId);
        const entries = playablePlaylist(buildPlaylist(schedule, get().assets));
        const ni = nextIndex(entries, session.currentIndex, ch?.loopChannel ?? true);
        if (ni === null) {
          get().setPlayoutStatus(channelId, 'stopped');
          get().addSystemEvent({
            severity: 'INFO',
            channelId,
            channelName: ch?.name,
            component: 'Playout Engine',
            event: 'playlist_ended',
            message: 'Playlist ended (loop disabled)',
          });
          return;
        }
        get().loadPlaylistItem(channelId, ni);
        set((s) => ({
          playoutSessions: s.playoutSessions.map((p) =>
            p.channelId === channelId ? { ...p, status: 'playing' as const } : p
          ),
        }));
        get().addSystemEvent({
          severity: 'INFO',
          channelId,
          channelName: ch?.name,
          component: 'Playout Engine',
          event: 'item_transition',
          message: `Advanced to playlist index ${ni}`,
        });
      },

      reportPlayoutProgress: (channelId, position, duration) => {
        set((s) => ({
          playoutSessions: s.playoutSessions.map((p) =>
            p.channelId === channelId
              ? {
                  ...p,
                  currentPosition: Math.max(0, position),
                  currentDuration: duration && duration > 0 ? duration : p.currentDuration,
                  audioLevel: Math.max(25, Math.min(95, 55 + Math.sin(position) * 20 + randomBetween(-5, 5))),
                }
              : p
          ),
        }));
      },

      skipNext: (channelId) => {
        const session = get().playoutSessions.find((p) => p.channelId === channelId);
        if (!session) return;
        get().advancePlayout(channelId);
        get().addSystemEvent({
          severity: 'WARNING',
          channelId,
          channelName: session.channelName,
          component: 'Playout Engine',
          event: 'skip_next',
          message: `Operator skip to next playlist item`,
        });
      },

      emergencySwitch: (channelId) => {
        const filler = get().assets.find((a) => a.type === 'filler' && a.src) || get().assets.find((a) => a.src);
        set((s) => ({
          playoutSessions: s.playoutSessions.map((p) =>
            p.channelId === channelId
              ? {
                  ...p,
                  status: 'emergency' as const,
                  currentAssetName: filler?.name || 'Emergency Slate',
                  currentAssetId: filler?.id,
                  currentSrc: filler?.src,
                  currentPosition: 0,
                  currentDuration: filler?.duration || 60,
                }
              : p
          ),
          channels: s.channels.map((c) =>
            c.id === channelId
              ? {
                  ...c,
                  status: 'WARNING' as ChannelStatus,
                  currentProgram: filler?.name || 'Emergency Slate',
                }
              : c
          ),
        }));
        get().addSystemEvent({
          severity: 'CRITICAL',
          channelId,
          channelName: get().channels.find((c) => c.id === channelId)?.name,
          component: 'Playout Engine',
          event: 'emergency_switch',
          message: `EMERGENCY OVERRIDE — ${filler?.name || 'slate'}`,
        });
      },

      tickPlayout: () => {
        // MVP: real video element drives position via reportPlayoutProgress.
        // Only keep light telemetry (viewers/bitrate) for on-air sessions.
        set((s) => ({
          playoutSessions: s.playoutSessions.map((p) => {
            if (p.status !== 'playing' && p.status !== 'emergency') return p;
            return {
              ...p,
              bitrate: Math.max(500, p.bitrate + randomBetween(-30, 30)),
              viewers: Math.max(0, p.viewers + randomBetween(-8, 12)),
            };
          }),
          channels: s.channels.map((c) => {
            const session = s.playoutSessions.find((p) => p.channelId === c.id);
            if (!session || (session.status !== 'playing' && session.status !== 'emergency')) return c;
            return {
              ...c,
              currentViewers: session.viewers,
              currentProgram: session.currentAssetName || c.currentProgram,
            };
          }),
        }));
      },

      addSystemEvent: (event) => {
        if (get().liveLogPaused) return;
        const evt: SystemEvent = {
          ...event,
          id: generateId('evt'),
          timestamp: new Date().toISOString(),
        };
        set((s) => ({ systemEvents: [evt, ...s.systemEvents].slice(0, 500) }));
      },

      tickMetrics: () => {
        set((s) => ({
          systemMetrics: s.systemMetrics.map((m) => {
            const cpu = Math.max(5, Math.min(98, m.cpu + randomFloat(-3, 3)));
            const memory = Math.max(10, Math.min(95, m.memory + randomFloat(-2, 2)));
            const latency = Math.max(1, m.latency + randomFloat(-5, 5));
            const errorRate = Math.max(0, m.errorRate + randomFloat(-0.02, 0.02, 2));
            const rps = Math.max(0, m.rps + randomFloat(-m.rps * 0.05, m.rps * 0.05));
            const history = [
              ...m.history.slice(1),
              {
                time: format(new Date(), 'HH:mm'),
                cpu,
                memory,
                latency,
                errorRate,
                rps,
              },
            ];
            const status =
              cpu > 90 || errorRate > 0.5
                ? 'critical'
                : cpu > 75 || errorRate > 0.1
                  ? 'warning'
                  : 'healthy';
            return {
              ...m,
              cpu,
              memory,
              latency,
              errorRate,
              rps,
              network: Math.max(5, Math.min(99, m.network + randomFloat(-4, 4))),
              status,
              history,
            };
          }),
        }));
      },

      acknowledgeAlert: (id) => {
        set((s) => ({
          alerts: s.alerts.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)),
        }));
      },

      generateAISchedule: (channelId, prompt) => {
        const assets = get().assets.filter((a) => a.qcStatus === 'PASSED');
        const isMovie =
          /movie/i.test(prompt) || get().channels.find((c) => c.id === channelId)?.name.includes('Movie');
        const isKids = /kids|family|children/i.test(prompt);
        const isAction = /action/i.test(prompt);
        const isFamily = /family|daytime/i.test(prompt);

        let pool = assets.filter((a) => ['movie', 'program', 'episode'].includes(a.type));
        if (isMovie) pool = assets.filter((a) => a.type === 'movie');
        if (isKids) pool = assets.filter((a) => a.genre?.includes('Kids') || a.genre?.includes('Family') || a.type === 'episode');

        const date = get().scheduleDate;
        const scheduleId = generateId('sch');
        const items: ScheduleItem[] = [];
        let cursor = new Date(`${date}T00:00:00`);
        const endOfDay = new Date(`${date}T23:59:59`);
        let i = 0;

        const daytimePool = isFamily
          ? assets.filter((a) => a.genre?.includes('Family') || a.genre?.includes('Kids') || a.genre?.includes('Lifestyle'))
          : pool;
        const primePool = isAction
          ? assets.filter((a) => a.genre?.includes('Action') || a.type === 'movie')
          : pool;

        while (cursor < endOfDay && i < 50) {
          const hour = cursor.getHours();
          const usePool = hour >= 19 && hour < 23 ? (primePool.length ? primePool : pool) : (daytimePool.length ? daytimePool : pool);
          if (!usePool.length) break;
          const prog = usePool[i % usePool.length];
          const start = cursor.toISOString();
          const end = addSeconds(cursor, prog.duration).toISOString();
          if (new Date(end) > endOfDay) break;
          items.push({
            id: generateId('si'),
            scheduleId,
            assetId: prog.id,
            assetName: prog.name,
            type: 'program',
            startTime: start,
            endTime: end,
            duration: prog.duration,
            transition: 'cut',
            track: 'video',
          });
          cursor = addSeconds(cursor, prog.duration);

          // promo + ad every other item
          if (i % 2 === 0) {
            const promo = assets.find((a) => a.type === 'promo');
            if (promo) {
              items.push({
                id: generateId('si'),
                scheduleId,
                assetId: promo.id,
                assetName: promo.name,
                type: 'promo',
                startTime: cursor.toISOString(),
                endTime: addSeconds(cursor, promo.duration).toISOString(),
                duration: promo.duration,
                transition: 'cut',
                track: 'video',
              });
              cursor = addSeconds(cursor, promo.duration);
            }
            const adDur = hour >= 19 ? 120 : 90;
            items.push({
              id: generateId('si'),
              scheduleId,
              assetId: 'asset_ad_01',
              assetName: 'AI Ad Pod',
              type: 'ad_break',
              startTime: cursor.toISOString(),
              endTime: addSeconds(cursor, adDur).toISOString(),
              duration: adDur,
              transition: 'cut',
              track: 'ad_break',
              adBreakConfig: { enabled: true, maxAds: 4, type: 'mid-roll' },
              scte35Config: { enabled: true, eventType: 'splice_insert' },
            });
            cursor = addSeconds(cursor, adDur);
          }
          i++;
        }

        const typeCounts: Record<string, number> = {};
        items.forEach((it) => {
          typeCounts[it.type] = (typeCounts[it.type] || 0) + 1;
        });
        const total = items.length || 1;
        const contentDistribution = Object.entries(typeCounts).map(([type, count]) => ({
          type,
          count,
          percentage: Math.round((count / total) * 100),
        }));
        const adSec = items.filter((it) => it.type === 'ad_break').reduce((s, it) => s + it.duration, 0);
        const totalSec = items.reduce((s, it) => s + it.duration, 0) || 1;
        const adLoad = Math.round((adSec / totalSec) * 1000) / 10;

        const proposal: AIScheduleProposal = {
          id: generateId('ai'),
          prompt,
          channelId,
          reasoning: [
            `Analyzed prompt: "${prompt}"`,
            isMovie ? '• Prioritized movie content for channel identity' : '• Balanced program mix from available QC-passed assets',
            isAction ? '• Action genre boosted during prime time (19:00–23:00)' : '• Standard prime-time weighting applied',
            isFamily || isKids ? '• Family/kids-safe content preferred for daytime blocks' : '• Daytime filled with general entertainment',
            `• Inserted promos and ad pods every ~2 programs (higher ad load in prime)`,
            `• Generated ${items.length} schedule items covering ${Math.round(totalSec / 3600)}h`,
            `• Estimated ad load: ${adLoad}%`,
            '• All assets QC PASSED; SCTE-35 markers auto-attached to ad breaks',
          ].join('\n'),
          items,
          contentDistribution,
          adLoad,
          primeTimeAnalysis:
            'Prime time (19:00–23:00) weighted toward high-engagement titles. Ad pods extended to 120s. Promo density increased for brand continuity. Gap risk mitigated with continuous sequential scheduling.',
          createdAt: new Date().toISOString(),
        };

        set((s) => ({ aiProposals: [proposal, ...s.aiProposals].slice(0, 10) }));
        get().addSystemEvent({
          severity: 'INFO',
          channelId,
          channelName: get().channels.find((c) => c.id === channelId)?.name,
          component: 'AI Scheduler',
          event: 'ai_schedule_generated',
          message: `AI generated schedule proposal with ${items.length} items (ad load ${adLoad}%)`,
        });
        return proposal;
      },

      applyAISchedule: (proposalId) => {
        const proposal = get().aiProposals.find((p) => p.id === proposalId);
        if (!proposal) return;
        const date = get().scheduleDate;
        const scheduleId = generateId('sch');
        set((s) => ({
          schedules: [
            ...s.schedules.filter(
              (sch) => !(sch.channelId === proposal.channelId && sch.date === date)
            ),
            {
              id: scheduleId,
              channelId: proposal.channelId,
              date,
              status: 'draft',
              items: proposal.items.map((it) => ({ ...it, scheduleId })),
              gaps: 0,
              overlaps: 0,
              adLoad: proposal.adLoad,
            },
          ],
        }));
        get().addSystemEvent({
          severity: 'INFO',
          channelId: proposal.channelId,
          channelName: get().channels.find((c) => c.id === proposal.channelId)?.name,
          component: 'AI Scheduler',
          event: 'ai_schedule_applied',
          message: `AI schedule applied to channel as draft`,
        });
      },
    }),
    {
      name: STORAGE_KEY,
      partialize: (s) => ({
        channels: s.channels,
        assets: s.assets,
        schedules: s.schedules,
        adBreaks: s.adBreaks,
        scte35Events: s.scte35Events,
        selectedChannelId: s.selectedChannelId,
        scheduleDate: s.scheduleDate,
        alerts: s.alerts,
        aiProposals: s.aiProposals,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);

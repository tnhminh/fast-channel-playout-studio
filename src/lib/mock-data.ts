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
  PipelineComponent,
  Manifest,
} from './types';
import { todayISO, generateId } from './utils';
import { addSeconds, format, subMinutes, subSeconds, subHours } from 'date-fns';
import { SAMPLE_VIDEOS, buildSampleAssets } from './mvp-samples';
import { ensureSampleSubtitles } from './subtitles';

const today = todayISO();

function atTime(h: number, m = 0, s = 0): string {
  const d = new Date(`${today}T00:00:00`);
  d.setHours(h, m, s, 0);
  return d.toISOString();
}

function item(
  id: string,
  scheduleId: string,
  assetId: string,
  assetName: string,
  type: ScheduleItem['type'],
  startH: number,
  startM: number,
  durationSec: number,
  track: ScheduleItem['track'] = 'video'
): ScheduleItem {
  const start = atTime(startH, startM);
  const end = addSeconds(new Date(start), durationSec).toISOString();
  return {
    id,
    scheduleId,
    assetId,
    assetName,
    type,
    startTime: start,
    endTime: end,
    duration: durationSec,
    transition: 'cut',
    track,
    adBreakConfig:
      type === 'ad_break'
        ? { enabled: true, maxAds: 4, type: 'mid-roll' }
        : undefined,
    scte35Config:
      type === 'ad_break'
        ? { enabled: true, eventType: 'splice_insert' }
        : undefined,
  };
}

// ─── Channels ───────────────────────────────────────────────
const mockChannelsSeed: Omit<
  Channel,
  'subtitlesEnabled' | 'subtitleLanguages' | 'defaultSubtitleLanguage' | 'burnInSubtitles'
>[] = [
  {
    id: 'ch_fpt_ent',
    name: 'FPT Play Entertainment',
    channelId: 'FPT-ENT-001',
    description: 'Premium entertainment FAST channel with movies, series and variety',
    logo: 'ENT',
    logoColor: '#3b82f6',
    status: 'ON_AIR',
    timezone: 'Asia/Ho_Chi_Minh',
    language: 'vi',
    resolution: '1920x1080',
    frameRate: 25,
    videoCodec: 'H.264',
    videoBitrate: 4500,
    audioCodec: 'AAC',
    audioBitrate: 192,
    audioChannels: 2,
    outputProtocols: ['HLS', 'DASH'],
    segmentDuration: 6,
    playlistWindow: 60,
    dvrWindow: 7200,
    lowLatency: false,
    currentViewers: 12847,
    currentProgram: 'Midnight City Chronicles',
    currentProgramId: 'asset_movie_01',
    nextProgram: 'Late Night Talk Show',
    nextAdBreak: '18:42:00',
    outputStatus: 'LIVE',
    health: 'healthy',
    loopChannel: true,
    startOverEnabled: true,
    catchUpEnabled: true,
    createdAt: '2025-11-01T08:00:00Z',
    updatedAt: '2026-07-11T10:00:00Z',
  },
  {
    id: 'ch_fpt_mov',
    name: 'FPT Play Movies',
    channelId: 'FPT-MOV-002',
    description: '24/7 movie channel featuring blockbusters and classics',
    logo: 'MOV',
    logoColor: '#a855f7',
    status: 'ON_AIR',
    timezone: 'Asia/Ho_Chi_Minh',
    language: 'vi',
    resolution: '1920x1080',
    frameRate: 24,
    videoCodec: 'H.265',
    videoBitrate: 6000,
    audioCodec: 'AAC',
    audioBitrate: 256,
    audioChannels: 6,
    outputProtocols: ['HLS', 'DASH', 'SRT'],
    segmentDuration: 6,
    playlistWindow: 90,
    dvrWindow: 14400,
    lowLatency: false,
    currentViewers: 8934,
    currentProgram: 'Shadow Protocol',
    currentProgramId: 'asset_movie_02',
    nextProgram: 'Ocean Horizon',
    nextAdBreak: '19:15:00',
    outputStatus: 'LIVE',
    health: 'healthy',
    loopChannel: true,
    startOverEnabled: true,
    catchUpEnabled: true,
    createdAt: '2025-11-01T08:00:00Z',
    updatedAt: '2026-07-11T10:00:00Z',
  },
  {
    id: 'ch_fpt_spt',
    name: 'FPT Play Sports',
    channelId: 'FPT-SPT-003',
    description: 'Sports highlights, live events and analysis',
    logo: 'SPT',
    logoColor: '#22c55e',
    status: 'ON_AIR',
    timezone: 'Asia/Ho_Chi_Minh',
    language: 'vi',
    resolution: '1920x1080',
    frameRate: 50,
    videoCodec: 'H.264',
    videoBitrate: 8000,
    audioCodec: 'AAC',
    audioBitrate: 192,
    audioChannels: 2,
    outputProtocols: ['HLS', 'DASH', 'RTMP', 'SRT'],
    segmentDuration: 4,
    playlistWindow: 45,
    dvrWindow: 3600,
    lowLatency: true,
    currentViewers: 24561,
    currentProgram: 'Premier League Highlights',
    currentProgramId: 'asset_prog_01',
    nextProgram: 'Sports Desk Live',
    nextAdBreak: '18:28:00',
    outputStatus: 'LIVE',
    health: 'healthy',
    loopChannel: false,
    startOverEnabled: true,
    catchUpEnabled: false,
    createdAt: '2025-11-05T08:00:00Z',
    updatedAt: '2026-07-11T10:00:00Z',
  },
  {
    id: 'ch_kids',
    name: 'Kids Zone',
    channelId: 'FPT-KID-004',
    description: 'Family-safe kids programming and educational content',
    logo: 'KID',
    logoColor: '#f59e0b',
    status: 'ON_AIR',
    timezone: 'Asia/Ho_Chi_Minh',
    language: 'vi',
    resolution: '1280x720',
    frameRate: 25,
    videoCodec: 'H.264',
    videoBitrate: 3000,
    audioCodec: 'AAC',
    audioBitrate: 128,
    audioChannels: 2,
    outputProtocols: ['HLS'],
    segmentDuration: 6,
    playlistWindow: 60,
    dvrWindow: 3600,
    lowLatency: false,
    currentViewers: 4521,
    currentProgram: 'Adventure Pals S3E12',
    currentProgramId: 'asset_ep_01',
    nextProgram: 'Learning Fun Hour',
    nextAdBreak: '18:35:00',
    outputStatus: 'LIVE',
    health: 'healthy',
    loopChannel: true,
    startOverEnabled: true,
    catchUpEnabled: true,
    createdAt: '2025-12-01T08:00:00Z',
    updatedAt: '2026-07-11T10:00:00Z',
  },
  {
    id: 'ch_life',
    name: 'Lifestyle TV',
    channelId: 'FPT-LFE-005',
    description: 'Lifestyle, cooking, travel and home improvement',
    logo: 'LFE',
    logoColor: '#ec4899',
    status: 'WARNING',
    timezone: 'Asia/Ho_Chi_Minh',
    language: 'vi',
    resolution: '1920x1080',
    frameRate: 25,
    videoCodec: 'H.264',
    videoBitrate: 4000,
    audioCodec: 'AAC',
    audioBitrate: 192,
    audioChannels: 2,
    outputProtocols: ['HLS', 'DASH'],
    segmentDuration: 6,
    playlistWindow: 60,
    dvrWindow: 7200,
    lowLatency: false,
    currentViewers: 2103,
    currentProgram: 'Home Chef Masterclass',
    currentProgramId: 'asset_prog_02',
    nextProgram: 'Travel Diaries: Japan',
    nextAdBreak: '19:00:00',
    outputStatus: 'DEGRADED',
    health: 'warning',
    loopChannel: true,
    startOverEnabled: true,
    catchUpEnabled: true,
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-07-11T10:00:00Z',
  },
  {
    id: 'ch_news',
    name: 'News 24/7',
    channelId: 'FPT-NWS-006',
    description: 'Continuous news, weather and current affairs',
    logo: 'NWS',
    logoColor: '#ef4444',
    status: 'ON_AIR',
    timezone: 'Asia/Ho_Chi_Minh',
    language: 'vi',
    resolution: '1920x1080',
    frameRate: 25,
    videoCodec: 'H.264',
    videoBitrate: 5000,
    audioCodec: 'AAC',
    audioBitrate: 192,
    audioChannels: 2,
    outputProtocols: ['HLS', 'DASH', 'RTMP'],
    segmentDuration: 4,
    playlistWindow: 30,
    dvrWindow: 1800,
    lowLatency: true,
    currentViewers: 15678,
    currentProgram: 'Evening News Desk',
    currentProgramId: 'asset_prog_03',
    nextProgram: 'World Report',
    nextAdBreak: '18:30:00',
    outputStatus: 'LIVE',
    health: 'healthy',
    loopChannel: false,
    startOverEnabled: true,
    catchUpEnabled: false,
    failoverChannelId: 'ch_fpt_ent',
    createdAt: '2025-10-15T08:00:00Z',
    updatedAt: '2026-07-11T10:00:00Z',
  },
];

export const mockChannels: Channel[] = mockChannelsSeed.map((c) => ({
  ...c,
  subtitlesEnabled: true,
  subtitleLanguages: ['vi', 'en'],
  defaultSubtitleLanguage: c.language || 'vi',
  burnInSubtitles: false,
}));

// ─── Media Assets ───────────────────────────────────────────
const assetColors = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#22c55e', '#06b6d4', '#ef4444', '#6366f1'];

const mockAssetsSeed: MediaAsset[] = [
  {
    id: 'asset_movie_01',
    name: 'Midnight City Chronicles',
    assetId: 'AST-MOV-001',
    type: 'movie',
    duration: 6420,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 8000,
    fileSize: 6.4e9,
    qcStatus: 'PASSED',
    thumbnail: 'MCC',
    thumbnailColor: assetColors[0],
    audioTracks: [
      { id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 },
      { id: 'at2', language: 'en', codec: 'AAC', channels: 6, bitrate: 384 },
    ],
    subtitleTracks: [
      { id: 'st1', language: 'vi', format: 'WebVTT', forced: false },
      { id: 'st2', language: 'en', format: 'WebVTT', forced: false },
    ],
    adBreakMarkers: [720, 1800, 3000, 4200, 5400],
    genre: ['Action', 'Thriller'],
    language: 'vi',
    createdAt: '2026-01-15T10:00:00Z',
    usageCount: 47,
    description: 'A gritty crime thriller set in a neon-lit metropolis.',
  },
  {
    id: 'asset_movie_02',
    name: 'Shadow Protocol',
    assetId: 'AST-MOV-002',
    type: 'movie',
    duration: 7080,
    resolution: '1920x1080',
    codec: 'H.265',
    bitrate: 10000,
    fileSize: 8.8e9,
    qcStatus: 'PASSED',
    thumbnail: 'SP',
    thumbnailColor: assetColors[1],
    audioTracks: [
      { id: 'at1', language: 'en', codec: 'AAC', channels: 6, bitrate: 384 },
      { id: 'at2', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 },
    ],
    subtitleTracks: [{ id: 'st1', language: 'vi', format: 'WebVTT', forced: false }],
    adBreakMarkers: [900, 2100, 3600, 5100, 6300],
    genre: ['Action', 'Espionage'],
    language: 'en',
    createdAt: '2026-02-01T10:00:00Z',
    usageCount: 32,
    description: 'Elite agents race against time to stop a global cyber threat.',
  },
  {
    id: 'asset_movie_03',
    name: 'Ocean Horizon',
    assetId: 'AST-MOV-003',
    type: 'movie',
    duration: 5940,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 7500,
    fileSize: 5.5e9,
    qcStatus: 'PASSED',
    thumbnail: 'OH',
    thumbnailColor: assetColors[2],
    audioTracks: [{ id: 'at1', language: 'en', codec: 'AAC', channels: 6, bitrate: 384 }],
    subtitleTracks: [
      { id: 'st1', language: 'vi', format: 'WebVTT', forced: false },
      { id: 'st2', language: 'en', format: 'WebVTT', forced: false },
    ],
    adBreakMarkers: [600, 1800, 3600, 4800],
    genre: ['Drama', 'Adventure'],
    language: 'en',
    createdAt: '2026-02-10T10:00:00Z',
    usageCount: 28,
  },
  {
    id: 'asset_movie_04',
    name: 'Family Road Trip',
    assetId: 'AST-MOV-004',
    type: 'movie',
    duration: 5400,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 6000,
    fileSize: 4.0e9,
    qcStatus: 'PASSED',
    thumbnail: 'FRT',
    thumbnailColor: assetColors[3],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [900, 2400, 3900],
    genre: ['Family', 'Comedy'],
    language: 'vi',
    createdAt: '2026-03-01T10:00:00Z',
    usageCount: 55,
  },
  {
    id: 'asset_movie_05',
    name: 'Dragon Fist Legend',
    assetId: 'AST-MOV-005',
    type: 'movie',
    duration: 6660,
    resolution: '1920x1080',
    codec: 'H.265',
    bitrate: 9000,
    fileSize: 7.5e9,
    qcStatus: 'PASSED',
    thumbnail: 'DFL',
    thumbnailColor: assetColors[4],
    audioTracks: [
      { id: 'at1', language: 'zh', codec: 'AAC', channels: 2, bitrate: 192 },
      { id: 'at2', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 },
    ],
    subtitleTracks: [{ id: 'st1', language: 'vi', format: 'WebVTT', forced: false }],
    adBreakMarkers: [800, 2000, 3500, 5000],
    genre: ['Action', 'Martial Arts'],
    language: 'zh',
    createdAt: '2026-03-15T10:00:00Z',
    usageCount: 41,
  },
  {
    id: 'asset_ep_01',
    name: 'Adventure Pals S3E12',
    assetId: 'AST-EP-012',
    type: 'episode',
    duration: 1320,
    resolution: '1280x720',
    codec: 'H.264',
    bitrate: 3500,
    fileSize: 5.8e8,
    qcStatus: 'PASSED',
    thumbnail: 'AP',
    thumbnailColor: assetColors[5],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 128 }],
    subtitleTracks: [],
    adBreakMarkers: [600],
    seriesId: 'series_adventure_pals',
    seasonNumber: 3,
    episodeNumber: 12,
    genre: ['Kids', 'Animation'],
    language: 'vi',
    createdAt: '2026-04-01T10:00:00Z',
    usageCount: 89,
  },
  {
    id: 'asset_ep_02',
    name: 'Adventure Pals S3E13',
    assetId: 'AST-EP-013',
    type: 'episode',
    duration: 1260,
    resolution: '1280x720',
    codec: 'H.264',
    bitrate: 3500,
    fileSize: 5.5e8,
    qcStatus: 'PASSED',
    thumbnail: 'AP',
    thumbnailColor: assetColors[5],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 128 }],
    subtitleTracks: [],
    adBreakMarkers: [600],
    seriesId: 'series_adventure_pals',
    seasonNumber: 3,
    episodeNumber: 13,
    genre: ['Kids', 'Animation'],
    language: 'vi',
    createdAt: '2026-04-01T10:00:00Z',
    usageCount: 72,
  },
  {
    id: 'asset_prog_01',
    name: 'Premier League Highlights',
    assetId: 'AST-PRG-001',
    type: 'program',
    duration: 3600,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 8000,
    fileSize: 3.6e9,
    qcStatus: 'PASSED',
    thumbnail: 'PLH',
    thumbnailColor: assetColors[4],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [900, 1800, 2700],
    genre: ['Sports'],
    language: 'vi',
    createdAt: '2026-06-01T10:00:00Z',
    usageCount: 15,
  },
  {
    id: 'asset_prog_02',
    name: 'Home Chef Masterclass',
    assetId: 'AST-PRG-002',
    type: 'program',
    duration: 2700,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 5000,
    fileSize: 1.7e9,
    qcStatus: 'WARNING',
    thumbnail: 'HCM',
    thumbnailColor: assetColors[2],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [{ id: 'st1', language: 'en', format: 'WebVTT', forced: false }],
    adBreakMarkers: [900, 1800],
    genre: ['Lifestyle', 'Cooking'],
    language: 'vi',
    createdAt: '2026-05-20T10:00:00Z',
    usageCount: 22,
  },
  {
    id: 'asset_prog_03',
    name: 'Evening News Desk',
    assetId: 'AST-PRG-003',
    type: 'program',
    duration: 1800,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 5000,
    fileSize: 1.1e9,
    qcStatus: 'PASSED',
    thumbnail: 'END',
    thumbnailColor: assetColors[6],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [{ id: 'st1', language: 'vi', format: 'WebVTT', forced: true }],
    adBreakMarkers: [600, 1200],
    genre: ['News'],
    language: 'vi',
    createdAt: '2026-07-01T10:00:00Z',
    usageCount: 120,
  },
  {
    id: 'asset_prog_04',
    name: 'Late Night Talk Show',
    assetId: 'AST-PRG-004',
    type: 'program',
    duration: 2700,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 4500,
    fileSize: 1.5e9,
    qcStatus: 'PASSED',
    thumbnail: 'LNT',
    thumbnailColor: assetColors[0],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [900, 1800],
    genre: ['Entertainment'],
    language: 'vi',
    createdAt: '2026-05-01T10:00:00Z',
    usageCount: 64,
  },
  {
    id: 'asset_prog_05',
    name: 'Learning Fun Hour',
    assetId: 'AST-PRG-005',
    type: 'program',
    duration: 1800,
    resolution: '1280x720',
    codec: 'H.264',
    bitrate: 3000,
    fileSize: 6.7e8,
    qcStatus: 'PASSED',
    thumbnail: 'LFH',
    thumbnailColor: assetColors[3],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 128 }],
    subtitleTracks: [],
    adBreakMarkers: [900],
    genre: ['Kids', 'Education'],
    language: 'vi',
    createdAt: '2026-04-15T10:00:00Z',
    usageCount: 95,
  },
  {
    id: 'asset_prog_06',
    name: 'Travel Diaries: Japan',
    assetId: 'AST-PRG-006',
    type: 'program',
    duration: 2400,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 5000,
    fileSize: 1.5e9,
    qcStatus: 'PASSED',
    thumbnail: 'TDJ',
    thumbnailColor: assetColors[7],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [800, 1600],
    genre: ['Lifestyle', 'Travel'],
    language: 'vi',
    createdAt: '2026-05-10T10:00:00Z',
    usageCount: 18,
  },
  {
    id: 'asset_prog_07',
    name: 'Sports Desk Live',
    assetId: 'AST-PRG-007',
    type: 'program',
    duration: 1800,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 7000,
    fileSize: 1.5e9,
    qcStatus: 'PASSED',
    thumbnail: 'SDL',
    thumbnailColor: assetColors[4],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [600, 1200],
    genre: ['Sports'],
    language: 'vi',
    createdAt: '2026-06-15T10:00:00Z',
    usageCount: 40,
  },
  {
    id: 'asset_prog_08',
    name: 'World Report',
    assetId: 'AST-PRG-008',
    type: 'program',
    duration: 1800,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 5000,
    fileSize: 1.1e9,
    qcStatus: 'PASSED',
    thumbnail: 'WR',
    thumbnailColor: assetColors[6],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [600, 1200],
    genre: ['News'],
    language: 'vi',
    createdAt: '2026-07-01T10:00:00Z',
    usageCount: 110,
  },
  {
    id: 'asset_promo_01',
    name: 'FPT Play Brand Promo',
    assetId: 'AST-PRM-001',
    type: 'promo',
    duration: 30,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 5000,
    fileSize: 1.8e7,
    qcStatus: 'PASSED',
    thumbnail: 'PR',
    thumbnailColor: assetColors[1],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [],
    language: 'vi',
    createdAt: '2026-01-01T10:00:00Z',
    usageCount: 500,
  },
  {
    id: 'asset_promo_02',
    name: 'Movies Channel Promo',
    assetId: 'AST-PRM-002',
    type: 'promo',
    duration: 20,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 5000,
    fileSize: 1.2e7,
    qcStatus: 'PASSED',
    thumbnail: 'MP',
    thumbnailColor: assetColors[1],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [],
    language: 'vi',
    createdAt: '2026-02-01T10:00:00Z',
    usageCount: 320,
  },
  {
    id: 'asset_bumper_01',
    name: 'Station ID Bumper',
    assetId: 'AST-BMP-001',
    type: 'bumper',
    duration: 5,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 5000,
    fileSize: 3e6,
    qcStatus: 'PASSED',
    thumbnail: 'ID',
    thumbnailColor: assetColors[7],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 128 }],
    subtitleTracks: [],
    adBreakMarkers: [],
    language: 'vi',
    createdAt: '2026-01-01T10:00:00Z',
    usageCount: 2000,
  },
  {
    id: 'asset_bumper_02',
    name: 'Coming Up Next',
    assetId: 'AST-BMP-002',
    type: 'bumper',
    duration: 10,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 5000,
    fileSize: 6e6,
    qcStatus: 'PASSED',
    thumbnail: 'CU',
    thumbnailColor: assetColors[7],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 128 }],
    subtitleTracks: [],
    adBreakMarkers: [],
    language: 'vi',
    createdAt: '2026-01-01T10:00:00Z',
    usageCount: 1500,
  },
  {
    id: 'asset_filler_01',
    name: 'Nature Loop Filler',
    assetId: 'AST-FIL-001',
    type: 'filler',
    duration: 300,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 4000,
    fileSize: 1.5e8,
    qcStatus: 'PASSED',
    thumbnail: 'NF',
    thumbnailColor: '#6b7280',
    audioTracks: [{ id: 'at1', language: 'none', codec: 'AAC', channels: 2, bitrate: 128 }],
    subtitleTracks: [],
    adBreakMarkers: [],
    language: 'none',
    createdAt: '2026-01-01T10:00:00Z',
    usageCount: 800,
  },
  {
    id: 'asset_filler_02',
    name: 'Clock & Weather Filler',
    assetId: 'AST-FIL-002',
    type: 'filler',
    duration: 120,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 3000,
    fileSize: 4.5e7,
    qcStatus: 'PASSED',
    thumbnail: 'CW',
    thumbnailColor: '#6b7280',
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 128 }],
    subtitleTracks: [],
    adBreakMarkers: [],
    language: 'vi',
    createdAt: '2026-01-01T10:00:00Z',
    usageCount: 600,
  },
  {
    id: 'asset_ad_01',
    name: 'Brand X 30s Spot',
    assetId: 'AST-AD-001',
    type: 'advertisement',
    duration: 30,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 5000,
    fileSize: 1.8e7,
    qcStatus: 'PASSED',
    thumbnail: 'AD',
    thumbnailColor: '#f97316',
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [],
    language: 'vi',
    createdAt: '2026-06-01T10:00:00Z',
    usageCount: 200,
  },
  {
    id: 'asset_ad_02',
    name: 'Telecom Y 15s Spot',
    assetId: 'AST-AD-002',
    type: 'advertisement',
    duration: 15,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 5000,
    fileSize: 9e6,
    qcStatus: 'PASSED',
    thumbnail: 'AD',
    thumbnailColor: '#f97316',
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [],
    language: 'vi',
    createdAt: '2026-06-15T10:00:00Z',
    usageCount: 350,
  },
  {
    id: 'asset_clip_01',
    name: 'Behind the Scenes Clip',
    assetId: 'AST-CLP-001',
    type: 'clip',
    duration: 180,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 5000,
    fileSize: 1.1e8,
    qcStatus: 'PROCESSING',
    thumbnail: 'BTS',
    thumbnailColor: assetColors[0],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [],
    language: 'vi',
    createdAt: '2026-07-08T10:00:00Z',
    usageCount: 0,
  },
  {
    id: 'asset_movie_06',
    name: 'Neon Drift',
    assetId: 'AST-MOV-006',
    type: 'movie',
    duration: 6120,
    resolution: '1920x1080',
    codec: 'H.265',
    bitrate: 9000,
    fileSize: 6.9e9,
    qcStatus: 'PASSED',
    thumbnail: 'ND',
    thumbnailColor: assetColors[0],
    audioTracks: [{ id: 'at1', language: 'en', codec: 'AAC', channels: 6, bitrate: 384 }],
    subtitleTracks: [{ id: 'st1', language: 'vi', format: 'WebVTT', forced: false }],
    adBreakMarkers: [700, 1900, 3400, 4800],
    genre: ['Action', 'Sci-Fi'],
    language: 'en',
    createdAt: '2026-04-20T10:00:00Z',
    usageCount: 19,
  },
  {
    id: 'asset_movie_07',
    name: 'The Quiet Garden',
    assetId: 'AST-MOV-007',
    type: 'movie',
    duration: 5700,
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: 6000,
    fileSize: 4.2e9,
    qcStatus: 'PASSED',
    thumbnail: 'TQG',
    thumbnailColor: assetColors[4],
    audioTracks: [{ id: 'at1', language: 'vi', codec: 'AAC', channels: 2, bitrate: 192 }],
    subtitleTracks: [],
    adBreakMarkers: [900, 2400, 3900],
    genre: ['Drama', 'Family'],
    language: 'vi',
    createdAt: '2026-05-05T10:00:00Z',
    usageCount: 25,
  },
];

/** Internet samples first (real playable URLs), then catalog assets with mapped sources. */
const catalogWithSrc: MediaAsset[] = mockAssetsSeed.map((asset, i) => {
  const sample = SAMPLE_VIDEOS[i % SAMPLE_VIDEOS.length];
  return {
    ...asset,
    src: sample.src,
    description: asset.description
      ? `${asset.description} · Stream: ${sample.name} (${sample.source})`
      : `Stream: ${sample.name} (${sample.source})`,
  };
});

export const mockAssets: MediaAsset[] = [
  ...buildSampleAssets(),
  ...catalogWithSrc,
].map(ensureSampleSubtitles);

// ─── Schedules ──────────────────────────────────────────────
function buildEntSchedule(): Schedule {
  const sid = 'sch_ent_today';
  const items: ScheduleItem[] = [
    item('si_e00', sid, 'asset_filler_02', 'Clock & Weather Filler', 'filler', 0, 0, 300),
    item('si_e01', sid, 'asset_movie_04', 'Family Road Trip', 'program', 0, 5, 5400),
    item('si_e02', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 1, 35, 30),
    item('si_e03', sid, 'asset_ad_01', 'Ad Break Pod A', 'ad_break', 1, 35, 120),
    item('si_e04', sid, 'asset_bumper_01', 'Station ID Bumper', 'promo', 1, 37, 5),
    item('si_e05', sid, 'asset_movie_07', 'The Quiet Garden', 'program', 1, 38, 5700),
    item('si_e06', sid, 'asset_promo_02', 'Movies Channel Promo', 'promo', 3, 13, 20),
    item('si_e07', sid, 'asset_ad_02', 'Ad Break Pod B', 'ad_break', 3, 13, 90),
    item('si_e08', sid, 'asset_prog_04', 'Late Night Talk Show', 'program', 3, 15, 2700),
    item('si_e09', sid, 'asset_filler_01', 'Nature Loop Filler', 'filler', 4, 0, 300),
    item('si_e10', sid, 'asset_movie_01', 'Midnight City Chronicles', 'program', 4, 5, 6420),
    item('si_e11', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 5, 52, 30),
    item('si_e12', sid, 'asset_ad_01', 'Ad Break Pod C', 'ad_break', 5, 52, 120),
    item('si_e13', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 5, 55, 2700),
    item('si_e14', sid, 'asset_movie_03', 'Ocean Horizon', 'program', 6, 40, 5940),
    item('si_e15', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 8, 19, 30),
    item('si_e16', sid, 'asset_ad_01', 'Ad Break Pod D', 'ad_break', 8, 19, 120),
    item('si_e17', sid, 'asset_movie_05', 'Dragon Fist Legend', 'program', 8, 22, 6660),
    item('si_e18', sid, 'asset_bumper_02', 'Coming Up Next', 'promo', 10, 13, 10),
    item('si_e19', sid, 'asset_prog_04', 'Late Night Talk Show', 'program', 10, 14, 2700),
    item('si_e20', sid, 'asset_movie_06', 'Neon Drift', 'program', 11, 0, 6120),
    item('si_e21', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 12, 42, 30),
    item('si_e22', sid, 'asset_ad_01', 'Ad Break Pod E', 'ad_break', 12, 42, 120),
    item('si_e23', sid, 'asset_movie_04', 'Family Road Trip', 'program', 12, 45, 5400),
    item('si_e24', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 14, 15, 2400),
    item('si_e25', sid, 'asset_promo_02', 'Movies Channel Promo', 'promo', 14, 55, 20),
    item('si_e26', sid, 'asset_ad_02', 'Ad Break Pod F', 'ad_break', 14, 55, 90),
    item('si_e27', sid, 'asset_movie_07', 'The Quiet Garden', 'program', 14, 57, 5700),
    item('si_e28', sid, 'asset_bumper_01', 'Station ID Bumper', 'promo', 16, 32, 5),
    item('si_e29', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 16, 33, 2700),
    item('si_e30', sid, 'asset_movie_01', 'Midnight City Chronicles', 'program', 17, 18, 6420),
    item('si_e31', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 19, 5, 30),
    item('si_e32', sid, 'asset_ad_01', 'Ad Break Pod G', 'ad_break', 19, 5, 120),
    item('si_e33', sid, 'asset_prog_04', 'Late Night Talk Show', 'program', 19, 8, 2700),
    item('si_e34', sid, 'asset_movie_02', 'Shadow Protocol', 'program', 19, 53, 7080),
    item('si_e35', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 21, 51, 30),
    item('si_e36', sid, 'asset_ad_01', 'Ad Break Pod H', 'ad_break', 21, 51, 120),
    item('si_e37', sid, 'asset_movie_06', 'Neon Drift', 'program', 21, 54, 6120),
    item('si_e38', sid, 'asset_filler_01', 'Nature Loop Filler', 'filler', 23, 36, 1440),
  ];
  return {
    id: sid,
    channelId: 'ch_fpt_ent',
    date: today,
    status: 'live',
    items,
    publishedAt: subHours(new Date('2026-07-11T12:00:00.000Z'), 6).toISOString(),
    gaps: 0,
    overlaps: 0,
    adLoad: 8.2,
  };
}

function buildMovieSchedule(): Schedule {
  const sid = 'sch_mov_today';
  const items: ScheduleItem[] = [
    item('si_m00', sid, 'asset_movie_02', 'Shadow Protocol', 'program', 0, 0, 7080),
    item('si_m01', sid, 'asset_promo_02', 'Movies Channel Promo', 'promo', 1, 58, 20),
    item('si_m02', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 1, 58, 120),
    item('si_m03', sid, 'asset_movie_03', 'Ocean Horizon', 'program', 2, 1, 5940),
    item('si_m04', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 3, 40, 30),
    item('si_m05', sid, 'asset_ad_02', 'Ad Break Pod', 'ad_break', 3, 40, 90),
    item('si_m06', sid, 'asset_movie_05', 'Dragon Fist Legend', 'program', 3, 43, 6660),
    item('si_m07', sid, 'asset_bumper_01', 'Station ID Bumper', 'promo', 5, 34, 5),
    item('si_m08', sid, 'asset_movie_01', 'Midnight City Chronicles', 'program', 5, 35, 6420),
    item('si_m09', sid, 'asset_promo_02', 'Movies Channel Promo', 'promo', 7, 22, 20),
    item('si_m10', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 7, 22, 120),
    item('si_m11', sid, 'asset_movie_06', 'Neon Drift', 'program', 7, 25, 6120),
    item('si_m12', sid, 'asset_movie_04', 'Family Road Trip', 'program', 9, 7, 5400),
    item('si_m13', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 10, 37, 30),
    item('si_m14', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 10, 37, 120),
    item('si_m15', sid, 'asset_movie_07', 'The Quiet Garden', 'program', 10, 40, 5700),
    item('si_m16', sid, 'asset_movie_02', 'Shadow Protocol', 'program', 12, 15, 7080),
    item('si_m17', sid, 'asset_promo_02', 'Movies Channel Promo', 'promo', 14, 13, 20),
    item('si_m18', sid, 'asset_ad_02', 'Ad Break Pod', 'ad_break', 14, 13, 90),
    item('si_m19', sid, 'asset_movie_03', 'Ocean Horizon', 'program', 14, 15, 5940),
    item('si_m20', sid, 'asset_movie_05', 'Dragon Fist Legend', 'program', 15, 54, 6660),
    item('si_m21', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 17, 45, 30),
    item('si_m22', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 17, 45, 120),
    item('si_m23', sid, 'asset_movie_01', 'Midnight City Chronicles', 'program', 17, 48, 6420),
    item('si_m24', sid, 'asset_movie_06', 'Neon Drift', 'program', 19, 35, 6120),
    item('si_m25', sid, 'asset_promo_02', 'Movies Channel Promo', 'promo', 21, 17, 20),
    item('si_m26', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 21, 17, 120),
    item('si_m27', sid, 'asset_movie_02', 'Shadow Protocol', 'program', 21, 20, 7080),
    item('si_m28', sid, 'asset_filler_01', 'Nature Loop Filler', 'filler', 23, 18, 2520),
  ];
  return {
    id: sid,
    channelId: 'ch_fpt_mov',
    date: today,
    status: 'live',
    items,
    publishedAt: subHours(new Date('2026-07-11T12:00:00.000Z'), 8).toISOString(),
    gaps: 0,
    overlaps: 0,
    adLoad: 6.5,
  };
}

function buildSportsSchedule(): Schedule {
  const sid = 'sch_spt_today';
  const items: ScheduleItem[] = [
    item('si_s00', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 0, 0, 3600),
    item('si_s01', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 1, 0, 30),
    item('si_s02', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 1, 0, 90),
    item('si_s03', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 1, 2, 1800),
    item('si_s04', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 1, 32, 3600),
    item('si_s05', sid, 'asset_ad_02', 'Ad Break Pod', 'ad_break', 2, 32, 60),
    item('si_s06', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 2, 33, 1800),
    item('si_s07', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 3, 3, 3600),
    item('si_s08', sid, 'asset_filler_01', 'Nature Loop Filler', 'filler', 4, 3, 3420),
    item('si_s09', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 5, 0, 3600),
    item('si_s10', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 6, 0, 30),
    item('si_s11', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 6, 0, 90),
    item('si_s12', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 6, 2, 1800),
    item('si_s13', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 6, 32, 3600),
    item('si_s14', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 7, 32, 1800),
    item('si_s15', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 8, 2, 3600),
    item('si_s16', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 9, 2, 90),
    item('si_s17', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 9, 4, 1800),
    item('si_s18', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 9, 34, 3600),
    item('si_s19', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 10, 34, 1800),
    item('si_s20', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 11, 4, 3600),
    item('si_s21', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 12, 4, 30),
    item('si_s22', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 12, 4, 120),
    item('si_s23', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 12, 7, 1800),
    item('si_s24', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 12, 37, 3600),
    item('si_s25', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 13, 37, 1800),
    item('si_s26', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 14, 7, 3600),
    item('si_s27', sid, 'asset_ad_02', 'Ad Break Pod', 'ad_break', 15, 7, 90),
    item('si_s28', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 15, 9, 1800),
    item('si_s29', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 15, 39, 3600),
    item('si_s30', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 16, 39, 1800),
    item('si_s31', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 17, 9, 3600),
    item('si_s32', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 18, 9, 30),
    item('si_s33', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 18, 9, 120),
    item('si_s34', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 18, 12, 1800),
    item('si_s35', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 18, 42, 3600),
    item('si_s36', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 19, 42, 1800),
    item('si_s37', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 20, 12, 3600),
    item('si_s38', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 21, 12, 90),
    item('si_s39', sid, 'asset_prog_07', 'Sports Desk Live', 'program', 21, 14, 1800),
    item('si_s40', sid, 'asset_prog_01', 'Premier League Highlights', 'program', 21, 44, 3600),
    item('si_s41', sid, 'asset_filler_01', 'Nature Loop Filler', 'filler', 22, 44, 4560),
  ];
  return {
    id: sid,
    channelId: 'ch_fpt_spt',
    date: today,
    status: 'live',
    items,
    publishedAt: subHours(new Date('2026-07-11T12:00:00.000Z'), 4).toISOString(),
    gaps: 0,
    overlaps: 0,
    adLoad: 5.8,
  };
}

function buildKidsSchedule(): Schedule {
  const sid = 'sch_kid_today';
  const items: ScheduleItem[] = [];
  let cursor = 0;
  const daySec = 86400;
  let i = 0;
  while (cursor < daySec - 600) {
    const ep = i % 2 === 0 ? mockAssets.find((a) => a.id === 'asset_ep_01')! : mockAssets.find((a) => a.id === 'asset_ep_02')!;
    const h = Math.floor(cursor / 3600);
    const m = Math.floor((cursor % 3600) / 60);
    items.push(item(`si_k${i}_ep`, sid, ep.id, ep.name, 'program', h, m, ep.duration));
    cursor += ep.duration;
    if (cursor < daySec - 60) {
      const ph = Math.floor(cursor / 3600);
      const pm = Math.floor((cursor % 3600) / 60);
      items.push(item(`si_k${i}_pr`, sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', ph, pm, 30));
      cursor += 30;
    }
    if (i % 3 === 2 && cursor < daySec - 120) {
      const ah = Math.floor(cursor / 3600);
      const am = Math.floor((cursor % 3600) / 60);
      items.push(item(`si_k${i}_ad`, sid, 'asset_ad_02', 'Ad Break Pod', 'ad_break', ah, am, 60));
      cursor += 60;
    }
    if (i % 4 === 3 && cursor < daySec - 1800) {
      const lh = Math.floor(cursor / 3600);
      const lm = Math.floor((cursor % 3600) / 60);
      items.push(item(`si_k${i}_lf`, sid, 'asset_prog_05', 'Learning Fun Hour', 'program', lh, lm, 1800));
      cursor += 1800;
    }
    i++;
    if (i > 40) break;
  }
  if (cursor < daySec) {
    const h = Math.floor(cursor / 3600);
    const m = Math.floor((cursor % 3600) / 60);
    items.push(item('si_k_fill', sid, 'asset_filler_01', 'Nature Loop Filler', 'filler', h, m, daySec - cursor));
  }
  return {
    id: sid,
    channelId: 'ch_kids',
    date: today,
    status: 'live',
    items,
    publishedAt: subHours(new Date('2026-07-11T12:00:00.000Z'), 5).toISOString(),
    gaps: 0,
    overlaps: 0,
    adLoad: 4.2,
  };
}

function buildLifeSchedule(): Schedule {
  const sid = 'sch_life_today';
  const items: ScheduleItem[] = [
    item('si_l00', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 0, 0, 2700),
    item('si_l01', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 0, 45, 30),
    item('si_l02', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 0, 45, 90),
    item('si_l03', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 0, 48, 2400),
    item('si_l04', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 1, 28, 2700),
    item('si_l05', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 2, 13, 2400),
    item('si_l06', sid, 'asset_filler_01', 'Nature Loop Filler', 'filler', 2, 53, 4020),
    item('si_l07', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 4, 0, 2700),
    item('si_l08', sid, 'asset_ad_02', 'Ad Break Pod', 'ad_break', 4, 45, 60),
    item('si_l09', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 4, 46, 2400),
    item('si_l10', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 5, 26, 2700),
    item('si_l11', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 6, 11, 2400),
    item('si_l12', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 6, 51, 30),
    item('si_l13', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 6, 51, 90),
    item('si_l14', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 6, 54, 2700),
    item('si_l15', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 7, 39, 2400),
    item('si_l16', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 8, 19, 2700),
    item('si_l17', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 9, 4, 2400),
    item('si_l18', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 9, 44, 90),
    item('si_l19', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 9, 46, 2700),
    item('si_l20', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 10, 31, 2400),
    item('si_l21', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 11, 11, 2700),
    item('si_l22', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 11, 56, 2400),
    item('si_l23', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 12, 36, 30),
    item('si_l24', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 12, 36, 120),
    item('si_l25', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 12, 39, 2700),
    item('si_l26', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 13, 24, 2400),
    item('si_l27', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 14, 4, 2700),
    item('si_l28', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 14, 49, 2400),
    item('si_l29', sid, 'asset_ad_02', 'Ad Break Pod', 'ad_break', 15, 29, 60),
    item('si_l30', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 15, 30, 2700),
    item('si_l31', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 16, 15, 2400),
    item('si_l32', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 16, 55, 2700),
    item('si_l33', sid, 'asset_promo_01', 'FPT Play Brand Promo', 'promo', 17, 40, 30),
    item('si_l34', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 17, 40, 90),
    item('si_l35', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 17, 43, 2400),
    item('si_l36', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 18, 23, 2700),
    item('si_l37', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 19, 8, 2400),
    item('si_l38', sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', 19, 48, 90),
    item('si_l39', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 19, 50, 2700),
    item('si_l40', sid, 'asset_prog_06', 'Travel Diaries: Japan', 'program', 20, 35, 2400),
    item('si_l41', sid, 'asset_prog_02', 'Home Chef Masterclass', 'program', 21, 15, 2700),
    item('si_l42', sid, 'asset_filler_01', 'Nature Loop Filler', 'filler', 22, 0, 7200),
  ];
  return {
    id: sid,
    channelId: 'ch_life',
    date: today,
    status: 'published',
    items,
    publishedAt: subHours(new Date('2026-07-11T12:00:00.000Z'), 3).toISOString(),
    gaps: 0,
    overlaps: 0,
    adLoad: 7.1,
  };
}

function buildNewsSchedule(): Schedule {
  const sid = 'sch_nws_today';
  const items: ScheduleItem[] = [];
  let cursor = 0;
  let i = 0;
  while (cursor < 86400 - 100) {
    const news = i % 2 === 0 ? 'asset_prog_03' : 'asset_prog_08';
    const name = i % 2 === 0 ? 'Evening News Desk' : 'World Report';
    const h = Math.floor(cursor / 3600);
    const m = Math.floor((cursor % 3600) / 60);
    items.push(item(`si_n${i}`, sid, news, name, 'program', h, m, 1800));
    cursor += 1800;
    if (i % 2 === 1 && cursor < 86400 - 90) {
      const ah = Math.floor(cursor / 3600);
      const am = Math.floor((cursor % 3600) / 60);
      items.push(item(`si_n${i}_ad`, sid, 'asset_ad_01', 'Ad Break Pod', 'ad_break', ah, am, 90));
      cursor += 90;
    }
    i++;
    if (i > 50) break;
  }
  if (cursor < 86400) {
    const h = Math.floor(cursor / 3600);
    const m = Math.floor((cursor % 3600) / 60);
    items.push(item('si_n_fill', sid, 'asset_filler_01', 'Nature Loop Filler', 'filler', h, m, 86400 - cursor));
  }
  return {
    id: sid,
    channelId: 'ch_news',
    date: today,
    status: 'live',
    items,
    publishedAt: subHours(new Date('2026-07-11T12:00:00.000Z'), 2).toISOString(),
    gaps: 0,
    overlaps: 0,
    adLoad: 4.8,
  };
}

export const mockSchedules: Schedule[] = [
  buildEntSchedule(),
  buildMovieSchedule(),
  buildSportsSchedule(),
  buildKidsSchedule(),
  buildLifeSchedule(),
  buildNewsSchedule(),
];

// ─── Ad Breaks ──────────────────────────────────────────────
export const mockAdBreaks: AdBreak[] = [
  {
    id: 'ab_001',
    breakId: 'BRK-ENT-001',
    channelId: 'ch_fpt_ent',
    channelName: 'FPT Play Entertainment',
    programName: 'Midnight City Chronicles',
    startTime: atTime(19, 5),
    duration: 120,
    type: 'mid-roll',
    scte35Status: 'scheduled',
    adDecisionStatus: 'filled',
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
  },
  {
    id: 'ab_002',
    breakId: 'BRK-MOV-002',
    channelId: 'ch_fpt_mov',
    channelName: 'FPT Play Movies',
    programName: 'Shadow Protocol',
    startTime: atTime(17, 45),
    duration: 120,
    type: 'mid-roll',
    scte35Status: 'triggered',
    adDecisionStatus: 'filled',
    maxAds: 4,
    minAdDuration: 15,
    maxAdDuration: 30,
    allowDynamicAds: true,
    allowFiller: true,
    adsEndpoint: 'https://ads.fptplay.vn/v1/decision',
    vastEndpoint: 'https://ads.fptplay.vn/vast',
  },
  {
    id: 'ab_003',
    breakId: 'BRK-SPT-003',
    channelId: 'ch_fpt_spt',
    channelName: 'FPT Play Sports',
    programName: 'Premier League Highlights',
    startTime: atTime(18, 9),
    duration: 120,
    type: 'mid-roll',
    scte35Status: 'scheduled',
    adDecisionStatus: 'pending',
    maxAds: 3,
    minAdDuration: 15,
    maxAdDuration: 30,
    allowDynamicAds: true,
    allowFiller: true,
  },
  {
    id: 'ab_004',
    breakId: 'BRK-KID-004',
    channelId: 'ch_kids',
    channelName: 'Kids Zone',
    programName: 'Adventure Pals S3E12',
    startTime: atTime(18, 35),
    duration: 60,
    type: 'fixed-pod',
    scte35Status: 'scheduled',
    adDecisionStatus: 'partial',
    maxAds: 2,
    minAdDuration: 15,
    maxAdDuration: 30,
    allowDynamicAds: false,
    allowFiller: true,
  },
  {
    id: 'ab_005',
    breakId: 'BRK-LFE-005',
    channelId: 'ch_life',
    channelName: 'Lifestyle TV',
    programName: 'Home Chef Masterclass',
    startTime: atTime(19, 0),
    duration: 90,
    type: 'dynamic-pod',
    scte35Status: 'pending',
    adDecisionStatus: 'pending',
    maxAds: 3,
    minAdDuration: 15,
    maxAdDuration: 30,
    allowDynamicAds: true,
    allowFiller: true,
  },
  {
    id: 'ab_006',
    breakId: 'BRK-NWS-006',
    channelId: 'ch_news',
    channelName: 'News 24/7',
    programName: 'Evening News Desk',
    startTime: atTime(18, 30),
    duration: 90,
    type: 'mid-roll',
    scte35Status: 'completed',
    adDecisionStatus: 'filled',
    maxAds: 3,
    minAdDuration: 15,
    maxAdDuration: 30,
    allowDynamicAds: true,
    allowFiller: false,
  },
  {
    id: 'ab_007',
    breakId: 'BRK-ENT-007',
    channelId: 'ch_fpt_ent',
    channelName: 'FPT Play Entertainment',
    programName: 'Late Night Talk Show',
    startTime: atTime(21, 51),
    duration: 120,
    type: 'pre-roll',
    scte35Status: 'scheduled',
    adDecisionStatus: 'pending',
    maxAds: 4,
    minAdDuration: 15,
    maxAdDuration: 30,
    allowDynamicAds: true,
    allowFiller: true,
  },
  {
    id: 'ab_008',
    breakId: 'BRK-MOV-008',
    channelId: 'ch_fpt_mov',
    channelName: 'FPT Play Movies',
    programName: 'Neon Drift',
    startTime: atTime(21, 17),
    duration: 120,
    type: 'post-roll',
    scte35Status: 'scheduled',
    adDecisionStatus: 'unfilled',
    maxAds: 4,
    minAdDuration: 15,
    maxAdDuration: 30,
    allowDynamicAds: true,
    allowFiller: true,
  },
];

// ─── SCTE-35 Events ─────────────────────────────────────────
export const mockSCTE35Events: SCTE35Event[] = [
  {
    id: 'scte_001',
    eventId: 'SCTE-20260710-001',
    channelId: 'ch_fpt_ent',
    channelName: 'FPT Play Entertainment',
    eventType: 'splice_insert',
    triggerTime: atTime(19, 5),
    duration: 120,
    status: 'scheduled',
    source: 'scheduler',
    ptsTime: 3421800000,
    utcTime: atTime(19, 5),
    breakDuration: 120,
    segmentationType: '0x34',
    segmentationUpid: '0x0E:FPT:ENT:BRK001',
  },
  {
    id: 'scte_002',
    eventId: 'SCTE-20260710-002',
    channelId: 'ch_fpt_mov',
    channelName: 'FPT Play Movies',
    eventType: 'break_start',
    triggerTime: atTime(17, 45),
    duration: 120,
    status: 'triggered',
    source: 'scheduler',
    ptsTime: 3186000000,
    utcTime: atTime(17, 45),
    breakDuration: 120,
    segmentationType: '0x22',
    segmentationUpid: '0x0E:FPT:MOV:BRK002',
  },
  {
    id: 'scte_003',
    eventId: 'SCTE-20260710-003',
    channelId: 'ch_fpt_mov',
    channelName: 'FPT Play Movies',
    eventType: 'break_end',
    triggerTime: atTime(17, 47),
    duration: 0,
    status: 'triggered',
    source: 'scheduler',
    ptsTime: 3187800000,
    utcTime: atTime(17, 47),
    segmentationType: '0x23',
    segmentationUpid: '0x0E:FPT:MOV:BRK002',
  },
  {
    id: 'scte_004',
    eventId: 'SCTE-20260710-004',
    channelId: 'ch_fpt_spt',
    channelName: 'FPT Play Sports',
    eventType: 'time_signal',
    triggerTime: atTime(18, 9),
    duration: 120,
    status: 'scheduled',
    source: 'ads',
    ptsTime: 3263400000,
    utcTime: atTime(18, 9),
    breakDuration: 120,
    segmentationType: '0x34',
    segmentationUpid: '0x0E:FPT:SPT:BRK003',
  },
  {
    id: 'scte_005',
    eventId: 'SCTE-20260710-005',
    channelId: 'ch_news',
    channelName: 'News 24/7',
    eventType: 'splice_insert',
    triggerTime: atTime(18, 30),
    duration: 90,
    status: 'completed',
    source: 'scheduler',
    ptsTime: 3330000000,
    utcTime: atTime(18, 30),
    breakDuration: 90,
    segmentationType: '0x34',
    segmentationUpid: '0x0E:FPT:NWS:BRK006',
  },
  {
    id: 'scte_006',
    eventId: 'SCTE-20260710-006',
    channelId: 'ch_kids',
    channelName: 'Kids Zone',
    eventType: 'splice_insert',
    triggerTime: atTime(18, 35),
    duration: 60,
    status: 'scheduled',
    source: 'scheduler',
    ptsTime: 3345000000,
    utcTime: atTime(18, 35),
    breakDuration: 60,
    segmentationType: '0x34',
    segmentationUpid: '0x0E:FPT:KID:BRK004',
  },
  {
    id: 'scte_007',
    eventId: 'SCTE-20260710-007',
    channelId: 'ch_life',
    channelName: 'Lifestyle TV',
    eventType: 'time_signal',
    triggerTime: atTime(19, 0),
    duration: 90,
    status: 'scheduled',
    source: 'manual',
    ptsTime: 3420000000,
    utcTime: atTime(19, 0),
    breakDuration: 90,
    segmentationType: '0x30',
    segmentationUpid: '0x0E:FPT:LFE:BRK005',
  },
  {
    id: 'scte_008',
    eventId: 'SCTE-20260710-008',
    channelId: 'ch_fpt_ent',
    channelName: 'FPT Play Entertainment',
    eventType: 'splice_insert',
    triggerTime: atTime(21, 51),
    duration: 120,
    status: 'scheduled',
    source: 'scheduler',
    ptsTime: 3927000000,
    utcTime: atTime(21, 51),
    breakDuration: 120,
    segmentationType: '0x34',
    segmentationUpid: '0x0E:FPT:ENT:BRK007',
  },
];

// ─── Playout Sessions ───────────────────────────────────────
export const mockPlayoutSessions: PlayoutSession[] = mockChannels.map((ch, idx) => {
  const asset = mockAssets[idx % mockAssets.length];
  return {
    id: `playout_${ch.id}`,
    channelId: ch.id,
    channelName: ch.name,
    status: ch.status === 'ON_AIR' || ch.status === 'WARNING' ? 'playing' : 'stopped',
    currentAssetName: ch.currentProgram || asset.name,
    currentAssetId: asset.id,
    currentSrc: asset.src,
    currentIndex: 0,
    currentPosition: 0,
    currentDuration: asset.duration,
    startTime: subHours(new Date('2026-07-11T12:00:00.000Z'), 2).toISOString(),
    bitrate: ch.videoBitrate + (idx % 5) * 20 - 40,
    audioLevel: 60 + (idx % 6) * 5,
    viewers: ch.currentViewers,
    mode: 'queue' as const,
  };
});

// ─── System Events ──────────────────────────────────────────
const eventTemplates: { severity: SystemEvent['severity']; component: string; event: string; message: string }[] = [
  { severity: 'INFO', component: 'Playout Engine', event: 'program_started', message: 'Program started: Midnight City Chronicles' },
  { severity: 'INFO', component: 'ADS', event: 'ad_break_triggered', message: 'Ad break triggered for mid-roll pod (120s)' },
  { severity: 'INFO', component: 'SCTE-35', event: 'scte35_marker', message: 'SCTE-35 splice_insert detected at PTS 3421800000' },
  { severity: 'INFO', component: 'Packager', event: 'manifest_updated', message: 'HLS master playlist updated (media sequence 18234)' },
  { severity: 'INFO', component: 'Encoder', event: 'encoder_connected', message: 'Encoder session established (H.264 4500kbps)' },
  { severity: 'DEBUG', component: 'Packager', event: 'segment_generated', message: 'Segment segment18240.ts generated (6.000s)' },
  { severity: 'WARNING', component: 'Encoder', event: 'bitrate_deviation', message: 'Video bitrate deviation +12% from target' },
  { severity: 'INFO', component: 'Scheduler', event: 'schedule_changed', message: 'Schedule published for FPT Play Entertainment' },
  { severity: 'INFO', component: 'Origin', event: 'cdn_push', message: 'Manifest pushed to CDN edge nodes' },
  { severity: 'ERROR', component: 'Playout Engine', event: 'playback_error', message: 'Decode error on asset AST-PRG-002 — switched to backup' },
  { severity: 'INFO', component: 'Playout Engine', event: 'item_transition', message: 'Transition cut: Promo → Ad Break' },
  { severity: 'WARNING', component: 'CDN', event: 'edge_latency', message: 'Edge node SGN-01 latency elevated (180ms)' },
  { severity: 'CRITICAL', component: 'Encoder', event: 'encoder_restart', message: 'Encoder process restarted after crash (channel Lifestyle TV)' },
  { severity: 'INFO', component: 'SGAI', event: 'guidance_received', message: 'SGAI guidance response: 3 ads selected for pod' },
  { severity: 'DEBUG', component: 'Playout Engine', event: 'frame_advance', message: 'Playhead advanced to 01:23:45.12' },
  { severity: 'INFO', component: 'Scheduler', event: 'gap_filled', message: 'Auto-inserted filler for 45s gap at 14:22:00' },
  { severity: 'WARNING', component: 'QC', event: 'qc_warning', message: 'Audio loudness warning on AST-PRG-002 (-12 LUFS)' },
  { severity: 'INFO', component: 'Player', event: 'session_start', message: 'New viewer session started (HLS ABR)' },
];

export function generateSystemEvents(count = 40, baseTime?: Date): SystemEvent[] {
  const channels = mockChannels;
  const events: SystemEvent[] = [];
  // Fixed base for SSR/CSR parity; live events append later on the client.
  const now = baseTime ?? new Date('2026-07-11T12:00:00.000Z');
  for (let i = 0; i < count; i++) {
    const t = eventTemplates[i % eventTemplates.length];
    const ch = channels[i % channels.length];
    events.push({
      id: `evt_seed_${String(i).padStart(3, '0')}`,
      timestamp: subSeconds(now, i * 12 + (i % 7)).toISOString(),
      severity: t.severity,
      channelId: ch.id,
      channelName: ch.name,
      component: t.component,
      event: t.event,
      message: t.message,
    });
  }
  return events;
}

export const mockSystemEvents = generateSystemEvents(50);

// ─── System Metrics ─────────────────────────────────────────
function metricHistory(base: { cpu: number; memory: number; latency: number; errorRate: number; rps: number }) {
  // Deterministic seed series so SSR HTML matches the first client paint.
  const now = new Date('2026-07-11T12:00:00.000Z');
  return Array.from({ length: 30 }, (_, i) => {
    const wobble = Math.sin(i * 0.7) * 0.5 + Math.cos(i * 0.3) * 0.5;
    return {
      time: format(subMinutes(now, 29 - i), 'HH:mm'),
      cpu: Math.max(5, Math.min(98, base.cpu + wobble * 8)),
      memory: Math.max(10, Math.min(95, base.memory + wobble * 4)),
      latency: Math.max(1, base.latency + wobble * base.latency * 0.15),
      errorRate: Math.max(0, base.errorRate + wobble * 0.02),
      rps: Math.max(0, base.rps + wobble * base.rps * 0.1),
    };
  });
}

export const mockSystemMetrics: SystemMetric[] = [
  { component: 'Scheduler', cpu: 22, memory: 35, network: 12, latency: 8, errorRate: 0.01, rps: 45, status: 'healthy', history: metricHistory({ cpu: 22, memory: 35, latency: 8, errorRate: 0.01, rps: 45 }) },
  { component: 'Playout Engine', cpu: 68, memory: 72, network: 55, latency: 12, errorRate: 0.05, rps: 120, status: 'healthy', history: metricHistory({ cpu: 68, memory: 72, latency: 12, errorRate: 0.05, rps: 120 }) },
  { component: 'Encoder', cpu: 82, memory: 65, network: 78, latency: 25, errorRate: 0.12, rps: 48, status: 'warning', history: metricHistory({ cpu: 82, memory: 65, latency: 25, errorRate: 0.12, rps: 48 }) },
  { component: 'Packager', cpu: 45, memory: 50, network: 70, latency: 15, errorRate: 0.02, rps: 200, status: 'healthy', history: metricHistory({ cpu: 45, memory: 50, latency: 15, errorRate: 0.02, rps: 200 }) },
  { component: 'Origin', cpu: 38, memory: 55, network: 85, latency: 20, errorRate: 0.03, rps: 850, status: 'healthy', history: metricHistory({ cpu: 38, memory: 55, latency: 20, errorRate: 0.03, rps: 850 }) },
  { component: 'CDN', cpu: 30, memory: 40, network: 90, latency: 45, errorRate: 0.08, rps: 5200, status: 'healthy', history: metricHistory({ cpu: 30, memory: 40, latency: 45, errorRate: 0.08, rps: 5200 }) },
  { component: 'ADS', cpu: 28, memory: 42, network: 35, latency: 80, errorRate: 0.15, rps: 320, status: 'warning', history: metricHistory({ cpu: 28, memory: 42, latency: 80, errorRate: 0.15, rps: 320 }) },
  { component: 'SGAI Guidance Service', cpu: 18, memory: 30, network: 22, latency: 60, errorRate: 0.04, rps: 95, status: 'healthy', history: metricHistory({ cpu: 18, memory: 30, latency: 60, errorRate: 0.04, rps: 95 }) },
];

// ─── Alerts ─────────────────────────────────────────────────
const ALERT_BASE = new Date('2026-07-11T12:00:00.000Z');

export const mockAlerts: Alert[] = [
  {
    id: 'alert_001',
    severity: 'warning',
    title: 'Encoder bitrate deviation',
    message: 'Lifestyle TV encoder bitrate running 12% above target',
    channelId: 'ch_life',
    component: 'Encoder',
    timestamp: subMinutes(ALERT_BASE, 8).toISOString(),
    acknowledged: false,
  },
  {
    id: 'alert_002',
    severity: 'critical',
    title: 'Encoder restart detected',
    message: 'Encoder process for Lifestyle TV restarted after unexpected crash',
    channelId: 'ch_life',
    component: 'Encoder',
    timestamp: subMinutes(ALERT_BASE, 15).toISOString(),
    acknowledged: false,
  },
  {
    id: 'alert_003',
    severity: 'warning',
    title: 'CDN edge latency elevated',
    message: 'Edge node SGN-01 reporting 180ms average latency',
    component: 'CDN',
    timestamp: subMinutes(ALERT_BASE, 22).toISOString(),
    acknowledged: true,
  },
  {
    id: 'alert_004',
    severity: 'info',
    title: 'QC warning on asset',
    message: 'Home Chef Masterclass audio loudness at -12 LUFS (target -24)',
    component: 'QC',
    timestamp: subMinutes(ALERT_BASE, 45).toISOString(),
    acknowledged: true,
  },
  {
    id: 'alert_005',
    severity: 'warning',
    title: 'ADS fill rate low',
    message: 'Movies channel evening pod only 60% filled',
    channelId: 'ch_fpt_mov',
    component: 'ADS',
    timestamp: subMinutes(ALERT_BASE, 5).toISOString(),
    acknowledged: false,
  },
];

// ─── Pipeline Components ────────────────────────────────────
export const mockPipeline: PipelineComponent[] = [
  { id: 'pipe_library', name: 'Content Library', status: 'healthy', latency: 5, throughput: 120, errorRate: 0, description: 'Media asset storage and metadata' },
  { id: 'pipe_scheduler', name: 'Scheduler', status: 'healthy', latency: 8, throughput: 45, errorRate: 0.01, description: '24/7 linear schedule engine' },
  { id: 'pipe_playout', name: 'Playout Engine', status: 'healthy', latency: 12, throughput: 6, errorRate: 0.05, description: 'Sequential VOD playout automation' },
  { id: 'pipe_decoder', name: 'Decoder', status: 'healthy', latency: 18, throughput: 6, errorRate: 0.02, description: 'Source decode and demux' },
  { id: 'pipe_vproc', name: 'Video Processing', status: 'healthy', latency: 22, throughput: 6, errorRate: 0.01, description: 'Scale, overlay, loudness' },
  { id: 'pipe_encoder', name: 'Encoder', status: 'warning', latency: 35, throughput: 6, errorRate: 0.12, description: 'H.264/H.265 ABR ladder' },
  { id: 'pipe_packager', name: 'Packager', status: 'healthy', latency: 15, throughput: 200, errorRate: 0.02, description: 'HLS/DASH segment packaging' },
  { id: 'pipe_origin', name: 'Origin', status: 'healthy', latency: 20, throughput: 850, errorRate: 0.03, description: 'Origin server and storage' },
  { id: 'pipe_cdn', name: 'CDN', status: 'healthy', latency: 45, throughput: 5200, errorRate: 0.08, description: 'Edge distribution network' },
  { id: 'pipe_player', name: 'Player', status: 'healthy', latency: 80, throughput: 68000, errorRate: 0.2, description: 'FAST channel end-user player' },
];

// ─── Manifest Generator ─────────────────────────────────────
export function generateManifest(
  channelId: string,
  mediaSequence = 18234,
  baseTime?: Date,
  opts?: { demoMode?: boolean; breakDurationSec?: number }
): Manifest {
  // Prefer live channel list shape; fall back for unknown ids (e.g. demo)
  const channel =
    mockChannels.find((c) => c.id === channelId) ||
    ({
      id: channelId,
      channelId: channelId === 'ch_demo_fast' ? 'FAST-DEMO-001' : channelId,
      segmentDuration: 6,
      health: 'healthy' as const,
    } as (typeof mockChannels)[0]);

  const targetDuration = channel.segmentDuration || 6;
  const breakDur = opts?.breakDurationSec ?? 30;
  const demo = opts?.demoMode || channelId === 'ch_demo_fast';
  const segments: Manifest['segments'] = [];
  const lines: string[] = [
    '#EXTM3U',
    '#EXT-X-VERSION:7',
    `#EXT-X-TARGETDURATION:${targetDuration}`,
    `#EXT-X-MEDIA-SEQUENCE:${mediaSequence}`,
    '#EXT-X-INDEPENDENT-SEGMENTS',
  ];
  if (demo) {
    lines.push('#EXT-X-DATERANGE-CLASS:com.apple.hls.interstitial');
  }

  // Soft-sub groups (MVP demo / channel policy simulation)
  const subLangs =
    channelId === 'ch_demo_fast'
      ? ['vi', 'en']
      : ['vi', 'en'];
  const subGroup = 'subs';
  subLangs.forEach((lang, idx) => {
    const name = lang === 'vi' ? 'Vietnamese' : lang === 'en' ? 'English' : lang;
    const def = idx === 0 ? 'YES' : 'NO';
    lines.push(
      `#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="${subGroup}",NAME="${name}",DEFAULT=${def},AUTOSELECT=YES,FORCED=NO,LANGUAGE="${lang}",URI="subs/${lang}/playlist.m3u8"`
    );
  });

  const anchor = baseTime ?? new Date();

  for (let i = 0; i < 12; i++) {
    const seq = mediaSequence + i;
    const uri = `segment${seq}.ts`;
    const seg: Manifest['segments'][0] = {
      sequence: seq,
      duration: targetDuration,
      uri,
      programDateTime: subSeconds(anchor, (12 - i) * targetDuration).toISOString(),
    };

    // Mid-roll cue: SCTE-35 OUT
    if (i === 3) {
      const scte = `#EXT-X-DATERANGE:ID="scte-out-${seq}",START-DATE="${seg.programDateTime}",PLANNED-DURATION=${breakDur.toFixed(3)},SCTE35-OUT=0xFC302000000000000000FFF01405000000${seq.toString(16).padStart(4, '0')}7FEFFE0000E900FE0052CCF500000000000A00084355454900000000,X-SCTE35-TYPE="splice_insert",X-BREAK-ID="BRK-DEMO-001"`;
      lines.push(scte);
      seg.scte35 = scte;
      lines.push('#EXT-X-DISCONTINUITY');
      seg.discontinuity = true;
    }

    // HLS Interstitial for SGAI / client ad insertion
    if (i === 3 || (demo && i === 7)) {
      const id = i === 3 ? `sgai-pod-${seq}` : `sgai-pod-b-${seq}`;
      const interstitial = `#EXT-X-DATERANGE:ID="${id}",CLASS="com.apple.hls.interstitial",START-DATE="${seg.programDateTime}",DURATION=${breakDur.toFixed(3)},X-ASSET-LIST="https://sgai.fptplay.vn/v1/guidance?channel=${channel.channelId}&break=${id}",X-RESUME-OFFSET=0,X-PLAYOUT-LIMIT=${breakDur},X-RESTRICT="SKIP,JUMP",X-SNAP="IN,OUT"`;
      lines.push(interstitial);
    }

    // SCTE-35 IN (break end)
    if (i === 8) {
      const scteIn = `#EXT-X-DATERANGE:ID="scte-in-${seq}",START-DATE="${seg.programDateTime}",SCTE35-IN=0xFC302000000000000000FFF00F05000000${seq.toString(16).padStart(4, '0')}7F4FFEFFFF000000000000000000,X-SCTE35-TYPE="break_end",X-BREAK-ID="BRK-DEMO-001"`;
      lines.push(scteIn);
      seg.scte35 = scteIn;
      lines.push('#EXT-X-DISCONTINUITY');
      seg.discontinuity = true;
    }

    lines.push(`#EXT-X-PROGRAM-DATE-TIME:${seg.programDateTime}`);
    // Primary video playlist references subtitle group
    if (i === 0) {
      lines.push(`#EXT-X-STREAM-INF:BANDWIDTH=4500000,RESOLUTION=1920x1080,CODECS="avc1.640028,mp4a.40.2",SUBTITLES="${subGroup}"`);
      lines.push('v0/prog.m3u8');
    }
    lines.push(`#EXTINF:${targetDuration.toFixed(3)},`);
    lines.push(uri);
    segments.push(seg);
  }

  const scte35Events = lines.filter((l) => l.includes('SCTE35-'));
  const interstitials = lines.filter((l) => l.includes('com.apple.hls.interstitial'));

  return {
    channelId,
    version: 7,
    targetDuration,
    mediaSequence,
    segments,
    scte35Events,
    interstitials,
    errors: [],
    warnings:
      channel.health === 'warning'
        ? ['Bitrate variance detected in recent segments']
        : demo
          ? [
              'Demo manifest: SCTE/SGAI + SUBTITLES tags simulated (not live packager)',
            ]
          : ['Includes EXT-X-MEDIA TYPE=SUBTITLES groups (vi/en) for FAST soft-sub demo'],
    lastUpdated: anchor.toISOString(),
    raw: lines.join('\n'),
  };
}

export const STORAGE_KEY = 'fast-playout-studio-v4-subtitles';

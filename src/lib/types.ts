// FAST Channel Playout Studio — Core Data Models

export type ChannelStatus = 'ON_AIR' | 'STARTING' | 'OFFLINE' | 'WARNING' | 'ERROR';
export type OutputStatus = 'LIVE' | 'STANDBY' | 'DEGRADED' | 'DOWN';
export type HealthStatus = 'healthy' | 'warning' | 'critical' | 'unknown';
export type ContentType =
  | 'movie'
  | 'series'
  | 'episode'
  | 'program'
  | 'clip'
  | 'promo'
  | 'bumper'
  | 'advertisement'
  | 'filler';
export type QCStatus = 'PASSED' | 'PROCESSING' | 'WARNING' | 'FAILED';
export type ScheduleItemType = 'program' | 'promo' | 'ad_break' | 'filler' | 'live';
export type AdBreakType = 'pre-roll' | 'mid-roll' | 'post-roll' | 'fixed-pod' | 'dynamic-pod';
export type SCTE35Type = 'splice_insert' | 'time_signal' | 'break_start' | 'break_end';
export type EventSeverity = 'INFO' | 'DEBUG' | 'WARNING' | 'ERROR' | 'CRITICAL';
export type AlertSeverity = 'warning' | 'critical' | 'info';
export type TransitionType = 'cut' | 'fade' | 'dissolve' | 'wipe';

export interface Channel {
  id: string;
  name: string;
  channelId: string;
  description: string;
  logo: string;
  logoColor: string;
  status: ChannelStatus;
  timezone: string;
  language: string;
  /** MVP subtitle policy */
  subtitlesEnabled: boolean;
  /** BCP-47 codes enabled on this FAST channel, e.g. vi, en */
  subtitleLanguages: string[];
  /** Default track language when player opens */
  defaultSubtitleLanguage: string;
  /** If true, ops intent is burn-in (MVP still uses soft-sub in browser) */
  burnInSubtitles: boolean;
  resolution: string;
  frameRate: number;
  videoCodec: string;
  videoBitrate: number;
  audioCodec: string;
  audioBitrate: number;
  audioChannels: number;
  outputProtocols: ('HLS' | 'DASH' | 'RTMP' | 'SRT')[];
  segmentDuration: number;
  playlistWindow: number;
  dvrWindow: number;
  lowLatency: boolean;
  currentViewers: number;
  currentProgram?: string;
  currentProgramId?: string;
  nextProgram?: string;
  nextAdBreak?: string;
  outputStatus: OutputStatus;
  health: HealthStatus;
  loopChannel: boolean;
  startOverEnabled: boolean;
  catchUpEnabled: boolean;
  failoverChannelId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  assetId: string;
  type: ContentType;
  duration: number; // seconds
  resolution: string;
  codec: string;
  bitrate: number;
  fileSize: number; // bytes
  qcStatus: QCStatus;
  thumbnail: string;
  thumbnailColor: string;
  audioTracks: AudioTrack[];
  subtitleTracks: SubtitleTrack[];
  adBreakMarkers: number[]; // seconds from start
  seriesId?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  genre?: string[];
  language: string;
  createdAt: string;
  usageCount: number;
  description?: string;
  /** Playable progressive URL (mp4/webm). Required for real MVP playout. */
  src?: string;
  /** true if browser blob: URL (lost on refresh) */
  isBlob?: boolean;
}

export interface AudioTrack {
  id: string;
  language: string;
  codec: string;
  channels: number;
  bitrate: number;
}

export interface SubtitleTrack {
  id: string;
  language: string;
  /** Display name e.g. Vietnamese, English (SDH) */
  label?: string;
  format: string; // WebVTT | SRT | TTML
  forced: boolean;
  /** Playable VTT URL (https, blob:, or data:) for HTML5 <track> */
  src?: string;
  /** Raw WEBVTT text (used to rebuild blob if needed) */
  vttContent?: string;
  isDefault?: boolean;
}

export interface Program {
  id: string;
  title: string;
  assetId: string;
  channelId: string;
  type: ContentType;
  description?: string;
}

export interface ScheduleItem {
  id: string;
  scheduleId: string;
  assetId: string;
  assetName: string;
  type: ScheduleItemType;
  startTime: string; // ISO
  endTime: string;
  duration: number; // seconds
  transition: TransitionType;
  adBreakConfig?: {
    enabled: boolean;
    maxAds: number;
    type: AdBreakType;
  };
  scte35Config?: {
    enabled: boolean;
    eventType: SCTE35Type;
  };
  track: 'video' | 'graphics' | 'ad_break' | 'scte35' | 'overlay';
  locked?: boolean;
}

export interface Schedule {
  id: string;
  channelId: string;
  date: string; // YYYY-MM-DD
  status: 'draft' | 'validated' | 'published' | 'live';
  items: ScheduleItem[];
  publishedAt?: string;
  gaps: number;
  overlaps: number;
  adLoad: number; // percentage
}

export interface AdBreak {
  id: string;
  breakId: string;
  channelId: string;
  channelName: string;
  programId?: string;
  programName: string;
  startTime: string;
  duration: number;
  type: AdBreakType;
  scte35Status: 'pending' | 'scheduled' | 'triggered' | 'completed' | 'failed';
  adDecisionStatus: 'pending' | 'filled' | 'partial' | 'unfilled' | 'error';
  maxAds: number;
  minAdDuration: number;
  maxAdDuration: number;
  allowDynamicAds: boolean;
  allowFiller: boolean;
  adsEndpoint?: string;
  vastEndpoint?: string;
  vmapEndpoint?: string;
  sgaiGuidanceUrl?: string;
  trackingEndpoint?: string;
}

export interface SCTE35Event {
  id: string;
  eventId: string;
  channelId: string;
  channelName: string;
  eventType: SCTE35Type;
  triggerTime: string;
  duration: number;
  status: 'scheduled' | 'triggered' | 'completed' | 'cancelled' | 'failed';
  source: 'scheduler' | 'manual' | 'ads' | 'live_operator';
  ptsTime?: number;
  utcTime: string;
  breakDuration?: number;
  segmentationType?: string;
  segmentationUpid?: string;
}

export interface PlayoutSession {
  id: string;
  channelId: string;
  channelName: string;
  status: 'playing' | 'paused' | 'stopped' | 'switching' | 'emergency';
  currentItemId?: string;
  currentAssetName?: string;
  currentAssetId?: string;
  currentSrc?: string;
  currentIndex: number;
  currentPosition: number; // seconds into current item
  currentDuration: number;
  startTime: string;
  bitrate: number;
  audioLevel: number; // 0-100
  viewers: number;
  /** MVP: sequential queue playout (real video), not full plant pipeline */
  mode: 'queue';
}

export interface Manifest {
  channelId: string;
  version: number;
  targetDuration: number;
  mediaSequence: number;
  segments: ManifestSegment[];
  scte35Events: string[];
  interstitials: string[];
  errors: string[];
  warnings: string[];
  lastUpdated: string;
  raw: string;
}

export interface ManifestSegment {
  sequence: number;
  duration: number;
  uri: string;
  discontinuity?: boolean;
  programDateTime?: string;
  scte35?: string;
}

export interface SystemEvent {
  id: string;
  timestamp: string;
  severity: EventSeverity;
  channelId?: string;
  channelName?: string;
  component: string;
  event: string;
  message: string;
}

export interface SystemMetric {
  component: string;
  cpu: number;
  memory: number;
  network: number;
  latency: number;
  errorRate: number;
  rps: number;
  status: HealthStatus;
  history: { time: string; cpu: number; memory: number; latency: number; errorRate: number; rps: number }[];
}

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  channelId?: string;
  component?: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface PipelineComponent {
  id: string;
  name: string;
  status: HealthStatus;
  latency: number;
  throughput: number;
  errorRate: number;
  description: string;
}

export interface AIScheduleProposal {
  id: string;
  prompt: string;
  channelId: string;
  reasoning: string;
  items: ScheduleItem[];
  contentDistribution: { type: string; percentage: number; count: number }[];
  adLoad: number;
  primeTimeAnalysis: string;
  createdAt: string;
}

export type TourPlacement = 'right' | 'left' | 'bottom' | 'top' | 'center';

export interface TourStep {
  id: string;
  /** Route to navigate to before highlighting */
  route: string;
  /** data-tour attribute value; omit for centered welcome/finish cards */
  target?: string;
  title: string;
  description: string;
  tip?: string;
  placement?: TourPlacement;
}

/** Guided go-live path: Content → Schedule → Ads/SCTE → Publish → Playout → Monitor */
export const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    route: '/',
    title: 'Welcome to FAST Playout Studio',
    description:
      'This short tour walks you through the operator path to put a FAST channel on air: channels, content, schedule, ads, SCTE-35, playout, and monitoring.',
    tip: 'About 2 minutes · You can skip anytime and restart later from Settings.',
    placement: 'center',
  },
  {
    id: 'dashboard',
    route: '/',
    target: 'nav-dashboard',
    title: '1 · Operations Dashboard',
    description:
      'Start here each shift. KPIs show channels on air, ad breaks, SCTE-35 activity, and alerts. The events panel streams live plant activity.',
    tip: 'Check warnings and critical alerts before changing playout.',
    placement: 'right',
  },
  {
    id: 'channels',
    route: '/channels',
    target: 'nav-channels',
    title: '2 · Create & configure channels',
    description:
      'Define FAST channel identity, codecs, bitrates, HLS/DASH output, segment duration, and DVR window. Start or stop channels from each card.',
    tip: 'Use Create Channel for a new service, or open an existing FPT Play channel.',
    placement: 'right',
  },
  {
    id: 'content',
    route: '/content',
    target: 'nav-content',
    title: '3 · Ingest content library',
    description:
      'Upload or register VOD assets. Wait for QC status PASSED before scheduling. Open an asset to review ad markers, audio, and subtitles.',
    tip: 'Only QC-passed assets should go into the 24/7 schedule.',
    placement: 'right',
  },
  {
    id: 'schedule',
    route: '/schedule',
    target: 'nav-schedule',
    title: '4 · Build the 24/7 schedule',
    description:
      'Drag assets from the library onto the day timeline. Use Auto Schedule, Validate, Fill Gaps, then Publish when the day has no overlaps.',
    tip: 'Publish locks the rundown for the playout engine to read.',
    placement: 'right',
  },
  {
    id: 'ad-breaks',
    route: '/ad-breaks',
    target: 'nav-ad-breaks',
    title: '5 · Configure ad breaks',
    description:
      'Define mid-roll / pre-roll pods, max ads, and ADS / VAST / VMAP / SGAI endpoints so monetization works during linear breaks.',
    tip: 'Match pod duration to what you placed on the schedule timeline.',
    placement: 'right',
  },
  {
    id: 'scte35',
    route: '/scte35',
    target: 'nav-scte35',
    title: '6 · SCTE-35 markers',
    description:
      'Schedule or trigger splice_insert / time_signal / break_start / break_end. These markers drive SSAI and interstitial behavior in the HLS stream.',
    tip: 'Use Trigger Immediately only for emergency or test inserts.',
    placement: 'right',
  },
  {
    id: 'playout',
    route: '/playout',
    target: 'nav-playout',
    title: '7 · Live playout control',
    description:
      'Master-control desk: play, pause, stop, skip next, and emergency switch. Watch current item position and the Up Next list.',
    tip: 'Start the channel if status is OFFLINE, then verify progress advances.',
    placement: 'right',
  },
  {
    id: 'monitor',
    route: '/monitor',
    target: 'nav-monitor',
    title: '8 · Live monitoring wall',
    description:
      'Multiview of all channels with program, bitrate, audio meters, and health. Use 2×2 / 3×3 / 4×4 layouts for the control room.',
    tip: 'Click a tile to jump into that channel’s playout desk.',
    placement: 'right',
  },
  {
    id: 'manifest',
    route: '/manifest',
    target: 'nav-manifest',
    title: '9 · Verify HLS output',
    description:
      'Inspect the live media playlist: media sequence, segments, SCTE-35 DATERANGE tags, and Apple HLS interstitial examples. Enable auto-refresh while testing.',
    tip: 'After an ad break trigger, refresh to see new markers in the playlist.',
    placement: 'right',
  },
  {
    id: 'finish',
    route: '/workflow',
    target: 'nav-workflow',
    title: 'You’re ready to operate',
    description:
      'Remember the path: Channel → Content (QC) → Schedule → Ads + SCTE-35 → Publish → Playout → Monitor. Open Workflow anytime for the full 17-step map, or restart this tour from Settings.',
    tip: 'Tip: AI Scheduler can draft a daypart; always Validate before Publish.',
    placement: 'right',
  },
];

export const TOUR_STORAGE_KEY = 'fast-playout-tour-v1';

export const DEMO_CHANNEL_ID = 'ch_demo_fast';

export type DemoStepId =
  | 'welcome'
  | 'content'
  | 'schedule'
  | 'onair'
  | 'ads'
  | 'scte35'
  | 'hls_sgai'
  | 'done';

export interface DemoStep {
  id: DemoStepId;
  title: string;
  body: string;
  nextLabel: string;
  route?: string;
  compact?: boolean;
}

/** Next-only demo: content → schedule → on air → ad → SCTE-35 → HLS interstitial / SGAI. */
export const DEMO_STEPS: DemoStep[] = [
  {
    id: 'welcome',
    title: 'Demo FAST + SCTE-35 + SGAI',
    body: 'Chỉ bấm Next. Sẽ nạp video, dựng lịch có quảng cáo, bật kênh, chèn SCTE-35, và hiện HLS interstitial (SGAI guidance mock).',
    nextLabel: 'Next · Bắt đầu',
    route: '/',
  },
  {
    id: 'content',
    title: '1/6 · Content thật',
    body: 'Import MP4 public từ internet vào Content Library.',
    nextLabel: 'Next · Content xong',
    route: '/content',
  },
  {
    id: 'schedule',
    title: '2/6 · Lịch + ad pods',
    body: 'Tạo kênh FAST Demo Live và playlist: Program → Promo → AD → Program → AD…',
    nextLabel: 'Next · Lên sóng',
    route: '/schedule',
  },
  {
    id: 'onair',
    title: '3/6 · Kênh ON AIR',
    body: 'Player phát video thật. Xem hàng đợi linear phía dưới.',
    nextLabel: 'Next · Quảng cáo',
    route: '/watch/ch_demo_fast',
    compact: true,
  },
  {
    id: 'ads',
    title: '4/6 · Ad break trên kênh',
    body: 'Nhảy tới pod quảng cáo trong playlist. Badge cam = AD đang phát (queue MVP).',
    nextLabel: 'Next · SCTE-35',
    route: '/watch/ch_demo_fast',
    compact: true,
  },
  {
    id: 'scte35',
    title: '5/6 · SCTE-35 markers',
    body: 'Tự chèn splice_insert + break_start/break_end cho ad pod. Đây là tín hiệu monetization (SSAI/SGAI) — mock event manager, chưa inject bitstream encoder.',
    nextLabel: 'Next · HLS / SGAI',
    route: '/scte35',
    compact: true,
  },
  {
    id: 'hls_sgai',
    title: '6/6 · HLS interstitial + SGAI',
    body: 'Manifest có #EXT-X-DATERANGE SCTE35-OUT và CLASS="com.apple.hls.interstitial" + X-ASSET-LIST trỏ SGAI/VMAP mock. Dùng cho client-side interstitial / SGAI player.',
    nextLabel: 'Next · Kết thúc',
    route: '/manifest',
    compact: true,
  },
  {
    id: 'done',
    title: 'Xong demo!',
    body: 'Bạn đã thấy: FAST queue + ad clip + SCTE-35 events + HLS interstitial tags (SGAI mock). Production vẫn cần packager/origin/SGAI service thật.',
    nextLabel: 'Đóng demo',
    route: '/watch/ch_demo_fast',
    compact: true,
  },
];

export const DEMO_TOUR_STORAGE_KEY = 'fast-playout-demo-tour-v2-scte-sgai';

/** Mock SGAI guidance payload shown in demo. */
export function buildDemoSgaiGuidance(channelId: string, breakId: string) {
  return {
    version: '1.0',
    channelId,
    breakId,
    decision: 'FILL',
    podDurationMs: 30000,
    ads: [
      {
        id: 'ad_demo_01',
        durationMs: 15000,
        creativeUri: 'https://download.samplelib.com/mp4/sample-15s.mp4',
        tracking: ['https://track.fptplay.vn/beacon/start', 'https://track.fptplay.vn/beacon/complete'],
      },
      {
        id: 'ad_demo_02',
        durationMs: 15000,
        creativeUri: 'https://download.samplelib.com/mp4/sample-15s.mp4',
        tracking: ['https://track.fptplay.vn/beacon/start'],
      },
    ],
    guidanceService: 'https://sgai.fptplay.vn/v1/guidance',
    generatedAt: new Date().toISOString(),
  };
}

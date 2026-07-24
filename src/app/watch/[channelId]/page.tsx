import { WatchClient } from '@/components/playout/WatchClient';

/** Pre-render known channel watch pages for static export (GitHub Pages). */
export function generateStaticParams() {
  return [
    { channelId: 'ch_demo_fast' },
    { channelId: 'ch_fpt_ent' },
    { channelId: 'ch_fpt_mov' },
    { channelId: 'ch_fpt_spt' },
    { channelId: 'ch_kids' },
    { channelId: 'ch_life' },
    { channelId: 'ch_news' },
  ];
}

export default function WatchPage({ params }: { params: { channelId: string } }) {
  return <WatchClient channelId={params.channelId} />;
}

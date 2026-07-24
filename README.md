# FAST Channel Playout Studio

Professional web-based **FAST (Free Ad-Supported Streaming Television)** channel playout and scheduling platform.

## MVP (what actually runs)

**Minimal real path (browser-only):**

1. Create a channel  
2. Content with playable `src` (sample MP4s preloaded, or Register URL / Upload)  
3. Build schedule for that channel  
4. **Start channel** on Playout → **real HTML5 sequential video**  
5. Open **`/watch/[channelId]`** for public-style viewing  

| In MVP | Not in MVP |
|--------|------------|
| Channel CRUD + start/stop | Encoder / packager plant |
| Asset URL + local file (blob) | Real HLS origin + CDN |
| Schedule + publish | Wire SCTE-35 / SSAI server |
| Real queue playout + loop | Multi-user auth |
| Watch page | Production HA |

Sample videos: Google GTV progressive MP4 bucket (Big Buck Bunny, Sintel, …).

---

Built as a **light CMS** ops console: UI for the full FAST workflow; MVP playout is real video in the browser (not a broadcast headend).

## Stack

- **Next.js 14** (App Router)
- **React 18** + **TypeScript**
- **Tailwind CSS** + shadcn/ui-style components
- **Zustand** (client state + localStorage persistence)
- **TanStack Query** (server-state ready)
- **Recharts** (system health charts)
- **dnd-kit** (drag-and-drop scheduling)
- **Lucide** icons

## Features

| Module | Path | Capabilities |
|--------|------|--------------|
| Operations Dashboard | `/` | KPIs, channel overview, live system events |
| Channels | `/channels` | Create/edit/start/stop FAST channels |
| Content Library | `/content` | MAM, upload/register, QC, asset drawer |
| 24/7 Scheduler | `/schedule` | DnD timeline, validate, fill gaps, publish |
| Timeline Editor | `/timeline` | Multi-track editor with playhead |
| Ad Breaks | `/ad-breaks` | Pods, VAST/VMAP/SGAI config |
| SCTE-35 | `/scte35` | Markers, trigger/cancel, visual timeline |
| Live Playout | `/playout` | Transport controls, emergency switch |
| Engine Viz | `/engine` | Pipeline flow Content→Player |
| HLS Manifest | `/manifest` | Live M3U8, SCTE-35, interstitials |
| EPG | `/epg` | Multi-channel program guide |
| Live Monitor | `/monitor` | Multiview wall 2×2 / 3×3 / 4×4 |
| Events & Logs | `/logs` | Filterable live log stream + export |
| System Health | `/health` | Metrics + Recharts time series |
| AI Scheduler | `/ai-scheduler` | Prompt-driven schedule generation |
| Workflow | `/workflow` | End-to-end operational path |
| Settings | `/settings` | Advanced FAST features, data reset |

## Live demo (GitHub Pages)

**https://tnhminh.github.io/fast-channel-playout-studio/**

Deploy: push to `main` → GitHub Actions workflow **Deploy GitHub Pages**.

## Getting Started

```bash
git clone https://github.com/tnhminh/fast-channel-playout-studio.git
cd fast-channel-playout-studio
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
# Local static export (same as Pages)
GITHUB_PAGES=true npm run build   # writes ./out
npx serve out
```


## Architecture

```
src/
  app/                 # Next.js routes (one page per module)
  components/
    layout/            # Sidebar, Header, AppShell
    ui/                # Button, Dialog, Select, etc.
    shared/            # KPI cards, status badges
  lib/
    types.ts           # Domain TypeScript models
    mock-data.ts       # Realistic seed data
    utils.ts           # Formatting & status helpers
    stores/app-store.ts # Zustand store + localStorage
```

State is modular and ready for backend integration: swap store actions for API calls while keeping the same UI contracts.

## Sample Channels

- FPT Play Entertainment
- FPT Play Movies
- FPT Play Sports
- Kids Zone
- Lifestyle TV
- News 24/7

## Data Persistence

Prototype mutations persist to `localStorage` under key `fast-playout-studio-v1`. Reset from **Settings**.

## License

Internal demo / prototype.

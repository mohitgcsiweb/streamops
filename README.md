# StreamOps — IRL Stream Monitoring Dashboard

> A real-time operations dashboard for monitoring live IRL streaming sessions, built for teams managing mobile broadcast deployments at scale.

![StreamOps](https://img.shields.io/badge/React-18-blue) ![Node.js](https://img.shields.io/badge/Node.js-20-green) ![Socket.io](https://img.shields.io/badge/Socket.io-4.7-black) ![License](https://img.shields.io/badge/License-MIT-yellow)

---

## Overview

StreamOps gives live production teams real-time visibility into active IRL streaming sessions. When creators are live from unpredictable real-world environments — city streets, moving vehicles, crowded events — things break. Network drops, encoder overheats, modem failover kicks in. StreamOps surfaces these issues instantly so ops teams can act before viewers notice.

**Built for the IRL streaming vertical** — the dashboard understands bonded cellular (LRT™ protocol), multi-modem configurations, RTMP/SRT ingest, and the unique failure modes of mobile broadcast (cell tower handoffs, crowd congestion, A/V sync drift).

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│                        Client                            │
│                                                          │
│   React 18 + Recharts + Socket.io-client                 │
│                                                          │
│   ┌─────────┐  ┌──────────────┐  ┌─────────────────┐    │
│   │ Session  │  │   Session    │  │   Alert Feed    │    │
│   │  Grid    │──│   Detail     │  │   (WebSocket)   │    │
│   │         │  │  + Charts    │  │                 │    │
│   └─────────┘  └──────────────┘  └─────────────────┘    │
│         │              │                   ▲              │
└─────────│──────────────│───────────────────│──────────────┘
          │ REST         │ REST              │ WS
          ▼              ▼                   │
┌──────────────────────────────────────────────────────────┐
│                        Server                            │
│                                                          │
│   Express + Socket.io + Stream Simulator                 │
│                                                          │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│   │  REST API    │  │  WebSocket   │  │  Simulator   │  │
│   │  /sessions   │  │  Server      │◄─│  Engine      │  │
│   │  /incidents  │  │  (1.5s push) │  │              │  │
│   │  /alerts     │  │              │  │  4 profiles: │  │
│   └──────────────┘  └──────────────┘  │  stable      │  │
│                                       │  moving      │  │
│   In production, the simulator is     │  degraded    │  │
│   replaced by real telemetry from:    │  offline     │  │
│   • LiveU Cloud API                   └──────────────┘  │
│   • TVU Receiver API                                     │
│   • Direct RTMP/SRT ingest monitoring                    │
│   • Custom hardware agents                               │
└──────────────────────────────────────────────────────────┘
```

## Features

- **Session Grid** — At-a-glance view of all active IRL streams with live status, viewer counts, health scores, and sparkline charts
- **Live World Map** — Dark-themed interactive map showing real-time creator locations with pulsing status indicators. IShowSpeed's marker moves along the Dallas→Austin route in real-time
- **Health Score** — Weighted 0-100 score per session combining bitrate (30%), packet loss (25%), FPS (20%), jitter (15%), and RTT (10%). Displayed as animated circular gauges on every card and detail view
- **Stream Replay Timeline** — Color-coded scrubable timeline showing health score over the session's lifetime. Hover any point to see exact metrics at that moment — built for post-stream review
- **Real-Time Metrics** — Bitrate, FPS, packet loss, jitter, and RTT updating every 1.5s via WebSocket
- **Session Drill-Down** — Detailed view with full metric charts, replay timeline, modem status, and incident history
- **Bonded Modem Panel** — Signal strength visualization for each bonded cellular connection (4G/5G/Wi-Fi) with LRT™ aggregate throughput
- **Live Alert Feed** — Auto-generating alerts for stream issues (bitrate drops, modem failover, A/V sync, battery warnings)
- **Incident Flagging** — Operators can flag and annotate incidents via REST API, with real-time broadcast to all connected clients
- **Stream Simulator** — Backend engine that models realistic IRL streaming scenarios including cell tower handoffs, crowd congestion, modem failures, and GPS movement

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | React 18 | Component-based UI with hooks for real-time state |
| Charts | Recharts | Performant real-time chart rendering |
| Maps | Leaflet + CartoDB Dark | Dark-themed interactive map for creator GPS tracking |
| Real-time | Socket.io | Bidirectional WebSocket for live metric streaming |
| Backend | Express.js | REST API + WebSocket server |
| Simulator | Custom Node.js | Models realistic cellular streaming + GPS movement |

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/streamops.git
cd streamops

# Install all dependencies (root + server + client)
npm install
npm run install:all

# Start both server and client in development mode
npm run dev
```

The server runs on `http://localhost:3001` and the client on `http://localhost:5173`.

### Running Individually

```bash
# Terminal 1 — Start the backend
cd server && npm run dev

# Terminal 2 — Start the frontend
cd client && npm run dev
```

### API Endpoints

| Method | Endpoint | Description |
|--------|---------|-------------|
| `GET` | `/api/sessions` | List all sessions with current metrics |
| `GET` | `/api/sessions/:id` | Full session detail with metrics history |
| `GET` | `/api/sessions/:id/metrics` | Metrics history for charts |
| `GET` | `/api/incidents?sessionId=` | List incidents (optionally filtered) |
| `POST` | `/api/incidents` | Flag a new incident `{ sessionId, note }` |
| `GET` | `/api/incidents/alerts` | List recent alerts |
| `GET` | `/api/health` | Server health check |

### WebSocket Events

| Event | Direction | Description |
|-------|----------|-------------|
| `initial-state` | Server → Client | Full state on connect |
| `metrics-update` | Server → Client | Real-time metrics snapshot (every 1.5s) |
| `new-alert` | Server → Client | New alert generated |
| `new-incident` | Server → Client | Incident flagged by any client |
| `request-session` | Client → Server | Request full session history |
| `session-detail` | Server → Client | Response with full metrics history |

## Simulator Profiles

The Stream Simulator models four realistic IRL streaming scenarios:

| Profile | Scenario | Behavior |
|---------|---------|----------|
| **Stable** | Good coverage, all modems bonded | ~8.5 Mbps, 30fps, <0.5% packet loss |
| **Moving** | Creator traveling, cell tower handoffs | Periodic bitrate dips, signal fluctuations |
| **Degraded** | Poor coverage / crowded event | Low bitrate, high packet loss, modem failures |
| **Offline** | Stream ended | No metrics |

In production, these profiles would be replaced by real telemetry data from LiveU Solo PRO encoders via the LiveU Cloud API, TVU RPS One receivers, or custom monitoring agents deployed on IRL Backpack hardware.

## Project Structure

```
streamops/
├── server/
│   ├── index.js              # Express + Socket.io server
│   ├── simulator/
│   │   └── StreamSimulator.js # Stream simulator with health scores + GPS movement
│   ├── routes/
│   │   ├── sessions.js       # Session REST endpoints
│   │   └── incidents.js      # Incident + Alert endpoints
│   └── data/
│       └── creators.js       # Seed data with GPS coords and routes
├── client/
│   ├── src/
│   │   ├── App.jsx           # Main layout with Grid/Map toggle
│   │   ├── App.css           # Global styles + Leaflet overrides
│   │   ├── hooks/
│   │   │   └── useSocket.js  # WebSocket + health history state
│   │   ├── components/
│   │   │   ├── Header.jsx        # Top bar with system status
│   │   │   ├── SessionCard.jsx   # Stream card with health score gauge
│   │   │   ├── SessionDetail.jsx # Full drill-down with timeline
│   │   │   ├── HealthScore.jsx   # Animated circular health gauge
│   │   │   ├── ReplayTimeline.jsx # Scrubable stream health timeline
│   │   │   ├── MapView.jsx       # Dark-themed world map with live markers
│   │   │   ├── Charts.jsx        # MiniChart + DetailChart
│   │   │   ├── MetricBox.jsx     # Key metric display
│   │   │   ├── ModemPanel.jsx    # Bonded connection visualization
│   │   │   ├── AlertFeed.jsx     # Real-time alert sidebar
│   │   │   ├── IncidentLog.jsx   # Incident history (REST-fetched)
│   │   │   ├── IncidentModal.jsx # Flag incident modal
│   │   │   └── StatusDot.jsx     # Status indicator
│   │   └── utils/
│   │       └── constants.js      # Design tokens + health score helpers
│   └── vite.config.js        # Vite config with API proxy
└── README.md
```

## AI-Assisted Development

This project was developed with AI-assisted tooling (Claude) for rapid prototyping and iteration. AI was used for code generation, architecture planning, and documentation — with manual review and refinement throughout. I believe AI tools like Claude and Cursor are force multipliers for shipping quality software faster, and I integrate them into my daily development workflow.

## Future Enhancements

- **Database persistence** — PostgreSQL for sessions, incidents, and historical metrics
- **Authentication** — Role-based access (operator, admin, viewer)
- **Real telemetry integration** — LiveU Cloud API, TVU API adapters
- **Stream recording markers** — Flag timestamps for VOD review
- **Mobile responsive** — Operator access from phone during live events
- **Alerting rules engine** — Configurable thresholds and notification channels (Slack, Discord, SMS)
- **Multi-camera support** — Track multiple camera angles per session

## License

MIT

---

Built by **Mohit Zaveri** — [GitHub]

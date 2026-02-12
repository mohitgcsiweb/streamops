const { CREATORS, MODEM_CARRIERS } = require("../data/creators");

const PROFILES = {
  stable: {
    bitrate: { base: 8500, variance: 400, min: 6000 },
    fps: { base: 30, variance: 0.8, min: 28 },
    packetLoss: { base: 0.1, variance: 0.15, min: 0 },
    jitter: { base: 12, variance: 5, min: 2 },
    rtt: { base: 45, variance: 10, min: 20 },
    modems: { bases: [92, 87, 78, 95], variance: 5 },
  },
  moving: {
    bitrate: { base: 7200, variance: 600, min: 2000 },
    fps: { base: 30, variance: 1.5, min: 22 },
    packetLoss: { base: 0.4, variance: 0.3, min: 0 },
    jitter: { base: 25, variance: 10, min: 5 },
    rtt: { base: 65, variance: 15, min: 30 },
    modems: { bases: [75, 62, 70, 0], variance: 12 },
  },
  degraded: {
    bitrate: { base: 3500, variance: 1200, min: 800 },
    fps: { base: 24, variance: 4, min: 12 },
    packetLoss: { base: 2.8, variance: 1.5, min: 0.5 },
    jitter: { base: 85, variance: 30, min: 15 },
    rtt: { base: 180, variance: 50, min: 60 },
    modems: { bases: [35, 12, 28, 0], variance: 8 },
  },
  offline: {
    bitrate: { base: 0, variance: 0, min: 0 },
    fps: { base: 0, variance: 0, min: 0 },
    packetLoss: { base: 0, variance: 0, min: 0 },
    jitter: { base: 0, variance: 0, min: 0 },
    rtt: { base: 0, variance: 0, min: 0 },
    modems: { bases: [0, 0, 0, 0], variance: 0 },
  },
};

const ALERT_TEMPLATES = [
  {
    severity: "critical",
    msg: (c) => `${c} — Bitrate dropped below 2 Mbps, stream quality at risk`,
  },
  {
    severity: "critical",
    msg: (c) =>
      `${c} — Packet loss spike: ${(2 + Math.random() * 4).toFixed(1)}% detected`,
  },
  {
    severity: "critical",
    msg: (c) =>
      `${c} — A/V sync drift: ${(200 + Math.random() * 300).toFixed(0)}ms detected`,
  },
  {
    severity: "critical",
    msg: (c) =>
      `${c} — All cellular modems disconnected, stream will drop in ~10s`,
  },
  {
    severity: "warning",
    msg: (c) =>
      `${c} — Modem ${Math.ceil(Math.random() * 4)} signal degraded, LRT failover active`,
  },
  {
    severity: "warning",
    msg: (c) =>
      `${c} — RTT exceeding ${(150 + Math.random() * 100).toFixed(0)}ms on primary path`,
  },
  {
    severity: "warning",
    msg: (c) =>
      `${c} — Battery at ${(15 + Math.random() * 15).toFixed(0)}%, hot-swap recommended`,
  },
  {
    severity: "warning",
    msg: (c) =>
      `${c} — Frame drops: ${Math.ceil(5 + Math.random() * 20)} frames lost in 10s window`,
  },
  {
    severity: "warning",
    msg: (c) =>
      `${c} — Encoder CPU at ${(80 + Math.random() * 18).toFixed(0)}%, consider lowering resolution`,
  },
  {
    severity: "info",
    msg: (c) =>
      `${c} — Bitrate adaptation triggered, adjusting to available bandwidth`,
  },
  {
    severity: "info",
    msg: (c) => `${c} — Encoder switched to HEVC for bandwidth efficiency`,
  },
  {
    severity: "info",
    msg: (c) => `${c} — Stream recovered, all modems re-bonded via LRT™`,
  },
  {
    severity: "info",
    msg: (c) => `${c} — Wi-Fi 6 connection acquired, added to bond`,
  },
  {
    severity: "info",
    msg: (c) => `${c} — Cell tower handoff completed successfully`,
  },
];

class StreamSimulator {
  constructor() {
    this.sessions = new Map();
    this.tick = 0;
    this.alertId = 0;
    this.alerts = [];
    this.incidents = [];

    CREATORS.forEach((creator) => {
      this.sessions.set(creator.id, {
        ...creator,
        metricsHistory: this._generateInitialHistory(creator.profile, 60),
        modemSignals: this._generateModemSignals(creator.profile),
        currentMetrics: null,
        healthHistory: [],
      });

      const session = this.sessions.get(creator.id);
      session.currentMetrics =
        session.metricsHistory[session.metricsHistory.length - 1];

      session.metricsHistory.forEach((m) => {
        session.healthHistory.push({
          time: m.time,
          score: this._calculateHealthScore(m),
          timestamp: m.timestamp,
        });
      });
    });

    this._seedAlerts();
  }

  _generateInitialHistory(profile, count) {
    const history = [];
    for (let i = 0; i < count; i++) {
      history.push(this._generateMetricPoint(profile, i));
    }
    return history;
  }

  _generateMetricPoint(profile, tick) {
    const p = PROFILES[profile];
    if (!p || profile === "offline") {
      return {
        time: tick,
        bitrate: 0,
        fps: 0,
        packetLoss: 0,
        jitter: 0,
        rtt: 0,
        timestamp: new Date().toISOString(),
      };
    }

    const noise = () => (Math.random() - 0.5) * 2;

    const isDegradeEvent = profile === "degraded" && tick % 20 > 14;
    const isMovingDip = profile === "moving" && Math.sin(tick * 0.15) < -0.7;
    const isCellHandoff = profile === "moving" && tick % 30 > 27;

    let bitrate = p.bitrate.base + noise() * p.bitrate.variance;
    let fps = p.fps.base + noise() * p.fps.variance;
    let packetLoss =
      p.packetLoss.base + Math.abs(noise()) * p.packetLoss.variance;
    let jitter = p.jitter.base + noise() * p.jitter.variance;
    let rtt = p.rtt.base + noise() * p.rtt.variance;

    if (isDegradeEvent) {
      bitrate -= 2500 + Math.random() * 1500;
      fps -= 6 + Math.random() * 8;
      packetLoss += 2 + Math.random() * 4;
      jitter += 30 + Math.random() * 40;
      rtt += 60 + Math.random() * 80;
    }

    if (isMovingDip || isCellHandoff) {
      bitrate -= 1500 + Math.random() * 2000;
      jitter += 15 + Math.random() * 25;
      rtt += 20 + Math.random() * 40;
    }

    return {
      time: tick,
      bitrate: Math.max(p.bitrate.min, bitrate),
      fps: Math.max(p.fps.min, Math.min(30, fps)),
      packetLoss: Math.max(0, Math.min(15, packetLoss)),
      jitter: Math.max(p.jitter.min, jitter),
      rtt: Math.max(p.rtt.min, rtt),
      timestamp: new Date().toISOString(),
    };
  }

  _generateModemSignals(profile) {
    const p = PROFILES[profile];
    if (!p) return [0, 0, 0, 0];

    return p.modems.bases.map((base) => {
      if (base === 0) return 0;
      return Math.max(
        0,
        Math.min(100, base + (Math.random() - 0.5) * p.modems.variance * 2),
      );
    });
  }

  _seedAlerts() {
    const seedData = [
      {
        severity: "warning",
        msg: "Nmplol — Modem 2 signal degraded, LRT failover active",
        age: 120000,
      },
      {
        severity: "critical",
        msg: "Nmplol — Packet loss spike: 4.2% detected",
        age: 80000,
      },
      {
        severity: "info",
        msg: "IShowSpeed — Bitrate adaptation triggered, adjusting to available bandwidth",
        age: 45000,
      },
      {
        severity: "info",
        msg: "HasanAbi — Stream recovered, all modems re-bonded via LRT™",
        age: 20000,
      },
      {
        severity: "warning",
        msg: "IShowSpeed — RTT exceeding 185ms on primary path",
        age: 10000,
      },
    ];

    seedData.forEach((s) => {
      this.alerts.push({
        id: ++this.alertId,
        severity: s.severity,
        msg: s.msg,
        time: new Date(Date.now() - s.age).toISOString(),
      });
    });
  }

  _calculateHealthScore(m) {
    if (!m || m.bitrate === 0) return 0;

    let bitrateScore = Math.min(100, (m.bitrate / 8500) * 100);

    let fpsScore = Math.min(100, (m.fps / 30) * 100);

    let packetScore = Math.max(0, 100 - m.packetLoss * 25);

    let jitterScore = Math.max(0, 100 - (m.jitter / 100) * 100);

    let rttScore = Math.max(0, 100 - (m.rtt / 300) * 100);

    const score =
      bitrateScore * 0.3 +
      fpsScore * 0.2 +
      packetScore * 0.25 +
      jitterScore * 0.15 +
      rttScore * 0.1;
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  _interpolatePosition(route, progress) {
    if (!route || route.length < 2)
      return route ? route[0] : { lat: 0, lng: 0 };

    const totalSegments = route.length - 1;
    const scaledProgress = progress * totalSegments;
    const segmentIndex = Math.min(
      Math.floor(scaledProgress),
      totalSegments - 1,
    );
    const segmentProgress = scaledProgress - segmentIndex;

    const from = route[segmentIndex];
    const to = route[Math.min(segmentIndex + 1, route.length - 1)];

    return {
      lat: from.lat + (to.lat - from.lat) * segmentProgress,
      lng: from.lng + (to.lng - from.lng) * segmentProgress,
    };
  }

  update() {
    this.tick++;

    this.sessions.forEach((session, id) => {
      if (session.status === "offline") return;

      const newPoint = this._generateMetricPoint(session.profile, this.tick);
      session.metricsHistory = [...session.metricsHistory.slice(-80), newPoint];
      session.currentMetrics = newPoint;

      const healthScore = this._calculateHealthScore(newPoint);
      session.healthHistory = [
        ...session.healthHistory.slice(-120),
        { time: this.tick, score: healthScore, timestamp: newPoint.timestamp },
      ];

      session.modemSignals = this._generateModemSignals(session.profile);

      if (session.moving && session.route) {
        session.routeProgress = Math.min(
          1,
          (session.routeProgress || 0) + 0.003 + Math.random() * 0.002,
        );
        session.coords = this._interpolatePosition(
          session.route,
          session.routeProgress,
        );

        if (session.routeProgress >= 1) {
          session.routeProgress = 0;
        }
      }

      const viewerDelta = Math.floor(
        (Math.random() - 0.48) * session.viewers * 0.01,
      );
      session.viewers = Math.max(100, session.viewers + viewerDelta);
    });

    const newAlert = this._maybeGenerateAlert();
    return newAlert;
  }

  _maybeGenerateAlert() {
    if (Math.random() > 0.12) return null;

    const template =
      ALERT_TEMPLATES[Math.floor(Math.random() * ALERT_TEMPLATES.length)];
    const liveCreators = [...this.sessions.values()].filter(
      (s) => s.status !== "offline",
    );
    if (liveCreators.length === 0) return null;

    const weights = liveCreators.map((c) => (c.status === "degraded" ? 3 : 1));
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * totalWeight;
    let creator = liveCreators[0];
    for (let i = 0; i < liveCreators.length; i++) {
      rand -= weights[i];
      if (rand <= 0) {
        creator = liveCreators[i];
        break;
      }
    }

    const alert = {
      id: ++this.alertId,
      severity: template.severity,
      msg: template.msg(creator.name),
      time: new Date().toISOString(),
    };

    this.alerts.unshift(alert);
    this.alerts = this.alerts.slice(0, 100);

    return alert;
  }

  getAllSessions() {
    const sessions = [];
    this.sessions.forEach((session) => {
      const healthScore = session.currentMetrics
        ? this._calculateHealthScore(session.currentMetrics)
        : 0;
      sessions.push({
        id: session.id,
        name: session.name,
        platform: session.platform,
        location: session.location,
        equipment: session.equipment,
        viewers: session.viewers,
        status: session.status,
        profile: session.profile,
        startedAt: session.startedAt,
        encoding: session.encoding,
        resolution: session.resolution,
        currentMetrics: session.currentMetrics,
        modemSignals: session.modemSignals,
        healthScore,
        coords: session.coords,
        moving: session.moving || false,
      });
    });
    return sessions;
  }

  getSession(id) {
    const session = this.sessions.get(id);
    if (!session) return null;
    return {
      ...session,
      metricsHistory: session.metricsHistory,
      healthHistory: session.healthHistory,
      healthScore: session.currentMetrics
        ? this._calculateHealthScore(session.currentMetrics)
        : 0,
    };
  }

  getSessionMetricsHistory(id) {
    const session = this.sessions.get(id);
    if (!session) return [];
    return session.metricsHistory;
  }

  getAlerts(limit = 50) {
    return this.alerts.slice(0, limit);
  }

  addIncident(sessionId, note) {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    const incident = {
      id: ++this.alertId,
      sessionId,
      creator: session.name,
      note,
      time: new Date().toISOString(),
    };

    this.incidents.push(incident);

    const alert = {
      id: ++this.alertId,
      severity: "warning",
      msg: `${session.name} — Incident flagged: "${note}"`,
      time: new Date().toISOString(),
    };
    this.alerts.unshift(alert);

    return { incident, alert };
  }

  getIncidents(sessionId = null) {
    if (sessionId) {
      return this.incidents.filter((i) => i.sessionId === sessionId);
    }
    return this.incidents;
  }

  getRealTimeSnapshot() {
    const sessions = [];
    this.sessions.forEach((session) => {
      if (session.status === "offline") return;
      const healthScore = session.currentMetrics
        ? this._calculateHealthScore(session.currentMetrics)
        : 0;
      sessions.push({
        id: session.id,
        currentMetrics: session.currentMetrics,
        modemSignals: session.modemSignals,
        viewers: session.viewers,
        status: session.status,
        healthScore,
        coords: session.coords,
        latestHealth: session.healthHistory.length
          ? session.healthHistory[session.healthHistory.length - 1]
          : null,
      });
    });
    return sessions;
  }
}

module.exports = StreamSimulator;

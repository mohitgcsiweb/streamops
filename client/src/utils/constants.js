
export const COLORS = {
  bg: "#060a13",
  surface: "#0c1220",
  surfaceLight: "#111a2e",
  border: "#1a2540",
  borderLight: "#243352",
  text: "#e2e8f0",
  textMuted: "#64748b",
  textDim: "#475569",
  cyan: "#00d4ff",
  cyanDim: "rgba(0,212,255,0.15)",
  green: "#00ff88",
  greenDim: "rgba(0,255,136,0.1)",
  amber: "#ffaa00",
  amberDim: "rgba(255,170,0,0.1)",
  red: "#ff3366",
  redDim: "rgba(255,51,102,0.1)",
  purple: "#a855f7",
};

export const MODEM_CARRIERS = ["T-Mobile 5G", "Verizon LTE", "AT&T 5G", "Wi-Fi 6"];

export function formatTime(dateStr) {
  const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function formatDuration(startedAt) {
  if (!startedAt) return "—";
  const ms = Date.now() - new Date(startedAt).getTime();
  const hours = Math.floor(ms / 3600000);
  const mins = Math.floor((ms % 3600000) / 60000);
  return `${hours}h ${mins}m`;
}

export function getStatusColor(status) {
  return { live: COLORS.green, degraded: COLORS.amber, offline: COLORS.textDim }[status] || COLORS.textDim;
}

export function getMetricColor(metric, value) {
  const thresholds = {
    bitrate: { warn: 5000, critical: 3000 },
    fps: { warn: 28, critical: 25 },
    packetLoss: { warn: 1, critical: 2 },
    jitter: { warn: 50, critical: 80 },
    rtt: { warn: 150, critical: 250 },
  };
  const t = thresholds[metric];
  if (!t) return COLORS.text;
  if (metric === "packetLoss" || metric === "jitter" || metric === "rtt") {
    if (value > t.critical) return COLORS.red;
    if (value > t.warn) return COLORS.amber;
  } else {
    if (value < t.critical) return COLORS.red;
    if (value < t.warn) return COLORS.amber;
  }
  return COLORS.text;
}

export function getHealthScoreColor(score) {
  if (score >= 80) return COLORS.green;
  if (score >= 60) return COLORS.cyan;
  if (score >= 40) return COLORS.amber;
  return COLORS.red;
}

export function getHealthLabel(score) {
  if (score >= 80) return "EXCELLENT";
  if (score >= 60) return "GOOD";
  if (score >= 40) return "FAIR";
  if (score >= 20) return "POOR";
  return "CRITICAL";
}

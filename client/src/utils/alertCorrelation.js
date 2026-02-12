const CATEGORY_PATTERNS = [
  {
    category: "network",
    checks: [
      { re: /packet\s*loss/i, key: "packet_loss_spike", signature: "network:packet_loss" },
      { re: /\bjitter\b/i, key: "jitter_spike", signature: "network:jitter" },
      { re: /\brtt\b|latency/i, key: "rtt_spike", signature: "network:rtt" },
    ],
  },
  {
    category: "encoder",
    checks: [
      { re: /frame\s*drops?/i, key: "frame_drops", signature: "encoder:frame_drops" },
      { re: /\bfps\b|frame\s*rate/i, key: "fps_drop", signature: "encoder:fps" },
    ],
  },
  {
    category: "audio",
    checks: [{ re: /a\/v\s*sync/i, key: "av_sync_issue", signature: "audio:av_sync" }],
  },
  {
    category: "bonding",
    checks: [
      { re: /modem/i, key: "modem_issue", signature: "bonding:modem" },
      { re: /\bbond(ing)?\b/i, key: "bonding_issue", signature: "bonding:bonding" },
      { re: /failover/i, key: "failover_event", signature: "bonding:failover" },
    ],
  },
];

function normalizeKey(value) {
  return (
    String(value || "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "") || "unknown"
  );
}

function extractSource(msg) {
  const text = String(msg || "");
  const separator = /\s(?:-|\u2014)\s/;
  if (!separator.test(text)) return "System";
  return text.split(separator)[0].trim() || "System";
}

function incidentTitle(category, source) {
  if (category === "network") return `Network degradation - ${source}`;
  if (category === "encoder") return `Encoder instability - ${source}`;
  if (category === "audio") return `A/V sync issue - ${source}`;
  if (category === "bonding") return `Bonding / modem issue - ${source}`;
  if (category === "info") return `Operational info - ${source}`;
  return `Operational issue - ${source}`;
}

function getIncidentSeverity(alerts) {
  if (alerts.some((a) => a.severity === "critical")) return "critical";
  if (alerts.some((a) => a.severity === "warning")) return "warning";
  return "info";
}

function pruneDedup(dedup, now, dedupWindowMs) {
  const next = {};
  Object.entries(dedup || {}).forEach(([key, ts]) => {
    if (now - ts <= dedupWindowMs * 2) next[key] = ts;
  });
  return next;
}

export function classifyAlert(alertMsg, severity = "info") {
  const msg = String(alertMsg || "");
  const source = extractSource(msg);

  for (const group of CATEGORY_PATTERNS) {
    for (const rule of group.checks) {
      if (rule.re.test(msg)) {
        return {
          key: normalizeKey(rule.key),
          category: group.category,
          signature: rule.signature,
          source,
        };
      }
    }
  }

  if (severity === "info") {
    return {
      key: "informational_event",
      category: "info",
      signature: "info:general",
      source,
    };
  }

  return {
    key: normalizeKey(msg),
    category: "unknown",
    signature: "unknown:general",
    source,
  };
}

export function correlateAlerts(prevState, newAlert, options = {}) {
  if (!newAlert) return prevState || { incidents: [], dedup: {}, suppressedCount: 0 };

  const dedupWindowMs = options.dedupWindowMs ?? 25000;
  const corrWindowMs = options.corrWindowMs ?? 90000;
  const maxIncidents = options.maxIncidents ?? 50;
  const maxAlertsPerIncident = options.maxAlertsPerIncident ?? 25;

  const parsedTime =
    typeof newAlert.time === "number" ? newAlert.time : Date.parse(newAlert.time || "");
  const now = Number.isFinite(parsedTime) ? parsedTime : Date.now();
  const state = prevState || { incidents: [], dedup: {}, suppressedCount: 0 };
  const dedup = pruneDedup(state.dedup || {}, now, dedupWindowMs);

  const parsed = classifyAlert(newAlert.msg, newAlert.severity);
  const source = parsed.source || "System";
  const category = newAlert.severity === "info" ? "info" : parsed.category;
  const dedupKey = `${source}:${parsed.key}:${newAlert.severity || "info"}`.toLowerCase();
  const lastSeen = dedup[dedupKey];

  dedup[dedupKey] = now;
  if (lastSeen && now - lastSeen <= dedupWindowMs) {
    return {
      ...state,
      dedup,
      suppressedCount: (state.suppressedCount || 0) + 1,
    };
  }

  const alertWithMeta = {
    ...newAlert,
    source,
    category,
    signature: parsed.signature,
  };

  const incidents = [...(state.incidents || [])];
  const existingIndex = incidents.findIndex(
    (incident) =>
      incident.source === source &&
      incident.category === category &&
      incident.status !== "resolved" &&
      now - incident.updatedAt <= corrWindowMs
  );

  if (existingIndex >= 0) {
    const existing = incidents[existingIndex];
    const nextAlerts = [...(existing.alerts || []), alertWithMeta].slice(-maxAlertsPerIncident);
    incidents[existingIndex] = {
      ...existing,
      alerts: nextAlerts,
      count: (existing.count || 0) + 1,
      updatedAt: now,
      severity: getIncidentSeverity(nextAlerts),
    };
  } else {
    incidents.unshift({
      id: `inc_${now}_${Math.random().toString(36).slice(2, 8)}`,
      title: incidentTitle(category, source),
      source,
      category,
      severity: newAlert.severity || "info",
      status: "active",
      createdAt: now,
      updatedAt: now,
      count: 1,
      alerts: [alertWithMeta],
    });
  }

  return {
    ...state,
    incidents: incidents.slice(0, maxIncidents),
    dedup,
    suppressedCount: state.suppressedCount || 0,
  };
}

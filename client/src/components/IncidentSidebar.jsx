import { useMemo, useState } from "react";
import { COLORS } from "../utils/constants";

const SEVERITY_CONFIG = {
  critical: { bg: COLORS.redDim, border: COLORS.red, label: "CRITICAL", color: COLORS.red },
  warning: { bg: COLORS.amberDim, border: COLORS.amber, label: "WARNING", color: COLORS.amber },
  info: { bg: COLORS.cyanDim, border: COLORS.cyan, label: "INFO", color: COLORS.cyan },
};

const STATUS_CONFIG = {
  active: { bg: COLORS.redDim, color: COLORS.red, label: "ACTIVE" },
  acked: { bg: COLORS.amberDim, color: COLORS.amber, label: "ACKED" },
  resolved: { bg: COLORS.greenDim, color: COLORS.green, label: "RESOLVED" },
};

function timeAgo(ts) {
  const parsed = typeof ts === "number" ? ts : Date.parse(ts || "");
  const value = Number.isFinite(parsed) ? parsed : Date.now();
  const diff = Math.max(0, Date.now() - value);
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  return `${hr}h ago`;
}

function sortIncidents(incidents) {
  const rank = (incident) => {
    if (incident.status === "active" && incident.severity === "critical") return 0;
    if (incident.status === "active" && incident.severity === "warning") return 1;
    if (incident.status === "active" && incident.severity === "info") return 2;
    if (incident.status === "acked") return 3;
    return 4;
  };

  return [...incidents].sort((a, b) => {
    const prio = rank(a) - rank(b);
    if (prio !== 0) return prio;
    return b.updatedAt - a.updatedAt;
  });
}

export default function IncidentSidebar({ incidents, suppressedCount, onAcknowledge, onResolve }) {
  const [expanded, setExpanded] = useState({});

  const ordered = useMemo(() => sortIncidents(incidents || []), [incidents]);
  const activeCount = ordered.filter((i) => i.status === "active").length;
  const criticalActiveCount = ordered.filter(
    (i) => i.status === "active" && i.severity === "critical"
  ).length;

  return (
    <div
      style={{
        width: 340,
        borderLeft: `1px solid ${COLORS.border}`,
        background: COLORS.surface,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "16px 18px",
          borderBottom: `1px solid ${COLORS.border}`,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 14, fontWeight: 700 }}>Incidents</span>
          <span
            className="mono"
            style={{
              fontSize: 10,
              padding: "3px 8px",
              borderRadius: 6,
              background: criticalActiveCount > 0 ? COLORS.redDim : COLORS.greenDim,
              color: criticalActiveCount > 0 ? COLORS.red : COLORS.green,
              fontWeight: 600,
            }}
          >
            {criticalActiveCount} CRITICAL
          </span>
        </div>
        <div className="mono" style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: COLORS.textMuted }}>
          <span>{activeCount} ACTIVE</span>
          <span>Suppressed alerts: {suppressedCount || 0}</span>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflow: "auto",
          padding: 12,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {ordered.map((incident) => {
          const sev = SEVERITY_CONFIG[incident.severity] || SEVERITY_CONFIG.info;
          const status = STATUS_CONFIG[incident.status] || STATUS_CONFIG.active;
          const isExpanded = !!expanded[incident.id];
          const recentAlerts = (incident.alerts || []).slice(-5).reverse();

          return (
            <div
              key={incident.id}
              className="alert-item animate-slide"
              style={{ background: sev.bg, borderColor: sev.border }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
                <span className="mono" style={{ fontSize: 9, fontWeight: 700, color: sev.color }}>
                  {sev.label}
                </span>
                <span className="mono" style={{ fontSize: 9, color: COLORS.textMuted }}>
                  {timeAgo(incident.createdAt)}
                </span>
              </div>

              <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.text, marginBottom: 6 }}>
                {incident.title}
              </div>

              <div className="mono" style={{ fontSize: 10, color: COLORS.textMuted, marginBottom: 8 }}>
                {incident.count} alerts
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <span
                  className="mono"
                  style={{
                    fontSize: 9,
                    padding: "2px 7px",
                    borderRadius: 999,
                    background: status.bg,
                    color: status.color,
                    fontWeight: 700,
                  }}
                >
                  {status.label}
                </span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    className="btn-ghost"
                    style={{ padding: "4px 8px", fontSize: 11 }}
                    onClick={() => onAcknowledge(incident.id)}
                    disabled={incident.status !== "active"}
                  >
                    Ack
                  </button>
                  <button
                    className="btn-ghost"
                    style={{ padding: "4px 8px", fontSize: 11 }}
                    onClick={() => onResolve(incident.id)}
                    disabled={incident.status === "resolved"}
                  >
                    Resolve
                  </button>
                  <button
                    className="btn-ghost"
                    style={{ padding: "4px 8px", fontSize: 11 }}
                    onClick={() =>
                      setExpanded((prev) => ({ ...prev, [incident.id]: !prev[incident.id] }))
                    }
                  >
                    {isExpanded ? "Hide" : "Details"}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div style={{ marginTop: 8, borderTop: `1px solid ${COLORS.border}`, paddingTop: 8, display: "grid", gap: 6 }}>
                  {recentAlerts.map((alert) => (
                    <div key={alert.id} style={{ fontSize: 11, color: COLORS.textMuted, lineHeight: 1.35 }}>
                      {alert.msg}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {ordered.length === 0 && (
          <div style={{ textAlign: "center", padding: 30, color: COLORS.textMuted, fontSize: 12 }}>
            No incidents yet
          </div>
        )}
      </div>
    </div>
  );
}

import StatusDot from "./StatusDot";
import { HealthScoreMini } from "./HealthScore";
import { MiniChart } from "./Charts";
import { COLORS, getStatusColor, getMetricColor, formatDuration } from "../utils/constants";

export default function SessionCard({ session, metricsHistory, onClick }) {
  const m = session.currentMetrics;
  const accentColor = getStatusColor(session.status);
  const isOffline = session.status === "offline";

  return (
    <div
      className="session-card"
      style={{
        "--accent": accentColor,
        opacity: isOffline ? 0.5 : 1,
        cursor: isOffline ? "default" : "pointer",
      }}
      onClick={() => !isOffline && onClick(session.id)}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>{session.name}</span>
            <StatusDot status={session.status} />
          </div>
          <div style={{ display: "flex", gap: 12, fontSize: 11, color: COLORS.textMuted }}>
            <span>{session.platform}</span>
            <span style={{ color: COLORS.textDim }}>•</span>
            <span>{session.location}</span>
          </div>
        </div>
        {!isOffline && (
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {session.healthScore !== undefined && (
              <HealthScoreMini score={session.healthScore} />
            )}
            <div style={{ textAlign: "right" }}>
              <div className="mono" style={{ fontSize: 11, color: COLORS.textMuted }}>VIEWERS</div>
              <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: COLORS.cyan }}>
                {session.viewers > 1000 ? `${(session.viewers / 1000).toFixed(1)}K` : session.viewers}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Equipment + Duration */}
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: COLORS.textMuted, marginBottom: 12 }}>
        <span className="mono" style={{ color: COLORS.textDim }}>{session.equipment}</span>
        {session.startedAt && (
          <span className="mono" style={{ color: COLORS.textDim }}>
            {formatDuration(session.startedAt)}
          </span>
        )}
      </div>

      {/* Metrics */}
      {m && !isOffline && (
        <>
          <div style={{ display: "flex", gap: 16, marginBottom: 10 }}>
            <MetricMini label="BITRATE" value={`${(m.bitrate / 1000).toFixed(1)} Mbps`} color={getMetricColor("bitrate", m.bitrate)} />
            <MetricMini label="FPS" value={m.fps.toFixed(1)} color={getMetricColor("fps", m.fps)} />
            <MetricMini label="PKT LOSS" value={`${m.packetLoss.toFixed(1)}%`} color={getMetricColor("packetLoss", m.packetLoss)} />
          </div>
          <div style={{ borderRadius: 8, overflow: "hidden", marginLeft: -4, marginRight: -4 }}>
            <MiniChart data={metricsHistory || []} dataKey="bitrate" color={accentColor} />
          </div>
        </>
      )}

      {isOffline && (
        <div style={{ padding: "16px 0", textAlign: "center", color: COLORS.textDim, fontSize: 12 }}>
          Stream ended • Last live 2h ago
        </div>
      )}
    </div>
  );
}

function MetricMini({ label, value, color }) {
  return (
    <div>
      <span className="mono" style={{ fontSize: 10, color: COLORS.textMuted }}>{label}</span>
      <div className="mono" style={{ fontSize: 14, fontWeight: 600, color }}>{value}</div>
    </div>
  );
}

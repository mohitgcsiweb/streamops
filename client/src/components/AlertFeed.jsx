import { COLORS, formatTime } from "../utils/constants";

const SEVERITY_CONFIG = {
  critical: { bg: COLORS.redDim, border: COLORS.red, label: "CRITICAL", color: COLORS.red },
  warning: { bg: COLORS.amberDim, border: COLORS.amber, label: "WARNING", color: COLORS.amber },
  info: { bg: COLORS.cyanDim, border: COLORS.cyan, label: "INFO", color: COLORS.cyan },
};

export default function AlertFeed({ alerts }) {
  const criticalCount = alerts.filter((a) => a.severity === "critical").length;

  return (
    <div
      style={{
        width: 320,
        borderLeft: `1px solid ${COLORS.border}`,
        background: COLORS.surface,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "16px 18px",
          borderBottom: `1px solid ${COLORS.border}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 700 }}>Alert Feed</span>
        <span
          className="mono"
          style={{
            fontSize: 10,
            padding: "3px 8px",
            borderRadius: 6,
            background: criticalCount > 0 ? COLORS.redDim : COLORS.greenDim,
            color: criticalCount > 0 ? COLORS.red : COLORS.green,
            fontWeight: 600,
          }}
        >
          {criticalCount} CRITICAL
        </span>
      </div>

      {/* Alert list */}
      <div
        style={{
          flex: 1,
          overflow: "auto",
          padding: 12,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        {alerts.slice(0, 40).map((a) => {
          const config = SEVERITY_CONFIG[a.severity] || SEVERITY_CONFIG.info;
          return (
            <div
              key={a.id}
              className="alert-item animate-slide"
              style={{ background: config.bg, borderColor: config.border }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                <span
                  className="mono"
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    color: config.color,
                    letterSpacing: "0.05em",
                  }}
                >
                  {config.label}
                </span>
                <span className="mono" style={{ fontSize: 9, color: COLORS.textMuted }}>
                  {formatTime(a.time)}
                </span>
              </div>
              <div style={{ color: COLORS.text, fontSize: 12, lineHeight: 1.4 }}>{a.msg}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { COLORS } from "../utils/constants";

export default function Header({ sessions, connected }) {
  const liveCount = sessions.filter((s) => s.status === "live").length;
  const degradedCount = sessions.filter((s) => s.status === "degraded").length;
  const totalViewers = sessions
    .filter((s) => s.status !== "offline")
    .reduce((a, c) => a + (c.viewers || 0), 0);

  return (
    <header
      style={{
        background: `linear-gradient(180deg, ${COLORS.surface} 0%, ${COLORS.bg} 100%)`,
        borderBottom: `1px solid ${COLORS.border}`,
        padding: "14px 28px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        position: "sticky",
        top: 0,
        zIndex: 100,
        backdropFilter: "blur(12px)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: `linear-gradient(135deg, ${COLORS.cyan}, ${COLORS.purple})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
            fontWeight: 700,
          }}
        >
          ◉
        </div>
        <div>
          <span style={{ fontWeight: 700, fontSize: 16, letterSpacing: "-0.02em" }}>
            StreamOps
          </span>
          <span style={{ color: COLORS.textMuted, fontSize: 12, marginLeft: 8, fontWeight: 500 }}>
            by UnlimitedIRL
          </span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <StatBlock label="SESSIONS LIVE" value={liveCount} color={COLORS.green} />
          <Divider />
          <StatBlock
            label="DEGRADED"
            value={degradedCount}
            color={degradedCount > 0 ? COLORS.amber : COLORS.textDim}
          />
          <Divider />
          <StatBlock
            label="TOTAL VIEWERS"
            value={totalViewers > 1000 ? `${(totalViewers / 1000).toFixed(1)}K` : totalViewers}
            color={COLORS.text}
          />
        </div>

        <div
          style={{
            padding: "6px 14px",
            borderRadius: 8,
            background: connected ? COLORS.greenDim : COLORS.redDim,
            border: `1px solid ${connected ? COLORS.green : COLORS.red}33`,
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: connected ? COLORS.green : COLORS.red,
              animation: connected ? "pulseGlow 2s infinite" : "none",
            }}
          />
          <span
            className="mono"
            style={{
              fontSize: 11,
              color: connected ? COLORS.green : COLORS.red,
              fontWeight: 600,
            }}
          >
            {connected ? "SYSTEM OPERATIONAL" : "CONNECTING..."}
          </span>
        </div>
      </div>
    </header>
  );
}

function StatBlock({ label, value, color }) {
  return (
    <div style={{ textAlign: "right" }}>
      <span className="mono" style={{ fontSize: 11, color: COLORS.textMuted }}>
        {label}
      </span>
      <div className="mono" style={{ fontSize: 18, fontWeight: 700, color }}>
        {value}
      </div>
    </div>
  );
}

function Divider() {
  return <div style={{ width: 1, height: 28, background: COLORS.border }} />;
}

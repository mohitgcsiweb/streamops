import { COLORS, MODEM_CARRIERS } from "../utils/constants";

export default function ModemPanel({ modemSignals }) {
  const signals = modemSignals || [0, 0, 0, 0];
  const activeCount = signals.filter((s) => s > 0).length;
  const aggregate = signals.reduce((a, s) => a + s * 0.12, 0);

  return (
    <div
      style={{
        background: COLORS.surface,
        border: `1px solid ${COLORS.border}`,
        borderRadius: 14,
        padding: 24,
      }}
    >
      <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>
        Bonded Connection Status
      </h3>

      {/* Signal bars */}
      <div style={{ display: "flex", justifyContent: "center", gap: 32, marginBottom: 24 }}>
        {signals.map((s, i) => {
          const color = s > 70 ? COLORS.green : s > 40 ? COLORS.amber : s > 0 ? COLORS.red : COLORS.textDim;
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 36 }}>
                {[0.25, 0.5, 0.75, 1].map((h, j) => (
                  <div
                    key={j}
                    style={{
                      width: 6,
                      borderRadius: 2,
                      height: `${h * 36}px`,
                      background: s / 100 >= h ? color : `${COLORS.textDim}33`,
                      transition: "height 0.5s ease, background 0.5s ease",
                    }}
                  />
                ))}
              </div>
              <span className="mono" style={{ fontSize: 10, color: COLORS.textMuted, whiteSpace: "nowrap" }}>
                {MODEM_CARRIERS[i]}
              </span>
              <span className="mono" style={{ fontSize: 11, color, fontWeight: 600 }}>
                {s > 0 ? `${s.toFixed(0)}%` : "OFF"}
              </span>
            </div>
          );
        })}
      </div>

      {/* Modem detail cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        {signals.map((s, i) => {
          const color = s > 70 ? COLORS.green : s > 40 ? COLORS.amber : s > 0 ? COLORS.red : COLORS.textDim;
          const label = s > 70 ? "EXCELLENT" : s > 40 ? "FAIR" : s > 0 ? "POOR" : "DISCONNECTED";
          return (
            <div key={i} className="metric-card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 11, color: COLORS.textMuted, marginBottom: 8 }}>
                {MODEM_CARRIERS[i]}
              </div>
              <div className="mono" style={{ fontSize: 28, fontWeight: 700, color }}>
                {s > 0 ? `${s.toFixed(0)}%` : "OFF"}
              </div>
              <div className="mono" style={{ fontSize: 10, color: COLORS.textMuted, marginTop: 4 }}>
                {label}
              </div>
            </div>
          );
        })}
      </div>

      {/* LRT Protocol info */}
      <div
        style={{
          marginTop: 20,
          padding: 14,
          borderRadius: 10,
          background: COLORS.cyanDim,
          border: `1px solid ${COLORS.cyan}22`,
          fontSize: 12,
          color: COLORS.textMuted,
          lineHeight: 1.6,
        }}
      >
        <span style={{ color: COLORS.cyan, fontWeight: 600 }}>LRT™ Bonding Protocol</span> — Combining{" "}
        {activeCount} active connections. Aggregate throughput:{" "}
        <span className="mono" style={{ color: COLORS.text }}>
          {aggregate.toFixed(1)} Mbps
        </span>
      </div>
    </div>
  );
}

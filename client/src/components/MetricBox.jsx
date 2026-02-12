import { COLORS } from "../utils/constants";

export default function MetricBox({ label, value, unit, color, warn }) {
  return (
    <div
      className="metric-card"
      style={warn ? { borderColor: color + "44" } : {}}
    >
      <div style={{ fontSize: 11, color: COLORS.textMuted, marginBottom: 6, fontWeight: 500 }}>
        {label}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
        <span
          className="mono"
          style={{
            fontSize: 26,
            fontWeight: 700,
            color: warn ? color : COLORS.text,
            lineHeight: 1,
          }}
        >
          {value}
        </span>
        <span className="mono" style={{ fontSize: 11, color: COLORS.textMuted }}>
          {unit}
        </span>
      </div>
    </div>
  );
}

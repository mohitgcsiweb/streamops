import { getStatusColor } from "../utils/constants";

export default function StatusDot({ status }) {
  const color = getStatusColor(status);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: color,
          boxShadow: status === "live" ? `0 0 8px ${color}` : "none",
          animation: status === "live" ? "pulseGlow 2s ease-in-out infinite" : "none",
        }}
      />
      <span
        className="mono"
        style={{
          fontSize: 11,
          fontWeight: 600,
          color,
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}
      >
        {status}
      </span>
    </span>
  );
}

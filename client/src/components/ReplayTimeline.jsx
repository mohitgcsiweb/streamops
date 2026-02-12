import { useState, useRef, useCallback } from "react";
import { COLORS, getHealthScoreColor, formatTime } from "../utils/constants";

export default function ReplayTimeline({ healthHistory, metricsHistory }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const barRef = useRef(null);

  const history = healthHistory || [];
  const metrics = metricsHistory || [];

  const handleMouseMove = useCallback(
    (e) => {
      if (!barRef.current || history.length === 0) return;
      const rect = barRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const pct = x / rect.width;
      const index = Math.min(Math.floor(pct * history.length), history.length - 1);
      setHoveredIndex(Math.max(0, index));
      setTooltipPos({ x: e.clientX - rect.left, y: rect.top });
    },
    [history]
  );

  const handleMouseLeave = useCallback(() => {
    setHoveredIndex(null);
  }, []);

  if (history.length < 2) return null;

  const hoveredHealth = hoveredIndex !== null ? history[hoveredIndex] : null;
  const hoveredMetric = hoveredIndex !== null && metrics[hoveredIndex] ? metrics[hoveredIndex] : null;

  // Build color segments
  const segmentWidth = 100 / history.length;

  return (
    <div
      style={{
        background: COLORS.surface,
        border: `1px solid ${COLORS.border}`,
        borderRadius: 12,
        padding: "16px 20px",
        marginBottom: 20,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Stream Health Timeline</span>
          <span style={{ fontSize: 11, color: COLORS.textMuted, marginLeft: 10 }}>
            Hover to inspect metrics at any point
          </span>
        </div>
        <div style={{ display: "flex", gap: 12, fontSize: 10 }}>
          <LegendItem color={COLORS.green} label="Excellent (80+)" />
          <LegendItem color={COLORS.cyan} label="Good (60-79)" />
          <LegendItem color={COLORS.amber} label="Fair (40-59)" />
          <LegendItem color={COLORS.red} label="Critical (<40)" />
        </div>
      </div>

      {/* Timeline Bar */}
      <div style={{ position: "relative" }}>
        <div
          ref={barRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{
            height: 32,
            borderRadius: 6,
            overflow: "hidden",
            display: "flex",
            cursor: "crosshair",
            border: `1px solid ${COLORS.border}`,
          }}
        >
          {history.map((h, i) => {
            const color = getHealthScoreColor(h.score);
            const isHovered = hoveredIndex === i;
            return (
              <div
                key={i}
                style={{
                  flex: `0 0 ${segmentWidth}%`,
                  background: color,
                  opacity: hoveredIndex !== null ? (isHovered ? 1 : 0.5) : 0.8,
                  transition: "opacity 0.1s ease",
                  borderRight: i < history.length - 1 ? `0.5px solid ${COLORS.bg}22` : "none",
                }}
              />
            );
          })}
        </div>

        {/* Hover indicator line */}
        {hoveredIndex !== null && (
          <div
            style={{
              position: "absolute",
              left: `${(hoveredIndex / history.length) * 100}%`,
              top: -4,
              bottom: -4,
              width: 2,
              background: COLORS.text,
              borderRadius: 1,
              pointerEvents: "none",
              boxShadow: `0 0 6px ${COLORS.text}66`,
            }}
          />
        )}

        {/* Tooltip */}
        {hoveredHealth && (
          <div
            className="animate-fade"
            style={{
              position: "absolute",
              left: Math.min(Math.max(tooltipPos.x, 120), (barRef.current?.offsetWidth || 500) - 120),
              bottom: 42,
              transform: "translateX(-50%)",
              background: COLORS.surfaceLight,
              border: `1px solid ${COLORS.borderLight}`,
              borderRadius: 10,
              padding: "12px 16px",
              pointerEvents: "none",
              zIndex: 10,
              minWidth: 220,
              boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span
                className="mono"
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: getHealthScoreColor(hoveredHealth.score),
                }}
              >
                {hoveredHealth.score}
              </span>
              <span className="mono" style={{ fontSize: 10, color: COLORS.textMuted }}>
                {hoveredHealth.timestamp ? formatTime(hoveredHealth.timestamp) : `t=${hoveredHealth.time}`}
              </span>
            </div>

            {hoveredMetric && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px" }}>
                <TooltipRow label="Bitrate" value={`${(hoveredMetric.bitrate / 1000).toFixed(1)} Mbps`} />
                <TooltipRow label="FPS" value={hoveredMetric.fps.toFixed(1)} />
                <TooltipRow label="Pkt Loss" value={`${hoveredMetric.packetLoss.toFixed(2)}%`} />
                <TooltipRow label="Jitter" value={`${hoveredMetric.jitter.toFixed(0)} ms`} />
                <TooltipRow label="RTT" value={`${hoveredMetric.rtt.toFixed(0)} ms`} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Time labels */}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
        <span className="mono" style={{ fontSize: 9, color: COLORS.textDim }}>
          {history[0]?.timestamp ? formatTime(history[0].timestamp) : "Start"}
        </span>
        <span className="mono" style={{ fontSize: 9, color: COLORS.textDim }}>
          {history[history.length - 1]?.timestamp ? formatTime(history[history.length - 1].timestamp) : "Now"}
        </span>
      </div>
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: COLORS.textMuted }}>
      <span style={{ width: 8, height: 8, borderRadius: 2, background: color, display: "inline-block" }} />
      {label}
    </span>
  );
}

function TooltipRow({ label, value }) {
  return (
    <div>
      <span style={{ fontSize: 9, color: COLORS.textMuted }}>{label}</span>
      <div className="mono" style={{ fontSize: 11, fontWeight: 600, color: COLORS.text }}>{value}</div>
    </div>
  );
}

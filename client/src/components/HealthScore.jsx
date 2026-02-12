import { useEffect, useRef } from "react";
import { COLORS, getHealthScoreColor, getHealthLabel } from "../utils/constants";

export default function HealthScore({ score, size = 72, strokeWidth = 5, showLabel = true }) {
  const prevScoreRef = useRef(score);
  const animRef = useRef(score);
  const rafRef = useRef(null);
  const svgRef = useRef(null);

  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  const color = getHealthScoreColor(score);
  const label = getHealthLabel(score);

  // Animate score changes
  useEffect(() => {
    const start = animRef.current;
    const end = score;
    const duration = 600;
    let startTime = null;

    const animate = (time) => {
      if (!startTime) startTime = time;
      const progress = Math.min((time - startTime) / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      animRef.current = start + (end - start) * eased;

      if (svgRef.current) {
        const circle = svgRef.current.querySelector(".health-progress");
        const text = svgRef.current.querySelector(".health-value");
        if (circle) {
          const offset = circumference - (animRef.current / 100) * circumference;
          circle.setAttribute("stroke-dashoffset", offset);
        }
        if (text) {
          text.textContent = Math.round(animRef.current);
        }
      }

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [score, circumference]);

  const offset = circumference - (score / 100) * circumference;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg
        ref={svgRef}
        width={size}
        height={size}
        style={{ transform: "rotate(-90deg)", filter: `drop-shadow(0 0 8px ${color}33)` }}
      >
        {/* Background track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={COLORS.border}
          strokeWidth={strokeWidth}
        />
        {/* Progress arc */}
        <circle
          className="health-progress"
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke 0.5s ease" }}
        />
        {/* Center text */}
        <text
          className="health-value"
          x={center}
          y={center}
          textAnchor="middle"
          dominantBaseline="central"
          fill={color}
          fontSize={size * 0.28}
          fontFamily="'JetBrains Mono', monospace"
          fontWeight="700"
          style={{ transform: "rotate(90deg)", transformOrigin: "center" }}
        >
          {Math.round(score)}
        </text>
      </svg>
      {showLabel && (
        <span
          className="mono"
          style={{
            fontSize: 9,
            fontWeight: 600,
            color,
            letterSpacing: "0.08em",
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

// Compact version for session cards
export function HealthScoreMini({ score }) {
  const color = getHealthScoreColor(score);
  const radius = 16;
  const strokeWidth = 3;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const size = (radius + strokeWidth) * 2;

  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={COLORS.border}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.5s ease, stroke 0.5s ease" }}
        />
      </svg>
      <span
        className="mono"
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          fontSize: 10,
          fontWeight: 700,
          color,
        }}
      >
        {Math.round(score)}
      </span>
    </div>
  );
}

import { COLORS } from "../utils/constants";

const severityLabel = {
  healthy: "HEALTHY",
  watch: "WATCH",
  critical: "CRITICAL",
};

function severityColor(severity) {
  if (severity === "critical") return COLORS.red;
  if (severity === "watch") return COLORS.amber;
  return COLORS.green;
}

export default function DiagnosisCard({ diagnosis, onFlagWithDiagnosis }) {
  const accent = severityColor(diagnosis.severity);

  return (
    <div
      style={{
        background: COLORS.surface,
        border: `1px solid ${COLORS.border}`,
        borderLeft: `4px solid ${accent}`,
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
        <div>
          <div
            className="mono"
            style={{
              display: "inline-block",
              fontSize: 11,
              fontWeight: 700,
              color: accent,
              border: `1px solid ${accent}`,
              borderRadius: 999,
              padding: "2px 8px",
              marginBottom: 8,
            }}
          >
            {severityLabel[diagnosis.severity] || "WATCH"}
          </div>
          <h3 style={{ fontSize: 16, marginBottom: 4 }}>{diagnosis.title}</h3>
          <p style={{ fontSize: 13, color: COLORS.textMuted, margin: 0 }}>{diagnosis.likelyCause}</p>
        </div>
        <div className="mono" style={{ fontSize: 12, color: COLORS.textMuted, whiteSpace: "nowrap" }}>
          Confidence: {diagnosis.confidence}%
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div>
          <h4 className="mono" style={{ fontSize: 11, color: COLORS.textMuted, marginBottom: 8 }}>
            EVIDENCE
          </h4>
          <ul style={{ margin: 0, paddingLeft: 18, color: COLORS.text, fontSize: 13, lineHeight: 1.5 }}>
            {diagnosis.evidence.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mono" style={{ fontSize: 11, color: COLORS.textMuted, marginBottom: 8 }}>
            RECOMMENDED ACTIONS
          </h4>
          <ul style={{ margin: 0, paddingLeft: 18, color: COLORS.text, fontSize: 13, lineHeight: 1.5 }}>
            {diagnosis.recommendedActions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}>
        <button className="btn-ghost" onClick={() => onFlagWithDiagnosis(diagnosis)}>
          Flag Incident w/ Diagnosis
        </button>
      </div>
    </div>
  );
}

import { useState } from "react";
import StatusDot from "./StatusDot";
import HealthScore from "./HealthScore";
import MetricBox from "./MetricBox";
import { DetailChart } from "./Charts";
import ModemPanel from "./ModemPanel";
import ReplayTimeline from "./ReplayTimeline";
import IncidentLog from "./IncidentLog";
import IncidentModal from "./IncidentModal";
import DiagnosisCard from "./DiagnosisCard";
import { COLORS, formatDuration } from "../utils/constants";
import { deriveDiagnosis } from "../utils/diagnosis";

export default function SessionDetail({ session, metricsHistory, healthHistory, onBack }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [showModal, setShowModal] = useState(false);
  const [incidentPrefill, setIncidentPrefill] = useState("");

  const m = session.currentMetrics;
  const history = metricsHistory || [];
  const hHistory = healthHistory || [];
  const diagnosis = m
    ? deriveDiagnosis({
        session,
        latest: m,
        history,
        modemSignals: session.modemSignals || [],
      })
    : null;

  const handleIncidentSubmit = async (sessionId, note) => {
    const res = await fetch("/api/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, note }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
  };

  const openIncidentWithDiagnosis = (diag) => {
    const note = `${diag.title} \u2014 ${diag.likelyCause}\n\nEvidence:\n- ${diag.evidence.join(
      "\n- "
    )}\n\nSuggested actions:\n- ${diag.recommendedActions.join("\n- ")}`;
    setIncidentPrefill(note);
    setShowModal(true);
  };

  const tabs = ["overview", "modems", "incidents"];

  return (
    <div className="animate-fade">
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
        <button className="btn-ghost" onClick={onBack} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {"\u2190 Back"}
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <h2 style={{ fontSize: 22, fontWeight: 700 }}>{session.name}</h2>
            <StatusDot status={session.status} />
            {session.startedAt && (
              <span className="mono" style={{ fontSize: 12, color: COLORS.textMuted }}>
                Uptime: {formatDuration(session.startedAt)}
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 2 }}>
            {session.platform} {"\u2022"} {session.location} {"\u2022"} {session.equipment}
            {session.encoding && ` \u2022 ${session.encoding} ${session.resolution}`}
          </div>
        </div>

        {/* Large Health Score Gauge */}
        {session.healthScore !== undefined && (
          <HealthScore score={session.healthScore} size={76} strokeWidth={5} />
        )}

        <div style={{ display: "flex", gap: 8 }}>
          <button
            className="btn-ghost"
            onClick={() => {
              setIncidentPrefill("");
              setShowModal(true);
            }}
          >
            {"\uD83D\uDEA9 Flag Incident"}
          </button>
          <button className="btn-ghost">{"\uD83D\uDCCB Export Report"}</button>
        </div>
      </div>

      {/* Replay Timeline - always visible */}
      {hHistory.length > 5 && (
        <ReplayTimeline healthHistory={hHistory} metricsHistory={history} />
      )}

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          gap: 4,
          marginBottom: 20,
          background: COLORS.surface,
          padding: 4,
          borderRadius: 10,
          width: "fit-content",
          border: `1px solid ${COLORS.border}`,
        }}
      >
        {tabs.map((tab) => (
          <button
            key={tab}
            className="tab-btn"
            onClick={() => setActiveTab(tab)}
            style={{
              background: activeTab === tab ? COLORS.surfaceLight : "transparent",
              color: activeTab === tab ? COLORS.text : COLORS.textMuted,
              border: activeTab === tab ? `1px solid ${COLORS.borderLight}` : "1px solid transparent",
            }}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && m && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 20 }}>
            <MetricBox
              label="Bitrate"
              value={(m.bitrate / 1000).toFixed(1)}
              unit="Mbps"
              color={COLORS.red}
              warn={m.bitrate < 3000}
            />
            <MetricBox
              label="Frame Rate"
              value={m.fps.toFixed(1)}
              unit="fps"
              color={COLORS.red}
              warn={m.fps < 25}
            />
            <MetricBox
              label="Packet Loss"
              value={m.packetLoss.toFixed(2)}
              unit="%"
              color={COLORS.red}
              warn={m.packetLoss > 2}
            />
            <MetricBox
              label="Jitter"
              value={m.jitter.toFixed(0)}
              unit="ms"
              color={COLORS.amber}
              warn={m.jitter > 50}
            />
            <MetricBox
              label="RTT"
              value={m.rtt.toFixed(0)}
              unit="ms"
              color={COLORS.amber}
              warn={m.rtt > 150}
            />
          </div>

          {diagnosis && (
            <DiagnosisCard
              diagnosis={diagnosis}
              onFlagWithDiagnosis={openIncidentWithDiagnosis}
            />
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
            <DetailChart data={history} dataKey="bitrate" color={COLORS.cyan} label="Bitrate" unit="kbps" />
            <DetailChart data={history} dataKey="fps" color={COLORS.green} label="Frame Rate" unit="fps" />
            <DetailChart data={history} dataKey="packetLoss" color={COLORS.red} label="Packet Loss" unit="%" />
            <DetailChart data={history} dataKey="jitter" color={COLORS.amber} label="Jitter" unit="ms" />
          </div>
        </>
      )}

      {/* Modems Tab */}
      {activeTab === "modems" && <ModemPanel modemSignals={session.modemSignals} />}

      {/* Incidents Tab */}
      {activeTab === "incidents" && (
        <IncidentLog
          sessionId={session.id}
          onOpenModal={() => {
            setIncidentPrefill("");
            setShowModal(true);
          }}
        />
      )}

      {/* Incident Modal */}
      {showModal && (
        <IncidentModal
          session={session}
          initialNote={incidentPrefill}
          onClose={() => setShowModal(false)}
          onSubmit={handleIncidentSubmit}
        />
      )}
    </div>
  );
}

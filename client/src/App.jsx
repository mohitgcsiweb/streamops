import { useState, useCallback } from "react";
import { useSocket } from "./hooks/useSocket";
import Header from "./components/Header";
import SessionCard from "./components/SessionCard";
import SessionDetail from "./components/SessionDetail";
import IncidentSidebar from "./components/IncidentSidebar";
import MapView from "./components/MapView";
import { COLORS } from "./utils/constants";

export default function App() {
  const {
    connected,
    sessions,
    incidentState,
    metricsHistories,
    healthHistories,
    requestSessionDetail,
    acknowledgeIncident,
    resolveIncident,
  } = useSocket();
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [viewMode, setViewMode] = useState("grid"); // "grid" | "map"

  const handleSelectSession = useCallback(
    (id) => {
      setSelectedSessionId(id);
      requestSessionDetail(id);
    },
    [requestSessionDetail]
  );

  const handleBack = useCallback(() => {
    setSelectedSessionId(null);
  }, []);

  const selectedSession = sessions.find((s) => s.id === selectedSessionId);

  return (
    <div className="streamops-root">
      <Header sessions={sessions} connected={connected} />

      <div style={{ display: "flex", minHeight: "calc(100vh - 61px)" }}>
        {/* Main content area */}
        <div style={{ flex: 1, padding: 24, overflow: "auto" }}>
          {!selectedSession ? (
            <>
              {/* View Mode Toggle */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div>
                  <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em" }}>
                    {viewMode === "grid" ? "Active Sessions" : "Live Map"}
                  </h2>
                  <p style={{ fontSize: 13, color: COLORS.textMuted, marginTop: 4 }}>
                    {viewMode === "grid"
                      ? "Monitor all live IRL streams in real-time"
                      : "Real-time creator locations worldwide"}
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: 4,
                    background: COLORS.surface,
                    padding: 4,
                    borderRadius: 10,
                    border: `1px solid ${COLORS.border}`,
                  }}
                >
                  <ViewToggleBtn
                    active={viewMode === "grid"}
                    onClick={() => setViewMode("grid")}
                    icon="⊞"
                    label="Grid"
                  />
                  <ViewToggleBtn
                    active={viewMode === "map"}
                    onClick={() => setViewMode("map")}
                    icon="⊙"
                    label="Map"
                  />
                </div>
              </div>

              {viewMode === "grid" ? (
                // Sessions Grid View
                <div className="animate-fade">
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
                      gap: 16,
                    }}
                  >
                    {sessions.map((session) => (
                      <SessionCard
                        key={session.id}
                        session={session}
                        metricsHistory={metricsHistories[session.id]}
                        onClick={handleSelectSession}
                      />
                    ))}
                  </div>

                  {sessions.length === 0 && (
                    <div style={{ textAlign: "center", padding: 60, color: COLORS.textMuted, fontSize: 14 }}>
                      {connected ? "No active sessions" : "Connecting to StreamOps server..."}
                    </div>
                  )}
                </div>
              ) : (
                // Map View
                <MapView sessions={sessions} onSelectSession={handleSelectSession} />
              )}
            </>
          ) : (
            // Session Detail View
            <SessionDetail
              session={selectedSession}
              metricsHistory={metricsHistories[selectedSession.id]}
              healthHistory={healthHistories[selectedSession.id]}
              onBack={handleBack}
            />
          )}
        </div>

        {/* Incident Sidebar */}
        <IncidentSidebar
          incidents={incidentState.incidents}
          suppressedCount={incidentState.suppressedCount}
          onAcknowledge={acknowledgeIncident}
          onResolve={resolveIncident}
        />
      </div>
    </div>
  );
}

function ViewToggleBtn({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "7px 16px",
        borderRadius: 8,
        fontSize: 13,
        fontWeight: 500,
        cursor: "pointer",
        border: active ? `1px solid ${COLORS.borderLight}` : "1px solid transparent",
        background: active ? COLORS.surfaceLight : "transparent",
        color: active ? COLORS.text : COLORS.textMuted,
        fontFamily: "'DM Sans', sans-serif",
        display: "flex",
        alignItems: "center",
        gap: 6,
        transition: "all 0.2s ease",
      }}
    >
      <span style={{ fontSize: 15 }}>{icon}</span>
      {label}
    </button>
  );
}

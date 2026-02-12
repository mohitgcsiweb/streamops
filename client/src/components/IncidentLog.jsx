import { useState, useEffect } from "react";
import { COLORS, formatTime } from "../utils/constants";

export default function IncidentLog({ sessionId, onOpenModal }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchIncidents();
    // Poll for new incidents every 5s
    const interval = setInterval(fetchIncidents, 5000);
    return () => clearInterval(interval);
  }, [sessionId]);

  const fetchIncidents = async () => {
    try {
      const res = await fetch(`/api/incidents?sessionId=${sessionId}`);
      const data = await res.json();
      if (data.success) {
        setIncidents(data.data);
      }
    } catch (err) {
      console.error("Failed to fetch incidents:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700 }}>Incident Log</h3>
        <button className="btn-primary" onClick={onOpenModal}>
          + Flag Incident
        </button>
      </div>

      {loading ? (
        <div
          style={{
            background: COLORS.surface,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 12,
            padding: 40,
            textAlign: "center",
            color: COLORS.textMuted,
            fontSize: 13,
          }}
        >
          Loading incidents...
        </div>
      ) : incidents.length === 0 ? (
        <div
          style={{
            background: COLORS.surface,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 12,
            padding: 40,
            textAlign: "center",
            color: COLORS.textMuted,
            fontSize: 13,
          }}
        >
          No incidents flagged for this session
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[...incidents].reverse().map((inc) => (
            <div
              key={inc.id}
              className="alert-item animate-slide"
              style={{ background: COLORS.amberDim, borderColor: COLORS.amber }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontWeight: 600, color: COLORS.amber, fontSize: 12 }}>
                  INCIDENT
                </span>
                <span className="mono" style={{ fontSize: 10, color: COLORS.textMuted }}>
                  {formatTime(inc.time)}
                </span>
              </div>
              <div style={{ color: COLORS.text }}>{inc.note}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useRef, useCallback } from "react";
import { io } from "socket.io-client";
import { correlateAlerts } from "../utils/alertCorrelation";

// In production, connect to same origin. In dev, connect to local server.
const SOCKET_URL =
  window.location.hostname === "localhost"
    ? "http://localhost:3001"
    : window.location.origin;

export function useSocket() {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [incidentState, setIncidentState] = useState({
    incidents: [],
    dedup: {},
    suppressedCount: 0,
  });
  const [metricsHistories, setMetricsHistories] = useState({});
  const [healthHistories, setHealthHistories] = useState({});

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("[StreamOps] Connected to server");
      setConnected(true);
    });

    socket.on("disconnect", () => {
      console.log("[StreamOps] Disconnected from server");
      setConnected(false);
    });

    socket.on("initial-state", (data) => {
      setSessions(data.sessions);
      setAlerts(data.alerts);
      setIncidentState(() => {
        const base = { incidents: [], dedup: {}, suppressedCount: 0 };
        return (data.alerts || []).reduce(
          (acc, alert) =>
            correlateAlerts(acc, alert, {
              dedupWindowMs: 25000,
              corrWindowMs: 90000,
              maxIncidents: 50,
              maxAlertsPerIncident: 25,
            }),
          base
        );
      });

      const histories = {};
      data.sessions.forEach((s) => {
        if (s.currentMetrics) {
          histories[s.id] = [s.currentMetrics];
        }
      });
      setMetricsHistories(histories);
    });

    socket.on("metrics-update", (snapshot) => {
      setSessions((prev) =>
        prev.map((session) => {
          const update = snapshot.find((s) => s.id === session.id);
          if (!update) return session;
          return {
            ...session,
            currentMetrics: update.currentMetrics,
            modemSignals: update.modemSignals,
            viewers: update.viewers,
            status: update.status,
            healthScore: update.healthScore,
            coords: update.coords || session.coords,
          };
        })
      );

      setMetricsHistories((prev) => {
        const next = { ...prev };
        snapshot.forEach((s) => {
          if (s.currentMetrics) {
            const existing = prev[s.id] || [];
            next[s.id] = [...existing.slice(-80), s.currentMetrics];
          }
        });
        return next;
      });

      setHealthHistories((prev) => {
        const next = { ...prev };
        snapshot.forEach((s) => {
          if (s.latestHealth) {
            const existing = prev[s.id] || [];
            next[s.id] = [...existing.slice(-120), s.latestHealth];
          }
        });
        return next;
      });
    });

    socket.on("new-alert", (alert) => {
      setAlerts((prev) => [alert, ...prev].slice(0, 100));
      setIncidentState((prev) =>
        correlateAlerts(prev, alert, {
          dedupWindowMs: 25000,
          corrWindowMs: 90000,
          maxIncidents: 50,
          maxAlertsPerIncident: 25,
        })
      );
    });

    socket.on("new-incident", () => {});

    socket.on("session-detail", (session) => {
      if (session.metricsHistory) {
        setMetricsHistories((prev) => ({
          ...prev,
          [session.id]: session.metricsHistory,
        }));
      }
      if (session.healthHistory) {
        setHealthHistories((prev) => ({
          ...prev,
          [session.id]: session.healthHistory,
        }));
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const requestSessionDetail = useCallback((sessionId) => {
    if (socketRef.current) {
      socketRef.current.emit("request-session", sessionId);
    }
  }, []);

  const acknowledgeIncident = useCallback((incidentId) => {
    setIncidentState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((incident) =>
        incident.id === incidentId && incident.status === "active"
          ? { ...incident, status: "acked", updatedAt: Date.now() }
          : incident
      ),
    }));
  }, []);

  const resolveIncident = useCallback((incidentId) => {
    setIncidentState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((incident) =>
        incident.id === incidentId
          ? { ...incident, status: "resolved", updatedAt: Date.now() }
          : incident
      ),
    }));
  }, []);

  return {
    connected,
    sessions,
    alerts,
    incidentState,
    metricsHistories,
    healthHistories,
    requestSessionDetail,
    acknowledgeIncident,
    resolveIncident,
  };
}

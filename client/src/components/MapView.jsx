import { useEffect, useRef, useState } from "react";
import { COLORS, getStatusColor, getHealthScoreColor } from "../utils/constants";

// Using Leaflet directly for full control over dark styling
const TILE_URL = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>';

export default function MapView({ sessions, onSelectSession }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const [leafletLoaded, setLeafletLoaded] = useState(false);

  // Dynamically load Leaflet CSS and JS
  useEffect(() => {
    // Load CSS
    if (!document.querySelector('link[href*="leaflet"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    // Load JS
    if (!window.L) {
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = () => setLeafletLoaded(true);
      document.head.appendChild(script);
    } else {
      setLeafletLoaded(true);
    }
  }, []);

  // Initialize map
  useEffect(() => {
    if (!leafletLoaded || !window.L || !mapContainerRef.current || mapRef.current) return;

    const L = window.L;
    const map = L.map(mapContainerRef.current, {
      center: [25, 20],
      zoom: 2,
      zoomControl: false,
      attributionControl: false,
      maxBoundsViscosity: 1.0,
    });

    L.tileLayer(TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 18,
      subdomains: "abcd",
    }).addTo(map);

    // Add zoom control to bottom right
    L.control.zoom({ position: "bottomright" }).addTo(map);

    // Attribution in bottom left
    L.control.attribution({ position: "bottomleft", prefix: false }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [leafletLoaded]);

  // Update markers when sessions change
  useEffect(() => {
    if (!mapRef.current || !window.L || !sessions.length) return;
    const L = window.L;
    const map = mapRef.current;

    sessions.forEach((session) => {
      if (!session.coords) return;

      const { lat, lng } = session.coords;
      const statusColor = getStatusColor(session.status);
      const healthColor = session.healthScore ? getHealthScoreColor(session.healthScore) : statusColor;
      const isLive = session.status !== "offline";
      const isMoving = session.moving;

      // Create custom icon HTML
      const iconHtml = `
        <div class="map-marker-wrapper" style="position:relative;width:48px;height:48px;">
          ${isLive ? `<div class="map-pulse" style="
            position:absolute;top:50%;left:50%;
            width:40px;height:40px;
            transform:translate(-50%,-50%);
            border-radius:50%;
            background:${statusColor}22;
            border:1px solid ${statusColor}33;
            animation:mapPulse 2s ease-out infinite;
          "></div>` : ""}
          <div style="
            position:absolute;top:50%;left:50%;
            transform:translate(-50%,-50%);
            width:${isLive ? 16 : 10}px;
            height:${isLive ? 16 : 10}px;
            border-radius:50%;
            background:${statusColor};
            border:2px solid ${COLORS.bg};
            box-shadow:0 0 ${isLive ? 12 : 4}px ${statusColor}88;
            ${isMoving ? "animation:movingDot 1s ease-in-out infinite;" : ""}
          "></div>
        </div>
      `;

      const icon = L.divIcon({
        html: iconHtml,
        className: "custom-map-marker",
        iconSize: [48, 48],
        iconAnchor: [24, 24],
      });

      if (markersRef.current[session.id]) {
        // Update existing marker position (smooth for moving creators)
        markersRef.current[session.id].marker.setLatLng([lat, lng]);
        markersRef.current[session.id].marker.setIcon(icon);
        // Update popup content
        markersRef.current[session.id].marker.setPopupContent(
          createPopupContent(session, statusColor, healthColor)
        );
      } else {
        // Create new marker
        const marker = L.marker([lat, lng], { icon }).addTo(map);

        // Popup
        marker.bindPopup(createPopupContent(session, statusColor, healthColor), {
          className: "dark-popup",
          maxWidth: 280,
          closeButton: false,
          offset: [0, -10],
        });

        marker.on("click", () => {
          if (session.status !== "offline" && onSelectSession) {
            onSelectSession(session.id);
          }
        });

        marker.on("mouseover", () => marker.openPopup());
        marker.on("mouseout", () => marker.closePopup());

        markersRef.current[session.id] = { marker };
      }
    });
  }, [sessions, onSelectSession]);

  function createPopupContent(session, statusColor, healthColor) {
    const m = session.currentMetrics;
    return `
      <div style="
        background:${COLORS.surface};
        border:1px solid ${COLORS.border};
        border-radius:10px;
        padding:14px 16px;
        font-family:'DM Sans',sans-serif;
        color:${COLORS.text};
        min-width:220px;
      ">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:14px;font-weight:700;">${session.name}</span>
            <span style="
              display:inline-flex;align-items:center;gap:4px;
              font-family:'JetBrains Mono',monospace;
              font-size:10px;font-weight:600;
              color:${statusColor};text-transform:uppercase;
            ">
              <span style="width:6px;height:6px;border-radius:50%;background:${statusColor};"></span>
              ${session.status}
            </span>
          </div>
          ${session.healthScore ? `
            <span style="
              font-family:'JetBrains Mono',monospace;
              font-size:16px;font-weight:700;
              color:${healthColor};
            ">${session.healthScore}</span>
          ` : ""}
        </div>
        <div style="font-size:11px;color:${COLORS.textMuted};margin-bottom:8px;">
          ${session.platform} • ${session.equipment}
        </div>
        <div style="font-size:11px;color:${COLORS.textMuted};margin-bottom:8px;">
          📍 ${session.location}
          ${session.moving ? ' <span style="color:' + COLORS.cyan + '">● MOVING</span>' : ""}
        </div>
        ${m ? `
          <div style="display:flex;gap:12px;padding-top:8px;border-top:1px solid ${COLORS.border};">
            <div>
              <div style="font-family:'JetBrains Mono',monospace;font-size:9px;color:${COLORS.textMuted};">BITRATE</div>
              <div style="font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:600;">${(m.bitrate / 1000).toFixed(1)} Mbps</div>
            </div>
            <div>
              <div style="font-family:'JetBrains Mono',monospace;font-size:9px;color:${COLORS.textMuted};">FPS</div>
              <div style="font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:600;">${m.fps.toFixed(1)}</div>
            </div>
            <div>
              <div style="font-family:'JetBrains Mono',monospace;font-size:9px;color:${COLORS.textMuted};">VIEWERS</div>
              <div style="font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:600;color:${COLORS.cyan};">${session.viewers > 1000 ? (session.viewers / 1000).toFixed(1) + "K" : session.viewers}</div>
            </div>
          </div>
        ` : ""}
        <div style="font-size:10px;color:${COLORS.cyan};margin-top:8px;text-align:center;cursor:pointer;">
          Click to view session →
        </div>
      </div>
    `;
  }

  return (
    <div className="animate-fade">
      <div style={{ marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em" }}>Live Map</h2>
          <p style={{ fontSize: 13, color: COLORS.textMuted, marginTop: 4 }}>
            Real-time creator locations worldwide
          </p>
        </div>
        <div style={{ display: "flex", gap: 14, fontSize: 11 }}>
          <MapLegendItem color={COLORS.green} label="Live" pulse />
          <MapLegendItem color={COLORS.amber} label="Degraded" pulse />
          <MapLegendItem color={COLORS.textDim} label="Offline" />
        </div>
      </div>

      <div
        ref={mapContainerRef}
        style={{
          height: "calc(100vh - 200px)",
          minHeight: 500,
          borderRadius: 14,
          overflow: "hidden",
          border: `1px solid ${COLORS.border}`,
          background: COLORS.surface,
        }}
      />

      {!leafletLoaded && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            color: COLORS.textMuted,
            fontSize: 13,
          }}
        >
          Loading map...
        </div>
      )}
    </div>
  );
}

function MapLegendItem({ color, label, pulse }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: COLORS.textMuted }}>
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: color,
          display: "inline-block",
          boxShadow: pulse ? `0 0 6px ${color}66` : "none",
        }}
      />
      {label}
    </span>
  );
}

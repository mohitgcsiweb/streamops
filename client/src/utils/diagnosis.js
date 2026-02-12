function avg(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + (Number(value) || 0), 0) / values.length;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function deriveDiagnosis({ session, latest, history, modemSignals }) {
  const safeLatest = latest || {};
  const safeHistory = Array.isArray(history) ? history : [];
  const signals = Array.isArray(modemSignals) ? modemSignals : [];

  const lowBitrate = (safeLatest.bitrate || 0) < 3000;
  const lowFps = (safeLatest.fps || 0) < 25;
  const highLoss = (safeLatest.packetLoss || 0) > 2;
  const highJitter = (safeLatest.jitter || 0) > 50;
  const highRtt = (safeLatest.rtt || 0) > 150;

  const active = signals.filter((s) => s > 0);
  const weakLinks = active.filter((s) => s < 40);
  const offlineLinks = signals.filter((s) => s === 0);

  const avgBitrateLast30 = avg(safeHistory.slice(-30).map((p) => p?.bitrate));
  const avgBitratePrev30 = avg(safeHistory.slice(-60, -30).map((p) => p?.bitrate));
  const bitrateDrop = avgBitratePrev30 > 0 && avgBitrateLast30 < avgBitratePrev30 * 0.65;

  const criticalCount = [lowBitrate, lowFps, highLoss, highJitter, highRtt].filter(Boolean).length;
  const warningCount = [
    (safeLatest.bitrate || 0) < 5000,
    (safeLatest.fps || 0) < 28,
    (safeLatest.packetLoss || 0) > 1,
    (safeLatest.jitter || 0) > 30,
    (safeLatest.rtt || 0) > 100,
  ].filter(Boolean).length;

  let severity = "healthy";
  if (criticalCount >= 2 || session?.status === "degraded") severity = "critical";
  else if (criticalCount >= 1 || warningCount >= 1) severity = "watch";

  let title = "Stable Session Health";
  let likelyCause = "No significant transport or encoder issues detected.";
  let evidence = [
    "Core realtime metrics remain within expected bounds.",
    "Recent bitrate trend appears stable.",
    "No clear modem-link degradation pattern is present.",
  ];
  let recommendedActions = [
    "Continue monitoring baseline metrics for drift.",
    "Keep current encoding and routing profile.",
    "Capture a manual checkpoint note if operating in a critical event window.",
  ];
  let tags = ["healthy"];
  let confidence = 55;
  let strongSignals = 0;
  let hasTrendSupport = false;
  let hasModemSupport = false;

  if (highLoss && highJitter) {
    title = "RF / Cellular Congestion";
    likelyCause = "Cell congestion / poor RF causing loss + jitter";
    evidence = [
      `Packet loss elevated at ${(safeLatest.packetLoss || 0).toFixed(2)}%.`,
      `Jitter elevated at ${(safeLatest.jitter || 0).toFixed(0)} ms.`,
      weakLinks.length || offlineLinks.length
        ? `Modem health indicates ${weakLinks.length} weak and ${offlineLinks.length} offline links.`
        : "Network impairment pattern aligns with wireless congestion behavior.",
    ];
    recommendedActions = [
      "Switch primary carrier to a cleaner RF path.",
      "Move position to improve signal quality and line-of-sight.",
      "Reduce bitrate or resolution to absorb packet variability.",
      "Ensure bonding/failover policy is enabled and prioritized.",
    ];
    tags = ["network", "rf", "cellular"];
    strongSignals = 2;
    hasModemSupport = weakLinks.length >= 1 || offlineLinks.length >= 1;
  } else if (highRtt && !highLoss) {
    title = "Backhaul / Routing Latency";
    likelyCause = "Backhaul latency / routing issue increasing RTT";
    evidence = [
      `RTT is elevated at ${(safeLatest.rtt || 0).toFixed(0)} ms without matching packet loss spikes.`,
      highJitter
        ? `Jitter is also elevated at ${(safeLatest.jitter || 0).toFixed(0)} ms.`
        : "Jitter remains comparatively moderate versus RTT rise.",
      "Symptom profile is consistent with backhaul or route inefficiency.",
    ];
    recommendedActions = [
      "Try an alternate ingest region or endpoint.",
      "Change primary path to a lower-latency route.",
      "Reduce latency-sensitive settings until path quality stabilizes.",
    ];
    tags = ["network", "routing", "latency"];
    strongSignals = highJitter ? 2 : 1;
  } else if (bitrateDrop && !lowFps && !highLoss) {
    title = "Bandwidth Drop / ABR";
    likelyCause = "Bandwidth reduction; adaptive bitrate likely engaged";
    evidence = [
      `Average bitrate dropped from ${Math.round(avgBitratePrev30)} kbps to ${Math.round(avgBitrateLast30)} kbps.`,
      "Frame rate remains stable, suggesting encoder is not the primary bottleneck.",
      "Low packet loss suggests capacity reduction rather than severe packet corruption.",
    ];
    recommendedActions = [
      "Lower target bitrate to a sustainable operating point.",
      "Cap resolution to reduce throughput demand.",
      "Prefer the most stable carrier and avoid known dead zones.",
    ];
    tags = ["network", "bandwidth", "abr"];
    strongSignals = 1;
    hasTrendSupport = true;
  } else if (lowFps && !highRtt && !highLoss && (safeLatest.bitrate || 0) > 3000) {
    title = "Encoder Overload / Thermal";
    likelyCause = "Encoder performance/thermal pressure causing frame drops";
    evidence = [
      `Frame rate is low at ${(safeLatest.fps || 0).toFixed(1)} fps while bitrate remains ${(safeLatest.bitrate || 0).toFixed(0)} kbps.`,
      "Transport indicators are not showing major RTT or packet-loss issues.",
      "Pattern is consistent with local encoder resource or thermal constraints.",
    ];
    recommendedActions = [
      "Reduce encode complexity (preset/profile) to lower compute load.",
      "Reduce output resolution or frame rate target.",
      "Check cooling/airflow and thermal alarms on the encoder.",
      "Restart the encoder process if degradation persists.",
    ];
    tags = ["encoder", "performance", "thermal"];
    strongSignals = 1;
  } else if (offlineLinks.length >= 2 || weakLinks.length >= 2) {
    title = "Bonding Degraded";
    likelyCause = "Bonding degraded; insufficient active/strong links";
    evidence = [
      `${offlineLinks.length} modem links are offline.`,
      `${weakLinks.length} active links are weak (<40).`,
      `Only ${active.length} links currently active for bonding.`,
    ];
    recommendedActions = [
      "Re-seat modem modules and verify attachment integrity.",
      "Check modem power and cable conditions.",
      "Switch to Wi-Fi backup path if available.",
      "Change location to improve multi-carrier signal quality.",
    ];
    tags = ["network", "bonding", "rf"];
    strongSignals = 1;
    hasModemSupport = true;
  }

  confidence += strongSignals * 10;
  if (hasTrendSupport) confidence += 10;
  if (hasModemSupport) confidence += 10;
  confidence = clamp(confidence, 55, 95);

  return {
    severity,
    title,
    likelyCause,
    confidence,
    evidence: evidence.slice(0, 6),
    recommendedActions: recommendedActions.slice(0, 6),
    tags,
  };
}

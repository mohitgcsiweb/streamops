const express = require("express");
const router = express.Router();

module.exports = function (simulator) {
  router.get("/", (req, res) => {
    const sessions = simulator.getAllSessions();
    res.json({
      success: true,
      data: sessions,
      meta: {
        total: sessions.length,
        live: sessions.filter((s) => s.status === "live").length,
        degraded: sessions.filter((s) => s.status === "degraded").length,
        offline: sessions.filter((s) => s.status === "offline").length,
      },
    });
  });

  router.get("/:id", (req, res) => {
    const session = simulator.getSession(req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, error: "Session not found" });
    }
    res.json({ success: true, data: session });
  });

  router.get("/:id/metrics", (req, res) => {
    const history = simulator.getSessionMetricsHistory(req.params.id);
    if (!history.length) {
      return res.status(404).json({ success: false, error: "Session not found" });
    }
    res.json({ success: true, data: history });
  });

  return router;
};

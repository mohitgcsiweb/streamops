const express = require("express");
const router = express.Router();

module.exports = function (simulator) {
  router.get("/", (req, res) => {
    const { sessionId } = req.query;
    const incidents = simulator.getIncidents(sessionId || null);
    res.json({ success: true, data: incidents });
  });

  router.post("/", (req, res) => {
    const { sessionId, note } = req.body;

    if (!sessionId || !note || !note.trim()) {
      return res.status(400).json({
        success: false,
        error: "sessionId and note are required",
      });
    }

    const result = simulator.addIncident(sessionId, note.trim());
    if (!result) {
      return res.status(404).json({ success: false, error: "Session not found" });
    }

    const io = req.app.get("io");
    if (io) {
      io.emit("new-alert", result.alert);
      io.emit("new-incident", result.incident);
    }

    res.status(201).json({ success: true, data: result.incident });
  });

  router.get("/alerts", (req, res) => {
    const limit = parseInt(req.query.limit) || 50;
    const alerts = simulator.getAlerts(limit);
    res.json({ success: true, data: alerts });
  });

  return router;
};

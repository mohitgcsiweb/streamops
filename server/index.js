const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");
const cors = require("cors");

const StreamSimulator = require("./simulator/StreamSimulator");
const sessionsRouter = require("./routes/sessions");
const incidentsRouter = require("./routes/incidents");

const PORT = process.env.PORT || 3001;

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      callback(null, true);
    },
    methods: ["GET", "POST"],
  },
});

app.set("io", io);

app.use(cors());
app.use(express.json());

const simulator = new StreamSimulator();
console.log(
  `[StreamOps] Simulator initialized with ${simulator.getAllSessions().length} sessions`,
);

app.use("/api/sessions", sessionsRouter(simulator));
app.use("/api/incidents", incidentsRouter(simulator));

app.get("/api/health", (req, res) => {
  res.json({
    status: "operational",
    uptime: process.uptime(),
    sessions: simulator.getAllSessions().length,
    timestamp: new Date().toISOString(),
  });
});

const clientBuildPath = path.join(__dirname, "..", "client", "dist");
app.use(express.static(clientBuildPath));
app.get("*", (req, res) => {
  res.sendFile(path.join(clientBuildPath, "index.html"));
});

io.on("connection", (socket) => {
  console.log(`[WS] Client connected: ${socket.id}`);

  socket.emit("initial-state", {
    sessions: simulator.getAllSessions(),
    alerts: simulator.getAlerts(50),
  });

  socket.on("request-session", (sessionId) => {
    const session = simulator.getSession(sessionId);
    if (session) {
      socket.emit("session-detail", session);
    }
  });

  socket.on("disconnect", () => {
    console.log(`[WS] Client disconnected: ${socket.id}`);
  });
});

const TICK_INTERVAL = 1500; // ms

setInterval(() => {
  const newAlert = simulator.update();

  io.emit("metrics-update", simulator.getRealTimeSnapshot());

  if (newAlert) {
    io.emit("new-alert", newAlert);
  }
}, TICK_INTERVAL);

server.listen(PORT, () => {
  console.log(`[StreamOps] Server running on http://localhost:${PORT}`);
  console.log(`[StreamOps] WebSocket ready`);
  console.log(`[StreamOps] REST API: http://localhost:${PORT}/api/sessions`);
  console.log(`[StreamOps] Health:   http://localhost:${PORT}/api/health`);
});

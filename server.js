const express = require("express");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { Server } = require("socket.io");

const PORT = process.env.PORT || 3000;
const LB_FILE = path.join(__dirname, "data", "leaderboard.json");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

// 直接提供整個遊戲前端靜態檔案
app.use(express.static(__dirname));

const onlinePlayers = new Map();
const chatHistory = [];
let leaderboard = [];

function loadLeaderboard() {
  try {
    if (fs.existsSync(LB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LB_FILE, "utf8"));
      if (Array.isArray(parsed)) leaderboard = parsed;
    }
  } catch (e) {
    leaderboard = [];
  }
}

function saveLeaderboard() {
  try {
    fs.mkdirSync(path.dirname(LB_FILE), { recursive: true });
    fs.writeFileSync(LB_FILE, JSON.stringify(leaderboard, null, 2), "utf8");
  } catch (e) {}
}

function pushChat(msg) {
  chatHistory.push(msg);
  if (chatHistory.length > 50) chatHistory.shift();
  io.emit("chat:message", msg);
}

function formatTime(sec) {
  const totalTenths = Math.round(Math.max(0, sec) * 10);
  const mins = Math.floor(totalTenths / 600);
  const tenths = totalTenths % 600;
  const whole = Math.floor(tenths / 10);
  const dec = tenths % 10;
  const pad = (n) => (n < 10 ? "0" + n : String(n));
  return `${pad(mins)}:${pad(whole)}.${dec}`;
}

loadLeaderboard();

io.on("connection", (socket) => {
  let lastChatAt = 0;

  socket.emit("chat:history", chatHistory);
  socket.emit("leaderboard:update", leaderboard);
  socket.emit("online:update", Array.from(onlinePlayers.values()));

  socket.on("player:update", (data = {}) => {
    const isNew = !onlinePlayers.has(socket.id);
    const name = String(data.name || "匿名選手").trim().slice(0, 16) || "匿名選手";
    const location = String(data.location || "主島・桌球公園").trim().slice(0, 24);
    const stamps = Math.max(0, Math.min(5, Number(data.stamps) || 0));

    onlinePlayers.set(socket.id, { id: socket.id, name, location, stamps });
    io.emit("online:update", Array.from(onlinePlayers.values()));

    if (isNew) {
      pushChat({ type: "system", text: `「${name}」上線了`, ts: Date.now() });
    }
  });

  socket.on("chat:send", (data = {}) => {
    const now = Date.now();
    if (now - lastChatAt < 400) return;
    lastChatAt = now;

    const player = onlinePlayers.get(socket.id);
    const name = String(data.name || (player && player.name) || "匿名選手").trim().slice(0, 16);
    const text = String(data.text || "").trim().slice(0, 120);
    if (!text) return;

    pushChat({ type: "user", senderId: socket.id, name, text, ts: now });
  });

  socket.on("leaderboard:submit", (data = {}) => {
    const sec = Number(data.timeSec);
    if (!Number.isFinite(sec) || sec <= 0 || sec >= 86400) return;

    const player = onlinePlayers.get(socket.id);
    const name = String(data.name || (player && player.name) || "匿名選手").trim().slice(0, 16);

    leaderboard.push({
      name,
      timeSec: sec,
      date: new Date().toLocaleDateString("zh-TW")
    });
    leaderboard.sort((a, b) => a.timeSec - b.timeSec);
    leaderboard = leaderboard.slice(0, 20);
    saveLeaderboard();

    io.emit("leaderboard:update", leaderboard);
    pushChat({ type: "system", text: `「${name}」以 ${formatTime(sec)} 通關，登上排行榜！`, ts: Date.now() });
  });

  socket.on("disconnect", () => {
    const player = onlinePlayers.get(socket.id);
    onlinePlayers.delete(socket.id);
    io.emit("online:update", Array.from(onlinePlayers.values()));
    if (player) {
      pushChat({ type: "system", text: `「${player.name}」已離線`, ts: Date.now() });
    }
  });
});

server.listen(PORT, () => {
  console.log(`桌球全能館多人伺服器已啟動：http://localhost:${PORT}`);
});
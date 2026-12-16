const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const crypto = require("crypto");
 
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
  pingInterval: 25000,
  pingTimeout: 20000
});
 
app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_req, res) => res.json({ ok: true, game: "Ben Nuoc", players: room.players.size }));
 
const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 7;
const ROOM_ID = "ben-nuoc";
const room = {
  players: new Map(),
  event: { text: "Trời đẹp, cá đang ăn!", until: Date.now() + 30000 },
  eventNo: 0,
  lastBroadcast: 0
};
 
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const rand = (min, max) => min + Math.random() * (max - min);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const safeName = value => String(value || "Nguoi cau").replace(/[<>]/g, "").trim().slice(0, 16) || "Nguoi cau";
 
const fishTable = [
  { name: "Cá rô đồng", kg: [0.2, 1.2], points: 10, rarity: "Thường" },
  { name: "Cá chép", kg: [0.8, 5.5], points: 18, rarity: "Thường" },
  { name: "Cá trắm", kg: [2, 12], points: 25, rarity: "Hiếm" },
  { name: "Cá lóc", kg: [0.7, 6], points: 22, rarity: "Hiếm" },
  { name: "Cá trê", kg: [0.5, 4], points: 16, rarity: "Thường" },
  { name: "Cá trùm đại vương", kg: [18, 48], points: 120, rarity: "Cá trùm" },
  { name: "Cá quẩy phá đám", kg: [1, 3], points: 30, rarity: "Quậy" }
];
 
function publicPlayer(p) {
  return {
    id: p.id, name: p.name, x: p.x, y: p.y, color: p.color,
    score: p.score, catches: p.catches, title: p.title,
    hooked: !!p.hook, stunnedUntil: p.stunnedUntil,
    smokeUntil: p.smokeUntil, tea: p.tea, cigarette: p.cigarette
  };
}
 
function snapshot() {
  return {
    players: [...room.players.values()].map(publicPlayer),
    event: room.event,
    maxPlayers: MAX_PLAYERS,
    now: Date.now()
  };
}
 
function emitState() { io.to(ROOM_ID).emit("state", snapshot()); }
function tell(id, message, kind = "info") { io.to(id).emit("notice", { message, kind, at: Date.now() }); }
 
function updateTitle(p) {
  if (p.score >= 500) p.title = "Thần câu bến nước";
  else if (p.score >= 200) p.title = "Cao thủ cần cong";
  else if (p.score >= 80) p.title = "Tay câu cứng";
  else p.title = "Tân thủ";
}
 
function dropHook(p) {
  if (p.hook && p.hook.timer) clearTimeout(p.hook.timer);
  p.hook = null;
}
 
function biteFish(p) {
  if (!room.players.has(p.id) || !p.hook || p.hook.phase !== "waiting") return;
  const fish = pick(fishTable);
  const kg = rand(fish.kg[0], fish.kg[1]);
  p.hook.phase = "biting";
  p.hook.fish = { name: fish.name, kg: Math.round(kg * 10) / 10, points: fish.points, rarity: fish.rarity };
  p.hook.progress = 0;
  p.hook.tension = 20;
  tell(p.id, `CÁ CẮN CÂU! ${fish.name} đang kéo dây! Nhấn KÉO CÁ liên tục, đừng để dây quá căng.`, "success");
  if (fish.name === "Cá trùm đại vương") {
    room.event = { text: "CÁ TRÙM XUẤT HIỆN! Ai kéo được sẽ đổi đời!", until: Date.now() + 18000 };
    io.to(ROOM_ID).emit("notice", { message: room.event.text, kind: "event", at: Date.now() });
  }
  emitState();
}
 
function cast(p) {
  if (p.hook) return tell(p.id, "Dây câu của bạn vẫn đang ở dưới nước!");
  if (Date.now() < p.stunnedUntil) return tell(p.id, "Bạn còn choáng, chờ một chút nhé!", "warning");
  p.hook = { phase: "waiting", progress: 0, tension: 0, castAt: Date.now(), timer: null };
  p.hook.timer = setTimeout(() => biteFish(p), rand(2500, 6500));
  tell(p.id, "Đã thả câu! Chờ phao động đậy...");
  emitState();
}
 
function reel(p) {
  if (!p.hook) return tell(p.id, "Bạn chưa thả cần.");
  if (p.hook.phase === "waiting") return tell(p.id, "Chưa có cá cắn đâu, bình tĩnh!");
  if (Date.now() < p.stunnedUntil) return tell(p.id, "Bạn đang choáng, chưa kéo cần được!", "warning");
  const calm = Date.now() < p.calmUntil;
  p.hook.progress += calm ? 13 : 9;
  p.hook.tension += calm ? 4 : 9;
  if (p.hook.tension > 100) {
    tell(p.id, "ĐỨT DÂY! Cá thoát mất rồi!", "warning");
    dropHook(p); emitState(); return;
  }
  if (p.hook.progress >= 100) {
    const fish = p.hook.fish;
    const bonus = Date.now() < p.doubleUntil ? 2 : 1;
    const points = fish.points * bonus + Math.round(fish.kg * 2);
    p.score += points;
    p.catches += 1;
    updateTitle(p);
    tell(p.id, `KÉO LÊN THÀNH CÔNG: ${fish.name} (${fish.kg} kg), +${points} điểm!`, "success");
    io.to(ROOM_ID).emit("catch", { player: p.name, fish: fish.name, kg: fish.kg, points });
    dropHook(p);
    emitState();
  } else {
    p.hook.tension = Math.max(5, p.hook.tension - 2);
    emitState();
  }
}
 
function nearestOpponent(p, maxDistance = 170) {
  let target = null, best = maxDistance;
  for (const other of room.players.values()) {
    if (other.id === p.id) continue;
    const d = Math.hypot(other.x - p.x, other.y - p.y);
    if (d < best) { best = d; target = other; }
  }
  return target;
}
 
function useAction(p, action) {
  const now = Date.now();
  if (now < p.stunnedUntil && action !== "tea") return tell(p.id, "Đang choáng, dùng chè xanh để tỉnh lại nhé!", "warning");
  if (action === "tea") {
    if (p.tea <= 0) return tell(p.id, "Bạn hết chè xanh rồi!");
    p.tea--; p.stunnedUntil = 0; p.calmUntil = now + 9000;
    p.hook && (p.hook.tension = Math.max(0, p.hook.tension - 30));
    tell(p.id, "Tu ực ngụm chè xanh: hồi sức, tỉnh táo và giảm căng dây!", "success");
  } else if (action === "cigarette") {
    if (p.cigarette <= 0) return tell(p.id, "Bạn hết điếu thuốc rồi!");
    p.cigarette--; p.calmUntil = now + 12000; p.smokeUntil = now + 5000;
    tell(p.id, "Bình tĩnh châm điếu thuốc: tay câu vững hơn trong 12 giây.");
  } else if (action === "splash" || action === "slipper" || action === "rod") {
    const target = nearestOpponent(p, 190);
    if (!target) return tell(p.id, "Không có đối thủ nào đủ gần để quậy!");
    target.stunnedUntil = now + (action === "slipper" ? 2600 : 1800);
    if (target.hook && target.hook.phase === "biting" && Math.random() < 0.35) {
      dropHook(target);
      tell(target.id, `${p.name} làm bạn loạng choạng! Cá đã sổng mất!`, "warning");
    } else tell(target.id, `${p.name} vừa ${action === "splash" ? "tạt nước" : action === "slipper" ? "ném dép" : "vung cần"} làm bạn choáng!`, "warning");
    tell(p.id, `Bạn vừa quậy ${target.name}!`, "success");
  } else if (action === "steal") {
    const target = nearestOpponent(p, 210);
    if (!target || !target.hook || target.hook.phase !== "biting") return tell(p.id, "Chưa có đối thủ gần đó đang dính cá để cướp!");
    if (Math.random() < 0.42) {
      const fish = target.hook.fish;
      dropHook(target);
      p.score += Math.round(fish.points * 0.7);
      updateTitle(p);
      tell(p.id, `CƯỚP CÁ THÀNH CÔNG! Bạn giành được chiến lợi phẩm của ${target.name}.`, "success");
      tell(target.id, `${p.name} đã cướp mất con ${fish.name} của bạn!`, "warning");
    } else {
      tell(p.id, "Phao quăng hụt! Lần sau canh chuẩn hơn nhé.");
      tell(target.id, `${p.name} vừa định cướp cá của bạn nhưng hụt rồi!`);
    }
  }
  emitState();
}
 
io.on("connection", socket => {
  socket.on("join", (data = {}) => {
    if (room.players.has(socket.id)) return;
    if (room.players.size >= MAX_PLAYERS) return socket.emit("joinError", "Hồ đã đủ 7 người. Chờ ván sau nhé!");
    const colors = ["#ffcf5a", "#ff8b72", "#72d6ff", "#b89aff", "#8ee0a1", "#ff9bd2", "#f4f4f4"];
    const p = {
      id: socket.id, name: safeName(data.name), x: rand(100, 760), y: rand(450, 570),
      color: colors[room.players.size % colors.length], score: 0, catches: 0,
      title: "Tân thủ", hook: null, stunnedUntil: 0, smokeUntil: 0,
      calmUntil: 0, doubleUntil: 0, tea: 3, cigarette: 2,
      lastMove: 0, cooldowns: {}
    };
    room.players.set(socket.id, p);
    socket.join(ROOM_ID);
    socket.emit("joined", { id: socket.id, name: p.name, room: ROOM_ID });
    io.to(ROOM_ID).emit("notice", { message: `${p.name} đã nhập hồ!`, kind: "info", at: Date.now() });
    emitState();
  });
 
  socket.on("move", data => {
    const p = room.players.get(socket.id);
    if (!p || Date.now() - p.lastMove < 45) return;
    p.lastMove = Date.now();
    const dx = clamp(Number(data.dx) || 0, -1, 1);
    const dy = clamp(Number(data.dy) || 0, -1, 1);
    const len = Math.hypot(dx, dy) || 1;
    const speed = Date.now() < p.stunnedUntil ? 1.2 : 3.1;
    p.x = clamp(p.x + dx / len * speed, 55, 805);
    p.y = clamp(p.y + dy / len * speed, 390, 600);
    emitState();
  });
 
  socket.on("cast", () => { const p = room.players.get(socket.id); if (p) cast(p); });
  socket.on("reel", () => { const p = room.players.get(socket.id); if (p) reel(p); });
  socket.on("action", action => {
    const p = room.players.get(socket.id);
    if (p && ["tea", "cigarette", "splash", "slipper", "rod", "steal"].includes(action)) useAction(p, action);
  });
  socket.on("chat", raw => {
    const p = room.players.get(socket.id);
    if (!p) return;
    const message = String(raw || "").replace(/[<>]/g, "").trim().slice(0, 100);
    if (message) io.to(ROOM_ID).emit("chat", { name: p.name, message, at: Date.now() });
  });
  socket.on("disconnect", () => {
    const p = room.players.get(socket.id);
    if (p) {
      dropHook(p);
      room.players.delete(socket.id);
      io.to(ROOM_ID).emit("notice", { message: `${p.name} đã rời hồ.`, kind: "info", at: Date.now() });
      emitState();
    }
  });
});
 
setInterval(() => {
  const now = Date.now();
  if (now >= room.event.until) {
    const events = [
      { text: "ĐÀN CÁ DỮ KÉO VỀ! Cá cắn câu nhanh hơn!", duration: 22000, type: "bite" },
      { text: "ĐẠI GIA BAO CHÈ XANH! Điểm cá nhân đôi!", duration: 20000, type: "double" },
      { text: "NƯỚC LÊN! Cá trùm đang lảng vảng quanh bến!", duration: 22000, type: "boss" },
      { text: "GIÓ LẶNG, MẶT HỒ ÊM! Thời cơ vàng để thả câu!", duration: 20000, type: "calm" }
    ];
    const e = pick(events);
    room.event = { text: e.text, until: now + e.duration };
    room.eventNo++;
    if (e.type === "double") for (const p of room.players.values()) p.doubleUntil = now + e.duration;
    if (e.type === "bite") for (const p of room.players.values()) if (p.hook && p.hook.phase === "waiting") { clearTimeout(p.hook.timer); p.hook.timer = setTimeout(() => biteFish(p), 900); }
    io.to(ROOM_ID).emit("notice", { message: e.text, kind: "event", at: now });
    emitState();
  }
}, 1000);
 
server.listen(PORT, "0.0.0.0", () => console.log(`Ben Nuoc game listening on ${PORT}`));


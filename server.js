/**
 * ═══════════════════════════════════════════════════════════
 *  server.js  —  La Mansión Blackwood · Premium v6.0
 *
 *  ESTRUCTURA DEL PROYECTO:
 *    server.js
 *    package.json
 *    game/
 *      engine.js     ← lógica pura + historia + logros
 *      sockets.js    ← eventos Socket.io
 *    public/
 *      index.html    ← SPA cliente completo
 *      styles.css    ← estilos premium
 *      script.js     ← lógica cliente
 *
 *  ── EJECUTAR LOCAL ────────────────────────────────────────
 *    npm install
 *    npm start          → http://localhost:3000
 *
 *  ── DEPLOY EN RENDER.COM (GRATIS) ─────────────────────────
 *  1. Sube el proyecto a GitHub:
 *       git init
 *       git add .
 *       git commit -m "v6 premium"
 *       git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
 *       git push -u origin main
 *  2. Entra a https://render.com → crea cuenta gratuita
 *  3. "New" → "Web Service" → conecta tu repositorio de GitHub
 *  4. Configura:
 *       Name:          mansion-blackwood
 *       Runtime:       Node
 *       Build Command: npm install
 *       Start Command: npm start
 *       Plan:          Free
 *  5. Clic en "Create Web Service"
 *  6. En ~3 minutos estará en: https://mansion-blackwood.onrender.com
 *
 *  NOTA Render Free: el servidor "duerme" tras 15 min sin visitas.
 *  La primera visita tarda ~30s en despertar. Para evitarlo usa
 *  UptimeRobot (gratis) para hacer ping cada 14 min.
 *
 *  ── RAILWAY.APP (ALTERNATIVA) ────────────────────────────
 *  1. railway.app → "New Project" → "Deploy from GitHub"
 *  2. Selecciona el repo → despliega automáticamente
 *
 *  ── GOOGLE DRIVE (SOLO RESPALDO, NO HOSTING) ─────────────
 *  Drive no puede ejecutar Node.js. Solo úsalo para guardar
 *  el .zip del proyecto como respaldo. Para jugar online
 *  necesitas Render o Railway.
 * ═══════════════════════════════════════════════════════════
 */
"use strict";

const express    = require("express");
const http       = require("http");
const { Server } = require("socket.io");
const path       = require("path");

const { createOnlineState, SUSPECTS, WEAPONS, ROOMS, STORY,
        ACHIEVEMENTS, getLeaderboard } = require("./game/engine");
const { register } = require("./game/sockets");

const app    = express();
const server = http.createServer(app);

// Socket.io — configuración robusta para producción
const io = new Server(server, {
  pingTimeout:       60_000,
  pingInterval:      25_000,
  upgradeTimeout:    30_000,
  maxHttpBufferSize: 1e6,
  cors: { origin: "*", methods: ["GET", "POST"] },
  transports: ["websocket", "polling"],
});

// ── Estado global de la sala ──────────────────────────────
let state = createOnlineState();

// ── Archivos estáticos ────────────────────────────────────
app.use(express.static(path.join(__dirname, "public")));

// ── APIs REST ─────────────────────────────────────────────
app.get("/api/catalog",     (_, res) => res.json({ suspects: SUSPECTS, weapons: WEAPONS, rooms: ROOMS }));
app.get("/api/story",       (_, res) => res.json(STORY));
app.get("/api/achievements", (_, res) => res.json(ACHIEVEMENTS));
app.get("/api/leaderboard", (_, res) => res.json(getLeaderboard()));
app.get("/health",          (_, res) => res.json({ ok: true, players: state.players.length, phase: state.phase, uptime: process.uptime() }));

// ── SPA fallback ─────────────────────────────────────────
app.get("*", (_, res) =>
  res.sendFile(path.join(__dirname, "public", "index.html"))
);

// ── Socket.io ────────────────────────────────────────────
io.on("connection", socket => {
  console.log(`[+] ${socket.id}`);
  register(io, socket, state);
});

// ── Arranque ─────────────────────────────────────────────
// process.env.PORT es obligatorio para Render.com
const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => {
  const line = "─".repeat(56);
  console.log(line);
  console.log("  🕯  La Mansión Blackwood · Premium v6.0");
  console.log(`  🌐  http://localhost:${PORT}`);
  console.log(`  🚀  Listo para Render.com / Railway`);
  console.log(line);
});

// ── Errores no capturados ────────────────────────────────
process.on("uncaughtException",  e => console.error("[!] uncaughtException:", e.message));
process.on("unhandledRejection", e => console.error("[!] unhandledRejection:", e));

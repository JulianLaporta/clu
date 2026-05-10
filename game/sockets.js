/**
 * game/sockets.js — Manejadores Socket.io con logros y leaderboard
 */
"use strict";

const {
  CFG, IDX, ROOMS, ACHIEVEMENTS, sanitize, uid,
  publicSnapshot, startOnlineGame, doMove, doSuggest, doAccuse,
  advanceTurn, resetOnlineState, activePlayers, currentPlayer,
  checkAchievements, updateLeaderboard, getLeaderboard,
} = require("./engine");

// Stats en memoria por nombre (en producción: BD)
const playerStats = {};

function getStats(name) {
  if (!playerStats[name]) {
    playerStats[name] = {
      wins: 0, losses: 0, streak: 0, perfectWins: 0,
      hardWins: 0, secretEndings: 0, fastestWin: Infinity,
      totalScore: 0, achievements: [], gamesPlayed: 0,
    };
  }
  return playerStats[name];
}

function addLog(io, state, msg, type = "info") {
  const e = { id: uid(), msg, type, ts: Date.now() };
  state.log.push(e);
  if (state.log.length > CFG.LOG_LIMIT) state.log.shift();
  io.emit("log", e);
  return e;
}

function broadcast(io, state) {
  state.players.forEach(p => {
    const s = io.sockets.sockets.get(p.id);
    if (s) s.emit("state", publicSnapshot(state, p.id));
  });
}

function register(io, socket, state) {

  // ── JOIN ──────────────────────────────────────────────────
  socket.on("join", ({ name } = {}) => {
    const n = sanitize(name, 20);
    if (!n)                                  return socket.emit("err", "Nombre inválido.");
    if (state.phase !== "lobby")             return socket.emit("err", "Partida en curso.");
    if (state.players.length >= CFG.MAX_PLAYERS) return socket.emit("err", "Sala llena (máx. 6).");

    // Reconexión por nombre
    const dup = state.players.find(p => p.name.toLowerCase() === n.toLowerCase());
    if (dup) {
      if (!dup.connected) {
        dup.id = socket.id; dup.connected = true;
        socket.emit("joined", { id: socket.id, name: n, stats: getStats(n) });
        addLog(io, state, `🔄 ${n} se reconectó.`, "join");
        broadcast(io, state); return;
      }
      return socket.emit("err", "Nombre en uso.");
    }
    if (state.players.find(p => p.id === socket.id)) return socket.emit("err", "Ya estás en la sala.");

    state.players.push({
      id: socket.id, name: n,
      avatarBg: CFG.AVATAR_BG[state.players.length % CFG.AVATAR_BG.length],
      cards: [], suspectId: null, roomId: ROOMS[0].id,
      eliminated: false, connected: true, notepad: "",
    });

    socket.emit("joined", { id: socket.id, name: n, stats: getStats(n) });
    addLog(io, state, `🚪 ${n} se unió al lobby.`, "join");
    broadcast(io, state);
  });

  // ── START ────────────────────────────────────────────────
  socket.on("start", () => {
    if (!state.players.find(p => p.id === socket.id)) return;
    const r = startOnlineGame(state);
    if (!r.ok) return socket.emit("err", r.err);
    addLog(io, state, "🕯 La investigación comenzó.", "system");
    addLog(io, state, `Turno de ${currentPlayer(state)?.name}.`, "turn");
    broadcast(io, state);
  });

  // ── MOVE ─────────────────────────────────────────────────
  socket.on("move", ({ roomId } = {}) => {
    const r = doMove(state, socket.id, roomId);
    if (!r.ok) return socket.emit("err", r.err);
    addLog(io, state, `${currentPlayer(state)?.name} → ${r.room.emoji} ${r.room.name} (${state.movesLeft} mov.)`, "move");
    broadcast(io, state);
  });

  // ── SUGGEST ──────────────────────────────────────────────
  socket.on("suggest", ({ suspectId, weaponId } = {}) => {
    const r = doSuggest(state, socket.id, suspectId, weaponId);
    if (!r.ok) return socket.emit("err", r.err);
    const cp = currentPlayer(state);
    addLog(io, state, `🔍 ${cp?.name}: ${r.suspect.name} · ${r.weapon.name} · ${r.room.name}`, "suggest");
    if (r.refutation) {
      socket.emit("refutation", { from: r.refutation.refuterName, card: r.refutation.card });
      const os = io.sockets.sockets.get(r.refutation.refuterId);
      if (os) os.emit("you_refuted", { to: cp?.name });
      addLog(io, state, `${r.refutation.refuterName} refutó la sugestión.`, "refute");
    } else {
      addLog(io, state, `⚠️ Nadie refutó a ${cp?.name}. ¡Pista clave!`, "hint");
    }
    broadcast(io, state);
  });

  // ── ACCUSE ───────────────────────────────────────────────
  socket.on("accuse", ({ suspectId, weaponId, roomId } = {}) => {
    const accused = currentPlayer(state)?.name ?? "?";
    const r = doAccuse(state, socket.id, suspectId, weaponId, roomId);
    if (!r.ok) return socket.emit("err", r.err);
    addLog(io, state, `⚖️ ${accused}: ${IDX.s[suspectId]?.name} · ${IDX.w[weaponId]?.name} · ${IDX.r[roomId]?.name}`, "accuse");

    if (r.correct) {
      addLog(io, state, `🏆 ¡${r.winner.name} resolvió el crimen!`, "win");
      // Actualizar stats
      const st = getStats(r.winner.name);
      st.wins++; st.streak++; st.gamesPlayed++;
      const elapsed = Math.round((Date.now() - (state.startedAt || Date.now())) / 60000);
      if (elapsed < (st.fastestWin || Infinity)) st.fastestWin = elapsed;
      updateLeaderboard(r.winner.name, st.wins * 100, elapsed, st.wins);
      const newAch = checkAchievements(st);
      io.emit("game_over", { winner: r.winner.name, solution: r.solution, correct: true, achievements: newAch });
      io.emit("leaderboard", getLeaderboard());
    } else if (r.allEliminated) {
      addLog(io, state, `💀 Todos eliminados.`, "system");
      io.emit("game_over", { winner: null, solution: r.solution, correct: false, achievements: [] });
    } else {
      addLog(io, state, `❌ Incorrecto. ${r.eliminated.name} eliminado.`, "lose");
      const nx = currentPlayer(state); if (nx) addLog(io, state, `Turno de ${nx.name}.`, "turn");
    }
    broadcast(io, state);
  });

  // ── END TURN ────────────────────────────────────────────
  socket.on("end_turn", () => {
    if (state.phase !== "playing") return;
    const cp = currentPlayer(state);
    if (!cp || cp.id !== socket.id) return socket.emit("err", "No es tu turno.");
    const nx = advanceTurn(state);
    addLog(io, state, `Turno de ${nx?.name ?? "?"}.`, "turn");
    broadcast(io, state);
  });

  // ── NOTEPAD ─────────────────────────────────────────────
  socket.on("notepad_save", ({ notes } = {}) => {
    const p = state.players.find(p => p.id === socket.id);
    if (p) { p.notepad = sanitize(notes, 1000); socket.emit("notepad_saved"); }
  });

  // ── CHAT ────────────────────────────────────────────────
  socket.on("chat", ({ text } = {}) => {
    const p = state.players.find(p => p.id === socket.id); if (!p) return;
    const t = sanitize(text, 200); if (!t) return;
    io.emit("chat_msg", { from: p.name, bg: p.avatarBg, text: t, ts: Date.now() });
  });

  // ── LEADERBOARD REQUEST ──────────────────────────────────
  socket.on("get_leaderboard", () => {
    socket.emit("leaderboard", getLeaderboard());
  });

  // ── RESTART ─────────────────────────────────────────────
  socket.on("restart", () => {
    const ns = resetOnlineState(state.players);
    Object.assign(state, ns);
    io.emit("restarted");
    addLog(io, state, "Sala reiniciada.", "system");
    broadcast(io, state);
  });

  // ── DISCONNECT ──────────────────────────────────────────
  socket.on("disconnect", reason => {
    const idx = state.players.findIndex(p => p.id === socket.id);
    if (idx === -1) return;
    const name = state.players[idx].name;
    if (state.phase === "playing") {
      state.players[idx].connected  = false;
      state.players[idx].eliminated = true;
      const ap = activePlayers(state);
      if (state.turnIdx >= ap.length && ap.length > 0) state.turnIdx = 0;
      if (!ap.length) { state.phase = "lobby"; addLog(io, state, "Partida cancelada.", "system"); }
      else { addLog(io, state, `${name} se desconectó.`, "leave"); const nx = currentPlayer(state); if (nx) addLog(io, state, `Turno de ${nx.name}.`, "turn"); }
    } else {
      state.players.splice(idx, 1);
      addLog(io, state, `${name} abandonó el lobby.`, "leave");
    }
    broadcast(io, state);
    console.log(`[-] ${socket.id} (${name}) ${reason}`);
  });
}

module.exports = { register, broadcast, addLog };

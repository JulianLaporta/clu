/**
 * ═══════════════════════════════════════════════════════════
 *  game/engine.js — Motor puro · Historia · IA · Logros
 *  Sin dependencias de Express/Socket.io
 * ═══════════════════════════════════════════════════════════
 */
"use strict";

const crypto = require("crypto");

// ─────────────────────────────────────────────────────────────
//  UTILIDADES
// ─────────────────────────────────────────────────────────────
const uid      = () => crypto.randomBytes(5).toString("hex");
const pick     = arr => arr[Math.floor(Math.random() * arr.length)];
const sanitize = (s, n = 200) => String(s ?? "").replace(/[<>"'`\\]/g, "").trim().slice(0, n);
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─────────────────────────────────────────────────────────────
//  HISTORIA COMPLETA — La Mansión Blackwood
// ─────────────────────────────────────────────────────────────
const STORY = {
  title: "La Mansión Blackwood",
  subtitle: "Ravensmoor, 1923",

  intro: [
    "La lluvia de octubre golpea los ventanales de la Mansión Blackwood como dedos impacientes sobre un ataúd.",
    "Lord Edmund Blackwood —magnate del acero, coleccionista de secretos ajenos— había convocado a sus seis allegados más cercanos para una cena que él llamó 'de reconciliación'.",
    "Nadie sabía que sería la última.",
    "A las 11:47 PM, un grito desgarró la noche. El reloj del Estudio se detuvo.",
    "Tú llegaste antes que la policía. Eres el Inspector Vance.",
    "Tienes una noche para encontrar la verdad.",
  ],

  victim: {
    name: "Lord Edmund Blackwood",
    age: 67,
    bio: "Fundador de Blackwood Industries. Financió secretamente la mitad del parlamento local y chantajeó a la otra mitad. Semanas antes del crimen descubrió que alguien de su círculo íntimo lo había traicionado durante años y firmó un documento que él mismo llamó 'la sentencia de alguien'.",
    secretLetter: "Inspector: si está leyendo esto, ya es tarde para mí. Guarde este sobre. En él está el nombre del único ser en quien confié... y que me traicionó. La verdad está en el pasillo, detrás del espejo roto.",
  },

  // Reconstrucción cinematográfica del crimen (para el final)
  crimeReconstruction: {
    timeline: [
      { time: "21:00", event: "Lord Blackwood revela que planea cambiar su testamento. Varios invitados se inquietan." },
      { time: "22:15", event: "El culpable entra al Estudio con el pretexto de revisar documentos. Edmund está solo." },
      { time: "22:30", event: "Discusión acalorada. El Lord amenaza con exponer al culpable públicamente." },
      { time: "23:00", event: "El culpable actúa. El arma usada estaba oculta en la habitación hace días." },
      { time: "23:15", event: "El culpable abandona el Estudio, corta la campana del servicio y retorna a su coartada." },
      { time: "23:47", event: "El reloj se detiene. El resto de los invitados escucha el ruido pero nadie actúa hasta las 00:10." },
    ],
  },

  suspects: {
    mustard: {
      name: "Coronel Mostaza", short: "Mostaza", color: "#D4A017", emoji: "🟡",
      room: "library", portrait: "💂",
      background: "Héroe de guerra reconvertido en empresario fallido.",
      motive: "Debe una fortuna a Edmund. La deuda legal desaparece si Edmund muere antes del vencimiento.",
      alibi: "Afirma haber estado leyendo en la biblioteca. Sus huellas están en el pomo del Estudio.",
      secret: "Tiene un pasaporte falso. Planeaba huir al amanecer a la costa.",
      twist: "La deuda tiene una cláusula de extinción por muerte. El coronel la descubrió hace tres semanas.",
      realRole: "Creó el pretexto de la 'cena de reconciliación' junto con Edmund. No sabía que Edmund planeaba tramparle también.",
      clues: [
        "Huellas de botas militares con barro del jardín trasero en el pasillo hacia el Estudio.",
        "Su copa de coñac de hace tres horas sigue intacta. El nervioso no bebe.",
        "Carta a medio terminar en el bolsillo interno: la letra tiembla notablemente.",
      ],
      interrogation: [
        { q: "¿Dónde estaba a las 11:47?",           a: "En la biblioteca. Leyendo. Solo.",               flags: [] },
        { q: "¿Por qué hay barro en sus botas?",      a: "Salí al jardín antes de cenar. A fumar.",        flags: ["suspicious"] },
        { q: "¿Cuánto le debía al Lord?",             a: "Eso son asuntos privados, Inspector.",           flags: ["tension", "lie"] },
        { q: "¿Qué dice la carta de su bolsillo?",    a: "No sé de qué habla.",                           flags: ["lie"] },
        { q: "¿Tenía un pasaporte a otro nombre?",    a: "Eso es una calumnia. Exijo un abogado.",        flags: ["tension", "lie"] },
      ],
    },
    scarlett: {
      name: "Srta. Escarlata", short: "Escarlata", color: "#C0392B", emoji: "🔴",
      room: "conservatory", portrait: "👩",
      background: "Socialité con deudas de juego y un secreto de identidad.",
      motive: "Edmund iba a cambiar el testamento, dejando todo a una fundación anónima.",
      alibi: "Dice haber tocado el piano en el Conservatorio. Las cuerdas estaban frías.",
      secret: "No es la sobrina biológica de Edmund. Él lo descubrió hace dos semanas.",
      twist: "La fundación a la que Edmund iba a donar todo está registrada a nombre de Victoria bajo un alias.",
      realRole: "Visitó al abogado esa tarde. Sabía exactamente lo que perdía y lo que ganaba con la muerte del Lord.",
      clues: [
        "Perfume de lilas —su marca exclusiva— detectado en el Estudio. Ella niega haber entrado.",
        "Su guante izquierdo aparece debajo del escritorio del Lord.",
        "Visitó al abogado de Edmund esa misma tarde para 'aclarar términos legales'.",
      ],
      interrogation: [
        { q: "¿Cuándo vio al Lord por última vez?",   a: "En la cena. Hablamos brevemente.",               flags: [] },
        { q: "¿Cómo llegó su guante al Estudio?",     a: "Debo haberlo perdido antes. Estuve allí por la tarde.", flags: ["suspicious"] },
        { q: "¿Sabía que no era heredera biológica?",  a: "Edmund me quería como a una hija.",              flags: ["tension", "lie"] },
        { q: "¿Por qué visitó al abogado?",            a: "Solo quería entender ciertos términos legales.", flags: ["suspicious"] },
        { q: "¿Las cuerdas del piano estaban frías?",  a: "Hace frío en el Conservatorio. Siempre.",       flags: ["lie"] },
      ],
    },
    plum: {
      name: "Prof. Ciruela", short: "Ciruela", color: "#8E44AD", emoji: "🟣",
      room: "study", portrait: "🧑‍🔬",
      background: "Científico brillante con experimentos en el límite de la legalidad.",
      motive: "Edmund amenazó con publicar sus investigaciones ilegales si no le entregaba la fórmula.",
      alibi: "Estaba en el laboratorio privado. Las cámaras no funcionaban esa noche.",
      secret: "Ha sintetizado un compuesto que simula muerte natural sin dejar rastro toxicológico básico.",
      twist: "El frasco azul vacío que se encuentra en el Estudio no estaba vacío hace dos horas.",
      realRole: "Planeó que Edmund muriera de 'infarto natural'. Nadie iba a sospechar sin la toxicología avanzada.",
      clues: [
        "Frasco de vidrio azul vacío detrás del escritorio del Lord. Olor residual indefinido.",
        "El Lord no presenta heridas visibles. El forense local está completamente desconcertado.",
        "Plum evita de forma deliberada mirar hacia la chimenea del Estudio.",
      ],
      interrogation: [
        { q: "¿Qué contenía ese frasco azul?",        a: "Un experimento fallido. Lo tiré allí.",          flags: ["lie"] },
        { q: "¿Puede un compuesto suyo causar muerte sin dejar rastro?", a: "Teóricamente sí. Pero yo jamás—", flags: ["tension", "suspicious"] },
        { q: "¿Por qué evita mirar la chimenea?",     a: "No la evito. Simplemente hace calor.",           flags: ["lie"] },
        { q: "¿Edmund tenía su fórmula?",              a: "No. Nunca se la di. Me niego a continuar.",     flags: ["tension"] },
        { q: "¿Estaba solo en el laboratorio?",        a: "Siempre trabajo solo. Es mi preferencia.",      flags: ["suspicious"] },
      ],
    },
    peacock: {
      name: "Sra. Pavo Real", short: "Pavo Real", color: "#2471A3", emoji: "🔵",
      room: "hall", portrait: "👩‍💼",
      background: "Secretaria de confianza desde hace veinte años. Lealtad cuestionable.",
      motive: "Edmund descubrió que había estado filtrando información confidencial a la competencia.",
      alibi: "Ordenando documentos en la oficina. El documento más valioso del escritorio ha desaparecido.",
      secret: "Lleva años transfiriendo pequeñas sumas a una cuenta en Suiza. La última: esa mañana.",
      twist: "Los documentos que filtraba no iban a la competencia. Iban a alguien dentro de la mansión.",
      realRole: "Sabía del plan de otro sospechoso y lo encubrió a cambio de su propia protección.",
      clues: [
        "Falta un documento clave del escritorio del Lord. Ella fue la última en entrar.",
        "12 llamadas perdidas del mismo número sin guardar en su teléfono.",
        "Tiene las llaves del armario donde se guarda el revólver de la mansión.",
      ],
      interrogation: [
        { q: "¿Qué documentos ordenaba?",             a: "Los contratos del trimestre. Rutina habitual.",   flags: [] },
        { q: "¿Quién llama 12 veces sin dejar mensaje?", a: "Un número equivocado. Lo ignoro siempre.",   flags: ["lie"] },
        { q: "¿Sabía que iba a ser despedida?",        a: "Edmund era impulsivo. Habría reconsiderado.",   flags: ["tension"] },
        { q: "¿Por qué tiene las llaves del armario?", a: "Las tengo desde hace veinte años. Es mi trabajo.", flags: ["suspicious"] },
        { q: "¿A quién enviaba los documentos realmente?", a: "No enviaba nada. Es una acusación grave.", flags: ["tension", "lie"] },
      ],
    },
    green: {
      name: "Rev. Verde", short: "Verde", color: "#1E8449", emoji: "🟢",
      room: "lounge", portrait: "👨‍⚖️",
      background: "Hombre de fe con un pasado cuestionable y credenciales inventadas.",
      motive: "Edmund prometió donar la mansión a su iglesia. Ayer firmó un contrato diferente.",
      alibi: "Orando en la capilla privada. Hay barro fresco del jardín trasero en sus zapatos.",
      secret: "No es un reverendo ordenado. Edmund lo descubrió hace seis meses y lo chantajeaba.",
      twist: "La 'iglesia' del Reverendo Verde no aparece en ningún registro oficial de ningún país.",
      realRole: "Conoce cada pasadizo secreto de la mansión. Entró al Estudio por la ruta oculta que nadie más conoce.",
      clues: [
        "Barro fresco del jardín trasero en sus zapatos. La capilla tiene suelo de mármol limpio.",
        "Su Biblia abierta en Génesis 4:8: 'Y Caín se levantó contra Abel su hermano'.",
        "Conoce de memoria la disposición de cada habitación, incluyendo los pasadizos secretos.",
      ],
      interrogation: [
        { q: "¿Rezó solo toda la noche?",              a: "Dios siempre acompaña, Inspector.",              flags: [] },
        { q: "¿Por qué hay barro en sus zapatos?",     a: "Caminé por el jardín antes de cenar. Necesitaba aire.", flags: ["suspicious"] },
        { q: "¿Es usted realmente reverendo?",         a: "La fe no necesita papel firmado.",               flags: ["tension", "lie"] },
        { q: "¿Por qué Génesis 4:8?",                  a: "Leo la Biblia completa regularmente.",           flags: ["suspicious"] },
        { q: "¿Conoce los pasadizos de la mansión?",   a: "Edmund me los mostró como amigo. Hace años.",   flags: ["tension"] },
      ],
    },
    white: {
      name: "Sra. Blanca", short: "Blanca", color: "#7F8C8D", emoji: "⚪",
      room: "kitchen", portrait: "👩‍🍳",
      background: "Ama de llaves desde hace treinta años. Invisible, silenciosa, lo sabe todo.",
      motive: "Edmund iba a vender la mansión. Para Isabela, este lugar no es un trabajo. Es su único hogar.",
      alibi: "En la cocina preparando el postre. El postre nunca llegó a la mesa.",
      secret: "Es la madre biológica del primer hijo de Edmund, dado en adopción hace 35 años. Nunca lo perdonó.",
      twist: "El hijo dado en adopción regresó a Ravensmoor hace un año... bajo una identidad diferente.",
      realRole: "Cortó deliberadamente la campana del servicio para que nadie llamara al personal mientras actuaba.",
      clues: [
        "La cuerda de la campana del servicio fue cortada limpiamente esa noche.",
        "Conoce cada pasadizo oculto de la mansión, incluido uno que va directo al Estudio.",
        "Fotografía antigua encontrada en su delantal: Edmund joven, una mujer, un bebé.",
      ],
      interrogation: [
        { q: "¿Por qué el postre no llegó a la mesa?", a: "Me distraje. Lo siento mucho, Inspector.",    flags: ["suspicious"] },
        { q: "¿Conoce los pasadizos secretos?",        a: "Llevo treinta años aquí. Conozco cada grieta.", flags: [] },
        { q: "¿Quién aparece en esa fotografía?",      a: "Mi pasado. No le incumbe para este caso.",     flags: ["tension", "lie"] },
        { q: "¿Sabía que iban a vender la mansión?",   a: "Esta mansión es mi único hogar.",              flags: ["tension"] },
        { q: "¿Cortó usted la campana del servicio?",  a: "¿Por qué habría de hacer eso?",               flags: ["suspicious", "lie"] },
      ],
    },
  },

  rooms: {
    kitchen:      { name: "Cocina",          emoji: "🍽️",  bg: "kitchen",   atm: "Huele a azúcar quemada. El postre nunca llegó. Los cuchillos perfectamente ordenados... excepto uno." },
    ballroom:     { name: "Salón de Baile",  emoji: "🎵",  bg: "ballroom",  atm: "Copas de champagne llenas sobre las mesas. Alguien preparó una celebración. ¿Para cuándo exactamente?" },
    conservatory: { name: "Conservatorio",   emoji: "🌿",  bg: "garden",    atm: "El piano con polvo en casi todas las teclas, excepto en tres. La partitura en el atril está colocada al revés." },
    billiard:     { name: "Sala de Billar",  emoji: "🎱",  bg: "default",   atm: "Partida a medias. Dos jugadores. Uno abandonó de golpe, dejando el taco caído en el suelo." },
    library:      { name: "Biblioteca",      emoji: "📚",  bg: "library",   atm: "Un libro falta en el estante. El hueco revela una caja de madera con candado forzado y papeles quemados." },
    study:        { name: "Estudio",         emoji: "📖",  bg: "study",     atm: "El epicentro del crimen. El reloj detenido a las 11:47. La silla del Lord girada hacia la ventana oscura." },
    lounge:       { name: "Vestíbulo",       emoji: "🛋️", bg: "lounge",    atm: "El sillón favorito del Lord muestra arañazos nuevos. Su gato no sale de debajo del sofá desde las doce." },
    hall:         { name: "Pasillo",         emoji: "🚪",  bg: "mansion",   atm: "La ventana del pasillo está rota por dentro. El vidrio cayó hacia adentro. Las cortinas se mueven." },
    music:        { name: "Sala de Música",  emoji: "🎹",  bg: "default",   atm: "El fonógrafo lleva horas girando. La aguja en el silencio final. Alguien escuchó música mientras el Lord moría." },
  },

  randomEvents: [
    { id: "cat",     text: "El gato del Lord aparece y deposita a tus pies un botón de uniforme militar dorado." },
    { id: "phone",   text: "El teléfono suena tres veces y se corta. Al descolgar: silencio, luego una respiración lenta." },
    { id: "letter",  text: "Nota doblada bajo la alfombra: 'No sigas buscando. Por tu bien.' Sin firma." },
    { id: "thunder", text: "Un relámpago ilumina la ventana. Por un instante, una silueta en el jardín. Al mirar de nuevo: nadie." },
    { id: "mirror",  text: "Al pasar frente al espejo del pasillo, ves que está ligeramente desplazado de la pared. Detrás, un sobre cerrado." },
    { id: "witness", text: "La Sra. White te llama aparte en voz muy baja: 'Yo vi algo. Pero si hablo... me quedaré sin nada.'" },
  ],

  endings: {
    correct: {
      type: "win", title: "La Verdad Prevalece",
      scoreBonus: 500, timeBonus: true,
      text: "El culpable es esposado bajo la lluvia de Ravensmoor mientras los demás invitados observan en silencio. Lord Blackwood no volverá, pero esta noche la justicia tuvo nombre. El Inspector Vance cierra su cuaderno. Hay más casos esperando.",
    },
    correct_secret: {
      type: "secret", title: "La Conspiración al Descubierto",
      scoreBonus: 1000, timeBonus: true,
      text: "No solo resolviste el crimen: encontraste el sobre detrás del espejo y la carta del Lord. Lo que parecía un asesinato es la punta de una conspiración más grande. El caso Blackwood jamás cerrará del todo. Pero esta noche, Inspector, usted marcó la diferencia.",
    },
    wrong: {
      type: "lose", title: "El Error del Inspector",
      scoreBonus: 0,
      text: "La acusación se derrumba. El culpable real observa desde el rincón con una sonrisa apenas perceptible. Cuando la policía llega, ya es tarde. El crimen de Ravensmoor quedará sin resolver... y usted lo sabe.",
    },
    timeout: {
      type: "lose", title: "La Noche Sin Respuestas",
      scoreBonus: 0,
      text: "El amanecer dispersa a los invitados antes de que usted llegue a una conclusión. El caso permanecerá abierto. Pero siente que faltó exactamente una pista más.",
    },
  },
};

// ─────────────────────────────────────────────────────────────
//  CATÁLOGOS
// ─────────────────────────────────────────────────────────────
const SUSPECTS = Object.entries(STORY.suspects).map(([id, s]) => ({ id, ...s }));
const WEAPONS = [
  { id: "candlestick", name: "Candelabro",       emoji: "🕯️" },
  { id: "knife",       name: "Cuchillo",         emoji: "🔪" },
  { id: "pipe",        name: "Tubería de Plomo", emoji: "🔧" },
  { id: "revolver",    name: "Revólver",         emoji: "🔫" },
  { id: "rope",        name: "Cuerda",           emoji: "🪢" },
  { id: "wrench",      name: "Llave Inglesa",    emoji: "🔩" },
];
const ROOMS = Object.entries(STORY.rooms).map(([id, r], i) => {
  const adjs = [
    ["ballroom","study"], ["kitchen","conservatory","billiard"],
    ["ballroom","library"], ["ballroom","library","lounge"],
    ["conservatory","billiard","study","hall"], ["kitchen","library","hall"],
    ["billiard","hall"], ["library","study","lounge","music"], ["hall","conservatory"],
  ];
  const grid = [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]];
  return { id, ...r, r: grid[i][0], c: grid[i][1], adj: adjs[i] };
});

const IDX = {
  s: Object.fromEntries(SUSPECTS.map(x => [x.id, x])),
  w: Object.fromEntries(WEAPONS.map(x  => [x.id, x])),
  r: Object.fromEntries(ROOMS.map(x    => [x.id, x])),
};

const CFG = {
  MAX_PLAYERS:    6,
  MIN_PLAYERS:    2,
  MOVES_PER_TURN: 2,
  LOG_LIMIT:      200,
  AVATAR_BG: ["#6B1A1A","#1A3D6B","#1A5E36","#6B4E1A","#4A1A6B","#1A5E5E"],
  DIFFICULTY: {
    easy:   { turns: 30, suspects: 4, fakeClues: 0, helpInterval: 5 },
    normal: { turns: 22, suspects: 6, fakeClues: 1, helpInterval: 0 },
    hard:   { turns: 16, suspects: 6, fakeClues: 2, helpInterval: 0 },
  },
};

// ─────────────────────────────────────────────────────────────
//  LOGROS
// ─────────────────────────────────────────────────────────────
const ACHIEVEMENTS = [
  { id: "first_case",    name: "Primer Caso",        desc: "Resuelve tu primer caso.",                icon: "🔍", condition: s => s.wins >= 1 },
  { id: "unstoppable",   name: "Imparable",           desc: "Gana 3 casos seguidos.",                  icon: "⚡", condition: s => s.streak >= 3 },
  { id: "ten_wins",      name: "10 Victorias",        desc: "Gana 10 casos en total.",                 icon: "🏆", condition: s => s.wins >= 10 },
  { id: "perfect_case",  name: "Caso Perfecto",       desc: "Gana sin errores de sugestión.",          icon: "💎", condition: s => s.perfectWins >= 1 },
  { id: "speed_demon",   name: "Velocidad Letal",     desc: "Resuelve un caso en menos de 8 turnos.", icon: "⚡", condition: s => s.fastestWin <= 8 },
  { id: "hard_master",   name: "Maestro Profesional", desc: "Gana en dificultad Detective Pro.",       icon: "🔴", condition: s => s.hardWins >= 1 },
  { id: "conspiracy",    name: "La Conspiración",     desc: "Descubre el final secreto.",              icon: "🔐", condition: s => s.secretEndings >= 1 },
  { id: "master",        name: "Maestro del Misterio",desc: "Desbloquea todos los demás logros.",      icon: "👑", condition: s => s.wins>=10&&s.perfectWins>=1&&s.hardWins>=1&&s.secretEndings>=1 },
];

function checkAchievements(stats) {
  const unlocked = [];
  ACHIEVEMENTS.forEach(a => {
    if (!stats.achievements.includes(a.id) && a.condition(stats)) {
      stats.achievements.push(a.id);
      unlocked.push(a);
    }
  });
  return unlocked;
}

// ─────────────────────────────────────────────────────────────
//  LEADERBOARD (en memoria — en producción usar DB)
// ─────────────────────────────────────────────────────────────
const leaderboard = [];

function updateLeaderboard(name, score, time, wins) {
  const existing = leaderboard.find(e => e.name === name);
  if (existing) {
    existing.score    = Math.max(existing.score, score);
    existing.wins     = Math.max(existing.wins, wins);
    existing.bestTime = Math.min(existing.bestTime || Infinity, time);
    existing.updated  = Date.now();
  } else {
    leaderboard.push({ name, score, wins, bestTime: time, updated: Date.now() });
  }
  leaderboard.sort((a, b) => b.score - a.score || a.bestTime - b.bestTime);
  if (leaderboard.length > 100) leaderboard.pop();
}

function getLeaderboard(limit = 20) {
  return leaderboard.slice(0, limit).map((e, i) => ({ rank: i + 1, ...e }));
}

// ─────────────────────────────────────────────────────────────
//  ESTADO ONLINE
// ─────────────────────────────────────────────────────────────
function createOnlineState() {
  return {
    phase:     "lobby",
    players:   [],
    solution:  null,
    turnIdx:   0,
    movesLeft: CFG.MOVES_PER_TURN,
    weaponPos: {},
    log:       [],
    round:     0,
    startedAt: null,
  };
}

function activePlayers(s) { return s.players.filter(p => !p.eliminated && p.connected); }
function currentPlayer(s) { const ap = activePlayers(s); return ap.length ? ap[s.turnIdx % ap.length] : null; }

function publicSnapshot(state, forId) {
  return {
    phase:     state.phase,
    turnId:    currentPlayer(state)?.id ?? null,
    movesLeft: state.movesLeft,
    weaponPos: { ...state.weaponPos },
    round:     state.round,
    players:   state.players.map(p => ({
      id: p.id, name: p.name, avatarBg: p.avatarBg,
      suspectId: p.suspectId, roomId: p.roomId,
      cardCount: p.cards.length, eliminated: p.eliminated, connected: p.connected,
      cards: p.id === forId ? p.cards : [],
    })),
  };
}

function startOnlineGame(state) {
  if (state.phase !== "lobby")                return { ok: false, err: "Partida ya activa." };
  if (state.players.length < CFG.MIN_PLAYERS) return { ok: false, err: `Mínimo ${CFG.MIN_PLAYERS} jugadores.` };
  const sol = { suspect: pick(SUSPECTS), weapon: pick(WEAPONS), room: pick(ROOMS) };
  state.solution = sol;
  const deck = shuffle([
    ...SUSPECTS.filter(s => s.id !== sol.suspect.id).map(s => ({ ...s, cat: "suspect" })),
    ...WEAPONS.filter(w  => w.id !== sol.weapon.id).map(w  => ({ ...w, cat: "weapon" })),
    ...ROOMS.filter(r    => r.id !== sol.room.id).map(r    => ({ ...r, cat: "room" })),
  ]);
  state.players.forEach((p, i) => {
    p.cards = []; p.eliminated = false;
    p.suspectId = SUSPECTS[i % SUSPECTS.length].id;
    p.roomId    = ROOMS[i % ROOMS.length].id;
    p.notepad   = "";
  });
  deck.forEach((c, i) => state.players[i % state.players.length].cards.push(c));
  const rp = shuffle([...ROOMS]);
  WEAPONS.forEach((w, i) => state.weaponPos[w.id] = rp[i % rp.length].id);
  state.phase = "playing"; state.turnIdx = 0;
  state.movesLeft = CFG.MOVES_PER_TURN; state.round = 1;
  state.log = []; state.startedAt = Date.now();
  return { ok: true };
}

function doMove(state, sid, toRoomId) {
  if (state.phase !== "playing")                  return { ok: false, err: "Partida no activa." };
  const cp = currentPlayer(state);
  if (!cp || cp.id !== sid)                       return { ok: false, err: "No es tu turno." };
  if (cp.eliminated)                              return { ok: false, err: "Estás eliminado." };
  if (state.movesLeft <= 0)                       return { ok: false, err: "Sin movimientos este turno." };
  const room = IDX.r[toRoomId]; if (!room)        return { ok: false, err: "Habitación inválida." };
  if (!IDX.r[cp.roomId]?.adj.includes(toRoomId)) return { ok: false, err: `${room.name} no es adyacente.` };
  cp.roomId = toRoomId; state.movesLeft--;
  return { ok: true, room };
}

function doSuggest(state, sid, suspectId, weaponId) {
  if (state.phase !== "playing") return { ok: false, err: "Partida no activa." };
  const cp = currentPlayer(state);
  if (!cp || cp.id !== sid)      return { ok: false, err: "No es tu turno." };
  if (cp.eliminated)             return { ok: false, err: "Estás eliminado." };
  const suspect = IDX.s[suspectId], weapon = IDX.w[weaponId];
  if (!suspect || !weapon)       return { ok: false, err: "Datos inválidos." };
  state.weaponPos[weaponId] = cp.roomId;
  const ap = activePlayers(state), mi = ap.findIndex(p => p.id === sid);
  let ref = null;
  for (let i = 1; i < ap.length; i++) {
    const o = ap[(mi + i) % ap.length];
    const m = o.cards.find(c => c.id === suspectId || c.id === weaponId || c.id === cp.roomId);
    if (m) { ref = { refuterId: o.id, refuterName: o.name, card: m }; break; }
  }
  return { ok: true, suspect, weapon, room: IDX.r[cp.roomId], refutation: ref };
}

function doAccuse(state, sid, suspectId, weaponId, roomId) {
  if (state.phase !== "playing") return { ok: false, err: "Partida no activa." };
  const cp = currentPlayer(state);
  if (!cp || cp.id !== sid)      return { ok: false, err: "No es tu turno." };
  if (cp.eliminated)             return { ok: false, err: "Estás eliminado." };
  const sol = state.solution;
  const correct = sol.suspect.id === suspectId && sol.weapon.id === weaponId && sol.room.id === roomId;
  if (correct) { state.phase = "ended"; return { ok: true, correct: true, winner: cp, solution: sol }; }
  cp.eliminated = true;
  if (!activePlayers(state).length) { state.phase = "ended"; return { ok: true, correct: false, allEliminated: true, solution: sol }; }
  advanceTurn(state);
  return { ok: true, correct: false, allEliminated: false, eliminated: cp };
}

function advanceTurn(state) {
  const ap = activePlayers(state); if (!ap.length) return null;
  state.turnIdx = (state.turnIdx + 1) % ap.length;
  state.movesLeft = CFG.MOVES_PER_TURN; state.round++;
  return currentPlayer(state);
}

function resetOnlineState(existing) {
  const s = createOnlineState();
  existing.filter(p => p.connected).forEach((p, i) => s.players.push({
    id: p.id, name: p.name, avatarBg: CFG.AVATAR_BG[i % CFG.AVATAR_BG.length],
    cards: [], suspectId: null, roomId: ROOMS[0].id,
    eliminated: false, connected: true, notepad: "",
  }));
  return s;
}

// ─────────────────────────────────────────────────────────────
//  ESTADO SINGLE PLAYER
// ─────────────────────────────────────────────────────────────
function createSPState(difficulty = "normal") {
  const dcfg  = CFG.DIFFICULTY[difficulty] ?? CFG.DIFFICULTY.normal;
  const usedS = dcfg.suspects < 6
    ? shuffle([...SUSPECTS]).slice(0, dcfg.suspects)
    : SUSPECTS;
  const sol = { suspect: pick(usedS), weapon: pick(WEAPONS), room: pick(ROOMS) };
  const deck = shuffle([
    ...usedS.filter(s => s.id !== sol.suspect.id).map(s => ({ ...s, cat: "suspect" })),
    ...WEAPONS.filter(w => w.id !== sol.weapon.id).map(w => ({ ...w, cat: "weapon" })),
    ...ROOMS.filter(r  => r.id !== sol.room.id).map(r  => ({ ...r, cat: "room" })),
  ]);
  const npcHands = Array.from({ length: 6 }, () => []);
  deck.forEach((c, i) => npcHands[i % 6].push(c));
  const rp = shuffle([...ROOMS]); const wp = {};
  WEAPONS.forEach((w, i) => wp[w.id] = rp[i % rp.length].id);
  return {
    solution: sol, weaponPos: wp, npcHands, usedS, difficulty, dcfg,
    playerRoom: "hall",
    cluesFound: [], notebook: {}, interrogated: {}, weaponsFound: {},
    accusationMade: false, result: null,
    turnsLeft: dcfg.turns, score: 0, startTime: Date.now(),
    phase: "playing", secretFound: false, eventsFired: [],
    wrongSuggestions: 0, helpCount: 0,
    // Historial de decisiones para el "rebobinado" narrativo
    history: [],
  };
}

function spGetClues(sp, roomId) {
  const clues = [];
  sp.usedS.forEach((s, i) => {
    const data = STORY.suspects[s.id]; if (!data) return;
    (data.clues || []).forEach((t, ci) => {
      const key = `${s.id}_${ci}`, ri = (i * 3 + ci) % ROOMS.length;
      if (ROOMS[ri]?.id === roomId && !sp.cluesFound.includes(key))
        clues.push({ type: "clue", suspectId: s.id, text: t, key });
    });
  });
  WEAPONS.forEach(w => {
    const key = "wpn_" + w.id;
    if (sp.weaponPos[w.id] === roomId && !sp.cluesFound.includes(key))
      clues.push({ type: "weapon", weaponId: w.id, text: `Encuentras ${w.emoji} ${w.name} apoyado contra la pared.`, key });
  });
  if (sp.difficulty === "hard" && Math.random() < .35) {
    const fs = pick(sp.usedS);
    clues.push({ type: "fake", text: `Una nota anónima: "${fs.name} estuvo aquí esta noche."`, key: `fake_${Math.random()}` });
  }
  return clues;
}

function spRefute(sp, suspectId, weaponId, roomId) {
  for (let i = 0; i < sp.npcHands.length; i++) {
    const m = sp.npcHands[i].find(c => c.id === suspectId || c.id === weaponId || c.id === roomId);
    if (m) return { refuterName: SUSPECTS[i]?.short ?? "Sospechoso", card: m };
  }
  return null;
}

module.exports = {
  STORY, SUSPECTS, WEAPONS, ROOMS, IDX, CFG, ACHIEVEMENTS,
  uid, pick, shuffle, sanitize,
  checkAchievements, updateLeaderboard, getLeaderboard,
  createOnlineState, publicSnapshot, activePlayers, currentPlayer,
  startOnlineGame, doMove, doSuggest, doAccuse, advanceTurn, resetOnlineState,
  createSPState, spGetClues, spRefute,
};

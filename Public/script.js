/**
 * ══════════════════════════════════════════════════════════
 *  script.js — La Mansión Blackwood · Premium v6.0
 *
 *  FIX socket.io (triple garantía):
 *  1. socket.io.js cargado con `defer` en <head>
 *  2. `let socket = null` en módulo (NUNCA const en closure)
 *  3. `socket = io()` dentro de window.onload
 *  4. doJoin(), doChat() FUERA de window.onload
 * ══════════════════════════════════════════════════════════
 */
"use strict";

/* ══════════════════════════════════════════════════════════
   CATÁLOGOS (se actualizan desde /api/catalog + /api/story)
══════════════════════════════════════════════════════════ */
let CAT = {
  suspects:[
    {id:"mustard",  name:"Coronel Mostaza", short:"Mostaza",  emoji:"🟡",color:"#D4A017",portrait:"💂",room:"library"},
    {id:"scarlett", name:"Srta. Escarlata", short:"Escarlata",emoji:"🔴",color:"#C0392B",portrait:"👩",room:"conservatory"},
    {id:"plum",     name:"Prof. Ciruela",   short:"Ciruela",  emoji:"🟣",color:"#8E44AD",portrait:"🧑‍🔬",room:"study"},
    {id:"peacock",  name:"Sra. Pavo Real",  short:"Pavo Real",emoji:"🔵",color:"#2471A3",portrait:"👩‍💼",room:"hall"},
    {id:"green",    name:"Rev. Verde",      short:"Verde",    emoji:"🟢",color:"#1E8449",portrait:"👨‍⚖️",room:"lounge"},
    {id:"white",    name:"Sra. Blanca",     short:"Blanca",   emoji:"⚪",color:"#7F8C8D",portrait:"👩‍🍳",room:"kitchen"},
  ],
  weapons:[
    {id:"candlestick",name:"Candelabro",       emoji:"🕯️"},
    {id:"knife",      name:"Cuchillo",         emoji:"🔪"},
    {id:"pipe",       name:"Tubería de Plomo", emoji:"🔧"},
    {id:"revolver",   name:"Revólver",         emoji:"🔫"},
    {id:"rope",       name:"Cuerda",           emoji:"🪢"},
    {id:"wrench",     name:"Llave Inglesa",    emoji:"🔩"},
  ],
  rooms:[
    {id:"kitchen",      name:"Cocina",          emoji:"🍽️",  r:0,c:0,adj:["ballroom","study"],      bg:"bg-kitchen"},
    {id:"ballroom",     name:"Salón de Baile",  emoji:"🎵",  r:0,c:1,adj:["kitchen","conservatory","billiard"],bg:"bg-ballroom"},
    {id:"conservatory", name:"Conservatorio",   emoji:"🌿",  r:0,c:2,adj:["ballroom","library"],     bg:"bg-garden"},
    {id:"billiard",     name:"Sala de Billar",  emoji:"🎱",  r:1,c:0,adj:["ballroom","library","lounge"],bg:"bg-default"},
    {id:"library",      name:"Biblioteca",      emoji:"📚",  r:1,c:1,adj:["conservatory","billiard","study","hall"],bg:"bg-library"},
    {id:"study",        name:"Estudio",         emoji:"📖",  r:1,c:2,adj:["kitchen","library","hall"],bg:"bg-study"},
    {id:"lounge",       name:"Vestíbulo",       emoji:"🛋️", r:2,c:0,adj:["billiard","hall"],         bg:"bg-lounge"},
    {id:"hall",         name:"Pasillo",         emoji:"🚪",  r:2,c:1,adj:["library","study","lounge","music"],bg:"bg-mansion"},
    {id:"music",        name:"Sala de Música",  emoji:"🎹",  r:2,c:2,adj:["hall","conservatory"],    bg:"bg-default"},
  ],
};

let STORY  = { intro:[], suspects:{}, rooms:{}, randomEvents:[], endings:{}, crimeReconstruction:{ timeline:[] } };
let ACHIEV = [];
let IDX    = buildIdx();
function buildIdx(){ return { s:Object.fromEntries(CAT.suspects.map(x=>[x.id,x])), w:Object.fromEntries(CAT.weapons.map(x=>[x.id,x])), r:Object.fromEntries(CAT.rooms.map(x=>[x.id,x])) }; }

/* ══════════════════════════════════════════════════════════
   ESTADO GLOBAL
══════════════════════════════════════════════════════════ */
// Online
let myId=null, myName=null, myTurn=false, myRoomId=null, myStats=null;
/* FIX: módulo-level, asignado en window.onload → io() */
let socket = null;

// Single-player
let SP = null;

// App
let currentMode = null;   // 'sp' | 'online'
let soundEnabled = true;
let darkMode     = true;
let introLines=[], introIdx=0, introChar=0, introTimer=null, introSkipped=false;

// Historial de pantallas para navegación hacia atrás
let screenHistory = [];

/* ══════════════════════════════════════════════════════════
   AUDIO — Web Audio API (sin archivos externos)
══════════════════════════════════════════════════════════ */
let actx = null;
function getCtx(){ if(!actx) actx=new(window.AudioContext||window.webkitAudioContext)(); return actx; }
function tone(freq,type,dur,vol=.14,delay=0){
  if(!soundEnabled)return;
  try{
    const c=getCtx(), o=c.createOscillator(), g=c.createGain();
    o.connect(g); g.connect(c.destination);
    o.type=type; o.frequency.setValueAtTime(freq,c.currentTime+delay);
    g.gain.setValueAtTime(vol,c.currentTime+delay);
    g.gain.exponentialRampToValueAtTime(.001,c.currentTime+delay+dur);
    o.start(c.currentTime+delay); o.stop(c.currentTime+delay+dur);
  }catch(e){}
}
const SFX={
  btn:    ()=>tone(440,"sine",.08,.09),
  clue:   ()=>{tone(523,"sine",.15,.12);tone(659,"sine",.15,.1,.17);tone(784,"sine",.2,.1,.34);},
  win:    ()=>[523,659,784,1047].forEach((f,i)=>tone(f,"sine",.5,.12,i*.15)),
  lose:   ()=>[330,294,247,220].forEach((f,i)=>tone(f,"sawtooth",.3,.08,i*.13)),
  accuse: ()=>{tone(110,"square",.3,.08);tone(80,"square",.4,.08,.22);},
  move:   ()=>tone(330,"sine",.1,.06),
  refute: ()=>{tone(440,"triangle",.12,.1);tone(360,"triangle",.2,.1,.16);},
  event:  ()=>{tone(220,"sine",.1,.1);tone(330,"sine",.15,.08,.13);},
  suggest:()=>tone(495,"triangle",.15,.1),
  ach:    ()=>[660,880,1100].forEach((f,i)=>tone(f,"sine",.25,.12,i*.12)),
  ambient:()=>{ /* simulado con tonos suaves */ tone(80,"sine",2,.03); },
};

/* ══════════════════════════════════════════════════════════
   UTILIDADES DOM
══════════════════════════════════════════════════════════ */
const $    = id => document.getElementById(id);
const mkEl = (t,c='') => { const e=document.createElement(t); if(c)e.className=c; return e; };
const rand = arr => arr[Math.floor(Math.random()*arr.length)];
const shuffA= a => { const b=[...a]; for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];} return b; };
const luma = h => { if(!h||h.length<7)return 50; return .299*parseInt(h.slice(1,3),16)+.587*parseInt(h.slice(3,5),16)+.114*parseInt(h.slice(5,7),16); };

function toast(msg,type='blood'){
  const t=mkEl('div','toast'+(type!=='blood'?' '+type:'')); t.textContent=msg;
  $('toasts').appendChild(t); setTimeout(()=>t?.remove(),3300);
}
function openOv(id){ $(id)?.classList.add('open'); SFX.btn(); }
function closeOv(id){ $(id)?.classList.remove('open'); }
function fillSel(id,items,lbl){ const s=$(id); if(!s)return; s.innerHTML=''; items.forEach(it=>{ const o=document.createElement('option'); o.value=it.id; o.textContent=lbl(it); s.appendChild(o); }); }
function fillAllSels(){
  fillSel('sug-s',CAT.suspects,s=>`${s.emoji} ${s.name}`);
  fillSel('sug-w',CAT.weapons, w=>`${w.emoji} ${w.name}`);
  fillSel('acc-s',CAT.suspects,s=>`${s.emoji} ${s.name}`);
  fillSel('acc-w',CAT.weapons, w=>`${w.emoji} ${w.name}`);
  fillSel('acc-r',CAT.rooms,   r=>`${r.emoji} ${r.name}`);
  fillSel('sp-acc-s',CAT.suspects,s=>`${s.emoji} ${s.name}`);
  fillSel('sp-acc-w',CAT.weapons, w=>`${w.emoji} ${w.name}`);
  fillSel('sp-acc-r',CAT.rooms,   r=>`${r.emoji} ${r.name}`);
}

/* ══════════════════════════════════════════════════════════
   NAVEGACIÓN SPA con historial
══════════════════════════════════════════════════════════ */
function showScreen(id, addToHistory=true){
  const prev = document.querySelector('.screen.active')?.id;
  document.querySelectorAll('.screen').forEach(s=>{ s.classList.remove('active'); s.style.display='none'; });
  const s=$(id); if(!s)return;
  s.style.display='flex';
  requestAnimationFrame(()=>s.classList.add('active','fade-in'));
  if(addToHistory && prev && prev!==id) screenHistory.push(prev);
}
function goBack(){
  if(!screenHistory.length){ showScreen('screen-menu',false); return; }
  const prev=screenHistory.pop(); showScreen(prev,false);
}
function goMenu(){
  SFX.btn();
  if(SP?.phase==='playing'){ showConfirm('¿Salir de la partida?','Los progresos no se guardarán.',()=>{ SP=null; screenHistory=[]; showScreen('screen-menu',false); }); return; }
  screenHistory=[]; showScreen('screen-menu',false);
}
function goLogin(){ SFX.btn(); showScreen('screen-login'); }
function goFree(){  SFX.btn(); buildFreeMode(); showScreen('screen-free'); }
function goDiff(){  SFX.btn(); showScreen('screen-difficulty'); }
function goLeader(){ SFX.btn(); loadLeaderboard(); showScreen('screen-leader'); }
function goArchive(){ SFX.btn(); buildArchive(); showScreen('screen-archive'); }

/* ══════════════════════════════════════════════════════════
   FONDOS POR HABITACIÓN
══════════════════════════════════════════════════════════ */
function setRoomBg(roomId){
  const room=IDX.r[roomId];
  const main=$('s-main'); if(!main)return;
  const bgClass=room?.bg??'bg-default';
  main.className='s-main '+bgClass;
}

/* ══════════════════════════════════════════════════════════
   TEMA OSCURO / CLARO
══════════════════════════════════════════════════════════ */
function toggleTheme(){
  darkMode=!darkMode;
  document.documentElement.setAttribute('data-theme', darkMode?'dark':'light');
  $('theme-btn').textContent=darkMode?'🌙':'☀️';
  SFX.btn();
}

/* ══════════════════════════════════════════════════════════
   TOGGLE SONIDO
══════════════════════════════════════════════════════════ */
function toggleSound(){
  soundEnabled=!soundEnabled;
  $('sound-btn').textContent=soundEnabled?'🔊':'🔇';
  SFX.btn();
}

/* ══════════════════════════════════════════════════════════
   FONDO ANIMADO (calaveras + partículas)
══════════════════════════════════════════════════════════ */
function buildBg(){
  const sb=$('skull-bg'); if(sb){ sb.innerHTML=''; ['💀','☠','💀','☠','💀','💀'].forEach(s=>{ const d=mkEl('div','skull'); d.textContent=s; sb.appendChild(d); }); }
  const pb=$('particles-bg'); if(pb){ pb.innerHTML=''; for(let i=0;i<18;i++){ const p=mkEl('div','particle'); p.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*100}%;--dx:${(Math.random()-.5)*60}px;animation-duration:${6+Math.random()*10}s;animation-delay:${-Math.random()*15}s;`; pb.appendChild(p); } }
}

/* ══════════════════════════════════════════════════════════
   INTRO CINEMATOGRÁFICA
══════════════════════════════════════════════════════════ */
function startIntro(lines){
  introLines=lines; introIdx=0; introChar=0; introSkipped=false;
  $('intro-typed').textContent=''; $('intro-cursor').style.display='inline-block';
  updateDots(); tickType();
}
function tickType(){
  if(introSkipped)return;
  const el=$('intro-typed'), line=introLines[introIdx];
  if(!line){ $('intro-cursor').style.display='none'; $('intro-skip').textContent='[ Toca o pulsa cualquier tecla ]'; return; }
  if(introChar<line.length){ el.textContent+=line[introChar++]; introTimer=setTimeout(tickType,introChar===1?700:24); }
  else{ el.innerHTML+='\n\n'; introIdx++; introChar=0; updateDots(); introTimer=setTimeout(tickType,920); }
}
function updateDots(){ document.querySelectorAll('.intro-dot').forEach((d,i)=>d.classList.toggle('on',i===introIdx)); }
function skipIntro(){ introSkipped=true; clearTimeout(introTimer); SFX.btn(); showScreen('screen-menu',false); }

/* ══════════════════════════════════════════════════════════
   CAPÍTULO INTERSTITIAL
══════════════════════════════════════════════════════════ */
function showChapter(ch, onContinue){
  if(!ch){ onContinue?.(); return; }
  $('ch-label').textContent='La Mansión Blackwood';
  $('ch-title').textContent=ch.title??'—';
  $('ch-text').innerHTML=(ch.lines??[]).map(l=>`<p>${l}</p>`).join('');
  $('ch-continue').onclick=()=>{ SFX.btn(); onContinue?.(); };
  showScreen('screen-chapter');
}

/* ══════════════════════════════════════════════════════════
   CONFIRMACIÓN DE SALIDA
══════════════════════════════════════════════════════════ */
function showConfirm(title, msg, onConfirm){
  $('confirm-title').textContent=title;
  $('confirm-msg').textContent=msg;
  $('confirm-ok').onclick=()=>{ closeOv('confirm-ov'); onConfirm?.(); };
  openOv('confirm-ov');
}

/* ══════════════════════════════════════════════════════════
   LOGROS
══════════════════════════════════════════════════════════ */
function showAchievement(ach){
  SFX.ach();
  const div=mkEl('div','ach-notification');
  div.innerHTML=`<div class="ach-icon">${ach.icon}</div>
    <div class="ach-text">
      <div class="ach-label">🏆 Logro desbloqueado</div>
      <div class="ach-name">${ach.name}</div>
      <div class="ach-desc">${ach.desc}</div>
    </div>`;
  document.body.appendChild(div);
  setTimeout(()=>div?.remove(),4200);
}

function buildAchievementsPanel(unlocked=[]){
  const grid=$('ach-grid'); if(!grid)return; grid.innerHTML='';
  ACHIEV.forEach(a=>{
    const c=mkEl('div','ach-card'+(unlocked.includes(a.id)?' unlocked':' locked'));
    c.innerHTML=`<span class="ach-card-icon">${a.icon}</span><div class="ach-card-name">${a.name}</div>`;
    c.title=a.desc; grid.appendChild(c);
  });
}

/* ══════════════════════════════════════════════════════════
   LEADERBOARD
══════════════════════════════════════════════════════════ */
function loadLeaderboard(){
  const body=$('leader-body'); if(!body)return;
  body.innerHTML='<div class="leader-empty" style="display:flex;align-items:center;gap:8px;justify-content:center;"><span style="animation:spin 1s linear infinite;display:inline-block;">⟳</span> Cargando...</div>';
  fetch('/api/leaderboard').then(r=>r.json()).then(data=>renderLeaderboard(data)).catch(()=>{
    if(socket) socket.emit('get_leaderboard');
  });
}
function renderLeaderboard(data){
  const body=$('leader-body'); if(!body)return;
  if(!data?.length){ body.innerHTML='<div class="leader-empty">Aún no hay datos. ¡Sé el primero!</div>'; return; }
  body.innerHTML='';
  data.forEach(e=>{
    const row=mkEl('div','leader-row rank-'+(e.rank<=3?e.rank:''));
    row.innerHTML=`<div class="l-rank">${e.rank<=3?['🥇','🥈','🥉'][e.rank-1]:e.rank}</div>
      <div class="l-name">${esc(e.name)}</div>
      <div class="l-score">${e.score??0}</div>
      <div class="l-wins">${e.wins??0}</div>
      <div class="l-time">${e.bestTime===Infinity?'—':e.bestTime+'m'}</div>`;
    body.appendChild(row);
  });
}

/* ══════════════════════════════════════════════════════════
   MODO LIBRE — Expediente del Caso
══════════════════════════════════════════════════════════ */
function buildFreeMode(){
  const sc=$('free-suspects'); sc.innerHTML='<h3>🔴 Sospechosos</h3>';
  CAT.suspects.forEach(s=>{ const d=mkEl('div','free-item'); const data=STORY.suspects?.[s.id]; d.innerHTML=`<span class="free-ie">${s.emoji}</span><div class="free-it"><strong>${s.name}</strong><small>${data?.motive??''}</small></div>`; sc.appendChild(d); });
  const wc=$('free-weapons'); wc.innerHTML='<h3>🔧 Armas</h3>';
  CAT.weapons.forEach(w=>{ const d=mkEl('div','free-item'); d.innerHTML=`<span class="free-ie">${w.emoji}</span><div class="free-it"><strong>${w.name}</strong></div>`; wc.appendChild(d); });
  const rc=$('free-rooms'); rc.innerHTML='<h3>🏛 Habitaciones</h3>';
  CAT.rooms.forEach(r=>{ const d=mkEl('div','free-item'); const atm=STORY.rooms?.[r.id]?.atm??''; d.innerHTML=`<span class="free-ie">${r.emoji}</span><div class="free-it"><strong>${r.name}</strong><small>${atm.slice(0,80)}${atm.length>80?'…':''}</small></div>`; rc.appendChild(d); });
}

/* ══════════════════════════════════════════════════════════
   ARCHIVO DEL CASO (bitácora)
══════════════════════════════════════════════════════════ */
function buildArchive(){
  // Víctima
  const vb=$('archive-victim'); if(vb){ vb.innerHTML=`<p style="font-size:.95rem;line-height:1.8;color:var(--text2);font-style:italic;">${STORY.victim?.bio??'Lord Edmund Blackwood. Magnate. Secretos.'}</p>`; }
  // Línea de tiempo
  const tl=$('archive-timeline'); if(tl){
    tl.innerHTML='';
    (STORY.crimeReconstruction?.timeline??[]).forEach(item=>{
      const d=mkEl('div','timeline-item');
      d.innerHTML=`<div class="tl-time">${item.time}</div><div class="tl-dot"></div><div class="tl-text">${item.event}</div>`;
      tl.appendChild(d);
    });
    if(!STORY.crimeReconstruction?.timeline?.length) tl.innerHTML='<p style="color:var(--text3);font-style:italic;">Inicia una partida para desbloquear la línea de tiempo.</p>';
  }
  // Sospechosos
  const sb=$('archive-suspects'); if(sb){
    sb.innerHTML='';
    CAT.suspects.forEach(s=>{
      const data=STORY.suspects?.[s.id]; if(!data)return;
      const c=mkEl('div','suspect-card-a');
      c.innerHTML=`<div class="sc-portrait">${s.portrait??s.emoji}</div><div class="sc-info"><h4 style="color:${s.color}">${s.name}</h4><p>${data.motive??''}</p></div>`;
      sb.appendChild(c);
    });
  }
  // Pistas SP activas
  const cb=$('archive-clues'); if(cb){
    cb.innerHTML='';
    if(SP?.cluesFound?.length){
      SP.cluesFound.filter(k=>!k.startsWith('atm_')&&!k.startsWith('fake_')).forEach(k=>{
        const chip=mkEl('span','clue-chip'); chip.textContent='🔍 Pista registrada'; chip.title=k; cb.appendChild(chip);
      });
    } else {
      cb.innerHTML='<p style="color:var(--text3);font-style:italic;font-size:.85rem;">Examina habitaciones para recopilar pistas.</p>';
    }
  }
}

/* ══════════════════════════════════════════════════════════
   MODO HISTORIA — SINGLE PLAYER
══════════════════════════════════════════════════════════ */
function startStory(diff='normal'){
  SFX.btn(); currentMode='sp';
  const prologue=STORY.chapters?.find?.(c=>c.id==='prologue');
  const ch=prologue??{ title:'Prólogo: La Última Cena', lines:STORY.intro?.length?STORY.intro:["La mansión Blackwood. Una noche de crímenes.","Eres el Inspector Vance.","Tienes esta noche para resolver el caso."] };
  showChapter(ch, ()=>{
    SP=createSP(diff); buildSPBoard(); buildSPNotebook(); buildSPWeapons();
    setRoomBg('hall');
    narrate(`<p class="narr-para"><span style="color:var(--gold)">☁ Ravensmoor — 11:52 PM</span><br/><br/>La lluvia golpea los ventanales mientras usted cruza el umbral. El mayordomo lo recibe con una vela temblorosa. Tiene <strong>${SP.turnsLeft} turnos</strong> antes de que el amanecer disperse la evidencia.</p>`);
    narrate(`<p class="narr-sys">— Muévase, examine habitaciones, interrogue sospechosos y acuse al culpable. —</p>`);
    if(diff==='easy') narrate(`<p class="narr-sys" style="color:var(--jade2)">💡 MODO FÁCIL: ${SP.usedS.length} sospechosos. Recibirá ayudas automáticas.</p>`);
    if(diff==='hard') narrate(`<p class="narr-sys" style="color:var(--blood2)">⚠ DETECTIVE PRO: Pistas engañosas activas. Sin ayudas. Tiempo limitado.</p>`);
    spRefreshActions(); spUpdateStats();
    showScreen('screen-story');
    if(Math.random()<.4) setTimeout(triggerEvent,3000);
  });
}

function createSP(diff='normal'){
  const DC={easy:{turns:30,suspects:4},normal:{turns:22,suspects:6},hard:{turns:16,suspects:6}}[diff]||{turns:22,suspects:6};
  const usedS=DC.suspects<6?shuffA([...CAT.suspects]).slice(0,DC.suspects):CAT.suspects;
  const sol={suspect:rand(usedS),weapon:rand(CAT.weapons),room:rand(CAT.rooms)};
  const deck=shuffA([...usedS.filter(s=>s.id!==sol.suspect.id).map(s=>({...s,cat:'suspect'})),...CAT.weapons.filter(w=>w.id!==sol.weapon.id).map(w=>({...w,cat:'weapon'})),...CAT.rooms.filter(r=>r.id!==sol.room.id).map(r=>({...r,cat:'room'}))]);
  const npc=Array.from({length:6},()=>[]); deck.forEach((c,i)=>npc[i%6].push(c));
  const rp=shuffA([...CAT.rooms]); const wp={};
  CAT.weapons.forEach((w,i)=>wp[w.id]=rp[i%rp.length].id);
  return { solution:sol,weaponPos:wp,npcHands:npc,usedS,diff,DC,
    playerRoom:'hall',cluesFound:[],notebook:{},interrogated:{},weaponsFound:{},
    accusationMade:false,result:null,turnsLeft:DC.turns,
    score:0,startTime:Date.now(),phase:'playing',
    secretFound:false,eventsFired:[],helpCount:0,wrongSug:0 };
}

function narrate(html){
  const box=$('s-narrative'); const d=document.createElement('div'); d.innerHTML=html;
  box.appendChild(d); requestAnimationFrame(()=>box.scrollTop=box.scrollHeight);
}

function spUpdateStats(){
  if(!SP)return;
  $('sp-turns').textContent=SP.turnsLeft;
  $('sp-score').textContent=SP.score;
  $('sp-clues').textContent=SP.cluesFound.length;
  if(SP.diff==='easy'&&SP.turnsLeft%5===0&&SP.turnsLeft>0&&SP.helpCount<4){
    SP.helpCount++;
    const sol=SP.solution;
    const tips=['sospechoso','arma','habitación'];
    const tip=tips[SP.helpCount-1];
    const val=tip==='sospechoso'?sol.suspect.name:tip==='arma'?sol.weapon.name:sol.room.name;
    setTimeout(()=>narrate(`<div class="narr-event"><div class="narr-event-tag">💡 AYUDA AUTOMÁTICA</div>Su instinto le dice que el ${tip} podría ser <strong>${val}</strong>.</div>`),600);
  }
}

function buildSPBoard(){
  const board=$('sp-board'); if(!board)return; board.innerHTML='';
  [...CAT.rooms].sort((a,b)=>a.r!==b.r?a.r-b.r:a.c-b.c).forEach(room=>{
    const isCur=room.id===SP?.playerRoom;
    const isReach=SP?.playerRoom&&IDX.r[SP.playerRoom]?.adj.includes(room.id)&&SP?.phase==='playing';
    const cell=mkEl('div','mini-cell'+(isCur?' cur':isReach?' reach':''));
    const ico=mkEl('div','mc-icon'); ico.textContent=room.emoji;
    const nm=mkEl('div','mc-name'); nm.textContent=room.name;
    const toks=mkEl('div','mc-toks');
    CAT.weapons.forEach(w=>{ if(SP?.weaponPos[w.id]===room.id){ const t=mkEl('span','mc-w'); t.textContent=w.emoji; t.title=w.name; toks.appendChild(t); }});
    cell.appendChild(ico); cell.appendChild(nm); cell.appendChild(toks);
    if(isReach) cell.addEventListener('click',()=>spMove(room.id));
    board.appendChild(cell);
  });
}

function buildSPNotebook(){
  const nb=$('sp-nb'); if(!nb)return; nb.innerHTML='';
  SP.usedS.forEach(s=>{
    const data=SP.notebook[s.id]||{clues:[]};
    const cnt=(data.clues||[]).length;
    const div=mkEl('div','nb-s'+(data.cleared?' cleared':'')+(cnt>0?' noted':''));
    div.innerHTML=`<div class="nb-s-row"><span>${s.emoji}</span><span class="nb-s-name">${s.name}</span>${cnt?`<span class="nb-s-cnt">${cnt}</span>`:''}</div><div class="nb-s-notes">${data.clues?.slice(-2).join(' · ')||'Sin pistas aún'}</div>`;
    nb.appendChild(div);
  });
  const inv=$('sp-inv'); if(inv){ inv.innerHTML=''; SP.cluesFound.filter(k=>!k.startsWith('atm_')&&!k.startsWith('fake_')).forEach(()=>{ const c=mkEl('span','clue-chip'); c.textContent='🔍'; inv.appendChild(c); }); }
}

function buildSPWeapons(){
  const el=$('sp-weapons'); if(!el)return; el.innerHTML='';
  CAT.weapons.forEach(w=>{ const f=SP?.weaponsFound[w.id]; const d=mkEl('div','nb-w'+(f?' found':'')); d.innerHTML=`${w.emoji} ${w.name}<span class="nb-w-loc">${f?IDX.r[f]?.name??'':'?'}</span>`; el.appendChild(d); });
}

function spRefreshActions(){
  if(!SP||SP.phase!=='playing')return;
  const mg=$('sp-move-g'); if(!mg)return;
  Array.from(mg.querySelectorAll('.act-btn')).forEach(b=>b.remove());
  (IDX.r[SP.playerRoom]?.adj??[]).forEach(rid=>{
    const r=IDX.r[rid]; if(!r)return;
    const b=mkEl('button','act-btn act-move'); b.innerHTML=`${r.emoji} ${r.name}`; b.onclick=()=>spMove(rid); mg.appendChild(b);
  });
  const ig=$('sp-inter-g'); if(!ig)return;
  Array.from(ig.querySelectorAll('.act-btn')).forEach(b=>b.remove());
  SP.usedS.forEach(s=>{ const b=mkEl('button','act-btn act-interrog'); b.innerHTML=`${s.emoji} ${s.short}`; b.onclick=()=>spInterrogate(s.id); ig.appendChild(b); });
}

function spMove(roomId){
  if(!SP||SP.phase!=='playing')return;
  const room=IDX.r[roomId]; if(!room)return;
  SP.playerRoom=roomId; SP.turnsLeft--; SP.score+=2; SFX.move();
  SP.history.push({ type:'move', roomId, ts:Date.now() });
  narrate(`<div class="narr-action">Se desplaza hacia <strong>${room.emoji} ${room.name}</strong>.</div>`);
  const atm=STORY.rooms?.[roomId]?.atm;
  if(atm) narrate(`<p class="narr-para" style="font-style:italic;color:var(--text2)">${atm}</p>`);
  setRoomBg(roomId);
  buildSPBoard(); spRefreshActions(); spUpdateStats();
  if(Math.random()<.22&&!SP.eventsFired.includes(roomId)) triggerEvent();
  spCheckTurns();
}

function spExamine(){
  if(!SP||SP.phase!=='playing')return;
  const rId=SP.playerRoom; SP.turnsLeft--; SP.score+=5;
  const clues=getSPClues(rId); let found=false;
  clues.forEach(cl=>{
    if(SP.cluesFound.includes(cl.key))return;
    SP.cluesFound.push(cl.key); found=true;
    if(cl.type==='clue'){
      SP.score+=15; SFX.clue();
      if(!SP.notebook[cl.suspectId]) SP.notebook[cl.suspectId]={clues:[]};
      SP.notebook[cl.suspectId].clues.push(cl.text);
      narrate(`<div class="narr-clue new"><div class="clue-tag">🔍 PISTA — ${IDX.s[cl.suspectId]?.name??'?'}</div>${cl.text}</div>`);
      toast('¡Nueva pista!','gold'); buildSPNotebook();
    } else if(cl.type==='weapon'){
      SP.score+=10; SFX.clue();
      SP.weaponsFound[cl.weaponId]=rId;
      narrate(`<div class="narr-weapon">${cl.text}</div>`);
      buildSPWeapons(); buildSPBoard();
    } else if(cl.type==='fake'){
      narrate(`<div class="narr-fake"><div class="clue-tag">📄 NOTA (fiabilidad dudosa)</div>${cl.text}</div>`);
    }
  });
  if(!found) narrate(`<p class="narr-sys">No encuentras nada nuevo en ${IDX.r[rId]?.name}.</p>`);
  if(SP.cluesFound.length>=8&&!SP.secretFound){
    SP.secretFound=true; SP.score+=50; SFX.event();
    narrate(`<div class="narr-event"><div class="narr-event-tag">✨ DESCUBRIMIENTO SECRETO</div>Entre los papeles encuentras un sobre sellado con el sello de Blackwood. Dentro: una carta dirigida a usted, Inspector. Esto cambia todo.</div>`);
  }
  spUpdateStats(); spCheckTurns();
}

function getSPClues(roomId){
  const clues=[];
  SP.usedS.forEach((s,i)=>{
    const data=STORY.suspects?.[s.id]; if(!data)return;
    (data.clues||[]).forEach((t,ci)=>{
      const key=`${s.id}_${ci}`, ri=(i*3+ci)%CAT.rooms.length;
      if(CAT.rooms[ri]?.id===roomId&&!SP.cluesFound.includes(key)) clues.push({type:'clue',suspectId:s.id,text:t,key});
    });
  });
  CAT.weapons.forEach(w=>{ const key='wpn_'+w.id; if(SP.weaponPos[w.id]===roomId&&!SP.cluesFound.includes(key)) clues.push({type:'weapon',weaponId:w.id,text:`Encuentras ${w.emoji} ${w.name} apoyado contra la pared.`,key}); });
  if(SP.diff==='hard'&&Math.random()<.35){ const fs=rand(SP.usedS); clues.push({type:'fake',text:`Una nota anónima menciona a "${fs.name}" esta noche.`,key:`fake_${Math.random()}`}); }
  return clues;
}

function spInterrogate(suspectId){
  if(!SP||SP.phase!=='playing')return;
  const s=IDX.s[suspectId]; if(!s)return;
  const qs=STORY.suspects?.[suspectId]?.interrogation??[{q:"¿Dónde estaba?",a:"En mis aposentos.",flags:[]}];
  $('sp-inter-title').innerHTML=`${s.portrait??s.emoji} Interrogatorio — ${s.name}`;
  const body=$('sp-inter-body'); body.innerHTML='';
  qs.forEach((qa,i)=>{
    const div=mkEl('div','narr-dialogue'+(qa.flags?.includes('suspicious')?' sus':'')+(qa.flags?.includes('lie')?' lie':'')+(qa.flags?.includes('tension')?' ten':''));
    const already=(SP.interrogated[suspectId]||[]).includes(i);
    div.innerHTML=`<div class="d-who" style="color:${s.color}">${s.emoji} ${s.name}</div><div class="d-q">— ${qa.q}</div><div class="d-a">"${qa.a}"</div>${qa.flags?.includes('lie')?'<div class="d-flag flag-lie">⚠ Posible MENTIRA detectada</div>':''}${qa.flags?.includes('suspicious')?'<div class="d-flag flag-sus">⚡ Comportamiento SOSPECHOSO</div>':''}`;
    const btn=mkEl('button','act-btn act-ghost'); btn.style='font-size:.55rem;padding:4px 8px;margin-top:7px;'; btn.textContent=already?'✓ Registrado':'📝 Registrar en informe'; btn.disabled=already;
    btn.onclick=()=>{
      if(!SP.interrogated[suspectId]) SP.interrogated[suspectId]=[];
      if(!SP.interrogated[suspectId].includes(i)){
        SP.interrogated[suspectId].push(i); SP.turnsLeft--; SP.score+=8;
        if(qa.flags?.includes('lie')) SP.score+=20;
        if(qa.flags?.includes('suspicious')) SP.score+=12;
        SFX.clue();
        SP.history.push({type:'interrogate',suspectId,qi:i,ts:Date.now()});
        narrate(`<div class="narr-dialogue${qa.flags?.includes('lie')?' lie':''}${qa.flags?.includes('suspicious')?' sus':''}${qa.flags?.includes('tension')?' ten':''}"><div class="d-who" style="color:${s.color}">${s.emoji} ${s.name}</div><div class="d-q">— ${qa.q}</div><div class="d-a">"${qa.a}"</div>${qa.flags?.includes('lie')?'<div class="d-flag flag-lie">⚠ POSIBLE MENTIRA</div>':''}${qa.flags?.includes('suspicious')?'<div class="d-flag flag-sus">⚡ SOSPECHOSO</div>':''}</div>`);
        btn.disabled=true; btn.textContent='✓ Registrado';
        spUpdateStats(); buildSPNotebook(); spCheckTurns();
      }
    };
    div.appendChild(btn); body.appendChild(div);
  });
  openOv('sp-inter-ov');
}

function spDeduce(){
  if(!SP||SP.phase!=='playing')return;
  const rId=SP.playerRoom, sId=rand(SP.usedS).id, wId=rand(CAT.weapons).id;
  SP.turnsLeft--; SP.score+=3; SFX.suggest();
  narrate(`<div class="narr-action">🔍 Sugestión: <strong>${IDX.s[sId]?.name}</strong> + <strong>${IDX.w[wId]?.name}</strong> en <strong>${IDX.r[rId]?.name}</strong>.</div>`);
  let ref=null;
  for(let i=0;i<SP.npcHands.length;i++){
    const m=SP.npcHands[i].find(c=>c.id===sId||c.id===wId||c.id===rId);
    if(m){ref={name:CAT.suspects[i]?.short??'?',card:m};break;}
  }
  if(ref){
    SP.score+=10; SFX.refute();
    narrate(`<div class="narr-clue new"><div class="clue-tag">REFUTACIÓN — ${ref.name}</div>Muestra la carta: <strong>${ref.card.emoji??''} ${ref.card.name}</strong> → Esta opción queda descartada.</div>`);
    if(ref.card.cat==='suspect'&&SP.notebook[ref.card.id]){SP.notebook[ref.card.id].cleared=true;buildSPNotebook();}
  } else {
    SP.score+=30;
    narrate(`<div class="narr-action" style="border-color:var(--gold)">⚠ <strong>Nadie pudo refutar.</strong> Combinación muy cercana a la solución.</div>`);
  }
  spUpdateStats(); spCheckTurns();
}

function triggerEvent(){
  const events=STORY.randomEvents??[]; if(!events.length)return;
  const ev=rand(events); if(SP.eventsFired.includes(ev.id))return;
  SP.eventsFired.push(ev.id); SP.score+=8; SFX.event();
  narrate(`<div class="narr-event"><div class="narr-event-tag">⚡ EVENTO</div>${ev.text}</div>`);
}

function spCheckTurns(){ if(SP.turnsLeft<=0&&SP.phase==='playing'&&!SP.accusationMade) spTimeout(); }

function spTimeout(){
  SP.phase='ended'; SP.result='timeout';
  SFX.lose();
  const e=STORY.endings?.timeout??{title:"Sin Tiempo",scoreBonus:0,text:"El caso permanece abierto."};
  showGameOver({type:'lose',title:e.title,sub:'El tiempo se agotó.',ending:e.text,solution:SP.solution,score:SP.score,mode:'sp',showRecon:true});
}

function openSPAccuse(){ fillAllSels(); openOv('sp-acc-ov'); }

function doSPAccuse(){
  if(!SP||SP.phase!=='playing')return;
  const sId=$('sp-acc-s').value, wId=$('sp-acc-w').value, rId=$('sp-acc-r').value;
  closeOv('sp-acc-ov');
  SP.phase='ended'; SP.accusationMade=true;
  const sol=SP.solution;
  const ok=sol.suspect.id===sId&&sol.weapon.id===wId&&sol.room.id===rId;
  SP.result=ok?'correct':'wrong';
  const isSecret=ok&&SP.secretFound&&SP.cluesFound.length>=8;
  const endKey=isSecret?'correct_secret':SP.result;
  const endData=STORY.endings?.[endKey]??STORY.endings?.[SP.result]??{title:'Fin',scoreBonus:0,text:''};
  SP.score+=endData.scoreBonus??0;
  if(ok){ SFX.win(); } else { SFX.lose(); }
  narrate(`<div class="narr-action">⚖️ Acusación: <strong>${IDX.s[sId]?.name}</strong> · <strong>${IDX.w[wId]?.name}</strong> · <strong>${IDX.r[rId]?.name}</strong></div>`);
  showGameOver({
    type:ok?(isSecret?'secret':'win'):'lose',
    title:endData.title, sub:ok?'La verdad sale a la luz.':'El culpable escapa.',
    ending:endData.text, solution:sol, score:SP.score, mode:'sp',
    showRecon:!ok,
  });
}

/* ══════════════════════════════════════════════════════════
   RECONSTRUCCIÓN CINEMATOGRÁFICA DEL CRIMEN
══════════════════════════════════════════════════════════ */
function showReconstruction(solution){
  const box=$('recon-body'); if(!box)return;
  const sol=solution;
  const data=STORY.suspects?.[sol.suspect.id];
  box.innerHTML='';

  // Quién fue
  const reveal=mkEl('div','recon-reveal');
  reveal.innerHTML=`<div class="recon-reveal-label">EL CULPABLE</div>
    <strong style="font-size:1.1rem;color:${sol.suspect.color}">${sol.suspect.emoji} ${sol.suspect.name}</strong><br/>
    <span style="font-size:.9rem;color:var(--text2);font-style:italic;">${data?.motive??'Motivo desconocido.'}</span>`;
  box.appendChild(reveal);

  // Cómo lo hizo
  const how=mkEl('div','recon-reveal');
  how.innerHTML=`<div class="recon-reveal-label">EL ARMA USADA</div>
    <strong style="font-size:1.1rem;color:var(--gold2)">${sol.weapon.emoji} ${sol.weapon.name}</strong><br/>
    <span style="font-size:.88rem;color:var(--text2);font-style:italic;">${data?.twist??'El arma fue colocada con premeditación.'}</span>`;
  box.appendChild(how);

  // Dónde
  const where=mkEl('div','recon-reveal');
  where.innerHTML=`<div class="recon-reveal-label">EL LUGAR</div>
    <strong style="font-size:1.1rem;color:var(--jade2)">${sol.room.emoji} ${sol.room.name}</strong>`;
  box.appendChild(where);

  // Línea de tiempo
  const tl=STORY.crimeReconstruction?.timeline??[];
  if(tl.length){
    const tlBox=mkEl('div'); tlBox.innerHTML='<div class="recon-reveal-label" style="margin-bottom:10px;">LO QUE REALMENTE OCURRIÓ</div>';
    tl.forEach(item=>{
      const sc=mkEl('div','recon-scene');
      sc.innerHTML=`<div class="recon-scene-time">${item.time}</div>${item.event}`;
      tlBox.appendChild(sc);
    });
    box.appendChild(tlBox);
  }

  // Pistas ignoradas
  if(SP?.cluesFound!=null){
    const allSuspectClues=(STORY.suspects?.[sol.suspect.id]?.clues??[]);
    const ignoredClues=allSuspectClues.filter((_,i)=>!SP.cluesFound.includes(`${sol.suspect.id}_${i}`));
    if(ignoredClues.length){
      const ig=mkEl('div','recon-reveal');
      ig.innerHTML=`<div class="recon-reveal-label">PISTAS QUE IGNORASTE</div>
        ${ignoredClues.map(c=>`<div style="font-size:.85rem;color:var(--text2);font-style:italic;padding:4px 0;border-bottom:1px solid var(--border);">• ${c}</div>`).join('')}`;
      box.appendChild(ig);
    }
  }

  openOv('recon-ov');
}

/* ══════════════════════════════════════════════════════════
   MODO ONLINE
   FIX: doJoin y doChat en módulo → acceden a `socket` global
══════════════════════════════════════════════════════════ */
function doJoin(){
  const name=$('o-name-input').value.trim();
  if(!name){ $('login-err').textContent='Ingresa un nombre.'; return; }
  if(!socket||!socket.connected){ $('login-err').textContent='Sin conexión al servidor.'; return; }
  $('login-err').textContent=''; SFX.btn();
  socket.emit('join',{name});
}

function doChat(){
  const inp=$('o-chat-in'); const text=inp.value.trim(); if(!text)return;
  socket.emit('chat',{text}); inp.value=''; SFX.btn();
}

function renderOnlineState(snap){
  const me=snap.players.find(p=>p.id===myId);
  myTurn=snap.turnId===myId; myRoomId=me?.roomId??null;
  const ph=$('o-phase');
  ph.className={lobby:'ph-lobby',playing:'ph-playing',ended:'ph-ended'}[snap.phase]??'ph-lobby';
  ph.textContent={lobby:'LOBBY',playing:'EN JUEGO',ended:'FINALIZADO'}[snap.phase]??snap.phase;
  $('o-f-players').textContent=snap.players.length;
  const tp=snap.players.find(p=>p.id===snap.turnId);
  $('o-f-turn').textContent=tp?.name??'—';
  $('o-f-moves').textContent=snap.phase==='playing'?snap.movesLeft:'—';
  const tb=$('o-tb'), tbi=$('o-tb-icon'), tbt=$('o-tb-text');
  if(snap.phase==='playing'){
    if(myTurn){tb.className='my-turn';tbi.textContent='⚡';tbt.textContent='¡Es tu turno!';}
    else{tb.className='';tbi.textContent='⏳';tbt.textContent=`Turno de ${tp?.name??'…'}`;}
    $('o-moves-fill').style.width=((snap.movesLeft/2)*100)+'%';
  } else {tb.className='';tbi.textContent=snap.phase==='lobby'?'🔍':'🏁';tbt.textContent=snap.phase==='lobby'?'Esperando inicio…':'Partida finalizada';}
  // Jugadores
  const list=$('o-players'); list.innerHTML='';
  snap.players.forEach(p=>{
    const isAct=p.id===snap.turnId&&snap.phase==='playing';
    const row=mkEl('div','p-row'+(isAct?' is-turn':'')+(p.eliminated?' elim':''));
    const av=mkEl('div','p-av'); av.style.background=p.avatarBg; av.style.color=luma(p.avatarBg)>128?'#000':'#fff'; av.textContent=p.name.charAt(0).toUpperCase();
    const info=mkEl('div','p-info'); const nm=mkEl('div','p-name'); nm.textContent=p.name+(p.eliminated?' ☠':'');
    const sub=mkEl('div','p-sub'); sub.textContent=(IDX.r[p.roomId]?.name??'—')+(IDX.s[p.suspectId]?' · '+IDX.s[p.suspectId].emoji:'');
    info.appendChild(nm); info.appendChild(sub); row.appendChild(av); row.appendChild(info);
    if(isAct) row.appendChild(mkEl('div','turn-gem'));
    list.appendChild(row);
  });
  renderOnlineBoard(snap);
  if(me?.cards?.length>0){ const grid=$('o-cards'); grid.innerHTML=''; me.cards.forEach((c,i)=>{ const el=buildCardEl(c); el.style.animationDelay=(i*55)+'ms'; grid.appendChild(el); }); }
  const elim=me?.eliminated??false, play=snap.phase==='playing';
  $('o-btn-start').disabled  =snap.phase!=='lobby'||snap.players.length<2;
  $('o-btn-suggest').disabled=!myTurn||elim||!play;
  $('o-btn-accuse').disabled =!myTurn||elim||!play;
  $('o-btn-end').disabled    =!myTurn||elim||!play;
}

function buildOnlineBoard(){
  const board=$('o-grid'); board.innerHTML='';
  [...CAT.rooms].sort((a,b)=>a.r!==b.r?a.r-b.r:a.c-b.c).forEach(room=>{
    const cell=mkEl('div','room-cell '+room.bg); cell.dataset.rid=room.id;
    const ico=mkEl('div','room-icon'); ico.textContent=room.emoji;
    const toks=mkEl('div','room-toks');
    const nm=mkEl('div','room-name'); nm.textContent=room.name;
    cell.appendChild(ico); cell.appendChild(toks); cell.appendChild(nm);
    cell.addEventListener('click',()=>{ if(socket) socket.emit('move',{roomId:room.id}); });
    board.appendChild(cell);
  });
}

function renderOnlineBoard(snap){
  const myRoom=IDX.r[myRoomId], adj=new Set(myRoom?.adj??[]);
  const canMove=myTurn&&snap.phase==='playing'&&snap.movesLeft>0&&!snap.players.find(p=>p.id===myId)?.eliminated;
  document.querySelectorAll('#o-grid .room-cell').forEach(cell=>{
    const rId=cell.dataset.rid; const isCur=rId===myRoomId, isReach=canMove&&adj.has(rId);
    cell.className='room-cell '+(IDX.r[rId]?.bg??'bg-default')+(isCur?' c-cur':'')+(isReach?' c-reach':'')+(!isCur&&!isReach&&snap.phase==='playing'?' c-block':'');
    const toks=cell.querySelector('.room-toks'); toks.innerHTML='';
    snap.players.filter(p=>p.roomId===rId).forEach(p=>{ const t=mkEl('div','p-tok'+(p.id===myId?' me':'')); t.style.background=p.avatarBg; t.style.color=luma(p.avatarBg)>128?'#000':'#fff'; t.textContent=p.name.charAt(0).toUpperCase(); t.title=p.name+(p.eliminated?' ☠':''); toks.appendChild(t); });
    if(snap.weaponPos) CAT.weapons.forEach(w=>{ if(snap.weaponPos[w.id]===rId){ const t=mkEl('div','w-tok'); t.textContent=w.emoji; t.title=w.name; toks.appendChild(t); }});
  });
}

function buildCardEl(c){
  const el=mkEl('div','card-it'); const cmap={suspect:'cat-s',weapon:'cat-w',room:'cat-r'}; const clbl={suspect:'Sospechoso',weapon:'Arma',room:'Habitación'};
  const cat=mkEl('div','c-cat '+(cmap[c.cat]??'')); cat.textContent=clbl[c.cat]??'Carta';
  const ico=mkEl('div','c-emoji'); ico.textContent=c.emoji??'';
  const nm=mkEl('div','c-name'); nm.textContent=c.name;
  el.appendChild(cat); el.appendChild(ico); el.appendChild(nm); return el;
}

const LCSS={system:'ls',join:'ls',leave:'ls',turn:'lt',move:'lm',suggest:'lsg',refute:'lrf',hint:'lhi',accuse:'lac',win:'lw',lose:'ll',info:'li'};
function appendLog(e){ const p=mkEl('p','cl '+(LCSS[e.type]??'li')); p.textContent=e.msg; const log=$('o-chat-log'); log.appendChild(p); log.scrollTop=log.scrollHeight; while(log.children.length>300)log.removeChild(log.firstChild); }
function sysLog(msg){ appendLog({msg,type:'system'}); }

/* ══════════════════════════════════════════════════════════
   GAME OVER
══════════════════════════════════════════════════════════ */
function showGameOver({type,title,sub,ending,solution,score,mode,showRecon=false}){
  const card=$('go-card'), t=$('go-title');
  card.className='go-card '+(type==='win'||type==='secret'?'win':'lose');
  if(type==='secret') card.classList.add('secret');
  $('go-emoji').textContent=type==='win'?'🏆':type==='secret'?'🔐':'💀';
  t.className='go-title '+(type==='win'||type==='secret'?'w':'l');
  if(type==='secret') t.classList.add('s');
  t.textContent=title; $('go-sub').textContent=sub;
  $('go-sol').innerHTML=`
    <div class="go-sol-row"><span class="go-sol-label">Culpable</span><span class="go-sol-val">${solution.suspect.emoji??''} ${solution.suspect.name}</span></div>
    <div class="go-sol-row"><span class="go-sol-label">Arma</span><span class="go-sol-val">${solution.weapon.emoji??''} ${solution.weapon.name}</span></div>
    <div class="go-sol-row"><span class="go-sol-label">Lugar</span><span class="go-sol-val">${solution.room.emoji??''} ${solution.room.name}</span></div>`;
  $('go-ending').textContent=ending||'';
  $('go-score').textContent=score!=null?`⭐ Puntuación: ${score}`:'';
  $('go-recon-btn').style.display=showRecon?'block':'none';
  $('go-recon-btn').onclick=()=>showReconstruction(solution);
  $('go-restart').onclick=mode==='sp'?goDiff:()=>socket?.emit('restart');
  $('go-archive-btn').style.display=mode==='sp'?'block':'none';
  $('go-archive-btn').onclick=()=>goArchive();
  $('gameover').classList.add('open');
  if(mode==='online') $('o-btn-restart').style.display='block';
}

/* ══════════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════════ */
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

/* ══════════════════════════════════════════════════════════
   WINDOW.ONLOAD — Único punto de entrada
══════════════════════════════════════════════════════════ */
window.onload = () => {

  buildBg();

  // Cargar datos del servidor
  Promise.all([
    fetch('/api/catalog').then(r=>r.json()).catch(()=>null),
    fetch('/api/story').then(r=>r.json()).catch(()=>null),
    fetch('/api/achievements').then(r=>r.json()).catch(()=>[]),
  ]).then(([cat,story,ach])=>{
    if(cat){ CAT=cat; IDX=buildIdx(); fillAllSels(); }
    if(story) STORY=story;
    if(ach?.length) ACHIEV=ach;
    buildBg();
    const lines=STORY.intro?.length?STORY.intro:["La Mansión Blackwood.","Una noche. Un crimen. Una verdad.","Eres el Inspector Vance.","Tienes esta noche."];
    startIntro(lines);
  }).catch(()=>{
    fillAllSels();
    startIntro(["La Mansión Blackwood. Una noche de crímenes.","Eres el Inspector Vance.","Encuentra al culpable."]);
  });

  /* ── SOCKET.IO ─────────────────────────────────────────
     FIX: io() llamado aquí, dentro de onload.
     socket.io.js ya cargó (defer en <head>).
     socket es let en módulo → doJoin/doChat lo acceden sin closure.
  ─────────────────────────────────────────────────────── */
  socket = io({ reconnectionAttempts:5, reconnectionDelay:2000, timeout:10000 });

  socket.on('connect',       ()=>console.log('[WS] conectado'));
  socket.on('connect_error', e =>console.warn('[WS] error:',e.message));
  socket.on('disconnect',    r =>console.warn('[WS] desconectado:',r));

  socket.on('joined', ({id,name,stats,reconnected})=>{
    myId=id; myName=name; myStats=stats; currentMode='online';
    buildOnlineBoard(); fillAllSels();
    $('o-self').textContent=`🕵️ Det. ${name}`;
    showScreen('screen-online');
    sysLog(reconnected?`Reconectado como ${name}.`:`Bienvenido, ${name}.`);
    if(stats?.achievements?.length) buildAchievementsPanel(stats.achievements);
  });

  socket.on('err',   msg=>{ toast(msg); $('login-err').textContent=msg; });
  socket.on('state', snap=>renderOnlineState(snap));
  socket.on('log',   entry=>appendLog(entry));

  socket.on('chat_msg', ({from,bg,text})=>{
    const p=mkEl('p','cl'); const sp=mkEl('span','c-from'); sp.style.color=bg; sp.textContent=from+': ';
    p.appendChild(sp); p.appendChild(document.createTextNode(text));
    const log=$('o-chat-log'); log.appendChild(p); log.scrollTop=log.scrollHeight;
  });

  socket.on('refutation', ({from,card})=>{
    $('refut-from').textContent=`${from} te muestra una carta:`; $('refut-card').textContent=`${card.emoji??''} ${card.name}`;
    SFX.refute(); openOv('refut-ov');
  });
  socket.on('you_refuted', ({to})=>sysLog(`Mostraste una carta a ${to}.`));

  socket.on('game_over', ({winner,solution,correct,achievements=[]})=>{
    if(correct) SFX.win(); else SFX.lose();
    achievements.forEach(a=>setTimeout(()=>showAchievement(a),800));
    showGameOver({
      type:   winner?(winner===myName?'win':'win'):'lose',
      title:  winner?(winner===myName?'¡Resolviste el Caso!':winner+' resolvió el caso'):'El Crimen Quedó Impune',
      sub:    winner?(winner===myName?'Tu mente detective es implacable.':'Otro detective llegó primero.'):'Todos eliminados.',
      ending: winner?(STORY.endings?.correct?.text??''):(STORY.endings?.wrong?.text??''),
      solution, score:null, mode:'online', showRecon:!correct,
    });
  });

  socket.on('leaderboard', data=>renderLeaderboard(data));

  socket.on('restarted', ()=>{
    $('gameover').classList.remove('open');
    $('o-btn-restart').style.display='none';
    $('o-cards').innerHTML='<span style="color:var(--text3);font-style:italic;font-size:.8rem;">Las cartas aparecerán al iniciar.</span>';
    $('o-notepad').value=''; $('o-chat-log').innerHTML='';
    sysLog('Sala reiniciada.');
  });

  /* ── BOTONES ── */
  $('o-login-btn').onclick   = doJoin;
  $('o-name-input').addEventListener('keydown', e=>e.key==='Enter'&&doJoin());
  $('o-chat-in').addEventListener('keydown',   e=>e.key==='Enter'&&doChat());
  $('o-chat-send').onclick   = doChat;
  $('o-btn-start').onclick   = ()=>{ SFX.btn(); socket.emit('start'); };
  $('o-btn-suggest').onclick = ()=>{ fillAllSels(); openOv('sug-ov'); };
  $('o-btn-accuse').onclick  = ()=>{ fillAllSels(); openOv('acc-ov'); };
  $('o-btn-end').onclick     = ()=>{ SFX.btn(); socket.emit('end_turn'); };
  $('o-btn-restart').onclick = ()=>socket.emit('restart');
  $('o-np-save').onclick     = ()=>{ socket.emit('notepad_save',{notes:$('o-notepad').value}); $('o-np-save').textContent='✓'; setTimeout(()=>$('o-np-save').textContent='Guardar',1500); };

  $('sug-confirm').onclick   = ()=>{ SFX.suggest(); socket.emit('suggest',{suspectId:$('sug-s').value,weaponId:$('sug-w').value}); closeOv('sug-ov'); };
  $('acc-confirm').onclick   = ()=>{ SFX.accuse(); socket.emit('accuse',{suspectId:$('acc-s').value,weaponId:$('acc-w').value,roomId:$('acc-r').value}); closeOv('acc-ov'); };
  $('sp-acc-confirm').onclick= doSPAccuse;
  $('refut-close').onclick   = ()=>closeOv('refut-ov');
  $('go-menu').onclick       = goMenu;
  $('recon-close').onclick   = ()=>closeOv('recon-ov');
  $('confirm-cancel').onclick= ()=>closeOv('confirm-ov');

  // Tema y sonido
  $('theme-btn').onclick=toggleTheme;
  $('sound-btn').onclick=toggleSound;

  // Cerrar overlays al clic fuera
  document.querySelectorAll('.overlay').forEach(ov=>ov.addEventListener('click',e=>{ if(e.target===ov) ov.classList.remove('open'); }));

  // Skip intro con tecla o toque
  document.addEventListener('keydown',   e=>{ if($('screen-intro')?.classList.contains('active')) skipIntro(); });
  document.addEventListener('touchstart',e=>{ if($('screen-intro')?.classList.contains('active')) skipIntro(); },{passive:true});
};

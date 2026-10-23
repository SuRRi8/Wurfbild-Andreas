/* Handball Scoring App 1.0.0 */
(function(){
'use strict';

/* ================= helpers ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const PCT = ' %';
const APP_VERSION = '1.0.0';
// Inside claude.ai the viewer provides cloud storage; as a stand-alone web app everything stays on the device.
const IN_CLAUDE = !!(window.claude && typeof window.claude.use === 'function');
const LOCAL_STATE = IN_CLAUDE ? 'local' : 'device';

const ZONES = {
  LA:{s:'LA', name:'Linksaußen'}, RL:{s:'RL', name:'Rückraum links'}, RM:{s:'RM', name:'Rückraum Mitte'},
  RR:{s:'RR', name:'Rückraum rechts'}, RA:{s:'RA', name:'Rechtsaußen'},
  DL:{s:'DL', name:'Durchbruch links'}, DM:{s:'DM', name:'Durchbruch Mitte'}, DR:{s:'DR', name:'Durchbruch rechts'},
  KM:{s:'KM', name:'Kreis'},
  '7M':{s:'7m', name:'7-Meter'}
};
const AREAS = ['LA','RL','RM','RR','RA','DL','DM','DR'];        // Zonen mit Fläche auf dem Feld
const ZORDER = ['LA','RL','DL','RM','DM','DR','RR','RA','KM','7M'];
const OZN = ['drüber links','drüber Mitte','drüber rechts','links vorbei','rechts vorbei'];   // Zonen außerhalb des Tores (Sicht vom Feld)
const RES = {S:'Gehalten', G:'Tor', M:'Vorbei'};
const COLN = ['ganz links','links','halblinks','halbrechts','rechts','ganz rechts'];
const ROWN = ['oben','Mitte','unten'];
const NCELL = 18;
const cellName = i => ROWN[Math.floor(i / 6)] + ' ' + COLN[i % 6];

/* ================= court geometry (decimetres; origin = goal centre on goal line, y into the court) ================= */
const W = 100, H = 144, POST = 15, WING = 58, BACK = 20, NEAR = 80;
function dD(x, y){ const ax = Math.abs(x); return ax <= POST ? Math.abs(y) : Math.hypot(ax - POST, y); }
function dir(phi){ const r = phi * Math.PI / 180; return [Math.sin(r), Math.cos(r)]; }
function pointAt(phi, r){ const [dx, dy] = dir(phi); let lo = 0, hi = 400; for (let i = 0; i < 40; i++){ const m = (lo + hi) / 2; if (dD(dx*m, dy*m) < r) lo = m; else hi = m; } return [dx*lo, dy*lo]; }
function borderAt(phi){ const [dx, dy] = dir(phi); const t = Math.min(dx === 0 ? Infinity : W / Math.abs(dx), dy <= 0 ? Infinity : H / dy); return [dx*t, dy*t]; }
function dCurve(r, a, b){ const n = Math.max(2, Math.ceil(Math.abs(b - a) / 2)); const out = []; for (let i = 0; i <= n; i++) out.push(pointAt(a + (b - a) * i / n, r)); return out; }
function zoneOf(x, y){
  const phi = Math.atan2(x, Math.max(y, 0.01)) * 180 / Math.PI;
  if (Math.abs(phi) >= WING) return x < 0 ? 'LA' : 'RA';
  const side = phi < -BACK ? 0 : phi > BACK ? 2 : 1;
  if (dD(x, y) < NEAR) return ['DL','DM','DR'][side];   // 6–8 m: Durchbruch (Kreis wird per Knopf markiert)
  return ['RL','RM','RR'][side];                        // from 8 m: Rückraum
}
const f1 = n => (Math.round(n * 10) / 10).toString();
const polyD = pts => 'M' + pts.map(p => f1(p[0]) + ',' + f1(p[1])).join('L') + 'Z';
const lineD = pts => 'M' + pts.map(p => f1(p[0]) + ',' + f1(p[1])).join('L');
const ZPOLY = {
  LA: polyD([[0,0], borderAt(-WING), [-W,0]]),
  RA: polyD([[0,0], borderAt(WING), [W,0]]),
  DL: polyD([[0,0], ...dCurve(NEAR, -WING, -BACK)]),
  DM: polyD([[0,0], ...dCurve(NEAR, -BACK, BACK)]),
  DR: polyD([[0,0], ...dCurve(NEAR, BACK, WING)]),
  RL: polyD([pointAt(-WING,NEAR), borderAt(-WING), [-W,H], borderAt(-BACK), ...dCurve(NEAR, -BACK, -WING)]),
  RM: polyD([pointAt(-BACK,NEAR), borderAt(-BACK), borderAt(BACK), ...dCurve(NEAR, BACK, -BACK)]),
  RR: polyD([pointAt(WING,NEAR), borderAt(WING), [W,H], borderAt(BACK), ...dCurve(NEAR, BACK, WING)])
};
const ZBOUND = [
  lineD([pointAt(-WING,60), borderAt(-WING)]), lineD([pointAt(WING,60), borderAt(WING)]),
  lineD([pointAt(-BACK,60), borderAt(-BACK)]), lineD([pointAt(BACK,60), borderAt(BACK)]),
  lineD(dCurve(NEAR, -WING, WING))
].map(d => `<path class="c-zb" d="${d}"/>`).join('');
const pDL = pointAt(-40, 44), pDR = pointAt(40, 44);
const ZLABEL = {LA:[-89,10], RA:[89,10], RL:[-66,100], RM:[0,114], RR:[66,100], DM:[0,30], DL:[Math.round(pDL[0]), Math.round(pDL[1])], DR:[Math.round(pDR[0]), Math.round(pDR[1])]};

const COURT_BASE = `
<defs><pattern id="netp" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><path class="c-netl" d="M0,0L2.4,2.4M2.4,0L0,2.4"/></pattern></defs>
<rect class="c-run" x="-106" y="-18" width="212" height="162" rx="3"/>
<rect class="c-floor" x="-100" y="0" width="200" height="144"/>
<path class="c-area" d="M-75,0A60,60 0 0 0 -15,60L15,60A60,60 0 0 0 75,0Z"/>`;
const COURT_LINES = `
<path class="c-line" d="M-100,0L100,0M-100,0L-100,144M100,0L100,144"/>
<path class="c-line" d="M-75,0A60,60 0 0 0 -15,60L15,60A60,60 0 0 0 75,0"/>
<path class="c-line c-dash" d="M-100,29.58A90,90 0 0 0 -15,90L15,90A90,90 0 0 0 100,29.58"/>
<path class="c-line" d="M-5,70L5,70"/>
<path class="c-line" d="M-1,40L1,40"/>
<rect class="c-net" x="-15" y="-10" width="30" height="10"/>
<path class="c-goalb" d="M-15,0L15,0"/><path class="c-goals" d="M-15,0L15,0"/>
<rect class="c-post" x="-16" y="-1" width="2" height="2"/><rect class="c-post" x="14" y="-1" width="2" height="2"/>`;

/* ================= stats helpers ================= */
// n = Würfe aufs Tor (gehalten + Tor); "vorbei" wird extra gezählt und geht nicht in die Quote ein
function agg(list){ let s = 0, g = 0, m = 0; for (const x of list){ if (x.r === 'S') s++; else if (x.r === 'G') g++; else m++; } const n = s + g; return {n, s, g, m, all: n + m, p: n ? Math.round(100 * s / n) : null}; }
const pctTxt = a => a.p == null ? '–' : a.p + PCT;
function groupBy(list, fn){ const m = new Map(); for (const x of list){ const k = fn(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; }
function zoneStats(list){ const o = {}; for (const z of ZORDER) o[z] = agg(list.filter(s => s.z === z)); return o; }
function heatClass(a){ if (!a.n) return ''; return a.p >= 40 ? 'h-good' : a.p >= 25 ? 'h-mid' : 'h-bad'; }
function topCell(list){ const c = [...groupBy(list.filter(s => s.gz != null && s.r !== 'M'), s => s.gz)].sort((a, b) => b[1].length - a[1].length)[0]; return c ? {name:cellName(c[0]), n:c[1].length} : null; }
const normOpp = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
// a shot is incomplete when the shooter or the goal / outside zone is missing
const noNr = s => s.n == null;
const noZone = s => s.r === 'M' ? s.oz == null : s.gz == null;
const byTime = (a, b) => (a.gd || '').localeCompare(b.gd || '') || a.t - b.t;

/* ================= state ================= */
const K = {settings:'hbsa:v1:settings', games:'hbsa:v1:games', current:'hbsa:v1:current', tomb:'hbsa:v1:tomb', backup:'hbsa:v1:lastBackup'};
const LS = (() => { try { const k = '__hbsa'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch (e) { return null; } })();
function lsGet(k, d){ try { const v = LS && LS.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function lsSet(k, v){ try { if (!LS) return false; LS.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

const DEFAULT_SETTINGS = {keepers:[{id:'k1', name:'', nr:1}, {id:'k2', name:'', nr:12}], updated:0};
const S = {
  settings: null, games: {}, currentId: null,
  view: 'capture', sel: {}, lastId: null, addOpen: false, edit: null, pzAvail: [], restoreMsg: '',
  f: {h:'all', k:'all'}, sv: 'all', pn: null, pz: null, scope: 'game',
  sheet: false, confirmDel: null, csv: null,
  sync: 'boot', remoteDone: false, formTouched: false
};
const SYNC_TEXT = {
  device:'Auf diesem Gerät gespeichert',
  boot:'Speicher wird verbunden …', saved:'Gespeichert (Cloud + dieses Gerät)', saving:'Speichert …',
  offline:'Offline – lokal gesichert, wird nachgeholt', local:'Nur auf diesem Gerät gespeichert',
  error:'Cloud-Speichern abgelehnt – lokal gesichert', none:'Nicht gespeichert – Speicher nicht verfügbar'
};

function normSettings(s){
  if (!s || !Array.isArray(s.keepers)) return null;
  const keepers = s.keepers.filter(k => k && k.id).map(k => ({id:String(k.id), name:String(k.name || '').slice(0, 24), nr: Number.isInteger(+k.nr) ? +k.nr : 0}));
  if (!keepers.length) return null;
  return {keepers, updated: +s.updated || 0};
}
function normGame(g){
  if (!g || typeof g !== 'object' || !g.id) return null;
  const v2 = g.v >= 2;   // Version 1 hatte ein 3x3-Torraster: diese Torzonen werden verworfen
  const shots = Array.isArray(g.shots) ? g.shots.filter(s => s && s.id && RES[s.r] && s.z).map(s => {
    const x = +s.x || 0, y = +s.y || 0;
    const z = s.z === '7M' || s.z === 'KM' ? s.z : zoneOf(x, y);
    const gz = v2 && Number.isInteger(s.gz) && s.gz >= 0 && s.gz < NCELL && s.r !== 'M' ? s.gz : null;
    return {id:String(s.id), t:+s.t || 0, h: s.h === 2 ? 2 : 1, k: s.k == null ? null : String(s.k), x, y, z,
      n: Number.isInteger(s.n) ? s.n : null, gz, oz: s.r === 'M' && Number.isInteger(s.oz) && s.oz >= 0 && s.oz < OZN.length ? s.oz : null, r: s.r, gs: !!s.gs};
  }) : [];
  return {
    v:3, id:String(g.id), opp:String(g.opp || 'Gegner').slice(0, 40), date:String(g.date || ''),
    roster: Array.isArray(g.roster) ? [...new Set(g.roster.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 99))].sort((a,b)=>a-b) : [],
    half: g.half === 2 ? 2 : 1, keeperId: g.keeperId == null ? null : String(g.keeperId),
    shots, created: +g.created || 0, updated: +g.updated || 0, example: !!g.example
  };
}
const cur = () => S.currentId ? S.games[S.currentId] || null : null;
const sortedGames = () => Object.values(S.games).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.created - a.created);
function ensureCurrent(){
  if (!cur()){ const l = sortedGames(); S.currentId = l.length ? l[0].id : null; }
  const g = cur();
  if (g && !S.settings.keepers.some(k => k.id === g.keeperId)) g.keeperId = S.settings.keepers[0] ? S.settings.keepers[0].id : null;
}
function keeper(id){ return S.settings.keepers.find(k => k.id === id) || null; }
function kShort(k){ return k.name ? `#${k.nr} ${k.name}` : `TW #${k.nr}`; }
function kLabel(id){ if (id == null) return 'ohne Zuordnung'; const k = keeper(id); return k ? kShort(k) : 'gelöschte TW'; }
function todayISO(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function deDate(iso, short){ const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return ''; return short ? `${m[3]}.${m[2]}.` : `${m[3]}.${m[2]}.${m[1]}`; }
function parseNums(str){ return [...new Set(String(str || '').split(/[^0-9]+/).filter(Boolean).map(Number).filter(n => n >= 0 && n <= 99))].sort((a, b) => a - b); }

/* ================= persistence: local first, cloud (artifact db) when available ================= */
let db = null, DL = null, merged = false;
const pending = new Map(); let flushTimer = null, flushing = false, failCount = 0;
let tomb = new Set(lsGet(K.tomb, []));

function persistLocal(){ const ok = lsSet(K.games, S.games); lsSet(K.current, S.currentId); return ok; }
function saveGame(g){ g.updated = Date.now(); persistLocal(); queueRemote('games/' + g.id, () => S.games[g.id] ? clone(S.games[g.id]) : null); }
function saveSettings(){ S.settings.updated = Date.now(); lsSet(K.settings, S.settings); queueRemote('config/team', () => clone(S.settings)); }
function setSync(st){ S.sync = st; const d = document.getElementById('sdot'); if (d){ d.className = 'sdot ' + st; d.title = SYNC_TEXT[st]; } const t = document.getElementById('synctext'); if (t) t.textContent = SYNC_TEXT[st]; const d2 = document.getElementById('sdot2'); if (d2) d2.className = 'sdot ' + st; }
function queueRemote(path, getBody){
  pending.set(path, getBody);
  if (!db){ if (S.remoteDone) setSync(LS ? LOCAL_STATE : 'none'); return; }
  setSync('saving'); scheduleFlush(700);
}
function scheduleFlush(ms){ clearTimeout(flushTimer); flushTimer = setTimeout(flush, ms); }
async function flush(){
  if (!db || !merged || flushing) return;
  flushing = true; let failed = false, fatal = null;
  try {
    for (const [path, getBody] of Array.from(pending)){
      pending.delete(path);
      const body = getBody();
      try {
        if (body === null){ await db.doc(path).delete(); const id = path.split('/')[1]; if (tomb.delete(id)) lsSet(K.tomb, [...tomb]); }
        else await db.doc(path).set(body);
      } catch (e){
        const c = e && e.code;
        if (c === 'invalid_argument' || c === 'transform_error' || c === 'quota_exceeded') fatal = 'error';
        else if (c === 'revoked' || c === 'not_granted' || c === 'capability_disabled' || c === 'capability_removed'){ db = null; fatal = LS ? LOCAL_STATE : 'none'; }
        else { if (!pending.has(path)) pending.set(path, getBody); failed = true; }
      }
      if (!db) break;
    }
  } finally { flushing = false; }
  if (fatal){ setSync(fatal); return; }
  if (failed){ failCount++; setSync('offline'); scheduleFlush(Math.min(30000, 4000 * failCount)); return; }
  failCount = 0;
  if (pending.size) scheduleFlush(250); else setSync('saved');
}
async function mergeRemote(){
  const snap = await db.collection('games').get();
  const remote = {};
  for (const d of snap.docs){ if (d.exists){ const g = normGame(clone(d.data())); if (g) remote[d.id] = g; } }
  for (const id of tomb){ if (remote[id]) delete remote[id]; pending.set('games/' + id, () => null); }
  for (const id in remote){ const l = S.games[id]; if (!l || remote[id].updated > l.updated) S.games[id] = remote[id]; }
  for (const id in S.games){ if (!remote[id] || S.games[id].updated > remote[id].updated) pending.set('games/' + id, () => S.games[id] ? clone(S.games[id]) : null); }
  const c = await db.doc('config/team').get();
  const rc = c.exists ? normSettings(clone(c.data())) : null;
  if (rc && rc.updated > S.settings.updated) S.settings = rc;
  else if (S.settings.updated && (!rc || S.settings.updated > rc.updated)) pending.set('config/team', () => clone(S.settings));
  persistLocal(); lsSet(K.settings, S.settings);
  merged = true;
}
async function initRemote(){
  let ns = null;
  try { ns = (window.claude && typeof window.claude.use === 'function') ? await window.claude.use('db') : null; } catch (e){ ns = null; }
  if (!ns){ S.remoteDone = true; setSync(LS ? LOCAL_STATE : 'none'); afterLoad(); return; }
  db = ns;
  let attempt = 0;
  const tryMerge = async () => {
    try {
      await mergeRemote();
      if (pending.size){ setSync('saving'); scheduleFlush(200); } else setSync('saved');
      S.remoteDone = true; afterLoad();
    } catch (e){
      const c = e && e.code;
      if (c === 'revoked' || c === 'not_granted' || c === 'capability_disabled' || c === 'capability_removed'){ db = null; S.remoteDone = true; setSync(LS ? LOCAL_STATE : 'none'); afterLoad(); return; }
      setSync('offline'); if (!S.remoteDone){ S.remoteDone = true; afterLoad(); }
      attempt++; setTimeout(tryMerge, Math.min(60000, 6000 * attempt));
    }
  };
  tryMerge();
}
function afterLoad(){
  if (!cur() && S.formTouched){
    // the coach already started filling in a new game: don't swap the screen under their fingers
    renderBar(); const p = main.querySelector('.empty .fine'); if (p) p.textContent = ''; return;
  }
  ensureCurrent();
  render();
}

/* ================= rendering ================= */
const bar = $('#bar'), main = $('#main'), sheet = $('#sheet'), toastEl = $('#toast');

function render(){ renderBar(); renderMain(); if (S.sheet) renderSheet(); }

function renderBar(){
  const g = cur();
  if (!g){
    bar.innerHTML = `<button class="game-btn" data-act="sheet"><span class="sdot ${S.sync}" id="sdot" title="${esc(SYNC_TEXT[S.sync])}"></span><b>Spiele &amp; Team</b><span class="chev" aria-hidden="true">▾</span></button>`;
    return;
  }
  const A = agg(g.shots);
  const ks = S.settings.keepers;
  bar.innerHTML = `
    <button class="game-btn" data-act="sheet" aria-label="Spiele und Team öffnen">
      <span class="sdot ${S.sync}" id="sdot" title="${esc(SYNC_TEXT[S.sync])}"></span>
      <span class="vs">vs.</span><b>${esc(g.opp)}</b>${g.example ? '<span class="pill">Beispiel</span>' : ''}<span class="chev" aria-hidden="true">▾</span>
    </button>
    <div class="seg" role="group" aria-label="Halbzeit">${[1,2].map(h => `<button class="${g.half === h ? 'on' : ''}" data-act="half" data-h="${h}" aria-pressed="${g.half === h}">${h}. HZ</button>`).join('')}</div>
    <div class="seg" role="group" aria-label="Torhüterin im Tor">${ks.map(k => { const a = agg(g.shots.filter(s => s.k === k.id)); const on = g.keeperId === k.id; return `<button class="${on ? 'on' : ''}" data-act="keeper" data-k="${esc(k.id)}" aria-pressed="${on}"><span class="kn">${esc(kShort(k))}</span><small>${a.s}/${a.n}</small></button>`; }).join('')}</div>
    <div class="score" aria-label="Paraden ${A.s} von ${A.n} Würfen aufs Tor"><span class="lbl">Paraden</span><b>${A.s}</b><span class="of">/ ${A.n}</span><span class="pct">${pctTxt(A)}</span></div>
    <div class="seg" role="tablist" aria-label="Ansicht">
      <button class="${S.view === 'capture' ? 'on' : ''}" data-act="view" data-v="capture" role="tab" aria-selected="${S.view === 'capture'}">Erfassen</button>
      <button class="${S.view === 'stats' ? 'on' : ''}" data-act="view" data-v="stats" role="tab" aria-selected="${S.view === 'stats'}">Auswertung</button>
    </div>`;
}

let viewKey = '';
function renderMain(){
  const g = cur();
  const key = S.view + '|' + S.sv + '|' + S.currentId + '|' + S.pn;
  const keep = key === viewKey ? [...main.querySelectorAll('[data-scroll]')].map(n => [n.dataset.scroll, n.scrollTop]) : [];
  viewKey = key;
  if (!g) renderEmpty();
  else if (S.view === 'stats'){ renderStats(g); revealPick(); } else renderCapture(g);
  for (const [k, t] of keep){ const n = main.querySelector(`[data-scroll="${k}"]`); if (n) n.scrollTop = t; }
}

function renderEmpty(){
  main.innerHTML = `<div class="empty"><div class="empty-in">
    <h1>Würfe aufs Tor erfassen</h1>
    <p>Lege ein Spiel an. Danach tippst du bei jedem Wurf die Position aufs Feld, wählst optional die Werferin und speicherst mit <b>Gehalten</b> oder <b>Tor</b>. Fehlwürfe tippst du direkt in die Zonen neben und über dem Tor.</p>
    ${newGameCard('e')}
    <p class="fine">${S.remoteDone ? '' : 'Gespeicherte Spiele werden geladen …'}</p>
    <p class="fine">Spiele aus einer Sicherung übernehmen? <button class="linkbtn" data-act="restore">Sicherung laden</button></p>
  </div></div>`;
}

/* o: {id, shots, mode:'cap'|'heat'|'player', zs, half, sel, lastId, focusN, pz} */
function courtSVG(o){
  const heat = o.mode === 'heat' || o.mode === 'player';
  const parts = [`<svg id="${o.id}" class="court${heat ? ' heat' : ''}" viewBox="-106 -18 212 162" preserveAspectRatio="xMidYMid meet" aria-label="${o.mode === 'cap' ? 'Spielfeld: Wurfposition antippen' : o.mode === 'edit' ? 'Abwurfposition: antippen zum Ändern' : o.mode === 'player' ? 'Abwurfpositionen: Zone antippen zum Filtern' : 'Spielfeld mit Würfen'}">`, COURT_BASE];
  const maxN = Math.max(1, ...AREAS.map(z => o.zs[z].n));
  for (const z of AREAS){
    let cls = 'zone', style = '';
    if (!heat){ if (o.selz === z) cls += ' sel'; }
    else { const a = o.zs[z]; const hc = heatClass(a); if (hc){ cls += ' ' + hc; style = ` style="fill-opacity:${(0.32 + 0.45 * a.n / maxN).toFixed(2)}"`; } }
    parts.push(`<path class="${cls}" d="${ZPOLY[z]}"${style}/>`);
  }
  parts.push(COURT_LINES, ZBOUND);
  if (o.pz && ZPOLY[o.pz]) parts.push(`<path class="zone-pick" d="${ZPOLY[o.pz]}"/>`);
  parts.push(`<circle class="m7 ${o.selz === '7M' || o.pz === '7M' ? 'sel' : ''}" cx="0" cy="70" r="6"/>`);
  for (const s of o.shots){
    if (s.z === '7M') continue;
    let dim = '';
    if (o.mode === 'cap'){ if (o.focusN != null) dim = s.n === o.focusN ? '' : ' dim2'; else if (s.h !== o.half) dim = ' dim'; }
    if (o.mode === 'player' && o.pz && s.z !== o.pz) dim = ' dim';
    const last = (o.lastId === s.id ? `<circle class="pulse" cx="${s.x}" cy="${s.y}" r="5.2"/>` : '') + (s.z === 'KM' ? `<circle class="kr-ring" cx="${s.x}" cy="${s.y}" r="4.3"/>` : '');
    if (s.r === 'S') parts.push(`<g class="${dim}">${last}<circle class="dot-s" cx="${s.x}" cy="${s.y}" r="2.7"/></g>`);
    else if (s.r === 'M') parts.push(`<g class="${dim}">${last}<circle class="dot-m" cx="${s.x}" cy="${s.y}" r="2.5"/></g>`);
    else { const d = `M${s.x-2.2},${s.y-2.2}L${s.x+2.2},${s.y+2.2}M${s.x+2.2},${s.y-2.2}L${s.x-2.2},${s.y+2.2}`; parts.push(`<g class="dot-g${dim}">${last}<path class="u" d="${d}"/><path class="o" d="${d}"/></g>`); }
  }
  for (const z of AREAS){
    if (o.mode === 'edit') break;
    const [x, y] = ZLABEL[z], a = o.zs[z];
    if (o.mode === 'player' && !a.all) continue;
    if (o.mode === 'cap') parts.push(`<g class="zl" transform="translate(${x},${y})"><text class="a" y="-1">${ZONES[z].s}</text><text class="b" y="6">${a.s}/${a.n}</text></g>`);
    else parts.push(`<g class="zl" transform="translate(${x},${y})"><text class="a" y="-2">${ZONES[z].s}</text><text class="b" y="5">${a.s}/${a.n}</text><text class="c" y="11">${a.n ? a.p + ' %' : (a.m ? a.m + ' vorbei' : '')}</text></g>`);
  }
  const a7 = o.zs['7M'], ak = o.zs.KM;
  if (o.mode !== 'edit' && (o.mode !== 'player' || a7.all)) parts.push(`<g class="zl left" transform="translate(7,77)"><text class="b">7m ${a7.s}/${a7.n}${heat && a7.n ? ' · ' + a7.p + ' %' : ''}</text></g>`);
  if (o.mode !== 'edit' && (o.mode !== 'player' || ak.all)) parts.push(`<g class="zl right" transform="translate(-7,77)"><text class="b">${heat && ak.n ? ak.p + ' % · ' : ''}Kreis ${ak.s}/${ak.n}</text></g>`);
  if ((o.mode === 'cap' || o.mode === 'edit') && o.sel && o.sel.x != null && o.selz !== '7M'){
    parts.push(`<g class="selmark" transform="translate(${f1(o.sel.x)},${f1(o.sel.y)})"><circle class="ring" r="5.5"/><circle class="core" r="2"/></g>`);
  }
  parts.push('</svg>');
  return parts.join('');
}

function goalFrame(cellsInner, cls){ return `<div class="goal ${cls || ''}"><div class="bt"></div><div class="post l"></div><div class="post r"></div><div class="cells">${cellsInner}</div></div>`; }
// outer: 5 elements for the zones outside the goal (3 above, left, right)
function goalBox(cellsInner, outer, cls){ return `<div class="gbox ${cls || ''}"><div class="oz-top">${outer[0]}${outer[1]}${outer[2]}</div>${outer[3]}${goalFrame(cellsInner, cls)}${outer[4]}</div>`; }
const ozPos = i => i < 3 ? '' : i === 3 ? ' l' : ' r';
const ozLabel = i => i < 3 ? 'drüber' : 'vorbei';
function noZoneHTML(list, fixTarget){
  const g = list.filter(s => s.r === 'G' && s.gz == null).length, sv = list.filter(s => s.r === 'S' && s.gz == null).length, m = list.filter(s => s.r === 'M' && s.oz == null).length;
  if (!g && !sv && !m) return '';
  return `<div class="nozone"><span class="t">Ohne Torzone</span>${g ? `<span class="g"><b>${g}</b>${g === 1 ? 'Tor' : 'Tore'}</span>` : ''}${sv ? `<span class="s"><b>${sv}</b>gehalten</span>` : ''}${m ? `<span class="m"><b>${m}</b>vorbei</span>` : ''}${fixTarget ? `<button class="linkbtn" data-act="goto" data-t="${fixTarget}">Nachtragen ›</button>` : ''}</div>`;
}
function goalHeat(list, fixTarget){
  const cells = Array.from({length:NCELL}, (_, i) => agg(list.filter(s => s.gz === i)));
  const maxG = Math.max(1, ...cells.map(c => c.g));
  const outer = OZN.map((nm, i) => { const m = list.filter(s => s.r === 'M' && s.oz === i).length; return `<div class="oz${ozPos(i)}" title="${nm}: ${m}">${m ? `<b>${m}</b>` : `<span>${ozLabel(i)}</span>`}</div>`; });
  return goalBox(cells.map((c, i) => `<div class="hcell" title="${cellName(i)}: ${c.g} Tore, ${c.s} gehalten"><span class="heat" style="opacity:${c.g ? (0.14 + 0.52 * c.g / maxG).toFixed(2) : 0}"></span><b>${c.g || ''}</b><small>${c.s ? '✓' + c.s : ''}</small></div>`).join(''), outer, 'big') + noZoneHTML(list, fixTarget);
}

function renderCapture(g){
  main.innerHTML = `<div class="cap">
    <section class="court-col">
      <div class="court-box">${courtSVG({id:'court', shots:g.shots, mode:'cap', half:g.half, zs:zoneStats(g.shots), sel:S.sel, selz:selZone(), lastId:S.lastId, focusN:S.sel.n})}
        <div class="hint" id="hint" hidden>Erst die Wurfposition aufs Feld tippen</div></div>
      <div class="court-foot">${sitsHTML()}<div class="recent" id="recent">${recentHTML(g)}</div></div>
    </section>
    <section class="panel" aria-label="Wurf erfassen" data-scroll="p">${panelHTML(g)}</section>
  </div>`;
  if (S.addOpen){ const i = $('#addnum-in'); if (i) i.focus(); }
}

function sitsHTML(){
  return `<div class="sits" role="group" aria-label="Situation">
      <button class="sit${S.sel.p7 ? ' on' : ''}" data-act="p7" aria-pressed="${!!S.sel.p7}">7-Meter</button>
      <button class="sit${S.sel.gs ? ' on' : ''}" data-act="gs" aria-pressed="${!!S.sel.gs}">Gegenstoß</button>
      <button class="sit${S.sel.kr ? ' on' : ''}" data-act="kr" aria-pressed="${!!S.sel.kr}">Kreis</button>
    </div>`;
}
function chipLabel(s){ return `<span class="rd ${s.r}"></span><b>${ZONES[s.z].s}</b>${s.n != null ? '#' + s.n : ''}${s.gs ? ' <small>GS</small>' : ''}<small>${s.h}. HZ</small>`; }
function recentHTML(g){
  const last = g.shots.slice(-14).reverse();
  let h = `<button class="undo" data-act="undo" ${g.shots.length ? '' : 'disabled'}>↶ Rückgängig</button>`;
  if (!last.length) return h + `<span class="muted">Noch keine Würfe: Position antippen, dann Gehalten oder Tor. Fehlwurf: Zone neben dem Tor antippen.</span>`;
  for (const s of last) h += `<button class="chip${S.lastId === s.id ? ' last' : ''}" data-act="editshot" data-gid="${esc(g.id)}" data-id="${esc(s.id)}" aria-label="Wurf bearbeiten">${chipLabel(s)}</button>`;
  return h;
}

function panelHTML(g){
  const ps = {}; for (const [n, l] of groupBy(g.shots.filter(s => s.n != null), s => s.n)) ps[n] = agg(l);
  const nums = g.roster.map(n => { const a = ps[n]; const on = S.sel.n === n; return `<button class="num${on ? ' on' : ''}" data-act="num" data-n="${n}" aria-pressed="${on}"><b>${n}</b><small>${a ? a.s + '/' + a.n : '–'}</small></button>`; }).join('')
;
  const addForm = S.addOpen ? `<form class="addnum" data-form="addnum"><input id="addnum-in" name="nr" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" placeholder="Nr." autocomplete="off" aria-label="Neue Rückennummer"><button class="btn primary" type="submit">Hinzufügen</button><button class="btn ghost" type="button" data-act="addnum">Abbrechen</button></form>` : '';
  // with a shooter selected, each goal cell shows her earlier goals (red) and saves (green)
  const hist = S.sel.n != null ? g.shots.filter(s => s.n === S.sel.n) : null;
  const cells = Array.from({length:NCELL}, (_, i) => {
    let ph = '';
    if (hist){ const a = agg(hist.filter(s => s.gz === i)); if (a.n) ph = `<span class="ph">${a.g ? `<i class="hg">${a.g}</i>` : ''}${a.s ? `<i class="hs">${a.s}</i>` : ''}</span>`; }
    const on = S.sel.gz === i;
    return `<button class="cell${on ? ' on' : ''}" data-act="cell" data-c="${i}" aria-label="${cellName(i)}" aria-pressed="${on}">${ph}</button>`;
  }).join('');
  const outer = OZN.map((nm, i) => { const m = hist ? hist.filter(s => s.r === 'M' && s.oz === i).length : 0; return `<button class="oz${ozPos(i)}" data-act="miss" data-o="${i}" aria-label="Vorbei: ${nm} – speichert sofort"><span>${ozLabel(i)}</span>${m ? `<i class="oh">${m}</i>` : ''}</button>`; });
  const zone = selZone();
  const bits = [];
  if (S.sel.n != null) bits.push('#' + S.sel.n);
  if (S.sel.gz != null) bits.push(cellName(S.sel.gz));
  if (S.sel.gs) bits.push('Gegenstoß');
  const any = zone || S.sel.x != null || S.sel.kr || bits.length;
  const A = agg(g.shots);
  const dis = zone ? 'false' : 'true';
  return `
    <div>
      <div class="phead"><span class="t">Werferin</span><span class="ph-acts">${S.sel.n != null ? `<button class="linkbtn" data-act="wurfbild" data-n="${S.sel.n}">Wurfbild #${S.sel.n} ›</button>` : '<span class="legend">Paraden / Würfe</span>'}<button class="linkbtn" data-act="addnum" aria-label="Rückennummer hinzufügen" aria-expanded="${S.addOpen}">+ Nr.</button></span></div>
      ${g.roster.length ? `<div class="nums">${nums}</div>` : '<p class="muted" style="margin:0">Noch keine Rückennummern: mit „+ Nr.“ hinzufügen.</p>'}${addForm}
    </div>
    <div>
      <div class="phead"><span class="t">Torzone</span><span class="legend">${hist ? `bisher #${S.sel.n}: <b style="color:var(--goal)">Tore</b> · <b style="color:var(--save)">gehalten</b>` : `außen = vorbei (${A.m}), speichert sofort`}</span></div>
      ${goalBox(cells, outer)}
    </div>
    <div class="summary" aria-live="polite">${zone ? `<b>${ZONES[zone].name}</b>` : `<span class="empty">${S.sel.kr ? 'Kreis: Wurfposition aufs Feld tippen' : 'Wurfposition aufs Feld tippen'}</span>`}${bits.map(b => `<span class="sep">·</span><span>${esc(b)}</span>`).join('')}<span class="end">${any ? `<button class="x" data-act="clearsel" aria-label="Auswahl löschen">✕</button>` : ''}</span></div>
    <div class="outcomes">
      <button class="out save" data-act="commit" data-r="S" aria-disabled="${dis}"><span>Gehalten</span><small>${A.s} Paraden</small></button>
      <button class="out goal" data-act="commit" data-r="G" aria-disabled="${dis}"><span>Tor</span><small>${A.g} Gegentore</small></button>
    </div>`;
}

/* ---------- analysis ---------- */
function renderStats(g){
  const sameOpp = Object.values(S.games).filter(x => normOpp(x.opp) === normOpp(g.opp));
  const scope = sameOpp.length > 1 ? S.scope : 'game';
  const games = scope === 'opp' ? sameOpp : [g];
  const base = [];
  for (const x of games) for (const s of x.shots) base.push(Object.assign({gd:x.date, gid:x.id}, s));
  const sh = base.filter(s => (S.f.h === 'all' || s.h === +S.f.h) && (S.f.k === 'all' || s.k === S.f.k));
  const kIds = [...new Set([...S.settings.keepers.map(k => k.id), ...base.map(s => s.k)])];
  const kOpts = [['all', 'Alle TW'], ...kIds.map(id => [id, id == null ? 'ohne Zuordnung' : kLabel(id)])];
  const seg = (label, act, opts, curV) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, l]) => `<button class="${curV === v ? 'on' : ''}" data-act="${act}" data-v="${esc(v == null ? '' : v)}" aria-pressed="${curV === v}">${esc(l)}</button>`).join('')}</div>`;
  const filters = `<div class="filters">
      <div class="seg mode" role="tablist" aria-label="Auswertungsart">
        <button class="${S.sv === 'all' ? 'on' : ''}" data-act="sv" data-v="all" role="tab" aria-selected="${S.sv === 'all'}">Gesamtübersicht</button>
        <button class="${S.sv === 'player' ? 'on' : ''}" data-act="sv" data-v="player" role="tab" aria-selected="${S.sv === 'player'}">Pro Spielerin</button>
      </div>
      ${seg('Halbzeit filtern', 'fh', [['all','Beide HZ'],['1','1. HZ'],['2','2. HZ']], S.f.h)}
      ${seg('Torhüterin filtern', 'fk', kOpts, S.f.k)}
      ${sameOpp.length > 1 ? seg('Spiele', 'scope', [['game','Dieses Spiel'],['opp',`Alle ${sameOpp.length} vs. ${g.opp}`]], scope) : ''}
    </div>`;
  if (S.sv === 'player') renderPlayer(g, sh, filters, scope, games.length);
  else renderOverview(g, sh, filters, scope, games.length);
}

const qCell = a => `<span class="q"><i style="--w:${a.p || 0}%"></i>${pctTxt(a)}</span>`;
function shotRow(s, showDate, withNr){
  const tags = [];
  if (withNr && noNr(s)) tags.push('ohne Nr.');
  if (noZone(s)) tags.push(s.r === 'M' ? 'ohne Zone' : 'ohne Torzone');
  return `<li><button class="srow" data-act="editshot" data-gid="${esc(s.gid)}" data-id="${esc(s.id)}"><span class="rd ${s.r}"></span><span class="z">${ZONES[s.z].s}</span>${withNr && s.n != null ? `<b>#${s.n}</b>` : ''}<span>${RES[s.r]}${s.gz != null ? ' · ' + cellName(s.gz) : ''}${s.oz != null ? ' · ' + OZN[s.oz] : ''}${s.gs ? ' · Gegenstoß' : ''}</span>${tags.map(t => `<span class="tag">${t}</span>`).join('')}<span class="meta">${showDate ? deDate(s.gd, true) + ' · ' : ''}${s.h}. HZ · ${esc(s.k == null ? 'ohne TW' : kLabel(s.k))}</span><span class="ed">Bearbeiten ›</span></button></li>`;
}
const legendRow = tip => `<div class="legend-row"><span><i class="lg-s"></i>gehalten</span><span><i class="lg-g"></i>Tor</span><span><i class="lg-m"></i>vorbei</span><span><i class="lg-k"></i>Kreis</span><span>Paradenquote: <i class="sw good"></i>ab 40 % <i class="sw mid"></i>25–39 % <i class="sw bad"></i>unter 25 %</span>${tip ? `<span class="tip">${tip}</span>` : ''}</div>`;

function renderOverview(g, sh, filters, scope, nGames){
  const A = agg(sh), zs = zoneStats(sh);
  const showDate = scope === 'opp' && nGames > 1;
  const inc = sh.filter(s => noNr(s) || noZone(s)).sort(byTime);

  const byN = [...groupBy(sh, s => s.n == null ? '?' : String(s.n))].map(([n, l]) => {
    const a = agg(l); const zc = [...groupBy(l, s => s.z)].sort((x, y) => y[1].length - x[1].length)[0];
    return {n, a, top: zc ? ZONES[zc[0]].s + (l.length > 1 ? ` (${zc[1].length})` : '') : ''};
  }).sort((x, y) => y.a.all - x.a.all || y.a.g - x.a.g);
  const shooters = byN.length ? `<div class="tbl"><table><thead><tr><th>Nr.</th><th>Aufs Tor</th><th>Tore</th><th>Paraden</th><th>Quote</th><th>Vorbei</th><th>Meist von</th><th></th></tr></thead><tbody>${byN.map(r => r.n === '?'
      ? `<tr class="tap" data-act="goto" data-t="o-inc" tabindex="0"><td><span class="muted">ohne Nr.</span></td><td>${r.a.n}</td><td>${r.a.g}</td><td>${r.a.s}</td><td>${qCell(r.a)}</td><td>${r.a.m || ''}</td><td>${r.top}</td><td><span class="go">Nachtragen ›</span></td></tr>`
      : `<tr class="tap" data-act="toplayer" data-n="${r.n}" tabindex="0"><td class="nr">#${r.n}</td><td>${r.a.n}</td><td>${r.a.g}</td><td>${r.a.s}</td><td>${qCell(r.a)}</td><td>${r.a.m || ''}</td><td>${r.top}</td><td><span class="go">Wurfbild ›</span></td></tr>`).join('')}</tbody></table></div>`
    : '<p class="muted">Keine Würfe in dieser Auswahl.</p>';

  const zoneRows = ZORDER.filter(z => zs[z].all).map(z => `<tr><td>${ZONES[z].name}</td><td>${zs[z].n}</td><td>${zs[z].g}</td><td>${zs[z].s}</td><td>${qCell(zs[z])}</td><td>${zs[z].m || ''}</td></tr>`).join('');
  const zoneTbl = zoneRows ? `<div class="tbl"><table><thead><tr><th>Position</th><th>Aufs Tor</th><th>Tore</th><th>Paraden</th><th>Quote</th><th>Vorbei</th></tr></thead><tbody>${zoneRows}</tbody></table></div>` : '<p class="muted">Keine Würfe in dieser Auswahl.</p>';

  const kRows = [...groupBy(sh.filter(s => true), s => s.k)].map(([id, l]) => ({id, a:agg(l), a7:agg(l.filter(s => s.z === '7M'))})).sort((x, y) => y.a.n - x.a.n);
  const keepersTbl = kRows.length ? `<div class="tbl"><table><thead><tr><th>Torhüterin</th><th>Aufs Tor</th><th>Paraden</th><th>Quote</th><th>7m</th></tr></thead><tbody>${kRows.map(r => `<tr><td>${esc(r.id == null ? 'ohne Zuordnung' : kLabel(r.id))}</td><td>${r.a.n}</td><td>${r.a.s}</td><td>${qCell(r.a)}</td><td>${r.a7.n ? r.a7.s + '/' + r.a7.n : '–'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Noch keine Würfe.</p>';

  const sPos = agg(sh.filter(s => s.z !== '7M' && !s.gs)), sGs = agg(sh.filter(s => s.gs)), s7 = agg(sh.filter(s => s.z === '7M'));
  const sitTbl = `<div class="tbl"><table><thead><tr><th>Situation</th><th>Aufs Tor</th><th>Paraden</th><th>Quote</th><th>Vorbei</th></tr></thead><tbody>
    <tr><td>Positionsangriff</td><td>${sPos.n}</td><td>${sPos.s}</td><td>${qCell(sPos)}</td><td>${sPos.m || ''}</td></tr>
    <tr><td>Gegenstoß</td><td>${sGs.n}</td><td>${sGs.s}</td><td>${qCell(sGs)}</td><td>${sGs.m || ''}</td></tr>
    <tr><td>7-Meter</td><td>${s7.n}</td><td>${s7.s}</td><td>${qCell(s7)}</td><td>${s7.m || ''}</td></tr></tbody></table></div>`;

  const h1 = agg(sh.filter(s => s.h === 1)), h2 = agg(sh.filter(s => s.h === 2));

  main.innerHTML = `<div class="stats">
    ${filters}
    <section class="st-left">
      <div class="court-box">${courtSVG({id:'court-stats', shots:sh, mode:'heat', zs})}</div>
      ${legendRow('')}
    </section>
    <section class="st-right" data-scroll="r">
      <div class="card">
        <div class="kpis">
          <div class="kpi"><b>${A.n}</b><span>Aufs Tor</span></div>
          <div class="kpi"><b>${A.s}</b><span>Paraden</span></div>
          <div class="kpi"><b>${A.g}</b><span>Gegentore</span></div>
          <div class="kpi q"><b>${pctTxt(A)}</b><span>Quote</span></div>
        </div>
        <div class="halves"><span>Vorbei <b>${A.m}</b></span>${S.f.h === 'all' ? `<span>1. HZ <b>${h1.s}/${h1.n}</b> · ${pctTxt(h1)}</span><span>2. HZ <b>${h2.s}/${h2.n}</b> · ${pctTxt(h2)}</span>` : ''}</div>
      </div>
      <div class="card"><h3>Wurfbild Tor · alle Werferinnen</h3><div class="goalwrap">${goalHeat(sh, inc.length ? 'o-inc' : '')}</div>
        <p class="fine">Große Zahl = Tore, ✓ = gehalten, außen = vorbei</p></div>
      <div class="card"><h3>Werferinnen</h3>${shooters}</div>
      <div class="card"><h3>Nach Abwurfposition</h3>${zoneTbl}</div>
      <div class="card"><h3>Torhüterinnen</h3>${keepersTbl}</div>
      <div class="card"><h3>Situationen</h3>${sitTbl}</div>
      ${inc.length ? `<div class="card" id="o-inc"><h3>Unvollständige Würfe · ${inc.length}</h3><p class="fine" style="margin:0 0 6px">Antippen, um Werferin oder Torzone nachzutragen.</p><ul class="slist">${inc.map(s => shotRow(s, showDate, true)).join('')}</ul></div>` : ''}
      <div class="card"><h3>Export</h3>
        <button class="btn" data-act="export" ${g.shots.length ? '' : 'disabled'}>CSV exportieren</button>
        <p class="fine">Alle Würfe dieses Spiels als Tabelle (Excel, Numbers).</p>
        ${S.csv ? `<textarea class="csvbox" id="csvbox" readonly aria-label="CSV-Daten">${esc(S.csv)}</textarea><p class="fine">Text antippen, „Alles auswählen“ und kopieren.</p>` : ''}
      </div>
    </section>
  </div>`;
}

function renderPlayer(g, sh, filters, scope, nGames){
  const nums = [...groupBy(sh.filter(s => s.n != null), s => s.n)].map(([n, l]) => ({n, c:l.length})).sort((a, b) => a.n - b.n);
  if (S.pn != null && !nums.some(x => x.n === S.pn)){ nums.push({n:S.pn, c:0}); nums.sort((a, b) => a.n - b.n); }   // keep the chosen player, even without shots in this selection
  if (S.pn == null){
    const best = nums.slice().sort((a, b) => b.c - a.c)[0];
    S.pn = best ? best.n : null; S.pz = null;
  }
  const picker = nums.length
    ? `<div class="ppick" role="group" aria-label="Spielerin wählen">${nums.map(x => `<button class="pchip${x.n === S.pn ? ' on' : ''}" data-act="pick" data-n="${x.n}" aria-pressed="${x.n === S.pn}"><b>${x.n}</b><small>${x.c} W.</small></button>`).join('')}</div>`
    : '';
  if (S.pn == null){
    main.innerHTML = `<div class="stats">${filters}<section class="st-left">${picker}</section><section class="st-right" data-scroll="r"><div class="card"><h3>Pro Spielerin</h3><p class="muted">In dieser Auswahl gibt es noch keine Würfe mit Rückennummer. Wähle beim Erfassen die Nummer der Werferin aus, dann erscheint hier ihr Wurfbild.</p></div></section></div>`;
    return;
  }
  const her = sh.filter(s => s.n === S.pn);
  if (S.pz && !her.some(s => s.z === S.pz)) S.pz = null;
  const herZ = S.pz ? her.filter(s => s.z === S.pz) : her;
  const A = agg(her), Az = agg(herZ), zs = zoneStats(her);
  S.pzAvail = ZORDER.filter(z => zs[z].all);

  const posRows = ZORDER.filter(z => zs[z].all).map(z => {
    const a = zs[z], tc = topCell(her.filter(s => s.z === z));
    return `<tr class="tap${S.pz === z ? ' on' : ''}" data-act="pz" data-z="${z}" tabindex="0"><td>${ZONES[z].name}</td><td>${a.n}</td><td>${a.g}</td><td>${qCell(a)}</td><td>${a.m || ''}</td><td class="wrap">${tc ? `${tc.name} <span class="go">${tc.n}×</span>` : '–'}</td></tr>`;
  }).join('');
  const shots = herZ.slice().sort(byTime);
  const showDate = scope === 'opp' && nGames > 1;
  const list = shots.length ? `<ul class="slist">${shots.map(s => shotRow(s, showDate, false)).join('')}</ul>` : '<p class="muted">Keine Würfe in dieser Auswahl.</p>';
  const ctx = S.pz ? `von ${ZONES[S.pz].name}` : 'alle Abwurfpositionen';

  main.innerHTML = `<div class="stats">
    ${filters}
    <section class="st-left">
      ${picker}
      <div class="court-box">${courtSVG({id:'court-player', shots:her, mode:'player', zs, pz:S.pz})}</div>
      ${legendRow('Zone antippen = Wurfbild nur von dort')}
    </section>
    <section class="st-right" data-scroll="r">
      <div class="card"><div class="plh"><div class="pnr">#${S.pn}</div>
        <div class="kpis">
          <div class="kpi"><b>${A.n}</b><span>Aufs Tor</span></div>
          <div class="kpi"><b>${A.g}</b><span>Tore</span></div>
          <div class="kpi"><b>${A.s}</b><span>Paraden</span></div>
          <div class="kpi q"><b>${pctTxt(A)}</b><span>Quote</span></div>
        </div></div>
        <div class="halves"><span>Vorbei <b>${A.m}</b></span><span>Gegenstoß <b>${agg(her.filter(s => s.gs)).all}</b></span><span>7m <b>${zs['7M'].s}/${zs['7M'].n}</b></span>${showDate ? `<span>aus ${nGames} Spielen</span>` : ''}</div>
      </div>
      <div class="card" id="p-goal"><div class="hrow"><h3>Wurfbild Tor · ${ctx}</h3>${S.pz ? `<button class="btn sm" data-act="pz" data-z="">Alle Positionen</button>` : ''}</div>
        <div class="goalwrap">${goalHeat(herZ, 'p-list')}</div>
        <p class="fine">Große Zahl = Tore, ✓ = gehalten, außen = vorbei · ${Az.n} aufs Tor${Az.m ? ', ' + Az.m + ' vorbei' : ''}</p></div>
      <div class="card"><h3>Abwurfpositionen</h3>
        ${posRows ? `<div class="tbl"><table><thead><tr><th>Position</th><th>Aufs Tor</th><th>Tore</th><th>Quote</th><th>Vorbei</th><th>Häufigste Ecke</th></tr></thead><tbody>${posRows}</tbody></table></div>
        <p class="fine">Zeile antippen, um das Wurfbild nach Position zu filtern.</p>` : '<p class="muted">Keine Würfe in dieser Auswahl.</p>'}</div>
      <div class="card" id="p-list"><h3>Alle Würfe · ${ctx} · ${herZ.length}</h3>${list}</div>
    </section>
  </div>`;
}

function revealPick(){ const pk = main.querySelector('.ppick'), pc = pk && pk.querySelector('.pchip.on'); if (pc && (pc.offsetLeft < pk.scrollLeft || pc.offsetLeft + pc.offsetWidth > pk.scrollLeft + pk.clientWidth)) pk.scrollLeft = pc.offsetLeft - 8; }
function newGameCard(p){
  return `<section class="card"><h3>Neues Spiel</h3>
    <form class="form" data-form="newgame">
      <label>Gegner<input id="${p}-opp" name="opp" required maxlength="40" placeholder="Name des Gegners" autocomplete="off"></label>
      <label>Datum<input id="${p}-date" name="date" type="date" value="${todayISO()}"></label>
      <label class="wide">Rückennummern Gegner <span class="h">mit Leerzeichen getrennt, im Spiel mit + ergänzbar</span><input id="${p}-roster" name="roster" inputmode="numeric" placeholder="2 5 7 9 11 14 18 21" autocomplete="off"></label>
      <div class="act"><button class="btn primary" type="submit">Spiel anlegen</button></div>
    </form></section>`;
}

function renderSheet(){
  if (S.edit && !shotRef(S.edit.gid, S.edit.id)){ closeSheet(); return; }
  const mode = S.edit ? 'edit:' + S.edit.id : 'games';
  const prev = sheet.querySelector('.sheet-body'), st = prev && sheet.dataset.mode === mode ? prev.scrollTop : 0;
  sheet.dataset.mode = mode;
  sheet.innerHTML = S.edit ? editorHTML() : gamesSheetHTML();
  const nb = sheet.querySelector('.sheet-body'); if (nb) nb.scrollTop = st;
}
function shotRef(gid, id){ const g = S.games[gid]; if (!g) return null; const s = g.shots.find(x => x.id === id); return s ? {g, s} : null; }
function editorHTML(){
  const e = S.edit, {g} = shotRef(e.gid, e.id), d = e.d;
  const roster = [...new Set([...g.roster, ...(d.n != null ? [d.n] : [])])].sort((a, b) => a - b);
  const nums = `<button class="num${d.n == null ? ' on' : ''}" data-act="ed" data-f="n" data-v="" aria-pressed="${d.n == null}"><small class="o">ohne</small></button>`
    + roster.map(n => `<button class="num${d.n === n ? ' on' : ''}" data-act="ed" data-f="n" data-v="${n}" aria-pressed="${d.n === n}"><b>${n}</b></button>`).join('');
  const isM = d.r === 'M';
  const cells = Array.from({length:NCELL}, (_, i) => `<button class="cell${d.gz === i ? ' on' : ''}" data-act="ed" data-f="gz" data-v="${i}" aria-label="${cellName(i)}" aria-pressed="${d.gz === i}"${isM ? ' disabled' : ''}></button>`).join('');
  const outer = OZN.map((nm, i) => `<button class="oz${ozPos(i)}${d.oz === i ? ' on' : ''}" data-act="ed" data-f="oz" data-v="${i}" aria-label="Vorbei: ${nm}" aria-pressed="${d.oz === i}"><span>${ozLabel(i)}</span></button>`);
  const kOpts = S.settings.keepers.map(k => [k.id, kShort(k)]);
  if (!kOpts.some(([id]) => id === d.k)) kOpts.push([d.k == null ? '' : d.k, kLabel(d.k)]);
  const segE = (f, opts, curV) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button class="${curV === v ? 'on' : ''}" data-act="ed" data-f="${f}" data-v="${esc(v)}" aria-pressed="${curV === v}">${esc(l)}</button>`).join('')}</div>`;
  const court = courtSVG({id:'court-edit', shots:[], mode:'edit', zs:zoneStats([]), sel:{x:d.x, y:d.y}, selz: d.z === 'KM' ? zoneOf(d.x, d.y) : d.z});
  return `<div class="scrim" data-act="closesheet"></div>
  <aside class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
    <div class="sheet-head"><div><h2 id="sheet-title">Wurf bearbeiten</h2><div class="sub">vs. ${esc(g.opp)} · ${deDate(g.date)}</div></div>
      <div class="ed-row"><button class="btn ghost" data-act="closesheet">Abbrechen</button><button class="btn primary" data-act="edsave">Speichern</button></div></div>
    <div class="sheet-body">
      <div class="ed-sec"><span class="lab">Ergebnis</span><div class="res3">${['S','G','M'].map(x => `<button class="${x}${d.r === x ? ' on' : ''}" data-act="ed" data-f="r" data-v="${x}" aria-pressed="${d.r === x}">${RES[x]}</button>`).join('')}</div></div>
      <div class="ed-sec"><span class="lab">Werferin</span><div class="nums">${nums}</div></div>
      <div class="ed-sec"><span class="lab">${isM ? 'Vorbei: wohin?' : 'Torzone'}</span>${goalBox(cells, outer)}</div>
      <div class="ed-sec"><span class="lab">Abwurfposition · ${ZONES[d.z].name}</span><div class="ed-court">${court}</div></div>
      <div class="sits">
        <button class="sit${d.z === '7M' ? ' on' : ''}" data-act="ed" data-f="p7" aria-pressed="${d.z === '7M'}">7-Meter</button>
        <button class="sit${d.gs ? ' on' : ''}" data-act="ed" data-f="gs" aria-pressed="${d.gs}">Gegenstoß</button>
        <button class="sit${d.z === 'KM' ? ' on' : ''}" data-act="ed" data-f="kr" aria-pressed="${d.z === 'KM'}">Kreis</button>
      </div>
      <div class="ed-row">${segE('h', [['1','1. HZ'],['2','2. HZ']], String(d.h))}${segE('k', kOpts, d.k == null ? '' : d.k)}</div>
      <div class="ed-row"><button class="btn danger" data-act="eddel">${e.del ? 'Wirklich löschen?' : 'Wurf löschen'}</button></div>
    </div>
  </aside>`;
}
function gamesSheetHTML(){
  const g = cur();
  const list = sortedGames();
  return `<div class="scrim" data-act="closesheet"></div>
  <aside class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
    <div class="sheet-head"><h2 id="sheet-title">Spiele &amp; Team</h2><button class="btn" data-act="closesheet">Fertig</button></div>
    <div class="sheet-body">
      ${newGameCard('s')}
      ${g ? `<section class="card"><h3>Aktuelles Spiel</h3>
        <form class="form" data-form="editgame">
          <label>Gegner<input id="eg-opp" name="opp" maxlength="40" value="${esc(g.opp)}" autocomplete="off"></label>
          <label>Datum<input id="eg-date" name="date" type="date" value="${esc(g.date)}"></label>
          <label class="wide">Rückennummern Gegner<input id="eg-roster" name="roster" inputmode="numeric" value="${g.roster.join(' ')}" autocomplete="off"></label>
          <div class="act"><button class="btn" type="submit">Übernehmen</button></div>
        </form>
        <p class="fine">Gleicher Gegnername in mehreren Spielen: In der Auswertung lassen sich alle Spiele gegen diesen Gegner zusammen ansehen.</p></section>` : ''}
      <section class="card"><h3>Gespeicherte Spiele</h3>
        ${list.length ? `<ul class="glist">${list.map(x => { const a = agg(x.shots); return `<li class="${x.id === S.currentId ? 'cur' : ''}">
          <button class="gopen" data-act="open" data-id="${x.id}"><span class="gd">${deDate(x.date, true)}</span><b>vs. ${esc(x.opp)}</b>${x.example ? '<span class="pill">Beispiel</span>' : ''}<span class="gq">${a.s}/${a.n} · ${pctTxt(a)}</span></button>
          <button class="btn ghost danger" data-act="del" data-id="${x.id}">${S.confirmDel === x.id ? 'Wirklich löschen?' : 'Löschen'}</button></li>`; }).join('')}</ul>` : `<p class="muted">${S.remoteDone ? 'Noch keine Spiele.' : 'Wird geladen …'}</p>`}
      </section>
      <section class="card"><h3>Torhüterinnen (eigenes Team)</h3>
        ${S.settings.keepers.map(k => `<div class="krow"><input id="k-nr-${esc(k.id)}" data-kf="nr" data-id="${esc(k.id)}" inputmode="numeric" maxlength="2" value="${k.nr}" aria-label="Rückennummer"><input id="k-name-${esc(k.id)}" data-kf="name" data-id="${esc(k.id)}" maxlength="24" value="${esc(k.name)}" placeholder="Name (optional)" aria-label="Name"><button class="btn ghost" data-act="kdel" data-id="${esc(k.id)}" ${S.settings.keepers.length < 2 ? 'disabled' : ''}>Entfernen</button></div>`).join('')}
        <button class="btn" data-act="kadd">+ Torhüterin</button>
        <p class="fine">Gilt für alle Spiele. Änderungen werden sofort gespeichert.</p>
      </section>
      <section class="card"><h3>Datensicherung</h3>
        <p class="fine" style="margin:0 0 10px">${backupHint()}</p>
        <div class="ed-row"><button class="btn" data-act="backup">Sicherung speichern</button><button class="btn" data-act="restore">Sicherung laden</button></div>
        ${S.restoreMsg ? `<p class="fine" role="status">${esc(S.restoreMsg)}</p>` : ''}
      </section>
      <div class="syncline"><span class="sdot ${S.sync}" id="sdot2"></span><span id="synctext">${SYNC_TEXT[S.sync]}</span><span class="ver">Version ${APP_VERSION}</span></div>
    </div>
  </aside>`;
}

/* ================= actions ================= */
let toastT = null;
function toast(html){ toastEl.innerHTML = html; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, 1600); }
function showHint(){ const h = $('#hint'); if (!h) return; h.hidden = false; h.classList.remove('shake'); void h.offsetWidth; h.classList.add('shake'); clearTimeout(showHint.t); showHint.t = setTimeout(() => { h.hidden = true; }, 1500); }
function openSheet(){ S.sheet = true; S.edit = null; S.confirmDel = null; S.restoreMsg = ''; sheet.dataset.mode = ''; renderSheet(); sheet.hidden = false; const b = sheet.querySelector('.sheet-head .btn'); if (b) b.focus(); }
function closeSheet(){ S.sheet = false; S.edit = null; S.confirmDel = null; sheet.dataset.mode = ''; sheet.hidden = true; sheet.innerHTML = ''; }
function openEditor(gid, id){
  const r = shotRef(gid, id); if (!r) return;
  S.edit = {gid, id, d: clone(r.s), del: false}; S.sheet = true; sheet.dataset.mode = '';
  renderSheet(); sheet.hidden = false;
}
function editField(f, v){
  const e = S.edit; if (!e) return;
  const d = e.d;
  if (f === 'r'){ d.r = RES[v] ? v : d.r; if (d.r === 'M') d.gz = null; else d.oz = null; }
  else if (f === 'n') d.n = v === '' ? null : +v;
  else if (f === 'gz'){ if (d.r === 'M') return; const i = +v; d.gz = d.gz === i ? null : i; }
  else if (f === 'oz'){ const i = +v; d.r = 'M'; d.gz = null; d.oz = d.oz === i ? null : i; }
  else if (f === 'p7'){ if (d.z === '7M') d.z = zoneOf(d.x, d.y); else { d.z = '7M'; d.x = 0; d.y = 70; d.gs = false; } }
  else if (f === 'kr') d.z = d.z === 'KM' ? zoneOf(d.x, d.y) : 'KM';
  else if (f === 'gs'){ d.gs = !d.gs; if (d.gs && d.z === '7M') d.z = zoneOf(d.x, d.y); }
  else if (f === 'h') d.h = v === '2' ? 2 : 1;
  else if (f === 'k') d.k = v === '' ? null : v;
  e.del = false;
  renderSheet();
}
function tapEditCourt(svg, ev){
  const r = svgXY(svg, ev); if (!r || !S.edit) return;
  const d = S.edit.d; d.x = r[0]; d.y = r[1];
  if (d.z !== 'KM') d.z = zoneOf(d.x, d.y);
  S.edit.del = false;
  renderSheet();
}
function saveEdit(){
  const e = S.edit, r = e && shotRef(e.gid, e.id); if (!r){ closeSheet(); return; }
  const d = clone(e.d);
  if (d.r === 'M') d.gz = null; else d.oz = null;
  if (d.z === '7M'){ d.x = 0; d.y = 70; d.gs = false; }
  delete d.gd; delete d.gid;
  r.g.shots[r.g.shots.indexOf(r.s)] = d;
  saveGame(r.g); closeSheet(); render();
  toast('Wurf gespeichert');
}
function deleteEdit(){
  const e = S.edit, r = e && shotRef(e.gid, e.id); if (!r){ closeSheet(); return; }
  if (!e.del){ e.del = true; renderSheet(); return; }
  r.g.shots = r.g.shots.filter(x => x.id !== e.id);
  if (S.lastId === e.id) S.lastId = null;
  saveGame(r.g); closeSheet(); render();
  toast('Wurf gelöscht');
}

function svgXY(svg, e){
  const m = svg.getScreenCTM(); if (!m) return null;
  const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  const p = pt.matrixTransform(m.inverse());
  return [Math.max(-W, Math.min(W, Math.round(p.x))), Math.max(1, Math.min(H, Math.round(p.y))), p];
}
function tapCourt(svg, e){
  const g = cur(); if (!g) return;
  const r = svgXY(svg, e); if (!r) return;
  const [x, y] = r;
  S.sel = Object.assign({}, S.sel, {x, y, p7: false});
  keepAwake();
  renderMain();
}
function tapPlayerCourt(svg, e){
  const r = svgXY(svg, e); if (!r) return;
  const p = r[2];
  const avail = S.pzAvail || [];
  let z = zoneOf(r[0], r[1]);
  if (p.y > 68 && p.y < 80 && p.x > 3 && p.x < 34 && avail.includes('7M')) z = '7M';          // 7m-Beschriftung
  else if (p.y > 68 && p.y < 80 && p.x < -3 && p.x > -36 && avail.includes('KM')) z = 'KM';   // Kreis-Beschriftung
  else if (Math.hypot(p.x, p.y - 70) < 5 && avail.includes('7M')) z = '7M';
  if (!avail.includes(z)) z = null;          // tap where she never threw from: show all positions again
  if (S.pz === z) z = null;
  if (S.pz === z) return;
  S.pz = z;
  renderMain();
}

function selZone(){
  if (S.sel.p7) return '7M';
  if (S.sel.x == null) return null;
  return S.sel.kr ? 'KM' : zoneOf(S.sel.x, S.sel.y);
}
function commit(r, oz){
  const g = cur(); if (!g) return;
  const z = selZone();
  if (!z){ showHint(); return; }
  const s = {id:uid('s'), t:Date.now(), h:g.half, k:g.keeperId, x: z === '7M' ? 0 : S.sel.x, y: z === '7M' ? 70 : S.sel.y, z,
    n:S.sel.n == null ? null : S.sel.n, gz: r === 'M' || S.sel.gz == null ? null : S.sel.gz,
    oz: r === 'M' && Number.isInteger(oz) ? oz : null, r, gs:!!S.sel.gs};
  g.shots.push(s); saveGame(g);
  S.lastId = s.id; S.sel = {}; S.addOpen = false;
  render();
  toast(`<span class="rd ${r}"></span>${RES[r]}${s.oz != null ? ' (' + OZN[s.oz] + ')' : ''} · ${ZONES[s.z].name}${s.n != null ? ' · #' + s.n : ''}${r !== 'M' && s.gz == null ? ' · ohne Torzone' : ''}`);
}

function deleteGame(id){
  delete S.games[id]; tomb.add(id); lsSet(K.tomb, [...tomb]);
  if (S.currentId === id) S.currentId = null;
  ensureCurrent(); persistLocal();
  queueRemote('games/' + id, () => null);
}

// returns 'saved' | 'declined' | 'fallback'
async function saveFile(filename, text, mime){
  if (DL){
    try { await DL.save({filename, data: text}); return 'saved'; }
    catch (e){ if (e && e.code === 'declined') return 'declined'; }
  }
  if (IN_CLAUDE) return 'fallback';                       // the claude.ai frame blocks other ways to save
  const blob = new Blob([text], {type: mime});
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare){   // iPad: share sheet → "In Dateien sichern"
    try {
      const file = new File([blob], filename, {type: mime});
      if (navigator.canShare({files:[file]})){ await navigator.share({files:[file], title: filename}); return 'saved'; }
    } catch (e){ if (e && e.name === 'AbortError') return 'declined'; }
  }
  try {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return 'saved';
  } catch (e){ return 'fallback'; }
}

function backupHint(){
  const last = lsGet(K.backup, 0);
  const when = last ? `Letzte Sicherung: ${deDate(new Date(last).toISOString().slice(0, 10))}.` : 'Noch keine Sicherung gespeichert.';
  return IN_CLAUDE ? `Speichert alle Spiele und Torhüterinnen als Datei, zum Beispiel für die Web-App. ${when}`
                   : `Die Spiele liegen nur auf diesem Gerät. Nach jedem Spiel eine Sicherung speichern. ${when}`;
}
async function doBackup(){
  const data = {app:'handball-scoring', format:1, version:APP_VERSION, exported:new Date().toISOString(), settings:S.settings, games:sortedGames()};
  const text = JSON.stringify(data, null, 1);
  const res = await saveFile(`handball-sicherung-${todayISO()}.json`, text, 'application/json');
  if (res === 'saved'){ lsSet(K.backup, Date.now()); S.restoreMsg = ''; if (S.sheet) renderSheet(); toast('Sicherung gespeichert'); }
  else if (res === 'fallback'){ S.restoreMsg = 'Speichern ist hier nicht möglich.'; if (S.sheet) renderSheet(); }
}
function importBackup(obj){
  if (!obj || obj.app !== 'handball-scoring' || !Array.isArray(obj.games)) throw new Error('format');
  let added = 0, updated = 0, same = 0;
  for (const raw of obj.games){
    const g = normGame(raw); if (!g) continue;
    const have = S.games[g.id];
    if (tomb.delete(g.id)) lsSet(K.tomb, [...tomb]);
    if (have && have.updated >= g.updated){ same++; continue; }
    S.games[g.id] = g; if (have) updated++; else added++;
    queueRemote('games/' + g.id, () => S.games[g.id] ? clone(S.games[g.id]) : null);
  }
  const st = normSettings(obj.settings);
  if (st){
    const newer = st.updated > S.settings.updated, map = new Map(S.settings.keepers.map(k => [k.id, k]));
    let changed = false;
    for (const k of st.keepers) if (!map.has(k.id) || (newer && JSON.stringify(map.get(k.id)) !== JSON.stringify(k))){ map.set(k.id, k); changed = true; }
    if (changed){ S.settings = {keepers:[...map.values()], updated: Math.max(st.updated, S.settings.updated, 1)}; lsSet(K.settings, S.settings); queueRemote('config/team', () => clone(S.settings)); }
  }
  persistLocal();
  if (!cur()) ensureCurrent();
  return {added, updated, same};
}
async function readBackupFile(file){
  try {
    const r = importBackup(JSON.parse(await file.text()));
    S.restoreMsg = `Sicherung geladen: ${r.added} ${r.added === 1 ? 'neues Spiel' : 'neue Spiele'}, ${r.updated} aktualisiert, ${r.same} schon vorhanden.`;
    toast(r.added + r.updated ? 'Sicherung geladen' : 'Keine neuen Spiele in der Sicherung');
  } catch (e){
    S.restoreMsg = 'Diese Datei ist keine Sicherung der Handball Scoring App.';
    toast('Datei nicht erkannt');
  }
  render();
}

async function doExport(){
  const g = cur(); if (!g || !g.shots.length) return;
  const rows = [['Datum','Gegner','Halbzeit','Torhüterin','Werferin','Abwurfposition','Situation','Torzone','Ergebnis','x (m)','y (m)','Uhrzeit']];
  const m = v => (v / 10).toFixed(1).replace('.', ',');
  for (const s of g.shots){
    const t = new Date(s.t);
    rows.push([deDate(g.date), g.opp, s.h + '. HZ', s.k == null ? '' : kLabel(s.k), s.n == null ? '' : s.n, ZONES[s.z].name,
      s.z === '7M' ? '7-Meter' : s.gs ? 'Gegenstoß' : 'Positionsangriff', s.gz != null ? cellName(s.gz) : s.oz != null ? OZN[s.oz] : '', RES[s.r],
      m(s.x), m(s.y), s.t ? String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') : '']);
  }
  const text = rows.map(r => r.map(c => { const v = String(c); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';')).join('\r\n');
  const slug = (g.opp || 'spiel').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'spiel';
  const fname = `wuerfe-${slug}-${g.date || todayISO()}.csv`;
  const fallback = () => { S.csv = text; renderMain(); const b = $('#csvbox'); if (b){ b.focus(); b.select(); } };
  const res = await saveFile(fname, '\ufeff' + text, 'text/csv');
  if (res === 'saved'){ toast('CSV exportiert'); return; }
  if (res === 'declined') return;
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(() => toast('CSV in die Zwischenablage kopiert')).catch(fallback);
  } else fallback();
}

function openPlayer(n){ S.view = 'stats'; S.sv = 'player'; S.pn = n; S.pz = null; S.csv = null; viewKey = ''; render(); }

document.addEventListener('click', e => {
  const t = e.target;
  const svg = t.closest && t.closest('svg#court');
  if (svg){ tapCourt(svg, e); return; }
  const svgP = t.closest && t.closest('svg#court-player');
  if (svgP){ tapPlayerCourt(svgP, e); return; }
  const svgE = t.closest && t.closest('svg#court-edit');
  if (svgE){ tapEditCourt(svgE, e); return; }
  const el = t.closest && t.closest('[data-act]');
  if (!el || el.disabled) return;
  const g = cur(), a = el.dataset.act;
  keepAwake();
  switch (a){
    case 'sheet': openSheet(); break;
    case 'closesheet': closeSheet(); break;
    case 'half': if (g){ g.half = +el.dataset.h; saveGame(g); render(); } break;
    case 'keeper': if (g){ g.keeperId = el.dataset.k; saveGame(g); render(); } break;
    case 'view': S.view = el.dataset.v; S.csv = null; render(); break;
    case 'num': { const n = +el.dataset.n; S.sel.n = S.sel.n === n ? null : n; renderMain(); break; }
    case 'addnum': S.addOpen = !S.addOpen; renderMain(); break;
    case 'cell': { const c = +el.dataset.c; S.sel.gz = S.sel.gz === c ? null : c; renderMain(); break; }
    case 'p7': if (S.sel.p7) S.sel.p7 = false; else { S.sel.p7 = true; S.sel.x = S.sel.y = null; S.sel.gs = false; S.sel.kr = false; } renderMain(); break;
    case 'gs': S.sel.p7 = false; S.sel.gs = !S.sel.gs; renderMain(); break;
    case 'kr': S.sel.p7 = false; S.sel.kr = !S.sel.kr; renderMain(); break;
    case 'miss': commit('M', +el.dataset.o); break;
    case 'clearsel': S.sel = {}; renderMain(); break;
    case 'commit': commit(el.dataset.r); break;
    case 'wurfbild': openPlayer(+el.dataset.n); break;
    case 'undo': if (g && g.shots.length){ const s = g.shots.pop(); if (S.lastId === s.id) S.lastId = null; saveGame(g); render(); toast(`Letzten Wurf gelöscht (${ZONES[s.z].s}${s.n != null ? ' #' + s.n : ''})`); } break;
    case 'editshot': openEditor(el.dataset.gid, el.dataset.id); break;
    case 'ed': editField(el.dataset.f, el.dataset.v); break;
    case 'edsave': saveEdit(); break;
    case 'eddel': deleteEdit(); break;
    case 'goto': { const n = document.getElementById(el.dataset.t); if (n) n.scrollIntoView({block:'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); break; }
    case 'sv': S.sv = el.dataset.v; S.pz = null; renderMain(); break;
    case 'fh': S.f.h = el.dataset.v; renderMain(); break;
    case 'fk': S.f.k = el.dataset.v === '' ? null : el.dataset.v; renderMain(); break;
    case 'scope': S.scope = el.dataset.v; renderMain(); break;
    case 'toplayer': openPlayer(+el.dataset.n); break;
    case 'pick': S.pn = +el.dataset.n; S.pz = null; renderMain(); break;
    case 'pz': S.pz = !el.dataset.z || S.pz === el.dataset.z ? null : el.dataset.z; renderMain();
      if (el.tagName === 'TR'){ const c = document.getElementById('p-goal'); if (c) c.scrollIntoView({block:'nearest'}); } break;
    case 'export': doExport(); break;
    case 'backup': doBackup(); break;
    case 'restore': { const i = document.getElementById('restore-file'); if (i){ i.value = ''; i.click(); } break; }
    case 'open': S.currentId = el.dataset.id; S.sel = {}; S.lastId = null; S.f = {h:'all', k:'all'}; S.scope = 'game'; S.pn = null; S.pz = null; S.csv = null; ensureCurrent(); persistLocal(); closeSheet(); render(); break;
    case 'del': if (S.confirmDel === el.dataset.id){ deleteGame(el.dataset.id); S.confirmDel = null; render(); } else { S.confirmDel = el.dataset.id; renderSheet(); } break;
    case 'kadd': S.settings.keepers.push({id:uid('k'), name:'', nr:Math.min(99, Math.max(0, ...S.settings.keepers.map(k => k.nr)) + 1)}); saveSettings(); render(); break;
    case 'kdel': if (S.settings.keepers.length > 1){ S.settings.keepers = S.settings.keepers.filter(k => k.id !== el.dataset.id); saveSettings(); ensureCurrent(); render(); } break;
  }
});

document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault();
  const t = f.dataset.form, g = cur();
  if (t === 'newgame'){
    const opp = f.elements.opp.value.trim(); if (!opp){ f.elements.opp.focus(); return; }
    const id = uid('g');
    const ng = {v:3, id, opp:opp.slice(0, 40), date:f.elements.date.value || todayISO(), roster:parseNums(f.elements.roster.value), half:1,
      keeperId:S.settings.keepers[0] ? S.settings.keepers[0].id : null, shots:[], created:Date.now(), updated:Date.now(), example:false};
    S.games[id] = ng; S.currentId = id; S.sel = {}; S.lastId = null; S.view = 'capture'; S.f = {h:'all', k:'all'}; S.scope = 'game'; S.pn = null; S.pz = null;
    saveGame(ng); closeSheet(); render();
    toast(`Spiel gegen ${esc(ng.opp)} angelegt`);
  } else if (t === 'addnum' && g){
    const n = parseInt(f.elements.nr.value, 10);
    if (Number.isInteger(n) && n >= 0 && n <= 99){ if (!g.roster.includes(n)){ g.roster.push(n); g.roster.sort((a, b) => a - b); saveGame(g); } S.sel.n = n; }
    S.addOpen = false; renderMain();
  } else if (t === 'editgame' && g){
    g.opp = (f.elements.opp.value.trim() || g.opp).slice(0, 40);
    g.date = f.elements.date.value || g.date;
    g.roster = parseNums(f.elements.roster.value);
    if (S.sel.n != null && !g.roster.includes(S.sel.n)) S.sel.n = null;
    saveGame(g); render(); toast('Spiel aktualisiert');
  }
});

document.addEventListener('input', e => { if (e.target.closest && e.target.closest('form[data-form="newgame"]')) S.formTouched = true; });
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'restore-file'){ if (el.files && el.files[0]) readBackupFile(el.files[0]); return; }
  if (!el.dataset || !el.dataset.kf) return;
  const k = S.settings.keepers.find(x => x.id === el.dataset.id); if (!k) return;
  if (el.dataset.kf === 'nr'){ const v = parseInt(el.value, 10); if (Number.isInteger(v) && v >= 0 && v <= 99) k.nr = v; else el.value = k.nr; }
  else k.name = el.value.trim().slice(0, 24);
  saveSettings(); renderBar(); if (S.view === 'stats') renderMain();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.sheet) closeSheet();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('tr.tap')){ e.preventDefault(); e.target.click(); }
});

/* keep the iPad awake during the match */
let wakeLock = null;
async function keepAwake(){
  try { if (!wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible'){ wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e){ wakeLock = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); else if (pending.size && db && merged) flush(); });

/* ================= boot ================= */
S.settings = normSettings(lsGet(K.settings, null)) || clone(DEFAULT_SETTINGS);
const lg = lsGet(K.games, {});
if (lg && typeof lg === 'object') for (const id in lg){ const g = normGame(lg[id]); if (g) S.games[g.id] = g; }
S.currentId = lsGet(K.current, null);
ensureCurrent();
render();
initRemote();
if (!IN_CLAUDE && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
(async () => { try { DL = (window.claude && typeof window.claude.use === 'function') ? await window.claude.use('downloads') : null; } catch (e){ DL = null; } })();
})();

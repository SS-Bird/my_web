/* =====================================================================
   HURRY HARD — game
   World units are metres. x runs down the sheet (0 = near hog line,
   where the stone is released), y runs across it (+ is the thrower's right).
   On screen the sheet is vertical: stones travel up, a camera follows them.
   ===================================================================== */

/* ---------- geometry (real sheet measurements) ---------- */
const R          = 0.145;          // stone radius
const HALF_W     = 4.75 / 2;       // half sheet width
const FAR_HOG    = 21.95;
const TEE        = 28.35;
const BACK       = TEE + 1.829;
const HOUSE      = [1.829, 1.219, 0.610, 0.152]; // 12ft, 8ft, 4ft, button radii
const VIEW_X0    = -1.6;           // lowest point the camera shows
const VIEW_X1    = 31.7;           // end of the sheet
const VIEW_PAD   = 0.3;            // ice margin beside the side lines
const VIEW_LEN   = 11;             // metres of sheet visible at once

/* ---------- physics tuning ---------- */
const FRICTION   = 0.12;   // m/s² deceleration of an unswept stone
const CURL_K     = 0.012;  // spin strength
const CURL_V0    = 0.2;    // curl grows as the stone slows
const RESTITUTION = 0.88;
const D_MIN = 12, D_MAX = 26;  // unswept stopping distance the arrow covers: the thrower can't reach the house alone
const MAX_AIM    = 0.10;   // rad, max line angle
const AIM_DAMP   = 0.3;    // sideways drag sensitivity, for finer aim
const OPP_SPEED  = 2.5;    // opponent stones play back faster than real time
const SWEEP_FX = {
  distance: { friction: 0.62, curl: 0.80 },  // further, straighter (two sweepers all the way ≈ takeout weight)
  curl:     { friction: 0.85, curl: 1.60 },  // game rule: sweeping that adds curl
};

const COLORS = { red: '#c8312f', yellow: '#efbf2a' };
const TEAM_NAME = { red: 'You', yellow: 'Opponent' };

/* ---------- tiny helpers ---------- */
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const other = (t) => (t === 'red' ? 'yellow' : 'red');
const distTee = (s) => Math.hypot(s.x - TEE, s.y);
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

/* =====================================================================
   SCREENS
   ===================================================================== */
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  if (id === 'screen-game') resize();
}

$('#btn-start').onclick = () => { $('#menu-main').classList.add('hidden'); $('#menu-length').classList.remove('hidden'); };
$('#btn-length-back').onclick = () => { $('#menu-length').classList.add('hidden'); $('#menu-main').classList.remove('hidden'); };
$('#btn-rules').onclick = () => show('screen-rules');
$('#btn-rules-back').onclick = () => show('screen-menu');
const ENDS_MIN = 2, ENDS_MAX = 10;
let pickedEnds = 6;
$('#menu-length [data-ends]').onclick = () => { G.totalEnds = 1; startIntro(); };
document.querySelectorAll('#menu-length .step').forEach((b) => {
  b.onclick = () => {
    pickedEnds = clamp(pickedEnds + +b.dataset.step, ENDS_MIN, ENDS_MAX);
    $('#btn-game').textContent = `Game of ${pickedEnds} ends`;
  };
});
$('#btn-game').onclick = () => { G.totalEnds = pickedEnds; startIntro(); };
document.querySelectorAll('[data-sweep]').forEach((el) => {
  el.textContent = SWEEPERS.find((s) => s.id === el.dataset.sweep).name;
});

/* ---------- intro ---------- */
const INTRO = [
  () => `<p>You’re the <b>skip</b>.</p><p>You don’t throw the stones. You call the line, the weight and the spin. Then you shout at your sweepers.</p>`,
  () => `<p>Your sweepers are a little… particular. Each one only listens when you talk to them a certain way.</p>`,
  ...SWEEPERS.map((s) => () => `<p><span class="speech" style="--c:${s.color}"><b>${s.name}:</b> ${s.intro}</span></p><p class="note">${s.introNote}</p>`),
  () => `<p>Each time you throw, <b>two of the three</b> get on the ice. One sweeper's chat is on the left of the sheet and the other's is on the right, each in that sweeper's colour.</p>
         <p class="note">Calls: <b>sweep</b> makes the stone go further and straighter. <b>Curl</b> bends it more. <b>Stop</b> lifts the brooms. Say them in whatever way your sweeper wants.</p>`,
  () => `<p><b>To throw:</b> drag down on the sheet to pull back the arrow. Length is weight, direction is line. Let go to pin it.</p>
         <p>Then drag the <b>middle of the arrow</b> sideways to add curl, and press <b>Throw</b>.</p>
         <p class="note">Your thrower is weak: nothing gets to the house unless it’s swept. Good luck, skip.</p>`,
];
let introStep = 0;
function startIntro() { introStep = 0; renderIntro(); show('screen-intro'); }
function renderIntro() {
  $('#intro-body').innerHTML = INTRO[introStep]();
  $('#btn-intro-next').textContent = introStep === INTRO.length - 1 ? 'Start the first end' : 'Next';
}
$('#btn-intro-next').onclick = () => { if (introStep < INTRO.length - 1) { introStep++; renderIntro(); } else newGame(); };
$('#btn-intro-skip').onclick = newGame;

/* =====================================================================
   GAME STATE
   ===================================================================== */
const G = {
  totalEnds: 4,
  ends: [],          // [{red, yellow}] points per end (null = not played)
  endIdx: 0,
  hammer: 'red',
  shot: 0,           // 0..15 within the end
  stones: [],
  phase: 'idle',     // idle | aim | moving | opp | over
  active: [],        // the two sweepers on the ice
  sweepMode: {},     // id -> 'distance' | 'curl' | null
  thrown: null,
  oppStone: null,
  chirped: false,    // one chirp per stone
  snapshot: null,
  fgzProtected: [],
  timeScale: 1,
  aim: null,         // { angle, len, curlOff }
  cam: 0,            // world x at the bottom of the view
  told: {},          // one-time how-to lines already said this game
  tipped: new Set(), // sweepers the booth already explained this stone
  curlAsked: false,  // has the player ever asked for curl?
  noCurlStones: 0,   // your stones thrown since the last curl nudge, without asking for curl
  lastCount: '',     // last count the booth announced
};

function newGame() {
  G.ends = Array.from({ length: G.totalEnds }, () => ({ red: null, yellow: null }));
  G.endIdx = 0;
  G.hammer = Math.random() < 0.5 ? 'red' : 'yellow';
  G.active = [];
  $('#feed').innerHTML = '';
  castQueue.length = 0;
  G.told = {}; G.curlAsked = false; G.noCurlStones = 0;
  [0, 1].forEach((i) => { $(`#side-${i} .side-log`).innerHTML = ''; });
  hideOverlay();
  show('screen-game');
  G.cam = camMax();
  cast('pbp', 'coin', { hammer: teamWord(G.hammer) });
  startEnd();
}

function startEnd() {
  G.stones = [];
  G.shot = 0;
  hideOverlay();
  G.lastCount = '';
  feedDivider(`End ${G.endIdx + 1}${G.endIdx >= G.totalEnds ? ' (extra end)' : ''}`);
  cast('pbp', G.endIdx >= G.totalEnds ? 'extraStart' : 'endStart', { end: G.endIdx + 1 });
  if (G.endIdx > 0) cast('color', 'hammerNote', { hammer: teamWord(G.hammer) });
  renderScore();
  nextShot();
}

function teamForShot(n) { return n % 2 === 0 ? other(G.hammer) : G.hammer; }
function stonesLeft(team) {
  let thrown = 0;
  for (let i = 0; i < G.shot; i++) if (teamForShot(i) === team) thrown++;
  return 8 - thrown;
}

function nextShot() {
  renderScore();
  if (G.shot >= 16) return scoreEnd();
  if (teamForShot(G.shot) === 'red') beginPlayerTurn();
  else oppTurn();
}

/* ---------- player turn ---------- */
function beginPlayerTurn() {
  G.phase = 'aim';
  G.aim = null;
  G.chirped = false;
  G.active = shuffle(SWEEPERS).slice(0, 2);
  G.sweepMode = {};
  G.active.forEach((s) => (G.sweepMode[s.id] = null));
  const n = 9 - stonesLeft('red');
  renderSides(`End ${G.endIdx + 1} · your stone ${n} of 8`);
  G.tipped = new Set();
  cast('pbp', 'brooms', { a: G.active[0].name, b: G.active[1].name });
  if (!G.told.aim) { G.told.aim = true; cast('color', 'howAim'); }
  // nobody's asked for curl yet: one of the sweepers mentions it
  if (!G.curlAsked && G.noCurlStones >= 2) {
    G.noCurlStones = -2;  // next reminder after 4 more stones
    const i = Math.floor(Math.random() * 2), s = G.active[i];
    setTimeout(() => sideLog(i, esc(s.curlTip[Math.floor(Math.random() * s.curlTip.length)]), 'sw'), 1200);
  }
  updateToolbar();
}

function throwStone() {
  if (G.phase !== 'aim' || !G.aim) return;
  const { angle, len, curlOff } = G.aim;
  const D = aimDistance();
  let v = Math.sqrt(2 * FRICTION * D);
  v *= 1 + gauss() * 0.012;           // the thrower is human
  const a = angle + gauss() * 0.0012;
  const curl = (curlOff / curlMax()) * (1 + gauss() * 0.08);

  G.snapshot = G.stones.filter((s) => s.inPlay).map((s) => ({ ...s }));
  G.fgzProtected = G.shot < 5 ? G.stones.filter((s) => s.inPlay && s.team === 'yellow' && inFGZ(s)) : [];
  const st = { team: 'red', x: 0, y: 0, vx: v * Math.cos(a), vy: v * Math.sin(a), curl, rot: 0, thrown: true, hit: false, inPlay: true, swept: false, pull: len / pullMax() };
  G.stones.push(st);
  G.thrown = st;
  G.aim = null;
  G.phase = 'moving';
  G.timeScale = 1;
  cast('pbp', 'release');
  if (!G.told.sweep) { G.told.sweep = true; cast('color', 'howSweep'); }
  updateToolbar();
}

function inFGZ(s) { return s.x - R > FAR_HOG && s.x < TEE && distTee(s) > HOUSE[0] + R; }

function afterPlayerStone() {
  const st = G.thrown;
  Object.keys(G.sweepMode).forEach((k) => (G.sweepMode[k] = null));
  renderSideHeads();

  if (!G.curlAsked) G.noCurlStones++;
  if (st.inPlay && !st.hit && st.x - R < FAR_HOG) {
    removeStone(st, 'hog');
    cast('pbp', 'resHog'); cast('color', 'tipHog');
    chirp('hog');
  } else if (G.fgzProtected.some((s) => !s.inPlay)) {
    G.stones = G.snapshot.map((s) => ({ ...s, vx: 0, vy: 0 }));
    cast('pbp', 'resFgz'); cast('color', 'tipFgz');
    chirp('fgz');
  } else if (!st.inPlay) {
    if (st.hit) cast('pbp', 'resHitOut');
    else {
      cast('pbp', 'resOut');
      cast('color', st.outReason === 'side' ? 'tipSide' : 'tipThrough');
      chirp(st.outReason === 'side' ? 'side' : 'through');
    }
  } else {
    const d = distTee(st) - R;
    const inHouse = d <= HOUSE[0];
    cast('pbp', d <= HOUSE[3] ? 'resButton' : d <= HOUSE[2] ? 'resFour' : inHouse ? 'resHouse' : st.x < TEE ? 'resGuard' : 'resBehind');
    // short of the house when you were clearly trying to get there
    if (!inHouse && !st.hit && st.x < TEE && (st.swept || st.pull > 0.85)) { chirp('light'); cast('color', st.swept ? 'tipLight' : 'tipNoSweep'); }
    else if (!inHouse && !st.hit && st.x > TEE) { chirp('heavy'); cast('color', 'tipHeavy'); }
    else if (!inHouse && !st.swept && !st.hit) cast('color', 'tipNoSweep');
    else if (d <= HOUSE[2] && Math.random() < 0.5) cast('color', 'praise');
  }
  announceCount();
  G.thrown = null;
  G.shot++;
  G.phase = 'idle';
  updateToolbar();
  setTimeout(nextShot, 1100);
}

/* ---------- opponent turn: their stone slides in (it never hits anything) ---------- */
function oppTurn() {
  G.phase = 'opp';
  G.timeScale = 1;
  updateToolbar();
  setTimeout(() => {
    const plan = planOppStone();
    if (!plan) {
      cast('pbp', 'oppMiss');
      G.shot++;
      G.phase = 'idle';
      return setTimeout(nextShot, 900);
    }
    const st = { team: 'yellow', x: 0, y: 0, vx: 0, vy: 0, curl: 0, rot: rand(0, 6), thrown: false, hit: false, inPlay: true,
                 anim: { pts: plan.pts, t: 0, spin: Math.sign(plan.curl) }, msg: plan.msg };
    G.stones.push(st);
    G.oppStone = st;
    cast('pbp', 'oppRelease');
    updateToolbar();
  }, 500);
}

function finishOppStone() {
  const st = G.oppStone;
  const last = st.anim.pts[st.anim.pts.length - 1];
  st.x = last[0]; st.y = last[1];
  st.anim = null;
  G.oppStone = null;
  cast('pbp', st.msg);
  G.shot++;
  announceCount();
  G.phase = 'idle';
  updateToolbar();
  setTimeout(nextShot, 900);
}

function freeSpot(x, y) {
  if (x - R <= FAR_HOG + 0.05 || x >= BACK || Math.abs(y) + R >= HALF_W - 0.08) return false;
  return G.stones.every((s) => !s.inPlay || Math.hypot(s.x - x, s.y - y) >= 2 * R + 0.02);
}

// Simulate an unswept stone from the hog line, heading straight, and record its path.
function simPath(v, curl) {
  const pts = [];
  let x = 0, y = 0, h = 0, sp = v, i = 0;
  const dt = 1 / 120;
  while (true) {
    sp -= FRICTION * dt;
    if (sp <= 0) break;
    h += (curl * CURL_K) / (sp + CURL_V0) * dt;
    x += sp * Math.cos(h) * dt; y += sp * Math.sin(h) * dt;
    if (i++ % 2 === 0) pts.push([x, y]);
  }
  pts.push([x, y]);
  return pts;
}

// Find a curling path from the hog line that stops on (tx, ty) without touching any stone.
function planPath(tx, ty) {
  const dist = Math.hypot(tx, ty);
  for (const curl of shuffle([0.9, -0.9]).concat(shuffle([0.45, -0.45]))) {
    let v = Math.sqrt(2 * FRICTION * dist), pts;
    for (let k = 0; k < 4; k++) {
      pts = simPath(v, curl);
      const e = pts[pts.length - 1];
      v *= Math.sqrt(dist / Math.hypot(e[0], e[1]));
    }
    const e = pts[pts.length - 1];
    const rot = Math.atan2(ty, tx) - Math.atan2(e[1], e[0]);
    const c = Math.cos(rot), s = Math.sin(rot);
    pts = pts.map(([x, y]) => [x * c - y * s, x * s + y * c]);
    const clear = pts.every(([x, y]) => Math.abs(y) + R < HALF_W &&
      G.stones.every((o) => !o.inPlay || Math.hypot(o.x - x, o.y - y) >= 2 * R + 0.01));
    if (clear) { pts[pts.length - 1] = [tx, ty]; return { pts, curl }; }
  }
  return null;
}

function planOppStone() {
  const reds = G.stones.filter((s) => s.inPlay && s.team === 'red');
  const last = G.shot === 15;
  const wCenter = last ? 0.8 : 0.45, wNear = reds.length ? (last ? 0.2 : 0.35) : 0, wGuard = last ? 0 : 0.2;
  const total = wCenter + wNear + wGuard;
  for (let tries = 0; tries < 120; tries++) {
    let r = Math.random() * total, x, y, kind;
    if ((r -= wCenter) < 0) {
      const rad = HOUSE[0] * 0.9 * Math.sqrt(Math.random()), th = rand(0, Math.PI * 2);
      x = TEE + rad * Math.cos(th); y = rad * Math.sin(th); kind = 'center';
    } else if ((r -= wNear) < 0) {
      const t = reds[Math.floor(Math.random() * reds.length)];
      const rad = 2 * R + rand(0.03, 0.45), th = rand(0, Math.PI * 2);
      x = t.x + rad * Math.cos(th); y = t.y + rad * Math.sin(th); kind = 'near';
    } else {
      x = rand(FAR_HOG + 1.0, TEE - HOUSE[0] - 0.5); y = rand(-1.0, 1.0); kind = 'guard';
    }
    if (!freeSpot(x, y)) continue;
    const path = planPath(x, y);
    if (!path) continue;
    let msg;
    if (kind === 'guard') msg = 'oppGuard';
    else if (kind === 'near') msg = 'oppNear';
    else msg = distTee({ x, y }) < HOUSE[2] ? 'oppFour' : 'oppHouse';
    return { ...path, msg };
  }
  return null;
}

function removeStone(s, reason) { s.inPlay = false; s.vx = s.vy = 0; s.outReason = reason; }

/* ---------- scoring ---------- */
function scoreEnd() {
  G.phase = 'over';
  updateToolbar();
  const { scorer, pts } = countEnd();
  const e = G.ends[G.endIdx];
  e.red = scorer === 'red' ? pts : 0;
  e.yellow = scorer === 'yellow' ? pts : 0;

  let msg;
  if (!scorer) msg = `Blank end. ${G.hammer === 'red' ? 'You keep' : 'The opponent keeps'} the hammer.`;
  else {
    msg = `${scorer === 'red' ? 'You score' : 'The opponent scores'} ${pts}.`;
    if (scorer !== G.hammer) msg += scorer === 'red' ? ' A steal!' : ' Stolen.';
    G.hammer = other(scorer);
  }
  if (!scorer) cast('pbp', 'blank', { hammer: teamWord(G.hammer) });
  else {
    cast('pbp', scorer === 'red' ? 'scoreRed' : 'scoreYellow', { n: NUM_WORDS[pts] });
    if (/steal|Stolen/.test(msg)) cast('pbp', 'steal');
  }
  if (scorer === 'yellow') { G.chirped = false; chirp('theyScore'); cast('color', 'tipAfterLoss'); }
  renderScore();

  const tot = totals();
  const lastEnd = G.endIdx >= G.ends.length - 1;
  if (lastEnd && tot.red !== tot.yellow) {
    const won = tot.red > tot.yellow;
    const score = `${Math.max(tot.red, tot.yellow)}–${Math.min(tot.red, tot.yellow)}`;
    cast('pbp', won ? 'win' : 'lose', { score });
    if (!won) { G.chirped = false; chirp('lose'); cast('color', 'loseTip'); }
    showOverlay(`<div class="big">${won ? 'You win' : 'You lose'} ${Math.max(tot.red, tot.yellow)}–${Math.min(tot.red, tot.yellow)}</div>
      <div class="row"><button id="ov-again">Play again</button><button class="link" id="ov-menu">Main menu</button></div>`);
    $('#ov-again').onclick = () => newGame();
    $('#ov-menu').onclick = () => { hideOverlay(); show('screen-menu'); };
    return;
  }
  if (lastEnd) {
    G.ends.push({ red: null, yellow: null });
    msg += ' Tied, so we play an extra end.';
  }
  showOverlay(`<div class="big">${msg}</div><button id="ov-next">Next end</button>`);
  $('#ov-next').onclick = () => { G.endIdx++; startEnd(); };
}

// Who would score, and how many, if the end stopped right now.
function countEnd() {
  const inHouse = G.stones.filter((s) => s.inPlay && !s.anim && distTee(s) - R <= HOUSE[0]).sort((a, b) => distTee(a) - distTee(b));
  let scorer = null;
  const counting = [];
  if (inHouse.length) {
    scorer = inHouse[0].team;
    for (const s of inHouse) { if (s.team !== scorer) break; counting.push(s); }
  }
  return { scorer, pts: counting.length, counting };
}

function totals() {
  return G.ends.reduce((t, e) => ({ red: t.red + (e.red || 0), yellow: t.yellow + (e.yellow || 0) }), { red: 0, yellow: 0 });
}

/* =====================================================================
   FEED (centre) and SWEEPER PANELS (left / right)
   ===================================================================== */
function feed(html, cls = '') {
  const box = $('#feed');
  const el = document.createElement('div');
  el.className = 'm ' + cls;
  el.innerHTML = html;
  box.appendChild(el);
  box.scrollTop = box.scrollHeight;
}
const feedDivider = (t) => feed(esc(t), 'div');

// The booth talks one line at a time, like a real broadcast.
const castQueue = [];
let castTimer = null;
const teamWord = (t) => (t === 'red' ? 'Red' : 'Yellow');
function cast(who, key, vars = {}) {
  const lines = BROADCAST[key];
  let line = lines[Math.floor(Math.random() * lines.length)];
  line = line.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : ''));
  line = line.charAt(0).toUpperCase() + line.slice(1);
  castQueue.push({ who, line });
  if (!castTimer) pumpCast();
}
function pumpCast() {
  const item = castQueue.shift();
  if (!item) { castTimer = null; return; }
  feed(`<span class="who">${CASTERS[item.who]}</span>${esc(item.line)}`, item.who);
  castTimer = setTimeout(pumpCast, castQueue.length > 3 ? 500 : 1100);
}
// After a stone settles, say who's counting if it changed.
function announceCount() {
  const { scorer, pts } = countEnd();
  const key = scorer ? scorer + pts : 'none';
  if (key === G.lastCount) return;
  const wasSomething = G.lastCount && G.lastCount !== 'none';
  G.lastCount = key;
  if (scorer) cast('color', 'sitting', { team: teamWord(scorer), n: NUM_WORDS[pts] });
  else if (wasSomething) cast('color', 'nobody');
}

// One of your sweepers lets you know how that went. `notFrom` = a sweeper who shouldn't be the one talking.
function chirp(kind, notFrom) {
  if (G.chirped || !G.active.length) return;
  const who = G.active.filter((s) => s !== notFrom);
  if (!who.length) return;
  G.chirped = true;
  const s = who[Math.floor(Math.random() * who.length)];
  const i = G.active.indexOf(s);
  const line = s.chirps[kind][Math.floor(Math.random() * s.chirps[kind].length)];
  setTimeout(() => sideLog(i, esc(line), 'sw chirp'), 600);
}

function sideLog(i, html, cls) {
  const box = $(`#side-${i} .side-log`);
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  box.appendChild(el);
  box.scrollTop = box.scrollHeight;
}

// New stone: each panel gets its sweeper, a fresh log and a fresh header.
function renderSides(label) {
  G.active.forEach((s, i) => {
    const side = $(`#side-${i}`);
    side.style.setProperty('--c', s.color);
    side.dataset.sweep = s.id;
    side.querySelector('.side-log').innerHTML = '';
    side.querySelector('input').placeholder = `Talk to ${s.name}…`;
    sideLog(i, esc(label), 'div');
  });
  renderSideHeads();
}

function renderSideHeads() {
  G.active.forEach((s, i) => {
    const m = G.sweepMode[s.id];
    $(`#side-${i} .side-head`).innerHTML = `<span>${s.name}</span><span class="mode">${m === 'distance' ? 'sweeping' : m === 'curl' ? 'sweeping for curl' : ''}</span>`;
  });
}

[0, 1].forEach((i) => {
  const side = $(`#side-${i}`);
  const form = side.querySelector('form');
  form.onsubmit = (e) => {
    e.preventDefault();
    const inp = form.querySelector('input');
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    const s = SWEEPERS.find((x) => x.id === side.dataset.sweep);
    if (!s) return;
    sideLog(i, esc(text), 'you');
    if (englishIntent(text) === 'curl' || frenchParse(text, new Set()).intent === 'curl') G.curlAsked = true;
    const moving = G.phase === 'moving' && G.thrown && G.thrown.inPlay && Math.hypot(G.thrown.vx, G.thrown.vy) > 0;
    const { reply, action } = s.respond(text, { moving, names: new Set(SWEEPERS.map((x) => norm(x.name))) });
    setTimeout(() => {
      sideLog(i, esc(reply), 'sw');
      if (action && G.phase === 'moving' && s.id in G.sweepMode) {
        const was = G.sweepMode[s.id];
        G.sweepMode[s.id] = action === 'stop' ? null : action;
        if (action !== 'stop' && G.thrown) G.thrown.swept = true;
        if (was !== G.sweepMode[s.id]) cast('pbp', action === 'stop' ? 'sweepOff' : action === 'curl' ? 'curlOn' : 'sweepOn', { name: s.name });
        renderSideHeads();
      } else if (!action && moving) {
        if (!G.tipped.has(s.id)) {
          G.tipped.add(s.id);
          const key = s.id === 'french' ? 'ignoredFrench' : s.id === 'dirty' ? 'ignoredDirty' : 'ignoredPolite';
          cast('color', key, { name: s.name });
        }
        if (Math.random() < 0.35) chirp('ignored', s);
      }
    }, 250);
  };
});

/* =====================================================================
   SCOREBOARD
   ===================================================================== */
const HAMMER_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" aria-label="hammer"><g fill="#1d1d1f" transform="rotate(-40 12 12)"><rect x="10.6" y="8" width="2.8" height="15" rx="1.2"/><rect x="4.5" y="2" width="15" height="6.5" rx="1.2"/></g></svg>`;

function renderScore() {
  if (!G.ends.length) return;
  const tot = totals();
  const live = G.phase !== 'over' && G.ends[G.endIdx] && G.ends[G.endIdx].red === null ? countEnd() : null;
  const head = G.ends.map((_, i) => `<th class="${i === G.endIdx ? 'cur' : ''}">${i < G.totalEnds ? i + 1 : 'X'}</th>`).join('');
  const row = (team) => {
    const left = stonesLeft(team);
    const dots = Array.from({ length: 8 }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('');
    const cells = G.ends.map((e, i) => {
      let v = e[team] ?? '';
      if (live && i === G.endIdx && live.scorer === team) v = `<span class="prov" title="If the end finished now">+${live.pts}</span>`;
      return `<td class="${i === G.endIdx ? 'cur' : ''}">${v}</td>`;
    }).join('');
    return `<tr><td class="ham">${G.hammer === team ? HAMMER_SVG : ''}</td>
      <td class="team"><span class="swatch" style="background:${COLORS[team]}"></span>${TEAM_NAME[team]}<span class="dots">${dots}</span></td>
      ${cells}<td class="tot">${tot[team]}</td></tr>`;
  };
  $('#scoreboard').innerHTML = `<table><tr><th></th><th></th>${head}<th>T</th></tr>${row('red')}${row('yellow')}</table>`;
}

/* =====================================================================
   OVERLAY / TOOLBAR
   ===================================================================== */
function showOverlay(html) { const o = $('#overlay'); o.innerHTML = html; o.classList.remove('hidden'); }
function hideOverlay() { $('#overlay').classList.add('hidden'); }

const aimDistance = () => D_MIN + (G.aim.len / pullMax()) * (D_MAX - D_MIN);

function updateToolbar() {
  const aiming = G.phase === 'aim';
  $('#btn-throw').disabled = !(aiming && G.aim);
  $('#btn-ff').classList.toggle('hidden', !(G.phase === 'moving' || (G.phase === 'opp' && G.oppStone)));
  $('#btn-ff').textContent = G.timeScale > 1 ? 'Normal speed' : 'Fast-forward';
  if (G.ends.length) {
    const end = G.endIdx < G.totalEnds ? `End ${G.endIdx + 1}` : 'Extra end';
    $('#booth-status').textContent = G.phase === 'over' ? `${end} · final` : `${end} · stone ${Math.min(16, G.shot + 1)} of 16`;
  }
}

$('#btn-throw').onclick = throwStone;
$('#btn-ff').onclick = () => { G.timeScale = G.timeScale > 1 ? 1 : 4; updateToolbar(); };
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if ((e.key === 'Enter' || e.key === ' ') && G.phase === 'aim' && G.aim) { e.preventDefault(); throwStone(); }
});

/* =====================================================================
   CANVAS: sizing, camera, transforms, input
   ===================================================================== */
const cv = $('#sheet');
const ctx = cv.getContext('2d');
let S = 50, CW = 260, CH = 550; // px per metre, css size

function resize() {
  const wrap = cv.parentElement;
  const h = wrap.clientHeight, w = wrap.clientWidth;
  if (!h || !w) return;
  S = Math.min(h / VIEW_LEN, w / (2 * HALF_W + 2 * VIEW_PAD));
  CW = Math.round((2 * HALF_W + 2 * VIEW_PAD) * S);
  CH = Math.round(h);
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(CW * dpr);
  cv.height = Math.round(CH * dpr);
  cv.style.width = CW + 'px';
  cv.style.height = CH + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  G.cam = clamp(G.cam, camMin(), camMax());
}
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(cv.parentElement);

const viewLen = () => CH / S;
const camMin = () => VIEW_X0;
const camMax = () => Math.max(VIEW_X0, VIEW_X1 - viewLen());
// world -> screen
const X = (y) => (y + HALF_W + VIEW_PAD) * S;
const Y = (x) => CH - (x - G.cam) * S;

const pullMax = () => 170;
const curlMax = () => 34;
const ARROW_SCALE = 1.6;
const AIM_CAM_DROP = 1.0;  // while aiming, the view sits this many metres lower (back line still visible)
// where the delivery is drawn while aiming: well above the bottom of the view, but short of the far hog line
const aimGhostX = () => Math.max(0, Math.min(FAR_HOG - 0.5, G.cam + viewLen() * 0.22));   // the drawn arrow is a bit longer than the pull, so curl reads clearly

function updateCamera(dt) {
  let target = G.phase === 'aim' ? Math.max(camMin(), camMax() - AIM_CAM_DROP) : camMax();  // rest on the house
  const focus = G.phase === 'moving' ? G.thrown : G.phase === 'opp' ? G.oppStone : null;
  if (focus && focus.inPlay) target = clamp(focus.x - viewLen() * 0.3, camMin(), camMax());
  G.cam += (target - G.cam) * (1 - Math.exp(-dt * 5));
}

// While aiming, the camera is on the house: the delivery is drawn where the line enters the view.
function arrowGeom() {
  const a = G.aim;
  const gx = aimGhostX();
  const gy = Math.tan(a.angle) * gx;
  const S0 = { x: X(gy), y: Y(gx) };
  const dir = { x: Math.sin(a.angle), y: -Math.cos(a.angle) };
  const n = { x: Math.cos(a.angle), y: Math.sin(a.angle) };  // screen-right when aiming straight
  const L = a.len * ARROW_SCALE;
  const E = { x: S0.x + dir.x * L, y: S0.y + dir.y * L };
  const M = { x: (S0.x + E.x) / 2, y: (S0.y + E.y) / 2 };
  const H = { x: M.x + n.x * a.curlOff, y: M.y + n.y * a.curlOff };
  const C = { x: M.x + 2 * n.x * a.curlOff, y: M.y + 2 * n.y * a.curlOff };
  return { S0, E, M, H, C, n, dir, gx, gy };
}

let drag = null;
function evPos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

cv.addEventListener('pointerdown', (e) => {
  if (G.phase !== 'aim') return;
  const p = evPos(e);
  cv.setPointerCapture(e.pointerId);
  if (G.aim) {
    const g = arrowGeom();
    if (Math.hypot(p.x - g.H.x, p.y - g.H.y) < 18) { drag = { kind: 'curl' }; return; }
  }
  drag = { kind: 'aim', start: p, curlOff: G.aim ? G.aim.curlOff : 0 };
});
cv.addEventListener('pointermove', (e) => {
  const p = evPos(e);
  if (G.phase === 'aim' && G.aim && !drag) {
    const g = arrowGeom();
    cv.style.cursor = Math.hypot(p.x - g.H.x, p.y - g.H.y) < 18 ? 'grab' : 'crosshair';
  }
  if (!drag || G.phase !== 'aim') return;
  if (drag.kind === 'aim') {
    const fwd = p.y - drag.start.y;     // pulling down sends it up the sheet
    const lat = drag.start.x - p.x;     // pulling left aims right
    const len = Math.hypot(fwd, lat);
    if (len < 6) return;
    const angle = clamp(Math.atan2(lat * AIM_DAMP, Math.max(fwd, 1)), -MAX_AIM, MAX_AIM);
    G.aim = { angle, len: clamp(len, 0, pullMax()), curlOff: drag.curlOff };
  } else {
    const g = arrowGeom();
    G.aim.curlOff = clamp((p.x - g.M.x) * g.n.x + (p.y - g.M.y) * g.n.y, -curlMax(), curlMax());
  }
  updateToolbar();
});
const endDrag = () => {
  if (drag && drag.kind === 'aim' && G.aim && G.aim.len < 12) G.aim = null;
  if (drag && drag.kind === 'aim' && G.aim && !G.told.curl) { G.told.curl = true; cast('color', 'howCurl'); }
  drag = null;
  updateToolbar();
};
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);

/* =====================================================================
   PHYSICS
   ===================================================================== */
function step(dt) {
  for (const s of G.stones) {
    if (!s.inPlay || (!s.vx && !s.vy)) continue;
    const sp = Math.hypot(s.vx, s.vy);
    let fr = FRICTION, cm = 1;
    if (s === G.thrown) {
      for (const id in G.sweepMode) {
        const m = G.sweepMode[id];
        if (m) { fr *= SWEEP_FX[m].friction; cm *= SWEEP_FX[m].curl; }
      }
    }
    const nsp = Math.max(0, sp - fr * dt);
    if (nsp === 0) { s.vx = s.vy = 0; continue; }
    let h = Math.atan2(s.vy, s.vx);
    if (s.curl) h += (s.curl * cm * CURL_K) / (nsp + CURL_V0) * dt;
    s.vx = nsp * Math.cos(h); s.vy = nsp * Math.sin(h);
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.curl) s.rot += Math.sign(s.curl) * 0.9 * dt;
  }
  const live = G.stones.filter((s) => s.inPlay && !s.anim);
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= 2 * R || d === 0) continue;
    const nx = dx / d, ny = dy / d;
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    const push = (2 * R - d) / 2;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    if (rel <= 0) continue;
    const imp = rel * (1 + RESTITUTION) / 2;
    a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
    a.hit = b.hit = true;
    a.curl *= 0.3; b.curl *= 0.3;   // struck stones don't keep the thrower's spin
  }
  for (const s of live) {
    if (Math.abs(s.y) + R >= HALF_W) removeStone(s, 'side');
    else if (s.x - R > BACK) removeStone(s, 'back');
  }
}

function stepOpp(dt) {
  const st = G.oppStone;
  st.anim.t += dt;
  const i = Math.floor(st.anim.t * 60);
  const pts = st.anim.pts;
  if (i >= pts.length - 1) return finishOppStone();
  const f = st.anim.t * 60 - i;
  st.x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f;
  st.y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
  st.rot += st.anim.spin * 0.9 * dt;
}

/* =====================================================================
   RENDER
   ===================================================================== */
function drawSheet() {
  ctx.clearRect(0, 0, CW, CH);
  // ice
  ctx.fillStyle = '#f4f8fb';
  ctx.fillRect(0, Y(VIEW_X1), CW, Y(VIEW_X0) - Y(VIEW_X1));
  // house
  const rings = ['#7fa9d8', '#f4f8fb', '#d98383', '#f4f8fb'];
  HOUSE.forEach((r, i) => { ctx.fillStyle = rings[i]; ctx.beginPath(); ctx.arc(X(0), Y(TEE), r * S, 0, Math.PI * 2); ctx.fill(); });
  // lines across the sheet
  const across = (x, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(X(-HALF_W), Y(x)); ctx.lineTo(X(HALF_W), Y(x)); ctx.stroke(); };
  ctx.strokeStyle = '#c9d3dc'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(X(0), Y(VIEW_X0)); ctx.lineTo(X(0), Y(VIEW_X1)); ctx.stroke(); // centre line
  across(0, 3, '#b84a4a');
  across(FAR_HOG, 3, '#b84a4a');
  across(TEE, 1, '#5b6770');
  across(BACK, 1, '#5b6770');
  // side lines + end of sheet
  ctx.strokeStyle = '#9aa5ae'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(X(-HALF_W), Y(VIEW_X0)); ctx.lineTo(X(-HALF_W), Y(VIEW_X1)); ctx.lineTo(X(HALF_W), Y(VIEW_X1)); ctx.lineTo(X(HALF_W), Y(VIEW_X0));
  ctx.stroke();
  ctx.fillStyle = '#a0aab2'; ctx.font = '10px -apple-system, sans-serif';
  ctx.fillText('HOG', X(-HALF_W) + 4, Y(0) - 5);
  ctx.fillText('HOG', X(-HALF_W) + 4, Y(FAR_HOG) - 5);
}

function drawStone(s, x, y) {
  const r = R * S;
  ctx.fillStyle = '#7d858c';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS[s.team];
  ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = Math.max(1, r * 0.22); ctx.lineCap = 'round';
  const hx = Math.cos(s.rot) * r * 0.5, hy = Math.sin(s.rot) * r * 0.5;
  ctx.beginPath(); ctx.moveTo(x - hx, y - hy); ctx.lineTo(x + hx, y + hy); ctx.stroke();
}

// Scoring circle: centred on the button, out to the opponent's closest stone (or the edge of the house).
// Every stone of the scoring team inside it counts.
function drawScoreCircle() {
  const { scorer, counting } = countEnd();
  if (!scorer) return;
  const blocker = G.stones.filter((s) => s.inPlay && !s.anim && s.team !== scorer && distTee(s) - R <= HOUSE[0])
    .reduce((m, s) => Math.min(m, distTee(s)), Infinity);
  const rad = Math.min(blocker, HOUSE[0] + R);
  ctx.save();
  ctx.fillStyle = COLORS[scorer]; ctx.globalAlpha = 0.16;
  ctx.beginPath(); ctx.arc(X(0), Y(TEE), rad * S, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1; ctx.strokeStyle = COLORS[scorer]; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
  ctx.beginPath(); ctx.arc(X(0), Y(TEE), rad * S, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  G._counting = counting;
}
function drawCounting() {
  ctx.strokeStyle = '#1d1d1f'; ctx.lineWidth = 1.5;
  for (const s of G._counting || []) { ctx.beginPath(); ctx.arc(X(s.y), Y(s.x), R * S + 3, 0, Math.PI * 2); ctx.stroke(); }
}

function drawSweepers(s, t) {
  // faceless: just a coloured broom pad scrubbing in front of the stone
  const sp = Math.hypot(s.vx, s.vy); if (!sp) return;
  const dx = s.vx / sp, dy = s.vy / sp, nx = -dy, ny = dx;
  G.active.forEach((sw, i) => {
    const m = G.sweepMode[sw.id]; if (!m) return;
    const side = i === 0 ? -1 : 1;
    const ahead = 0.35 + i * 0.12;
    const wob = Math.sin(t * (m === 'distance' ? 28 : 16) + i) * 0.12;
    const lat = m === 'curl' ? side * 0.22 + wob * 0.5 : wob;
    const px = s.x + dx * ahead + nx * lat, py = s.y + dy * ahead + ny * lat;
    ctx.save();
    ctx.translate(X(py), Y(px));
    ctx.rotate(Math.atan2(-dx, dy));     // pad lies across the direction of travel
    ctx.fillStyle = sw.hex;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-0.16 * S, -0.04 * S, 0.32 * S, 0.08 * S);
    ctx.restore();
  });
}

function drawAim() {
  if (G.phase !== 'aim') return;
  const g = G.aim ? arrowGeom() : { S0: { x: X(0), y: Y(aimGhostX()) }, gx: aimGhostX() };
  ctx.globalAlpha = G.aim ? 1 : 0.55;
  drawStone({ team: 'red', rot: 0 }, g.S0.x, g.S0.y);
  ctx.globalAlpha = 1;
  if (g.gx > 1) {
    ctx.fillStyle = '#a0aab2'; ctx.font = '10px -apple-system, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`↓ thrower is ${Math.round(g.gx)} m back`, CW / 2, CH - 6);
    ctx.textAlign = 'start';
  }
  if (!G.aim) return;
  // line of delivery, extended up the sheet
  ctx.setLineDash([4, 6]); ctx.strokeStyle = 'rgba(29,29,31,.28)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(g.S0.x, g.S0.y); ctx.lineTo(g.S0.x + g.dir.x * 3000, g.S0.y + g.dir.y * 3000); ctx.stroke();
  ctx.setLineDash([]);
  // the arrow (bends with curl)
  ctx.strokeStyle = '#1d1d1f'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(g.S0.x, g.S0.y); ctx.quadraticCurveTo(g.C.x, g.C.y, g.E.x, g.E.y); ctx.stroke();
  const ta = Math.atan2(g.E.y - g.C.y, g.E.x - g.C.x);
  ctx.fillStyle = '#1d1d1f';
  ctx.beginPath();
  ctx.moveTo(g.E.x + Math.cos(ta) * 4, g.E.y + Math.sin(ta) * 4);
  ctx.lineTo(g.E.x + Math.cos(ta + 2.5) * 11, g.E.y + Math.sin(ta + 2.5) * 11);
  ctx.lineTo(g.E.x + Math.cos(ta - 2.5) * 11, g.E.y + Math.sin(ta - 2.5) * 11);
  ctx.fill();
  // curl handle
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1d1d1f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(g.H.x, g.H.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

let lastT = performance.now();
function frame(now) {
  const real = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  if (document.querySelector('#screen-game.active')) {
    if (G.phase === 'moving') {
      const total = real * G.timeScale;
      const n = Math.ceil(total / (1 / 240));
      for (let i = 0; i < n; i++) step(total / n);
      if (G.stones.every((s) => !s.inPlay || (!s.vx && !s.vy))) afterPlayerStone();
    } else if (G.phase === 'opp' && G.oppStone) {
      stepOpp(real * OPP_SPEED * G.timeScale);
    }
    updateCamera(real);
    drawSheet();
    G._counting = [];
    drawScoreCircle();
    for (const s of G.stones) if (s.inPlay) drawStone(s, X(s.y), Y(s.x));
    drawCounting();
    if (G.phase === 'moving' && G.thrown && G.thrown.inPlay) drawSweepers(G.thrown, now / 1000);
    drawAim();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

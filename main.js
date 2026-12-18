/* Sophie Bird: landing page.
 *
 * The page is a world bigger than the screen. The patchwork star and the name
 * sit at its centre (0, 0); projects sit around it, and on small screens you
 * drag (or scroll) to reach the far ones. Clicking the name spins the star.
 *
 * Projects sit where PROJECTS says. Everything else (star, lines, drawings) is
 * placed with seeded randomness from a fixed seed, so every visit looks the same.
 */

/* ------------------------------------------------------------------ */
/* Edit this list to change the projects. Each one gets a hand-drawn    */
/* line from the name. Positions are shuffled per visit: some land      */
/* on screen, the rest further out.                                     */
/* ------------------------------------------------------------------ */
const PROJECTS = [
  // Pages of this site (folders next to index.html). Relative links, so they
  // work wherever the site is hosted.
  // `art` turns the label into a big picture button: an image path (a cut-out
  // sticker PNG) or the name of a drawing in ART below.
  // `at` is where it sits: [direction in degrees (0 = right, 90 = down), distance]
  // with distance 1 = WORLD below. The main things sit close; the small, informal
  // ones further out.
  // `date` shows above the title; leave it out for no date.
  { title: "Sewing and Textiles", date: "2021 – ongoing", note: "My textile projects over the years", href: "sewing/", art: "assets/dress.png", at: [195, 0.85] },
  { title: "Hurry Hard", date: "October 2026", note: "a curling game", href: "dh-game/", art: "house", at: [55, 1.9] },
  { title: "Academic sketchbook", note: "informal diagrams and notes", href: "sketchbook/", at: [290, 1.95] },
  // Other sites: these open in a new tab.
  { title: "Kirche am Südstern", date: "November 2026", note: "An ergodic digital history of nationalism, Berlin and Church", href: "https://ss-bird.github.io/sudstern-church/", external: true, art: "assets/sudstern.png", at: [135, 1.3] },
  { title: "DataHub", date: "September 2026 – ongoing", note: "Workstudy projects towards well understood innovative assessment and evaluation", href: "https://datahub-grading-models.vercel.app/", external: true, art: "assets/datahub.png", at: [345, 0.9] },
  { title: "Narrating Canada", date: "September 2026 – ongoing", note: "An interactive analysis of the construction of a nation within the Dear Canada Anthology", href: "https://narrating-canada.vercel.app/#/page/introduction/what", external: true, art: "assets/dear-canada.png", at: [238, 1.3] },
].filter((p) => p.href);

/* Drawings for picture buttons, made in code. The curling house seen from
   above: the rings you aim the stones at, with the button in the middle and the
   centre and tee lines crossing it. Rings in the usual colours: blue, white, red, white button. */
const ART = {
  house: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="58" fill="#fff"/>
    <circle cx="60" cy="60" r="52" fill="#1d5bbf"/>
    <circle cx="60" cy="60" r="38" fill="#fff"/>
    <circle cx="60" cy="60" r="26" fill="#d62828"/>
    <circle cx="60" cy="60" r="12" fill="#fff"/>
    <path d="M60 2V118M2 60H118" stroke="#000" stroke-width="1.6"/>
    <circle cx="60" cy="60" r="2.6" fill="#000"/>
  </svg>`,
};

/* How far out projects go: WORLD is distance 1 sideways and up/down, in px at
   scale 1. Each project's `at` multiplies it. */
const WORLD = [650, 380];

/* Overall size of everything on the page (1 = normal; 0.5 = half size).
   Also sets --scale for style.css. */
const SCALE = 1;
document.documentElement.style.setProperty("--scale", SCALE);

/* Fabrics for the patchwork: shrunk and cropped copies made by tools/build_assets.py
   (that script sets how big each plaid looks). */
const FABRICS = [
  "Ballantrae_Orange_Flat.jpg",
  "Barraglom_Plaid_Red_Flat.jpg",
  "CockburnMuted.jpg",
  "Fenwick_Olive_Flat.jpg",
  "plaid-grey.jpg",
  "plaid-ochre.jpg",
  "tartan_1.jpg",
].map((f) => `assets/patterns/tiles/${f}`);

/* The star is laid out in fixed design units and scaled as a whole, so its shape
   never changes. Like the lines, it keeps a fixed size on normal screens (so zooming
   out makes it smaller) and only shrinks on small screens. STAR_SIZE scales it overall. */
const STAR_DESIGN = 900;
const STAR_SIZE = 1;
const MAX_CANVAS = 4096;
/* The pieces: size in design units at the centre and at the tips, how many in
   each layer, and whether their edges are cut clean (true) or frayed. */
const PIECE_SIZE = [190, 85];
const PIECES = { back: 20, front: 34 };
const HARSH_EDGES = false;
/* Fabrics are shown in black and white with the contrast pushed; set false for colour. */
const MONO = false; // px per side, to keep memory sane on big zoomed-out screens

/* The line drawings, trimmed. `start`/`end` are where each drawing begins
   and ends inside its own box (0–1), so it can be rotated to point the right way. */
const LINES = [
  { src: "assets/cut/line_1.svg", aspect: 200.1 / 301.6, start: [0.06, 0.04], end: [0.95, 0.97] },
  { src: "assets/cut/line_2.svg", aspect: 185.8 / 275.6, start: [0.05, 0.04], end: [0.8, 0.97] },
  { src: "assets/cut/line_3.svg", aspect: 194.8 / 295.5, start: [0.05, 0.03], end: [0.91, 0.97] },
  { src: "assets/cut/line_4.svg", aspect: 169.4 / 283.1, start: [0.04, 0.04], end: [0.84, 0.97] },
];
const CIRCLES = [
  { src: "assets/cut/circle_1.svg", aspect: 202.6 / 197.5 }, // burst
  { src: "assets/cut/circle_2.svg", aspect: 210.2 / 177.4 }, // wiggly ring
];

/* Longest stretch one line drawing covers, in px; longer lines are pieced from
   several drawings along a curve. CURVE is how far the curve bows out (share of its length). */
const SEGMENT = 310;
const CURVE = [0.32, 0.6];

/* Spin: each click on the name adds speed (degrees per second); it then slows to a stop. */
const SPIN_KICK = 150;
const SPIN_MAX = 2200;
const SPIN_DRAG = 0.45; // proportional slow-down
const SPIN_FRICTION = 8; // constant slow-down, so it actually stops

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// The same arrangement (star, lines, drawings) every visit. Change DEFAULT_SEED for a
// different one; try them out first with ?seed=123 in the URL.
const DEFAULT_SEED = 21;
const SEED = (+new URLSearchParams(location.search).get("seed") || DEFAULT_SEED) >>> 0;

/* ---------- small helpers ---------- */

function rng(seed) {
  // mulberry32: tiny seeded random generator
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + next() * (hi - lo);
  next.int = (n) => Math.floor(next() * n);
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.shuffle = (arr) => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return next;
}

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/* ---------- fabrics ---------- */

async function loadFabrics() {
  const imgs = await Promise.all(FABRICS.map((src) => loadImage(src).catch(() => null)));
  return imgs.filter(Boolean);
}

/* ---------- patchwork star ---------- */

// Break each straight edge into small jittered steps so the patch looks cut and frayed.
function fray(poly, step, amp, r) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % poly.length];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.round(len / step));
    const nx = -(y1 - y0) / len;
    const ny = (x1 - x0) / len;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const j = k === 0 ? 0 : r.range(-amp, amp) * (r() < 0.12 ? 2.2 : 1);
      out.push([lerp(x0, x1, t) + nx * j, lerp(y0, y1, t) + ny * j]);
    }
  }
  return out;
}

function tracePath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

function patchShape(r, len, wid) {
  // Mostly elongated diamonds (a star quilt is built from them), with some quads and triangles.
  const roll = r();
  if (roll < 0.6) return [[len, 0], [0, wid], [-len * r.range(0.6, 1), 0], [0, -wid]];
  if (roll < 0.85) return [[len, wid * 0.8], [-len, wid], [-len * 0.9, -wid], [len * 1.05, -wid * 0.7]];
  return [[len, 0], [-len * 0.7, wid * 1.2], [-len * 0.8, -wid * 1.1]];
}

// How big one star design unit is on screen right now.
// Shared size factor for the star and the lines: 1 on normal screens, smaller on phones.
const sizeFactor = () => clamp(Math.min(window.innerWidth, window.innerHeight) / 500, 0.39, 1) * SCALE;
const starScale = () => sizeFactor() * STAR_SIZE;

// Size + position the canvas so its centre sits on the world origin (so it can spin in place).
// Cheap: used straight away on resize/zoom, before the sharper redraw.
function fitStar(canvas) {
  const size = canvas.dataset.design * starScale();
  Object.assign(canvas.style, { width: `${size}px`, height: `${size}px`, left: `${-size / 2}px`, top: `${-size / 2}px` });
}

// Draws the star centred on the canvas. Everything inside is in design units, so the
// same seed always gives the same shape; only the pixel resolution follows the screen.
// `post` is a filter (blur, colour) applied once to the finished star rather than live in CSS.
function drawPatchwork(canvas, tiles, { seed, arms, armOffset, count, sizeMul, shadow, wash, post, maxDpr }) {
  const r = rng(seed);
  const reach = STAR_DESIGN * 0.52;
  const unit = sizeMul;
  const S = Math.ceil(2 * (reach * 1.25 + 110 * unit));
  const px = Math.min(starScale() * Math.min(window.devicePixelRatio || 1, maxDpr), MAX_CANVAS / S);

  canvas.dataset.design = S;
  canvas.width = Math.round(S * px);
  canvas.height = Math.round(S * px);
  fitStar(canvas);
  const out = canvas.getContext("2d");
  // Draw on a scratch canvas, then copy it across through the filter in one go.
  const work = document.createElement("canvas");
  work.width = canvas.width;
  work.height = canvas.height;
  const ctx = work.getContext("2d");
  ctx.setTransform(px, 0, 0, px, 0, 0);

  const cx = S / 2;
  const cy = S / 2;
  const density = (reach / 400) ** 2;

  const armAngles = [];
  const armLens = [];
  const spin = r() * Math.PI * 2;
  for (let i = 0; i < arms; i++) {
    armAngles.push(spin + armOffset + (i / arms) * Math.PI * 2 + r.range(-0.08, 0.08));
    armLens.push(reach * r.range(0.62, 1.05));
  }

  // Lay out patches, then draw outermost first so the centre piles up on top.
  const patches = [];
  const n = Math.round(count * density);
  for (let k = 0; k < n; k++) {
    let t, ang, dist;
    if (r() < 0.18) {
      // dense core around the name
      t = r() * 0.25;
      ang = r() * Math.PI * 2;
      dist = Math.sqrt(r()) * reach * 0.45;
    } else {
      const a = r.int(arms);
      t = Math.pow(r(), 1.3);
      // sparser as it goes out: drop a growing share of far patches
      if (r() < Math.pow(t, 1.1) * 0.7) continue;
      const half = 0.36 * Math.pow(1 - t, 1.3) + 0.03; // arm narrows to a point
      ang = armAngles[a] + r.range(-half, half);
      dist = t * armLens[a];
      t = dist / reach;
    }
    patches.push({ t, ang, x: cx + Math.cos(ang) * dist, y: cy + Math.sin(ang) * dist });
  }
  patches.sort((a, b) => b.t - a.t);

  for (const p of patches) {
    const s = lerp(PIECE_SIZE[0], PIECE_SIZE[1], clamp(p.t, 0, 1)) * r.range(0.75, 1.25) * unit;
    const len = s * r.range(0.9, 1.6);
    const wid = s * r.range(0.32, 0.6);
    const rot = p.ang + r.range(-0.35, 0.35) * (1 + p.t * 2);
    const jit = s * 0.14;

    const base = patchShape(r, len, wid).map(([x, y]) => {
      x += r.range(-jit, jit);
      y += r.range(-jit, jit);
      return [p.x + x * Math.cos(rot) - y * Math.sin(rot), p.y + x * Math.sin(rot) + y * Math.cos(rot)];
    });
    const edge = HARSH_EDGES ? base : fray(base, 5, 0.6 + p.t * 4.5, r);

    // hard offset shadow: harsh, printed, not soft
    if (shadow) {
      ctx.save();
      ctx.translate(5, 5);
      tracePath(ctx, edge);
      ctx.fillStyle = `rgba(0,0,0,${shadow})`;
      ctx.fill();
      ctx.restore();
    }

    // fabric fill, rotated a bit off the patch (some on the bias)
    const tile = r.pick(tiles);
    const pat = ctx.createPattern(tile, "repeat");
    const grain = rot + (r() < 0.25 ? Math.PI / 4 : r.range(-0.12, 0.12));
    pat.setTransform(
      new DOMMatrix()
        .translate(p.x, p.y)
        .rotate((grain * 180) / Math.PI)
        .scale(r.range(0.75, 1.15))
        .translate(-r() * tile.width, -r() * tile.height)
    );
    tracePath(ctx, edge);
    ctx.fillStyle = pat;
    ctx.fill();

    // fade outer pieces into the paper, darken a few for contrast
    const fade = wash + p.t * 0.2 + r.range(0, 0.06);
    ctx.fillStyle = r() < 0.22 ? `rgba(0,0,0,${r.range(0.15, 0.35)})` : `rgba(255,255,255,${fade})`;
    ctx.fill();
  }

  out.clearRect(0, 0, canvas.width, canvas.height);
  if (post && "filter" in out) {
    out.filter = post.replace(/blur\(([\d.]+)px\)/, (_, b) => `blur(${b * px}px)`);
  } else if (post) {
    canvas.style.filter = post; // older browsers: fall back to a live CSS filter
  }
  out.drawImage(work, 0, 0);
  out.filter = "none";
}

/* ---------- hand drawings ---------- */

// Each look uses a pre-baked copy of the drawing (see tools/build_assets.py).
const VARIANT = { line: "halo", soft: "soft", mid: "mid", ring: "mid" };
const variantSrc = (src, v) => (v ? src.replace(/\.svg$/, `.${v}.svg`) : src);

function makeDrawing(src, cls) {
  const el = document.createElement("div");
  el.className = `drawing ${cls}`;
  const img = document.createElement("img");
  img.src = variantSrc(src, VARIANT[cls]);
  img.decoding = "async";
  img.alt = "";
  img.draggable = false;
  el.appendChild(img);
  return el;
}

// Centre a drawing at (x, y), `w` px wide, rotated `deg`.
function placeCentered(el, { x, y, w, aspect, deg }) {
  const h = w / aspect;
  Object.assign(el.style, {
    width: `${w}px`,
    height: `${h}px`,
    transform: `translate(${x - w / 2}px, ${y - h / 2}px) rotate(${deg}deg)`,
  });
}

// Stretch a line drawing so its start sits on `from` and its end on `to`.
function placeLine(el, line, from, to, flip) {
  const sx = flip ? 1 - line.start[0] : line.start[0];
  const ex = flip ? 1 - line.end[0] : line.end[0];
  const [sy, ey] = [line.start[1], line.end[1]];
  const dx = (ex - sx) * line.aspect; // drawing's own direction, in units of its height
  const dy = ey - sy;
  const D = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const h = D / Math.hypot(dx, dy);
  const w = h * line.aspect;
  const rot = Math.atan2(to[1] - from[1], to[0] - from[0]) - Math.atan2(dy, dx);
  const ox = sx * w;
  const oy = sy * h;
  Object.assign(el.style, {
    width: `${w}px`,
    height: `${h}px`,
    transformOrigin: `${ox}px ${oy}px`,
    transform: `translate(${from[0] - ox}px, ${from[1] - oy}px) rotate(${rot}rad)`,
  });
  el.firstChild.style.transform = flip ? "scaleX(-1)" : "";
}

/* ---------- elements ---------- */

const stage = document.getElementById("stage");
const world = document.getElementById("world");
const strays = document.getElementById("strays");
const scatter = document.getElementById("scatter");
const threads = document.getElementById("threads");
const nav = document.getElementById("projects");
const pipsEl = document.getElementById("pips");
const hint = document.querySelector(".hint");
const namesBtn = document.getElementById("names");
const nameImgs = [...namesBtn.querySelectorAll(".name")];
const canvasBack = document.getElementById("patch-back");
const canvasFront = document.getElementById("patch-front");
const layers = [...document.querySelectorAll(".layer")].map((el) => ({
  el,
  depth: +el.dataset.depth || 0, // how much it drifts with the mouse
  pan: el.dataset.pan ? +el.dataset.pan : 1, // how much it follows a drag (less = further back)
}));

/* ---------- motion state ---------- */

const state = {
  pan: { x: 0, y: 0 },       // where the world sits relative to the screen centre
  vel: { x: 0, y: 0 },       // drag momentum, px/s
  glide: null,               // pan target when jumping to a project
  bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0 },
  spin: 0,                   // star rotation, degrees
  omega: 0,                  // star spin speed, degrees/s
  mouse: [0, 0],
  mouseCur: [0, 0],
};
let drag = null;
let justDragged = false;
let raf = 0;
let last = 0;

/* ---------- names (click to spin the star) ---------- */

const nameRng = rng(SEED ^ 0x5eed);
// The name in front is always the third drawing (name_3); the other two sit
// blurred behind it. Clicking spins the star but keeps the name.
const FRONT_NAME = 2;
let front = FRONT_NAME;

function setFrontName() {
  nameImgs.forEach((img, i) => {
    const isFront = i === front;
    img.classList.toggle("front", isFront);
    if (!isFront) {
      img.style.setProperty("--dx", `${nameRng.range(-6, 6)}%`);
      img.style.setProperty("--dy", `${nameRng.range(-8, 8)}%`);
      img.style.setProperty("--rot", `${nameRng.range(-9, 9)}deg`);
      img.style.setProperty("--s", nameRng.range(0.92, 1.12).toFixed(3));
    }
  });
}
namesBtn.addEventListener("click", () => {
  state.omega = Math.min(state.omega + SPIN_KICK, reduceMotion ? 240 : SPIN_MAX);
  kick();
});
setFrontName();

/* ---------- drawings and projects ---------- */

const scatterEls = [
  { el: makeDrawing(CIRCLES[1].src, "soft"), c: CIRCLES[1], size: 2.0 },
  { el: makeDrawing(CIRCLES[0].src, "mid"), c: CIRCLES[0], size: 1.65 },
  { el: makeDrawing(CIRCLES[0].src, "soft"), c: CIRCLES[0], size: 0.9, off: true },
  { el: makeDrawing(CIRCLES[1].src, "ring"), c: CIRCLES[1], size: 1.35 },
];
scatterEls.forEach((s) => scatter.appendChild(s.el));

const strayEls = [...LINES, ...LINES.slice(0, 2), CIRCLES[1]].map((d) => ({ el: makeDrawing(d.src, "soft"), d }));
strayEls.forEach((s) => strays.appendChild(s.el));

const projectEls = PROJECTS.map((p, i) => {
  const group = document.createElement("div");
  threads.appendChild(group);

  const a = document.createElement("a");
  a.className = "tag";
  a.href = p.href;
  if (p.external) {
    a.target = "_blank";
    a.rel = "noopener"; // the new tab can't control this one
  }
  a.draggable = false;
  const label = `${p.date ? `<span class="date">${p.date}</span>` : ""}${p.title}${p.note ? `<small>${p.note}</small>` : ""}`;
  if (p.art) {
    // A picture button: the image (or drawing) big, the usual paper label pinned under it.
    a.className = "tag has-art";
    const pic = ART[p.art] || `<img src="${p.art}" alt="" draggable="false">`;
    a.innerHTML = `<span class="art">${pic}</span><span class="label">${label}</span>`;
  } else {
    a.innerHTML = label;
  }
  const hot = (on) => {
    threads.classList.toggle("has-hot", on);
    group.classList.toggle("hot", on);
  };
  a.addEventListener("mouseenter", () => hot(true));
  a.addEventListener("mouseleave", () => hot(false));
  a.addEventListener("focus", () => {
    hot(true);
    stage.scrollLeft = stage.scrollTop = 0; // stop the browser scrolling to it; we pan instead
    if (!onScreen(proj)) glideTo(proj.x, proj.y);
  });
  a.addEventListener("blur", () => hot(false));
  nav.appendChild(a);

  const pip = document.createElement("button");
  pip.className = "pip";
  pip.type = "button";
  pip.tabIndex = -1; // keyboard users reach projects through the labels themselves
  pip.innerHTML = `${p.title}<span class="arrow">→</span>`;
  pip.addEventListener("click", () => glideTo(proj.x, proj.y));
  pipsEl.appendChild(pip);

  const proj = { index: i, group, tag: a, pip, segs: [], x: 0, y: 0, w: 0, h: 0 };
  return proj;
});

/* ---------- layout ---------- */

// Push overlapping boxes apart; boxes marked `fixed` (the name) don't move.
function separate(boxes) {
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        if (a.fixed && b.fixed) continue;
        const ox = (a.w + b.w) / 2 + 14 * SCALE - Math.abs(a.x - b.x);
        const oy = (a.h + b.h) / 2 + 14 * SCALE - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        const alongY = oy < ox;
        const amt = alongY ? oy : ox;
        const sign = alongY ? (a.y < b.y ? -1 : 1) : a.x < b.x ? -1 : 1;
        const shareA = a.fixed ? 0 : b.fixed ? 1 : 0.5;
        const key = alongY ? "y" : "x";
        a[key] += sign * amt * shareA;
        b[key] -= sign * amt * (1 - shareA);
      }
    }
    if (!moved) break;
  }
}

function layout() {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const nw = namesBtn.offsetWidth;
  const nh = namesBtn.offsetHeight;
  const r = rng(SEED ^ 0xc1c1e);

  // circles around the name
  for (const s of scatterEls) {
    const ox = s.off ? nw * 0.32 : 0;
    const oy = s.off ? -nh * 0.28 : 0;
    placeCentered(s.el, { x: ox, y: oy, w: nw * s.size, aspect: s.c.aspect, deg: r.range(0, 360) });
  }

  // projects: each at its own fixed direction and distance (`at` in PROJECTS)
  const n = projectEls.length;
  // Fixed distances (scaled like everything else), so zooming out shows more of the
  // world rather than spreading the projects further apart.
  const U = sizeFactor();
  const reachX = WORLD[0] * U;
  const reachY = WORLD[1] * U;
  const boxes = projectEls.map((p, i) => {
    const [deg, dist] = PROJECTS[i].at || [(i / n) * 360, 1.2];
    const th = (deg * Math.PI) / 180;
    return {
      x: Math.cos(th) * reachX * dist,
      y: Math.sin(th) * reachY * dist,
      w: p.tag.offsetWidth,
      h: p.tag.offsetHeight,
    };
  });
  separate([...boxes, { x: 0, y: 0, w: nw * 0.85, h: nh * 0.85, fixed: true }]);

  const b = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  projectEls.forEach((p, i) => {
    Object.assign(p, boxes[i]);
    b.minX = Math.min(b.minX, p.x);
    b.maxX = Math.max(b.maxX, p.x);
    b.minY = Math.min(b.minY, p.y);
    b.maxY = Math.max(b.maxY, p.y);

    p.tag.style.left = `${p.x}px`;
    p.tag.style.top = `${p.y}px`;
    p.tag.style.setProperty("--rot", `${r.range(-7, 7).toFixed(1)}deg`);

    // The line: pieced from several drawings when the project is far away.
    const th = Math.atan2(p.y, p.x);
    const from = [Math.cos(th) * nw * 0.4, Math.sin(th) * nh * 0.4];
    const to = [p.x, p.y];
    const D = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const segLen = SEGMENT * sizeFactor();
    const nx = -(to[1] - from[1]) / D;
    const ny = (to[0] - from[0]) / D;
    // A cubic curve from the name to the label: an arc, or sometimes an S-bend.
    const bend = r.range(CURVE[0], CURVE[1]) * D * (r() < 0.5 ? -1 : 1);
    const bend2 = r() < 0.35 ? -bend * r.range(0.5, 1) : bend * r.range(0.6, 1.1);
    const c1 = [lerp(from[0], to[0], 0.3) + nx * bend, lerp(from[1], to[1], 0.3) + ny * bend];
    const c2 = [lerp(from[0], to[0], 0.7) + nx * bend2, lerp(from[1], to[1], 0.7) + ny * bend2];
    const curveAt = (u) => {
      const v = 1 - u;
      const a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u;
      return [a * from[0] + b * c1[0] + c * c2[0] + d * to[0], a * from[1] + b * c1[1] + c * c2[1] + d * to[1]];
    };
    // Curves are longer than the straight distance, and shorter pieces follow them better.
    const segs = D < segLen * 0.6 ? 1 : Math.max(2, Math.ceil((D * 1.35) / (segLen * 0.7)));
    const pts = segs === 1 ? [from, to] : Array.from({ length: segs + 1 }, (_, k) => curveAt(k / segs));

    // Reuse segment elements between layouts so the drawings don't reload (and blink) on resize.
    while (p.segs.length < segs) {
      const k = p.segs.length;
      const line = LINES[(p.index + k) % LINES.length];
      const seg = { line, flip: (p.index + k) % 2 === 1, echo: makeDrawing(line.src, "soft"), main: makeDrawing(line.src, "line") };
      p.group.append(seg.echo, seg.main);
      p.segs.push(seg);
    }
    p.segs.forEach((seg, k) => {
      const show = k < segs;
      seg.echo.hidden = seg.main.hidden = !show;
      if (!show) return;
      const jig = () => r.range(-16, 16);
      placeLine(seg.echo, seg.line, [pts[k][0] + jig(), pts[k][1] + jig()], [pts[k + 1][0] + jig(), pts[k + 1][1] + jig()], !seg.flip);
      placeLine(seg.main, seg.line, pts[k], pts[k + 1], seg.flip);
    });
  });
  state.bounds = b;

  // big blurry drawings drifting across the whole world
  for (const s of strayEls) {
    placeCentered(s.el, {
      x: r.range(b.minX - 300 * U, b.maxX + 300 * U),
      y: r.range(b.minY - 200 * U, b.maxY + 200 * U),
      w: 900 * U * r.range(0.4, 0.8),
      aspect: s.d.aspect,
      deg: r.range(0, 360),
    });
  }

  clampPan();
  apply();
}

/* ---------- panning, spin, parallax ---------- */

function clampPan() {
  const { minX, maxX, minY, maxY } = state.bounds;
  state.pan.x = clamp(state.pan.x, -maxX, -minX);
  state.pan.y = clamp(state.pan.y, -maxY, -minY);
}

function glideTo(x, y) {
  state.glide = { x: -x, y: -y };
  state.vel = { x: 0, y: 0 };
  hint.classList.add("gone");
  kick();
}

// A label counts as on screen once its middle is in view (a cut-off edge is a nudge to drag).
function onScreen(p) {
  const sx = window.innerWidth / 2 + state.pan.x + p.x;
  const sy = window.innerHeight / 2 + state.pan.y + p.y;
  const m = 12;
  return sx > m && sx < window.innerWidth - m && sy > m && sy < window.innerHeight - m;
}

function apply() {
  const { pan, mouseCur, spin } = state;
  world.style.transform = `translate(${pan.x.toFixed(1)}px, ${pan.y.toFixed(1)}px)`;
  for (const { el, depth, pan: k } of layers) {
    const x = -mouseCur[0] * depth * 18 * SCALE + pan.x * (k - 1);
    const y = -mouseCur[1] * depth * 14 * SCALE + pan.y * (k - 1);
    el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  }
  canvasFront.style.rotate = `${spin.toFixed(2)}deg`;
  canvasBack.style.rotate = `${(spin * 0.6).toFixed(2)}deg`;
  updatePips();
}

// Markers at the screen edge for projects out of view; click one to glide there.
function updatePips() {
  const W = window.innerWidth;
  const H = window.innerHeight;
  for (const p of projectEls) {
    if (onScreen(p)) {
      p.pip.hidden = true;
      continue;
    }
    p.pip.hidden = false;
    const dx = state.pan.x + p.x;
    const dy = state.pan.y + p.y;
    const k = Math.min((W / 2 - 34) / Math.abs(dx || 1e-6), (H / 2 - 20) / Math.abs(dy || 1e-6));
    p.pip.style.left = `${W / 2 + dx * k}px`;
    p.pip.style.top = `${H / 2 + dy * k}px`;
    p.pip.lastChild.style.rotate = `${Math.atan2(dy, dx)}rad`;
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  let active = !!drag;

  if (!drag) {
    if (state.glide) {
      const t = Math.min(1, dt * 5);
      state.pan.x = lerp(state.pan.x, state.glide.x, t);
      state.pan.y = lerp(state.pan.y, state.glide.y, t);
      if (Math.hypot(state.pan.x - state.glide.x, state.pan.y - state.glide.y) < 0.5) state.glide = null;
      active = true;
    } else if (Math.hypot(state.vel.x, state.vel.y) > 8) {
      state.pan.x += state.vel.x * dt;
      state.pan.y += state.vel.y * dt;
      const decay = Math.exp(-dt * 4);
      state.vel.x *= decay;
      state.vel.y *= decay;
      active = true;
    }
    clampPan();
  }

  if (state.omega > 0) {
    state.spin = (state.spin + state.omega * dt) % 360;
    state.omega = Math.max(0, state.omega - (state.omega * SPIN_DRAG + SPIN_FRICTION) * dt);
    active = true;
  }

  const m = state.mouseCur;
  m[0] = lerp(m[0], state.mouse[0], 0.08);
  m[1] = lerp(m[1], state.mouse[1], 0.08);
  if (Math.abs(m[0] - state.mouse[0]) + Math.abs(m[1] - state.mouse[1]) > 0.001) active = true;

  apply();
  raf = active ? requestAnimationFrame(frame) : 0;
}

function kick() {
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
}

/* ---------- input ---------- */

stage.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  justDragged = false;
  state.glide = null;
  state.vel = { x: 0, y: 0 };
  drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, vx: 0, vy: 0 };
});

stage.addEventListener("pointermove", (e) => {
  if (!reduceMotion && e.pointerType === "mouse") {
    state.mouse = [(e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1];
    kick();
  }
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) {
    // Only now treat it as a drag, so a plain click on the name or a label still works.
    drag.moved = true;
    stage.setPointerCapture(e.pointerId);
    stage.classList.add("dragging");
    hint.classList.add("gone");
  }
  if (!drag.moved) return;
  const now = performance.now();
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  const dt = Math.max(1, now - drag.t) / 1000;
  drag.vx = lerp(drag.vx, dx / dt, 0.3);
  drag.vy = lerp(drag.vy, dy / dt, 0.3);
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.t = now;
  state.pan.x += dx;
  state.pan.y += dy;
  clampPan();
  kick();
});

function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.moved) {
    justDragged = true;
    stage.classList.remove("dragging");
    // keep some momentum, unless the pointer stopped before letting go
    const still = performance.now() - drag.t > 80;
    if (!reduceMotion && !still) state.vel = { x: drag.vx, y: drag.vy };
  }
  drag = null;
  kick();
}
stage.addEventListener("pointerup", endDrag);
stage.addEventListener("pointercancel", endDrag);

// A drag that ends on the name or a label shouldn't count as a click on it.
stage.addEventListener(
  "click",
  (e) => {
    if (justDragged) {
      e.preventDefault();
      e.stopPropagation();
      justDragged = false;
    }
  },
  true
);
stage.addEventListener("dragstart", (e) => e.preventDefault());

// Trackpad / mouse wheel pans too.
stage.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    state.glide = null;
    state.pan.x -= e.deltaX;
    state.pan.y -= e.deltaY;
    clampPan();
    hint.classList.add("gone");
    kick();
  },
  { passive: false }
);

// Arrow keys pan.
window.addEventListener("keydown", (e) => {
  const step = 90;
  const keys = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
  if (!keys[e.key]) return;
  e.preventDefault();
  const from = state.glide || state.pan;
  state.glide = { x: from.x + keys[e.key][0], y: from.y + keys[e.key][1] };
  const { minX, maxX, minY, maxY } = state.bounds;
  state.glide.x = clamp(state.glide.x, -maxX, -minX);
  state.glide.y = clamp(state.glide.y, -maxY, -minY);
  kick();
});

/* ---------- start ---------- */

let tiles = null;
function drawStar() {
  if (!tiles || !tiles.length) return;
  const tone = MONO ? "grayscale(1) contrast(2.1) brightness(1.05)" : "saturate(0.9)";
  drawPatchwork(canvasBack, tiles, {
    seed: SEED ^ 0xbac, arms: 8, armOffset: Math.PI / 8, count: PIECES.back, sizeMul: 1.25, shadow: 0, wash: 0.25,
    post: `blur(2.5px) ${tone} brightness(1.15)`, maxDpr: 1, // blurry anyway: no need for retina pixels
  });
  drawPatchwork(canvasFront, tiles, {
    seed: SEED ^ 0xf00, arms: 8, armOffset: 0, count: PIECES.front, sizeMul: 1, shadow: 0.9, wash: 0,
    post: tone, maxDpr: 2,
  });
}

layout();
loadFabrics().then((t) => {
  tiles = t;
  drawStar();
});

let resizeTimer;
window.addEventListener("resize", () => {
  layout();
  if (tiles) [canvasBack, canvasFront].forEach(fitStar); // same shape, new size
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(drawStar, 150); // then redraw it sharp at the new size
});

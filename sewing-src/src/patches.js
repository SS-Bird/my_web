// ---------------------------------------------------------------------------
// patches.js: a page's subsections, as scraps of tartan stitched onto the
// left strip. (The header nav holds the sewing sections themselves; see
// `sections` in pages.js.)
//
// The patches aren't listed anywhere: they're read off the page. Every ## and
// ### heading in a section page's writing (script/) becomes one patch, in
// page order, so adding a heading in the Markdown adds a patch.
//
// Each patch is a plain HTML link to its heading (#its-id), so it's keyboard-
// and screen-reader-friendly. Clicking one scrolls the page text to that
// heading. It's built from:
//
//   <a class="patch">                 the stitch line is this box's edge
//     <span class="patch-scrap">      soft shadow under the cloth
//       <span class="patch-cloth">    the tartan scan, cut with a ragged edge
//     <span class="patch-label">      the text, in the nav font
//     <svg class="photo-stitches">    added by photoStitches.js, same as photos
//
// Why a separate "scrap" and "cloth"? The ragged edge is a clip-path, and
// clip-path cuts away everything outside it, including any shadow on the
// same element. So the shadow (a CSS filter) goes on the parent: filters
// run after the children are drawn, so it follows the ragged shape.
//
// All the randomness (tilt, nudge, fray, which tartan, which bit of it shows)
// is seeded by the page and heading, so a patch looks the same on every visit.
// ---------------------------------------------------------------------------
import { seededRandom } from './photoStitches.js';

// The scans patches are cut from, in turn (keys of config.patches.fabrics).
// Neighbouring patches always get different tartans.
const PATCH_FABRICS = ['fenwick', 'barraglom', 'ballantrae', 'navy', 'cockburn'];

// A rectangle with a ragged, frayed outline, as a CSS clip-path polygon.
// Points go round the edge clockwise; each is pushed inward by 0..depth px.
// Mixing % (along the edge) and px (inward) means the fray stays the same
// size however big the patch is.
function frayedEdge(rand, depth, steps = 16) {
  const r = () => (rand() * depth).toFixed(1);
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const t = ((i / steps) * 100).toFixed(1);
    const u = (100 - (i / steps) * 100).toFixed(1);
    pts.push([`${t}% ${r()}px`, `calc(100% - ${r()}px) ${t}%`, `${u}% calc(100% - ${r()}px)`, `${r()}px ${u}%`]);
  }
  // pts[i] holds one point per side; regroup them side by side (top, right, bottom, left)
  const sides = [0, 1, 2, 3].map((s) => pts.map((p) => p[s]));
  return `polygon(${sides.flat().join(', ')})`;
}

const between = (rand, lo, hi) => lo + rand() * (hi - lo);

// The look of one patch, as CSS custom properties for its style="" (style.css
// turns them into the tilt, the ragged edge and the bit of tartan that shows).
// `seed` makes it repeatable; `fabric` is a key of config.patches.fabrics.
// Also used for the "Main site" patch in the header (main.js).
export function patchStyle(seed, fabric, config) {
  const c = config.patches;
  const rand = seededRandom(seed);
  const scan = c.fabrics[fabric] ?? Object.values(c.fabrics)[0];
  return [
    `--tilt: ${between(rand, -c.tilt, c.tilt).toFixed(2)}deg`,
    `--nudge: ${between(rand, -c.nudge, c.nudge).toFixed(1)}px`,
    `--overhang: ${c.overhang}px`,
    `--patch-image: url(${scan.src})`,
    `--patch-size: ${scan.size}px`,
    // background-position in %: 15–85% shows the middle of the scan, never its edges
    `--patch-x: ${between(rand, 15, 85).toFixed(1)}%`,
    `--patch-y: ${between(rand, 15, 85).toFixed(1)}%`,
    `--fray: ${frayedEdge(rand, c.fray)}`,
    `--patch-saturation: ${c.saturation}`,
  ].join('; ');
}

// "The Process" → "the-process": a heading's text as a URL-safe id.
const slug = (text) =>
  text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';

// Give each subsection heading in `article` an id, and return them in order
// as [{ id, label }]. (Two headings with the same text get "-2", "-3", ...)
function subsections(article) {
  const seen = {};
  return [...article.querySelectorAll('h2, h3')].map((h) => {
    const base = slug(h.textContent);
    seen[base] = (seen[base] ?? 0) + 1;
    h.id = seen[base] > 1 ? `${base}-${seen[base]}` : base;
    return { id: h.id, label: h.textContent.trim() };
  });
}

// Fill `list` with patches for the page now in `scroller`. Pages outside the
// sewing sections (landing, fonts) get a bare strip.
export function renderPatches(list, scroller, page, route, config) {
  const article = scroller.querySelector('.page');
  if (page.section !== 'sewing' || !article) {
    list.innerHTML = '';
    return;
  }
  const items = subsections(article);
  // Where in PATCH_FABRICS this page starts, so pages don't all begin alike.
  const start = Math.floor(seededRandom(route)() * PATCH_FABRICS.length);
  list.innerHTML = items.map((item, i) => {
    const fabric = PATCH_FABRICS[(start + i) % PATCH_FABRICS.length];
    const style = patchStyle(`${route}#${item.id}`, fabric, config);
    return `
      <a class="patch" href="#${item.id}" data-stitch-seed="${route}#${item.id}" style="${style}">
        <span class="patch-scrap" aria-hidden="true"><span class="patch-cloth"></span></span>
        <span class="patch-label">${item.label}</span>
      </a>`;
  }).join('');
  list.style.gap = `${config.patches.gap}px`;
}

// Clicking a patch scrolls the page text so its heading sits at the top of
// the visible text (just under the flap), instead of jumping the browser to
// the #id (which would scroll the wrong box and change the address).
// textLine(): the y (CSS px) where text disappears under the flap once the
// page has scrolled (scrolling lifts the flap, so it's higher than at rest).
export function handlePatchClicks(list, scroller, textLine) {
  list.addEventListener('click', (event) => {
    const patch = event.target.closest('a.patch');
    if (!patch) return;
    const heading = scroller.querySelector(patch.getAttribute('href'));
    if (!heading) return;
    event.preventDefault();
    // y = the heading's distance from the top of the scrolling content
    const y = heading.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollTo({ top: Math.max(0, y - textLine() - 16), behavior: smooth ? 'smooth' : 'auto' });
    heading.setAttribute('tabindex', '-1'); // so keyboard focus can follow
    heading.focus({ preventScroll: true });
  });
}

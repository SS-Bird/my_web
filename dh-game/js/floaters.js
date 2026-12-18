/* =====================================================================
   FLOATERS
   Every so often, one of the images in /assets drifts across the
   background, turning slowly. Kept rare on purpose.
   ===================================================================== */

const FLOATER_IMAGES = [
  'assets/curling_beaver_olympic_controversy.jpeg',
  'assets/sask_coatofarms.png',
  'assets/Three_maple_leaves_of_Canada.svg.webp',
  'assets/new_brunswick_coatofwarms.png',
  'assets/Unicorn_of_Scotland.svg',
];

const FLOAT = {
  firstDelay: [6, 12],    // seconds before the first one
  gap: [25, 50],          // seconds between floaters
  duration: [22, 34],     // seconds to cross the screen
  size: [90, 160],        // px, longest side
  spin: [12, 30],         // degrees per second
  maxAtOnce: 2,
  opacity: 0.7,
};

(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.getElementById('floaters');
  if (!layer) return;
  const r = (a) => a[0] + Math.random() * (a[1] - a[0]);
  let last = null;

  function launch() {
    if (layer.childElementCount < FLOAT.maxAtOnce && !document.hidden) {
      // don't repeat the same image twice in a row
      let src;
      do { src = FLOATER_IMAGES[Math.floor(Math.random() * FLOATER_IMAGES.length)]; } while (FLOATER_IMAGES.length > 1 && src === last);
      last = src;

      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      const size = r(FLOAT.size);
      img.style.width = size + 'px';
      layer.appendChild(img);

      // enter from one side, leave from the other, drifting up or down a bit
      const W = window.innerWidth, H = window.innerHeight, pad = size * 1.2;
      const ltr = Math.random() < 0.5;
      const y0 = r([0.1, 0.9]) * H, y1 = y0 + r([-0.35, 0.35]) * H;
      const x0 = ltr ? -pad : W + pad, x1 = ltr ? W + pad : -pad;
      const dur = r(FLOAT.duration);
      const turn = r(FLOAT.spin) * dur * (Math.random() < 0.5 ? -1 : 1);
      const rot0 = r([0, 360]);

      const anim = img.animate([
        { transform: `translate(${x0}px, ${y0}px) rotate(${rot0}deg)`, opacity: 0 },
        { opacity: FLOAT.opacity, offset: 0.08 },
        { opacity: FLOAT.opacity, offset: 0.92 },
        { transform: `translate(${x1}px, ${y1}px) rotate(${rot0 + turn}deg)`, opacity: 0 },
      ], { duration: dur * 1000, easing: 'linear', fill: 'forwards' });
      anim.onfinish = () => img.remove();
    }
    setTimeout(launch, r(FLOAT.gap) * 1000);
  }

  setTimeout(launch, r(FLOAT.firstDelay) * 1000);
})();

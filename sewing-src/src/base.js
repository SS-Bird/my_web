// ---------------------------------------------------------------------------
// base.js: the site lives at a sub-folder (BASE, e.g. '/sewing/'), set in
// vite.config.js. Inside the code, pages are named by their ROUTE: the part
// of the address after BASE, starting with '/' ('/' = landing, '/larp', ...).
// These helpers convert between the two.
// ---------------------------------------------------------------------------

export const BASE = import.meta.env.BASE_URL; // always ends in '/'

// A file in public/: asset('photos/x.jpg') → '/sewing/photos/x.jpg'
export const asset = (path) => BASE + path.replace(/^\//, '');

// A route → the address to link to: '/larp' → '/sewing/larp', '/' → '/sewing/'
export const href = (route) => BASE + route.replace(/^\//, '');

// An address → its route: '/sewing/larp/' → '/larp', '/sewing' → '/'.
// (Static hosts add a trailing slash to folder addresses, so drop it.)
export function routeOf(pathname) {
  const root = BASE.slice(0, -1); // '/sewing'
  let rest = pathname.startsWith(root) ? pathname.slice(root.length) : pathname;
  rest = rest.replace(/\/+$/, '');
  return rest || '/';
}

// ---------------------------------------------------------------------------
// vite.config.js: the sewing site lives in a sub-folder of the main site.
//
// `npm run build` writes the finished site into ../sewing (Personal Site 2's
// sewing/ folder), which is served as plain files at /sewing/. Every link,
// photo and texture path starts from BASE (src/base.js reads it).
//
// If the main site ends up hosted under a sub-path itself (e.g. a GitHub
// Pages project site at /<repo>/), change BASE to '/<repo>/sewing/'.
// ---------------------------------------------------------------------------
import { defineConfig } from 'vite';
import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE = '/sewing/';
const OUT = resolve(__dirname, '../sewing');

// Each page's address relative to BASE ('' is the landing page). Keep in step
// with the keys of `pages` in src/pages.js.
const ROUTES = ['overview', '1780s-ensemble', 'larp', 'historical', 'modern', 'mending', 'fonts'];

// A static host only knows about real files, so opening /sewing/larp directly
// (or reloading it) would 404. After the build, put a copy of index.html in a
// folder per page: /sewing/larp/ → sewing/larp/index.html. The page then
// starts up and the router reads the address. Asset paths in index.html start
// with BASE, so the copies work at any depth.
const pageFolders = {
  name: 'page-folders',
  apply: 'build',
  closeBundle() {
    for (const route of ROUTES) {
      mkdirSync(resolve(OUT, route), { recursive: true });
      copyFileSync(resolve(OUT, 'index.html'), resolve(OUT, route, 'index.html'));
    }
  },
};

export default defineConfig({
  base: BASE,
  build: {
    outDir: OUT,
    emptyOutDir: true, // it's outside this folder, so Vite wants this said out loud
  },
  plugins: [pageFolders],
});

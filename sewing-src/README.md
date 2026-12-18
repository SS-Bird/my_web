# Sewing site

Sophie Bird's sewing archive, as a section of the main site (Personal Site 2), served at `/sewing/`. The page is drawn as fabric: two linen pieces joined by a hand-stitched seam that fold, tug and unfold as you navigate. It's built with Vite, Three.js (custom GLSL shaders) and GSAP.

This is a copy of `Personal Site/`, reworked to be about sewing only. The original folder is kept unchanged for now.

- The header nav holds the five sewing sections (`sections` in `src/pages.js`).
- The patches on the left strip are the current page's subsections, read from its `##` / `###` headings. Clicking one scrolls to it.
- The landing page is kept as the site's front page.

## Running it

```sh
npm install
npm run dev      # local dev server: open http://localhost:5173/sewing/
npm run build    # builds into ../sewing, which the main site serves as plain files
```

**Run `npm run build` after any change here**, or the live site won't see it: the main site serves the built `../sewing/` folder, not this source.

Light mode is the default. The debug panel (lil-gui) can switch theme, palette, fonts and every fold setting.

## Sub-folder notes

- `vite.config.js` sets `BASE = '/sewing/'`. If the main site is ever hosted under a sub-path (e.g. a GitHub Pages project site at `/<repo>/`), change it to `'/<repo>/sewing/'` and rebuild.
- Paths in code are routes relative to that base (`'/larp'`); `src/base.js` converts them.
- The build puts a copy of `index.html` in a folder per page (`../sewing/larp/index.html`), so opening or reloading a page's address directly works on any static host. Adding a page means adding its route to `ROUTES` in `vite.config.js`.

## Layout

| Path | Contents |
|---|---|
| `index.html`, `src/` | the site: shaders, fold geometry, animations, page layouts |
| `script/` | the writing for each page, in Markdown (see `script/README.md`) |
| `public/` | resized photos, plaid textures, name graphic |
| `docs/` | content and design briefs, layout sketch, old-site screenshot |

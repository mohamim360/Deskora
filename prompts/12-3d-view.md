# 12 · 3D view on the product page

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Turn on the 3D view on the product page, using the attached design. The 3D button and the 3D View thumbnail should open a React Three Fiber viewer that loads the shoe's model from Wix in the color the shopper picked, and show the photos if 3D can't load. Track viewer use with the PostHog instrument product analytics skill and report 3D errors with the instrument error tracking skill." (with `prompts/prompt-assets/Product.png` and `ProductMobile.png`). "Shoe" means the desk.

## Goal

On `/products/<slug>` a shopper presses "3D view" (pill or thumbnail), spins the desk in the picked finish, changes finish and sees it recolor, and goes back to the photos. If 3D can't load, the photos stay and a short message says so. PostHog records viewer use and 3D errors.

## Out of scope

Per-part recoloring and the customizer ("Customize colors in 3D" stays disabled), saved designs, design codes, AR, zoom, source map upload, changing Wix content, releasing.

## Decisions

- "Customize colors in 3D" stays disabled (answer).
- No source map upload (answer): stack traces stay minified.
- New dependencies: `three`, `@react-three/fiber@8` (8.18.0), `@react-three/drei@9` (9.122.0), dev `@types/three`. R3F 8 because React is 18.3.1 (AGENTS.md). Approving this plan approves them.
- The design draws no open viewer, so: it replaces the photo inside the same square (`cream`, radius `2xl`). The pill becomes "Photos" (same place, image icon). The round arrows stay and turn the desk left and right, which also gives keyboard control. A "Shown at 120 cm" caption sits top center (`small`, `muted`).
- Drag spins the desk; tilt is limited so it can't go under the floor. No zoom or pan, so the mouse wheel and page scroll keep working. On phones a vertical swipe scrolls the page (`touch-action: pan-y`) and a sideways swipe spins.
- The thumbnail row keeps the 2 photos plus the 3D tile. The tile is selected (2px `primary`) while the viewer is open. Picking a photo closes the viewer. Picking a finish keeps it open and recolors.
- The viewer opens only on request. Nothing 3D is downloaded before that.
- While loading: the current photo stays, with "Loading 3D…" in the pill (busy). After 20 s it counts as failed.
- Failure (no WebGL, download, bad file, render crash, lost context, timeout): back to the photos with "3D couldn't load. Here are the photos." (`role="status"`). The buttons stay enabled to retry, except with no WebGL.
- A desk with no model or no preset for a finish, or a failed CMS read: 3D buttons disabled, photos as today.
- Copy that becomes true, as the design draws it: width note "The 3D view shows the 120 cm desk."; fit panel line "120 cm shown in 3D"; the "Choose your width" card becomes "See it in 3D" / "Spin the desk from every side." (box icon). Widths stay listed in the picker and details. Without a model, the old card stays.

## Context

- Read: `ProductView.tsx`, `products/[slug].astro`, `product.ts`, `ui/react/{shop,primitives}.tsx`, `analytics.ts`, `models/specs.json`, plans 10 and 11, catalog README.
- Skills: PostHog `instrument-product-analytics`, `instrument-error-tracking` (SKILL.md, COMMANDMENTS, web, upload-source-maps).
- Looked at two GLBs (Ledger, Meadow): meshopt, quantization, WebP textures; one material per part; finish color is `baseColorFactor`, with neutral shading in the texture and vertex colors.
- To read before coding: R3F 8 and drei 9 docs (`Canvas`, `useGLTF`, `OrbitControls`), and Wix Data "Query Data Items" REST.

## Approach

**Data (server).** `product.ts` queries `ProductModels` by `productId` with `wixFetch` (`POST /wix-data/v2/items/query`; no new Wix package), in parallel with the other reads. Returns `model: { url, parts, presets } | null`. One more sub-request; a failure logs and gives `null`.

**Viewer.** `src/components/shop/DeskViewer.tsx`, imported lazily behind `import.meta.env.SSR` so three.js stays out of the server build. `useGLTF(url, false)` (no Draco CDN; meshopt is bundled). For each `parts` entry it finds the mesh by `node` and sets its material color to `presets[choiceId].zones[zone]`. The GLB's `ROOT` turn is kept as is. The desk stands on the floor with a camera framed from its bounding box (no drei `Bounds`). Soft lights and no tone mapping, tuned until the colors match the finish photos. No environment maps. Add the three packages to `vite.optimizeDeps.include`.

**Fallback.** `ProductView` owns the state (`photos | loading | 3d`), checks for WebGL before loading, and wraps the viewer in an error boundary. A retry clears the cached failed load (`useGLTF.clear`).

**Events** (typed in `analytics.ts`, catalog values only; all carry `product_id`, `product_slug`, `finish`):

| Event | When | Extra properties |
|---|---|---|
| `product_3d_opened` | Shopper asks for 3D | `source`: "button" or "thumbnail" |
| `product_3d_loaded` | Desk is first drawn | `load_ms` |
| `product_3d_rotated` | First turn of each opening | `method`: "drag" or "arrows" |
| `product_3d_failed` | Falls back to photos | `reason`: "no_webgl", "load", "render", "context_lost" or "timeout" |

**Errors.** `analytics.ts` (the only posthog-js importer) gains `reportError(error, properties)` around `captureException`. Called for every failure except `no_webgl` (a device limit, not a bug) with `area: "3d"`, `reason`, `product_slug`. Messages go through the existing `before_send` scrub. A failed CMS read is reported from the server with `posthogServer`. No new secret.

**Tokens:** existing only.

## Steps

- [x] 1. Branch `plan-12-3d-view`; install packages; read docs; load the model data in `product.ts` (check: `npm ls` shows R3F 8 and drei 9; the page's island gets Ledger's URL, 5 parts, 2 presets).
- [x] 2. `DeskViewer` and the open/close states in `ProductView` and `GalleryThumbs` (check: all 12 desks open in every finish, no console errors; screenshots).
- [x] 3. Tune lighting and framing (check: viewer beside finish photo for Ledger, Arcade, Meadow).
- [x] 4. Loading and fallbacks; viewer states on `/design-system` where they need no WebGL (check: forced no WebGL, blocked model, bad file, lost context and timeout each end on photos with the message; retry works).
- [x] 5. Events and error reports (check: captured payloads for all 4 events and `$exception`).
- [x] 6. Copy changes; compare at 1440 and 390, check 1024; `npm run check`, `npm run build` (check: no three.js in the server output; the page loads no 3D chunk before a click).

## Files

- Create: `src/components/shop/DeskViewer.tsx`
- Change: `package.json`, `package-lock.json`, `astro.config.mjs`, `src/wix/storefront/product.ts`, `src/pages/products/[slug].astro`, `src/components/shop/ProductView.tsx`, `src/components/ui/react/shop.tsx`, `src/pages/design-system.astro`, `src/scripts/analytics.ts`, `src/styles/{global,site}.css`

## Acceptance criteria

- WHEN "3D view" or the 3D thumbnail is pressed THE SITE SHALL show the desk's Wix model in the picked finish.
- WHEN the finish changes with the viewer open THE SITE SHALL recolor the desk without reloading the model.
- WHEN 3D can't load THE SITE SHALL show the photos and say so, and add to cart SHALL still work.
- WHEN nobody asks for 3D THE SITE SHALL download no 3D code or model.
- WHEN analytics is blocked THE SITE SHALL work the same.

## Verification

`npm run check`, `npm run build`; screenshots at 1440, 1024 and 390 (viewer open, loading, fallback) beside the designs, with differences listed; network list before and after the click; captured PostHog payloads and the events and exception found in project 851837.

## Risks and open questions

- drei 9 with the current three (0.188) is untested; if it breaks, pin an older three.
- Lighting that matches the renders is tuned by eye; small color differences are likely.
- Headless Chrome draws WebGL in software: speed and touch on a real phone need your check.
- Testing sends test events and a few test errors to PostHog. No credits spent, no Wix content changed.

## Result

Shipped on branch `plan-12-3d-view`, not released: the "3D view" pill and thumbnail open the desk's Wix model in the picked finish, with photos as the fallback, four events and 3D error reports.

Checked: `npm run build` with 0 errors; no 3D code in the server bundle; 12 desks in both finishes with one model download each and no console errors; no 3D request before a click; blocked, bad and wrong-part files, missing chunk, timeout, lost context and no WebGL each end on photos with the message, with add to cart enabled; 1440, 1024 and 390; touch turns sideways and scrolls vertically; events found in PostHog project 851837.

Differed from the plan:
- Steps 1 to 6 were built together and committed once.
- The viewer module is loaded by hand, not with `React.lazy`, which would keep a failed import for good.
- A Wix preview was made to test error reports on built code: the dev server sends each caught error several times, a build sends it once.

Not tested: a desk with no model or a failed CMS read (all 12 have models), a real phone, Firefox and Safari. A failed chunk download may need a page reload to retry, because browsers can cache a failed import.
Left as is: at some widths the floor shadow of the Harbor corner desk reaches the edge of the square.
The 3D chunk is 977 KB, 256 KB gzipped.

Lessons:
- The first 3D load on a dev server compiles three.js and can pass the 20 s limit; load it once before testing.
- CDP's synthetic scroll gesture doesn't scroll over a canvas; test touch with `Input.dispatchTouchEvent`.
- React 18 types make `useRef<T>(null)` read-only.

One prompt that would have done it: "Turn on 3D on the product page: the pill and thumbnail open the ProductModels desk in the picked finish inside the photo square, lazy-loaded, photos on any failure, events for opened, loaded, rotated and failed, no customizer and no source maps."

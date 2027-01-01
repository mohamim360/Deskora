# 11 · 3D models and color data in Wix

Status: done

**Request:** "The Kix catalog in the .seed folder has an optimized 3D model and color
data for every product. Upload each model to Wix Media and save it in a
ProductModels CMS collection with its product, its parts and its color
presets, following the catalog's README and using the wix manage skill.
Load the first model from its Wix link in a browser before doing the rest."

## Goal

All 12 desk models are in Wix Media, and a `ProductModels` collection links each Stores product to its model URL, parts and color presets, ready for the 3D view.

## Out of scope

The 3D view, its buttons, page code, new project dependencies, releasing.

## Decisions

- The "Kix catalog" is `.seed/desk-catalog/`, its desk conversion (its README says so).
- Models are uploaded unchanged: all are 0.10 to 0.23 MB with shading already baked, so no shrink step.
- One row per product. Row ID = product ID (README), plus a `productId` text field (AGENTS.md).
- Permissions: anyone reads, admin writes.
- Preset color names become the finish `choiceId`s read from Stores. The same finish has the same ID on several products.
- The model specs are committed in `models/specs.json` (AGENTS.md: per-product specs are committed). The GLBs stay out of git.
- Browser check: a throwaway page in the session scratchpad with `three` installed there, opened in headless Chrome.

## Context

README.md and product.json files in `.seed/desk-catalog/`. wix-manage recipes: Upload Media to Wix, CMS Schema Management, CMS Data Items CRUD. Read from the site: 12 products with matching slugs and finish names, no ProductModels collection. Every GLB's meshes match its `parts` list.

## Approach

Collection `ProductModels`: `title` (text), `productId` (text), `modelUrl` (URL), `parts` (array of `{node, zone}`), `presets` (array of `{choiceId, zones: {zone: hex}}`).
Upload: `generate-upload-url` (Wix MCP), then PUT the file's bytes from this machine. Rows: bulk save, so a re-run updates and doesn't duplicate.
The script and the record of media IDs live in git-ignored `.seed/`, so a re-run skips uploaded files.

## Steps

- [x] 1. Upload the Arcade gaming desk model. (check: file READY, byte size matches)
- [x] 2. Load it from its Wix URL in a browser, apply both presets. (check: screenshots, no console or CORS errors, 5 named meshes). Stop if this fails.
- [x] 3. Upload the other 11. (check: 12 READY, sizes match)
- [x] 4. Create the collection. (check: schema read back)
- [x] 5. Save 12 rows and `models/specs.json`. (check: read every row back and compare with product.json and Stores)

## Files

- Create: `models/specs.json`, `.seed/upload-models.mjs`, `.seed/models-uploaded.json`
- Change: `prompts/README.md`, this plan

## Acceptance criteria

- WHEN a product's ID is queried in ProductModels THE SITE SHALL return one row with its model URL, parts and one preset per finish.

## Verification

Byte sizes of the 12 uploaded files, browser screenshots of the first model, a read-back comparison of all 12 rows. `npm run check` and `npm run build` as AGENTS.md requires.

## Risks and open questions

- Whether Wix serves a GLB with headers a browser can load across origins is untested: step 2 settles it.
- No AI credits or money. Uses a little media storage.

## Result

Shipped 12 models in Wix Media (`MODEL3D`, READY, byte sizes equal to the local files) and 12 rows in `ProductModels`, all matching on read-back. All 12 load from their Wix URLs in headless Chrome (200, `model/gltf-binary`, `allow-origin: *`, all named meshes); the only console error is the test page's missing favicon.

Differences from the plan: `presets` is an array field, as planned; the upload uses a CLI token from the script, not the MCP, because the upload URL is too long to pass by hand.

Lessons:
- Seed scripts can call Wix REST with `wix token --site <siteId>`.
- Wix stores a `.glb` uploaded as `model/gltf-binary` under `static.wixstatic.com/3d/`, readable cross-origin.
- `models/specs.json` is the committed copy; the GLBs and upload script stay git-ignored.

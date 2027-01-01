# 07 · Store data: data map, catalog seed and storefront data layer

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** @prompts/prompt-assets/ Plan the data behind all our page design in prompt assets folder, which I attached, and show which parts come from Wix stores, Wix CMS, or Wix members. Point out anything that has no data source yet. Then set up our store from the desk catalog I have unzipped into the .seed folder. Following is readme, but leave the 3D models for later, and add the store data layer using storefront part of the Wix headless kit skill.

## Goal

The Wix store holds the 12 Deskora desks with their categories, finishes, widths, prices and photos, and the code can read them and run a cart. Every part of the 13 designs has a named data source or is listed as having none. No page changes what it looks like.

## Out of scope

Building or wiring any page (`/` stays on the mock), 3D models, CMS collections, saved designs, design code format, coupons, shipping and tax rules, payments, the kit's UI components and layout, releasing.

## Decisions

- All 12 desks (answer). Replaces "Start with 4 products" in AGENTS.md at close-out.
- Wix's install sample products are deleted (answer): only products listed as pre-existing right after this install, named before deleting. Sample categories or anything else: ask first.
- Photos come from the catalog folder: 2 renders per desk and 4 space images. No AI credits.
- Currency USD, stock untracked, one price per product, as the catalog readme states.
- `New Arrivals` and `Popular` are Stores categories, as in the catalog. Pages list only Study, Gaming, Office and Kids as spaces.
- No ribbons seeded: the catalog has none. A sale shows from the compare-at price.
- Design code is an optional free-text field on each product (max 20), so it travels with the cart line and order.
- Data layer and hooks are copied by hand; `deploy.mjs` isn't run, because it also adds components and a layout.

## Data map

"Stores" includes Wix eCommerce (cart, checkout, orders), marked eCom.

| Page | Part | Source | Ready after this plan |
|---|---|---|---|
| All | Space links, search | Stores (categories, product search) | data yes, UI no |
| All | Account icon and menu | Members | already built |
| All | Cart icon and count | eCom cart | data yes |
| All | Wordmark, headings, trust strips, footer copy | static | yes |
| Home | Hero desk name, price, finish dots | Stores | data yes |
| Home | Hero "Oak top, ink legs, cobalt drawer" | CMS `ProductModels` presets | no, with 3D |
| Home | Shop by space | Stores categories and images | yes |
| Home | New arrivals, Popular right now | Stores categories | yes |
| Home | Finish and width pickers, Add to cart | Stores options, eCom cart | yes |
| Home, Product | Color every part, 3D view | CMS `ProductModels` + Wix Media | no, with 3D |
| Home, Product | Save design | CMS `SavedDesigns`, owned by a member | no |
| Explore | Grid, prices, sale price, counts | Stores | yes |
| Explore | Price, width, tabletop finish filters | Stores facets (see gaps) | partly |
| Product | Name, price, description, finish, width | Stores | yes |
| Product | About bullets, Materials, Care | Stores info sections | yes |
| Product | "16% off" | computed from Stores price and compare-at | yes |
| Cart | Lines, quantity, remove, totals, promo, checkout | eCom cart and hosted checkout | yes |
| Cart | Design code on a line | Stores text field on the cart line | field yes, code no |
| Cart | Order history | eCom orders of the member | no, `/account` doesn't list them |
| Sign in, Create account | Email, password, Google, names, reset | Members | already built |

CMS holds nothing after this plan. Both collections come later.

## No data source yet

| Design shows | Where | Note |
|---|---|---|
| Star ratings, counts, breakdown, reviews, "Write a review", "Verified buyer" | Home, Explore, Product, Cart, sheet | AGENTS.md: leave out |
| Wishlist hearts | Home, Product, sheet | AGENTS.md: leave out |
| 6 gallery views | Product | catalog has 2 photos per desk, one per finish |
| "New" and "Bestseller" badges | Home, sheet | no ribbons; "New" could follow the New Arrivals category |
| Tabletop-only finish filter | Explore | Finish values are pairs ("Oak / Ink"); a page would group them by the first word |
| Width filter that narrows | Explore | every desk has all 3 widths |
| "140 cm sold out" | sheet | stock is untracked |
| Design code value (DK-120-OAK-INK-COB) | Home, Cart, Sign in | format not defined; 3 colors for 4 parts |
| Part color palette | Home, sheet | `src/data/finishes.ts` until `ProductModels` exists |
| Promo SUMMER20, "−$20" | Cart | no coupon exists |
| Shipping and tax amounts | Cart | no rules set up; shows "At checkout" |
| Related desks rule | Product, Cart | no source; a page would use the same space or Popular |
| "Which width fits?" advice | Product | static copy, not product data |
| Newsletter signup | footer | nothing stores it |
| Help center, Shipping, Returns, Order status, About, Careers, News | footer | pages don't exist |
| Terms and Privacy, and proof of agreeing | Create account | pages don't exist; the checkbox isn't stored |
| Room photos for Shop by space | Home | catalog's category images are desk renders; `/` uses `src/assets/home/` |

## Context

- Files: `.seed/desk-catalog/` (`README.md`, `catalog.json`, `products/*/product.json`), `src/wix/`, `src/data/`, `package.json`, plan 05.
- Skill: `wix-headless-kit` 1.44.0; `wix-headless-templates/storefront/` (`INSTRUCTIONS.md`, `seed/SEED.md`, `seed-storefront.mjs`, `seed-storefront-plan.mjs`, `shared/seed/images.mjs`).
- Site read on 2027-01-01 (`seed/read-site.mjs`): the Stores app is not installed.
- Checked: each finish name has one hex on every desk; each main photo is the first finish; compare-at only on Ledger ($250) and Relay ($170).

## Approach

**Seed** (all in git-ignored `.seed/`; `.seed/` is missing from `.gitignore` today, add it):

- Copy the kit's `storefront/seed/` and `shared/seed/` to `.seed/kit/`, same relative paths.
- One change to the copy: `buildInfoSections` takes a `uniqueName` (`<slug>-features` and so on). The kit derives it from the title, which would share one Features section across all desks. Shoppers still see Features, Materials, Care.
- `.seed/make-plan.mjs` turns the catalog into `.seed/plan.json`:
  - `Finish` color option (name, hex, photo, alt per choice) and `Width` text option;
  - `compareAtPrice` where set, `inStock: true`, currency `USD`;
  - modifier `{ "Design code", text, optional, maxChars 20 }`;
  - no product-level image, because the same file would upload twice under two names;
  - 6 categories, images on the 4 spaces.
- Run from the project root with Node 26 on PATH. The script installs Stores and is safe to re-run (idempotent by name).
- Delete the sample products. Confirm the delete method in the Wix docs first.
- `model.glb` files and color presets are not touched.

**Data layer:**

- From `storefront/app/`: `wix/storefront/{catalog,catalog-core,cart,cart-core,cart-store,shop-store,product-detail-store,errors}.ts` and `hooks/storefront/{useCart,useShop,useProductDetail}.ts`. From `shared/app/`: `wix/money.ts`. `types.ts` is already identical; `sdk.ts`, `config.ts`, `media.ts` stay.
- New dependencies: `@wix/stores` ^1.0.888, `@wix/categories` ^1.0.220, `@wix/ecom` ^1.0.2451, `@wix/redirects` ^1.0.125.
- No new tokens, events or secrets.

## Steps

- [x] 1. Ignore `.seed/`, build the kit copy and `plan.json` (check: `git status` hides `.seed/`; plan has 12 products, 72 variants, 24 photos).
- [x] 2. Seed the store (check: result has no `failures` or image failures; 24 choice images linked).
- [x] 3. Delete the sample products (check: names listed, then a read shows exactly 12).
- [x] 4. Read back (check: `read-site.mjs` shows USD, sale prices, and counts Study 5, Gaming 3, Office 4, Kids 3, New Arrivals 3, Popular 4; each desk has its own 3 info sections).
- [x] 5. Add the dependencies and data layer (check: `npm run check`, `npm run build`).
- [x] 6. Smoke test through a temporary dev page: list, one category, one product, add to cart with a design code, remove (check: output shown; page deleted).

## Files

- Create: `src/wix/storefront/*.ts` (8), `src/wix/money.ts`, `src/hooks/storefront/*.ts` (3); `.seed/` scripts (ignored).
- Change: `.gitignore`, `package.json`, `package-lock.json`.

## Acceptance criteria

- WHEN the store is read THE SITE SHALL return 12 desks with 2 finishes, 3 widths and a photo per finish.
- WHEN a desk with a design code is added to the cart THE SITE SHALL keep the code on the line.
- WHEN any existing page is opened THE SITE SHALL look as before.

## Verification

Seed result JSON, `read-site.mjs` output, smoke-page output, `npm run check`, `npm run build`, and Products and Categories in the Wix dashboard (yours to view).

## Risks and open questions

- Changes the live Wix site: installs Wix Stores, adds 12 products, 6 categories and about 28 media files, deletes Wix's samples. No credits spent.
- Sample products can appear a little after the install; re-read before deleting.
- Checkout can't take payment until you connect a method and have a premium plan.
- Names, prices, materials and photos are made-up placeholders (catalog readme).

## Result

Shipped: Wix Stores installed; 12 desks (2 finishes, 3 widths, a photo per finish), 6 categories, USD; 12 Wix sample products deleted; kit data layer and hooks in `src/wix/storefront/` and `src/hooks/storefront/`; 4 Wix packages (136 lock entries added, no existing version moved).

Checked: seed with no failures and 24 finish photos linked; read-back counts as planned (All Products 12 after a short lag); `npm run check` 0 errors; `npm run build` passes; smoke test listed, filtered, read all 12 desks (12 different Features sections) and kept a design code on a cart line. The temporary page is deleted.

Differed from the plan:
- The smoke test ran as a temporary API route, not a page.
- The samples carry creation dates of January 2025, though they appeared with this install. Their data is saved in `.seed/deleted-samples.json`.

Lessons:
- The Finish facet lists all 13 finish pairs, so Explore's four tabletop swatches need grouping in the page.
- `New Arrivals` and `Popular` have no image and come back from `fetchCategories()` beside the 4 spaces: pages must filter by slug.
- `astro dev --background` gave up after 30s on the first start; a plain `astro dev` as a background task worked.

One prompt that would have done it: "Map every design's data to Stores, CMS or Members with the gaps, then seed all 12 desks from .seed/desk-catalog (delete Wix samples, no 3D) and add the kit's storefront data layer and hooks only."

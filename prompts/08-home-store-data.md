# 08 · Home page on Wix data, with click tracking

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Switch the home page from placeholder data to real wix's data, following our data plan and the storefront part of the wix's headless kit skill. The page should still match the attached Home design exactly  . Track product and promotion clicks with the post hug instrument product analysis skill."

## Goal

`/` shows the store's own desks, prices and categories, a shopper can add a desk to the real Wix cart and go to checkout, and PostHog records which products and promotions get clicked.

## Out of scope

Rebuilding the layout to `prompts/prompt-assets/Home.png`, product, category and cart pages (their links still go to `/`), 3D, CMS collections, saved designs, newsletter storage, payments, releasing.

## Decisions

- Layout (answer): the live layout (plan 03) stays. It doesn't match `Home.png`, which is a newer, different page.
- Reviews, stars, hearts (answer): none.
- "Shop by category" photos (answer): the four room photos in `src/assets/home/` are uploaded to Wix and set as the Study, Gaming, Office and Kids category images. The old renders stay in Wix Media.
- Add to cart (answer): real Wix cart, count on the bag, an "Added" notice with a Checkout button to Wix's hosted checkout.
- Product cards show the Wix product photos (desk renders), so they look different from today's room photos.
- Hero and "Color every part" photos and swatches stay in the repo: they are page art with no store record. Hero names and prices come from Wix.
- Badges: add ribbons in Wix, "New" on Atlas and "16% off" on Ledger, because the kit shows badges only from ribbons. The 16% ribbon must be removed in Wix if the price changes.
- Lists and their order come from Wix (`new-arrivals`, `popular`, and the 4 spaces by slug), so the order may differ from today. The store owner changes it in Wix.
- Add to cart picks the photo's finish (the first one) at 120 cm, matching the card.
- Prices: Wix formats them as `199.00$`. A small display helper shows `$199`; anything it can't parse is shown as Wix sent it.
- `noindex` comes off `/` (AGENTS.md: only until wired).
- The bag opens the same panel (count and Checkout) while the cart has items; empty, it goes to `/` as now.
- Category tiles, header and footer links aren't products or promotions: no own events (autocapture has them).

## Context

- Data map: plan 07. Layout: plan 03. Kit: `wix-headless-kit`, `src/wix/storefront/` (copied from its storefront part).
- PostHog: `posthog:instrument-product-analytics` and its `COMMANDMENTS.md`; `src/scripts/analytics.ts`. SDK already installed and initialized; existing events are snake_case past tense.
- Store read-back (`.seed/readback.json`): 12 desks, USD, prices formatted `199.00$`.

## Approach

**Data (server, in `index.astro`):** new `src/wix/storefront/home.ts` calls `fetchCategories()`, picks categories by slug, then `fetchProductsByCategory()` for New arrivals and Popular in parallel. About 5 Wix calls. The page stays `private, no-store`.

**States:** categories empty (the kit never throws) → "Categories aren't loading. Try again in a moment." A list that fails → "Desks aren't loading. Try again in a moment."; empty → "No desks here yet." A hero desk missing from the lists → its sentence drops the price. Server-rendered, so there is no loading state except on Add to cart (button disabled while pending).

**Cart (browser):** `src/scripts/home.ts` loads the kit's `cart-store` lazily. On Add to cart: `fetchProductBySlug` → `resolveVariant` → `addLine`. Checkout uses `goToCheckout()`. Refusals show in the notice. No kit components.

**UI:** new `ui/CartNotice.astro` (popover panel, status message, Checkout button) and a count on the header bag, existing tokens only, both shown on `/design-system`. `ProductTile` gets an opt-in `quickAdd` mode and an image fallback for a product with no photo.

**Analytics:** typed in `analytics.ts`, fired from one delegated click listener reading `data-track-*` attributes. No personal or typed data.

| Event | When | Properties |
|---|---|---|
| `product_clicked` | Desk name link or bag button on a card | `product_id`, `product_slug`, `list` (`new_arrivals`/`popular`), `position`, `target` (`name`/`add_to_cart`) |
| `promotion_clicked` | Hero "Shop now" / "Customize yours", promo "Open customizer" | `promotion_id` (`hero_study`…, `color_every_part`), `position`, `cta` |
| `product_added_to_cart` | Wix accepts the add | `product_id`, `product_slug`, `list`, `position`, `quantity` |

`/design-system` sends none of these. `mock.ts` stays, for `/design-system` only.

## Steps

- [x] 1. Wix content: category images and the two ribbons, by a script in `.seed/` (check: read-back shows 4 new images and both ribbons).
- [x] 2. `home.ts` and the price helper; wire `index.astro` with states; remove `noindex` (check: `npm run check`; page shows Wix names and prices).
- [x] 3. Cart notice, bag count, quick add (check: add from a card, right finish and 120 cm on the line, Checkout reaches Wix; cart emptied after).
- [x] 4. Events (check: each seen in PostHog with its properties).
- [x] 5. Compare with the current layout at 1440, 1024 and 390, fix; force the error and empty states (check: screenshots; `npm run check`, `npm run build`).

## Files

- Create: `src/wix/storefront/home.ts`, `src/scripts/home.ts`, `src/components/ui/CartNotice.astro`, `.seed/home-content.mjs` (ignored)
- Change: `src/pages/index.astro`, `src/pages/design-system.astro`, `src/components/ui/{ProductTile,HeroCarousel,PromoPanel,SiteHeader}.astro`, `src/scripts/analytics.ts`, `src/styles/*.css`

## Acceptance criteria

- WHEN `/` loads THE SITE SHALL show names, prices, photos and categories read from Wix.
- WHEN a price is changed in Wix THE SITE SHALL show it on the next load.
- WHEN "Add to cart" is pressed THE SITE SHALL put that desk at 120 cm in the Wix cart and offer Checkout.
- WHEN a product or promotion is clicked THE SITE SHALL send the event, and the click still works if analytics is blocked.
- WHEN Wix reads fail THE SITE SHALL still render, with a message in the affected section.

## Verification

`npm run check`, `npm run build`, screenshots at 1440/1024/390 beside today's layout with differences listed, cart line read back from Wix, PostHog query for the three events, `/` source without `noindex`.

## Risks and open questions

- Changes the live store: 4 category images, 2 ribbons. No credits spent.
- The released site keeps the old placeholder page until you ask for a release.
- Products are made-up placeholders, and without `noindex` search engines can index them after a release.
- Checkout can't take payment until a method is connected and the site has a premium plan.
- Testing sends a few real events to PostHog project 851837.

## Result

Shipped on branch `plan-08-home-store-data`, not released: `/` reads categories, New arrivals, Popular, names and prices from Wix; cards add the shown finish at 120 cm to the Wix cart with a notice and Checkout; `product_clicked`, `promotion_clicked` and `product_added_to_cart` arrive in PostHog. Wix now holds the 4 room photos on the space categories and the "New" and "16% off" ribbons.

Checked: `npm run check` 0 errors; build passes; no horizontal scroll at 1440, 1024 and 390; cart line read back (Oak / Ink, 120 cm, $229); Wix checkout showed that line; error and empty states forced and reverted; Escape closes the notice; test cart emptied.

Differed from the plan:
- Wix sends `$199.00` to the site and `199.00# 08 · Home page on Wix data, with click tracking

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Switch the home page from placeholder data to real wix's data, following our data plan and the storefront part of the wix's headless kit skill. The page should still match the attached Home design exactly  . Track product and promotion clicks with the post hug instrument product analysis skill."

## Goal

`/` shows the store's own desks, prices and categories, a shopper can add a desk to the real Wix cart and go to checkout, and PostHog records which products and promotions get clicked.

## Out of scope

Rebuilding the layout to `prompts/prompt-assets/Home.png`, product, category and cart pages (their links still go to `/`), 3D, CMS collections, saved designs, newsletter storage, payments, releasing.

## Decisions

- Layout (answer): the live layout (plan 03) stays. It doesn't match `Home.png`, which is a newer, different page.
- Reviews, stars, hearts (answer): none.
- "Shop by category" photos (answer): the four room photos in `src/assets/home/` are uploaded to Wix and set as the Study, Gaming, Office and Kids category images. The old renders stay in Wix Media.
- Add to cart (answer): real Wix cart, count on the bag, an "Added" notice with a Checkout button to Wix's hosted checkout.
- Product cards show the Wix product photos (desk renders), so they look different from today's room photos.
- Hero and "Color every part" photos and swatches stay in the repo: they are page art with no store record. Hero names and prices come from Wix.
- Badges: add ribbons in Wix, "New" on Atlas and "16% off" on Ledger, because the kit shows badges only from ribbons. The 16% ribbon must be removed in Wix if the price changes.
- Lists and their order come from Wix (`new-arrivals`, `popular`, and the 4 spaces by slug), so the order may differ from today. The store owner changes it in Wix.
- Add to cart picks the photo's finish (the first one) at 120 cm, matching the card.
- Prices: Wix formats them as `199.00$`. A small display helper shows `$199`; anything it can't parse is shown as Wix sent it.
- `noindex` comes off `/` (AGENTS.md: only until wired).
- The bag opens the same panel (count and Checkout) while the cart has items; empty, it goes to `/` as now.
- Category tiles, header and footer links aren't products or promotions: no own events (autocapture has them).

## Context

- Data map: plan 07. Layout: plan 03. Kit: `wix-headless-kit`, `src/wix/storefront/` (copied from its storefront part).
- PostHog: `posthog:instrument-product-analytics` and its `COMMANDMENTS.md`; `src/scripts/analytics.ts`. SDK already installed and initialized; existing events are snake_case past tense.
- Store read-back (`.seed/readback.json`): 12 desks, USD, prices formatted `199.00$`.

## Approach

**Data (server, in `index.astro`):** new `src/wix/storefront/home.ts` calls `fetchCategories()`, picks categories by slug, then `fetchProductsByCategory()` for New arrivals and Popular in parallel. About 5 Wix calls. The page stays `private, no-store`.

**States:** categories empty (the kit never throws) → "Categories aren't loading. Try again in a moment." A list that fails → "Desks aren't loading. Try again in a moment."; empty → "No desks here yet." A hero desk missing from the lists → its sentence drops the price. Server-rendered, so there is no loading state except on Add to cart (button disabled while pending).

**Cart (browser):** `src/scripts/home.ts` loads the kit's `cart-store` lazily. On Add to cart: `fetchProductBySlug` → `resolveVariant` → `addLine`. Checkout uses `goToCheckout()`. Refusals show in the notice. No kit components.

**UI:** new `ui/CartNotice.astro` (popover panel, status message, Checkout button) and a count on the header bag, existing tokens only, both shown on `/design-system`. `ProductTile` gets an opt-in `quickAdd` mode and an image fallback for a product with no photo.

**Analytics:** typed in `analytics.ts`, fired from one delegated click listener reading `data-track-*` attributes. No personal or typed data.

| Event | When | Properties |
|---|---|---|
| `product_clicked` | Desk name link or bag button on a card | `product_id`, `product_slug`, `list` (`new_arrivals`/`popular`), `position`, `target` (`name`/`add_to_cart`) |
| `promotion_clicked` | Hero "Shop now" / "Customize yours", promo "Open customizer" | `promotion_id` (`hero_study`…, `color_every_part`), `position`, `cta` |
| `product_added_to_cart` | Wix accepts the add | `product_id`, `product_slug`, `list`, `position`, `quantity` |

`/design-system` sends none of these. `mock.ts` stays, for `/design-system` only.

## Steps

- [x] 1. Wix content: category images and the two ribbons, by a script in `.seed/` (check: read-back shows 4 new images and both ribbons).
- [x] 2. `home.ts` and the price helper; wire `index.astro` with states; remove `noindex` (check: `npm run check`; page shows Wix names and prices).
- [x] 3. Cart notice, bag count, quick add (check: add from a card, right finish and 120 cm on the line, Checkout reaches Wix; cart emptied after).
- [x] 4. Events (check: each seen in PostHog with its properties).
- [x] 5. Compare with the current layout at 1440, 1024 and 390, fix; force the error and empty states (check: screenshots; `npm run check`, `npm run build`).

## Files

- Create: `src/wix/storefront/home.ts`, `src/scripts/home.ts`, `src/components/ui/CartNotice.astro`, `.seed/home-content.mjs` (ignored)
- Change: `src/pages/index.astro`, `src/pages/design-system.astro`, `src/components/ui/{ProductTile,HeroCarousel,PromoPanel,SiteHeader}.astro`, `src/scripts/analytics.ts`, `src/styles/*.css`

## Acceptance criteria

- WHEN `/` loads THE SITE SHALL show names, prices, photos and categories read from Wix.
- WHEN a price is changed in Wix THE SITE SHALL show it on the next load.
- WHEN "Add to cart" is pressed THE SITE SHALL put that desk at 120 cm in the Wix cart and offer Checkout.
- WHEN a product or promotion is clicked THE SITE SHALL send the event, and the click still works if analytics is blocked.
- WHEN Wix reads fail THE SITE SHALL still render, with a message in the affected section.

## Verification

`npm run check`, `npm run build`, screenshots at 1440/1024/390 beside today's layout with differences listed, cart line read back from Wix, PostHog query for the three events, `/` source without `noindex`.

## Risks and open questions

- Changes the live store: 4 category images, 2 ribbons. No credits spent.
- The released site keeps the old placeholder page until you ask for a release.
- Products are made-up placeholders, and without `noindex` search engines can index them after a release.
- Checkout can't take payment until a method is connected and the site has a premium plan.
- Testing sends a few real events to PostHog project 851837.

## Result

 to admin reads: the price helper handles both.
- `astro.config.mjs` pre-bundles the four Wix packages, because the dev server reloaded during a first add to cart.
- New arrivals order is Ledger, Atlas, Arcade; Popular is Trestle, Sprout, Cove, Arcade (Wix's order).
- `src/data/hero.ts` holds the hero art; `mock.ts` is for `/design-system` only.

Lessons:
- A dev server's first lazy import of the Wix packages can take over a minute or reload the page: warm it before judging a cart test.
- PostHog drops headless Chrome as a bot: override the user agent to test events.
- The request was read against `Home.png`, which is not what the live page was built from: compare the attached design with the live page before planning.

One prompt that would have done it: "Wire today's home page layout to Wix (categories with the room photos, New arrivals, Popular, real add to cart and checkout), no reviews, and track product and promotion clicks in PostHog."

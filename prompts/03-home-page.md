# 03 · Home page

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the full home page from the attached design, from the header down to the footer, using only our design system components. Use placeholder data shaped like the store data in the wix headless kit skill, so we can switch to real Wix data later. Make it match the design on desktop and phone, then release it."

## Goal

`/` is the Deskora home page from the design, on the live site, fed by placeholder data in the kit's shapes.

## Out of scope

Wix data, cart, checkout, sign-in, search, 3D, category and footer pages, storing newsletter emails.

## Decisions

- Release (user): show 1440px and 390px screenshots first, release only after a yes. `--version-type minor`.
- Unbuilt features (user): everything is shown as designed, including the feature claims. Links, icon buttons, add-to-cart buttons and "Join" go to `/`.
- Newsletter (user: "point them at the home page"): field and button as designed. The input has no `name`, so the typed address is never sent, stored or put in the URL.
- Photos (user): the same Unsplash photos, re-downloaded larger into `src/assets/home/`, credits added.
- Ratings: the design's stars and counts are left out (AGENTS.md; the kit's DTOs have no rating field).
- `noindex` on `/` while products are placeholders, so made-up prices aren't indexed. Remove when real data is wired.
- Carousel: 4 slides (the drawn one plus one each for gaming, office, kids), manual dots and arrows, no autoplay.
- Promo card: part chips and swatches work as radios; the photo doesn't recolor.
- Starter files are deleted: `Hero.astro`, `Welcome.astro`, `Layout.astro`, `src/assets/{astro,wix,background}.svg`.
- Phone: header wordmark and icons with the category links on a second row; hero image above the ink panel; categories 2 per row; products 2 per row for Popular, 1 for New arrivals; promo stacks text over photo; feature cards and footer columns stack (footer links 2 per row).

## Context

- Design: one attached image, 989×2000, a 1440px page at 0.687 scale (×1.456). If needed again, ask the user to attach it.
- Skills: `wix-headless-kit` (`storefront/app/wix/storefront/types.ts`, `INSTRUCTIONS.md`).
- Builds on plan 02.

## Design (CSS px at 1440, estimated from the image)

40 side margins, 1360 content. Card radius: hero and promo 24, images and small cards 16. Section titles h2 (32/38), "View all" small bold primary. About 56 to 64 between sections.

1. **Header** (about 112 high, on page background): wordmark; centered Study, Gaming, Office, Kids, Customize; search, account, bag icons.
2. **Hero** (540 high): ink panel 600 wide with "New release" badge, "Make room / to focus" (64/68), "Meet the Trestle study desk, from $199.", primary "Shop now", on-ink "Customize yours", 4 dots, round outlined prev/next; photo fills the other 760.
3. **Shop by category**: 4 image tiles 325×260, white pill label bottom left.
4. **New arrivals**: 3 cards, image 440×320, badge top left ("New", "16% off"), round primary bag button bottom right, 120 cm dimension line, name left, price right (struck old price before sale price).
   Atlas study desk $229; Arcade gaming desk $289; Ledger office desk $210 was $250.
5. **Color every part** (420 high): primary-soft panel 600 with title (h1), 4 part chips, 5 swatches without names, "Open customizer"; photo 760.
6. **Popular right now**: 4 cards, image 325×240. Sprout kids desk $129; Cove writing desk $189; Trestle study desk $199; Arcade gaming desk $289.
7. **Feature cards** (3, about 440×94): box icon "Spin it in 3D / See each desk from every side."; heart "Save your design / Sign in and come back to it."; ruler "Choose your width / Desktops of 100, 120 or 140 cm."
8. **Footer** (white card): wordmark, "© 2026 Deskora"; Shop (Study, Gaming, Office, Kids, Customize), Support (Help center, Shipping, Returns, Order status, Size guide), Company (About, Careers, News); "Join our newsletter", "Hear about new desks.", "Email address", "Join".

## Approach

- `src/wix/storefront/types.ts`: the kit's file copied unchanged (the kit's deploy keeps it).
- `src/data/mock.ts`: `ProductSummary[]` and `Category[]` with every field; section lists are picked there. Badges come only from `ribbons`, as the kit requires.
- New or extended primitives in `src/components/ui/`: `SiteHeader` (from `HeaderBar`), `HeroCarousel`, `SectionHeader`, `CategoryCard`, `ProductTile` (takes a `ProductSummary`), `PromoPanel`, `FeatureCard`, `SiteFooter`; `IconButton` gains `primary` and `on-ink` variants and `href`; `SwatchPicker` gains hidden names.
- Each is added to `/design-system`. No new tokens expected beyond sizes; any that appear go in `global.css`. No new packages.

## Steps

- [x] 1. Types, mock data, larger photos and credits (check: `npm run check`).
- [x] 2. Primitives, shown on `/design-system` (check: `npm run check`).
- [x] 3. Home page; delete starter files (check: build passes).
- [x] 4. Compare at 1440 and 390, fix, repeat; test carousel, keyboard, Join (check: screenshots, URL has no email).
- [x] 5. User reviews screenshots, then release (check: live `/` returns 200 and matches).

## Files

- Create: `src/wix/storefront/types.ts`, `src/data/mock.ts`, `src/assets/home/*`, new components
- Change: `src/pages/index.astro`, `src/pages/design-system.astro`, `src/styles/*.css`, existing components
- Delete: the starter files listed under Decisions

## Acceptance criteria

- WHEN `/` is opened at 1440px THE SITE SHALL match the design apart from the listed differences.
- WHEN opened at 390px THE SITE SHALL stack with no horizontal scroll.
- WHEN "Join" is pressed THE SITE SHALL load `/` without sending the typed address.

## Verification

`npm run check`, `npm run build`, screenshots at 1440 and 390 compared section by section, keyboard pass, request log for Join, live URL after release.

## Risks and open questions

- Visitors to the live site see made-up products, and buttons that only return home. Someone may type an email into "Join" and think they subscribed.
- The first release after the Astro 7 upgrade: untested on live hosting.
- No credits or money spent.

## Result

Released 2026-12-28: https://headless-tabfkxearga-mohamim360-140a.wix-site-host.com (live `/` 200, `noindex`, `/design-system` 404).

Differed from the plan:
- The hero photo was re-cropped (1600x1137) after review: the desk was cut at several widths. The hero is split 50/50 with a smaller title from 1024 to 1279px, and keeps the photo's shape when stacked.
- One new token, `--text-promo` (48/52).
- `HeaderBar` stays unchanged; `SiteHeader` is separate.
- Screenshots were taken in the app's browser pane; the headless Chrome script no longer loads the dev server.

Lessons:
- A fixed-height image column crops differently at every width: check photos at 1024, not only 1440 and 390, and crop to the slot's shape.
- A `<br />` in a heading needs `{" "}` before it, or screen readers join the words.

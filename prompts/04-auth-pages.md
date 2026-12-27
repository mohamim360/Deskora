# 04 · Sign in and create account

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the sign in and create account pages from the two attached designs, using our design system components. Include form validation, loading and error states, the show password button and Continue with Google. Make both pages work on phones, but don't connect real sign in yet."

## Goal

`/sign-in` and `/create-account` match the four designs (1440 and 390), validate input, and show loading and error states, without sending anything anywhere.

## Out of scope

Real sign in or signup, Google OAuth, password reset, account page, terms and privacy pages, search, menu pages, releasing.

## Decisions

- Desk pictures (user): tried Unsplash, nothing matched, so cut from the attached designs into `src/assets/auth/` with a CREDITS note.
- Google (user): official G from Google's sign-in branding assets (developers.google.com, approved download, under 2 MB); only the G icon is committed.
- On submit (user): loading for about 1 s, then "Sign in isn't open yet. Nothing was sent." (create: "Accounts aren't open yet."). Same for Google.
- Header (user): the new header on every page, the home page included.
- Unbuilt links (Forgot password, Terms, Privacy, Search, categories, Customize, cart) go to `/`. The account icon goes to `/sign-in`.
- Forms never leak: inputs have no `name`, `method="post"`, script sets `noValidate` and prevents submit.
- Validation on submit, then live for fields that had an error; focus moves to the first one. First and last name required; email format; password 8+ on create, required on sign in; passwords match; terms checked.
- Pages are `noindex`. No footer, as designed.
- Sign-in policy probe (AGENTS.md) waits for the plan that connects accounts.

## Design (CSS px at 1440; image scale 1.389, estimated)

- Page background white (not `--color-page`).
- **Header** 88 high: wordmark; Study, Gaming, Office, Kids, Customize (cobalt); "Search desks" outlined pill 150×42; account, bag.
- **Art panel** x 40, y 88, 735×806, cream `#f4ede1`, radius 32. Padding 56. Title hero 64/68 on two lines; subtitle 18 muted.
  - Sign in: "Pick up where / you left off", "Sign in to see your saved designs and orders.", oak desk, "120 cm wide" dimension line, white card "Sample design code / DK-120-OAK-INK-COB" bottom right, soft shadow.
  - Create: "Save the desk / you design", "Create an account to keep your designs and follow your orders.", two desks.
- **Form card** x 821, width 559, border, radius 32, padding 48, centered on the panel. Title h1 40.
  - Sign in: Email, Password (eye), "Forgot password?" right, "Sign in" button, "or" divider, "Continue with Google", "New to Deskora? Create an account".
  - Create: First name + Last name side by side, Email address, Password ("8 characters or more"), Confirm password ("Type it again"), terms checkbox, "Create account", "or", Google, "Already have an account? Sign in".
  - Labels 14 bold, inputs 52 high radius 12, gap 20, buttons 52 high pill; Google button white with ink border.
- **Phone**: header wordmark + search, bag, menu; 16 margins; panel radius 24, padding 24, title 32, desks below the text, dimension line on sign in only, no design code card; form without a card border below.
- States not drawn: field error (red border, message below), form notice (error banner above the button), button loading (spinner, "Signing in…" / "Creating account…", all controls disabled), eye-off when shown, open menu (links listed under the header, plus Account).

## Approach

- New tokens: `--color-cream #f4ede1`, `--radius-2xl 32px`, `--text-lead 18/28`, `--size-control-lg 52px`, a card shadow.
- `src/components/ui/`: `Field` gains a visible label, `size="lg"` and an eye-icon reveal (the sheet's "Show" version stays the default); new `Checkbox`, `Divider`, `Alert`, `GoogleButton`, `AuthShell` (art panel + card), `DesignCode`; `Button` gains a loading state. All shown on `/design-system`.
- `SiteHeader`: search pill and phone menu using the native `popover` attribute (no script).
- `src/scripts/auth-form.ts`: validation and states for both pages; plain script, no React.

## Steps

- [x] 1. Tokens, desk crops, Google G (check: `npm run check`).
- [x] 2. Components and design-system entries (check: `npm run check`).
- [x] 3. Header, then compare the home page before and after.
- [x] 4. Both pages and the form script (check: build).
- [x] 5. Compare at 1440, 1024 and 390; test every validation, loading, notice, eye, keyboard and menu.

## Files

- Create: `src/pages/sign-in.astro`, `src/pages/create-account.astro`, `src/scripts/auth-form.ts`, `src/assets/auth/*`, new components
- Change: `SiteHeader.astro`, `Field.astro`, `Button.astro`, `global.css`, `site.css`, `design-system.astro`, `index.astro` if the header needs it

## Acceptance criteria

- WHEN a form is submitted with invalid input THE SITE SHALL show a message per field and focus the first.
- WHEN it is valid THE SITE SHALL show loading, then the notice, with no network request.
- WHEN the eye is pressed THE SITE SHALL show the password and announce the pressed state.
- WHEN opened at 390px THE SITE SHALL have no horizontal scroll and a working menu.

## Verification

`npm run check`, `npm run build`, screenshots against the designs, request log during submit.

## Risks and open questions

- Cut desks are slightly soft on high-density screens.
- The home header changes; it isn't on the live site until a release.

## Result

Built on `plan-04-auth-pages`; not released.

Differed from the plan:
- Google's G is a crop of the official 4x PNG: the SVG draws its gradient in a way an `<img>` renders unevenly.
- Below 1280px the header shows the search icon instead of the pill, and the two columns are equal.
- Header links moved to `src/data/nav.ts`. The header wordmark is larger (24px) on desktop.
- On phones the home page links are now in the menu instead of a second row.

Lessons:
- `npm run build` takes about 3 minutes here: give it a 10 minute limit.

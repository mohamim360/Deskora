# 06 · PostHog analytics and error tracking

Status: done

**Request:** Add PostHog to the site using the PostHog instrument product analytics and
instrument error tracking skills. Turn on page analytics, heatmaps, session
replay and error tracking, and link each visit to the member when they sign in.
Give us one typed track function for our own events. Then use the PostHog
building a dashboard skill to create a Kix dashboard with a funnel from product
view to order.

## Goal

The owner sees visits, heatmaps, session replays and errors in PostHog project 851837, each signed-in visit tied to its member, without personal data.

## Out of scope

The dashboard and funnel (answer: wait for the store pages; no product page, cart or checkout exists yet). It will be called "Deskora" (answer: "Kix" is the course brand). Also feature flags, experiments, source map upload, a cookie consent banner, a reverse proxy, releasing.

## Decisions

- Decision: build on the uncommitted PostHog wizard setup (`src/scripts/analytics.ts`, `src/lib/posthog-server.ts`, the two packages, `.env`, the script in `Base.astro`).
- Decision: identify by member ID only, no email or name. Sign out resets to a new anonymous visitor.
- Decision: replay masks every input, and member name and email are blocked from replay and autocapture.
- Decision: query strings are stripped from captured addresses, and email addresses from error messages.
- Decision: events only for what exists today; store events are added with the store pages.
- Decision: localhost sends data too, so it can be checked now.
- Decision: `.posthog/` is git-ignored; the wizard's report file stays uncommitted.

## Context

- Skills: instrument-product-analytics and instrument-error-tracking (PostHog/context-mill; local copy in `.posthog/`), building-a-dashboard (PostHog/posthog, for later). No PostHog plugin or `hog` CLI is installed; the PostHog MCP is not authorized.
- Installed: posthog-js 1.467.13, posthog-node 6.13.5, Astro 7.5.3.
- Docs: https://posthog.com/docs/libraries/astro, /docs/session-replay/privacy, /docs/error-tracking

## Approach

- `analytics.ts`: add `capture_heatmaps`, `capture_exceptions`, replay masking; export `track(event, properties)` typed by an event map, wrapped in try. Nothing else imports posthog-js.
- Events: `signed_up`, `signed_in`, `google_sign_in_started`, `password_reset_requested`, `profile_saved`. No properties carry typed text.
- Member link: pages that call `getSession()` pass it to `Base`, which writes the member ID (empty when signed out) on `<html>`; the script identifies or resets. Pages that don't know leave it off.
- Server errors: `src/middleware.ts` catches, sends with `captureExceptionImmediate`, and rethrows.

## Steps

- [x] 1. Options, masking, clean-up and `track()` (check: `npm run check`; a pageview request leaves the browser).
- [x] 2. Member identify and reset (check: the attribute on signed-out pages; you check signed-in).
- [x] 3. The five events (check: a safe one, password reset for a made-up address, is sent).
- [x] 4. Server error capture (check: build; a forced browser error is sent).
- [x] 5. Build and confirm no page changed visually (check: `npm run build`).

## Files

- Create: `src/middleware.ts`
- Change: `src/scripts/{analytics,auth-form,account}.ts`, `src/layouts/Base.astro`, `src/lib/posthog-server.ts`, `src/pages/{index,sign-in,create-account,forgot-password,account}.astro`, `src/components/ui/{AccountMenu,AccountPanel}.astro`, `package.json`, `.env.example`, `.gitignore`

## Acceptance criteria

- WHEN a page loads THE SITE SHALL send a pageview, and record heatmap and replay data.
- WHEN a member is signed in THE SITE SHALL identify the visit by member ID; after sign out it SHALL not.
- WHEN an error is thrown THE SITE SHALL report it.
- WHEN PostHog is blocked or unconfigured THE SITE SHALL work as before.

## Verification

`npm run check`, `npm run build`, and PostHog requests seen in the browser. You confirm in PostHog that events, a replay, a heatmap, an error and your identified visit appear (or authorize the PostHog MCP and I check).

## Risks and open questions

- Cookies are set with no consent banner: decide before release.
- Server errors can only be checked by forcing one; I will not leave a test route behind.
- PostHog billing applies beyond its free tier; the replay scanners set up by the wizard spend credits once recordings exist.

## Result

Built and tested on localhost; not released. Checked in PostHog on 2026-12-29 (last 7 days): pageviews, 5 replays, 37 heatmap points, exceptions, a `signed_in` event and visits identified by member ID (GUID shaped). No page address held a query string and no person had an email.

Differences from the plan:

- Added `enable_recording_console_log: false`: replay copied console errors, email included, past the scrubbing.
- Not seen in PostHog: the reset to anonymous after sign out, and `profile_saved`.
- The dashboard and funnel wait for the store pages. It will be called "Deskora".

Lessons:

- Check captured payloads, not only that requests leave: replay is a second path for the same text.
- The PostHog wizard changes the repo and the PostHog project (scouts, scanners, Support). Read its diff before building on it.

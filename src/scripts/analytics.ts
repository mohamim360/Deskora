/* PostHog in the browser: initialized once, here. Nothing else imports posthog-js; use track(). */
import posthog from "posthog-js";

/** Catalog data only: which desk, in which list, at which place. */
export type ProductPlace = { product_id: string; product_slug: string; list: string; position: number };

/** The desk in the 3D view, and the finish it wears. */
type Viewed3d = { product_id: string; product_slug: string; finish: string };

/** Every event of our own. No property may carry personal data or text the shopper typed. */
type Events = {
  signed_up: { method: "email" };
  signed_in: { method: "email" };
  google_sign_in_started: Record<never, never>;
  password_reset_requested: Record<never, never>;
  profile_saved: Record<never, never>;
  product_clicked: ProductPlace & { target: "name" | "add_to_cart" };
  promotion_clicked: { promotion_id: string; slot: string; position: number; cta: string };
  /** Finish and width are the catalog's own values. */
  product_added_to_cart: ProductPlace & { quantity: number; finish: string; width: string };
  product_viewed: { product_id: string; product_slug: string; price: number; currency: "USD"; on_sale: boolean };
  product_list_viewed: { list: string; results: number; space: string; filtered: boolean };
  products_filtered: {
    filter: "space" | "price" | "finish" | "width" | "clear";
    space: string;
    finishes: string[];
    min_price: number | null;
    max_price: number | null;
    width: string;
    results: number | null;
  };
  product_3d_opened: Viewed3d & { source: "button" | "thumbnail" };
  product_3d_loaded: Viewed3d & { load_ms: number };
  /** The first turn of each opening. */
  product_3d_rotated: Viewed3d & { method: "drag" | "arrows" };
  product_3d_failed: Viewed3d & { reason: "no_webgl" | "load" | "render" | "context_lost" | "timeout" };
  /** Never the words, nor their length. */
  products_searched: { results: number };
};

const token = import.meta.env.PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = import.meta.env.PUBLIC_POSTHOG_HOST;

const withoutQuery = (url: string) => url.split(/[?#]/)[0];
/** For values that hold a link: keep the filters, drop the words the shopper searched for. */
const withoutSearchText = (text: string) => text.replace(/([?&;]q=)[^&"'\s]*/g, "$1");
const withoutEmails = (text: string) => text.replace(/[^\s@"'<>]+@[^\s@"'<>]+\.[^\s@"'<>]+/g, "[email]");

/** Drop query strings from captured addresses and email addresses from error messages. */
function scrub(properties: Record<string, any> | undefined) {
  if (!properties) return;
  for (const [key, value] of Object.entries(properties)) {
    if (/(url|referrer)$/.test(key) && typeof value === "string") properties[key] = withoutQuery(value);
  }
  if (properties.$heatmap_data) {
    const merged: Record<string, unknown[]> = {};
    for (const [url, points] of Object.entries(properties.$heatmap_data as Record<string, unknown[]>)) {
      (merged[withoutQuery(url)] ??= []).push(...points);
    }
    properties.$heatmap_data = merged;
  }
  if (typeof properties.$elements_chain === "string") properties.$elements_chain = withoutSearchText(properties.$elements_chain);
  for (const element of properties.$elements ?? []) {
    if (typeof element.attr__href === "string") element.attr__href = withoutSearchText(element.attr__href);
  }
  for (const exception of properties.$exception_list ?? []) {
    if (typeof exception.value === "string") exception.value = withoutEmails(exception.value);
  }
}

/** The server writes the member ID on <html>: empty when signed out, absent when the page doesn't know. */
function linkMember() {
  const member = document.documentElement.dataset.member;
  if (member === undefined) return;
  const identified = posthog.get_distinct_id() !== posthog.get_property("$device_id");
  if (identified && posthog.get_distinct_id() !== member) posthog.reset();
  if (member) posthog.identify(member);
}

let ready = false;
if (token && host) {
  try {
    posthog.init(token, {
      api_host: host,
      defaults: "2026-08-30",
      capture_heatmaps: true,
      capture_exceptions: true,
      // Elements with the ph-no-capture class are left out of replays and autocapture.
      // An Astro island's "props" attribute holds what the server gave it, search text included.
      autocapture: { element_attribute_ignorelist: ["props"] },
      session_recording: {
        maskAllInputs: true,
        maskAttributeFn: (name, value) => (name === "props" ? "" : withoutSearchText(value)),
        // Replay records the address apart from events: no query strings, headers or bodies.
        maskCapturedNetworkRequestFn: (request) => ({ ...request, name: withoutQuery(request.name), requestHeaders: undefined, requestBody: undefined, responseHeaders: undefined, responseBody: undefined }),
      },
      // Replay would copy console errors unscrubbed; errors are reported as exceptions instead.
      enable_recording_console_log: false,
      mask_personal_data_properties: true,
      before_send: (event) => {
        scrub(event?.properties);
        scrub(event?.$set);
        scrub(event?.$set_once);
        return event;
      },
    });
    ready = true;
    linkMember();
  } catch {
    // Analytics must never break the page.
  }
} else if (import.meta.env.DEV) {
  console.warn("PostHog is not configured: set PUBLIC_POSTHOG_PROJECT_TOKEN and PUBLIC_POSTHOG_HOST in .env.");
}

/** A failure the page handled itself. before_send scrubs email addresses from its message. */
export function reportError(error: unknown, properties: { area: "3d"; reason: string; product_slug: string }) {
  if (!ready) return;
  try {
    posthog.captureException(error, properties);
  } catch {
    // Analytics must never break the page.
  }
}

export function track<E extends keyof Events>(event: E, ...[properties]: keyof Events[E] extends never ? [] : [Events[E]]) {
  if (!ready) return;
  try {
    posthog.capture(event, properties);
  } catch {
    // Analytics must never break the page.
  }
}

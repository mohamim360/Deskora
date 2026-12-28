/* Reports errors thrown while answering a request, then lets Astro handle them as usual. */
import { defineMiddleware } from "astro:middleware";
import { posthogServer } from "./lib/posthog-server";

const withoutEmails = (text: string) => text.replace(/[^\s@"'<>]+@[^\s@"'<>]+\.[^\s@"'<>]+/g, "[email]");

export const onRequest = defineMiddleware(async (context, next) => {
  try {
    return await next();
  } catch (error) {
    const safe = new Error(withoutEmails(error instanceof Error ? error.message : String(error)));
    if (error instanceof Error) {
      safe.name = error.name;
      safe.stack = withoutEmails(error.stack ?? "");
    }
    // The path only: a query string can carry personal data.
    await posthogServer?.captureExceptionImmediate(safe, { properties: { path: context.url.pathname } }).catch(() => {});
    throw error;
  }
});

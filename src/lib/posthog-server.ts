/* PostHog on the server: one client per process. Server code only. */
import { PostHog } from "posthog-node";

const token = import.meta.env.PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = import.meta.env.PUBLIC_POSTHOG_HOST;

// The server runtime is short-lived: send each event at once, and never wait long. Null when unconfigured.
export const posthogServer =
  token && host ? new PostHog(token, { host, flushAt: 1, flushInterval: 0, requestTimeout: 2000, fetchRetryCount: 0 }) : null;

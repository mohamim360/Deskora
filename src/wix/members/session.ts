// Server only: who is asking for this page. Not part of the kit.
import { auth } from "@wix/essentials";
import type { IOAuthStrategy } from "@wix/sdk";
import { fetchCurrentMember } from "./members";
import type { CurrentMember } from "./types";

export interface Session {
  loggedIn: boolean;
  /** Null for a visitor, and for a member whose profile couldn't be read. */
  member: CurrentMember | null;
}

export const requestAuth = () => auth.getContextualAuth() as unknown as IOAuthStrategy;

/** Visitors cost no Wix request. */
export async function getSession(): Promise<Session> {
  const loggedIn = requestAuth().loggedIn();
  return { loggedIn, member: loggedIn ? await fetchCurrentMember() : null };
}

/** The member's full name, falling back to the kit's display name. */
export const memberName = (member: CurrentMember | null) =>
  member ? [member.firstName, member.lastName].filter(Boolean).join(" ") || member.displayName : "Member";

// Going back to a sign-in page would redirect a signed-in member forever.
const NOT_A_DESTINATION = /^\/(sign-in|create-account|forgot-password|api)(\/|$)/;

/** A same-site path to return to, or the fallback. Parsed the way a browser would, so tabs and dots can't hide another site. */
export function safePath(value: string | null, fallback = "/account") {
  const origin = "http://localhost";
  if (!value?.startsWith("/") || !URL.canParse(value, origin)) return fallback;
  const url = new URL(value, origin);
  if (url.origin !== origin || url.pathname.startsWith("//") || NOT_A_DESTINATION.test(url.pathname)) return fallback;
  return url.pathname + url.search + url.hash;
}

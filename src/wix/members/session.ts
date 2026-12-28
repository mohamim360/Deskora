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

/** A same-site path, or the fallback. */
export const safePath = (value: string | null, fallback = "/account") =>
  value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : fallback;

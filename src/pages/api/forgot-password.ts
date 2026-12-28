import type { APIRoute } from "astro";
import { requestAuth } from "../../wix/members/session";

export const prerender = false;

/* The answer never says whether the email has an account. */
export const POST: APIRoute = async ({ request, url }) => {
  // A JSON content type can't be sent across sites without a preflight.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415 });
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!email || email.length > 254) return new Response(null, { status: 400 });

  // Must match an allowed redirect URI on the OAuth app exactly.
  const back = new URL("/sign-in", url);
  if (back.hostname !== "localhost") back.protocol = "https:";
  try {
    await requestAuth().sendPasswordResetEmail(email, back.toString());
  } catch (error) {
    // The status only: the message can carry the email.
    console.error("Recovery email failed", (error as { status?: number })?.status ?? "");
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
};

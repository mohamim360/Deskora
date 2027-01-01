// The /explore address and the tabletop colors. No imports at runtime, so server and browser share it.
import type { Facet } from "./types";

export const WIDTHS = ["100", "120", "140"];
export const DEFAULT_WIDTH = "120";
const TABLETOPS = ["oak", "walnut", "chalk", "graphite"];

export interface ExploreQuery {
  /** A space's category slug; null is all desks. */
  space: string | null;
  q: string;
  min: number | null;
  max: number | null;
  /** Tabletop slugs. */
  finishes: string[];
  width: string;
}

/** One tabletop color: every Wix finish pair that starts with it. */
export interface Tabletop {
  slug: string;
  name: string;
  color: string | null;
  facetId: string;
  choiceIds: string[];
}

const KEYS = ["space", "q", "min", "max", "finish", "width"];

const amount = (value: string | null): number | null => {
  const n = value?.trim() ? Number(value) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/** The tabletop of a finish pair: "Oak / Ink" is oak. */
export const tabletopSlug = (finish: string) => finish.split("/")[0].trim().toLowerCase().replace(/\s+/g, "-");

/** Anything unknown or broken is ignored: a hand-edited address must still show desks. */
export function parseQuery(params: URLSearchParams, spaces: string[], tabletops: string[]): ExploreQuery {
  const space = params.get("space");
  const width = params.get("width") ?? "";
  let min = amount(params.get("min"));
  let max = amount(params.get("max"));
  if (min !== null && max !== null && min > max) min = max = null;
  const wanted = (params.get("finish") ?? "").toLowerCase().split(",");
  return {
    space: space && spaces.includes(space) ? space : null,
    q: (params.get("q") ?? "").trim().slice(0, 100),
    min,
    max,
    finishes: tabletops.filter((slug) => wanted.includes(slug)),
    width: WIDTHS.includes(width) ? width : DEFAULT_WIDTH,
  };
}

/** The query string for a view, keeping parameters that aren't ours (campaign tags). Defaults are left out. */
export function toSearch(query: ExploreQuery, current = ""): string {
  const params = new URLSearchParams(current);
  for (const key of KEYS) params.delete(key);
  if (query.space) params.set("space", query.space);
  if (query.q) params.set("q", query.q);
  if (query.min !== null) params.set("min", String(query.min));
  if (query.max !== null) params.set("max", String(query.max));
  if (query.finishes.length) params.set("finish", query.finishes.join(","));
  if (query.width !== DEFAULT_WIDTH) params.set("width", query.width);
  const search = params.toString().replace(/%2C/g, ",");
  return search ? `?${search}` : "";
}

/** "Oak / Ink" and "Oak / Cobalt" are both an Oak tabletop. */
export function toTabletops(facets: Facet[]): Tabletop[] {
  const groups = new Map<string, Tabletop>();
  for (const facet of facets) {
    if (facet.kind !== "option" || !facet.isColor) continue;
    for (const choice of facet.choices) {
      const name = choice.name.split("/")[0].trim();
      const slug = tabletopSlug(choice.name);
      const group = groups.get(slug) ?? { slug, name, color: choice.colorCode, facetId: facet.id, choiceIds: [] };
      group.choiceIds.push(choice.id, ...choice.childIds);
      groups.set(slug, group);
    }
  }
  const rank = (slug: string) => (TABLETOPS.indexOf(slug) + 1 || TABLETOPS.length + 1);
  return [...groups.values()].sort((a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name));
}

/** The chosen colors as the shop store's picks. */
export function toSelected(tabletops: Tabletop[], finishes: string[]) {
  return tabletops
    .filter((t) => finishes.includes(t.slug))
    .flatMap((t) => t.choiceIds.map((choiceId) => ({ kind: "option" as const, facetId: t.facetId, choiceId })));
}

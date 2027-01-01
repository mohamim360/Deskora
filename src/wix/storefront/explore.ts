// What /explore reads from the store, for the address it was opened with. Server only.
import { countCatalog, fetchCategories, fetchFacetData, searchCatalog } from "./catalog";
import { parseQuery, toSelected, toTabletops, type ExploreQuery, type Tabletop } from "./explore-url";
import type { PriceRange, ProductSummary } from "./types";

export const SPACES = ["study", "gaming", "office", "kids"];
export const PAGE_SIZE = 24;
/** A to Z, as the design lists the desks. */
export const SORT = "name";

export interface Space {
  id: string;
  slug: string;
  name: string;
}

export interface ExploreData {
  query: ExploreQuery;
  spaces: Space[];
  tabletops: Tabletop[];
  priceRange: PriceRange | null;
  /** null when the search failed: the browser tries again. */
  products: ProductSummary[] | null;
  total: number | null;
  /** Matches by space slug, "" for all desks; null when a count failed. */
  counts: Record<string, number | null>;
}

export async function loadExplore(params: URLSearchParams): Promise<ExploreData> {
  // Neither call throws: an empty result is how a failure shows.
  const [categories, facets] = await Promise.all([fetchCategories(), fetchFacetData()]);
  const spaces = SPACES.map((slug) => categories.find((c) => c.slug === slug))
    .filter((c) => c !== undefined)
    .map(({ id, slug, name }) => ({ id, slug, name }));
  const tabletops = toTabletops(facets.facets);
  const query = parseQuery(params, spaces.map((s) => s.slug), tabletops.map((t) => t.slug));

  const selected = toSelected(tabletops, query.finishes);
  const filters = {
    search: query.q,
    minPrice: query.min ?? undefined,
    maxPrice: query.max ?? undefined,
    facetSelections: selected.length
      ? [{ id: selected[0].facetId, kind: "option" as const, choiceIds: selected.map((s) => s.choiceId) }]
      : [],
  };
  const active = spaces.find((s) => s.slug === query.space);
  const [page, ...others] = await Promise.all([
    searchCatalog({ ...filters, categoryId: active?.id, limit: PAGE_SIZE, sort: SORT }).catch((error) => {
      console.error("explore: could not load desks", error);
      return null;
    }),
    // The shown space's count comes with the search itself.
    ...["", ...spaces.map((s) => s.slug)]
      .filter((slug) => slug !== (query.space ?? ""))
      .map(async (slug) => [slug, await countCatalog({ ...filters, categoryId: spaces.find((s) => s.slug === slug)?.id })] as const),
  ]);

  // The count is a separate call: when it fails and the page holds everything, count the page.
  const total = page?.total ?? (page && !page.hasMore ? page.products.length : null);

  return {
    query,
    spaces,
    tabletops,
    priceRange: facets.priceRange,
    // Without categories a shared space can't be applied, so don't pretend it was.
    products: categories.length ? (page?.products ?? null) : null,
    total,
    counts: Object.fromEntries([...others, [query.space ?? "", total]]),
  };
}

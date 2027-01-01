/* The /explore listing. The kit's shop store runs the queries; this draws them and keeps the address. */
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Search, X } from "lucide-react";
import { Button, IconButton } from "../ui/react/primitives";
import { DeskCard, FinishDots, PriceSlider, WidthPicker } from "../ui/react/shop";
import { useShop } from "../../hooks/storefront/useShop";
import { countCatalog } from "../../wix/storefront/catalog";
import { tabletopSlug, toSearch, toSelected, type ExploreQuery } from "../../wix/storefront/explore-url";
import type { ExploreData } from "../../wix/storefront/explore";
import { track } from "../../scripts/analytics";

type Change = "space" | "price" | "finish" | "width" | "clear" | "search";
const LIST = "explore";
const desks = (count: number) => `${count} ${count === 1 ? "desk" : "desks"}`;
const amount = (value: number | string | undefined) => (value === undefined || value === "" ? null : Number(value));

export default function ExploreShop({ data, pageSize, sort }: { data: ExploreData; pageSize: number; sort: "name" }) {
  const { spaces, tabletops, priceRange, query: opened } = data;
  const shop = useShop({
    syncUrl: false,
    pageSize,
    initialSort: sort,
    initialProducts: data.products ?? undefined,
    initialTotal: data.total,
    initialCategories: [],
    initialCategoryId: spaces.find((s) => s.slug === opened.space)?.id ?? null,
    initialFilters: { search: opened.q, minPrice: opened.min ?? undefined, maxPrice: opened.max ?? undefined },
    initialSelected: toSelected(tabletops, opened.finishes),
  });

  // The view, read back from the store so there's one copy of it.
  const [width, setWidth] = useState(opened.width);
  const query: ExploreQuery = {
    space: spaces.find((s) => s.id === shop.activeCategoryId)?.slug ?? null,
    q: shop.filters.search ?? "",
    min: amount(shop.filters.minPrice),
    max: amount(shop.filters.maxPrice),
    finishes: tabletops.filter((t) => t.choiceIds.some((id) => shop.selectedChoiceIds.includes(id))).map((t) => t.slug),
    width,
  };

  const [draft, setDraft] = useState(opened.q);
  const [mounted, setMounted] = useState(false);
  const [touched, setTouched] = useState(false);
  const pending = useRef<Change | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => setMounted(true), []);

  const address = toSearch(query);
  useEffect(() => {
    const next = `${location.pathname}${toSearch(query, location.search)}`;
    if (next !== `${location.pathname}${location.search}`) history.replaceState(history.state, "", next);
  }, [address]);

  const lastTotal = useRef(data.total);
  if (shop.total !== null) lastTotal.current = shop.total;
  else if (!shop.loading) lastTotal.current = null;
  // The count is a separate call: when it fails and the grid holds everything, count the grid.
  const total = lastTotal.current ?? (!shop.loading && !shop.hasMore && !shop.error && shop.products ? shop.products.length : null);

  // Counts follow search, price and color; picking a space doesn't change them.
  const countKey = JSON.stringify([query.q, query.min, query.max, query.finishes]);
  const countedKey = useRef(countKey);
  const [counts, setCounts] = useState(data.counts);
  useEffect(() => {
    if (countKey === countedKey.current) return;
    countedKey.current = countKey;
    const selected = toSelected(tabletops, query.finishes);
    const filters = {
      search: query.q,
      minPrice: query.min ?? undefined,
      maxPrice: query.max ?? undefined,
      facetSelections: selected.length ? [{ id: selected[0].facetId, kind: "option" as const, choiceIds: selected.map((s) => s.choiceId) }] : [],
    };
    Promise.all(
      ["", ...spaces.map((s) => s.slug)].map(async (slug) => [slug, await countCatalog({ ...filters, categoryId: spaces.find((s) => s.slug === slug)?.id })] as const),
    ).then((entries) => {
      if (countedKey.current === countKey) setCounts(Object.fromEntries(entries));
    });
  }, [countKey]);

  const viewed = useRef(false);
  useEffect(() => {
    if (viewed.current || total === null) return;
    viewed.current = true;
    const filtered = toSearch({ ...opened, space: null, width: "120" }) !== "";
    track("product_list_viewed", { list: LIST, results: total, space: opened.space ?? "all", filtered });
  }, [total]);

  const report = (filter: Exclude<Change, "search">, results: number | null, view: ExploreQuery) =>
    track("products_filtered", { filter, space: view.space ?? "all", finishes: view.finishes, min_price: view.min, max_price: view.max, width: view.width, results });

  // A change is reported once its results are in.
  useEffect(() => {
    const change = pending.current;
    if (!change || shop.loading) return;
    pending.current = null;
    if (shop.error || shop.total === null) return;
    if (change === "search") track("products_searched", { results: shop.total });
    else report(change, shop.total, query);
  }, [shop.loading, shop.total, shop.error]);

  function change(kind: Change, apply: () => void) {
    pending.current = kind;
    setTouched(true);
    apply();
  }
  const pickSpace = (slug: string | null) => {
    if (slug !== query.space) change("space", () => shop.setActiveCategoryId(spaces.find((s) => s.slug === slug)?.id ?? null));
  };
  const onSpace = (slug: string | null) => (event: MouseEvent) => {
    // A modified click opens the view in a new tab, as any link does.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    pickSpace(slug);
  };
  const setPrice = (min: number | null, max: number | null) => {
    if (min !== query.min || max !== query.max) change("price", () => shop.setFilters({ ...shop.filters, minPrice: min ?? undefined, maxPrice: max ?? undefined }));
  };
  const toggleFinish = (slug: string) => {
    const next = query.finishes.includes(slug) ? query.finishes.filter((f) => f !== slug) : [...query.finishes, slug];
    change("finish", () => shop.setSelected(toSelected(tabletops, next)));
  };
  const pickWidth = (next: string) => {
    setWidth(next);
    report("width", total, { ...query, width: next });
  };
  const search = (q: string) => {
    setDraft(q);
    if (q !== query.q) change(q ? "search" : "clear", () => shop.setFilters({ ...shop.filters, search: q }));
  };
  const clear = () => {
    setDraft("");
    if (shop.hasActiveFilters) change("clear", () => shop.clearFilters());
  };
  const href = (slug: string | null) => `/explore${toSearch({ ...query, space: slug })}`;

  const filters = (name: string) => (
    <>
      {priceRange && (
        <div className="explore-filter">
          <h3 className="explore-filter-title">Price</h3>
          <PriceSlider bounds={priceRange} min={query.min} max={query.max} onCommit={setPrice} />
        </div>
      )}
      {tabletops.length > 0 && (
        <div className="explore-filter">
          <h3 className="explore-filter-title">Tabletop finish</h3>
          <FinishDots tabletops={tabletops} value={query.finishes} onToggle={toggleFinish} />
        </div>
      )}
      <div className="explore-filter">
        <h3 className="explore-filter-title">Width</h3>
        <WidthPicker name={name} value={width} onChange={pickWidth} />
      </div>
    </>
  );

  const failed = !!shop.error || (!mounted && shop.products === null);
  const products = shop.products ?? [];

  return (
    <div className="explore-body">
      <aside className="explore-side">
        <nav aria-labelledby="explore-desks">
          <h2 id="explore-desks" className="explore-side-title">Desks</h2>
          <ul className="explore-spaces">
            {[{ slug: "", name: "All desks" }, ...spaces].map((space) => (
              <li key={space.slug}>
                <a className="explore-space" href={href(space.slug || null)} aria-current={(query.space ?? "") === space.slug ? "true" : undefined} onClick={onSpace(space.slug || null)}>
                  <span>{space.name}</span>
                  <span className="explore-count">{counts[space.slug] ?? ""}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <h2 className="explore-side-title">Filter</h2>
        {filters("width-side")}
      </aside>

      <main className="explore-main">
        <div className="explore-top">
          <h1 className="explore-title" aria-live="polite">{total === null ? "Desks" : desks(total)}</h1>
          <form className="explore-search" role="search" action="/explore" onSubmit={(event) => { event.preventDefault(); search(draft.trim()); }}>
            <Search size={20} strokeWidth={1.75} aria-hidden="true" />
            <input type="search" name="q" aria-label="Search desks" placeholder="Search desks" maxLength={100} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <Button type="submit">Search</Button>
          </form>
        </div>

        <nav className="explore-chips" aria-label="Spaces and filters">
          <Button className="explore-chip" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>Filters</Button>
          {spaces.map((space) => (
            <a key={space.slug} className="chip explore-chip" href={href(space.slug)} aria-current={query.space === space.slug ? "true" : undefined} onClick={onSpace(query.space === space.slug ? null : space.slug)}>
              {space.name}
            </a>
          ))}
        </nav>

        {failed ? (
          <div className="explore-state" role="alert">
            <p>Desks aren't loading. Try again in a moment.</p>
            <Button variant="outline" onClick={() => shop.retry()}>Try again</Button>
          </div>
        ) : shop.products === null ? (
          <p className="explore-state">Loading desks…</p>
        ) : products.length === 0 && !shop.loading ? (
          <div className="explore-state">
            <p>No desks match these filters.</p>
            {shop.hasActiveFilters && <Button variant="outline" onClick={clear}>Clear filters</Button>}
          </div>
        ) : (
          <div className="explore-grid" aria-busy={touched && shop.loading}>
            {products.map((product, index) => {
              const photo = product.finishPhotos.find((p) => query.finishes.includes(tabletopSlug(p.name)));
              return <DeskCard key={product.id} product={product} imageUrl={photo?.imageUrl ?? product.imageUrl} finish={photo?.name} width={width} list={LIST} position={index + 1} />;
            })}
          </div>
        )}
        {shop.hasMore && (
          <Button variant="outline" className="explore-more" disabled={shop.loadingMore} onClick={() => shop.loadMore()}>
            {shop.loadingMore ? "Loading…" : "Load more"}
          </Button>
        )}
      </main>

      <dialog ref={sheet} className="filter-sheet" aria-labelledby="sheet-title" onClick={(event) => event.target === sheet.current && sheet.current?.close()}>
        <div className="filter-sheet-body">
          <div className="flex items-center justify-between">
            <h2 id="sheet-title" className="explore-side-title">Filter</h2>
            <IconButton label="Close" onClick={() => sheet.current?.close()}><X size={20} strokeWidth={1.75} /></IconButton>
          </div>
          {filters("width-sheet")}
          <div className="filter-sheet-actions">
            <Button variant="outline" onClick={clear}>Clear all</Button>
            <Button onClick={() => sheet.current?.close()}>{total === null ? "Show desks" : `Show ${desks(total)}`}</Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

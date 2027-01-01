/* Store listing parts: the desk card and the filter controls. */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Box, ShoppingBag } from "lucide-react";
import { IconButton, Price } from "./primitives";
import { priceLabel, displayPrice } from "../../../wix/storefront/price";
import { DEFAULT_WIDTH, tabletopSlug, WIDTHS, type Tabletop } from "../../../wix/storefront/explore-url";
import type { PriceRange, ProductSummary } from "../../../wix/storefront/types";

/** A desk's page, opened on the finish and width the card shows. */
export function productHref(slug: string, finish?: string, width = DEFAULT_WIDTH) {
  const params = new URLSearchParams();
  if (finish) params.set("finish", tabletopSlug(finish));
  if (width !== DEFAULT_WIDTH) params.set("width", width);
  return `/products/${slug}${params.size ? `?${params}` : ""}`;
}

export function DeskCard({ product, imageUrl, finish, width, list, position, heading: Heading = "h2" }: { product: ProductSummary; imageUrl: string; finish?: string; width: string; list: string; position: number; heading?: "h2" | "h3" }) {
  const price = priceLabel(product);
  const soldOut = product.availability === "OUT_OF_STOCK" && !product.preorder;
  // Read by src/scripts/shop.ts.
  const tracked = (target: "name" | "add_to_cart") => ({
    "data-track-product": product.id,
    "data-slug": product.slug,
    "data-list": list,
    "data-position": position,
    "data-target": target,
  });
  return (
    <article className="card-link">
      <div className="desk-media">
        {imageUrl && <img src={imageUrl} alt={product.name} loading={position > 3 ? "lazy" : undefined} />}
        <IconButton
          label={`Add ${product.name} to cart`}
          variant="primary"
          className="desk-add"
          disabled={soldOut || !price}
          data-quick-add={product.name}
          data-width={`${width} cm`}
          data-finish={finish}
          {...tracked("add_to_cart")}
        >
          <ShoppingBag size={20} strokeWidth={1.75} />
        </IconButton>
      </div>
      <Heading className="product-name desk-name">
        <a href={productHref(product.slug, finish, width)} {...tracked("name")}>{product.name}</a>
      </Heading>
      {soldOut && <p className="price-missing">Sold out</p>}
      <div className="desk-price">
        <Price price={price} was={product.compareAtPrice ? displayPrice(product.compareAtPrice) : undefined} wasFirst />
      </div>
    </article>
  );
}

/** Two thumbs on one track. It commits on the native change event: React's onChange fires on every step. */
export function PriceSlider({ bounds, min, max, onCommit }: { bounds: PriceRange; min: number | null; max: number | null; onCommit: (min: number | null, max: number | null) => void }) {
  const [draft, setDraft] = useState<[number, number]>([min ?? bounds.min, max ?? bounds.max]);
  const root = useRef<HTMLDivElement>(null);
  const commit = useRef(onCommit);
  commit.current = onCommit;
  useEffect(() => setDraft([min ?? bounds.min, max ?? bounds.max]), [min, max, bounds.min, bounds.max]);
  useEffect(() => {
    const element = root.current!;
    const done = () => {
      const [low, high] = [...element.querySelectorAll("input")].map((input) => Number(input.value));
      commit.current(low > bounds.min ? low : null, high < bounds.max ? high : null);
    };
    element.addEventListener("change", done);
    return () => element.removeEventListener("change", done);
  }, [bounds.min, bounds.max]);
  const at = (value: number) => `${((value - bounds.min) / (bounds.max - bounds.min)) * 100}%`;
  // Wix Stores is set to USD.
  return (
    <div ref={root}>
      <p className="range-ends"><span>${draft[0]}</span><span>${draft[1]}</span></p>
      <div className="range" style={{ "--from": at(draft[0]), "--to": at(draft[1]) } as CSSProperties}>
        {(["Lowest price", "Highest price"] as const).map((label, end) => (
          <input
            key={label}
            type="range"
            aria-label={label}
            aria-valuetext={`$${draft[end]}`}
            min={bounds.min}
            max={bounds.max}
            value={draft[end]}
            onChange={(event) => {
              const value = Number(event.target.value);
              setDraft(([low, high]) => (end === 0 ? [Math.min(value, high), high] : [low, Math.max(value, low)]));
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function FinishDots({ tabletops, value, onToggle, label = "Tabletop finish" }: { tabletops: Pick<Tabletop, "slug" | "name" | "color">[]; value: string[]; onToggle: (slug: string) => void; label?: string }) {
  return (
    <div className="flex flex-wrap gap-3" role="group" aria-label={label}>
      {tabletops.map((tabletop) => (
        <button
          key={tabletop.slug}
          type="button"
          className="finish-dot"
          style={{ "--swatch": tabletop.color } as CSSProperties}
          aria-label={tabletop.name}
          title={tabletop.name}
          aria-pressed={value.includes(tabletop.slug)}
          onClick={() => onToggle(tabletop.slug)}
        />
      ))}
    </div>
  );
}

export function WidthPicker({ name, value, onChange }: { name: string; value: string; onChange: (width: string) => void }) {
  return (
    <div className="segmented" role="radiogroup" aria-label="Width">
      {WIDTHS.map((width) => (
        <label key={width} className="choice segment">
          <input type="radio" name={name} value={width} checked={width === value} onChange={() => onChange(width)} />
          <span className="choice-face segment-face">{width === value ? `${width} cm` : width}</span>
        </label>
      ))}
    </div>
  );
}

/** The product gallery's photo picker, with the tile that opens the 3D view. */
export function GalleryThumbs({ photos, value, onSelect, viewer }: { photos: { src: string; label: string }[]; value: number; onSelect: (index: number) => void; viewer: { selected: boolean; disabled: boolean; onOpen: () => void } }) {
  return (
    <div className="gallery-thumbs" role="group" aria-label="Photos">
      {photos.map((photo, index) => (
        <button key={photo.src} type="button" className="gallery-thumb" aria-label={photo.label} aria-pressed={index === value} onClick={() => onSelect(index)}>
          <img src={photo.src} alt="" />
        </button>
      ))}
      <button type="button" className="gallery-thumb" disabled={viewer.disabled} aria-pressed={viewer.selected} aria-label={viewer.disabled ? "3D view, not available" : "3D view"} onClick={viewer.onOpen}>
        <Box size={20} strokeWidth={1.75} aria-hidden="true" />
        <span>3D view</span>
      </button>
    </div>
  );
}

export function WidthButtons({ name, options, value, onChange }: { name: string; options: { value: string; label: string; disabled?: boolean }[]; value: string; onChange: (value: string) => void }) {
  return (
    <div className="width-options" role="radiogroup" aria-label="Width">
      {options.map((option) => (
        <label key={option.value} className="choice width-option">
          <input type="radio" name={name} value={option.value} checked={option.value === value} disabled={option.disabled} onChange={() => onChange(option.value)} />
          <span className="choice-face width-face">{option.label}</span>
        </label>
      ))}
    </div>
  );
}

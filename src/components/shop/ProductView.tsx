/* The gallery and buy column. The kit's product store picks the variant and adds it; this draws it. */
import { useEffect, useRef, useState } from "react";
import { Box, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge, Button, IconButton } from "../ui/react/primitives";
import { FinishDots, GalleryThumbs, WidthButtons } from "../ui/react/shop";
import { useProductDetail } from "../../hooks/storefront/useProductDetail";
import { setCartOpen } from "../../wix/storefront/cart-store";
import { imgSrc, imgSrcSet, mediaKey } from "../../wix/media";
import { displayPrice } from "../../wix/storefront/price";
import type { ProductDetail } from "../../wix/storefront/types";
import { track } from "../../scripts/analytics";

interface Props {
  product: ProductDetail;
  /** "Office desk"; "" when the desk is in no space. */
  eyebrow: string;
  lead: string;
  /** The choices the page opens on, by option id. */
  initial: Record<string, string>;
}

const notify = (message: string) => document.dispatchEvent(new CustomEvent("deskora:cart-notice", { detail: message }));
const amount = (price: string) => Number(price.replace(/[^\d.]/g, ""));

export default function ProductView({ product, eyebrow, lead, initial }: Props) {
  const detail = useProductDetail({ initial: product });
  const finishOption = product.options.find((o) => o.isColor);
  const widthOption = product.options.find((o) => !o.isColor);
  // The server renders before the store has a selection.
  const picked = (optionId: string) => detail.optionGroups.find((g) => g.id === optionId)?.choices.find((c) => c.selected)?.choiceId ?? initial[optionId];
  const finish = finishOption?.choices.find((c) => c.choiceId === picked(finishOption.id));
  const width = widthOption?.choices.find((c) => c.choiceId === picked(widthOption.id));

  const photoOf = (imageUrl: string | null | undefined) => (imageUrl ? product.gallery.findIndex((url) => mediaKey(url) === mediaKey(imageUrl)) : -1);
  const finishOf = (url: string) => finishOption?.choices.find((c) => c.imageUrl && mediaKey(c.imageUrl) === mediaKey(url));
  const [photo, setPhoto] = useState(() => Math.max(0, photoOf(finishOption?.choices.find((c) => c.choiceId === initial[finishOption.id])?.imageUrl)));
  const [mounted, setMounted] = useState(false);

  const viewed = useRef(false);
  useEffect(() => {
    for (const [optionId, choiceId] of Object.entries(initial)) detail.selectOption(optionId, choiceId);
    setMounted(true);
    if (viewed.current) return;
    viewed.current = true;
    const shown = product.variants.find((v) => Object.entries(initial).every(([o, c]) => v.choiceIds[o] === c)) ?? product.variants[0];
    track("product_viewed", { product_id: product.id, product_slug: product.slug, price: shown?.priceAmount ?? 0, currency: "USD", on_sale: !!shown?.compareAtPrice });
  }, []);

  const pickFinish = (choiceId: string) => {
    detail.selectOption(finishOption!.id, choiceId);
    const index = photoOf(finishOption!.choices.find((c) => c.choiceId === choiceId)?.imageUrl);
    if (index >= 0) setPhoto(index);
  };
  // A finish's photo picks that finish too, so the picture and the cart agree.
  const pickPhoto = (index: number) => {
    const next = (index + product.gallery.length) % product.gallery.length;
    setPhoto(next);
    const choice = finishOf(product.gallery[next]);
    if (choice) detail.selectOption(finishOption!.id, choice.choiceId);
  };
  const alt = (url: string) => {
    const name = finishOf(url)?.name;
    return name ? `${product.name} in ${name}` : product.name;
  };

  async function add() {
    try {
      await detail.add();
    } catch (error) {
      console.error("add to cart failed", error);
      notify(`${product.name} couldn't be added. Try again.`);
      return;
    }
    // The kit's drawer flag: nothing here renders a drawer.
    setCartOpen(false);
    track("product_added_to_cart", { product_id: product.id, product_slug: product.slug, list: "product", position: 1, quantity: 1, finish: finish?.name ?? "", width: width?.name ?? "" });
    notify(`Added: ${[product.name, finish?.name, width?.name].filter(Boolean).join(", ")}`);
  }

  const price = displayPrice(detail.price);
  const was = detail.compareAtPrice ? displayPrice(detail.compareAtPrice) : "";
  const off = was ? Math.round((1 - amount(price) / amount(was)) * 100) : 0;
  const main = product.gallery[photo];

  return (
    <div className="pdp-top">
      <div className="gallery-main">
        {main && <img src={imgSrc(main, 1200, 1200)} srcSet={imgSrcSet(main, [480, 800, 1200, 1600])} sizes="(min-width: 64rem) 55vw, 100vw" alt={alt(main)} {...{ fetchpriority: "high" }} />}
        {product.gallery.length > 1 && (
          <>
            <IconButton label="Previous photo" variant="surface" className="gallery-arrow left-4" onClick={() => pickPhoto(photo - 1)}><ChevronLeft size={20} strokeWidth={1.75} /></IconButton>
            <IconButton label="Next photo" variant="surface" className="gallery-arrow right-4" onClick={() => pickPhoto(photo + 1)}><ChevronRight size={20} strokeWidth={1.75} /></IconButton>
          </>
        )}
        <Button variant="outline" className="gallery-3d btn-lg" disabled><Box size={20} strokeWidth={1.75} aria-hidden="true" />3D view</Button>
      </div>

      <GalleryThumbs photos={product.gallery.map((url) => ({ src: imgSrc(url, 200, 200), label: alt(url) }))} value={photo} onSelect={pickPhoto} />

      <div className="pdp-buy">
        {eyebrow && <p className="pdp-eyebrow">{eyebrow}</p>}
        <h1 className="pdp-name">{product.name}</h1>
        <p className="flex flex-wrap items-center gap-3">
          {price ? <span className="pdp-price">{price}</span> : <span className="price-missing">Price unavailable</span>}
          {was && <s className="pdp-was"><span className="sr-only">Was </span>{was}</s>}
          {off > 0 && <Badge tone="sale">{off}% off</Badge>}
        </p>
        {lead && <p className="pdp-lead" dangerouslySetInnerHTML={{ __html: lead }} />}
        {finishOption && (
          <>
            <p className="pdp-label">Finish: {finish?.name}</p>
            <div className="py-1">
              <FinishDots label="Finish" tabletops={finishOption.choices.map((c) => ({ slug: c.choiceId, name: c.name, color: c.colorCode }))} value={finish ? [finish.choiceId] : []} onToggle={pickFinish} />
            </div>
          </>
        )}
        {widthOption && (
          <>
            <p className="pdp-label">{widthOption.name}</p>
            <WidthButtons name="width" options={widthOption.choices.map((c) => ({ value: c.choiceId, label: c.name }))} value={width?.choiceId ?? ""} onChange={(choiceId) => detail.selectOption(widthOption.id, choiceId)} />
            <p className="pdp-note">The 3D view will show the 120 cm desk.</p>
          </>
        )}
        <Button className="btn-lg w-full" disabled={mounted && !detail.canAdd} aria-busy={detail.adding} onClick={add}>
          {detail.adding ? "Adding…" : "Add to cart"}
        </Button>
        {mounted && detail.blockedReason && <p className="pdp-note" role="status">{detail.blockedReason}</p>}
        <Button variant="outline" className="btn-lg w-full" disabled>Customize colors in 3D</Button>
      </div>
    </div>
  );
}

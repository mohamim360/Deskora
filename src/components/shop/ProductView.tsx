/* The gallery and buy column. The kit's product store picks the variant and adds it; this draws it. */
import { Component, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Box, ChevronLeft, ChevronRight, Image } from "lucide-react";
import { Badge, Button, IconButton } from "../ui/react/primitives";
import { FinishDots, GalleryThumbs, WidthButtons } from "../ui/react/shop";
import { useProductDetail } from "../../hooks/storefront/useProductDetail";
import { setCartOpen } from "../../wix/storefront/cart-store";
import { imgSrc, imgSrcSet, mediaKey } from "../../wix/media";
import { displayPrice } from "../../wix/storefront/price";
import type { ProductDetail } from "../../wix/storefront/types";
import { reportError, track } from "../../scripts/analytics";
import type { DeskModel } from "../../wix/storefront/product";
import type { DeskViewerProps } from "./DeskViewer";

interface Props {
  product: ProductDetail;
  /** "Office desk"; "" when the desk is in no space. */
  eyebrow: string;
  lead: string;
  /** The choices the page opens on, by option id. */
  initial: Record<string, string>;
  model: DeskModel | null;
}

// three.js stays out of the server build, and out of the page until a shopper asks for 3D.
const loadViewer = import.meta.env.SSR ? null : () => import("./DeskViewer");
const LOAD_LIMIT = 20_000;

type Failure = "no_webgl" | "load" | "render" | "context_lost" | "timeout";

class ViewerBoundary extends Component<{ onError: (error: Error) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** three.js needs WebGL 2. The test context is given back at once. */
function hasWebGL() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!context;
  } catch {
    return false;
  }
}

const notify = (message: string) => document.dispatchEvent(new CustomEvent("deskora:cart-notice", { detail: message }));
const amount = (price: string) => Number(price.replace(/[^\d.]/g, ""));

export default function ProductView({ product, eyebrow, lead, initial, model }: Props) {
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

  const [view, setView] = useState<"photos" | "loading" | "3d">("photos");
  const [Viewer, setViewer] = useState<ComponentType<DeskViewerProps> | null>(null);
  const [turn, setTurn] = useState(0);
  const [failed, setFailed] = useState("");
  const [noWebGL, setNoWebGL] = useState(false);
  // Which opening this is: a download or error that arrives after it was closed is ignored.
  const opening = useRef(0);
  const openedAt = useRef(0);
  const rotated = useRef(false);
  const forget = useRef<((url: string) => void) | null>(null);

  const has3d = !!model?.presets.some((preset) => preset.choiceId === finish?.choiceId);
  const desk = { product_id: product.id, product_slug: product.slug, finish: finish?.name ?? "" };

  function closeViewer() {
    opening.current++;
    setView("photos");
    setViewer(null);
    setTurn(0);
  }

  function fail(reason: Failure, error?: unknown) {
    closeViewer();
    if (model) forget.current?.(model.url);
    setFailed("3D couldn't load. Here are the photos.");
    track("product_3d_failed", { ...desk, reason });
    // No WebGL is the device's limit, not a fault.
    if (reason === "no_webgl") return setNoWebGL(true);
    console.error("3D view failed", reason, error);
    reportError(error ?? new Error(`3D view failed: ${reason}`), { area: "3d", reason, product_slug: product.slug });
  }

  async function openViewer(source: "button" | "thumbnail") {
    if (view !== "photos" || !has3d || noWebGL || !loadViewer) return;
    const current = ++opening.current;
    setFailed("");
    rotated.current = false;
    openedAt.current = performance.now();
    track("product_3d_opened", { ...desk, source });
    if (!hasWebGL()) return fail("no_webgl");
    setView("loading");
    try {
      const module = await loadViewer();
      if (current !== opening.current) return;
      forget.current = module.forgetModel;
      setViewer(() => module.default);
    } catch (error) {
      if (current === opening.current) fail("load", error);
    }
  }

  const ready = () => {
    setView("3d");
    track("product_3d_loaded", { ...desk, load_ms: Math.round(performance.now() - openedAt.current) });
  };
  const turned = (method: "drag" | "arrows") => {
    if (rotated.current) return;
    rotated.current = true;
    track("product_3d_rotated", { ...desk, method });
  };
  const turnBy = (steps: number) => {
    setTurn((value) => value + steps);
    turned("arrows");
  };

  useEffect(() => {
    if (view !== "loading") return;
    const timer = setTimeout(() => fail("timeout"), LOAD_LIMIT);
    return () => clearTimeout(timer);
  }, [view]);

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
    closeViewer();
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
        {Viewer && model && finish && (
          <div className="desk-viewer" data-ready={view === "3d" || undefined}>
            <ViewerBoundary onError={(error) => fail(/could not load/i.test(error.message) ? "load" : "render", error)}>
              <Viewer model={model} choiceId={finish.choiceId} turn={turn} label={`${product.name} in ${finish.name}, 3D view`} onReady={ready} onContextLost={() => fail("context_lost")} onDragTurn={() => turned("drag")} />
            </ViewerBoundary>
          </div>
        )}
        {view === "3d" && <p className="gallery-note">Shown at 120 cm</p>}
        <p className="gallery-note" role="status">{view === "photos" && failed}</p>
        {(product.gallery.length > 1 || view === "3d") && (
          <>
            <IconButton label={view === "3d" ? "Turn left" : "Previous photo"} variant="surface" className="gallery-arrow left-4" onClick={() => (view === "3d" ? turnBy(-1) : pickPhoto(photo - 1))}><ChevronLeft size={20} strokeWidth={1.75} /></IconButton>
            <IconButton label={view === "3d" ? "Turn right" : "Next photo"} variant="surface" className="gallery-arrow right-4" onClick={() => (view === "3d" ? turnBy(1) : pickPhoto(photo + 1))}><ChevronRight size={20} strokeWidth={1.75} /></IconButton>
          </>
        )}
        {view === "3d" ? (
          <Button variant="outline" className="gallery-3d btn-lg" onClick={closeViewer}><Image size={20} strokeWidth={1.75} aria-hidden="true" />Photos</Button>
        ) : (
          <Button variant="outline" className="gallery-3d btn-lg" disabled={!mounted || !has3d || noWebGL || view === "loading"} aria-busy={view === "loading"} onClick={() => openViewer("button")}>
            <Box size={20} strokeWidth={1.75} aria-hidden="true" />{view === "loading" ? "Loading 3D…" : "3D view"}
          </Button>
        )}
      </div>

      <GalleryThumbs photos={product.gallery.map((url) => ({ src: imgSrc(url, 200, 200), label: alt(url) }))} value={view === "photos" ? photo : -1} onSelect={pickPhoto} viewer={{ selected: view !== "photos", disabled: !mounted || !has3d || noWebGL, onOpen: () => openViewer("thumbnail") }} />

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
            <p className="pdp-note">The 3D view shows the 120 cm desk.</p>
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

/* Placeholder store data in the kit's DTO shapes, until the home page is wired to Wix. */
import type { Category, ProductSummary } from "../wix/storefront/types";
import study from "../assets/home/study.jpg";
import gaming from "../assets/home/gaming.jpg";
import office from "../assets/home/office.jpg";
import kids from "../assets/home/kids.jpg";
import trestle from "../assets/home/trestle.jpg";
import cove from "../assets/home/cove.jpg";

function product(slug: string, name: string, price: string, imageUrl: string, extra: Partial<ProductSummary> = {}): ProductSummary {
  const ribbons = extra.ribbons ?? [];
  return {
    id: `mock-${slug}`,
    slug,
    name,
    price,
    maxPrice: price,
    fromPrice: false,
    compareAtPrice: null,
    discountNames: [],
    pricePerUnit: null,
    ribbon: ribbons[0] ?? null,
    ribbons,
    minPriceVariantId: null,
    availability: "IN_STOCK",
    preorder: false,
    hasSubscriptions: false,
    imageUrl,
    hoverImageUrl: "",
    optionsSummary: "",
    swatches: [],
    quickAddable: false,
    ...extra,
  };
}

const atlas = product("atlas-study-desk", "Atlas study desk", "$229", study.src, { ribbons: ["New"] });
const arcade = product("arcade-gaming-desk", "Arcade gaming desk", "$289", gaming.src);
const ledger = product("ledger-office-desk", "Ledger office desk", "$210", office.src, { compareAtPrice: "$250", ribbons: ["16% off"] });
const sprout = product("sprout-kids-desk", "Sprout kids desk", "$129", kids.src);
const coveDesk = product("cove-writing-desk", "Cove writing desk", "$189", cove.src);
const trestleDesk = product("trestle-study-desk", "Trestle study desk", "$199", trestle.src);

export const newArrivals: ProductSummary[] = [atlas, arcade, ledger];
export const popular: ProductSummary[] = [sprout, coveDesk, trestleDesk, arcade];

function category(slug: string, name: string, imageUrl: string, index: number): Category {
  return { id: `mock-${slug}`, slug, name, description: "", imageUrl, parentId: null, index, productCount: null, breadcrumbs: [] };
}

export const categories: Category[] = [
  category("study", "Study", study.src, 0),
  category("gaming", "Gaming", gaming.src, 1),
  category("office", "Office", office.src, 2),
  category("kids", "Kids", kids.src, 3),
];

export const heroSlides = [
  { badge: "New release", title: ["Make room", "to focus"], text: `Meet the Trestle study desk, from ${trestleDesk.price}.`, imageUrl: trestle.src, alt: "Trestle study desk with a chair and lamp" },
  { badge: "Gaming", title: ["Set up", "to play"], text: `Meet the Arcade gaming desk, from ${arcade.price}.`, imageUrl: gaming.src, alt: "Arcade gaming desk with a curved monitor" },
  { badge: "Office", title: ["Work with", "less clutter"], text: `Meet the Ledger office desk, from ${ledger.price}.`, imageUrl: office.src, alt: "Ledger office desk with a wooden chair" },
  { badge: "Kids", title: ["A desk of", "their own"], text: `Meet the Sprout kids desk, from ${sprout.price}.`, imageUrl: kids.src, alt: "Sprout kids desk with storage boxes" },
];

export const promoImage = { url: cove.src, alt: "Black writing desk under framed prints" };

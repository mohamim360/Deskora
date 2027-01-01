/* Placeholder store data in the kit's DTO shapes, for /design-system. */
import type { Category, ProductSummary } from "../wix/storefront/types";
import study from "../assets/home/study.jpg";
import gaming from "../assets/home/gaming.jpg";
import office from "../assets/home/office.jpg";
import kids from "../assets/home/kids.jpg";
import trestle from "../assets/home/trestle.jpg";
import cove from "../assets/home/cove.jpg";

/** Named fields, so a forgotten one can't shift another into its place. */
type MockProduct = Pick<ProductSummary, "slug" | "name" | "price" | "imageUrl"> & Partial<ProductSummary>;

function product({ slug, name, price, imageUrl, ...extra }: MockProduct): ProductSummary {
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
    finishPhotos: [],
    hoverImageUrl: "",
    optionsSummary: "",
    swatches: [],
    quickAddable: false,
    ...extra,
  };
}

const atlas = product({ slug: "atlas-study-desk", name: "Atlas study desk", price: "$229", imageUrl: study.src, ribbons: ["New"] });
const arcade = product({ slug: "arcade-gaming-desk", name: "Arcade gaming desk", price: "$289", imageUrl: gaming.src });
const ledger = product({ slug: "ledger-office-desk", name: "Ledger office desk", price: "$210", imageUrl: office.src, compareAtPrice: "$250", ribbons: ["16% off"] });
const sprout = product({ slug: "sprout-kids-desk", name: "Sprout kids desk", price: "$129", imageUrl: kids.src });
const coveDesk = product({ slug: "cove-writing-desk", name: "Cove writing desk", price: "$189", imageUrl: cove.src });
const trestleDesk = product({ slug: "trestle-study-desk", name: "Trestle study desk", price: "$199", imageUrl: trestle.src });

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

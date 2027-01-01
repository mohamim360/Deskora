/* Hero art. Page photos and copy live here; desk names and prices come from the store. */
import gaming from "../assets/home/gaming.jpg";
import kids from "../assets/home/kids.jpg";
import office from "../assets/home/office.jpg";
import trestle from "../assets/home/trestle.jpg";

export const heroArt = [
  { id: "hero_study", slug: "trestle-study-desk", name: "Trestle study desk", badge: "New release", title: ["Make room", "to focus"], imageUrl: trestle.src, alt: "Trestle study desk with a chair and lamp" },
  { id: "hero_gaming", slug: "arcade-gaming-desk", name: "Arcade gaming desk", badge: "Gaming", title: ["Set up", "to play"], imageUrl: gaming.src, alt: "Arcade gaming desk with a curved monitor" },
  { id: "hero_office", slug: "ledger-office-desk", name: "Ledger office desk", badge: "Office", title: ["Work with", "less clutter"], imageUrl: office.src, alt: "Ledger office desk with a wooden chair" },
  { id: "hero_kids", slug: "sprout-kids-desk", name: "Sprout kids desk", badge: "Kids", title: ["A desk of", "their own"], imageUrl: kids.src, alt: "Sprout kids desk with storage boxes" },
];

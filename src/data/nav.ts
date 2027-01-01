/** Header links. Pages that don't exist yet point home. */
export const headerLinks = [
  { label: "Study", href: "/explore?space=study" },
  { label: "Gaming", href: "/explore?space=gaming" },
  { label: "Office", href: "/explore?space=office" },
  { label: "Kids", href: "/explore?space=kids" },
  { label: "Customize", href: "/", accent: true },
];

const unbuilt = (label: string) => ({ label, href: "/" });

export const footerColumns = [
  { title: "Shop", links: headerLinks.map(({ label, href }) => ({ label, href })) },
  { title: "Support", links: ["Help center", "Shipping", "Returns", "Order status"].map(unbuilt) },
  { title: "Company", links: ["About", "Careers", "News"].map(unbuilt) },
];

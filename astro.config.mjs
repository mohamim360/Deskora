// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import wix from "@wix/astro";
import wixPages from "@wix/astro-pages";

import react from "@astrojs/react";
import wixHostingAdapter from "@wix/astro-wix-hosting-adapter";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  integrations: [wix(), wixPages(), react()],
  security: { checkOrigin: false },
  adapter: wixHostingAdapter(),
  vite: {
    plugins: [tailwindcss()],
    // Loaded on the first cart action: pre-bundled so the dev server doesn't reload the page then.
    optimizeDeps: { include: ["@wix/categories", "@wix/ecom", "@wix/redirects", "@wix/stores", "three", "@react-three/fiber", "@react-three/drei"] },
  },

  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Bricolage Grotesque",
      cssVariable: "--font-bricolage",
      weights: [700],
      styles: ["normal"],
      subsets: ["latin"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Instrument Sans",
      cssVariable: "--font-instrument",
      weights: [400, 600, 700],
      styles: ["normal"],
      subsets: ["latin"],
    },
  ],

  image: {
    domains: ["static.wixstatic.com"],
  },

  output: "server",
});

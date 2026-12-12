import mdx from "@astrojs/mdx";
import prefetch from "@astrojs/prefetch";
import sitemap from "@astrojs/sitemap";
import solidJs from "@astrojs/solid-js";
import tailwindcss from "@tailwindcss/vite";
import type { AstroUserConfig } from "astro";
import { defineConfig } from "astro/config";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeSlug from "rehype-slug";
import astroLlmsTxt from "./src/integrations/llms-txt";
import { remarkReadingTime } from "./src/utils/getReadingTime";
import { withZephyr } from "zephyr-astro-integration";

const config: AstroUserConfig = {
  site: "https://nstlopez.com",
  output: "static",
  markdown: {
    remarkPlugins: [remarkReadingTime],
    rehypePlugins: [
      rehypeSlug,
      // @ts-ignore
      [rehypeAutolinkHeadings, { behavior: "append" }],
    ],
    shikiConfig: {
      themes: {
        light: "github-light",
        dark: "vitesse-dark",
      },
    },
  },
  integrations: [
    sitemap({ filter: (page) => new URL(page).pathname !== "/projects/" }),
    prefetch(),
    mdx(),
    solidJs(),
    astroLlmsTxt(),
    process.env.ZE ? withZephyr() : undefined,
  ],
  vite: {
    build: {
      // Inline small page styles (including the flow diagram) without also
      // inlining larger scripts, images, or the shared site stylesheet.
      assetsInlineLimit: (path, content) =>
        path.endsWith(".css") ? content.byteLength < 6 * 1024 : undefined,
    },
    plugins: [tailwindcss()],
  },
};

export default defineConfig(config);

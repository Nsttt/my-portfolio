import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { entryPath, getArchive } from "../utils/archive";

type SitemapEntry = {
  path: string;
  lastmod: string;
  changefreq?: "weekly" | "monthly";
  priority?: string;
};

const xmlEscape = (value: string) =>
  value.replace(
    /[<>&'"]/g,
    (character) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        "'": "&apos;",
        '"': "&quot;",
      })[character] ?? character,
  );

const buildDate = new Date();

const toLastmodDate = (value: Date | string) => {
  const date = value instanceof Date ? value : new Date(value);
  const lastmod = date > buildDate ? buildDate : date;

  return lastmod.toISOString().slice(0, 10);
};

const latestDate = (entries: SitemapEntry[]) =>
  entries.map((entry) => entry.lastmod).sort((a, b) => b.localeCompare(a))[0] ??
  toLastmodDate(buildDate);

const renderURL = (baseURL: URL, entry: SitemapEntry) => {
  const loc = new URL(entry.path, baseURL).href;
  const changefreq = entry.changefreq
    ? `\n    <changefreq>${entry.changefreq}</changefreq>`
    : "";
  const priority = entry.priority
    ? `\n    <priority>${entry.priority}</priority>`
    : "";

  return `  <url>
    <loc>${xmlEscape(loc)}</loc>
    <lastmod>${entry.lastmod}</lastmod>${changefreq}${priority}
  </url>`;
};

export const GET: APIRoute = async ({ site }) => {
  const baseURL = site ?? new URL("https://nstlopez.com");
  const [archive, talks] = await Promise.all([
    getArchive(),
    getCollection("talks"),
  ]);

  const contentEntries: SitemapEntry[] = [...archive, ...talks].map(
    (entry) => ({
      path: `${entryPath(entry)}/`,
      lastmod: toLastmodDate(entry.data.pubDate),
      changefreq: "monthly",
    }),
  );

  const indexLastmod = latestDate(contentEntries);
  const entries: SitemapEntry[] = [
    {
      path: "/",
      lastmod: indexLastmod,
      changefreq: "weekly",
      priority: "1.0",
    },
    {
      path: "/blog/",
      lastmod: indexLastmod,
      changefreq: "weekly",
      priority: "0.8",
    },
    {
      path: "/talks/",
      lastmod: indexLastmod,
      changefreq: "monthly",
      priority: "0.8",
    },
    ...contentEntries,
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((entry) => renderURL(baseURL, entry)).join("\n")}
</urlset>
`;

  return new Response(sitemap, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
};

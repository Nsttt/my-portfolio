import rss, { type RSSOptions } from "@astrojs/rss";
import { getCollection } from "astro:content";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { byNewest, entryPath, getArchive } from "../utils/archive";

const parser = new MarkdownIt();

export async function GET(context: RSSOptions) {
  const [entries, talks] = await Promise.all([
    getArchive(),
    getCollection("talks"),
  ]);
  const combined = [...entries, ...talks].sort(byNewest);

  return rss({
    title: "Néstor's Blog",
    description:
      "Writing, projects, and talks about software architecture, developer tooling, and systems design.",
    site: context.site,
    items: combined.map((item) => ({
      title: item.data.title,
      description: item.data.description,
      pubDate: new Date(item.data.pubDate),
      link: entryPath(item),
      content: item.body
        ? sanitizeHtml(parser.render(item.body))
        : item.data.description,
    })),
  });
}

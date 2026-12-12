import { getCollection, type CollectionEntry } from "astro:content";

export type ArchiveEntry = CollectionEntry<"posts" | "projects">;
type Entry = ArchiveEntry | CollectionEntry<"talks">;

export const byNewest = (a: Entry, b: Entry) =>
  Date.parse(b.data.pubDate) - Date.parse(a.data.pubDate);

// The archive is shared, but published permalinks (and RSS IDs) stay put.
export const entryPath = ({ collection, id }: Entry) =>
  `/${collection === "posts" ? "blog" : collection}/${id}`;

export async function getArchive() {
  const [posts, projects] = await Promise.all([
    getCollection("posts", ({ data }) => !data.draft),
    getCollection("projects"),
  ]);
  return [...posts, ...projects].sort(byNewest);
}

import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import type { SearchDocument } from "../utils/agentSearch";
import { byNewest, entryPath, getArchive } from "../utils/archive";

export const GET: APIRoute = async ({ site }) => {
  const [archive, talks] = await Promise.all([
    getArchive(),
    getCollection("talks"),
  ]);
  const documents = [...archive, ...talks]
    .sort(byNewest)
    .map((entry): SearchDocument => {
      const { data, collection } = entry;
      const metadata =
        collection === "talks"
          ? [data.category, data.place, data.lang].join(" · ")
          : collection === "projects"
            ? data.subtitle
            : "Post";
      return {
        title: data.title,
        url: new URL(`${entryPath(entry)}/`, site).href,
        description: data.description,
        tags: data.tags,
        metadata,
      };
    });

  return Response.json(documents);
};

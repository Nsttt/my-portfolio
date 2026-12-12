export const searchPath = "/.well-known/search";
export const searchInstructions =
  "Search published writing, projects and talks by keyword or #tag. Results are returned in Markdown.";

export interface SearchDocument {
  title: string;
  url: string;
  description: string;
  tags: string[];
  metadata: string;
}

export function searchDocuments(documents: SearchDocument[], query: string) {
  const keyword = query.trim().toLowerCase();
  if (!keyword || keyword === "#") return [];
  if (keyword.startsWith("#")) {
    return documents.filter(({ tags }) =>
      tags.some((tag) => tag.toLowerCase() === keyword.slice(1)),
    );
  }

  const terms = keyword.split(/\s+/);
  const score = ({ title, tags, description, metadata }: SearchDocument) => {
    const heading = title.toLowerCase();
    const topics = tags.join(" ").toLowerCase();
    const details = (description + " " + metadata).toLowerCase();
    let points = 0;
    for (const term of terms) {
      if (heading.includes(term)) points += 4;
      else if (topics.includes(term)) points += 2;
      else if (details.includes(term)) points += 1;
      else return 0;
    }
    return points;
  };

  // Stable sort preserves newest-first order for ties.
  return documents
    .map((doc) => ({ doc, points: score(doc) }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points)
    .map(({ doc }) => doc);
}

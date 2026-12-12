import {
  searchDocuments,
  searchInstructions,
  searchPath,
  type SearchDocument,
} from "./utils/agentSearch";

const DISCOVERY_LINKS = [
  '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
  '</.well-known/openapi.json>; rel="service-desc"; type="application/openapi+json"',
  '</llms.txt>; rel="service-doc"; type="text/markdown"',
  '</.well-known/agent-skills/index.json>; rel="describedby"; type="application/json"',
].join(", ");

const HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};

const wantsMarkdown = (request: Request) =>
  request.headers
    .get("accept")
    ?.split(",")
    .some((value) => value.trim().toLowerCase().startsWith("text/markdown")) ??
  false;

const isHTML = (response: Response) =>
  response.headers.get("content-type")?.includes("text/html") ?? false;

const contentTypeForPath = (pathname: string) => {
  if (pathname === "/.well-known/api-catalog") {
    return "application/linkset+json; charset=utf-8";
  }

  if (pathname.endsWith("/SKILL.md")) {
    return "text/markdown; charset=utf-8";
  }

  return undefined;
};

const decodeEntities = (value: string) =>
  value.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (entity, code) => {
    const normalized = String(code).toLowerCase();

    if (normalized.startsWith("#x")) {
      return String.fromCodePoint(Number.parseInt(normalized.slice(2), 16));
    }

    if (normalized.startsWith("#")) {
      return String.fromCodePoint(Number.parseInt(normalized.slice(1), 10));
    }

    return HTML_ENTITIES[normalized] ?? entity;
  });

const stripTags = (html: string) =>
  decodeEntities(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());

const absolutizeURL = (href: string, baseURL: URL) => {
  try {
    return new URL(href, baseURL).href;
  } catch {
    return href;
  }
};

const inlineMarkdown = (html: string, baseURL: URL) =>
  stripTags(
    html
      .replace(
        /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
        (_, href: string, label: string) => {
          const text = stripTags(label);
          return text ? `[${text}](${absolutizeURL(href, baseURL)})` : "";
        },
      )
      .replace(
        /<img\b[^>]*alt=["']([^"']*)["'][^>]*>/gi,
        (_, alt: string) => (alt ? ` ${alt} ` : " "),
      ),
  );

const extractTitle = (html: string) =>
  stripTags(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");

const extractDescription = (html: string) =>
  decodeEntities(
    html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i)?.[1] ??
      "",
  );

const htmlToMarkdown = (html: string, requestURL: URL) => {
  const title = extractTitle(html);
  const description = extractDescription(html);
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? html;
  const withoutNoise = main
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  const markdown = withoutNoise
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level: string, body: string) => {
      return `\n\n${"#".repeat(Number(level))} ${inlineMarkdown(body, requestURL)}\n\n`;
    })
    .replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (_, body: string) => {
      return `\n\n${inlineMarkdown(body, requestURL)}\n\n`;
    })
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, body: string) => {
      return `\n- ${inlineMarkdown(body, requestURL)}`;
    })
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(section|article|div|ul|ol|nav|header|footer)>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return [
    "---",
    `title: ${JSON.stringify(title || "Nestor Lopez")}`,
    `url: ${JSON.stringify(requestURL.href)}`,
    "agent:",
    `  instructions: ${JSON.stringify(searchInstructions)}`,
    `  endpoint: "${requestURL.origin}${searchPath}?q={query}"`,
    '  method: "GET"',
    description ? `description: ${JSON.stringify(description)}` : undefined,
    "---",
    "",
    markdown,
    "",
  ]
    .filter((line): line is string => line !== undefined)
    .join("\n");
};

const withDiscoveryHeaders = (request: Request, response: Response) => {
  const headers = new Headers(response.headers);
  const contentType = contentTypeForPath(new URL(request.url).pathname);

  headers.set("Link", DISCOVERY_LINKS);
  headers.set("Content-Signal", "ai-train=no, search=yes, ai-input=yes");
  if (isHTML(response)) headers.append("Vary", "Accept");
  if (contentType) {
    headers.set("Content-Type", contentType);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

const markdownResponse = async (request: Request, response: Response) => {
  const requestURL = new URL(request.url);
  const markdown = htmlToMarkdown(await response.text(), requestURL);
  const headers = new Headers(response.headers);

  headers.set("Content-Type", "text/markdown; charset=utf-8");
  headers.append("Vary", "Accept");
  headers.set("Link", DISCOVERY_LINKS);
  headers.set("Content-Signal", "ai-train=no, search=yes, ai-input=yes");
  headers.set("X-Markdown-Tokens", String(markdown.split(/\s+/).filter(Boolean).length));
  headers.delete("Content-Length");

  return new Response(markdown, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

// Keep the index out of the browser bundle. Only search requests read it.
async function search(request: Request, env: Env) {
  const url = new URL(request.url);
  if (request.method !== "GET") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "GET" },
    });
  }
  const query = url.searchParams.get("q")?.trim();
  if (!query || query.length > 120 || /[\r\n]/.test(query)) {
    return new Response("Use ?q= with 1–120 characters on one line.", {
      status: 400,
    });
  }

  const index = await env.ASSETS.fetch(new URL("/search-index.json", url));
  if (
    !index.ok ||
    !index.headers.get("content-type")?.includes("application/json")
  ) {
    return new Response("Search index unavailable", {
      status: 503,
      headers: { "Retry-After": "60" },
    });
  }

  const documents = (await index.json()) as SearchDocument[];
  const matches = searchDocuments(documents, query);
  const lines = matches.map(
    ({ title, url, description }) => `- [${title}](${url}): ${description}`,
  );
  // Keep the caller's text literal, not a Markdown link or inline HTML.
  const label = JSON.stringify(query).replace(/[<>[\]\\`*_]/g, "\\$&");
  const heading = `# Search results for: ${label}`;
  return new Response(
    `${heading}\n\n${lines.join("\n") || "No results found."}\n`,
    {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname === searchPath) {
      return withDiscoveryHeaders(request, await search(request, env));
    }
    const response = await env.ASSETS.fetch(request);

    if (wantsMarkdown(request) && isHTML(response)) {
      return markdownResponse(request, response);
    }

    return withDiscoveryHeaders(request, response);
  },
};

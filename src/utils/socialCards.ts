import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { getCollection } from "astro:content";
import satori, { type Font } from "satori";
import sharp from "sharp";
import { entryPath, getArchive } from "./archive";

export const cardSize = { width: 1200, height: 630 };
const fonts: Font[] = [
  {
    name: "Barlow",
    weight: 700,
    data: readFileSync("public/fonts/barlow-condensed-700.woff2"),
  },
  {
    name: "Mono",
    weight: 400,
    data: readFileSync("public/fonts/share-tech-mono.woff2"),
  },
];
const illustrations = import.meta.glob<string>("../assets/social/*.svg", {
  query: "?raw",
  import: "default",
  eager: true,
});

type Design = { label: string; headline: string; illustration: string };
const accent = "#f08724";
const paper = "#f4e8dc";
const headlineWidth = 628;
const background =
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <pattern id="grid" width="38" height="38" patternUnits="userSpaceOnUse">
      <path d="M38 0H0V38" stroke="${accent}" stroke-opacity=".18" fill="none"/>
    </pattern>
    <pattern id="stripes" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
      <path d="M0 0V18" stroke="${accent}" stroke-width="16"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="#161411"/>
  <rect x="706" y="112" width="440" height="390" fill="url(#grid)"/>
  <rect x="940" y="53" width="200" height="28" fill="url(#stripes)"/>
  <path d="M60 525H1140" stroke="#8d7a65" stroke-width="2"/>
</svg>`);

function box(style: Record<string, string | number>, children: unknown) {
  return {
    type: "div",
    props: { style: { display: "flex", ...style }, children },
  };
}

async function renderText({ label, headline }: Design) {
  // Fit the measured lines, including wrapped talk titles, without truncating them.
  for (const fontSize of [124, 112, 98, 86, 74, 64, 56, 48]) {
    const lines = headline
      .split("\n")
      .map((line, index) =>
        box({ color: index ? accent : paper, textWrap: "balance" }, line),
      );
    const title = box(
      {
        flexDirection: "column",
        fontFamily: "Barlow",
        fontWeight: 700,
        fontSize,
        lineHeight: 1,
        letterSpacing: -1,
        width: headlineWidth,
        flexShrink: 0,
        alignItems: "flex-start",
        marginBottom: 18,
      },
      lines,
    );
    const card = box(
      {
        ...cardSize,
        boxSizing: "border-box",
        padding: "47px 60px 44px",
        flexDirection: "column",
        justifyContent: "space-between",
        color: paper,
        fontFamily: "Mono",
        fontSize: 32,
      },
      [
        box(
          { color: accent, letterSpacing: 2, textTransform: "uppercase" },
          label,
        ),
        title,
        box({ justifyContent: "space-between" }, [
          box({}, "NÉSTOR LÓPEZ"),
          box({}, "nstlopez.com"),
        ]),
      ],
    );
    let fits = true;
    const svg = await satori(card, {
      ...cardSize,
      fonts,
      onNodeDetected(node) {
        if (node.props.style?.fontFamily === "Barlow" && node.height > 370)
          fits = false;
        if (node.props.style?.textWrap && node.width > headlineWidth)
          fits = false;
      },
    });
    if (fits) return Buffer.from(svg);
  }
  throw new Error(`Shorten the social card headline for "${headline}"`);
}

async function renderCard(design: Design) {
  const art = illustrations[`../assets/social/${design.illustration}.svg`];
  if (!art)
    throw new Error(`Unknown social card illustration: ${design.illustration}`);
  const png = await sharp(background)
    .composite([
      { input: Buffer.from(art), left: 716, top: 132 },
      { input: await renderText(design) },
    ])
    .png()
    .toBuffer();
  const hash = createHash("sha256").update(png).digest("hex").slice(0, 16);
  const headline = design.headline.replace(/\s+/g, " ");
  const alt =
    headline === "Néstor López"
      ? `${headline} · ${design.label}`
      : `${design.label} · ${headline} · Néstor López`;
  return { png, hash, alt };
}

const indexes: Record<string, Design> = {
  "/": {
    label: "Software engineer",
    headline: "Néstor\nLópez",
    illustration: "home",
  },
  "/blog": {
    label: "Archive",
    headline: "Writing and\nprojects",
    illustration: "writing",
  },
  "/talks": {
    label: "Speaking",
    headline: "Talks and\nworkshops",
    illustration: "talk",
  },
};

// Cache by content so edits made in the dev server can get a new image.
const rendered = new Map<string, ReturnType<typeof renderCard>>();

async function buildCards() {
  const [archive, talks] = await Promise.all([
    getArchive(),
    getCollection("talks"),
  ]);
  const designs = { ...indexes };
  for (const entry of [...archive, ...talks]) {
    const { title, pubDate, socialCard } = entry.data;
    const kind = { posts: "Writing", talks: "Talk", projects: "Project" }[
      entry.collection
    ];
    designs[entryPath(entry)] = {
      label:
        socialCard?.label ?? `${kind} / ${new Date(pubDate).getUTCFullYear()}`,
      headline: socialCard?.headline ?? title,
      illustration: socialCard?.illustration ?? kind.toLowerCase(),
    };
  }
  const cards = new Map<string, Awaited<ReturnType<typeof renderCard>>>();
  for (const [path, design] of Object.entries(designs)) {
    const key = JSON.stringify(design);
    const card = rendered.get(key) ?? renderCard(design);
    rendered.set(key, card);
    cards.set(path, await card);
  }
  return cards;
}

// Static pages and the PNG endpoint can share a single collection traversal.
let built: ReturnType<typeof buildCards> | undefined;
export function getSocialCards() {
  if (import.meta.env.DEV) return buildCards();
  return (built ??= buildCards());
}

import type { APIRoute } from "astro";
import { getSocialCards } from "../../utils/socialCards";

export async function getStaticPaths() {
  const cards = new Map<string, Buffer>();
  for (const { hash, png } of (await getSocialCards()).values()) {
    cards.set(hash, png);
  }
  return [...cards].map(([hash, png]) => ({
    params: { hash },
    props: { png },
  }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(new Uint8Array(props.png), {
    headers: { "Content-Type": "image/png" },
  });

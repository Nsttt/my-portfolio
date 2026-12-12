import type { APIRoute } from "astro";
import sharp from "sharp";

// Generate the mobile version at build time from the original public portrait.
export const GET: APIRoute = async () => {
  const image = await sharp("public/images/profile-print.webp")
    .resize({ width: 460 })
    .webp({ quality: 82 })
    .toBuffer();

  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp" },
  });
};

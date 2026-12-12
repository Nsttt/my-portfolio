<h1 align="center">Personal Blog</h1>
<p align="center"><a href="https://nstlopez.com">Check it out !</a></p>
<div align="center">

[![Contributions](https://img.shields.io/badge/contributions-welcome-blue?style=for-the-badge)](https://github.com/nsttt/my-portfolio/compare/) [![Issues](https://img.shields.io/github/issues/nsttt/my-portfolio?style=for-the-badge)](https://github.com/Nsttt/my-portfolio/issues) [![License](https://img.shields.io/github/license/nsttt/my-portfolio?style=for-the-badge)](https://github.com/Nsttt/my-portfolio/blob/master/LICENSE.txt)

</div>

## Getting Started

Follow the steps below:

### ⏳ Installation

Install all required dependencies with the following command:

> We use `pnpm` as our package manager.

```bash
pnpm install
```

Afterwards you can run the following command to start the development server:

```bash
pnpm dev
```

### Social previews

The build generates 1200 × 630 PNGs for published posts, projects, talks and
index pages. The image URLs change when the pixels change. The original hero
images stay on the page.

To customize a card, override any of these fields in the entry's frontmatter.
An explicit line break switches the remaining headline text to orange.

```yaml
socialCard:
  label: "My Planetary Datacenter II"
  headline: "One homelab.\nTwo regions."
  illustration: regions
```

Use the filename without `.svg` from `src/assets/social/` for the illustration.
New illustrations should be 420 × 360 with a transparent background. Run
`pnpm build` and `node --test tests/*.test.mjs` to check the generated images.

### Deploy

This site builds as static Astro output and deploys to Cloudflare Workers assets.

```bash
pnpm build
pnpm exec wrangler deploy
```

Deploys are run manually with Wrangler.

## Contact

- [@nstlopez](https://x.com/nstlopez) on X.
- By [mail](mailto:nestor@nstlopez.com).

<p align="right">(<a href="#top">back to top</a>)</p>

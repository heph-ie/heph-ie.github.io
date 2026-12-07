# Content, Multi-Product Architecture & Deployment

## Narrative & Editorial Rules

The `heph.ie` landing page communicates a macro thesis for customers and investors without reading like product documentation or a sales brochure:

1. **Grand narrative first**: Open with the structural shift from human-paced compute to autonomous agent-paced compute; let interactive visuals prove how Heph solves it.
2. **Zero redundant micro-copy**: Omit figure numbering (`FIG. 01`), helper instructions (`Click to...`), eyebrow kickers, status HUD bars, and decorative badges.
3. **No trailing periods on titles or short intros**: Headings (`<h1>`, `<h2>`, `<h3>`), short taglines, and single-line descriptions omit trailing periods. Use periods only inside multi-sentence paragraphs.
4. **No third-party product names**: Avoid naming external LLM clients, Kubernetes operators, container runtimes, or package managers in landing page copy or diagrams. Keep the language durable and first-party.
5. **No placeholder sales CTAs**: Omit `Book a demo` or unbacked pricing tiers. Let the product craft, CLI snippet, and GitHub presence (`https://github.com/heph-ie`) invite direct engagement.

## Multi-Product Extensibility

`heph.ie` is structured as a multi-product house anchored by **Hephaestus**. All products rendered in [`src/components/ProductSuite.astro`](../../src/components/ProductSuite.astro) are driven by [`src/data/products.ts`](../../src/data/products.ts):

```ts
export interface ProductEntry {
  id: string;
  name: string;
  tagline: string;
  featured: boolean;
  command?: string;
  repoUrl?: string;
}
```

- Entries with `featured: true` render in the wide flagship showcase with the isometric forge core emblem, optional copyable CLI command, and repository link.
- Additional entries (`featured: false`) render automatically in the extensible multi-column grid below with bespoke minimal geometric motifs.

## GitHub Links & Repository Policy

All GitHub links across [`Navbar.astro`](../../src/components/Navbar.astro), [`Footer.astro`](../../src/components/Footer.astro), and [`products.ts`](../../src/data/products.ts) point canonically to:

```text
https://github.com/heph-ie
```

## Build & Deployment Contract (`main` → `gh-pages`)

- **Framework**: Astro 5 (`output: 'static'`, `site: 'https://heph.ie'`) + Tailwind CSS v4 + `@astrojs/sitemap`.
- **Source Branch**: `main` contains all source code, design specifications, and GitHub Actions workflows.
- **Deployment Branch**: `.github/workflows/deploy.yml` runs `npm ci` and `ASTRO_TELEMETRY_DISABLED=1 npm run build` on pull requests and pushes to `main`. On pushes to `main`, `peaceiris/actions-gh-pages@v4` publishes `./dist` to the `gh-pages` branch with `cname: heph.ie` and `force_orphan: true`.
- **Verification Gate**: Every change must pass `ASTRO_TELEMETRY_DISABLED=1 npm run build` (`astro check` + `astro build`) with `0 errors` and `0 warnings` before pushing.

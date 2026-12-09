# Content, Multi-Product Architecture & Deployment

## Narrative & Editorial Rules

The `heph-ie.github.io` landing page communicates a macro thesis for customers and investors without reading like product documentation or a sales brochure:

1. **Grand narrative first**: Open with the structural shift from human-paced compute to autonomous agent-paced compute; let interactive data visuals prove how Heph solves it.
2. **Zero redundant micro-copy**: Omit figure numbering (`FIG. 01`), helper instructions (`Click to...`), eyebrow kickers, status HUD bars, and decorative badges.
3. **No trailing periods on titles or short intros**: Headings (`<h1>`, `<h2>`, `<h3>`), short taglines, and single-line descriptions omit trailing periods. Use periods only inside multi-sentence paragraphs.
4. **No third-party product names**: Avoid naming external LLM clients, Kubernetes operators, container runtimes, or package managers in landing page copy or diagrams. Keep the language durable and first-party.
5. **No placeholder sales CTAs**: Omit placeholder demo or pricing CTAs. Let the product craft, CLI snippet, and GitHub presence (`https://github.com/heph-ie`) invite direct engagement.

## Page Architecture

The single page is assembled in [`src/pages/index.astro`](../../src/pages/index.astro) as three frameless acts plus supporting chrome:

| Anchor | Component | Role |
| :--- | :--- | :--- |
| `#top` | `HeroCluster.astro` | Hero claim + auto-evolving four-phase compute treemap |
| `#loop` | `ResearchLoop.astro` | Living research flywheel from code to GPU runs to saved models and live API |
| `#suite` | `ProductSuite.astro` | Flagship Hephaestus + 1×4 suite of concrete isometric machines |

`Navbar.astro`, `CommandPalette.astro`, and `Footer.astro` share the same three act links from [`src/data/site.ts`](../../src/data/site.ts). The command palette also exposes compute-evolution replay, `theme:phosphor`, and `motion:reduce`. The footer is a single horizontal row: `heph` mark, `© 2026 Heph`, and `GitHub` + `Contact us`.

## Multi-Product Extensibility

The site is structured as a multi-product house anchored by **Hephaestus**. Everything rendered in [`src/components/ProductSuite.astro`](../../src/components/ProductSuite.astro) is driven by [`src/data/products.ts`](../../src/data/products.ts):

```ts
export interface ProductEntry {
  id: string;
  name: string;
  tagline: string;
  featured: boolean;
  motif: ProductMotif;
  installCommand?: string;
  command?: string;
  repoUrl?: string;
}
```

- Exactly one entry has `featured: true`. Its `installCommand` fills the hero command bar, its `command` is the copyable CLI line for the flagship band, and `repoUrl` renders the repository link.
- Each product's `command` swaps into the System chapter panel when that chapter is active; a product without one (Serving) hides the bar.
- Additional entries (`featured: false`) render automatically in the wide 1×4 hairline grid (`grid-cols-1 md:grid-cols-2 xl:grid-cols-4`). The `motif` key selects a concrete isometric scene: `workbench`, `eval`, `sandboxes`, or `serving`.
- The current registry ships five products: `Hephaestus` (flagship), `Workbench`, `Evaluation`, `Sandboxes`, and `Serving`.
- Product copy stays in human language: no internal development jargon or dirty-tree flags.

## GitHub Links & Repository Policy

All GitHub links across [`Navbar.astro`](../../src/components/Navbar.astro), [`Footer.astro`](../../src/components/Footer.astro), and [`products.ts`](../../src/data/products.ts) point canonically to:

```text
https://github.com/heph-ie
```

The footer pairs `GitHub` with `Contact us`, both resolving to that canonical repository.

## Build & Deployment Contract (`main` → `gh-pages`)

- **Framework**: Astro 5 (`output: 'static'`, `site: 'https://heph-ie.github.io'`) + Tailwind CSS v4 + `@astrojs/sitemap`.
- **Source Branch**: `main` contains all source code, design specifications, and GitHub Actions workflows.
- **Deployment Branch**: `.github/workflows/deploy.yml` runs `npm ci` and `ASTRO_TELEMETRY_DISABLED=1 npm run build` on pull requests and pushes to `main`. On pushes to `main`, the workflow force-publishes `dist/` to the orphan `gh-pages` branch.
- **Domain**: `https://heph-ie.github.io` with no custom `CNAME`.
- **Verification Gate**: Every change must pass `ASTRO_TELEMETRY_DISABLED=1 npm run build` (`astro check` + `astro build`) with `0 errors` and `0 warnings` before pushing.

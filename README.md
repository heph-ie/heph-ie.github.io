# heph.ie

Landing page for **Heph** (`https://heph.ie`), home of **Hephaestus** and the Heph agent-native infrastructure suite.

## Design Specification

This repository follows the [Google Labs DESIGN.md](https://github.com/google-labs-code/design.md) specification:

- [`DESIGN.md`](./DESIGN.md) — Normative design tokens (YAML front matter) and the 8 canonical design system sections
- [`docs/design/tokens.md`](./docs/design/tokens.md) — Color roles, typography scale, spacing, and CSS variable mapping
- [`docs/design/motion-and-diagrams.md`](./docs/design/motion-and-diagrams.md) — Interactive isometric visuals and internalized motion contracts
- [`docs/design/content-and-architecture.md`](./docs/design/content-and-architecture.md) — Narrative voice, multi-product registry, and deployment model

## Local Development

```bash
npm install
npm run dev
```

Typecheck and build static output (`dist/`):

```bash
ASTRO_TELEMETRY_DISABLED=1 npm run build
npm run preview
```

## Multi-Product Structure

Products shown in the **Suite** section are configured in `src/data/products.ts`. Append a new entry to `products` to surface upcoming tools alongside Hephaestus.

## Deployment (`main` → `gh-pages`)

- `main` holds the Astro source code.
- `.github/workflows/deploy.yml` typechecks, builds `dist/`, and publishes static output to the `gh-pages` branch with `CNAME` (`heph.ie`) on every push to `main`.
- In GitHub repository settings: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `gh-pages` / `(root)`**, set custom domain to `heph.ie`, and enable **Enforce HTTPS**.
- DNS records for `heph.ie`:
  - Apex `A` records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
  - `www` `CNAME`: `heph-ie.github.io`

> **Troubleshooting:** if Pages is left on `main`, GitHub's auto-generated
> `pages-build-deployment` workflow runs Jekyll over the Astro source and fails with
> `Invalid YAML front matter in src/pages/*.astro`. Keep the Pages source on `gh-pages`.

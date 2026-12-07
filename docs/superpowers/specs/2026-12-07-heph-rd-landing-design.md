# Heph R&D Landing Page Redesign Spec

Date: 2026-12-07
Repository: `heph-ie/heph-ie.github.io` (`https://heph-ie.github.io`)

## 1. Intent & Why

Heph is a foundational infrastructure team for scientific research and R&D organizations that own GPU compute and need clean multi-tenant scheduling, isolation, and agent-native execution without heavy operational burden.

The previous version of `heph-ie.github.io` relied on abstract floating isometric cubes that looked visually sleek but felt detached from real R&D workflows ("too abstract"). Meanwhile, dense SaaS app mockups (such as fake chat sidebars and email inboxes) do not fit an infrastructure team.

This redesign replaces the abstract geometric scenes with **three concrete, data-driven interactive scientific visualizations** built using mature third-party frontend libraries (`d3-*` + `motion`), while preserving our established `DESIGN.md` visual system and existing respectful positioning (no anti-ops messaging).

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Ground the landing page in recognizable R&D compute workflows: cluster GPU slicing, parallel experiment convergence, and the closed-loop Heph R&D stack.
- Present **Hephaestus** as the flagship built compute platform alongside the four planned suite modules (`Workbench`, `Eval Loop`, `Sandboxes`, `Serving`) configured declaratively in `src/data/products.ts`.
- Keep the existing Hero claim (`The forge for autonomous intelligence` / `Agents write at machine speed, silicon should answer just as fast`).
- Preserve every design contract in `DESIGN.md`: `#09090B` obsidian ground, `#FF5A1F` molten orange accent, `Geist Variable` + `Geist Mono Variable`, sharp `0px` geometry, frameless solo diagrams, zero trailing periods on headings/taglines, zero em-dashes, zero sales CTAs, canonical `https://github.com/heph-ie` links, `theme:phosphor` easter egg, and full `prefers-reduced-motion` support.
- Keep `README.md` ultra-minimal.

### Non-Goals
- No React runtime or heavy SPA framework; stay static Astro 5 with lightweight TypeScript islands/scripts.
- No pricing page, `Book a demo` CTA, fake customer logos, or custom CNAME (remain on `https://heph-ie.github.io`).
- No third-party product/vendor names (`Claude`, `Codex`, `Gemini`, `HAMi`, `JuiceFS`, `Kueue`, `Docker`, `kubectl`, etc.).

### Anti-Goals
- Never antagonize platform or ops teams.
- Never show dense literal SaaS dashboard screenshots or walls of documentation prose.
- Never wrap a single-graphic block in a heavy outer box border or corner brackets.
- Never fabricate arbitrary telemetry numbers (`8.4 GiB`, synthetic latency claims).

## 3. Approaches Considered

| Approach | Libraries | Trade-offs | Decision |
| :--- | :--- | :--- | :--- |
| **1. Data-driven scientific visuals** | `d3-hierarchy`, `d3-scale`, `d3-shape`, `motion` | Crisp SVG tailored 1:1 to `DESIGN.md`; tiny static bundle; native responsive scaling on mobile; no React overhead | **Selected** |
| **2. Interactive node canvas** | `@astrojs/react`, `@xyflow/react`, `motion` | Strong drag/zoom topology, but adds ~90–120 KB gzip runtime and awkward mobile UX | Rejected |
| **3. Chart library dashboard** | `echarts`, `motion` | Fast to wire, but defaults read like a generic BI dashboard rather than bespoke editorial craft | Rejected |

## 4. Page Architecture & Interactive Visuals

### Header (`src/components/Navbar.astro`)
- Single-line borderless bar: `[H] heph` · `Cluster` · `Experiments` · `Loop` · `Suite` · `GitHub ↗` · `/`.

### Act 1 — Hero & Live GPU Cluster Allocation (`src/components/HeroCluster.astro`, `#top`)
- **Copy**: Keeps existing claim verbatim (`The forge for autonomous intelligence` / `Agents write at machine speed, silicon should answer just as fast`).
- **Visual (Frameless D3 Treemap + Motion)**:
  - Uses `d3-hierarchy` (`treemap`, `treemapSquarify`) to compute a live 4-node GPU cluster layout (`32` proportional compute slices) rendered directly on `#09090B` with zero outer box border.
  - Whisper-quiet top-right segmented toggle: `Managed` (default) vs `Unmanaged`.
  - In `Unmanaged`: coarse whole-card locks, fragmented idle blocks, and queued tasks.
  - In `Managed`: clean fractional slices (`TRAIN`, `DEVPOD`, `AGENT`, `IDLE`) with molten `#FF5A1F` active fills and dark powered-down idle tiles; transitions smoothly via `motion` when toggling modes.
  - **Internalized interaction**: Hovering any tile highlights its role and active slice; clicking any idle tile dispatches an active run into it (and auto-cools on idle); clicking an active tile reclaims it.

### Act 2 — Parallel Experiments From a Local Diff (`src/components/ExperimentCurves.astro`, `#experiments`)
- **Heading**: `Parallel experiments from a single local diff`
- **Visual (Frameless D3 Multi-Run Convergence Plot + Motion)**:
  - Uses `d3-scale` (`scaleLinear`) and `d3-shape` (`line`, `curveMonotoneX`) to draw 6 parallel ablation curves on a clean obsidian coordinate grid (steps `0` → `100`).
  - Curves draw smoothly via `motion` (`animate` path length / dashoffset) when scrolled into view (`IntersectionObserver`).
  - **Internalized interaction**: Moving the pointer across the plot moves a crisp vertical crosshair snap line across all runs; hovering or clicking a curve highlights its minimal parameter delta (`lr`, `batch`, `rank`, `seed`, `wd`, `schedule`) and marks the best-performing run promoted to the shared artifact pool (`PROMOTED` in `#FF5A1F`).

### Act 3 — One Compute Core Across the R&D Loop (`src/components/ResearchLoop.astro`, `#loop`)
- **Heading**: `One compute core across the full R&D loop`
- **Visual (Frameless D3 Directed Flow Graph + Motion)**:
  - Uses `d3-shape` (`linkHorizontal`) to generate mathematically aligned cubic Bezier links connecting:
    - Left input: `Local Diff`
    - Center core: `Hephaestus` (molten highlighted hub)
    - Right 4 surfaces: `Workbench`, `Eval Loop`, `Sandboxes`, `Serving`
    - Subtle feedback loop returning `Artifacts` into subsequent runs.
  - **Internalized interaction**: Hovering or clicking any node illuminates its full upstream and downstream lineage paths in `#FF5A1F` with animated flow strokes and crisp inline 2–3 word cues beside each surface.

### Act 4 — The Heph Suite (`src/components/ProductSuite.astro`, `#suite`)
- **Heading**: `Built at Heph`
- Driven declaratively by `src/data/products.ts`:
  - **Flagship (Full-Width)**: `Hephaestus` — *"Isolated GPU runs, workspaces, and pipelines from a local diff"* + minimal geometric forge emblem + copyable `heph run --dirty -- train.py` + `GitHub ↗` (`https://github.com/heph-ie`).
  - **Planned Suite (2×2 Hairline Grid)**:
    1. `Workbench` — *"Shared command surface for teams and agents"*
    2. `Eval Loop` — *"Parallel ablations, benchmarks, and artifact promotion"*
    3. `Sandboxes` — *"Ephemeral environments with strict boundaries"*
    4. `Serving` — *"Versioned model weights to live endpoints"*

### Command Palette & Footer
- `CommandPalette.astro` updates section jump targets (`#top`, `#experiments`, `#loop`, `#suite`), keeping `theme:phosphor` and `motion:reduce`.
- `Footer.astro` keeps the minimal `heph.ie` mark, `Named for the forge, built for autonomous software`, nav links, and `https://github.com/heph-ie`.

## 5. Dependencies & Builder Notes

- **New runtime dependencies**: `d3-hierarchy`, `d3-scale`, `d3-shape`, `motion`
- **New devDependencies**: `@types/d3-hierarchy`, `@types/d3-scale`, `@types/d3-shape`
- **Left to the builder**: Exact SVG viewBox dimensions, responsive curve/treemap geometry for desktop (`1200px`) and mobile (`390px`), `DESIGN.md` / `docs/design/` synchronization, and visual verification screenshots before pushing to `main` (auto-deploying to `gh-pages`).

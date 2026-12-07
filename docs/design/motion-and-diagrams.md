# Motion & Interactive Diagrams Specification

Every visual section on `heph.ie` is a bespoke, frameless interactive illustration built with `d3-hierarchy`, `d3-scale`, `d3-shape`, and `motion`. There is no React runtime: each diagram ships as a small Astro/Vite-typed script island that computes real geometry in responsive pixel space (`viewBox` matches the rendered container width) so labels and hairlines stay crisp at every breakpoint.

All motion honors both `@media (prefers-reduced-motion: reduce)` and the manual `html.reduce-motion` toggle exposed in the `/` command palette.

## 1. GPU Cluster Allocation Treemap (`src/components/HeroCluster.astro`, `#top`)

- **Visual**: A two-level `d3-hierarchy` treemap (`treemap`, `treemapSquarify`) over four GPU nodes, each holding eight compute slices (`32` total). The outer layout proportions the four node regions; the inner layout proportions each node's slices. The diagram renders directly on `#09090B` with zero outer frame.
- **Modes** (`Managed` default / `Unmanaged` segmented toggle):
  - `Managed`: fractional slices labeled `TRAIN`, `DEVPOD`, `AGENT`, and `IDLE`. Molten `#FF5A1F` fills at stepped opacities communicate allocation; dark powered-down tiles carry idle capacity. Internal slice ticks expose the fractional subdivision.
  - `Unmanaged`: coarse whole-card `BLOCKED` locks, monolithic `QUEUED` tasks, and fragmented `IDLE` blocks.
- **Internalized Motion**:
  - `motion` (`animate`) interpolates every rectangle's `x`, `y`, `width`, and `height` between layouts; role fills cross-fade through CSS transitions.
  - Hovering a slice raises a crisp primary hairline outline and updates the quiet role readout (`TRAIN · node 02`).
  - Clicking an idle slice dispatches an active run into it; the run auto-cools back to idle after `6200ms`. Clicking an active slice reclaims it immediately.
  - Keyboard `Enter` / `Space` performs the same dispatch and reclaim actions.
- **Reduced Motion**: Layout swaps instantly with no interpolation; role and label changes remain.

## 2. Parallel Ablation Convergence (`src/components/ExperimentCurves.astro`, `#experiments`)

- **Visual**: Six parallel ablation curves from step `0` to `100`, generated with `d3-scale` (`scaleLinear`) and `d3-shape` (`line` + `curveMonotoneX`) over a subtle obsidian coordinate grid. Curves are directly labeled at their endpoints (`lr`, `batch`, `rank`, `seed`, `wd`, `schedule`) with collision-aware label staggering.
- **Internalized Motion**:
  - Draws smoothly on first scroll into view (`IntersectionObserver`, threshold `0.3`) by animating `strokeDashoffset` from full path length to zero with `motion` (`animate`), staggered per run.
  - Pointer movement snaps a crisp vertical crosshair to `5`-step increments across the full plot and places a dot on every run at that step.
  - Hovering, focusing, or clicking a curve highlights its parameter delta (`lr 3e-4`) and dims the others. Clicking pins the selection; clicking again releases it.
  - The lowest-loss run is marked `PROMOTED` in `#FF5A1F`, representing promotion into the shared artifact pool.
- **Reduced Motion**: Curves appear fully drawn; hover, crosshair, and promotion states remain interactive.

## 3. Directed R&D Loop (`src/components/ResearchLoop.astro`, `#loop`)

- **Visual**: A frameless directed flow diagram whose cubic Bezier links are generated with `d3-shape` (`linkHorizontal`): `Local Diff` enters the central `Hephaestus` hub, which fans out to `Workbench`, `Eval Loop`, `Sandboxes`, and `Serving`. A subtle `Artifacts` return curve feeds results back into `Hephaestus`. Desktop and compact mobile layouts are computed from the same node model.
- **Internalized Motion**:
  - The diagram draws its links on first scroll into view by animating `strokeDashoffset` with `motion`.
  - Hovering, focusing, or clicking any node computes its upstream and downstream lineage via breadth-first traversal (the feedback edge is excluded from transitive closure to keep the loop legible) and illuminates the full lineage in `#FF5A1F` with animated flow strokes.
  - Each surface carries a crisp inline 2–3 word cue (`edit and run`, `ablate and promote`, `isolate and expire`, `version and serve`) that brightens only for the active node.
  - Clicking pins a node; clicking again releases it.
- **Reduced Motion**: Links appear fully drawn and flow dashes stop animating; lineage highlighting remains instant and readable.

## 4. Product Suite Motifs (`src/components/ProductSuite.astro`, `#suite`)

- **Visual**: The flagship `Hephaestus` band pairs an isometric forge emblem with the copyable command `heph run --dirty -- train.py` and a canonical GitHub link. The four planned products render as a declarative 2×2 hairline grid from `src/data/products.ts`, each with a bespoke geometric SVG motif: a command surface (`Workbench`), a convergence ring (`Eval Loop`), nested sealed boundaries (`Sandboxes`), and versioned weight slabs feeding an endpoint (`Serving`).
- **Motion**: Hover and focus transitions are limited to color and hairline emphasis; the copy trigger confirms with `Copied` for `1400ms`.

## Ambient Tile Field (`src/components/TileField.astro`)

- **Geometry & Keep-Out Clearance**: Full-bleed high-DPI `<canvas>` behind the Hero and Footer draws subtle geometric squares and quarter-circle tiles (`pitch = clamp(46, width/16, 82)`). Elements marked `[data-keep-clear]` are measured via `ResizeObserver`; tiles fade smoothly away around content bounding boxes using signed-distance smoothstep (`0 -> pitch * 1.55`) so typography and D3 visuals always sit in uncluttered negative space.
- **Pointer Glow & Traveling Waves**: Pointer proximity excites nearby tiles into a molten `#FF5A1F` (or `#3DFF7F` in Phosphor mode) glow (`glow ** 1.5`) decaying organically over `1.2s`; clicks and periodic ambient pulses send radial waves across the perimeter.
- **Zero-Waste Gating**: Every continuous `requestAnimationFrame` loop clamps delta time (`dt <= 33ms`) and halts completely whenever scrolled out of view (`IntersectionObserver`) or when `document.hidden` is true (`visibilitychange`).

## Progressive Scroll Reveals & Tactile Controls

- **Zero-FOUC Reveals (`html[data-anim] [data-reveal]`)**: Elements render visible by default without JS or under reduced motion. When motion is enabled, `Base.astro` sets `html[data-anim]` and reveals `[data-reveal]` blocks (`translateY(14px) -> 0`, `opacity 0 -> 1`, `640ms cubic-bezier(0.23, 1, 0.32, 1)`) via `IntersectionObserver` (`rootMargin: 0px 0px -10% 0px`) plus a fast-scroll catch-up pass and immediate `:focus-within` reveal.
- **Tactile Feedback**: Interactive controls use `.press:active` (`80ms`, `scale(0.97)`, falling back to `opacity: 0.8` under reduced motion); the command palette animates open/close with `180ms` opacity + translateY + scale transitions.

## Reduced Motion Contract

Every animation honors both `@media (prefers-reduced-motion: reduce)` and the manual `html.reduce-motion` toggle:
- SVG dash flows and cursor blinks pause cleanly.
- `motion` draw and layout interpolations collapse to their final state.
- CSS transitions and keyframe animations are reduced to `0.01ms` under the manual toggle.
- Interactive states (hover outlines, lineage illumination, crosshair, promotion) remain fully functional without motion.

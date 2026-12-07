# Motion & Interactive Diagrams Specification

Every visual section on `heph.ie` replaces static prose with a bespoke, frameless interactive illustration built in native HTML5 Canvas or inline SVG. Total client JavaScript across all five interactive acts stays under `~2.5 kB` gzipped.

## 1. Living Isometric Silicon Canvas (`src/components/HeroStage.astro`)

- **Visual**: A `6×6` isometric diamond grid rendered at retina `devicePixelRatio` (`<= 2`) directly on the transparent `#09090B` ground.
- **Internalized Motion**:
  - **Ambient loop**: Molten `#FF5A1F` diff sparks arc along quadratic Bezier curves onto dark silicon tiles; impacted tiles extrude upward (`lift * 16px`), glow molten (`DIFF` / `AGENT` / `HEPH`), emit an isometric shockwave ellipse, and smoothly cool back to dark idle state.
  - **Pointer proximity**: Moving the pointer across the canvas softly heats nearby tiles within a `130px` radius.
  - **Click dispatch**: Clicking anywhere fires dual expanding shockwave ripples and dispatches an 8-spark burst from the click origin.
  - **Mode toggle (`Autonomous` / `Legacy`)**: Switching to `Legacy` replaces agile sparks with slow heavy gray `IMAGE` blocks that lock and clog the silicon grid.

## 2. Three Eras Isometric Cross-Fade (`src/components/EraTimeline.astro`)

- **Visual**: Three layered `viewBox="0 0 880 280"` isometric vector drawings stacked in a single CSS grid cell (`grid-area: 1 / 1`) with `320ms` opacity + translateY cross-fade:
  - `1990s`: 1 human terminal wired to 1 chunky server rack.
  - `2010s`: Stacked red-rimmed container layers bottlenecked ahead of a waiting cluster.
  - `Now`: Four symmetrically aligned left agent nodes (`y = 46, 102, 158, 214`) converging on the exact left vertex `(384, 130)` of the central `HEPH / DIFF` diamond, fanning out from `(496, 130)` directly onto the exact left vertices `(692, 92)`, `(620, 130)`, and `(692, 168)` of the `3×3` isometric silicon grid centered at `x = 724`.
- **Internalized Motion**: Controlled via the minimal `1990s | 2010s | Now` tabs OR by clicking/pressing Enter directly on the graphic to cycle eras.

## 3. Diff vs Container Race & Silicon Sandbox (`src/components/InteractiveToys.astro`)

### Diff vs Container Race
- **Visual**: Two parallel horizontal rails comparing a slow 8-layer `CONTAINER BUILD` pushing an `IMAGE` block against a single `HEPH DIFF` spark crossing `WARM CACHE` straight into `READY`.
- **Internalized Motion**: Zero play buttons or scoreboards. Fires automatically when scrolled into view (`IntersectionObserver`, threshold `0.35`) and replays immediately on clicking anywhere on the stage.

### Silicon Sandbox
- **Visual**: Eight `2:1` isometric slices arranged inside a dashed molten `SANDBOX` perimeter beside two sealed towers (`API · SEALED`, `VAULT · SEALED`).
- **Internalized Motion**:
  - Hovering or clicking any idle slice wakes and extrudes it `-10px` in molten `#FF5A1F`; clicking an active slice cools it immediately; untouched active slices auto-reclaim after `6000ms`.
  - Hovering or clicking the right perimeter wall or sealed `API / VAULT` towers launches a red `ROGUE` diamond that rebounds off a kinetic `BLOCKED` shield pulse (`shield-bounce` keyframe).
  - Self-demonstrates once on first scroll into view (`threshold: 0.45`).

## 4. Exploded Isometric Blueprint (`src/components/BlueprintCutaway.astro`)

- **Visual**: Four dark translucent isometric planes (`AGENTS & HUMANS`, `CONTROL PLANE`, `ELASTIC SILICON`, `SHARED MEMORY`) floating frameless beside a 4-row hairline legend.
- **Internalized Motion**:
  - Starts compactly stacked and smoothly fans out into an exploded cutaway (`expandedY = [16, 126, 236, 346]`) with staggered `55ms` per-layer delays when scrolled into view.
  - Hovering any SVG plane or legend row lifts that plane `-8px` and illuminates it in molten `#FF5A1F`; clicking pins the active layer.

## Reduced Motion Contract

Every animation honors both `@media (prefers-reduced-motion: reduce)` and the manual `html.reduce-motion` toggle in the `/` command palette:
- SVG dash flows and cursor blinks pause cleanly.
- Hero Canvas stops continuous `requestAnimationFrame` loops and renders a crisp static isometric composition that still responds cleanly to single clicks.

# Motion & Interactive Diagrams Specification

Every visual act on `heph.ie` is a bespoke, frameless interactive illustration built with `d3-hierarchy`, `motion`, and a high-DPI 2.5D orthographic Canvas engine (`src/lib/isoEngine.ts`, `src/lib/isoHardware.ts`). There is no React runtime: each diagram ships as a small Astro/Vite-typed script island that computes real geometry in responsive pixel space so labels and hairlines stay crisp at every breakpoint.

All motion honors both `@media (prefers-reduced-motion: reduce)` and the manual `html.reduce-motion` toggle exposed in the `/` command palette.

## 1. Compute Paradigm Evolution (`src/components/HeroCluster.astro`, `#top`)

- **Visual**: A two-tier interactive SVG combining an upper row of live **User / Agent initiators**, a middle **animated request conduit** with moving pulses, and a lower four-server `d3-hierarchy` treemap (`treemap`, `treemapSquarify`). Labels are top-left aligned (`text-anchor: start; dominant-baseline: hanging`) so divider lines never strike through letters.
- **Three Broad Stages** (`Early | Now | Agentic` segmented control, top-right):
  - `Early`: four `USER` nodes hardwired 1-to-1 to four dedicated servers; one slow trickle pulse moves at a time while ~80% of each server sits `IDLE`.
  - `Now`: multiple competing `USER` and `AGENT` nodes slam whole-GPU requests into unmanaged servers, backing up stalled red pulses along wires while servers fill with `BLOCKED` / `QUEUED` contention beside wasted `IDLE` capacity.
  - `Agentic`: eight concurrent `USER` and `AGENT` nodes stream tasks into a horizontal `SCHEDULER` bus that packs all four GPU servers into live fractional slices (`TRAIN`, `WORKSPACE`, `AGENT`, `IDLE`).
- **Auto-Evolution**: Opens on `Agentic` and cycles every `4800ms` (`Early → Now → Agentic`). Auto-advance pauses while hovering, after a manual tab click, off-screen (`IntersectionObserver`), when `document.hidden`, or under reduced motion. A thin `1px` molten progress hairline tracks the phase timer.
- **Internalized Motion & Interaction**:
  - `motion` (`animate`) smoothly morphs server slice geometry between stages; live request pulses animate along every wire via `requestAnimationFrame`.
  - In `Agentic`, clicking an `IDLE` slice dispatches a run that auto-cools after `6200ms`; clicking an active slice reclaims it immediately (`Enter` / `Space` supported).

## 2. Living 2.5D Research Loop (`src/components/ResearchLoop.astro`, `#loop`)

- **Visual**: A wide, frameless 2.5D isometric Canvas stage sharing the exact hardware craft of Act 3 (`drawLaptop`, `drawGpuServer`, `drawModelRack`, `drawOpticalRail`). Hardware sits along the horizontal isometric spine (`x + y = 0`) so the entire flow reads left-to-right across the `1600px` shell with unobstructed front-corridor rails.
- **Two Research Topologies** (`Parallel Runs | DDP Training` segmented control, auto-switching every `7.6s` with a `1px` progress hairline; pauses on hover/click/off-screen/hidden/reduced-motion):
  1. `Parallel Runs`: an angled 2.5D laptop dispatches four independent experiment streams along unobstructed front rails into four GPU servers. Each server illuminates its front-panel GPU blades while a crisp floating 2.5D loss curve draws above it (`RUN 01..04`). Once settled, the winning run locks in `#FF5A1F` (`BEST`), weaker runs dim, and only the winner promotes to `SAVED MODELS` → `LIVE API` → foreground return loop.
  2. `DDP Training`: the same four GPU servers lock inside a dashed gang-scheduled perimeter. All 16 GPU blades surge in lockstep during compute beats, followed by a glowing 3D `RING ALL-REDUCE` interconnect loop racing synchronized gradient shards around all four servers, converging into a unified checkpoint saved to `SAVED MODELS` → `LIVE API` → foreground return loop.

## 3. Built at Heph — 2.5D Hardware Scenes (`src/components/ProductSuite.astro`, `src/lib/isoEngine.ts`, `src/lib/isoHardware.ts`, `src/lib/isoScenes.ts`)

- **Shared Precision Hardware Craft**:
  - **108°-reclined Laptop (`drawLaptop`)**: thin aluminum unibody base, recessed keyboard grid + spacebar, centered trackpad, front thumb notch, rear hinge bar, true angled open lid (`quad3D`), matte glass screen, and live animated code lines.
  - **Precision GPU Server (`drawGpuServer`)**: clean rackmount chassis with top heatsink channels, side airflow louvers, and front-panel GPU blade activity bars + glowing LEDs. No floating roof cubes and no protruding drawer tongues.
  - **Unobstructed Foreground Routing (`drawOpticalRail`)**: every wire and moving optical pulse routes cleanly in front of hardware silhouettes (`+s, +s` front apron + foreground overlay) so server bodies never hide data flow.
- **Five Product Scenes** (Flagship 5/7 row + declarative 1×4 hairline grid on wide desktop):
  1. `hephaestus`: sleek angled laptop dispatching tasks along unobstructed front rails into three 4U GPU servers whose front-panel GPU blades and LEDs illuminate sequentially as fractional slices run, with green completion pulses returning along an outer front rail.
  2. `workbench`: shared human laptop + compact headless Agent module dispatching async tasks along open front corridors to three staggered GPU servers; green review pulses return cleanly along the outer front bus and confirm on the laptop screen.
  3. `eval`: four candidate test streams enter a calibrated 2.5D benchmark platform where four vertical score columns rise to distinct heights; the top-scoring column locks in `#FF5A1F` while weaker runs dim, and only the winner promotes along an unobstructed front rail into the Saved Model Rack.
  4. `sandboxes`: two isolated dashed enclosures spin up sleek compute blades on demand and power down cleanly when idle; a red rogue probe rebounds off the green containment barrier while the armored green Vault remains sealed.
  5. `serving`: a versioned Model Rack feeds cleanly along a front rail into an open-chassis dual-GPU load-balancer where Replica 1 stays hot and Replica 2 dynamically scales up on burst traffic, streaming green API responses along three unobstructed client lanes.
- **Zero-Waste Gating**: Every canvas pauses automatically when off-screen (`IntersectionObserver`) or when `document.hidden`, and locks onto a crisp completed frame under `prefers-reduced-motion` / `html.reduce-motion`.

## 4. Ambient Tile Field & Scroll Reveals (`src/components/TileField.astro`, `src/styles/global.css`)

- **Hero Tile Field**: Full-bleed high-DPI `<canvas>` behind the Hero only, with `[data-keep-clear]` signed-distance clearance around typography and the cluster stage, pointer glow, and ambient waves.
- **Progressive Scroll Reveals**: `html[data-anim] [data-reveal]` (`translateY(14px) → 0`, `640ms cubic-bezier(0.23, 1, 0.32, 1)`) visible by default without JS or under reduced motion.
- **Tactile Feedback**: `.press:active` (`80ms`, `scale(0.97)`) and `180ms` command palette transitions.

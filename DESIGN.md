---
name: Heph Forge Design System
version: "1.0.0"
domain: "heph.ie"
colors:
  primary: "#FF5A1F"
  primary-hover: "#FF703D"
  primary-soft: "rgba(255, 90, 31, 0.13)"
  primary-border: "rgba(255, 90, 31, 0.42)"
  background: "#09090B"
  surface: "#111115"
  surface-elevated: "#18181E"
  on-surface: "#FAFAFA"
  on-surface-secondary: "#A1A1AA"
  on-surface-muted: "#8B8B96"
  hairline: "rgba(255, 255, 255, 0.11)"
  hairline-strong: "rgba(255, 255, 255, 0.24)"
  state-ok: "#34D399"
  state-deny: "#F87171"
  phosphor-background: "#030A05"
  phosphor-primary: "#3DFF7F"
typography:
  hero:
    fontFamily: "Geist Variable"
    fontSize: "clamp(2.75rem, 6.2vw, 5.15rem)"
    fontWeight: 500
    lineHeight: 1.01
    letterSpacing: "-0.042em"
  wordmark:
    fontFamily: "Geist Variable"
    fontSize: "1.25rem"
    fontWeight: 600
    letterSpacing: "-0.03em"
  section:
    fontFamily: "Geist Variable"
    fontSize: "clamp(1.75rem, 3.1vw, 2.4rem)"
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Geist Variable"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.62
  meta:
    fontFamily: "Geist Mono Variable"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    fontVariantNumeric: "tabular-nums"
spacing:
  gutter: "clamp(1.25rem, 3vw, 3rem)"
  container-max: "min(92vw, 1600px)"
  section-y: "clamp(5rem, 8vw, 7rem)"
  grid-dot: "24px"
rounded:
  none: "0px"
  mark: "26px"
motion:
  ease-out: "cubic-bezier(0.23, 1, 0.32, 1)"
  fast: "150ms"
  base: "220ms"
  reveal: "640ms"
  draw: "900ms"
---

# Heph Forge Design System

Normative design specification for **heph.ie** and its flagship compute platform **Hephaestus**, structured according to the `google-labs-code/design.md` standard. Companion deep dives live in [`docs/design/tokens.md`](./docs/design/tokens.md), [`docs/design/motion-and-diagrams.md`](./docs/design/motion-and-diagrams.md), and [`docs/design/content-and-architecture.md`](./docs/design/content-and-architecture.md).

## Overview

Heph (`heph.ie`) embodies an industrial, obsidian-dark aesthetic named for the forge: **let interactive visual artifacts, generous dark negative space, and crisp architectural typography carry the entire story**. Instead of writing dense documentation walls or stacking marketing cards, every section stages a live data-driven graphic or tactile machine whose behavior explains itself through direct hover, click, and scroll interactions.

Core design principles:
- **Visual-first grand narrative**: Large-scale scientific data graphics and living silicon diagrams carry the thesis; headings stay short and unadorned without trailing periods.
- **Frameless solo graphics**: When a section contains a single graphic or canvas, it floats directly in dark void space with zero outer box border or decorative corner brackets.
- **Internalized motion**: Avoid clusters of control buttons; bind animations directly to pointer movement, clicks on diagram elements, and scroll entry (`IntersectionObserver`).
- **Brand sovereignty**: Speak in timeless, first-party concepts (`Agent`, `Diff`, `Silicon`, `Sandbox`, `Vault`, `Forge`, `Hephaestus`) without cluttering the narrative with third-party vendor or operator names.
- **Real data geometry**: Every diagram is computed from a real model (treemap allocation, ablation curves, directed flow) with mature libraries rather than decorative guesswork.

## Colors

The entire page operates on a single uninterrupted obsidian palette anchored by one high-energy molten orange signal color (`#FF5A1F`).

- **Background (`#09090B`)**: Universal void ground across all sections, including every frameless diagram, preserving atmospheric continuity from top to footer.
- **Surface (`#111115`) & Elevated (`#18181E`)**: Used strictly for multi-part product containers, active segmented controls, and dark diagram tiles.
- **Primary Signal (`#FF5A1F`)**: Reserved exclusively for active compute states, molten diff sparks, promoted runs, illuminated lineage paths, the central bar of the `H` brand mark, and focused interactive borders. Never used as decorative background wash across prose.
- **On-Surface Ink (`#FAFAFA` / `#A1A1AA` / `#8B8B96`)**: All primary and secondary text steps exceed WCAG AA (`4.5:1`) contrast on `#09090B`.
- **Semantic Diagram States (`#34D399` / `#F87171`)**: Confined strictly to live execution semantics inside diagrams (warm cache / sealed boundary vs blocked breakout / heavy legacy image).
- **Phosphor Easter Egg (`.theme-phosphor`)**: Optional terminal-green theme (`#030A05` ground + `#3DFF7F` accent) toggled solely through the hidden `/` command palette.

Detailed token mappings and CSS custom properties are documented in [`docs/design/tokens.md`](./docs/design/tokens.md).

## Typography

Two local variable font families (`Geist Variable` and `Geist Mono Variable`, bundled via `@fontsource-variable` for zero network latency or flash) with strict scale discipline:

- **Hero Display (`--text-hero`) & Brand Wordmark (`--text-wordmark`)**: Exempt from the body scale so the opening headline (`clamp(2.75rem, 6.2vw, 5.15rem)`, weight `500`, tracking `-0.042em`) commands full architectural presence above the living GPU cluster.
- **Strict 3-Size Body Scale**: Below the hero, all content locks to exactly three steps:
  1. **Section Heading (`--text-section`)**: `clamp(1.75rem, 3.1vw, 2.4rem)`, weight `500`, line-height `1.12`, tracking `-0.03em`.
  2. **Body (`--text-body`)**: `1.0625rem` (`17px`), line-height `1.62`.
  3. **Meta & Technical Mono (`--text-meta`)**: `0.875rem` (`14px`), `Geist Mono Variable` with `font-variant-numeric: tabular-nums`.
- **Zero `< 13px` UI Copy**: Never place micro-labels below `14px` in interactive UI chrome; inside crisp vector diagrams, minimal 1–2 word mono labels (`10–11px` SVG user units) are permitted only where spatially integrated into geometric planes.
- **Punctuation Discipline**: Never place trailing periods on headings, short taglines, or single-line introductions. Reserve periods strictly for genuine multi-sentence paragraphs.

## Layout

- **Container**: Centered `max-width: min(92vw, 1600px)` (`.container-shell`) with fluid horizontal gutters `clamp(1.25rem, 3vw, 3rem)`.
- **Three-Act Architecture**: The page is a clean three-act narrative: `#top` (compute evolution hero), `#loop` (living research flywheel), and `#suite` (the product house). No intermediate acts.
- **Vertical Rhythm**: Generous `py-20 sm:py-28` section bands separated by crisp `1px` hairlines (`--border-hairline`) and `scroll-margin-top: 4rem` for clean fixed-header anchor landings.
- **Hero Spatial Model**: Non-split centered monumental headline + single tagline bleeding from `y = 0` under a subtle radial forge illumination (`.hero-atmosphere`), flowing directly into a full-width frameless compute-evolution treemap with a quiet 4-phase segmented control.
- **Responsive Breakpoints**: Desktop navigation activates at `lg` (`1024px`) so intermediate tablet widths never crowd links; all interactive SVGs compute their layout in responsive pixel space with zero rigid `min-width` clipping.

## Elevation & Depth

Heph communicates depth through **layered SVG geometry and hairline contrast** rather than drop shadows or frosted glass blur:

- **Data Layer Depth**: Active treemap slices, illuminated lineage paths, and promoted curves are separated by fill opacity, stroke weight, and molten `#FF5A1F` signal rather than extruded bevels. Inactive geometry recedes to `--border-hairline` and `--text-muted`.
- **Surface Separation**: The fixed header remains borderless and transparent at `y = 0`, transitioning to a near-opaque dark veil (`rgba(9, 9, 11, 0.96)` + `1px` bottom hairline) once scrolled past `18px`.
- **Zero Card-in-Card Nesting**: Never nest bordered boxes inside bordered boxes. Group related items with `1px` dividers and whitespace.

## Shapes

- **Razor-Sharp Geometry (`0px` Radius)**: Diagrams, segmented controls, command bars, modals, and product frames use crisp `0px` square corners to project precision engineering.
- **Data Geometry**: Shared visual family comes from proportional treemap rectangles, monotone convergence curves, and horizontally linked cubic Bezier flows. Every diagram is computed in responsive pixel space (`viewBox` matches rendered width) so labels stay crisp at any breakpoint.
- **Concrete Hardware Imagery**: Diagrams draw recognizable machines (laptop lids and key decks, multi-U server racks, GPU cards, vault doors, barrier planes) from composed prisms and face-level detail primitives rather than empty boxes.
- **Brand Mark Exception**: Only the standalone geometric `H` app icon tile uses rounded outer corners (`rx="26"` on `128×128` viewBox) to match the Hephaestus product icon.

## Components

- **Navbar (`Navbar.astro`)**: Borderless single-line navigation (`heph` mark + 3 section links + `GitHub ↗` + quiet `/` command trigger). No boxed buttons on desktop.
- **Segmented Control (`.segmented`)**: The sole chrome control permitted inside visual stages (the Hero's `1990s | 2010s | Unmanaged | With Heph` compute-evolution tabs). Sharp `0px` frame, active item differentiated via `#18181E` fill and inset strong hairline.
- **Interactive Diagrams**: Self-explanatory, frameless visual stages (`HeroCluster`, `ResearchLoop`) built with `d3-hierarchy`, `d3-scale`, `d3-shape`, and `motion`, detailed in [`docs/design/motion-and-diagrams.md`](./docs/design/motion-and-diagrams.md).
- **Product Suite (`ProductSuite.astro`)**: Multi-product grid driven declaratively by `src/data/products.ts`; the flagship `Hephaestus` spans a 5/7 text-plus-machine row with copyable CLI snippet and GitHub link; four suite products (`Workbench`, `Evaluation`, `Sandboxes`, `Serving`) sit below in a wide 1×4 hairline grid, each with a concrete animated isometric machine.
- **Footer (`Footer.astro`)**: One crisp horizontal row inside `.container-shell`: `heph` mark on the left, `© 2026 Heph` centered, and `GitHub` + `Contact us` on the right.
- **Command Palette (`CommandPalette.astro`)**: Keyboard-first dialog (`/` or `⌘K`) enabling 3-act navigation, compute-evolution replay, `theme:phosphor` toggle, and `motion:reduce` toggle.

## Do's and Don'ts

- **Do** let solo diagrams float frameless in `#09090B` obsidian space.
- **Do** internalize interactive motion into natural pointer hover, direct clicks on SVG elements, and `IntersectionObserver` scroll triggers.
- **Do** use explicit CSS transition properties (`transform`, `opacity`, `fill`, `stroke`, `background-color`, `border-color`) and honor both `@media (prefers-reduced-motion: reduce)` and the manual `html.reduce-motion` toggle everywhere.
- **Do** keep all repository links pointing to `https://github.com/heph-ie` and register new Heph tools in `src/data/products.ts`.
- **Don't** wrap a single-diagram section inside a bordered box or add `FIG. 01` headers, HUD status strips, or helper captions.
- **Don't** add sales CTAs, decorative pill badges, eyebrow kickers, em dashes, or trailing periods on titles and taglines.
- **Don't** introduce light-background sections or third-party product or vendor names into the landing page narrative.
- **Don't** fabricate arbitrary telemetry numbers or use broad all-property transitions.

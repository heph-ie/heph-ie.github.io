# Design Tokens Reference

Normative CSS custom properties defined in [`src/styles/global.css`](../../src/styles/global.css) and mapped directly from the YAML front matter in [`DESIGN.md`](../../DESIGN.md).

## Color Tokens

### Forge Obsidian (Default)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--bg-void` | `#09090b` | Page canvas and frameless stage ground |
| `--bg-panel` | `#111115` | Multi-part containers, modal surface, dark SVG tiles |
| `--bg-panel-elevated` | `#18181e` | Active segmented control item |
| `--text-primary` | `#fafafa` | Headings, active labels, primary foreground |
| `--text-secondary` | `#a1a1aa` | Secondary taglines and body copy (~7.8:1 contrast) |
| `--text-muted` | `#8b8b96` | Quiet cues and footer metadata (~5.5:1 contrast) |
| `--border-hairline` | `rgba(255, 255, 255, 0.11)` | Section dividers and structural 1px rules |
| `--border-strong` | `rgba(255, 255, 255, 0.24)` | Active strokes and dialog boundaries |
| `--accent` | `#ff5a1f` | Molten Forge Orange signal color |
| `--accent-hover` | `#ff703d` | Hover illumination |
| `--accent-soft` | `rgba(255, 90, 31, 0.13)` | Active row and molten plane fill |
| `--accent-border` | `rgba(255, 90, 31, 0.42)` | Sandbox perimeter and active frame strokes |
| `--state-ok` | `#34d399` | Warm cache and sealed boundary indicator (diagrams only) |
| `--state-deny` | `#f87171` | Legacy monolith and blocked breakout indicator (diagrams only) |

### Phosphor Mode (`html.theme-phosphor`)

Activated exclusively from the `/` command palette (`theme:phosphor`) as a diegetic terminal homage without altering the default Forge identity:

| Token | Value |
| :--- | :--- |
| `--bg-void` | `#030a05` |
| `--bg-panel` | `#07140b` |
| `--bg-panel-elevated` | `#0d2113` |
| `--text-primary` | `#e6ffed` |
| `--text-secondary` | `#8bc49e` |
| `--text-muted` | `#6ea380` |
| `--accent` | `#3dff7f` |

## Typography Tokens

Loaded locally from `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`:

| Utility / Token | Font Family | Size | Weight | Line Height | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `.t-hero` (`--text-hero`) | Geist Variable | `clamp(2.75rem, 6.2vw, 5.15rem)` | `500` | `1.01` | `-0.042em` |
| `--text-wordmark` | Geist Variable | `1.25rem` | `600` | `1.0` | `-0.03em` |
| `.t-section` (`--text-section`) | Geist Variable | `clamp(1.75rem, 3.1vw, 2.4rem)` | `500` | `1.12` | `-0.03em` |
| `.t-body` (`--text-body`) | Geist Variable | `1.0625rem` (`17px`) | `400` | `1.62` | `0` |
| `.t-meta` (`--text-meta`) | Geist Mono Variable | `0.875rem` (`14px`) | `400` | `1.5` | `0` (`tabular-nums`) |

## Layout Tokens

| Utility | Value | Role |
| :--- | :--- | :--- |
| `.container-shell` | `max-width: min(92vw, 1600px)` + `padding-inline: clamp(1.25rem, 3vw, 3rem)` | Wide-screen page shell used by every act, navbar, and footer |
| Section band | `py-20 sm:py-28` + `1px` `--border-hairline` | Vertical rhythm between the three acts |
| Anchor offset | `scroll-margin-top: 4rem` | Fixed-header landing offset |

## Diagram Role Tokens

Interactive data visuals reuse the core palette instead of introducing diagram-only colors:

| Role | Fill / Stroke | Meaning |
| :--- | :--- | :--- |
| `1990s` chassis | `--bg-panel` slabs + `--border-hairline` bay lines | Monolithic single-user server |
| `2010s` `BUILD` | Faint white fill + strong hairline + dashed stall lines | Heavy waiting build block |
| `BLOCKED` | `--state-deny-soft` + `--state-deny` | Whole-card lock on unmanaged GPUs |
| `QUEUED` | `--bg-panel-elevated` + dashed `--accent-border` | Waiting task |
| `IDLE` | `--bg-panel` + `--border-hairline` | Powered-down capacity |
| `TRAIN` | `--accent` at full fill | Active training allocation |
| `WORKSPACE` | `--accent` at `55%` fill opacity | Interactive workspace allocation |
| `AGENT` | `--accent` at `28%` fill opacity | Agent execution allocation |
| Promoted / active lineage | `--accent` stroke | Best run, selected path, scanner target |
| Sealed boundary | `--state-ok` stroke | Vault perimeter and approved results |
| Rogue probe | `--state-deny` fill | Blocked breakout attempt |

## Motion & Layering Tokens

- **Easing**: `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`
- **Durations**: `--dur-fast: 150ms` (hovers, segmented toggles), `--dur-base: 220ms` (header reveal, role cross-fades), `--dur-reveal: 640ms` (scroll reveals), `--dur-draw: 900ms` (SVG path draw-in)
- **CSS Cascade Rule**: Custom component utilities (`.plate-frame`, `.segmented`, `.segmented-item`, `.ctrl-btn`) MUST remain inside `@layer components` in `src/styles/global.css` so Tailwind v4 responsive utilities (`lg:hidden`, `hidden`, `sm:inline-flex`) always take precedence.
- **Reduced Motion**: Both `@media (prefers-reduced-motion: reduce)` and `html.reduce-motion` collapse transitions, keyframes, and `motion` interpolations to their final state.

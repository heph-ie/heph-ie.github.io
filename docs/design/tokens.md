# Design tokens

[Design system](../../DESIGN.md) · [Motion and diagrams](motion-and-diagrams.md) · [Content and architecture](content-and-architecture.md)

Use [global.css](../../src/styles/global.css) for page styles, [UnifiedStage.astro](../../src/components/UnifiedStage.astro) for stage dimensions and [isoHardware.ts](../../src/lib/isoHardware.ts) for Three.js materials. The YAML in DESIGN.md summarizes these values. The site reads the implementation directly.

## Themes

Obsidian is the default. The navbar toggles dark and light. The command palette also offers phosphor. The layout restores the saved `heph-theme` before rendering.

| CSS property | Obsidian | `html.theme-light` | `html.theme-phosphor` |
| --- | --- | --- | --- |
| `--bg-void` | #09090B | #F3F1EC | #030A05 |
| `--bg-panel` | #111115 | #EAE6DE | #07140B |
| `--bg-panel-elevated` | #18181E | #E0DBD0 | #0D2113 |
| `--surface-code` | #0C0C10 | #E7E3DA | #06120A |
| `--text-primary` | #FAFAFA | #141417 | #E6FFED |
| `--text-secondary` | #A1A1AA | #52525B | #8BC49E |
| `--text-muted` | #8B8B96 | #71717A | #6EA380 |
| `--accent` | #FF5A1F | #E84A12 | #3DFF7F |
| `--accent-hover` | #FF703D | #D13D09 | #6EFFA0 |
| `--state-ok` | #34D399 | #0D9468 | #34D399 |
| `--state-deny` | #F87171 | #DC2626 | #F87171 |

Use `--border-hairline` for dividers and `--border-strong` for active control edges. Use `--surface-code` for the install strip and speech bubble. Keep the scene background continuous with `--bg-void`. Use `getIsoPalette()` for the hardware palette. Theme changes preserve the four agent colors and their ownership of tasks.

## Typography

The local variable fonts are Geist and Geist Mono. Use the sans family for prose, navigation and headings. Apply `.font-mono-tech` for commands and technical values with tabular figures. The segmented control sets its own monospace family. The `.t-meta` utility sets size and line height and inherits the family.

| Utility or role | Size | Weight | Line height | Tracking |
| --- | --- | --- | --- | --- |
| `.t-hero` | `clamp(2.75rem, 6.2vw, 5.15rem)` | 500 | 1.01 | -0.042em |
| Wordmark | `1.25rem` | 600 | 1 | -0.03em |
| `.t-section` | `clamp(1.75rem, 3.1vw, 2.4rem)` | 500 | 1.12 | -0.03em |
| `.t-body` | `1.0625rem` | 400 | 1.62 | normal |
| `.t-meta` | `0.875rem` | 400 | 1.5 | normal |

Use medium weight for step titles. Keep commands legible at the meta size by wrapping long lines. Use a connected list with pending circles, an accent activity ring and completed checkmarks for workload progress.

### Mascot dialogue

Use Agent Pixel only for short, informal speech in the System scene. The local WOFF2 is a subset of [Fusion Pixel 12px proportional zh_hans, 2026.11.10](https://github.com/TakWolf/fusion-pixel-font/releases/tag/2026.11.10), displayed at 16px. Keep the [OFL license](../../public/fonts/agent-pixel/OFL.txt) and upstream notices with the file. When adding dialogue, include any new characters in the subset and check the stepped border and tail on phones.

## Layout and scale

| Element | Layout |
| --- | --- |
| `.container-shell` | Centered, full width up to `min(94vw, 1920px)`, inline padding `clamp(1.25rem, 3vw, 3.5rem)` |
| Hero | Full-width canvas behind centered content. Reserve `clamp(13rem, 35vw, min(47svh, 27rem))` below the introduction for the model. |
| System steps | Stack on phones and use three equal columns from 768px |
| Scheduling and Workloads | 1px top rule, block padding `clamp(2rem, 4vw, 4rem)`, anchor offset `4rem` |
| Scheduling figure | `clamp(16rem, 62vw, 24rem)` tall. From 1024px, use 54% width and 26rem height on the left, with 42% for copy on the right. |
| Workload figure | `clamp(12rem, 46vw, 21rem)` tall. From 1024px, position on the right at 50% width. On smaller screens, place between the description and stage list. |
| Workload selector | Four options in a row. Below 370px, switch to a two-column grid. |

The Three.js renderer fits measured bounds to the figure. Scale caps in CSS pixels per scene unit are 68 for System, 51 for Scheduling and 44 for Workloads. The renderer caps pixel density at 2. The hero shader spaces particles at 28 CSS pixels. This spacing is independent of the scene grid.

## Controls and transitions

- Use a 2px accent focus outline with 2px offset. A selected segment uses `--bg-panel-elevated`, primary text and a 1px inset `--border-strong` rule.
- Keep reusable control classes such as `.segmented` and `.ctrl-btn` inside `@layer components` so responsive utilities retain precedence.
- Use `--ease-out` with `cubic-bezier(0.23, 1, 0.32, 1)`. The fast and base durations are 150ms and 220ms. The reveal and draw tokens are 640ms and 900ms. Scene playback uses its own clock.
- Name transition properties explicitly. Respect `prefers-reduced-motion: reduce` and `html.reduce-motion` in CSS and animation code.

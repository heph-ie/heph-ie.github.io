---
name: Heph Forge Design System
version: "2.0.0"
domain: "www.heph.ie"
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
  surface-code: "#0C0C10"
  light-background: "#F3F1EC"
  light-primary: "#E84A12"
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
    fontFamily: "Geist Variable"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  code:
    fontFamily: "Geist Mono Variable"
    fontSize: "0.875rem"
    lineHeight: 1.5
    fontVariantNumeric: "tabular-nums"
spacing:
  gutter: "clamp(1.25rem, 3vw, 3.5rem)"
  container-max: "min(94vw, 1920px)"
  section-y: "clamp(2rem, 4vw, 4rem)"
  hero-particle-pitch: "28px"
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

[Heph](https://www.heph.ie) introduces Hephaestus, an agent-native cluster scheduler. The page should make one sequence easy to follow. A coding agent submits work, the scheduler finds capacity, and other tasks reuse the results.

| Design decision | Reference |
| --- | --- |
| Theme, typography, spacing and responsive dimensions | [Design tokens](docs/design/tokens.md) |
| Hardware, task symbols, data flow and animation | [Motion and diagrams](docs/design/motion-and-diagrams.md) |
| Page structure, writing and maintaining examples | [Content and architecture](docs/design/content-and-architecture.md) |

## What each section explains

Keep **The forge for autonomous intelligence** as the opening headline. The introduction names the product and explains how people can use their own coding agents for scientific computing, AI training and software development.

| Section | Question | Visual answer | Interaction |
| --- | --- | --- | --- |
| System · `#top` | How does my project reach the cluster? | Follow a request from a voxel agent through one Heph scheduler to compute and storage. | Select a step to focus its path. Select it again for the overview. |
| Scheduling · `#evolution` | How does placement affect available capacity? | Compare the same pool under Dedicated, Contended and Scheduled allocation. | Select one policy at a time. |
| Workloads · `#workloads` | What can I run and reuse? | Show interactive editing, distributed jobs, task dependencies and versioned outputs. | Choose DevPods, Jobs, Workflows or Artifacts to replay an example. |

Use normal document scrolling throughout. Keep the headline, install command, overview and three step controls together. Let the reader choose when to change focus. Keep all sections accessible by anchor link.

## Visual language

- **Page surfaces** use an uninterrupted obsidian background, Geist typography, square controls and thin separators. Use the same hierarchy in light and phosphor themes. Keep standalone diagrams frameless.
- **Depth** comes from physical Three.js geometry, bevels, recessed details, directional light and soft contact shadows. Keep the surrounding interface flat. Reserve rounded tiles for the brand mark.
- **Identity** comes from the split H. On the scheduler, align a small, shallow metal inlay with the top face. Its accent crossbar lights during dispatch. Reuse this model in both System and Scheduled.
- **Meaning** travels with the object. Agent color shows ownership, a flat task tile shows workload type, and occupied blades show placement. Dashed paths and moving objects show transfer. Use shared endpoints, right-angle turns and no arrowheads.
- **Hierarchy** keeps the background quieter than the subject. Extend the isometric grid and particles behind the hero title and introduction, with reduced contrast under the copy. Keep the agents, task queue and storage readable at a glance.

## Content and interaction

Describe the capability in the heading and paragraph. Let the animation and stage list demonstrate one concrete project. For example, Workflow orchestration explains dependencies and parallel steps. The scene ends with an online training checkpoint that Artifacts saves and distributes.

Keep explanatory text in HTML. A single command bubble can follow the speaking agent. Keep the first section's dividers neutral when a step is active. In Scheduling, the selected title and divider both take the accent. In Workloads, use a segmented control and synchronize the current stage with the scene.

Use native controls with visible focus, accessible names and explicit selection states. Honor both the system motion preference and the command palette’s reduced motion setting. Every scene needs a still frame that explains the relationship between its objects.

## Review a change

1. Check the complete overview, each selected state and the return to the overview. Keep the title, installation command and diagram clear of one another.
2. At phone, tablet and desktop widths, trace each route from source to destination. Check that command bubbles, stage names and controls stay inside the viewport.
3. Check the three themes and both motion settings. Verify that a keyboard user can navigate, switch examples and copy the install command.
4. When changing shared visuals, compare both appearances of the scheduler and the handoff from Workflows to Artifacts. Update the relevant reference alongside the implementation.

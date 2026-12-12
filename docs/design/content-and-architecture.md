# Content and page architecture

[Design system](../../DESIGN.md) · [Design tokens](tokens.md) · [Motion and diagrams](motion-and-diagrams.md)

## Editorial direction

Write for cluster users who already work with a coding agent. Introduce Hephaestus as an agent-native cluster scheduler. Explain how the MCP server connects their current project to cluster resources. Cover scientific computing, AI training and software development. Describe capacity in terms of CPUs, memory and GPUs.

Use the first screen for the overall interaction, Scheduling for resource placement and Workloads for individual capabilities. A reader should learn something new at each step.

| Layer | What to write | Example |
| --- | --- | --- |
| Heading | A stable product capability | Workflow orchestration |
| Description | What a user can do across projects | Start each downstream task when its inputs are ready. |
| Diagram | A concrete example of the capability | Preprocessing and validation run in parallel before online training. |
| Stage list | Short actions in dependency order | Collect incoming data |
| Follow-up | How another task can use the result | Share a saved checkpoint with a serving node, a coding agent and a laptop. |

Keep the specific file names and version numbers in the example where they help explain an action. Avoid implying a fixed product limit. Describe Artifacts as versioned datasets and models shared across workloads. Explain that pinning a version keeps a reader on its original inputs.

Use short headings and taglines without terminal periods. Use normal punctuation for explanatory sentences. Keep product copy free of vendor names, sales prompts, decorative badges, figure numbers, em dashes and redundant instructions. Use the names DevPods, Jobs, Workflows and Artifacts consistently.

## Page structure

[The entry page](../../src/pages/index.astro) assembles the shared [layout](../../src/layouts/Base.astro), navigation, main content, footer and command palette. [UnifiedStage.astro](../../src/components/UnifiedStage.astro) owns all three sections and the Common questions disclosure list.

| Location | Content and behavior | Edit here |
| --- | --- | --- |
| System · `#top` | Hero, copyable install command, full-width scene and three focus buttons | Hero and canvas in UnifiedStage. Use `flagship` and `systemSteps` in [products.ts](../../src/data/products.ts) for the command and step copy. |
| Scheduling · `#evolution` | Cluster scheduling introduction and three selectable policies | `phases` in UnifiedStage and [isoEvolutionScene.ts](../../src/lib/isoEvolutionScene.ts) |
| Workloads · `#workloads` | Segmented selector, heading, paragraph, scene, stage list and progress indicators | `workloads` in products.ts, [WorkloadDemo.astro](../../src/components/WorkloadDemo.astro) and [isoWorkloadsScene.ts](../../src/lib/isoWorkloadsScene.ts) |
| Common questions | Practical questions about connecting an agent, project changes, workspace lifetime and shared data | Native disclosure elements in UnifiedStage |

The [navbar](../../src/components/Navbar.astro) uses [site.ts](../../src/data/site.ts) for section links. The [command palette](../../src/components/CommandPalette.astro) defines its own matching targets. Update both when changing navigation. Open the palette with `/`, `⌘K` or `Ctrl+K`. It supports navigation, scheduling replay, theme cycling and reduced motion.

The [footer](../../src/components/Footer.astro) groups the hephie wordmark, Product, Workloads and About Us. It lists Artifacts under Product and derives the remaining workload names from the example registry. Use [the Heph GitHub organization](https://github.com/heph-ie) for repository links and [contact@heph.ie](mailto:contact@heph.ie) for email.

## Maintaining examples

1. Keep each workload's `id`, `name`, `headline`, `detail` and `stages` together in products.ts.
2. Each stage pairs a start fraction with a short label. Begin at zero, increase monotonically and end with the result. Mark the active row with `aria-current="step"` and completed rows with a check.
3. Match the scene and its representative still to the same phase. Carry the same checkpoint file from Workflows into Artifacts.
4. Keep the command bubbles in [isoHardware.ts](../../src/lib/isoHardware.ts) and the copyable install command in the hero. The workload examples use stage lists.

## Build and publishing

[Astro configuration](../../astro.config.mjs) and [CNAME](../../public/CNAME) identify [www.heph.ie](https://www.heph.ie) as the production site. Run `npm run dev` for a preview on `0.0.0.0`. Verify changes with `ASTRO_TELEMETRY_DISABLED=1 npm run build`, which runs Astro checks and a static build.

[Deployment](../../.github/workflows/deploy.yml) uses Node 22 and `npm ci`. Pull requests to main build for verification. Pushes to main and manual workflow runs publish the generated site to the orphan gh-pages branch. Keep generated output out of source changes.

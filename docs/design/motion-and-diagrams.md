# Motion and interactive diagrams

[Design system](../../DESIGN.md) · [Design tokens](tokens.md) · [Content and architecture](content-and-architecture.md)

The diagrams illustrate what happens to a request. Their timings and results are examples. Never present them as live cluster telemetry or performance measurements.

## Shared visual language

[isoEngine.ts](../../src/lib/isoEngine.ts) renders instanced Three.js geometry with orthographic projection. [isoHardware.ts](../../src/lib/isoHardware.ts) defines the shared machines, agents, task tiles and transfers. Use the same object wherever the same concept appears.

| Meaning | Representation |
| --- | --- |
| Request owner | Crab `#FF6934`, cat `#54D8B3`, owl `#A182EC`, whale `#478AFF`. Carry the color through the queue, route and occupied blades. |
| Workload type | Lay thin tiles flat on the scheduler. A terminal prompt means DevPod, a progress bar means Job and a fork means Workflow. Keep the same silhouette in transit. |
| Scheduler | A low square console with recessed queue positions, an accent seam and output ports. Align the split H with the top plane. Pulse its center bar on dispatch. |
| Compute | Tall nodes with horizontal blades, utilization bars and indicator lights. Keep top covers clear. A dim blade shows unused capacity. |
| Storage | A low silver NAS with four vertical drive bays. Preserve the contrast with the horizontal compute blades in every theme. |
| Dataset and model | Stacked blue plates identify a dataset. A model has an accent-colored body and a recessed top. Workflows and Artifacts use a folded file with an accent panel for the checkpoint. |
| Read-only reuse | Keep the source visible. Give each reader a smaller matching object and a path to the version it mounted. |
| Interactive development | Show a local laptop and an open remote workspace with an editor and terminal. Keep the remote model consistent in DevPods and Artifacts. |

### Routing

- Use `flowLine` for dashed connections and `drawOpticalRail` for moving highlights. Use `drawArtifactPath` when a dataset or model travels. Reserve solid lines for physical details and symbols.
- Route one world axis at a time. Share exact junction coordinates, stagger turns between adjacent lanes and keep incoming lines clear of server bodies. Orthogonal paths project as diagonals on screen.
- Show direction with a moving highlight or object. Omit arrowheads. Anchor dash gaps to world coordinates so forward and reverse traffic line up.
- Give jobs sharing one node separate tracks. Send replicas of a distributed job down matching tracks at the same time. Approach files and machine inputs perpendicular to their front faces. Use lit blade groups to distinguish these cases when motion is off.

## System

[isoSystemScene.ts](../../src/lib/isoSystemScene.ts) follows four voxel agents, one scheduler, three nodes and a shared NAS. Give each agent a distinct local gesture while keeping its connection point stable. Represent MCP in the connection copy. The diagram connects agents directly to the scheduler.

The 16-second loop shows overlapping work. Training uses two nodes while tests share the remaining node with a DevPod. The workflow waits for the model and a free node. After the checkpoint reaches storage, the workflow can reuse it. Keep the command bubble, incoming tile, scheduler pulse and blade occupancy on the same clock.

Show one HTML command bubble at a time in the overview and connection step. Match its pointer and border to the speaking agent. Leave enough room above the whole group when a bubble would overlap a neighboring agent on a narrow screen.

The three steps focus on submission, placement and reuse. Dim unrelated geometry without moving the camera. Keep the left rule neutral during hover and selection. Selecting the active step clears focus. The installation command remains above the diagram. Keep the area below the steps clear of command panels.

## Scheduling

[isoEvolutionScene.ts](../../src/lib/isoEvolutionScene.ts) compares four agents and four hosts. Keep the pool size and blade capacity constant. Scheduled spreads the groups apart to make room for the same scheduler used in System.

| View | What the viewer should see |
| --- | --- |
| Dedicated | Each agent has a direct route to a host. Unused blades remain reserved. |
| Contended | Requests accumulate at a busy host. Red signals contention while other capacity sits idle. |
| Scheduled | The console sits between agents and nodes. Two tasks share a host, another occupies its own host and a distributed job spans the remaining pair. Slots free up and refill. |

The selected title and left rule use the accent. Replay returns to Dedicated. Preserve a clear balance between incoming and outgoing routes.

## Workloads

[isoWorkloadsScene.ts](../../src/lib/isoWorkloadsScene.ts) uses an eight-second loop for each example. Selecting an example restarts its scene and stage list. Select a stage to loop its action and highlight the relevant nodes and paths. Select it again to restart the full example. With reduced motion, show a still from the selected stage. Keep example details in the animation and stage labels, with general capability descriptions above them.

| Example | Action | Representative reduced-motion frame |
| --- | --- | --- |
| DevPods | Mount a dataset, sync edits, show responses on a separate return path, then stop the idle workspace. | 68% · Active editor and terminal |
| Jobs | Share a dataset across two workers, train in parallel and save a single checkpoint. | 78% · Checkpoint on its way to storage |
| Workflows | Collect incoming data, preprocess features and validate data in parallel, then join both branches before online training. | 96% · Completed DAG and model.pth |
| Artifacts | Save the checkpoint to the NAS, load its version on a serving node and return it to the agent and laptop. | 92% · The same model deployed and shared |

## Playback and accessibility

[UnifiedStage.astro](../../src/components/UnifiedStage.astro) measures each scene, fits it to the available area and coordinates visibility, selection and playback. System scrolls in normal flow. Scheduling and Workloads use a small vertical offset as the page scrolls. Scroll position never chooses a step.

Pause animation when the canvas leaves the viewport or the document is hidden. Honor both `prefers-reduced-motion: reduce` and `html.reduce-motion`. Stop animated gestures, particles and scroll offsets, preserve representative frames and keep controls usable. Provide an accessible description on each canvas. Keep essential copy, commands and buttons in HTML.

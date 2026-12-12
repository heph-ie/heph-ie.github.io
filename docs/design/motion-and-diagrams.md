# Motion and interactive diagrams

The homepage shows how developers and agents use a shared cluster. The Three.js scenes are illustrations. They use no live telemetry. Keep the artwork frameless, leave text outside the canvas and use orthographic projection throughout.

## System

Agent colors follow requests through the queue, output tracks and assigned server blades. A terminal identifies a DevPod, a block with a progress bar identifies a job and a fork identifies a workflow. The Heph crossbar lights on dispatch. Training occupies two nodes while tests and a DevPod share the third. The workflow waits for training to save a checkpoint and release a node before reading the model. The Scheduled view uses the same console with four outputs.

Select a step to highlight its title and path. Select it again to restore the overview. Keep the divider neutral and the camera fixed. The step descriptions, command examples and workload controls live in `src/data/products.ts`.

## Scheduling

Hold the camera, four agents and four hosts in place across the three views so the effect of scheduling is visible.

- **Dedicated** connects each agent to a separate host and leaves some capacity idle.
- **Contended** shows requests waiting in a physical queue at a busy host while other hosts remain available.
- **Scheduled** keeps each agent’s color on the request, scheduler and assigned server blades. Two jobs share one host and a distributed job occupies two hosts.

## Workloads

Select an example to replay it. Each example loops with its command and explanatory shell comment synchronized to the same clock. The page never submits commands. Blue stacked plates identify the dataset. An orange module with a recessed top identifies the model. A smaller matching object at a task represents a mount. Keep the original in the library throughout a read.

- **DevPods** mounts a dataset while a developer syncs successive edits to the same terminal. A second path carries responses. The terminal powers down when idle.
- **Jobs** mounts that dataset on two workers, synchronizes training and writes the resulting model to the empty slot in the library.
- **Workflows** runs an AutoML search over three learning rate and batch size pairs on one dataset. The comparison waits for every trial and highlights the model with the highest validation accuracy.
- **Artifacts** continues from the winning AutoML trial. Save the model at the NAS, mount it in a review DevPod and reuse it in a batch prediction job. A second search supplies the next version. Two grooves mark the new version while both readers keep the original single recess.

## Rendering and motion

`UnifiedStage.astro` extends the grid and particles behind the headline and introduction. The system diagram and its controls scroll with the page. The scheduling and workload diagrams remain in normal flow with capped scale. `isoEngine.ts` renders instanced geometry, shadows and lighting. `isoHardware.ts` supplies shared machines, voxel agents and data paths. Use dashed paths without arrowheads for all data flows. Moving tasks and highlights indicate direction. Route each segment along one world axis and reuse junction coordinates. Keep agent gestures local to their models so they stay attached to their ports.

Pause animation when the document or canvas is hidden. Both the system preference and the command palette’s reduced motion setting stop the animation and show representative frames. Chapter and workload controls remain available.

import { workloads } from '../data/products';
import { IsoEngine, rgba, smooth, type Vec3 } from './isoEngine';
import {
  clamp01,
  agents,
  drawAgent,
  drawGpuServer,
  drawLaptop,
  drawArtifact,
  drawArtifactStore,
  drawArtifactPath,
  drawOpticalRail,
  getIsoPalette,
  samplePath3D,
  travel,
} from './isoHardware';

export const WORKLOAD_MODES = workloads.map((entry) => entry.id);
export type WorkMode = (typeof WORKLOAD_MODES)[number];
export const WORKLOAD_CYCLE_SEC = 8;
export const WORKLOAD_CAMERA = { cx: 0, cy: 0, cz: 0.55, zoom: 1 };

function terminal(iso: IsoEngine, x: number, y: number, s: number, power: number, edits: number) {
  const pal = getIsoPalette();
  // An editor and a foreground shell share a low compute base.
  iso.prism(x - 1.24 * s, y - 0.82 * s, 0, 2.48 * s, 1.64 * s, 0.24 * s, pal.chassisDark);
  iso.prism(x - 1.22 * s, y - 0.8 * s, 0.24 * s, 2.44 * s, 1.6 * s, 0.06 * s, pal.laptopDeck);
  const editor = (u: number, v: number): Vec3 => [x + u * s, y - 0.28 * s, v * s];
  const shell = (u: number, v: number): Vec3 => [x + u * s, y + 0.44 * s, v * s];
  iso.display(editor(-1.26, 0.4), editor(1.26, 0.4), editor(-1.26, 2.09), 0.13 * s, {
    fill: pal.screenFill,
    stroke: pal.ink(0.55),
    lw: 1.35,
  });
  iso.display(shell(0.04, 0.35), shell(1.55, 0.35), shell(0.04, 1.18), 0.1 * s, {
    fill: pal.lidTop,
    stroke: pal.green(0.24 + power * 0.66),
    lw: 1.4,
  });
  if (power < 0.1) return;
  for (let i = 0; i < 3; i++) {
    iso.glowDot3D(editor(-1.05 + i * 0.18, 1.9), 1.45, i ? pal.cyan(power * 0.65) : rgba(pal.accent, power));
    const z = 1.53 - i * 0.29;
    const indent = i === 1 ? -0.78 : -1.04;
    iso.polyLine3D([editor(indent, z), editor(indent + 0.28, z)], { color: pal.cyan(power), lw: 2.3 });
    iso.polyLine3D([editor(indent + 0.39, z), editor([0.94, 0.48, 0.15][i], z)], {
      color: i < edits ? rgba(pal.accent, power) : pal.cyan(0.45 * power),
      lw: 2.5,
    });
  }
  const prompt = { color: pal.green(power), lw: 2.6 };
  iso.polyLine3D([shell(0.29, 0.97), shell(0.56, 0.76), shell(0.29, 0.55)], prompt);
  iso.polyLine3D([shell(0.67, 0.55), shell(1.04, 0.55)], prompt);
}

function drawSync(iso: IsoEngine, t: number, u: number) {
  const pal = getIsoPalette();
  const power = 1 - smooth(clamp01((u - 0.81) / 0.1));
  const progress = travel(u, 0.17, 0.33);
  const response = travel(u, 0.5, 0.31);
  const laptop = iso.withFocus(progress >= 0 || response >= 0 ? 1 : 0.4, () =>
    drawLaptop(iso, -4.25, 1.55, t, pal.accent, {
      scale: 1.85,
      activity: power,
      approved: response > 0.75 ? 1 : 0,
    }),
  );
  terminal(iso, 2.48, -2, 1.35, power, Math.floor(clamp01((u - 0.17) / 0.33) * 3));
  const out: Vec3[] = [laptop, [1.65, laptop[1], 0.04], [1.65, -0.89, 0.04]];
  const back: Vec3[] = [
    [1.16, -0.89, 0.04],
    [1.16, laptop[1] - 0.55, 0.04],
    [laptop[0], laptop[1] - 0.55, 0.04],
  ];
  drawOpticalRail(iso, out, {
    progress,
    baseColor: rgba(pal.accent, progress >= 0 ? 1 : 0.25),
    hotColor: pal.ink(1),
    lw: progress >= 0 ? 2.8 : 1.5,
  });
  drawOpticalRail(iso, back, {
    progress: response,
    baseColor: pal.green(response >= 0 ? 1 : 0.25),
    hotColor: pal.ink(1),
    lw: response >= 0 ? 2.8 : 1.5,
  });
  if (progress >= 0) {
    const [x, y] = samplePath3D(out, progress);
    iso.prism(x - 0.35, y - 0.29, 0.05, 0.7, 0.58, 0.08, pal.laptopDeck);
    for (let i = 0; i < 2; i++)
      iso.prism(x - 0.24, y - 0.16 + i * 0.22, 0.14, 0.47 - i * 0.15, 0.08, 0.02, { color: rgba(pal.accent) });
  }
  const mount: Vec3 = [2.48, -0.25, 0.04];
  iso.withFocus(u < 0.17 ? 1 : 0.38, () => drawArtifact(iso, 'dataset', mount, 0.83));
  drawOpticalRail(iso, [mount, [2.48, -0.9, 0.04]], {
    progress: travel(u, 0, 0.17),
    baseColor: pal.cyan(u < 0.17 ? 1 : 0.25),
    hotColor: pal.cyan(1),
    lw: 2,
  });
}

// The two workers share an input and advance in lockstep.
function drawTraining(iso: IsoEngine, u: number) {
  const pal = getIsoPalette();
  const source: Vec3 = [-3.25, 3.25, 0.04];
  iso.withFocus(u >= 0.08 && u < 0.24 ? 1 : 0.38, () => drawArtifact(iso, 'dataset', source, 1.45));
  const rack = iso.withFocus(u >= 0.64 ? 1 : 0.36, () =>
    drawArtifactStore(iso, 3.35, -3.35, u >= 0.88, 'empty'),
  );
  const merge: Vec3 = [1.55, -1.55, 0.04];
  const pct = clamp01((u - 0.24) / 0.4);
  for (const a of [-1.55, 1.55]) {
    const server = iso.withFocus(u < 0.88 ? 1 : 0.4, () =>
      drawGpuServer(iso, a - 0.92, a - 0.68, pal.accent, {
        w: 1.84,
        d: 1.36,
        h: 1.65,
        bladeLevels: [0, 1, 2, 3].map((i) => (u < 0.08 ? 0.55 : clamp01(pct * 4 - i))),
        ledColor: (v) => (v > 0 ? rgba(pal.accent, 0.5 + v * 0.5) : pal.ink(0.24)),
      }),
    );
    const input = server.frontPort;
    const path: Vec3[] =
      a < 0 ? [source, [source[0], 0, 0.04], [a, 0, 0.04], input] : [source, [a, source[1], 0.04], input];
    iso.withFocus(u >= 0.08 && u < 0.24 ? 1 : 0.36, () =>
      drawArtifactPath(iso, 'dataset', path, travel(u, 0.08, 0.16)),
    );
    if (u >= 0.24 && u < 0.64) iso.glowDot3D(input, 3, rgba(pal.accent), { halo: true });
    const output: Vec3 = a < 0 ? server.sidePort : [a, a - 0.68, 0.04];
    drawOpticalRail(iso, [output, merge], {
      baseColor: rgba(pal.accent, u >= 0.64 ? 1 : 0.22),
      hotColor: rgba(pal.accent),
      progress: travel(u, 0.64, 0.1),
      lw: 2,
    });
    if (pct === 1) iso.checkMark([a, a, 2.07], pal.green(1));
  }
  iso.withFocus(u >= 0.64 ? 1 : 0.35, () =>
    drawArtifactPath(
      iso,
      'model',
      [merge, [rack.frontPort[0], merge[1], 0.04], rack.frontPort],
      travel(u, 0.74, 0.14),
    ),
  );
  if (u >= 0.88) drawArtifact(iso, 'model', merge, 0.64);
}

// The same folded file leaves training and enters the artifact store.
function checkpoint(iso: IsoEngine, [x, y, z]: Vec3, s: number) {
  const pal = getIsoPalette();
  const at = (a: number, b: number): Vec3 => [x + a * s, y, z + b * s];
  const paper = pal.light ? '#646976' : '#dedfe6';
  iso.display(at(-0.62, 0), at(0.62, 0), at(-0.62, 1.56), 0.1 * s, { fill: paper });
  iso.display(at(0.24, 1.18), at(0.62, 1.18), at(0.24, 1.56), 0.02 * s, { fill: pal.chassisDark.color });
  iso.prism(x - 0.47 * s, y, z + 0.26 * s, 0.94 * s, 0.05 * s, 0.64 * s, { color: rgba(pal.accent) });
  for (let i = 0; i < 3; i++) {
    iso.prism(
      x + (-0.32 + i * 0.23) * s,
      y + 0.05 * s,
      z + 0.36 * s,
      0.16 * s,
      0.025 * s,
      (0.18 + i * 0.12) * s,
      { color: pal.screenFill },
    );
  }
}

function transfer(iso: IsoEngine, path: Vec3[], u: number, start: number, end: number, file = false) {
  const pal = getIsoPalette();
  const progress = travel(u, start, end - start);
  drawOpticalRail(iso, path, {
    baseColor: u < start ? pal.ink(0.32) : u < end ? rgba(pal.accent) : pal.green(0.75),
    hotColor: pal.ink(1),
    progress,
    lw: u >= start && u < end ? 2.8 : 1.55,
  });
  if (progress < 0) return;
  const point = samplePath3D(path, progress);
  if (file) checkpoint(iso, point, 0.34);
  else iso.glowDot3D(point, 3, rgba(pal.accent), { halo: true });
}

const pipelineTimes = workloads.find((mode) => mode.id === 'workflows')!.stages.map(([at]) => at);
const artifactTimes = workloads.find((mode) => mode.id === 'artifacts')!.stages.map(([at]) => at);

function drawPipeline(iso: IsoEngine, u: number) {
  const pal = getIsoPalette();
  const source: Vec3 = [-3.75, 3.75, 0.04],
    train: Vec3 = [1.4, -1.4, 0.04],
    file: Vec3 = [3.95, -3.95, 0.04];
  const [, prep, join, training, ready] = pipelineTimes;
  const tile = ([x, y]: Vec3, start: number, end: number) => {
    const state = u < start ? pal.ink(0.32) : u < end ? rgba(pal.accent) : pal.green(1);
    iso.prism(x - 0.81, y - 0.81, 0, 1.62, 1.62, 0.17, pal.chassisDark);
    iso.prism(x - 0.79, y - 0.79, 0.17, 1.58, 1.58, 0.045, { color: state });
    iso.prism(x - 0.76, y - 0.76, 0.215, 1.52, 1.52, 0.065, { color: pal.screenFill });
    return state;
  };
  iso.withFocus(u < prep ? 1 : 0.42, () => drawArtifact(iso, 'dataset', source, 1.06));
  if (u >= prep) iso.checkMark([source[0], source[1], 1.14], pal.green(1));
  for (const upper of [true, false]) {
    const node: Vec3 = upper ? [-2.36, -0.94, 0.04] : [0.94, 2.36, 0.04];
    const [x, y] = node;
    transfer(
      iso,
      [source, upper ? [source[0], y, 0.04] : [x, source[1], 0.04], node],
      u,
      0,
      upper ? join : 0.39,
    );
    transfer(iso, [node, upper ? [x, train[1], 0.04] : [train[0], y, 0.04], train], u, join, training);
    const color = tile(node, prep, upper ? join : 0.39);
    if (upper) {
      // A narrowing filter extracts features.
      for (let i = 0; i < 4; i++) {
        const w = 1.26 - i * 0.29;
        iso.prism(x - w / 2, y - 0.52 + i * 0.3, 0.29, w, 0.16, 0.09, { color });
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const row = y - 0.42 + i * 0.42;
        iso.prism(x - 0.12, row - 0.06, 0.29, 0.66, 0.12, 0.07, { color });
        iso.polyLine3D(
          [
            [x - 0.58, row, 0.34],
            [x - 0.43, row + 0.12, 0.34],
            [x - 0.27, row - 0.14, 0.34],
          ],
          { color, lw: 2 },
        );
      }
    }
  }
  const tint = tile(train, join, ready);
  // Illuminate network layers as batches reach the training step.
  const layers = [[-0.5, 0, 0.5], [-0.33, 0.33], [0]];
  const point = (i: number, v: number): Vec3 => [train[0] + (i - 1) * 0.52, train[1] + v, 0.42];
  layers.forEach((layer, i) =>
    layer.forEach((v) => {
      for (const next of layers[i + 1] ?? [])
        iso.polyLine3D([point(i, v), point(i + 1, next)], { color: tint, lw: 1.45 });
      iso.glowDot3D(point(i, v), 3.8, u < training + i * 0.065 ? pal.ink(0.45) : tint, {
        halo: u >= training && u < ready,
      });
    }),
  );
  transfer(iso, [train, [file[0], train[1], 0.04], file], u, training, ready, true);
  iso.withFocus(u >= training ? 1 : 0.23, () => checkpoint(iso, file, 0.74));
  if (u >= ready) iso.checkMark([file[0], file[1], 1.55], pal.green(1));
}

function drawReuse(iso: IsoEngine, u: number) {
  const pal = getIsoPalette();
  const [, saved, deploy, download, done] = artifactTimes;
  const file: Vec3 = [-3.72, 3.72, 0.04];
  iso.withFocus(u < saved ? 1 : 0.4, () => checkpoint(iso, file, 0.76));
  const rack = drawArtifactStore(iso, -0.6, -0.6, u >= saved, 'empty');
  transfer(iso, [file, [rack.frontPort[0], file[1], 0.04], rack.frontPort], u, 0, saved, true);
  const node = iso.withFocus((u >= deploy && u < download) || u >= done ? 1 : 0.38, () =>
    drawGpuServer(iso, 0.38, -4.8, pal.accent, {
      w: 1.8,
      h: 1.75,
      d: 1.38,
      bladeLevels: u >= deploy ? [1, 0.9, 0.82, 1].map((v) => v * clamp01((u - deploy) / 0.16)) : [0, 0, 0, 0],
    }),
  );
  const serve: Vec3 = [node.frontPort[0], -1.22, 0.04];
  transfer(iso, [[-0.6, -1.22, 0.04], serve, node.frontPort], u, deploy, download, true);
  const laptop: Vec3 = [3.45, -0.64, 0.04];
  iso.withFocus(u >= download ? 1 : 0.38, () =>
    drawLaptop(iso, laptop[0], laptop[1] - 0.67, u * WORKLOAD_CYCLE_SEC, pal.accent, {
      scale: 1.2,
      activity: u >= done ? 1 : 0,
      approved: u >= done ? 1 : 0,
    }),
  );
  const agent: Vec3 = [1.6, 3.25, 0.04];
  drawAgent(iso, agents[0], agent[0], agent[1], 1.24, u >= download ? 1 : 0.38);
  const fork: Vec3 = [1.5, 0.9, 0.04];
  transfer(iso, [[0.64, -0.6, 0.04], [fork[0], -0.6, 0.04], fork], u, download, 0.64, true);
  const laptopPort: Vec3 = [laptop[0] + 0.99, laptop[1] + 0.68, 0.04];
  transfer(iso, [fork, [laptopPort[0], fork[1], 0.04], laptopPort], u, 0.64, done, true);
  const copy: Vec3 = [0.05, agent[1], 0.04];
  transfer(iso, [fork, [fork[0], 1.4, 0.04], [copy[0], 1.4, 0.04], copy], u, 0.64, done, true);
  iso.flowLine([copy, agent], { color: u >= done ? pal.green(0.75) : pal.ink(0.32), lw: 1.8 });
  if (u >= saved && u < deploy) iso.glowDot3D(rack.frontPort, 4, rgba(pal.accent), { halo: true });
  if (u >= saved) iso.checkMark([-0.6, -0.6, 1.62], pal.green(1));
  if (u >= download) iso.checkMark([1.28, -4.11, 2.12], pal.green(1));
  if (u >= done) {
    checkpoint(iso, copy, 0.48);
    checkpoint(iso, [laptopPort[0], 0.64, 0.04], 0.44);
  }
}

export function drawWorkModeScene(iso: IsoEngine, t: number, mode: WorkMode) {
  const u = (t / WORKLOAD_CYCLE_SEC) % 1;
  if (mode === 'devpods') drawSync(iso, t, u);
  else if (mode === 'jobs') drawTraining(iso, u);
  else if (mode === 'workflows') drawPipeline(iso, u);
  else drawReuse(iso, u);
}

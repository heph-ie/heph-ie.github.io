import { workloads } from '../data/products';
import { IsoEngine, rgba, smooth, type Vec3 } from './isoEngine';
import {
  clamp01,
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
  const beat = clamp01((u - 0.17) / 0.64) * 3;
  const phase = beat % 1;
  const laptop = drawLaptop(iso, -4.25, 1.55, t, pal.accent, {
    scale: 1.85,
    activity: power,
    approved: phase > 0.83 ? 1 : 0,
  });
  terminal(iso, 2.48, -2, 1.35, power, Math.floor(beat + 0.45));
  const out: Vec3[] = [laptop, [0.34, laptop[1], 0.04], [0.34, -1.65, 0.04], [0.86, -1.65, 0.04]];
  const back: Vec3[] = [
    [0.86, -2.2, 0.04],
    [-0.26, -2.2, 0.04],
    [-0.26, laptop[1] - 0.55, 0.04],
    [laptop[0], laptop[1] - 0.55, 0.04],
  ];
  const progress = travel(phase, 0, 0.55);
  drawOpticalRail(iso, out, { progress, baseColor: rgba(pal.accent, 0.65), hotColor: rgba(pal.accent), lw: 2 });
  drawOpticalRail(iso, back, {
    progress: travel(phase, 0.55, 0.45),
    baseColor: pal.green(0.55),
    hotColor: pal.green(1),
    lw: 2,
  });
  if (progress >= 0) {
    const [x, y] = samplePath3D(out, progress);
    iso.prism(x - 0.35, y - 0.29, 0.05, 0.7, 0.58, 0.08, pal.laptopDeck);
    for (let i = 0; i < 2; i++)
      iso.prism(x - 0.24, y - 0.16 + i * 0.22, 0.14, 0.47 - i * 0.15, 0.08, 0.02, { color: rgba(pal.accent) });
  }
  const mount: Vec3 = [2.48, -0.25, 0.04];
  drawArtifact(iso, 'dataset', mount, 0.83);
  drawOpticalRail(iso, [mount, [2.48, -0.9, 0.04]], {
    progress: travel(u, 0, 0.17),
    baseColor: pal.cyan(0.6),
    hotColor: pal.cyan(1),
    lw: 2,
  });
}

// The two workers share an input and advance in lockstep.
function drawTraining(iso: IsoEngine, u: number) {
  const pal = getIsoPalette();
  const source: Vec3 = [-3.25, 3.25, 0.04];
  drawArtifact(iso, 'dataset', source, 1.45);
  const rack = drawArtifactStore(iso, 3.35, -3.35, u >= 0.88, 'empty');
  const merge: Vec3 = [1.55, -1.55, 0.04];
  const pct = clamp01((u - 0.24) / 0.4);
  for (const a of [-1.55, 1.55]) {
    const server = drawGpuServer(iso, a - 0.92, a - 0.68, pal.accent, {
      w: 1.84,
      d: 1.36,
      h: 1.65,
      bladeLevels: [0, 1, 2, 3].map((i) => clamp01(pct * 4 - i)),
      ledColor: (v) => (v > 0 ? rgba(pal.accent, 0.5 + v * 0.5) : pal.ink(0.24)),
    });
    const input: Vec3 = a < 0 ? [a - 0.92, a, 0.04] : server.frontPort;
    drawArtifactPath(
      iso,
      'dataset',
      [source, a < 0 ? [source[0], a, 0.04] : [a, source[1], 0.04], input],
      travel(u, 0.08, 0.16),
    );
    const output: Vec3 = a < 0 ? server.sidePort : [a, a - 0.68, 0.04];
    drawOpticalRail(iso, [output, merge], {
      baseColor: rgba(pal.accent, 0.55),
      hotColor: rgba(pal.accent),
      progress: travel(u, 0.64, 0.1),
      lw: 2,
    });
    if (pct === 1) iso.checkMark([a, a, 2.07], pal.green(1));
  }
  drawArtifactPath(
    iso,
    'model',
    [merge, [merge[0], rack.leftPort[1], 0.04], rack.leftPort],
    travel(u, 0.74, 0.14),
  );
  if (u >= 0.88) drawArtifact(iso, 'model', merge, 0.64);
}

// Each slider pair represents one configuration in search.yaml.
const trials = [
  { rate: 0.01, batch: 32, end: 0.46, accuracy: 0.78 },
  { rate: 0.001, batch: 64, end: 0.66, accuracy: 0.94 },
  { rate: 0.0001, batch: 128, end: 0.53, accuracy: 0.69 },
];
const best = Math.max(...trials.map((trial) => trial.accuracy));

function drawSearch(iso: IsoEngine, u: number) {
  const pal = getIsoPalette();
  const data: Vec3 = [-3.65, 3.65, 0.04];
  const model: Vec3 = [3.65, -3.65, 0.04];
  drawArtifact(iso, 'dataset', data, 1.28);
  const selected = u >= 0.83;
  trials.forEach(({ rate, batch, end, accuracy }, i) => {
    const a = (i - 1) * 2.1;
    const node: Vec3 = [a, a, 0.04];
    const winner = selected && accuracy === best;
    const tint = winner ? pal.green(1) : rgba(pal.accent, selected ? 0.42 : 1);
    const input: Vec3[] =
      i === 1
        ? [data, [-3.65, 1.1, 0.04], [0, 1.1, 0.04], node]
        : [data, i === 0 ? [data[0], a, 0.04] : [a, data[1], 0.04], node];
    const output: Vec3[] =
      i === 1
        ? [node, [0, -1.1, 0.04], [3.65, -1.1, 0.04], model]
        : [node, i === 0 ? [a, model[1], 0.04] : [model[0], a, 0.04], model];
    drawArtifactPath(iso, 'dataset', input, travel(u, 0, 0.2));
    drawOpticalRail(iso, output, {
      baseColor: winner ? tint : pal.ink(0.33),
      hotColor: tint,
      progress: travel(u, 0.66, 0.17),
      lw: winner ? 2.6 : 1.5,
    });
    iso.prism(a - 0.91, a - 0.77, 0, 1.82, 1.54, 0.24, pal.chassis);
    iso.prism(a - 0.83, a - 0.69, 0.24, 1.66, 1.38, 0.04, { color: pal.screenFill });
    // Logarithmic learning rate and batch size controls on each training node.
    [(Math.log10(rate) + 4) / 2, Math.log2(batch / 32) / 2].forEach((setting, j) => {
      const y = a - 0.33 + j * 0.58;
      iso.prism(a - 0.64, y - 0.055, 0.28, 1.28, 0.11, 0.035, pal.laptopDeck);
      iso.prism(a - 0.66 + setting * 1.06, y - 0.15, 0.315, 0.26, 0.3, 0.12, {
        color: j ? pal.cyan(1) : rgba(pal.accent),
      });
    });
    const progress = clamp01((u - 0.2) / (end - 0.2));
    if (progress > 0) iso.prism(a - 0.72, a + 0.77, 0.075, 1.44 * progress, 0.032, 0.09, { color: tint });
    if (u >= end) iso.checkMark([a, a, 0.83], pal.green(1));
  });
  drawRanking(iso, model, u);
}

// Reuse the winning trial and its podium across the two examples.
function drawRanking(iso: IsoEngine, [x, y, z]: Vec3, u: number, next = false) {
  const pal = getIsoPalette();
  const scores = next ? [0.82, 0.87, 0.96] : trials.map((t) => t.accuracy);
  const highest = Math.max(...scores);
  scores.forEach((score, i) => {
    const winner = u >= 0.83 && score === highest;
    const tint = winner ? pal.green(1) : rgba(pal.accent, u >= 0.83 ? 0.42 : 1);
    const barX = x + (i - 1) * 0.58;
    const height = 0.09 + 1.6 * score * smooth(clamp01((u - 0.66) / 0.17));
    iso.prism(barX - 0.22, y - 0.25, z, 0.44, 0.5, height, { color: u < 0.66 ? pal.chassis.color : tint });
    if (winner) drawArtifact(iso, next ? 'version' : 'model', [barX, y, z + height], 0.76);
  });
}

function drawReuse(iso: IsoEngine, u: number) {
  const pal = getIsoPalette();
  const podium: Vec3 = [-3.65, 3.65, 0.04];
  const rack = drawArtifactStore(iso, -0.84, -0.84, u >= 0.22, u >= 0.82 ? 'version' : 'empty');
  const next = u >= 0.6;
  drawRanking(iso, podium, 1, next);
  const upload: Vec3[] = [podium, [podium[0], rack.leftPort[1], 0.04], rack.leftPort];
  drawArtifactPath(iso, next ? 'version' : 'model', upload, travel(u, next ? 0.6 : 0, 0.22));

  // Both readers stay wired to the original slot when the second slot fills.
  const first: Vec3 = [0.78, 0.78, 0.04];
  const second: Vec3 = [-0.38, 1.94, 0.04];
  for (const slot of [first, second]) {
    const saved = u >= (slot === first ? 0.22 : 0.82);
    iso.prism(slot[0] - 0.51, slot[1] - 0.51, 0, 1.02, 1.02, 0.09, pal.chassisDark);
    iso.flowLine([rack.frontPort, [rack.frontPort[0], slot[1], 0.04], slot], {
      color: saved ? rgba(pal.accent) : pal.ink(0.32),
      lw: 1.7,
    });
    if (saved) drawArtifact(iso, slot === first ? 'model' : 'version', [slot[0], slot[1], 0.1], 0.92);
  }

  terminal(iso, 1.45, -4.45, 0.88, u >= 0.38 ? 1 : 0, 2);
  drawGpuServer(iso, 3.55, -2.1, pal.accent, {
    w: 1.8,
    h: 1.8,
    d: 1.32,
    bladeLevels: u >= 0.56 ? [1, 0.82, 0.94, 0.76] : [0, 0, 0, 0],
  });
  const readers: { mount: Vec3; port: Vec3; start: number }[] = [
    { mount: [0.78, -2.84, 0.04], port: [0.78, -3.74, 0.04], start: 0.22 },
    { mount: [4.45, 0.22, 0.04], port: [4.45, -0.78, 0.04], start: 0.4 },
  ];
  for (const { mount, port, start } of readers) {
    const path: Vec3[] = [first, [mount[0], first[1], 0.04], mount];
    const mounted = u >= start + 0.16;
    drawArtifactPath(iso, 'model', path, travel(u, start, 0.16));
    iso.flowLine([mount, port], { color: mounted ? pal.green(0.9) : pal.ink(0.32), lw: 2 });
    if (mounted) {
      drawArtifact(iso, 'model', mount, 0.75);
      iso.checkMark([mount[0], mount[1], 1.1], pal.green(1));
    }
  }
}

export function drawWorkModeScene(iso: IsoEngine, t: number, mode: WorkMode) {
  const u = (t / WORKLOAD_CYCLE_SEC) % 1;
  if (mode === 'devpods') drawSync(iso, t, u);
  else if (mode === 'jobs') drawTraining(iso, u);
  else if (mode === 'workflows') drawSearch(iso, u);
  else drawReuse(iso, u);
}

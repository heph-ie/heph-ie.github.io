import { IsoEngine, type Vec3 } from './isoEngine';
import {
  agents,
  drawAgent,
  drawScheduler,
  drawRequest,
  requests,
  samplePath3D,
  drawArtifactPath,
  drawArtifactStore,
  drawGpuServer,
  drawOpticalRail,
  getIsoPalette,
  travel,
} from './isoHardware';

export const OVERVIEW_CAMERA = { cx: -0.24, cy: 0.54, cz: 0.65 };

export const submissions = requests.map(({ command }, i) => ({
  command,
  x: -5,
  y: 3.15 + (1.5 - i) * 2.05,
}));

// A training job occupies two hosts. The checks wait for its saved model.
const [test, pod, checks, train] = [0, 1, 2, 3];
const order = [train, test, checks, pod];
const dispatch = [6, 14, 11.6, 2];

export function drawCompleteSystem(iso: IsoEngine, t: number, step: number, focus: number, still = false) {
  const pal = getIsoPalette();
  const clock = still ? 10.6 : (t + (step === 1 ? 1 : step === 2 ? 9.8 : 8)) % 16;
  const speaker = order[Math.floor(clock / 4)];
  const phase = (clock % 4) / 4;
  const lanes = [-4.4, -2.1, 0.2];
  const released = clock >= 11.5;
  const routes = [[train], [released ? checks : train], [pod, test]];
  const queue = order.filter((owner, i) => clock >= i * 4 + 1.2 && clock < dispatch[owner]);
  const pulse = Math.max(...dispatch.map((start) => Math.max(0, 1 - Math.abs(clock - start) * 2)));
  const testing = clock >= 7.2 && clock < 11.5;
  const training = clock >= 3.2 && !released;
  const checking = clock >= 12.8;
  const session = clock < 13.8 || clock >= 15.2;
  const weight = (i: number) => 1 - focus * Math.min(1, Math.abs(step - i)) * 0.76;
  const bus: Vec3 = [-3.35, 1.45, 0.04];
  let scheduler!: ReturnType<typeof drawScheduler>;
  iso.withFocus(Math.max(weight(0), weight(1)), () => {
    scheduler = drawScheduler(iso, -0.9, bus[1], queue, routes.slice().reverse(), pulse);
  });
  const entry = scheduler.input;
  const trunk = { color: pal.ink(0.42), lw: 1.5 };

  iso.withFocus(weight(0), () => {
    const inputs = agents.map((agent, i) => drawAgent(iso, agent, submissions[i].x, submissions[i].y, 1.18));
    iso.flowLine(
      [
        [bus[0], inputs[0][1], 0.04],
        [bus[0], inputs[3][1], 0.04],
      ],
      trunk,
    );
    iso.flowLine([bus, entry], trunk);
    inputs.forEach((port, i) => {
      const join: Vec3 = [bus[0], port[1], 0.04];
      const color = agents[i].color;
      iso.flowLine([port, join], { color, lw: 1.6, alpha: 0.65 });
      iso.glowDot3D(join, 2, color);
      const path = [port, join, bus, entry];
      const progress = i === speaker ? travel(phase, 0, 0.3) : -1;
      drawOpticalRail(iso, path, { baseColor: 'rgba(0,0,0,0)', hotColor: color, progress, lw: 1.8 });
      if (progress >= 0) drawRequest(iso, i, samplePath3D(path, progress), 0.57);
      if (i === pod && session)
        drawOpticalRail(iso, path.reverse(), {
          baseColor: 'rgba(0,0,0,0)',
          hotColor: color,
          progress: (clock % 4) / 4,
          lw: 1.6,
        });
    });
  });

  iso.withFocus(weight(1), () => {
    lanes.forEach((y, i) => {
      const port = scheduler.outputs[lanes.length - 1 - i];
      routes[i].forEach((owner, j) => {
        const shift = j * 0.24;
        const turn = 0.7 + i * 0.42 + shift;
        const path: Vec3[] = [
          port,
          [port[0], port[1] + shift, 0.04],
          [turn, port[1] + shift, 0.04],
          [turn, y + shift, 0.04],
          [2.18, y + shift, 0.04],
        ];
        const progress = travel(clock, dispatch[owner], 1.2);
        const busy = owner === train ? training : owner === test ? testing : owner === pod ? session : checking;
        const color = agents[owner].color;
        const active = busy || progress >= 0;
        drawOpticalRail(iso, path, {
          baseColor: active ? color : pal.ink(0.3),
          hotColor: pal.ink(1),
          progress,
          lw: active ? 1.85 : 1.2,
        });
        if (progress >= 0) drawRequest(iso, owner, samplePath3D(path, progress), 0.52);
        if (owner === pod && session)
          drawOpticalRail(iso, path.reverse(), {
            baseColor: 'rgba(0,0,0,0)',
            hotColor: pal.ink(1),
            progress: ((clock + 2) % 4) / 4,
            lw: 1.4,
          });
      });
    });
  });

  iso.withFocus(Math.max(weight(1), weight(2)), () => {
    const rack = drawArtifactStore(iso, 6.68, lanes[1], still || released);
    const junction: Vec3 = [4.48, lanes[1], 0.04];
    lanes.forEach((y, i) => {
      const slots =
        i === 2
          ? [session ? pod : -1, session ? pod : -1, testing ? test : -1, -1]
          : Array(4).fill(training ? train : i === 1 && checking ? checks : -1);
      const output = drawGpuServer(iso, 2.18, y - 0.56, pal.accent, {
        w: 1.48,
        d: 1.12,
        h: 1.46,
        dim: slots.every((owner) => owner < 0) ? 0.44 : 0,
        bladeLevels: slots.map((owner, b) => (owner < 0 ? 0 : 0.8 + 0.17 * Math.sin(clock * 3 + b))),
        ledColor: (_, b) => agents[slots[b]]?.color ?? pal.ink(0.22),
      }).sidePort;
      const path: Vec3[] = [output, [junction[0], y, 0.04]];
      if (i !== 1) path.push(junction);
      path.push(rack.leftPort);
      if (i === 0) {
        drawArtifactPath(iso, 'model', path, still ? 0.45 : travel(clock, 10, 1.5));
        if (clock >= 3.2 && clock < 4.5)
          drawArtifactPath(iso, 'dataset', path.reverse(), travel(clock, 3.2, 1.3));
      } else if (i === 1)
        drawArtifactPath(iso, 'model', path.reverse(), still ? 0.75 : travel(clock, 12.8, 1.4));
      else iso.flowLine(path.slice(0, 2), trunk);
    });
    iso.flowLine(
      [
        [junction[0], lanes[0], 0.04],
        [junction[0], lanes[2], 0.04],
      ],
      trunk,
    );
    iso.glowDot3D(junction, 2.2, pal.ink(0.8));
  });
  return { speaker, phase };
}

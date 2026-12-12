import { IsoEngine, rgba, smooth, type Vec3 } from './isoEngine';
import {
  clamp01,
  agents,
  drawScheduler,
  drawRequest,
  samplePath3D,
  drawAgent,
  drawGpuServer,
  drawOpticalRail,
  getIsoPalette,
} from './isoHardware';

export type EvolutionPhaseId = 'early' | 'modern' | 'agentic';
export const EVOLUTION_PHASES: EvolutionPhaseId[] = ['early', 'modern', 'agentic'];

export const EVOLUTION_CAMERA = { cx: 1.52, cy: -0.53, cz: 0.55, zoom: 1 };

// Each row contains the agents allocated to one host. Small jobs share a host,
// while both replicas of the last job run on separate hosts.
const allocations = [[0], [1, 2], [3], [3]];

export function drawEvolutionScene(iso: IsoEngine, t: number, stageVal: number): void {
  const pal = getIsoPalette();
  const accent = pal.accent;

  const wEarly = smooth(1 - clamp01(stageVal));
  const wModern = stageVal <= 1 ? smooth(clamp01(stageVal)) : 1 - smooth(clamp01((stageVal - 1.08) / 0.38)); // fully gone by 1.46
  const wAgentic = smooth(clamp01((stageVal - 1.54) / 0.38)); // enters cleanly at 1.54..1.92

  // Move along the projected horizontal axis to open a routing channel.
  const spread = 1.95 * wAgentic;
  const srvX = 4.35 + spread;
  const srvW = 1.28;
  const srvD = 0.96;
  const srvH = 1.3;
  const serverYs = [1.85, -0.05, -1.95, -3.85];

  const srvIn = (i: number): Vec3 => [srvX, serverYs[i] - spread + srvD / 2, 0.04];
  // The same agents request the same pool in all three views.
  const ports = agents.map((agent, i) =>
    drawAgent(iso, agent, -1.59 - spread, serverYs[i] + srvD / 2 + spread, 1.04),
  );

  if (wAgentic > 0.03) {
    iso.withFocus(wAgentic, () => {
      const midY = (serverYs[1] + serverYs[2] + srvD) / 2;
      const queue = agents.map((_, i) => (Math.floor(t / 0.8) + i) % agents.length);
      const { input, outputs } = drawScheduler(iso, 1.5, midY, queue, allocations, 1 - ((t / 0.8) % 1));
      const ingress: Vec3 = [(ports[0][0] + input[0]) / 2, midY, 0.04];
      const trunk = { color: pal.ink(0.43), lw: 1.3 };
      iso.flowLine(
        [
          [ingress[0], ports[0][1], 0.04],
          [ingress[0], ports[3][1], 0.04],
        ],
        trunk,
      );
      iso.flowLine([ingress, input], trunk);
      const send = (path: Vec3[], agent: number, outgoing: boolean) => {
        const phase = (t / 3.2 + 1.5 - agent / agents.length) % 1;
        if (outgoing !== phase >= 0.5) return;
        if (outgoing) drawRequest(iso, agent, samplePath3D(path, (phase * 2) % 1), 0.43);
        drawOpticalRail(iso, path, {
          baseColor: 'rgba(0,0,0,0)',
          hotColor: agents[agent].color,
          progress: (phase * 2) % 1,
          tail: 0.26,
          lw: 1.6,
        });
      };
      ports.forEach((port, i) => {
        const left: Vec3 = [ingress[0], port[1], port[2]];
        iso.flowLine([port, left], trunk);
        iso.glowDot3D(left, 1.6, trunk.color);
        send([port, left, ingress, input], i, false);
      });
      allocations.forEach((owners, i) => {
        const server = srvIn(i);
        const port = outputs[i];
        // Back rows turn first. Shared jobs have separate adjacent tracks.
        owners.forEach((agent, j) => {
          const offset = ((owners.length - 1) / 2 - j) * 0.23;
          const turn = port[0] + 0.46 + (allocations.length - 1 - i) * 0.61 + offset;
          const startY = port[1] + offset;
          const endY = server[1] + offset;
          const path: Vec3[] = [
            port,
            [port[0], startY, port[2]],
            [turn, startY, port[2]],
            [turn, endY, server[2]],
            [server[0], endY, server[2]],
          ];
          iso.flowLine(path, { color: agents[agent].color, lw: 1.75, alpha: 0.75 });
          send(path, agent, true);
        });
      });
    });
  }

  // Hold capacity constant so utilization can be compared across stages.
  serverYs.forEach((sy, i) => {
    const sx = srvX;
    const earlyLvl = [0, 1, 2, 3].map((b) => (b === 0 ? 0.65 + 0.18 * Math.sin(t * 1.4 + i) : 0.03));
    const modernLvl = [0, 1, 2, 3].map((b) => (i === 1 ? 1 : i === 3 && b < 2 ? 0.65 : 0));
    const agenticLvl = [0, 1, 2, 3].map((b) => {
      const owners = allocations[i];
      const owner = owners[Math.floor((b * owners.length) / 4)];
      // Release a slot just before its next request arrives. Both replicas move together.
      const phase = (t / 3.2 + 1.5 - owner / agents.length) % 1;
      const occupied = 1 - smooth(clamp01((phase - 0.72) / 0.12)) + smooth(clamp01((phase - 0.94) / 0.06));
      return occupied * (0.58 + 0.38 * Math.abs(Math.sin(t * 2.8 + owner + b * 0.85)));
    });

    const bladeLevels = [0, 1, 2, 3].map((b) =>
      clamp01(earlyLvl[b]! * wEarly + modernLvl[b]! * wModern + agenticLvl[b]! * wAgentic),
    );
    const dim = i % 2 === 0 ? 0.58 * wModern : 0;

    let ledColor: ((lvl: number, blade: number) => string) | undefined;
    if (wEarly > 0.45) {
      ledColor = () => agents[i].color;
    } else if (wModern > 0.45 && i === 1) {
      ledColor = (lvl) => pal.red(0.5 + lvl * 0.5);
    } else if (wAgentic > 0.45) {
      const owners = allocations[i];
      ledColor = (_, blade) => agents[owners[Math.floor((blade * owners.length) / 4)]].color;
    }

    drawGpuServer(iso, sx, sy - spread, accent, {
      w: srvW,
      d: srvD,
      h: srvH,
      blades: 4,
      bladeLevels,
      ledColor,
      dim,
    });
  });

  if (wEarly > 0.03) {
    ports.forEach((port, i) => {
      const path = [port, srvIn(i)];
      const prog = ((t * 0.28 + i * 0.45) % 1.35) - 0.15;
      drawOpticalRail(iso, path, {
        baseColor: pal.ink(0.22 * wEarly),
        hotColor: agents[i].color,
        progress: prog >= 0 && prog <= 1 ? prog : -1,
        tail: 0.25,
        lw: 1.2,
      });
    });
  }

  if (wModern > 0.03) {
    // Three submitters share a single saturated GPU host.
    const target = srvIn(1);
    const join: Vec3 = [1.55, target[1], 0.04];
    const beat = t / 1.2;
    const phase = beat % 1;
    const rail = {
      baseColor: pal.ink(0.42 * wModern),

      lw: 1.4,
    };

    for (const i of [0, 1, 2, 3]) {
      const source = ports[i];
      const path: Vec3[] =
        i === 3 ? [source, srvIn(i)] : i === 1 ? [source, join] : [source, [join[0], source[1], join[2]], join];
      drawOpticalRail(iso, path, {
        ...rail,
        hotColor: agents[i].color,
        progress: i === 3 ? (t / 1.7) % 1 : ((beat + i) % 3) / 3,
        tail: 0.25,
      });
    }

    // Each arrival advances the queue by one slot. The head enters the host first.
    iso.flowLine([join, target], { color: pal.red(0.48 * wModern), lw: 1.5 });
    const pitch = (target[0] - join[0]) / 5;
    for (let slot = 0; slot < 5; slot++) {
      const advance = smooth(clamp01((phase - (4 - slot) * 0.06) / 0.38));
      const x = join[0] + (slot + advance) * pitch;
      const size = 0.31 * (slot === 0 ? advance : slot === 4 ? 1 - advance : 1);
      if (size < 0.01) continue;
      iso.prism(x - size / 2, join[1] - size / 2, 0.04, size, size, size * 0.7, {
        color: rgba(accent, 1),
        alpha: wModern,
      });
    }
  }
}

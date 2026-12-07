import { IsoEngine, rgba, smooth, type Vec3 } from './isoEngine';
import {
  clamp01,
  drawAgentBot,
  drawGpuServer,
  drawLaptop,
  drawOpticalRail,
  getIsoPalette,
  lerp,
} from './isoHardware';

export type EvolutionPhaseId = 'early' | 'modern' | 'agentic';
export const EVOLUTION_PHASES: EvolutionPhaseId[] = ['early', 'modern', 'agentic'];

export const EVOLUTION_CAMERAS = [
  { cx: 1.4, cy: 0.55, cz: 0.5, zoom: 1.36 }, // Early
  { cx: 1.65, cy: -0.75, cz: 0.5, zoom: 1.15 }, // Modern
  { cx: 1.1, cy: -0.95, cz: 0.55, zoom: 1.0 }, // Agentic
];

const epochHash = (epoch: number, salt: number): number => {
  const x = Math.sin(epoch * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function evolutionCameraAt(stageVal: number) {
  const clamped = Math.max(0, Math.min(2, stageVal));
  const i0 = Math.floor(clamped);
  const i1 = Math.min(2, i0 + 1);
  const f = smooth(clamped - i0);
  const c0 = EVOLUTION_CAMERAS[i0]!;
  const c1 = EVOLUTION_CAMERAS[i1]!;
  return {
    cx: lerp(c0.cx, c1.cx, f),
    cy: lerp(c0.cy, c1.cy, f),
    cz: lerp(c0.cz, c1.cz, f),
    zoom: lerp(c0.zoom, c1.zoom, f),
  };
}

/**
 * 2.5D physical hardware evolution:
 * Early (1:1 static binding) -> Modern (unmanaged contention) -> Agentic (1 Laptop -> 2..5 Robot Agents -> Compact Scheduler -> Elastic 3..6 GPUs).
 */
export function drawEvolutionScene(iso: IsoEngine, t: number, stageVal: number): void {
  const pal = getIsoPalette();
  const accent = pal.accent;

  const wEarly = smooth(1 - clamp01(stageVal));
  const wModern =
    stageVal <= 1
      ? smooth(clamp01(stageVal))
      : 1 - smooth(clamp01((stageVal - 1.08) / 0.38)); // fully gone by 1.46
  const wAgentic = smooth(clamp01((stageVal - 1.54) / 0.38)); // enters cleanly at 1.54..1.92

  const srvX = 4.35;
  const srvW = 1.28;
  const srvD = 0.96;
  const srvH = 1.3;
  const serverYs = [1.85, -0.05, -1.95, -3.85];

  const lapX = lerp(-2.15, -3.15, wAgentic);
  const allLapYs = [1.65, -0.25, -2.15, -4.05];
  const mainLapY = lerp(allLapYs[0]!, -1.15, wAgentic);

  drawLaptop(iso, lapX, mainLapY, t, accent, {
    scale: 0.62,
    activity: lerp(0.45, 0.9, clamp01(stageVal * 0.6)),
    approved: wAgentic * (0.45 + 0.25 * Math.sin(t * 2.4)),
  });

  const lap1Alpha = clamp01(wEarly + wModern);
  if (lap1Alpha > 0.06) {
    drawLaptop(iso, lapX, allLapYs[1]!, t + 0.7, accent, {
      scale: 0.62 * (0.55 + 0.45 * lap1Alpha),
      activity: lerp(0.42, 0.78, wModern) * lap1Alpha,
    });
  }
  [2, 3].forEach((slot) => {
    if (wModern > 0.06) {
      drawLaptop(iso, lapX, allLapYs[slot]!, t + slot * 0.7, accent, {
        scale: 0.62 * (0.55 + 0.45 * wModern),
        activity: (0.65 + 0.25 * Math.sin(t * 2.2 + slot)) * wModern,
      });
    }
  });

  // Compact 2.5D SCHEDULER node (same scale as a Robot Agent)
  const schedX = 1.45;
  const schedY = -1.25;
  const schedW = 0.74;
  const schedD = 0.74;
  const schedH = 0.68 * wAgentic;

  const EPOCH = 6.5;
  const epRaw = t / EPOCH;
  const ep0 = Math.floor(epRaw);
  const epBlend = smooth(clamp01((epRaw - ep0 - 0.75) / 0.25));

  if (wAgentic > 0.03) {
    const count0 = 2 + Math.floor(epochHash(ep0, 5) * 4);
    const count1 = 2 + Math.floor(epochHash(ep0 + 1, 5) * 4);

    const agentX = -0.95;
    const agentYs = [-3.05, -2.0, -0.95, 0.1, 1.15];
    const lapOut: Vec3 = [lapX + 1.02, mainLapY + 0.36, 0.04];
    const lapBusX = lapX + 1.55;
    const schedIn: Vec3 = [schedX, schedY + schedD * 0.5, 0.04];
    const agentOutBusX = schedX - 0.55;

    agentYs.forEach((ay, idx) => {
      const aVis = lerp(idx < count0 ? 1 : 0, idx < count1 ? 1 : 0, epBlend) * wAgentic;
      if (aVis <= 0.04) return;

      const botIn: Vec3 = [agentX + 0.06, ay + 0.32, 0.04];
      const inPath: Vec3[] = [lapOut, [lapBusX, lapOut[1], 0.04], [lapBusX, botIn[1], 0.04], botIn];
      drawOpticalRail(iso, inPath, {
        baseColor: pal.ink(0.2 * aVis),
        hotColor: idx % 2 === 0 ? rgba(accent, 0.9 * aVis) : pal.green(0.88 * aVis),
        progress: (t * 0.7 + idx * 0.21) % 1,
        tail: 0.32,
        lw: 1.15,
        overlay: true,
        dotRadius: 2.0,
      });

      drawAgentBot(iso, agentX, ay, t, accent, aVis, idx, 0.74);

      const botOut: Vec3 = [agentX + 0.62, ay + 0.32, 0.04];
      const outPath: Vec3[] = [
        botOut,
        [agentOutBusX, botOut[1], 0.04],
        [agentOutBusX, schedIn[1], 0.04],
        schedIn,
      ];
      drawOpticalRail(iso, outPath, {
        baseColor: pal.ink(0.2 * aVis),
        hotColor: idx % 2 === 0 ? rgba(accent, 0.94 * aVis) : pal.green(0.92 * aVis),
        progress: (t * 0.78 + idx * 0.19) % 1,
        tail: 0.34,
        lw: 1.2,
        overlay: true,
        dotRadius: 2.1,
      });
    });

    iso.prism(schedX, schedY, 0, schedW, schedD, schedH, {
      ...pal.chassis,
      stroke: rgba(accent, (0.55 + 0.35 * wAgentic) * wAgentic),
      alpha: wAgentic,
    });

    if (wAgentic > 0.3) {
      iso.panel(schedX, schedY, 0, schedW, schedD, schedH, 'top', {
        u0: 0.16,
        u1: 0.84,
        v0: 0.16,
        v1: 0.84,
        fill: pal.panelRecess,
        stroke: rgba(accent, 0.55 * wAgentic),
        lw: 0.9,
        alpha: wAgentic,
      });
      iso.dot(schedX, schedY, 0, schedW, schedD, schedH, 'left', 0.32, 0.5, {
        r: 1.8,
        fill: pal.green(0.95 * wAgentic),
      });
      iso.dot(schedX, schedY, 0, schedW, schedD, schedH, 'left', 0.68, 0.5, {
        r: 1.8,
        fill: rgba(accent, 0.95 * wAgentic),
      });
      iso.label3D([schedX + schedW * 0.5, schedY - 0.32, schedH + 0.16], 'SCHEDULER', {
        color: rgba(accent, 0.95 * wAgentic),
        size: 9,
        align: 'center',
      });
    }
  }

  // Elastic GPU Servers: 4 fixed in Early/Modern, scaling 3..6 in Agentic
  const srvCount0 = 3 + Math.floor(epochHash(ep0, 8) * 4);
  const srvCount1 = 3 + Math.floor(epochHash(ep0 + 1, 8) * 4);
  const allServerSlots: Array<[number, number]> = [
    [srvX, serverYs[0]!],
    [srvX, serverYs[1]!],
    [srvX, serverYs[2]!],
    [srvX, serverYs[3]!],
    [srvX + 1.65, serverYs[1]!],
    [srvX + 1.65, serverYs[2]!],
  ];

  allServerSlots.forEach(([sx, sy], i) => {
    const isExtra = i >= 4;
    const elasticVis = lerp(i < srvCount0 ? 1 : 0, i < srvCount1 ? 1 : 0, epBlend);
    const vis = isExtra ? elasticVis * wAgentic : lerp(1, elasticVis, wAgentic);
    if (vis <= 0.03) return;

    if (wAgentic > 0.25 && vis < 0.92) {
      iso.polyLine3D(
        [
          [sx, sy, 0.02],
          [sx + srvW, sy, 0.02],
          [sx + srvW, sy + srvD, 0.02],
          [sx, sy + srvD, 0.02],
          [sx, sy, 0.02],
        ],
        { color: rgba(accent, 0.28 * (1 - vis) * wAgentic), lw: 0.9, dash: [4, 4] },
      );
    }

    const earlyLvl = [0, 1, 2, 3].map((b) =>
      i < 2 && b === 0 ? 0.65 + 0.18 * Math.sin(t * 1.4 + i) : 0.03,
    );
    const modernLvl = [0, 1, 2, 3].map((b) =>
      i < 2
        ? clamp01(0.9 - 0.12 * Math.sin(t * 5.2 + i + b))
        : i === 2 && b < 2
          ? 0.65
          : 0.04,
    );
    const agenticLvl = [0, 1, 2, 3].map((b) =>
      clamp01(0.58 + 0.38 * Math.abs(Math.sin(t * 2.8 + i * 1.1 + b * 0.85))),
    );

    const bladeLevels = [0, 1, 2, 3].map((b) =>
      clamp01((earlyLvl[b]! * wEarly + modernLvl[b]! * wModern + agenticLvl[b]! * wAgentic) * vis),
    );
    const dim = Math.max(
      (i >= 2 ? 0.52 : 0) * wEarly + (i === 3 ? 0.45 : 0) * wModern,
      (1 - vis) * 0.85,
    );

    let ledColor: ((lvl: number) => string) | undefined;
    if (wModern > 0.45 && i < 2) {
      ledColor = (lvl) => pal.red(0.5 + lvl * 0.5);
    } else if (wAgentic > 0.45) {
      ledColor = (lvl) =>
        (i + Math.floor(t * 0.6)) % 2 === 0
          ? rgba(accent, 0.45 + lvl * 0.55)
          : pal.green(0.42 + lvl * 0.55);
    }

    drawGpuServer(iso, sx, sy, accent, {
      w: srvW,
      d: srvD,
      h: Math.max(0.18, srvH * vis),
      blades: 4,
      bladeLevels,
      ledColor,
      dim,
    });

    if (!isExtra) {
      const srvLabel =
        wEarly > 0.5 && i >= 2
          ? `SERVER 0${i + 1} · IDLE`
          : wModern > 0.5 && i < 2
            ? `SERVER 0${i + 1} · CONTENDED`
            : `SERVER 0${i + 1}`;
      iso.label3D([sx + srvW + 0.18, sy + srvD * 0.5, 0.12], srvLabel, {
        color:
          wModern > 0.5 && i < 2
            ? pal.red(0.9)
            : wEarly > 0.5 && i >= 2
              ? pal.ink(0.32)
              : pal.labelMuted,
        size: 9,
        align: 'left',
        alpha: vis,
      });
    }
  });

  const lapPort = (li: number): Vec3 => [lapX + 1.02, allLapYs[li]! + 0.36, 0.04];
  const srvIn = (si: number): Vec3 => [srvX, serverYs[si]! + srvD * 0.5, 0.04];

  if (wEarly > 0.03) {
    [0, 1].forEach((i) => {
      const p0 = i === 0 ? ([lapX + 1.02, mainLapY + 0.36, 0.04] as Vec3) : lapPort(i);
      const p1 = srvIn(i);
      const midX = 1.2;
      const path: Vec3[] = [p0, [midX, p0[1], 0.04], [midX, p1[1], 0.04], p1];
      const prog = ((t * 0.28 + i * 0.45) % 1.35) - 0.15;
      drawOpticalRail(iso, path, {
        baseColor: pal.ink(0.22 * wEarly),
        hotColor: rgba(accent, 0.85 * wEarly),
        progress: prog >= 0 && prog <= 1 ? prog : -1,
        tail: 0.25,
        lw: 1.2,
        overlay: true,
        dotRadius: 2.2,
      });
    });
  }

  if (wModern > 0.03) {
    const busX = 1.65;
    const targets = [0, 0, 1, 2];
    [0, 1, 2, 3].forEach((li) => {
      const p0 = li === 0 ? ([lapX + 1.02, mainLapY + 0.36, 0.04] as Vec3) : lapPort(li);
      const p1 = srvIn(targets[li]!);
      const laneX = busX + (li - 1.5) * 0.22;
      const path: Vec3[] = [p0, [laneX, p0[1], 0.04], [laneX, p1[1], 0.04], p1];
      const stalled = li < 3;
      const prog = stalled
        ? Math.min(0.68, ((t * 0.42 + li * 0.27) % 1.1) * 0.85)
        : ((t * 0.32 + 0.2) % 1.2) - 0.1;
      drawOpticalRail(iso, path, {
        baseColor: stalled ? pal.red(0.26 * wModern) : pal.ink(0.22 * wModern),
        hotColor: stalled ? pal.red(0.95 * wModern) : rgba(accent, 0.8 * wModern),
        progress: prog >= 0 && prog <= 1 ? prog : -1,
        tail: 0.22,
        lw: 1.25,
        overlay: true,
        dotRadius: stalled ? 2.6 : 2.1,
      });
    });

    iso.label3D([busX, 2.55, 0.15], 'BLOCKED · QUEUED', {
      color: pal.red(0.92 * wModern),
      size: 9.5,
      align: 'center',
    });
  }

  if (wAgentic > 0.03) {
    const outBusX = schedX + schedW + 0.65;
    const schedOut: Vec3 = [schedX + schedW, schedY + schedD * 0.5, 0.04];

    [0, 1, 2, 3].forEach((si) => {
      const p1 = srvIn(si);
      const path: Vec3[] = [schedOut, [outBusX, schedOut[1], 0.04], [outBusX, p1[1], 0.04], p1];
      const prog = (t * 0.72 + si * 0.24) % 1;
      drawOpticalRail(iso, path, {
        baseColor: pal.ink(0.22 * wAgentic),
        hotColor: si % 2 === 0 ? rgba(accent, 0.95 * wAgentic) : pal.green(0.92 * wAgentic),
        progress: prog,
        tail: 0.36,
        lw: 1.4,
        overlay: true,
        dotRadius: 2.4,
      });
    });
  }

  if (wEarly > 0.15) {
    iso.label3D([lapX + 0.4, allLapYs[0]! + 1.3, 0], '1:1 STATIC BINDING', {
      color: pal.ink(0.82 * wEarly),
      size: 9.5,
      align: 'center',
    });
  }
  if (wModern > 0.15) {
    iso.label3D([lapX + 0.4, allLapYs[0]! + 1.3, 0], 'UNMANAGED CONTENTION', {
      color: pal.ink(0.82 * wModern),
      size: 9.5,
      align: 'center',
    });
  }
  if (wAgentic > 0.15) {
    iso.label3D([lapX + 0.4, mainLapY + 1.65, 0], '1 WORKBENCH · AGENT SWARM', {
      color: pal.ink(0.82 * wAgentic),
      size: 9.5,
      align: 'center',
    });
  }
}

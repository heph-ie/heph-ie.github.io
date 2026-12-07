import { IsoEngine, pulseWindow, rgba, smooth, type Vec3 } from './isoEngine';
import {
  clamp01,
  drawAgentBot,
  drawGpuServer,
  drawLaptop,
  drawModelRack,
  drawOpticalRail,
  getIsoPalette,
  travel,
} from './isoHardware';

export type SystemChapterId = 'hephaestus' | 'workbench' | 'evaluation' | 'sandboxes' | 'serving';

export interface CameraTarget {
  cx: number;
  cy: number;
  cz: number;
  zoom: number;
}

export const SYSTEM_CHAPTERS: SystemChapterId[] = [
  'hephaestus',
  'workbench',
  'evaluation',
  'sandboxes',
  'serving',
];

export const CHAPTER_CAMERAS: Record<SystemChapterId, CameraTarget> = {
  hephaestus: { cx: 4.55, cy: 0.9, cz: 0.45, zoom: 1.0 },
  workbench: { cx: 1.55, cy: 1.0, cz: 0.5, zoom: 1.75 },
  evaluation: { cx: 3.7, cy: 3.55, cz: 0.62, zoom: 1.78 },
  sandboxes: { cx: 3.85, cy: -1.95, cz: 0.55, zoom: 1.72 },
  serving: { cx: 8.65, cy: 1.95, cz: 0.52, zoom: 1.72 },
};

export interface SystemFocusWeights {
  workbench: number;
  cluster: number;
  evaluation: number;
  sandboxes: number;
  serving: number;
}

export function weightsAtProgress(progress: number): SystemFocusWeights {
  const p = Math.max(0, Math.min(4, progress));
  const full = Math.max(0, 1 - p);

  const bell = (center: number) => Math.max(0, 1 - Math.abs(p - center));
  const wb = bell(1);
  const ev = bell(2);
  const sb = bell(3);
  const sv = bell(4);

  const dimFloor = 0.2;
  return {
    workbench: Math.max(dimFloor, full, wb),
    cluster: Math.max(0.32, full, wb * 0.85, ev * 0.45, sb * 0.45),
    evaluation: Math.max(dimFloor, full, ev, sv * 0.42),
    sandboxes: Math.max(dimFloor, full, sb),
    serving: Math.max(dimFloor, full, sv),
  };
}

/**
 * Complete, unified, theme-aware 2.5D isometric Hephaestus system blueprint.
 * Every hardware unit and optical wire is strictly axis-aligned (pure world ±X / ±Y only).
 */
export function drawCompleteSystem(
  iso: IsoEngine,
  t: number,
  accent: [number, number, number],
  weights: SystemFocusWeights,
  activeChapter: SystemChapterId,
): void {
  const pal = getIsoPalette();
  const dimOf = (w: number) => clamp01(1 - w);

  // 1. WORKBENCH
  const wWb = weights.workbench;
  const wbCycle = t % 5.6;
  const wbDispatch = [
    travel(wbCycle, 0.1, 1.35),
    travel(wbCycle, 0.75, 1.35),
    travel(wbCycle, 1.45, 1.35),
  ];
  const wbReturn = [travel(wbCycle, 3.0, 1.35), travel(wbCycle, 3.55, 1.35)];
  const wbApproved = pulseWindow(t, 4.2, 1.1, 5.6);

  const lapOx = -1.35;
  const lapOy = 0.25;

  drawLaptop(iso, lapOx, lapOy, t, accent, {
    scale: 1.02,
    activity: (0.45 + Math.max(0, wbDispatch[0] ?? 0, wbDispatch[1] ?? 0) * 0.55) * wWb,
    approved: wbApproved * wWb,
  });

  // Dynamic autonomous Robot Agents scaling in & out beside Workbench
  const agentSlots: Array<{ ox: number; oy: number; vis: number; variant: number }> = [
    {
      ox: lapOx - 0.15,
      oy: lapOy - 1.38,
      vis: smooth(clamp01(0.55 + 0.85 * Math.sin(t * 0.34 + 0.8))),
      variant: 0,
    },
    {
      ox: lapOx + 0.92,
      oy: lapOy - 1.38,
      vis: smooth(clamp01(0.32 + 0.92 * Math.sin(t * 0.27 + 3.4))),
      variant: 1,
    },
  ];

  agentSlots.forEach((ag) => {
    if (ag.vis > 0.04) {
      drawAgentBot(iso, ag.ox, ag.oy, t, accent, ag.vis * wWb, ag.variant, 0.82);
    }
  });

  if (activeChapter === 'hephaestus' || activeChapter === 'workbench') {
    iso.label3D([lapOx + 0.88, lapOy - 0.38, 1.24], 'WORKBENCH', {
      color: activeChapter === 'workbench' ? rgba(accent, 0.95) : pal.labelMuted,
      size: 9.5,
      align: 'center',
      alpha: wWb,
    });
  }

  // 2. CORE: Elastic GPU CLUSTER (2 core nodes + 1 elastic node scaling up/down organically)
  const wCl = weights.cluster;
  const gpuXs = [1.2, 2.95, 4.7];
  const gpuY = 0.1;
  const elasticVis = smooth(clamp01(0.45 + 0.95 * Math.sin(t * 0.23 + 1.1)));
  const gpuPorts = gpuXs.map((gx, i) => {
    const isElastic = i === 2;
    const vis = isElastic ? elasticVis : 1;
    const baseAct = 0.24 + pulseWindow(t, 0.7 + i * 0.55, 3.2, 5.6) * 0.76;
    const bladeLevels = [0, 1, 2, 3].map((b) =>
      clamp01(
        Math.max(baseAct * 0.35, pulseWindow(t, 0.5 + i * 0.5 + b * 0.35, 2.4, 5.6)) * wCl * vis,
      ),
    );
    if (isElastic && vis < 0.92) {
      iso.polyLine3D(
        [
          [gx, gpuY, 0.02],
          [gx + 1.38, gpuY, 0.02],
          [gx + 1.38, gpuY + 1.04, 0.02],
          [gx, gpuY + 1.04, 0.02],
          [gx, gpuY, 0.02],
        ],
        {
          color: rgba(accent, 0.28 * (1 - vis) * wCl),
          lw: 0.9,
          dash: [4, 4],
        },
      );
    }
    return drawGpuServer(iso, gx, gpuY, accent, {
      w: 1.38,
      d: 1.04,
      h: Math.max(0.18, 1.38 * vis),
      blades: 4,
      bladeLevels,
      dim: Math.max(dimOf(wCl) * 0.72, (1 - vis) * 0.85),
    });
  });

  // 3. CENTRAL MAIN BUS (depth-sorted, pure +X / ±Y)
  const BUS_Y = 1.72;
  const lapPort: Vec3 = [lapOx + 0.84, lapOy + 1.14, 0.04];
  const lapJoin: Vec3 = [lapPort[0], BUS_Y, 0.04];
  const gpuJoins: Vec3[] = gpuPorts.map((p) => [p.frontPort[0], BUS_Y, 0.04]);

  const mainBusAlpha = 0.14 + Math.max(wWb, wCl) * 0.14;
  const mainBusStyle = { color: pal.ink(mainBusAlpha), lw: 1.05, overlay: false };

  iso.polyLine3D([lapJoin, gpuJoins[2]!], mainBusStyle);
  [
    [lapPort, lapJoin],
    ...gpuPorts.map((p, i) => [p.frontPort, gpuJoins[i]!] as [Vec3, Vec3]),
  ].forEach(([pt, jn]) => {
    iso.polyLine3D([pt, jn], mainBusStyle);
    iso.glowDot3D(jn, 1.4, pal.ink(mainBusAlpha * 1.35), { overlay: false });
  });

  if (wWb > 0.25) {
    gpuPorts.forEach((p, i) => {
      const dp = wbDispatch[i] ?? -1;
      if (dp < 0) return;
      drawOpticalRail(iso, [lapPort, lapJoin, gpuJoins[i]!, p.frontPort], {
        baseColor: 'rgba(0,0,0,0)',
        hotColor: rgba(accent, 0.98 * wWb),
        progress: dp,
        tail: 0.3,
        lw: 1.45,
        overlay: false,
        dotRadius: 2.6,
      });
    });

    wbReturn.forEach((rp, i) => {
      if (rp < 0) return;
      const idx = i === 0 ? 0 : 2;
      drawOpticalRail(iso, [gpuPorts[idx]!.frontPort, gpuJoins[idx]!, lapJoin, lapPort], {
        baseColor: 'rgba(0,0,0,0)',
        hotColor: pal.green(0.95 * wWb),
        progress: rp,
        tail: 0.28,
        lw: 1.35,
        overlay: false,
        dotRadius: 2.4,
      });
    });
  }

  // 4. SANDBOXES
  const wSb = weights.sandboxes;
  const sbDim = dimOf(wSb) * 0.72;
  const p0 = pulseWindow(t, 0.0, 2.6, 5.2);
  const p1 = pulseWindow(t, 2.6, 2.6, 5.2);
  const rogue = pulseWindow(t, 1.25, 1.55, 5.2);
  const flash = Math.pow(rogue, 5);

  const sbY = -2.65;
  const drawSandbox = (ox: number, p: number) => {
    iso.prism(ox, sbY, 0, 1.62, 1.5, 0.14, { ...pal.chassisDark, alpha: 1 - sbDim });
    iso.fence(
      ox + 0.05,
      sbY + 0.05,
      0.14,
      1.52,
      1.4,
      0.92,
      rgba(accent, (0.34 + p * 0.5) * wSb),
      0.9 * wSb,
    );
    if (p > 0.04) {
      drawGpuServer(iso, ox + 0.26, sbY + 0.3, accent, {
        w: 1.06,
        d: 0.88,
        h: Math.max(0.14, 0.74 * p),
        z: 0.14,
        blades: 2,
        bladeLevels: [p * wSb, p * 0.85 * wSb],
        dim: sbDim,
      });
    }
  };

  drawSandbox(0.9, p0);
  drawSandbox(2.88, p1);

  const sbFeedP = travel(t % 5.2, 0.1, 1.1);
  drawOpticalRail(
    iso,
    [
      [1.89, gpuY, 0.04],
      [1.89, sbY + 1.52, 0.04],
    ],
    {
      baseColor: pal.ink(0.18 * wSb),
      hotColor: rgba(accent, 0.94 * wSb),
      progress: wSb > 0.25 ? sbFeedP : -1,
      tail: 0.45,
      lw: 1.1,
      overlay: false,
      dotRadius: 2.2,
    },
  );

  const bxShield = 4.78;
  iso.prism(bxShield, sbY - 0.12, 0, 0.05, 1.72, 1.16, {
    alpha: (pal.light ? 0.18 : 0.12) * wSb,
    top: pal.green(0.18),
    left: pal.green(0.12),
    right: pal.green(0.08),
    stroke: pal.green(0.55 * wSb),
  });
  iso.lines(bxShield, sbY - 0.12, 0, 0.05, 1.72, 1.16, 'right', 6, {
    axis: 'u',
    u0: 0.04,
    u1: 0.96,
    v0: 0.06,
    v1: 0.94,
    color: pal.green(0.38 * wSb),
    lw: 0.75,
  });
  if (flash > 0.03 && wSb > 0.25) {
    iso.face(bxShield, sbY - 0.12, 0, 0.05, 1.72, 1.16, 'right', {
      fill: pal.red(flash * 0.34 * wSb),
      stroke: pal.red(flash * 0.9 * wSb),
    });
  }

  if (wSb > 0.25) {
    const rogueX = 4.26 + rogue * 0.4;
    const rogueZ = 0.54 + Math.sin(rogue * Math.PI) * 0.26;
    iso.prism(rogueX, sbY + 0.65, rogueZ, 0.14, 0.14, 0.14, {
      top: pal.red(0.92 * wSb),
      left: pal.red(0.55 * wSb),
      right: pal.red(0.35 * wSb),
      stroke: pal.red(0.95 * wSb),
    });
    iso.glowDot3D([rogueX + 0.07, sbY + 0.72, rogueZ + 0.07], 2.2, pal.red(0.95 * wSb), {
      halo: rogue > 0.4,
      alpha: rogue * wSb,
    });
  }

  const vx = 5.45;
  const vy = sbY - 0.04;
  const vw = 1.42;
  const vd = 1.28;
  const vh = 1.2;
  iso.prism(vx, vy, 0, vw, vd, vh, {
    ...pal.chassis,
    stroke: pal.green(0.65 * wSb),
    alpha: 1 - sbDim,
  });
  iso.panel(vx, vy, 0, vw, vd, vh, 'left', {
    u0: 0.1,
    u1: 0.9,
    v0: 0.08,
    v1: 0.84,
    fill: pal.panelRecess,
    stroke: pal.green(0.6 * wSb),
    lw: 1.1,
    alpha: 1 - sbDim,
  });
  iso.lines(vx, vy, 0, vw, vd, vh, 'left', 1, {
    axis: 'u',
    u0: 0.38,
    u1: 0.62,
    v0: 0.44,
    v1: 0.44,
    color: pal.green(0.9 * wSb),
  });
  iso.lines(vx, vy, 0, vw, vd, vh, 'left', 2, {
    axis: 'v',
    u0: 0.38,
    u1: 0.62,
    v0: 0.36,
    v1: 0.5,
    color: pal.green(0.9 * wSb),
  });
  iso.dot(vx, vy, 0, vw, vd, vh, 'left', 0.5, 0.55, {
    r: 2.4,
    fill: pal.green(0.16 * wSb),
    stroke: pal.green(0.92 * wSb),
    lw: 1.2,
  });
  iso.glowDot3D([vx + vw * 0.5, vy + vd * 0.5, vh + 0.01], 1.6, pal.green(0.88 * wSb), {
    halo: wSb > 0.5,
  });

  if (activeChapter === 'hephaestus' || activeChapter === 'sandboxes') {
    iso.label3D([3.9, sbY - 0.45, 1.35], 'SANDBOXES', {
      color: activeChapter === 'sandboxes' ? rgba(accent, 0.95) : pal.labelMuted,
      size: 9.5,
      align: 'center',
      alpha: wSb,
    });
  }

  // 5. EVALUATION
  const wEv = weights.evaluation;
  const evDim = dimOf(wEv) * 0.72;
  const evU = (t % 5.8) / 5.8;
  const evalGrow = smooth(clamp01((evU - 0.06) / 0.44));
  const evalSettle = smooth(clamp01((evU - 0.52) / 0.14));
  const promoteP = travel(evU, 0.64, 0.24);
  const evCycle = Math.floor(t / 9.0);
  const winner =
    evCycle <= 0
      ? 2
      : Math.abs(Math.floor(Math.sin(evCycle * 12.9898 + 4.1414) * 43758.5453)) % 4;

  const evOx = 1.2;
  const evOy = 2.95;
  const runnerUps = [0.64, 0.92, 0.78];
  let rIdx = 0;
  const scoreTargets = [0, 1, 2, 3].map((i) =>
    i === winner ? 1.48 : (runnerUps[rIdx++] ?? 0.72),
  );
  let winPort: Vec3 = [3.14, evOy + 1.56, 0.04];

  scoreTargets.forEach((targetH, idx) => {
    const bayX = evOx + idx * 0.78;
    const bx = bayX + 0.14;
    const by = evOy + 0.34;
    const isWin = idx === winner;

    iso.prism(bayX, evOy, 0, 0.74, 1.5, 0.18, { ...pal.chassisDark, alpha: 1 - evDim });

    const feedP = travel(evU, 0.02 + idx * 0.05, 0.26);
    drawOpticalRail(
      iso,
      [
        [bx + 0.24, BUS_Y, 0.04],
        [bx + 0.24, evOy, 0.04],
      ],
      {
        baseColor: pal.ink(0.16 * wEv),
        hotColor: rgba(accent, 0.94 * wEv),
        progress: wEv > 0.25 ? feedP : -1,
        tail: 0.48,
        lw: 1.0,
        overlay: false,
        dotRadius: 2.0,
      },
    );

    const h = 0.16 + (targetH - 0.16) * evalGrow;
    const colAlpha = (1 - evDim) * (isWin ? 1 : 1 - evalSettle * 0.54);

    iso.prism(bx, by, 0.18, 0.48, 0.8, h, {
      top: isWin && evalSettle > 0.2 ? rgba(accent, (0.45 + evalSettle * 0.5) * wEv) : pal.chassis.top,
      left: isWin && evalSettle > 0.2 ? rgba(accent, (0.28 + evalSettle * 0.36) * wEv) : pal.chassis.left,
      right: isWin && evalSettle > 0.2 ? rgba(accent, (0.18 + evalSettle * 0.24) * wEv) : pal.chassis.right,
      stroke:
        isWin && evalSettle > 0.2
          ? rgba(accent, (0.65 + evalSettle * 0.35) * wEv)
          : pal.chassis.stroke,
      alpha: colAlpha,
    });

    iso.glowDot3D(
      [bx + 0.24, by + 0.4, 0.18 + h + 0.015],
      isWin && evalSettle > 0.3 ? 2.2 : 1.4,
      isWin ? rgba(accent, (0.55 + evalSettle * 0.45) * wEv) : pal.ink(0.35),
      { halo: isWin && evalSettle > 0.35 && wEv > 0.4, alpha: colAlpha },
    );

    if (isWin) {
      winPort = [bx + 0.24, evOy + 1.52, 0.04];
    }
  });

  // Model Library Rack beside Evaluation
  const wModel = Math.max(wEv, weights.serving * 0.85);
  const rackOx = 5.05;
  const rackOy = 2.95;
  const rackPorts = drawModelRack(
    iso,
    rackOx,
    rackOy,
    accent,
    2,
    (promoteP >= 0 ? smooth(promoteP) : evU > 0.86 ? 1 : 0) * wModel,
    { w: 1.22, d: 1.02, h: 1.22 },
  );

  drawOpticalRail(
    iso,
    [
      winPort,
      [winPort[0], evOy + 2.08, 0.04],
      [rackPorts.frontPort[0], evOy + 2.08, 0.04],
      rackPorts.frontPort,
    ],
    {
      baseColor: pal.ink(0.18 * wEv),
      hotColor: rgba(accent, 1 * wEv),
      progress: wEv > 0.25 ? promoteP : -1,
      tail: 0.35,
      lw: 1.3,
      overlay: false,
      dotRadius: 2.8,
    },
  );

  if (activeChapter === 'hephaestus' || activeChapter === 'evaluation') {
    iso.label3D([3.1, evOy + 2.45, 0], 'EVALUATION', {
      color: activeChapter === 'evaluation' ? rgba(accent, 0.95) : pal.labelMuted,
      size: 9.5,
      align: 'center',
      alpha: wEv,
    });
  }

  // 6. SERVING
  const wSv = weights.serving;
  const svDim = dimOf(wSv) * 0.72;
  const svCycle = t % 4.8;
  const svFeedP = travel(svCycle, 0.15, 1.15);
  const burst = pulseWindow(t, 1.0, 2.5, 4.8);
  const svOut = pulseWindow(t, 2.1, 1.9, 4.8);
  const svIn = pulseWindow(t, 0.55, 1.65, 4.8);

  const gx = 7.35;
  const gy = 1.3;
  iso.prism(gx, gy, 0, 1.65, 1.42, 0.22, { ...pal.chassis, alpha: 1 - svDim });
  iso.prism(gx + 0.08, gy + 0.06, 0.22, 1.49, 0.15, 0.92, {
    ...pal.chassis,
    alpha: 1 - svDim,
  });

  drawGpuServer(iso, gx + 0.14, gy + 0.3, accent, {
    w: 0.62,
    d: 0.94,
    h: 0.68,
    z: 0.22,
    blades: 2,
    bladeLevels: [(0.75 + svIn * 0.25) * wSv, (0.6 + svIn * 0.35) * wSv],
    dim: svDim,
  });

  const scaleH = 0.18 + burst * 0.68;
  drawGpuServer(iso, gx + 0.9, gy + 0.3, accent, {
    w: 0.62,
    d: 0.94,
    h: scaleH,
    z: 0.22,
    blades: burst > 0.35 ? 2 : 1,
    bladeLevels: [(0.18 + burst * 0.82) * wSv, burst * wSv],
    dim: svDim,
  });

  drawOpticalRail(
    iso,
    [
      [rackOx + 1.22, rackOy + 0.51, 0.04],
      [gx + 0.45, rackOy + 0.51, 0.04],
      [gx + 0.45, gy + 1.44, 0.04],
    ],
    {
      baseColor: pal.ink(0.18 * wSv),
      hotColor: rgba(accent, 0.98 * wSv),
      progress: wSv > 0.25 ? svFeedP : -1,
      tail: 0.4,
      lw: 1.25,
      overlay: false,
      dotRadius: 2.6,
    },
  );

  const clientYs = [0.85, 1.95, 3.05];
  const manifoldX = 9.55;
  const endX = 11.15;
  const svBase = { color: pal.ink(0.18 * wSv), lw: 1.0, overlay: false };
  iso.polyLine3D(
    [
      [gx + 1.66, 1.95, 0.04],
      [manifoldX, 1.95, 0.04],
    ],
    svBase,
  );
  iso.polyLine3D(
    [
      [manifoldX, clientYs[0]!, 0.04],
      [manifoldX, clientYs[2]!, 0.04],
    ],
    svBase,
  );
  clientYs.forEach((ey) => {
    iso.polyLine3D(
      [
        [manifoldX, ey, 0.04],
        [endX, ey, 0.04],
      ],
      svBase,
    );
  });

  if (wSv > 0.25) {
    clientYs.forEach((ey, i) => {
      const laneIn: Vec3[] = [
        [endX, ey, 0.04],
        [manifoldX, ey, 0.04],
        [manifoldX, 1.95, 0.04],
        [gx + 1.66, 1.95, 0.04],
      ];
      const laneOut: Vec3[] = [...laneIn].reverse();
      const incoming = travel(svCycle, 0.55 + i * 0.14, 1.2);
      const outgoing = travel(svCycle, 2.1 + i * 0.16, 1.3);

      if (svIn > 0.03 && incoming >= 0) {
        drawOpticalRail(iso, laneIn, {
          baseColor: 'rgba(0,0,0,0)',
          hotColor: rgba(accent, 0.96 * wSv),
          progress: incoming,
          tail: 0.28,
          lw: 1.4,
          overlay: false,
          dotRadius: 2.3,
        });
      }
      if (svOut > 0.03 && outgoing >= 0) {
        drawOpticalRail(iso, laneOut, {
          baseColor: 'rgba(0,0,0,0)',
          hotColor: pal.green(0.96 * wSv),
          progress: outgoing,
          tail: 0.32,
          lw: 1.4,
          overlay: false,
          dotRadius: 2.4,
        });
      }

      iso.glowDot3D([gx + 1.65, gy + 0.34 + i * 0.37, 0.12], 1.5, pal.green((0.45 + svOut * 0.55) * wSv), {
        halo: svOut > 0.3 && wSv > 0.4,
        overlay: false,
      });
    });
  }

  if (activeChapter === 'hephaestus' || activeChapter === 'serving') {
    iso.label3D([8.6, 3.65, 0], 'SERVING', {
      color: activeChapter === 'serving' ? rgba(accent, 0.95) : pal.labelMuted,
      size: 9.5,
      align: 'center',
      alpha: wSv,
    });
  }
}

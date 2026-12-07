import { IsoEngine, pulseWindow, rgba, smooth, type Vec3 } from './isoEngine';
import {
  clamp01,
  drawAgentBot,
  drawGpuServer,
  drawLaptop,
  drawModelRack,
  drawOpticalRail,
  drawPhone,
  getIsoPalette,
  lerp,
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

const AGENT_COMMANDS = [
  'train --fp8',
  'cfd_solver -n 64',
  'fem_mesh --solve',
  'md_sim --gpu',
  'monte_carlo 1e7',
  'omp_sweep --4t',
  'eval --ckpt v4',
  'pde_rk4 --grid',
];

/** Deterministic-random hash in [0, 1) for smooth per-epoch elastic topology */
function epochHash(epoch: number, salt: number): number {
  const x = Math.sin(epoch * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Complete, unified, theme-aware 2.5D isometric Hephaestus system blueprint.
 * Every hardware unit and optical wire is strictly axis-aligned (pure world ±X / ±Y only).
 * Workbench clients (1-5 laptops/agents), GPU servers (3-10 across 2 rows), Sandboxes
 * (auto-shifting to make room), and Serving endpoints (phones & laptops) scale elastically.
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

  // Smooth elastic epoch (~8.5s per topology state, 1.8s smooth transition between epochs)
  const EPOCH_SEC = 8.5;
  const epochRaw = t / EPOCH_SEC;
  const epoch0 = Math.floor(epochRaw);
  const epochFrac = epochRaw - epoch0;
  const blend = smooth(clamp01((epochFrac - 0.78) / 0.22));

  const clientCountAt = (ep: number) => 2 + Math.floor(epochHash(ep, 1) * 4); // 2..5 clients
  const serverCountAt = (ep: number) => 3 + Math.floor(epochHash(ep, 2) * 8); // 3..10 servers
  const clientKindAt = (ep: number, slot: number): 'laptop' | 'agent' => {
    const r = epochHash(ep, 10 + slot);
    // Mix of all-laptops, all-agents, or mixed teams
    const modeBias = epochHash(ep, 9);
    if (modeBias < 0.2) return 'laptop';
    if (modeBias > 0.8) return 'agent';
    return r < 0.45 ? 'laptop' : 'agent';
  };

  const cCount0 = clientCountAt(epoch0);
  const cCount1 = clientCountAt(epoch0 + 1);
  const sCount0 = serverCountAt(epoch0);
  const sCount1 = serverCountAt(epoch0 + 1);

  const slotVis = (idx: number, n0: number, n1: number) =>
    lerp(idx < n0 ? 1 : 0, idx < n1 ? 1 : 0, blend);

  // 1. WORKBENCH: 2..5 dynamic clients (Laptops + Robot Agents)
  const wWb = weights.workbench;
  const wbCycle = t % 5.6;
  const cmdCycle = Math.floor(t / 5.6);
  // Dispatch pulses launch right after the command bubble appears (0.35s -> 1.75s)
  const wbDispatch = [
    travel(wbCycle, 0.4, 1.35),
    travel(wbCycle, 1.05, 1.35),
    travel(wbCycle, 2.85, 1.35),
  ];
  const wbReturn = [travel(wbCycle, 3.1, 1.35), travel(wbCycle, 3.7, 1.35)];
  const wbApproved = pulseWindow(t, 4.2, 1.1, 5.6);

  const lapOx = -1.65;
  const lapOy = 0.25;
  const wbSlots: Array<[number, number]> = [
    [lapOx, lapOy],
    [lapOx - 1.15, lapOy],
    [lapOx - 0.1, lapOy - 1.15],
    [lapOx - 1.25, lapOy - 1.15],
    [lapOx + 0.95, lapOy - 1.15],
  ];

  const activeClientIndices: number[] = [];
  wbSlots.forEach(([sx, sy], idx) => {
    const vis = slotVis(idx, cCount0, cCount1);
    if (vis <= 0.04) return;
    if (vis > 0.55) activeClientIndices.push(idx);
    const kind = clientKindAt(epoch0, idx);
    if (kind === 'laptop') {
      drawLaptop(iso, sx, sy, t + idx * 0.6, accent, {
        scale: 0.48 * (0.55 + 0.45 * vis),
        activity:
          (0.45 + Math.max(0, wbDispatch[idx % 3] ?? 0) * 0.55) * wWb * vis,
        approved: wbApproved * wWb * vis,
      });
    } else {
      drawAgentBot(iso, sx + 0.12, sy + 0.08, t, accent, vis * wWb, idx, 0.62);
    }
  });

  // Command speech bubbles above BOTH Laptops and Robot Agents right before dispatch streams
  if (wWb > 0.35 && activeClientIndices.length > 0) {
    const bubbleBg = pal.light ? 'rgba(250, 248, 244, 0.98)' : 'rgba(24, 24, 30, 0.97)';
    const bubbleText = pal.light ? '#141417' : '#fafafa';

    const firstSlot = activeClientIndices[cmdCycle % activeClientIndices.length] ?? 0;
    const bubbleSlots: Array<{ slotIdx: number; win: number; cmdOffset: number; green: boolean }> = [
      {
        slotIdx: firstSlot,
        win: pulseWindow(t, 0.0, 2.35, 5.6),
        cmdOffset: 0,
        green: false,
      },
    ];
    if (activeClientIndices.length >= 2) {
      const secondSlot =
        activeClientIndices[(cmdCycle + 1) % activeClientIndices.length] ?? activeClientIndices[0]!;
      bubbleSlots.push({
        slotIdx: secondSlot,
        win: pulseWindow(t, 2.45, 2.35, 5.6),
        cmdOffset: 3,
        green: true,
      });
    }

    bubbleSlots.forEach(({ slotIdx, win, cmdOffset, green }) => {
      if (win <= 0.02) return;
      const pos = wbSlots[slotIdx];
      if (!pos) return;
      const cmd =
        AGENT_COMMANDS[(cmdCycle * 2 + cmdOffset + slotIdx) % AGENT_COMMANDS.length] ??
        'train --fp8';
      const accentCol = green ? pal.green(1) : rgba(accent, 1);
      iso.bubble3D([pos[0] + 0.38, pos[1] + 0.25, 1.15], cmd, {
        bg: bubbleBg,
        border: green ? pal.green(0.85) : rgba(accent, 0.88),
        textColor: bubbleText,
        promptColor: accentCol,
        alpha: win * wWb,
        dy: -14,
      });
    });
  }

  if (activeChapter === 'hephaestus' || activeChapter === 'workbench') {
    iso.label3D([lapOx + 0.3, lapOy - 1.75, 1.15], 'WORKBENCH', {
      color: activeChapter === 'workbench' ? rgba(accent, 0.95) : pal.labelMuted,
      size: 9.5,
      align: 'center',
      alpha: wWb,
    });
  }

  // 2. CORE: Elastic GPU CLUSTER (3..10 servers across 2 rows x 5 cols)
  const wCl = weights.cluster;
  const srvW = 1.06;
  const srvD = 0.84;
  const srvH = 1.24;
  const colXs = [1.1, 2.38, 3.66, 4.94, 6.22];
  const rowYs = [0.15, -1.12];

  // Row 2 visibility drives Sandboxes smoothly sliding back to make room
  const row2Vis = Math.max(
    ...[5, 6, 7, 8, 9].map((idx) => slotVis(idx, sCount0, sCount1)),
  );

  const frontRowPorts: Array<{ frontPort: Vec3; sidePort: Vec3; topCenter: Vec3 }> = [];

  for (let idx = 0; idx < 10; idx += 1) {
    const vis = slotVis(idx, sCount0, sCount1);
    const row = idx < 5 ? 0 : 1;
    const col = idx % 5;
    const gx = colXs[col]!;
    const gy = rowYs[row]!;

    if (vis <= 0.03) continue;

    if (vis < 0.92) {
      iso.polyLine3D(
        [
          [gx, gy, 0.02],
          [gx + srvW, gy, 0.02],
          [gx + srvW, gy + srvD, 0.02],
          [gx, gy + srvD, 0.02],
          [gx, gy, 0.02],
        ],
        {
          color: rgba(accent, 0.3 * (1 - vis) * wCl),
          lw: 0.9,
          dash: [4, 4],
        },
      );
    }

    const baseAct = 0.24 + pulseWindow(t, 0.5 + idx * 0.38, 3.0, 5.6) * 0.76;
    const bladeLevels = [0, 1, 2, 3].map((b) =>
      clamp01(
        Math.max(baseAct * 0.35, pulseWindow(t, 0.4 + idx * 0.3 + b * 0.32, 2.2, 5.6)) *
          wCl *
          vis,
      ),
    );
    const port = drawGpuServer(iso, gx, gy, accent, {
      w: srvW,
      d: srvD,
      h: Math.max(0.16, srvH * vis),
      blades: 4,
      bladeLevels,
      dim: Math.max(dimOf(wCl) * 0.72, (1 - vis) * 0.85),
    });
    if (row === 0 && col < 3) frontRowPorts.push(port);
  }

  const gpuPorts = frontRowPorts;

  // 3. CENTRAL MAIN BUS (depth-sorted, pure +X / ±Y)
  const BUS_Y = 1.72;
  const lapPort: Vec3 = [lapOx + 0.64, lapOy + 0.88, 0.04];
  const lapJoin: Vec3 = [lapPort[0], BUS_Y, 0.04];
  const gpuJoins: Vec3[] = gpuPorts.map((p) => [p.frontPort[0], BUS_Y, 0.04]);

  const mainBusAlpha = 0.14 + Math.max(wWb, wCl) * 0.14;
  const mainBusStyle = { color: pal.ink(mainBusAlpha), lw: 1.05, overlay: false };

  iso.polyLine3D([lapJoin, [colXs[4]! + srvW * 0.5, BUS_Y, 0.04]], mainBusStyle);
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
      const idx = i === 0 ? 0 : Math.min(2, gpuPorts.length - 1);
      if (!gpuPorts[idx]) return;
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

  // 4. SANDBOXES (smoothly slide back along -Y when Row 2 GPU servers scale up!)
  const wSb = weights.sandboxes;
  const sbDim = dimOf(wSb) * 0.72;
  const p0 = pulseWindow(t, 0.0, 2.6, 5.2);
  const p1 = pulseWindow(t, 2.6, 2.6, 5.2);
  const rogue = pulseWindow(t, 1.25, 1.55, 5.2);
  const flash = Math.pow(rogue, 5);

  const sbY = lerp(-2.65, -3.95, row2Vis);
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
      [1.89, rowYs[0]!, 0.04],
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
  const svClientCount0 = 2 + Math.floor(epochHash(epoch0, 30) * 2); // 2..3 serving clients
  const svClientCount1 = 2 + Math.floor(epochHash(epoch0 + 1, 30) * 2);

  clientYs.forEach((ey, i) => {
    const cVis = slotVis(i, svClientCount0, svClientCount1);
    if (cVis <= 0.04) return;
    iso.polyLine3D(
      [
        [manifoldX, ey, 0.04],
        [endX, ey, 0.04],
      ],
      svBase,
    );
    const isPhone = epochHash(epoch0, 40 + i) < 0.6;
    const hitPulse = travel(svCycle, 2.1 + i * 0.16, 1.3) >= 0.7 ? 1 : 0.35;
    if (isPhone) {
      drawPhone(iso, endX + 0.14, ey - 0.37, t + i, cVis * wSv, hitPulse);
    } else {
      drawLaptop(iso, endX + 0.12, ey - 0.34, t + i * 0.8, accent, {
        scale: 0.44 * (0.6 + 0.4 * cVis),
        activity: 0.45 * wSv * cVis,
        approved: hitPulse * wSv * cVis,
      });
    }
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

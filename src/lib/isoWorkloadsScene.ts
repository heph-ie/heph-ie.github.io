import { IsoEngine, rgba, smooth, type Vec3 } from './isoEngine';
import {
  clamp01,
  drawGpuServer,
  drawLaptop,
  drawModelRack,
  drawOpticalRail,
  getIsoPalette,
  lerp,
  travel,
} from './isoHardware';

export type WorkMode = 'ai' | 'science' | 'software';
export const WORKLOAD_MODES: WorkMode[] = ['ai', 'science', 'software'];
export const WORKLOAD_CYCLE_SEC = 7.8;

export interface CycleVariance {
  bestNode: number;
  retryBranch: number;
  threadSkew: number[][];
}

export const makeCycleVariance = (): CycleVariance => ({
  bestNode: Math.floor(Math.random() * 4),
  retryBranch: Math.random() < 0.22 ? -1 : Math.floor(Math.random() * 4),
  threadSkew: [0, 1, 2, 3].map(() =>
    [0, 1, 2, 3].map(() => 0.84 + Math.random() * 0.32),
  ),
});

export const WORKLOAD_CAMERA = { cx: 2.6, cy: -1.1, cz: 0.65, zoom: 1.0 };

export function drawWorkModeScene(
  iso: IsoEngine,
  t: number,
  mode: WorkMode,
  cycleCount: number,
  variance: CycleVariance,
): void {
  const pal = getIsoPalette();
  const bestNode = variance.bestNode;
  const retryBranch = variance.retryBranch;
  const accent = pal.accent;
  const u = (t % WORKLOAD_CYCLE_SEC) / WORKLOAD_CYCLE_SEC;

  const lapOx = -0.8;
  const lapOy = 1.55;

  const srvX = 2.0;
  const srvW = 1.28;
  const srvD = 0.96;
  const srvH = 1.3;
  const serverYs = [1.45, -0.45, -2.35, -4.25];

  const rackOx = 5.45;
  const rackOy = -1.95;
  const rackW = 1.32;
  const rackD = 1.02;

  const apiOx = 5.45;
  const apiOy = -4.25;
  const apiW = 0.96;
  const apiD = 0.88;

  const dispatchP = travel(u, 0.02, 0.16);
  const runU = clamp01((u - 0.16) / 0.52);
  const settled = smooth((u - 0.68) / 0.09);
  const promoteP = travel(u, 0.72, 0.16);
  const serveP = travel(u, 0.84, 0.12);
  const returnP = travel(u, 0.86, 0.13);
  const version = (cycleCount % 3) + (u >= 0.85 ? 2 : 1);

  const lapAct = dispatchP >= 0 ? 1 : returnP >= 0 ? 0.85 : 0.45;
  const lapApproved = mode === 'software' && returnP >= 0 ? Math.sin(Math.PI * returnP) : 0;
  drawLaptop(iso, lapOx, lapOy, t, accent, {
    scale: 0.58,
    activity: lapAct,
    approved: lapApproved,
  });

  // Mode 1 (AI Training): gang-scheduled dashed floor bracket around all 4 servers
  if (mode === 'ai') {
    const gx0 = srvX - 0.3;
    const gx1 = srvX + srvW + 0.3;
    const gy0 = serverYs[3]! - 0.3;
    const gy1 = serverYs[0]! + srvD + 0.3;
    iso.polyLine3D(
      [
        [gx0, gy0, 0.02],
        [gx1, gy0, 0.02],
        [gx1, gy1, 0.02],
        [gx0, gy1, 0.02],
        [gx0, gy0, 0.02],
      ],
      { color: rgba(accent, 0.36), lw: 1, dash: [5, 4] },
    );
  }

  const ddpStepPhase = (runU * 2) % 1;
  const ddpComputeBeat =
    mode === 'ai' && runU > 0 && runU < 1
      ? smooth(Math.sin(clamp01(ddpStepPhase / 0.48) * Math.PI))
      : 0;
  const ddpRingBeat =
    mode === 'ai' && runU > 0 && runU < 1
      ? smooth(Math.sin(clamp01((ddpStepPhase - 0.42) / 0.55) * Math.PI))
      : 0;

  serverYs.forEach((sy, i) => {
    let bladeLevels: number[];
    let dim = 0;
    let ledColor: ((lvl: number) => string) | undefined;

    if (mode === 'ai') {
      const syncLvl =
        runU > 0 && runU < 1
          ? Math.max(0.28, ddpComputeBeat * 0.95 + ddpRingBeat * 0.38)
          : settled > 0.1
            ? 0.45 * (1 - settled * 0.4)
            : 0.12;
      bladeLevels = [0, 1, 2, 3].map((b) =>
        clamp01(syncLvl * (0.86 + 0.14 * Math.sin(t * 3 + b))),
      );
    } else if (mode === 'science') {
      const localU = clamp01((runU - i * 0.04) / 0.84);
      const running = localU > 0 && localU < 1;
      const isWinner = i === bestNode;
      if (settled > 0.05) {
        dim = isWinner ? 0 : settled * 0.55;
        bladeLevels = isWinner
          ? [0.92, 0.88, 0.95, 0.85]
          : [0.15, 0.1, 0.12, 0.08].map((v) => v * (1 - settled * 0.7));
      } else {
        bladeLevels = [0, 1, 2, 3].map((b) =>
          running ? 0.38 + 0.55 * Math.abs(Math.sin(t * 2.4 + i * 1.3 + b * 0.9)) : 0.08,
        );
      }
    } else {
      const localU = clamp01((runU - i * 0.05) / 0.78);
      const isRetryBranch = i === retryBranch;
      const inFault = isRetryBranch && localU > 0.42 && localU < 0.66;
      const passed = localU >= 0.86 || settled > 0.2;
      const active = localU > 0.02;

      const fenceCol = inFault
        ? pal.red(0.85)
        : passed
          ? pal.green(0.75)
          : active
            ? rgba(accent, 0.65)
            : pal.ink(0.2);

      iso.fence(
        srvX - 0.18,
        sy - 0.18,
        0,
        srvW + 0.36,
        srvD + 0.36,
        0.62,
        fenceCol,
        inFault ? 0.9 : 0.7,
      );

      if (inFault) ledColor = (lvl) => pal.red(0.45 + lvl * 0.55);
      else if (passed) ledColor = (lvl) => pal.green(0.45 + lvl * 0.55);

      bladeLevels = [0, 1, 2, 3].map((b) =>
        passed
          ? 0.82
          : active
            ? 0.3 + 0.6 * Math.abs(Math.sin(t * 3.1 + i * 1.7 + b))
            : 0.06,
      );
    }

    drawGpuServer(iso, srvX, sy, accent, {
      w: srvW,
      d: srvD,
      h: srvH,
      blades: 4,
      bladeLevels,
      ledColor,
      dim,
    });

    // Mode 2 (Scientific Computing): OpenMP Fork-Join parallel thread card
    if (mode === 'science') {
      const localU = clamp01((runU - i * 0.03) / 0.84);
      const isWinner = i === bestNode;
      const cardZ0 = 1.54;
      const cardH = 0.72;
      const cardY = sy + srvD;
      const cx0 = srvX + 0.02;
      const cx1 = srvX + srvW - 0.02;
      const cardDepth = srvX + srvW * 0.5 + cardY + (cardZ0 + cardH * 0.5) * 1.5;

      iso.polyLine3D(
        [
          [srvX + srvW * 0.5, cardY, srvH],
          [srvX + srvW * 0.5, cardY, cardZ0],
        ],
        { color: pal.ink(0.22), lw: 0.8, depth: cardDepth - 0.02 },
      );

      const barrierHit = localU > 0.82;
      const borderAlpha = isWinner && settled > 0.25 ? 0.45 + settled * 0.5 : 0.24;
      iso.quad3D(
        [
          [cx0, cardY, cardZ0],
          [cx1, cardY, cardZ0],
          [cx1, cardY, cardZ0 + cardH],
          [cx0, cardY, cardZ0 + cardH],
        ],
        {
          fill: isWinner && settled > 0.35 ? rgba(accent, 0.13) : pal.panelRecess,
          stroke: isWinner && settled > 0.25 ? rgba(accent, borderAlpha) : pal.ink(0.24),
          lw: isWinner && settled > 0.35 ? 1.15 : 0.85,
          alpha: isWinner ? 1 : 1 - settled * 0.45,
        },
        cardDepth,
      );

      const xMaster0 = cx0 + 0.08;
      const xFork = lerp(cx0, cx1, 0.2);
      const xJoin = lerp(cx0, cx1, 0.8);
      const xMaster1 = cx1 - 0.08;
      const zMid = cardZ0 + cardH * 0.5;
      const threadZs = [0.16, 0.39, 0.61, 0.84].map((f) => cardZ0 + cardH * f);
      const cardAlpha = isWinner ? 1 : 1 - settled * 0.45;

      iso.polyLine3D(
        [
          [xMaster0, cardY + 0.008, zMid],
          [xFork, cardY + 0.008, zMid],
        ],
        {
          color: localU > 0.02 ? rgba(accent, 0.85) : pal.ink(0.28),
          lw: 1.4,
          alpha: cardAlpha,
          depth: cardDepth + 0.012,
        },
      );

      const nodeSkews = variance.threadSkew[i] ?? [1, 1, 1, 1];
      let allArrived = true;
      threadZs.forEach((tz, ti) => {
        const skew = nodeSkews[ti] ?? 1;
        const tProg = clamp01(((localU - 0.05) * skew) / 0.72);
        if (tProg < 0.99) allArrived = false;
        iso.polyLine3D(
          [
            [xFork, cardY + 0.006, tz],
            [xJoin, cardY + 0.006, tz],
          ],
          { color: pal.ink(0.16), lw: 0.9, alpha: cardAlpha, depth: cardDepth + 0.01 },
        );
        if (tProg > 0.02) {
          const tx = lerp(xFork, xJoin, tProg);
          iso.polyLine3D(
            [
              [xFork, cardY + 0.009, zMid],
              [xFork, cardY + 0.009, tz],
              [tx, cardY + 0.009, tz],
            ],
            {
              color: isWinner ? rgba(accent, 0.95) : pal.green(0.85),
              lw: isWinner ? 1.5 : 1.25,
              alpha: cardAlpha,
              depth: cardDepth + 0.015,
            },
          );
          iso.glowDot3D(
            [tx, cardY + 0.01, tz],
            1.4,
            isWinner ? rgba(accent, 1) : pal.green(0.95),
            { halo: isWinner && tProg > 0.95, alpha: cardAlpha, depth: cardDepth + 0.02 },
          );
        }
      });

      const barrierOpen = allArrived && barrierHit;
      iso.polyLine3D(
        [
          [xJoin, cardY + 0.009, threadZs[0]!],
          [xJoin, cardY + 0.009, threadZs[3]!],
        ],
        {
          color: barrierOpen ? rgba(accent, 0.95) : pal.ink(0.24),
          lw: barrierOpen ? 1.5 : 0.9,
          alpha: cardAlpha,
          depth: cardDepth + 0.016,
        },
      );
      if (barrierOpen) {
        iso.polyLine3D(
          [
            [xJoin, cardY + 0.009, zMid],
            [xMaster1, cardY + 0.009, zMid],
          ],
          {
            color: isWinner ? rgba(accent, 1) : pal.green(0.9),
            lw: 1.5,
            alpha: cardAlpha,
            depth: cardDepth + 0.017,
          },
        );
      }

      iso.label3D(
        [cx0 + 0.05, cardY, cardZ0 + cardH + 0.14],
        isWinner && settled > 0.45 ? `OMP 0${i + 1} · BARRIER` : `OMP 0${i + 1} · 4T`,
        {
          color: isWinner && settled > 0.45 ? rgba(accent, 1) : pal.labelMuted,
          size: 8.5,
          align: 'left',
          alpha: cardAlpha,
        },
      );
    }

    // Mode 3 (Software Engineering): CI/test progress card above each isolated sandbox
    if (mode === 'software') {
      const localU = clamp01((runU - i * 0.05) / 0.78);
      const isRetryBranch = i === retryBranch;
      const inFault = isRetryBranch && localU > 0.42 && localU < 0.66;
      const passed = localU >= 0.86 || settled > 0.2;

      const cardZ0 = 1.52;
      const cardH = 0.62;
      const cardY = sy + srvD;
      const cx0 = srvX + 0.04;
      const cx1 = srvX + srvW - 0.04;
      const cardDepth = srvX + srvW * 0.5 + cardY + (cardZ0 + cardH * 0.5) * 1.5;

      iso.polyLine3D(
        [
          [srvX + srvW * 0.5, cardY, srvH],
          [srvX + srvW * 0.5, cardY, cardZ0],
        ],
        { color: pal.ink(0.2), lw: 0.8, depth: cardDepth - 0.02 },
      );

      const strokeCol = inFault
        ? pal.red(0.85)
        : passed
          ? pal.green(0.8)
          : pal.ink(0.28);
      const fillCol = inFault
        ? pal.red(0.12)
        : passed
          ? pal.green(0.11)
          : pal.panelRecess;

      iso.quad3D(
        [
          [cx0, cardY, cardZ0],
          [cx1, cardY, cardZ0],
          [cx1, cardY, cardZ0 + cardH],
          [cx0, cardY, cardZ0 + cardH],
        ],
        { fill: fillCol, stroke: strokeCol, lw: passed || inFault ? 1.15 : 0.85 },
        cardDepth,
      );

      for (let row = 0; row < 3; row += 1) {
        const rz = lerp(cardZ0 + 0.14, cardZ0 + cardH - 0.14, row / 2);
        const rowProg = clamp01((localU - row * 0.22) / 0.35);
        iso.polyLine3D(
          [
            [cx0 + 0.1, cardY + 0.008, rz],
            [cx1 - 0.1, cardY + 0.008, rz],
          ],
          { color: pal.ink(0.14), lw: 2.2, depth: cardDepth + 0.01 },
        );
        if (rowProg > 0.02) {
          const barColor =
            inFault && row === 1
              ? pal.red(0.95)
              : passed || rowProg >= 0.99
                ? pal.green(0.95)
                : rgba(accent, 0.9);
          iso.polyLine3D(
            [
              [cx0 + 0.1, cardY + 0.01, rz],
              [lerp(cx0 + 0.1, cx1 - 0.1, rowProg), cardY + 0.01, rz],
            ],
            { color: barColor, lw: 2.4, depth: cardDepth + 0.015 },
          );
        }
      }

      const tag = inFault
        ? `PR 0${i + 1} · RETRY`
        : passed
          ? `PR 0${i + 1} · PASS`
          : `PR 0${i + 1} · TEST`;
      iso.label3D([cx0 + 0.05, cardY, cardZ0 + cardH + 0.14], tag, {
        color: inFault ? pal.red(0.95) : passed ? pal.green(0.95) : pal.labelMuted,
        size: 8.5,
        align: 'left',
      });
    }
  });

  // Mode 1 (AI Training): 3D rectangular Ring All-Reduce loop
  if (mode === 'ai') {
    const ringZ = srvH + 0.34;
    const rx0 = srvX + 0.24;
    const rx1 = srvX + srvW - 0.24;
    const ryFront = serverYs[0]! + srvD * 0.5;
    const ryBack = serverYs[3]! + srvD * 0.5;
    const ringLoop: Vec3[] = [
      [rx0, ryFront, ringZ],
      [rx1, ryFront, ringZ],
      [rx1, ryBack, ringZ],
      [rx0, ryBack, ringZ],
      [rx0, ryFront, ringZ],
    ];

    serverYs.forEach((sy) => {
      const cy = sy + srvD * 0.5;
      iso.polyLine3D(
        [
          [rx1, cy, srvH],
          [rx1, cy, ringZ],
        ],
        { color: pal.ink(0.24), lw: 1, overlay: true },
      );
      iso.glowDot3D(
        [rx1, cy, ringZ],
        1.7,
        ddpRingBeat > 0.1 ? rgba(accent, 0.9) : pal.ink(0.45),
        { overlay: true },
      );
    });

    iso.polyLine3D(ringLoop, {
      color: ddpRingBeat > 0.1 ? rgba(accent, 0.32 + ddpRingBeat * 0.52) : pal.ink(0.24),
      lw: 1.35,
      overlay: true,
    });

    if (ddpRingBeat > 0.05) {
      [0, 0.5].forEach((offset) => {
        const ringP = (t * 0.55 + offset) % 1;
        drawOpticalRail(iso, ringLoop, {
          baseColor: 'rgba(0,0,0,0)',
          hotColor: rgba(accent, 0.96 * ddpRingBeat),
          progress: ringP,
          tail: 0.28,
          lw: 2.1,
          overlay: true,
          dotRadius: 2.8,
        });
      });
    }

    iso.label3D([srvX + srvW * 0.5, ryBack - 0.4, ringZ + 0.18], 'RING ALL-REDUCE', {
      color: ddpRingBeat > 0.25 ? rgba(accent, 1) : pal.labelMuted,
      size: 9,
      align: 'center',
    });
  }

  const rackGlow =
    promoteP >= 0.45
      ? smooth((promoteP - 0.45) / 0.55)
      : serveP >= 0
        ? 0.95
        : returnP >= 0
          ? 0.75 * (1 - returnP)
          : 0.18;
  drawModelRack(iso, rackOx, rackOy, accent, 2, rackGlow, {
    w: rackW,
    d: rackD,
    h: 1.38,
  });

  iso.prism(apiOx, apiOy, 0, apiW, apiD, 0.62, {
    ...pal.chassis,
    stroke: serveP >= 0 ? pal.green(0.75) : pal.green(0.32),
  });
  iso.panel(apiOx, apiOy, 0, apiW, apiD, 0.62, 'left', {
    u0: 0.12,
    u1: 0.88,
    v0: 0.25,
    v1: 0.75,
    fill: pal.panelRecess,
    stroke: pal.green(0.45),
  });
  iso.glowDot3D(
    [apiOx + apiW * 0.5, apiOy + apiD, 0.31],
    2.2,
    serveP >= 0 ? pal.green(1) : pal.green(0.45),
    { halo: serveP >= 0, overlay: true },
  );

  // Strictly axis-aligned optical bus (pure ±X / ±Y)
  const BUS_X = 4.25;
  const lapOutY = lapOy + 0.44;
  const lapOutPort: Vec3 = [lapOx + 1.28, lapOutY, 0.04];
  const lapFrontY = serverYs[0]! + srvD + 0.52;

  const srvPort = (i: number): Vec3 => [srvX + srvW, serverYs[i]! + srvD * 0.5, 0.04];
  const srvBus = (i: number): Vec3 => [BUS_X, serverYs[i]! + srvD * 0.5, 0.04];

  const rackInY = rackOy + rackD * 0.5;
  const rackInPort: Vec3 = [rackOx, rackInY, 0.04];
  const rackBusPt: Vec3 = [BUS_X, rackInY, 0.04];

  const apiY = apiOy + apiD * 0.5;
  const apiRightX = rackOx + rackW + 0.55;

  const baseStyle = { color: pal.ink(0.22), lw: 1.05, overlay: true };

  iso.polyLine3D(
    [lapOutPort, [lapOutPort[0], lapFrontY, 0.04], [BUS_X, lapFrontY, 0.04], srvBus(3)],
    baseStyle,
  );

  serverYs.forEach((_, i) => {
    iso.polyLine3D([srvBus(i), srvPort(i)], baseStyle);
    iso.glowDot3D(srvBus(i), 1.5, pal.ink(0.32), { overlay: true });
  });

  iso.polyLine3D([rackBusPt, rackInPort], baseStyle);
  iso.glowDot3D(rackBusPt, 1.5, pal.ink(0.32), { overlay: true });

  const servePath: Vec3[] = [
    [rackOx + rackW, rackInY, 0.04],
    [apiRightX, rackInY, 0.04],
    [apiRightX, apiY, 0.04],
    [apiOx + apiW, apiY, 0.04],
  ];
  iso.polyLine3D(servePath, {
    color: pal.green(serveP >= 0 ? 0.5 : 0.2),
    lw: 1.15,
    overlay: true,
  });

  if (dispatchP >= 0) {
    serverYs.forEach((_, i) => {
      const p: Vec3[] = [
        lapOutPort,
        [lapOutPort[0], lapFrontY, 0.04],
        [BUS_X, lapFrontY, 0.04],
        srvBus(i),
        srvPort(i),
      ];
      drawOpticalRail(iso, p, {
        baseColor: 'rgba(0,0,0,0)',
        hotColor: rgba(accent, 0.98),
        progress: clamp01(dispatchP * 1.1 - i * 0.04),
        tail: 0.28,
        lw: 1.5,
        overlay: true,
        dotRadius: 2.3,
      });
    });
  }

  if (promoteP >= 0) {
    const sources = mode === 'science' ? [bestNode] : [0, 1, 2, 3];
    const promoCol = mode === 'software' ? pal.green(0.95) : rgba(accent, 0.98);
    sources.forEach((si) => {
      const p: Vec3[] = [srvPort(si), srvBus(si), rackBusPt, rackInPort];
      drawOpticalRail(iso, p, {
        baseColor: 'rgba(0,0,0,0)',
        hotColor: promoCol,
        progress: promoteP,
        tail: 0.34,
        lw: 1.7,
        overlay: true,
        dotRadius: 2.5,
      });
    });
  }

  if (serveP >= 0) {
    drawOpticalRail(iso, servePath, {
      baseColor: 'rgba(0,0,0,0)',
      hotColor: pal.green(0.98),
      progress: serveP,
      tail: 0.36,
      lw: 1.8,
      overlay: true,
      dotRadius: 2.7,
    });
  }

  if (returnP >= 0) {
    const backPath: Vec3[] = [
      rackInPort,
      rackBusPt,
      [BUS_X, lapFrontY, 0.04],
      [lapOutPort[0], lapFrontY, 0.04],
      lapOutPort,
    ];
    drawOpticalRail(iso, backPath, {
      baseColor: 'rgba(0,0,0,0)',
      hotColor: pal.green(0.95),
      progress: returnP,
      tail: 0.32,
      lw: 1.5,
      overlay: true,
      dotRadius: 2.4,
    });
  }

  const leftLabel =
    mode === 'ai' ? 'YOUR CODE' : mode === 'science' ? 'OPENMP' : 'BYOA · REPO';
  const rackLabel =
    mode === 'ai'
      ? `SAVED MODELS · v${version}`
      : mode === 'science'
        ? `SHARED RESULTS · v${version}`
        : `ARTIFACTS · v${version}`;
  const rightLabel =
    mode === 'ai' ? 'LIVE API' : mode === 'science' ? 'ANALYSIS' : 'PREVIEW';

  iso.label3D([lapOx + 0.1, lapOy + 1.55, 0], leftLabel, {
    color: pal.labelMuted,
    size: 9.5,
    align: 'center',
    dy: 8,
  });
  iso.label3D([rackOx + rackW * 0.5, rackOy + rackD + 0.72, 0], rackLabel, {
    color: pal.labelMuted,
    size: 9.5,
    align: 'center',
    dy: 8,
  });
  iso.label3D([apiOx + apiW * 0.5, apiOy - 0.38, 0.72], rightLabel, {
    color: pal.labelMuted,
    size: 9.5,
    align: 'center',
  });
}

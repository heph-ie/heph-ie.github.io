import {
  IsoEngine,
  pulseWindow,
  rgba,
  smooth,
  type SceneDef,
} from './isoEngine';

/** Helper: draw a sculpted compute tray with 4 quadrant sub-modules (cubes + quarter-arcs) */
function drawComputeTray(
  iso: IsoEngine,
  ox: number,
  oy: number,
  active: number,
  accent: [number, number, number],
  hotSlot: 0 | 1 = 0,
): void {
  // Base plinth
  iso.prism(ox, oy, 0, 1.9, 1.9, 0.22, {
    top: '#121218',
    left: '#0c0c11',
    right: '#09090d',
    stroke: 'rgba(255,255,255,0.22)',
  });

  // 4 precision quadrant modules inside the tray
  const lift = active * 0.36;

  // Back-left slot (cube — hot when hotSlot === 0)
  iso.hotPrism(
    ox + 0.14,
    oy + 0.14,
    0.22 + (hotSlot === 0 ? lift : 0),
    0.74,
    0.74,
    0.24 + (hotSlot === 0 ? active * 0.16 : 0),
    accent,
    hotSlot === 0 ? active : 0,
  );

  // Back-right slot (quarter-arc core)
  iso.quarter(ox + 1.02, oy + 0.88, 0.22, 0.72, 0.22, -Math.PI * 0.5, {
    top: '#16161d',
    left: '#0f0f15',
    right: '#0b0b10',
    stroke: 'rgba(255,255,255,0.2)',
  });

  // Front-left slot (quarter-arc core)
  iso.quarter(ox + 0.88, oy + 1.02, 0.22, 0.72, 0.22, Math.PI * 0.5, {
    top: '#16161d',
    left: '#0f0f15',
    right: '#0b0b10',
    stroke: 'rgba(255,255,255,0.2)',
  });

  // Front-right slot (cube — hot when hotSlot === 1)
  iso.hotPrism(
    ox + 1.02,
    oy + 1.02,
    0.22 + (hotSlot === 1 ? lift : 0),
    0.74,
    0.74,
    0.24 + (hotSlot === 1 ? active * 0.16 : 0),
    accent,
    hotSlot === 1 ? active : 0,
  );
}

/** Helper: sculpted isometric workstation / laptop */
function drawWorkstation(
  iso: IsoEngine,
  ox: number,
  oy: number,
  pulse: number,
  accent: [number, number, number],
): void {
  // Base deck
  iso.prism(ox, oy, 0, 1.55, 1.25, 0.12, {
    top: '#15151c',
    left: '#0f0f14',
    right: '#0a0a0e',
    stroke: 'rgba(255,255,255,0.28)',
  });
  // Keyboard recess
  iso.prism(ox + 0.24, oy + 0.16, 0.12, 0.84, 0.92, 0.03, {
    top: '#101016',
    left: '#0b0b10',
    right: '#09090d',
    stroke: 'rgba(255,255,255,0.14)',
  });
  // Upright display lid
  iso.prism(ox, oy + 0.04, 0.12, 0.1, 1.17, 1.05, {
    top: '#191922',
    left: '#121218',
    right: '#0d0d13',
    stroke: 'rgba(255,255,255,0.32)',
  });
  // Live molten indicator block on screen face
  iso.hotPrism(ox + 0.1, oy + 0.44, 0.52, 0.04, 0.36, 0.28, accent, 0.45 + pulse * 0.55);
}

export const ISO_SCENES: Record<string, SceneDef> = {
  /**
   * 1. HEPHAESTUS — Workstation connected by pulsing floor rails to 3 GPU Forge Trays
   */
  hephaestus: {
    period: 6.0,
    still: 1.4,
    grid: true,
    pad: [16, 18, 16, 18],
    draw(iso, t, accent) {
      const p0 = pulseWindow(t, 0.0, 2.3, 6.0);
      const p1 = pulseWindow(t, 2.0, 2.3, 6.0);
      const p2 = pulseWindow(t, 4.0, 2.3, 6.0);
      const anyPulse = Math.max(p0, p1, p2);

      // Floor signal rails running cleanly beneath trays
      const trayXs = [2.25, 4.55, 6.85];
      const pulses = [p0, p1, p2];

      // Main spine rail along front edge y = 2.45
      iso.wire(
        [
          [0.78, 1.25],
          [0.78, 2.45],
          [7.8, 2.45],
        ],
        {
          color: 'rgba(255,255,255,0.2)',
          dash: [4, 4],
          offset: -t * 14,
        },
      );

      trayXs.forEach((tx, idx) => {
        const p = pulses[idx] ?? 0;
        // Static guide branch
        iso.wire(
          [
            [tx + 0.95, 2.45],
            [tx + 0.95, 1.9],
          ],
          { color: 'rgba(255,255,255,0.18)', dash: [3, 3] },
        );
        // Active molten signal overlay from workstation to active tray
        if (p > 0.04) {
          iso.wire(
            [
              [0.78, 1.25],
              [0.78, 2.45],
              [tx + 0.95, 2.45],
              [tx + 0.95, 1.9],
            ],
            {
              color: rgba(accent, 0.35 + p * 0.65),
              lw: 1.35,
              dash: [5, 4],
              offset: -t * 28,
            },
          );
        }
      });

      drawWorkstation(iso, 0, 0.3, anyPulse, accent);
      drawComputeTray(iso, 2.25, 0, p0, accent, 0);
      drawComputeTray(iso, 4.55, 0, p1, accent, 1);
      drawComputeTray(iso, 6.85, 0, p2, accent, 0);
    },
  },

  /**
   * 2. WORKBENCH — Central command console dispatching synchronized agent pods
   */
  workbench: {
    period: 5.4,
    still: 1.2,
    grid: true,
    pad: [16, 16, 16, 16],
    draw(iso, t, accent) {
      const p0 = pulseWindow(t, 0.0, 2.2, 5.4);
      const p1 = pulseWindow(t, 1.8, 2.2, 5.4);
      const p2 = pulseWindow(t, 3.6, 2.2, 5.4);

      const targets: Array<{ x: number; y: number; p: number }> = [
        { x: 3.1, y: -1.1, p: p0 },
        { x: 3.1, y: 0.75, p: p1 },
        { x: 3.1, y: 2.6, p: p2 },
      ];

      targets.forEach((tg) => {
        const path: Array<[number, number]> = [
          [1.55, 1.25],
          [2.35, 1.25],
          [2.35, tg.y + 0.55],
          [tg.x, tg.y + 0.55],
        ];
        iso.wire(path, { color: 'rgba(255,255,255,0.18)', dash: [3, 3] });
        if (tg.p > 0.05) {
          iso.wire(path, {
            color: rgba(accent, 0.35 + tg.p * 0.65),
            lw: 1.3,
            dash: [5, 4],
            offset: -t * 26,
          });
        }
      });

      // Central Command Console plinth
      iso.prism(0, 0.45, 0, 1.55, 1.6, 0.28, {
        top: '#15151c',
        left: '#0f0f15',
        right: '#0a0a0f',
        stroke: 'rgba(255,255,255,0.28)',
      });
      iso.hotPrism(0.32, 0.78, 0.28, 0.9, 0.92, 0.22 + Math.max(p0, p1, p2) * 0.14, accent, 0.65);

      // 3 coordinated agent pods
      targets.forEach((tg) => {
        iso.prism(tg.x, tg.y, 0, 1.15, 1.1, 0.2, {
          top: '#121218',
          left: '#0d0d12',
          right: '#09090d',
          stroke: 'rgba(255,255,255,0.22)',
        });
        iso.hotPrism(
          tg.x + 0.22,
          tg.y + 0.22,
          0.2 + tg.p * 0.3,
          0.7,
          0.66,
          0.22 + tg.p * 0.16,
          accent,
          tg.p,
        );
      });
    },
  },

  /**
   * 3. EVAL LOOP — 4 parallel candidate bars evaluated, winner promoted to Artifact pedestal
   */
  eval: {
    period: 5.6,
    still: 3.1,
    grid: true,
    pad: [18, 16, 14, 16],
    draw(iso, t, accent) {
      const phase = (t % 5.6) / 5.6;
      // Sweep across 4 bars (0..0.55), hold winner promotion (0.55..0.92)
      const sweep = Math.min(1, phase / 0.52);
      const promote = phase > 0.48 && phase < 0.94 ? smooth(Math.min(1, (phase - 0.48) / 0.16)) : 0;

      // Promotion rail from winning bar (index 3) to Artifact pedestal
      const rail: Array<[number, number]> = [
        [2.75, 1.45],
        [4.55, 1.45],
      ];
      iso.wire(rail, { color: 'rgba(255,255,255,0.18)', dash: [3, 3] });
      if (promote > 0.04) {
        iso.wire(rail, {
          color: rgba(accent, 0.35 + promote * 0.65),
          lw: 1.35,
          dash: [5, 4],
          offset: -t * 28,
        });
      }

      // Benchmark plinth
      iso.prism(0, 0, 0, 3.2, 2.2, 0.22, {
        top: '#121218',
        left: '#0c0c11',
        right: '#09090d',
        stroke: 'rgba(255,255,255,0.22)',
      });

      const heights = [0.58, 1.02, 0.78, 1.42];
      heights.forEach((h, idx) => {
        const bx = 0.24 + idx * 0.72;
        const scanned = Math.max(0, 1 - Math.abs(sweep * 3.4 - idx) * 1.4);
        const isWinner = idx === 3;
        const glow = isWinner ? Math.max(scanned * 0.6, promote) : scanned * 0.42;
        iso.hotPrism(bx, 0.55, 0.22, 0.48, 1.1, h * (0.88 + glow * 0.12), accent, glow);
      });

      // Artifact promotion pedestal (right)
      iso.prism(4.55, 0.75, 0, 1.35, 1.35, 0.22, {
        top: '#14141b',
        left: '#0e0e14',
        right: '#0a0a0e',
        stroke: promote > 0.2 ? rgba(accent, 0.65) : 'rgba(255,255,255,0.24)',
      });
      iso.hotPrism(
        4.84,
        1.04,
        0.22 + promote * 0.32,
        0.76,
        0.76,
        0.54,
        accent,
        0.25 + promote * 0.75,
      );
    },
  },

  /**
   * 4. SANDBOXES — Walled ephemeral environments popping up & vanishing beside sealed Vault
   */
  sandboxes: {
    period: 5.2,
    still: 1.3,
    grid: true,
    pad: [16, 16, 16, 16],
    draw(iso, t, accent) {
      const p0 = pulseWindow(t, 0.0, 2.4, 5.2);
      const p1 = pulseWindow(t, 2.4, 2.4, 5.2);

      // Sandbox 1 (left)
      iso.prism(0, 0.2, 0, 1.8, 1.8, 0.16, {
        top: '#111117',
        left: '#0b0b10',
        right: '#09090d',
        stroke: 'rgba(255,255,255,0.22)',
      });
      if (p0 > 0.03) {
        iso.hotPrism(0.45, 0.65, 0.16 + p0 * 0.16, 0.9, 0.9, 0.15 + p0 * 0.62, accent, p0);
      }
      iso.fence(0.06, 0.26, 0.16, 1.68, 1.68, 0.96, rgba(accent, 0.32 + p0 * 0.45), 0.8);

      // Sandbox 2 (middle)
      iso.prism(2.35, 0.2, 0, 1.8, 1.8, 0.16, {
        top: '#111117',
        left: '#0b0b10',
        right: '#09090d',
        stroke: 'rgba(255,255,255,0.22)',
      });
      if (p1 > 0.03) {
        iso.hotPrism(2.8, 0.65, 0.16 + p1 * 0.16, 0.9, 0.9, 0.15 + p1 * 0.62, accent, p1);
      }
      iso.fence(2.41, 0.26, 0.16, 1.68, 1.68, 0.96, rgba(accent, 0.32 + p1 * 0.45), 0.8);

      // Sealed Vault across clean air gap (right — never breached)
      iso.prism(5.05, 0.45, 0, 1.25, 1.3, 1.05, {
        top: '#16161d',
        left: '#101016',
        right: '#0b0b10',
        stroke: 'rgba(52,211,153,0.55)',
      });
      iso.prism(5.32, 0.72, 1.05, 0.7, 0.76, 0.12, {
        top: 'rgba(52,211,153,0.28)',
        left: 'rgba(52,211,153,0.18)',
        right: 'rgba(52,211,153,0.12)',
        stroke: 'rgba(52,211,153,0.72)',
      });
    },
  },

  /**
   * 5. SERVING — Versioned artifact stack feeding live gateway fanning out 3 endpoint rails
   */
  serving: {
    period: 4.5,
    still: 1.5,
    grid: true,
    pad: [16, 16, 16, 16],
    draw(iso, t, accent) {
      const pIn = pulseWindow(t, 0.0, 2.0, 4.5);
      const pOut0 = pulseWindow(t, 1.2, 1.8, 4.5);
      const pOut1 = pulseWindow(t, 1.6, 1.8, 4.5);
      const pOut2 = pulseWindow(t, 2.0, 1.8, 4.5);

      // Input rail from Artifact stack to Gateway
      iso.wire(
        [
          [1.3, 1.1],
          [2.55, 1.1],
        ],
        {
          color: rgba(accent, 0.32 + pIn * 0.65),
          lw: 1.3,
          dash: [4, 4],
          offset: -t * 24,
        },
      );

      // 3 outgoing live endpoint rails
      const ys = [0.25, 1.1, 1.95];
      const outs = [pOut0, pOut1, pOut2];
      ys.forEach((ey, idx) => {
        const p = outs[idx] ?? 0;
        const pts: Array<[number, number]> = [
          [3.95, 1.1],
          [4.6, 1.1],
          [4.6, ey],
          [6.1, ey],
        ];
        iso.wire(pts, { color: 'rgba(255,255,255,0.18)', dash: [3, 3] });
        if (p > 0.05) {
          iso.wire(pts, {
            color: rgba(accent, 0.35 + p * 0.65),
            lw: 1.35,
            dash: [5, 4],
            offset: -t * 30,
          });
        }
      });

      // Versioned Artifact Stack (3 layered slabs)
      iso.prism(0, 0.45, 0, 1.3, 1.3, 0.24, { top: '#131319', stroke: 'rgba(255,255,255,0.22)' });
      iso.prism(0.06, 0.51, 0.32, 1.18, 1.18, 0.24, { top: '#16161e', stroke: 'rgba(255,255,255,0.26)' });
      iso.hotPrism(0.12, 0.57, 0.64 + pIn * 0.14, 1.06, 1.06, 0.24, accent, 0.35 + pIn * 0.65);

      // Serving Gateway hub
      iso.prism(2.55, 0.4, 0, 1.4, 1.4, 0.34, {
        top: '#15151c',
        left: '#0f0f15',
        right: '#0a0a0f',
        stroke: 'rgba(255,255,255,0.28)',
      });
      iso.hotPrism(
        2.85,
        0.7,
        0.34,
        0.8,
        0.8,
        0.52,
        accent,
        0.45 + Math.max(pOut0, pOut1, pOut2) * 0.55,
      );

      // 3 compact endpoint receivers
      ys.forEach((ey, idx) => {
        const p = outs[idx] ?? 0;
        iso.hotPrism(6.05, ey - 0.22, 0, 0.46, 0.46, 0.22 + p * 0.18, accent, p);
      });
    },
  },
};

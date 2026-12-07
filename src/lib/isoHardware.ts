import { IsoEngine, rgba, type BoxStyle, type Vec3 } from './isoEngine';

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Linear travel window: returns 0..1 while active, else -1 */
export const travel = (cycle: number, start: number, dur: number): number => {
  const p = (cycle - start) / dur;
  return p > 0 && p < 1 ? p : -1;
};

export interface IsoPalette {
  light: boolean;
  voidRgb: [number, number, number];
  accent: [number, number, number];
  ink: (a: number) => string;
  green: (a: number) => string;
  red: (a: number) => string;
  cyan: (a: number) => string;
  chassis: BoxStyle;
  chassisDark: BoxStyle;
  laptopDeck: BoxStyle;
  lidTop: string;
  lidRight: string;
  lidBezel: string;
  screenFill: string;
  keyWell: string;
  spacebar: string;
  trackpad: string;
  bladeIdle: string;
  bladeHot: string;
  panelRecess: string;
  labelMuted: string;
  gridColor: string;
}

export function getIsoPalette(): IsoPalette {
  const cls =
    typeof document !== 'undefined' ? document.documentElement.classList : null;
  const light = Boolean(cls?.contains('theme-light'));
  const phosphor = Boolean(cls?.contains('theme-phosphor'));

  if (light) {
    return {
      light: true,
      voidRgb: [243, 241, 236],
      accent: [232, 74, 18],
      ink: (a) => `rgba(20,20,23,${clamp01(a).toFixed(3)})`,
      green: (a) => `rgba(13,148,104,${clamp01(a).toFixed(3)})`,
      red: (a) => `rgba(220,38,38,${clamp01(a).toFixed(3)})`,
      cyan: (a) => `rgba(14,116,144,${clamp01(a).toFixed(3)})`,
      chassis: {
        top: '#faf8f4',
        left: '#e8e4db',
        right: '#d8d2c6',
        stroke: 'rgba(20,20,23,0.34)',
      },
      chassisDark: {
        top: '#f0ede6',
        left: '#e1dcd2',
        right: '#d2ccc0',
        stroke: 'rgba(20,20,23,0.28)',
      },
      laptopDeck: {
        top: '#fbf9f6',
        left: '#e6e2d9',
        right: '#d6d0c4',
        stroke: 'rgba(20,20,23,0.38)',
      },
      lidTop: '#ffffff',
      lidRight: '#ded9ce',
      lidBezel: '#23232b',
      screenFill: '#14141a',
      keyWell: '#d8d3c8',
      spacebar: '#ccc6b9',
      trackpad: '#e4dfd5',
      bladeIdle: '#e3ded4',
      bladeHot: '#f6e7e0',
      panelRecess: '#e4e0d6',
      labelMuted: '#27272a',
      gridColor: 'rgba(20,20,23,0.085)',
    };
  }

  const accent: [number, number, number] = phosphor ? [61, 255, 127] : [255, 90, 31];
  return {
    light: false,
    voidRgb: phosphor ? [3, 10, 5] : [9, 9, 11],
    accent,
    ink: (a) => `rgba(255,255,255,${clamp01(a).toFixed(3)})`,
    green: (a) => `rgba(52,211,153,${clamp01(a).toFixed(3)})`,
    red: (a) => `rgba(248,113,113,${clamp01(a).toFixed(3)})`,
    cyan: (a) => `rgba(148,210,255,${clamp01(a).toFixed(3)})`,
    chassis: {
      top: '#17171f',
      left: '#101016',
      right: '#0a0a0f',
      stroke: 'rgba(255,255,255,0.28)',
    },
    chassisDark: {
      top: '#13131a',
      left: '#0d0d13',
      right: '#08080c',
      stroke: 'rgba(255,255,255,0.22)',
    },
    laptopDeck: {
      top: '#1b1b24',
      left: '#121219',
      right: '#0b0b10',
      stroke: 'rgba(255,255,255,0.34)',
    },
    lidTop: '#262632',
    lidRight: '#121219',
    lidBezel: '#15151d',
    screenFill: '#07070a',
    keyWell: '#0b0b10',
    spacebar: '#14141d',
    trackpad: '#111118',
    bladeIdle: '#0d0d13',
    bladeHot: '#151218',
    panelRecess: '#0b0b10',
    labelMuted: '#e4e4e7',
    gridColor: phosphor ? 'rgba(61,255,127,0.11)' : 'rgba(255,255,255,0.09)',
  };
}

/** Evaluate a point at normalized position u (0..1) along a 3D polyline */
export function samplePath3D(pts: Vec3[], u: number): Vec3 {
  if (pts.length === 0) return [0, 0, 0];
  if (pts.length === 1) return pts[0]!;
  const clamped = clamp01(u);
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    segLens.push(len);
    total += len;
  }
  if (total <= 1e-6) return pts[0]!;
  let dist = clamped * total;
  for (let i = 0; i < segLens.length; i += 1) {
    const seg = segLens[i]!;
    if (dist <= seg || i === segLens.length - 1) {
      const f = seg > 1e-6 ? dist / seg : 0;
      const a = pts[i]!;
      const b = pts[i + 1]!;
      return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
    }
    dist -= seg;
  }
  return pts[pts.length - 1]!;
}

/** Extract an exact sub-polyline from u0..u1 preserving EVERY interior corner vertex (zero corner cutting) */
export function slicePath3D(pts: Vec3[], u0: number, u1: number): Vec3[] {
  const start = clamp01(u0);
  const end = clamp01(u1);
  if (end <= start + 1e-4 || pts.length < 2) return [];

  const cum: number[] = [0];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    total += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    cum.push(total);
  }
  if (total <= 1e-6) return [];

  const d0 = start * total;
  const d1 = end * total;
  const out: Vec3[] = [samplePath3D(pts, start)];

  for (let i = 1; i < pts.length - 1; i += 1) {
    const d = cum[i]!;
    if (d > d0 + 1e-5 && d < d1 - 1e-5) {
      out.push(pts[i]!);
    }
  }

  out.push(samplePath3D(pts, end));
  return out;
}

/** Draw an unobstructed 3D optical track + optional moving glowing pulse */
export function drawOpticalRail(
  iso: IsoEngine,
  pts: Vec3[],
  opts: {
    baseColor?: string;
    hotColor?: string;
    progress?: number;
    tail?: number;
    lw?: number;
    dash?: number[];
    overlay?: boolean;
    dotRadius?: number;
  } = {},
): void {
  const overlay = opts.overlay ?? false;
  iso.polyLine3D(pts, {
    color: opts.baseColor ?? 'rgba(255,255,255,0.18)',
    lw: opts.lw ?? 1,
    dash: opts.dash,
    overlay,
  });

  const p = opts.progress ?? -1;
  if (p >= 0 && p <= 1) {
    const tail = opts.tail ?? 0.24;
    const trail = slicePath3D(pts, Math.max(0, p - tail), p);
    const hot = opts.hotColor ?? '#ff5a1f';
    if (trail.length >= 2) {
      iso.polyLine3D(trail, {
        color: hot,
        lw: (opts.lw ?? 1) + 0.7,
        alpha: 0.94,
        overlay,
      });
    }
    const head = samplePath3D(pts, p);
    iso.glowDot3D(head, opts.dotRadius ?? 2.6, hot, {
      alpha: 1,
      halo: true,
      overlay,
    });
  }
}

export interface LaptopOpts {
  scale?: number;
  activity?: number;
  approved?: number;
  z?: number;
}

/** Precision 2.5D 108-degree reclined open laptop (theme-aware) */
export function drawLaptop(
  iso: IsoEngine,
  ox: number,
  oy: number,
  t: number,
  accent: [number, number, number],
  opts: LaptopOpts = {},
): void {
  const pal = getIsoPalette();
  const s = opts.scale ?? 1;
  const z0 = opts.z ?? 0;
  const act = clamp01(opts.activity ?? 0.55);
  const approved = clamp01(opts.approved ?? 0);

  const w = 1.65 * s;
  const d = 1.12 * s;
  const deckH = 0.068 * s;

  iso.prism(ox, oy, z0, w, d, deckH, { ...pal.laptopDeck, lw: 1 });

  iso.panel(ox, oy, z0, w, d, deckH, 'top', {
    u0: 0.07,
    u1: 0.93,
    v0: 0.14,
    v1: 0.63,
    fill: pal.keyWell,
    stroke: pal.ink(0.18),
    lw: 0.8,
  });

  iso.lines(ox, oy, z0, w, d, deckH, 'top', 4, {
    axis: 'u',
    u0: 0.09,
    u1: 0.91,
    v0: 0.16,
    v1: 0.61,
    color: pal.ink(0.16),
    lw: 0.75,
  });
  iso.lines(ox, oy, z0, w, d, deckH, 'top', 10, {
    axis: 'v',
    u0: 0.09,
    u1: 0.91,
    v0: 0.16,
    v1: 0.52,
    color: pal.ink(0.13),
    lw: 0.65,
  });
  iso.panel(ox, oy, z0, w, d, deckH, 'top', {
    u0: 0.3,
    u1: 0.7,
    v0: 0.54,
    v1: 0.6,
    fill: pal.spacebar,
    stroke: pal.ink(0.18),
    lw: 0.6,
  });

  iso.panel(ox, oy, z0, w, d, deckH, 'top', {
    u0: 0.34,
    u1: 0.66,
    v0: 0.69,
    v1: 0.93,
    fill: pal.trackpad,
    stroke: pal.ink(0.22),
    lw: 0.8,
  });

  iso.panel(ox, oy, z0, w, d, deckH, 'left', {
    u0: 0.42,
    u1: 0.58,
    v0: 0.45,
    v1: 0.92,
    fill: pal.keyWell,
    stroke: pal.ink(0.24),
    lw: 0.6,
  });

  const hingeY = oy + 0.04 * s;
  iso.prism(ox + 0.12 * s, hingeY, z0 + deckH, w - 0.24 * s, 0.055 * s, 0.045 * s, {
    ...pal.chassisDark,
    lw: 0.8,
  });

  const lidZ0 = z0 + deckH + 0.01 * s;
  const lidH = 0.96 * s;
  const tilt = 0.32 * s;
  const thick = 0.045 * s;
  const lx0 = ox + 0.02 * s;
  const lx1 = ox + w - 0.02 * s;
  const lyBot = oy + 0.055 * s;
  const lyTop = lyBot - tilt;

  const baseDepth = ox + w * 0.5 + (oy + d * 0.5) + (z0 + deckH) * 1.5;
  const lidDepth = baseDepth + 0.04;

  iso.quad3D(
    [
      [lx0, lyTop - thick, lidZ0 + lidH],
      [lx1, lyTop - thick, lidZ0 + lidH],
      [lx1, lyTop, lidZ0 + lidH],
      [lx0, lyTop, lidZ0 + lidH],
    ],
    { fill: pal.lidTop, stroke: pal.ink(0.34), lw: 0.9 },
    lidDepth,
  );

  iso.quad3D(
    [
      [lx1, lyBot - thick, lidZ0],
      [lx1, lyBot, lidZ0],
      [lx1, lyTop, lidZ0 + lidH],
      [lx1, lyTop - thick, lidZ0 + lidH],
    ],
    { fill: pal.lidRight, stroke: pal.ink(0.28), lw: 0.9 },
    lidDepth + 0.005,
  );

  iso.quad3D(
    [
      [lx0, lyBot, lidZ0],
      [lx1, lyBot, lidZ0],
      [lx1, lyTop, lidZ0 + lidH],
      [lx0, lyTop, lidZ0 + lidH],
    ],
    { fill: pal.lidBezel, stroke: pal.ink(0.36), lw: 1.05 },
    lidDepth + 0.01,
  );

  const screenPt = (u: number, v: number): Vec3 => [
    lerp(lx0, lx1, u),
    lerp(lyBot, lyTop, v) + 0.002,
    lerp(lidZ0, lidZ0 + lidH, v),
  ];

  iso.quad3D(
    [screenPt(0.055, 0.08), screenPt(0.945, 0.08), screenPt(0.945, 0.91), screenPt(0.055, 0.91)],
    {
      fill: pal.screenFill,
      stroke: approved > 0.2 ? pal.green(0.55 + approved * 0.4) : 'rgba(255,255,255,0.18)',
      lw: 0.85,
    },
    lidDepth + 0.015,
  );

  iso.glowDot3D(screenPt(0.5, 0.955), 0.9, 'rgba(255,255,255,0.42)', {
    depth: lidDepth + 0.02,
  });

  const lineSpecs = [
    { u0: 0.11, len: 0.46, hot: true },
    { u0: 0.15, len: 0.62, hot: false },
    { u0: 0.15, len: 0.38, hot: false },
    { u0: 0.19, len: 0.52, hot: true },
    { u0: 0.15, len: 0.44, hot: false },
    { u0: 0.11, len: 0.3, hot: false },
  ];
  lineSpecs.forEach((spec, idx) => {
    const v = 0.78 - idx * 0.11;
    const pulse = 0.78 + 0.22 * Math.sin(t * 2.1 + idx * 1.4);
    const u1 = Math.min(0.88, spec.u0 + spec.len * pulse);
    const color =
      approved > 0.35 && idx === 0
        ? pal.green(0.95)
        : spec.hot
          ? rgba(accent, 0.65 + act * 0.35)
          : 'rgba(255,255,255,0.42)';
    iso.polyLine3D([screenPt(spec.u0, v), screenPt(u1, v)], {
      color,
      lw: spec.hot ? 1.45 : 1.05,
      depth: lidDepth + 0.025,
    });
  });

  iso.glowDot3D(
    screenPt(0.86, 0.2),
    approved > 0.25 ? 2.1 : 1.5,
    approved > 0.25 ? pal.green(0.95) : rgba(accent, 0.55 + act * 0.45),
    {
      halo: act > 0.35 || approved > 0.25,
      depth: lidDepth + 0.03,
    },
  );
}

export interface GpuServerOpts {
  w?: number;
  d?: number;
  h?: number;
  z?: number;
  blades?: number;
  bladeLevels?: number[];
  ledColor?: (level: number) => string;
  dim?: number;
}

/** Precision 2.5D GPU Server Rack (theme-aware) */
export function drawGpuServer(
  iso: IsoEngine,
  ox: number,
  oy: number,
  accent: [number, number, number],
  opts: GpuServerOpts = {},
): { frontPort: Vec3; sidePort: Vec3; topCenter: Vec3 } {
  const pal = getIsoPalette();
  const w = opts.w ?? 1.42;
  const d = opts.d ?? 1.06;
  const h = opts.h ?? 1.38;
  const z0 = opts.z ?? 0;
  const blades = opts.blades ?? 4;
  const dim = clamp01(opts.dim ?? 0);
  const levels = opts.bladeLevels ?? Array.from({ length: blades }, () => 0);
  const maxLvl = Math.max(0, ...levels);
  const colorOf = opts.ledColor ?? ((lvl: number) => rgba(accent, 0.45 + lvl * 0.55));

  iso.prism(ox, oy, z0, w, d, h, {
    ...pal.chassis,
    stroke: maxLvl > 0.35 ? rgba(accent, 0.34 + maxLvl * 0.34) : pal.chassis.stroke,
    lw: 1.05,
    alpha: 1 - dim * 0.5,
  });

  iso.lines(ox, oy, z0, w, d, h, 'top', 4, {
    axis: 'v',
    u0: 0.14,
    u1: 0.86,
    v0: 0.12,
    v1: 0.88,
    color: pal.ink(0.11),
    lw: 0.8,
    alpha: 1 - dim * 0.5,
  });

  iso.lines(ox, oy, z0, w, d, h, 'right', 6, {
    axis: 'u',
    u0: 0.14,
    u1: 0.86,
    v0: 0.14,
    v1: 0.86,
    color: pal.ink(0.14),
    lw: 0.75,
    alpha: 1 - dim * 0.5,
  });

  const frontDepth = ox + w * 0.5 + (oy + d * 0.5) + (z0 + h * 0.5) * 1.5;
  const marginV = 0.08;
  const stepV = (1 - marginV * 2) / blades;

  for (let i = 0; i < blades; i += 1) {
    const lvl = clamp01(levels[i] ?? 0);
    const v0 = marginV + i * stepV + 0.015;
    const v1 = marginV + (i + 1) * stepV - 0.015;
    const vMid = (v0 + v1) * 0.5;

    iso.panel(ox, oy, z0, w, d, h, 'left', {
      u0: 0.07,
      u1: 0.93,
      v0,
      v1,
      fill: lvl > 0.2 ? pal.bladeHot : pal.bladeIdle,
      stroke: lvl > 0.25 ? rgba(accent, 0.3 + lvl * 0.45) : pal.ink(0.18),
      lw: 0.85,
      alpha: 1 - dim * 0.45,
    });

    iso.lines(ox, oy, z0, w, d, h, 'left', 2, {
      axis: 'v',
      u0: 0.11,
      u1: 0.2,
      v0: v0 + 0.025,
      v1: v1 - 0.025,
      color: pal.ink(0.22),
      lw: 0.9,
      alpha: 1 - dim * 0.45,
    });

    const barEnd = 0.28 + 0.48 * Math.max(0.18, lvl);
    iso.polyLine3D(
      [
        [ox + 0.28 * w, oy + d + 0.004, z0 + vMid * h],
        [ox + 0.76 * w, oy + d + 0.004, z0 + vMid * h],
      ],
      {
        color: pal.ink(0.14),
        lw: 2.2,
        depth: frontDepth + 0.012,
        alpha: 1 - dim * 0.45,
      },
    );

    if (lvl > 0.08) {
      iso.polyLine3D(
        [
          [ox + 0.28 * w, oy + d + 0.006, z0 + vMid * h],
          [ox + barEnd * w, oy + d + 0.006, z0 + vMid * h],
        ],
        {
          color: colorOf(lvl),
          lw: 2.4,
          depth: frontDepth + 0.016,
          alpha: (0.5 + lvl * 0.5) * (1 - dim * 0.45),
        },
      );
    }

    iso.glowDot3D(
      [ox + 0.86 * w, oy + d + 0.008, z0 + vMid * h],
      lvl > 0.25 ? 2.1 : 1.35,
      lvl > 0.15 ? colorOf(lvl) : pal.ink(0.26),
      {
        halo: lvl > 0.3,
        alpha: (lvl > 0.15 ? 0.6 + lvl * 0.4 : 0.6) * (1 - dim * 0.45),
        depth: frontDepth + 0.02,
      },
    );
  }

  return {
    frontPort: [ox + w * 0.5, oy + d + 0.02, z0 + 0.05],
    sidePort: [ox + w + 0.02, oy + d * 0.5, z0 + 0.05],
    topCenter: [ox + w * 0.5, oy + d * 0.5, z0 + h],
  };
}

/** Versioned Model Library cabinet (theme-aware) */
export function drawModelRack(
  iso: IsoEngine,
  ox: number,
  oy: number,
  accent: [number, number, number],
  activeSlot = 2,
  promoteGlow = 0,
  opts: { w?: number; d?: number; h?: number } = {},
): { frontPort: Vec3; leftPort: Vec3; topCenter: Vec3 } {
  const pal = getIsoPalette();
  const w = opts.w ?? 1.24;
  const d = opts.d ?? 1.02;
  const h = opts.h ?? 1.22;

  iso.prism(ox, oy, 0, w, d, h, {
    ...pal.chassis,
    stroke: promoteGlow > 0.25 ? rgba(accent, 0.4 + promoteGlow * 0.45) : pal.chassis.stroke,
    lw: 1.05,
  });

  const frontDepth = ox + w * 0.5 + (oy + d * 0.5) + (h * 0.5) * 1.5;

  for (let i = 0; i < 3; i += 1) {
    const v0 = 0.1 + i * 0.28;
    const v1 = v0 + 0.22;
    const isLatest = i === activeSlot;
    const hot = isLatest ? clamp01(0.25 + promoteGlow * 0.75) : 0;

    iso.panel(ox, oy, 0, w, d, h, 'left', {
      u0: 0.09,
      u1: 0.91,
      v0,
      v1,
      fill: hot > 0.3 ? rgba(accent, 0.14 + promoteGlow * 0.18) : pal.bladeIdle,
      stroke: hot > 0.3 ? rgba(accent, 0.45 + promoteGlow * 0.5) : pal.ink(0.22),
      lw: 0.9,
    });

    iso.polyLine3D(
      [
        [ox + 0.17 * w, oy + d + 0.005, (v0 + v1) * 0.5 * h],
        [ox + (0.48 + i * 0.12) * w, oy + d + 0.005, (v0 + v1) * 0.5 * h],
      ],
      {
        color: isLatest ? rgba(accent, 0.65 + promoteGlow * 0.35) : pal.ink(0.28),
        lw: 2.2,
        depth: frontDepth + 0.015,
      },
    );

    iso.glowDot3D(
      [ox + 0.84 * w, oy + d + 0.008, (v0 + v1) * 0.5 * h],
      isLatest ? 2.0 : 1.3,
      isLatest ? rgba(accent, 0.55 + promoteGlow * 0.45) : pal.green(0.55),
      { halo: isLatest && promoteGlow > 0.3, depth: frontDepth + 0.02 },
    );
  }

  return {
    frontPort: [ox + w * 0.5, oy + d + 0.02, 0.05],
    leftPort: [ox - 0.02, oy + d * 0.5, 0.05],
    topCenter: [ox + w * 0.5, oy + d * 0.5, h],
  };
}

/** Crisp architectural 2.5D isometric Robot Agent (shared across System & Evolution) */
export function drawAgentBot(
  iso: IsoEngine,
  ox: number,
  oy: number,
  t: number,
  accent: [number, number, number],
  alpha: number,
  variant: number,
  scale = 1,
): void {
  if (alpha <= 0.02) return;
  const pal = getIsoPalette();
  const a = clamp01(alpha);
  const s = scale;
  const bob = Math.sin(t * 2.6 + variant * 1.9) * 0.035 * s;
  const isOrange = variant % 2 === 0;
  const eyeCol = isOrange ? rgba(accent, 0.96 * a) : pal.green(0.96 * a);
  const strokeCol = isOrange ? rgba(accent, 0.55 * a) : pal.green(0.55 * a);

  iso.prism(ox + 0.06 * s, oy + 0.06 * s, 0, 0.72 * s, 0.72 * s, 0.06 * s, {
    ...pal.chassisDark,
    alpha: a * 0.85,
  });

  const z0 = (0.08 + bob * 0.5) * s;
  iso.prism(ox + 0.14 * s, oy + 0.16 * s, z0, 0.56 * s, 0.52 * s, 0.36 * s, {
    ...pal.chassis,
    stroke: pal.ink(0.32 * a),
    alpha: a,
  });
  iso.dot(ox + 0.14 * s, oy + 0.16 * s, z0, 0.56 * s, 0.52 * s, 0.36 * s, 'right', 0.5, 0.5, {
    r: 1.9 * s,
    fill: eyeCol,
    alpha: a,
  });

  iso.prism(ox + 0.31 * s, oy + 0.31 * s, z0 + 0.36 * s, 0.22 * s, 0.22 * s, 0.08 * s, {
    ...pal.chassisDark,
    alpha: a,
  });

  const hz = z0 + 0.44 * s + bob * 0.5;
  const hw = 0.68 * s;
  const hd = 0.62 * s;
  const hh = 0.48 * s;
  const hx = ox + 0.08 * s;
  const hy = oy + 0.11 * s;
  iso.prism(hx, hy, hz, hw, hd, hh, {
    ...pal.chassis,
    stroke: strokeCol,
    alpha: a,
  });

  iso.panel(hx, hy, hz, hw, hd, hh, 'right', {
    u0: 0.12,
    u1: 0.88,
    v0: 0.28,
    v1: 0.76,
    fill: pal.panelRecess,
    stroke: strokeCol,
    lw: 0.9,
    alpha: a,
  });

  const blink = Math.sin(t * 0.9 + variant * 2.7) > 0.96 ? 0.35 : 1;
  iso.dot(hx, hy, hz, hw, hd, hh, 'right', 0.34, 0.52, {
    r: 1.9 * s * blink,
    fill: eyeCol,
    alpha: a,
  });
  iso.dot(hx, hy, hz, hw, hd, hh, 'right', 0.66, 0.52, {
    r: 1.9 * s * blink,
    fill: eyeCol,
    alpha: a,
  });

  const antX = hx + hw * 0.5;
  const antY = hy + hd * 0.5;
  const antTop: Vec3 = [antX, antY, hz + hh + 0.24 * s];
  iso.polyLine3D(
    [
      [antX, antY, hz + hh],
      antTop,
    ],
    { color: pal.ink(0.45 * a), lw: 1.05, alpha: a },
  );
  iso.glowDot3D(antTop, 1.9 * s, eyeCol, { halo: a > 0.5, alpha: a });
}

/** Sleek 2.5D isometric Smartphone client for Serving API endpoints */
export function drawPhone(
  iso: IsoEngine,
  ox: number,
  oy: number,
  t: number,
  alpha: number,
  pulse = 0.5,
): void {
  if (alpha <= 0.02) return;
  const pal = getIsoPalette();
  const a = clamp01(alpha);
  const w = 0.42;
  const d = 0.74;
  const h = 0.09;

  // Phone chassis
  iso.prism(ox, oy, 0, w, d, h, {
    ...pal.chassis,
    stroke: pal.green((0.35 + pulse * 0.45) * a),
    lw: 0.95,
    alpha: a,
  });

  // Glowing screen on top face
  iso.panel(ox, oy, 0, w, d, h, 'top', {
    u0: 0.1,
    u1: 0.9,
    v0: 0.08,
    v1: 0.92,
    fill: pal.panelRecess,
    stroke: pal.green((0.45 + pulse * 0.45) * a),
    lw: 0.85,
    alpha: a,
  });

  // Live response bars on phone screen
  const scan = 0.3 + 0.5 * Math.abs(Math.sin(t * 2.4 + ox));
  iso.lines(ox, oy, 0, w, d, h, 'top', 3, {
    axis: 'u',
    u0: 0.22,
    u1: 0.78,
    v0: 0.25,
    v1: 0.55 + scan * 0.18,
    color: pal.green((0.65 + pulse * 0.35) * a),
    lw: 1.0,
    alpha: a,
  });
}

import { IsoEngine, pulseWindow, rgba, type BoxStyle, type Vec3 } from './isoEngine';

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
  lidBezel: string;
  screenFill: string;
  keyWell: string;
  spacebar: string;
  trackpad: string;
  bladeIdle: string;
  bladeHot: string;
  panelRecess: string;
}

export function getIsoPalette(): IsoPalette {
  const cls = typeof document !== 'undefined' ? document.documentElement.classList : null;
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
      chassis: { color: '#c6c2bc' },
      chassisDark: { color: '#aba79f' },
      laptopDeck: { color: '#d6d2cb' },
      lidTop: '#ffffff',
      lidBezel: '#23232b',
      screenFill: '#14141a',
      keyWell: '#d8d3c8',
      spacebar: '#ccc6b9',
      trackpad: '#e4dfd5',
      bladeIdle: '#e3ded4',
      bladeHot: '#f6e7e0',
      panelRecess: '#e4e0d6',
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
    chassis: { color: '#363640' },
    chassisDark: { color: '#25252e' },
    laptopDeck: { color: '#464651' },
    lidTop: '#262632',
    lidBezel: '#34343c',
    screenFill: '#07070a',
    keyWell: '#0b0b10',
    spacebar: '#454550',
    trackpad: '#282830',
    bladeIdle: '#282831',
    bladeHot: '#393038',
    panelRecess: '#0b0b10',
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
  } = {},
): void {
  iso.flowLine(pts, {
    color: opts.baseColor ?? 'rgba(255,255,255,0.18)',
    lw: opts.lw ?? 1,
  });

  const p = opts.progress ?? -1;
  if (p >= 0 && p <= 1) {
    const tail = opts.tail ?? 0.24;
    const trail = slicePath3D(pts, Math.max(0, p - tail), p);
    const hot = opts.hotColor ?? '#ff5a1f';
    if (trail.length >= 2) {
      iso.flowLine(trail, {
        color: hot,
        lw: (opts.lw ?? 1) + 0.7,
        alpha: 0.94,
      });
    }
  }
}

export const agents = [
  { kind: 'crab', color: '#ff6934' },
  { kind: 'cat', color: '#54d8b3' },
  { kind: 'owl', color: '#a182ec' },
  { kind: 'whale', color: '#478aff' },
] as const;

export function drawAgent(
  iso: IsoEngine,
  agent: (typeof agents)[number],
  x: number,
  y: number,
  scale: number,
  alpha = 1,
): Vec3 {
  const { kind, color } = agent;
  const white = '#fff7e5';
  const ink = '#14142a';
  // Adjacent pixels of the same material share a cuboid. Coordinates are in voxel units.
  const joint = iso.voxelModel([x, y, 0.63 * scale], (kind === 'whale' ? 0.079 : 0.085) * scale, alpha);
  const block = joint();
  const t = iso.motionTime;
  const gesture = (start: number, duration: number) => (t < 0 ? 0 : pulseWindow(t, start, duration, 6.4));
  const eye = (cx: number, cy: number, front: number) => {
    block(cx, cy, front + 0.25, 2, 2, 0.5, ink);
    block(cx - 0.5, cy + 0.5, front + 0.55, 0.75, 0.75, 0.15, white);
  };

  if (kind === 'crab') {
    block(0, -1, 0, 10, 4, 6, color);
    block(0, -3, 0, 8, 2, 4, '#ed4c1c');
    block(0, -2.5, 3, 6, 1, 1, '#ffb95d');
    for (const s of [-1, 1]) {
      block(2.5 * s, 2, 0, 1, 3, 2, color);
      block(2.5 * s, 3, 0.5, 3, 3, 3, white);
      eye(2.5 * s, 3, 2);
      const start = s < 0 ? 0 : 0.47;
      const lift = gesture(start, 0.93);
      const snap = gesture(start + 0.17, 0.29) + gesture(start + 0.5, 0.25);
      const claw = joint(4 * s, 0, s * 0.39 * lift);
      claw(5.5 * s, 0, 0, 3, 1, 2, '#ee461c');
      claw(7 * s, 1.5, 0, 4, 2, 3, color);
      claw((8.5 - snap) * s, 4, 0, 1, 3, 3, color);
      claw((5.5 + snap) * s, 3.5, 0, 1, 2, 3, color);
      for (let leg = 0; leg < 3; leg++) {
        block(5 * s, -2.5, 2 - 2 * leg, 2, 1, 1, '#f35a24');
        block((5.5 + leg) * s, -3.5, 2 - 2 * leg, 1 + leg, 1, 1, color);
        block((5.5 + leg) * s, -4.5, 2 - 2 * leg, 1, 1, 1, color);
      }
    }
  } else if (kind === 'cat') {
    block(0, -3, -0.5, 7, 5, 5, '#30b392');
    block(0, 1, 0, 10, 6, 6, color);
    block(0, 4, 0, 8, 2, 5, color);
    block(0, -1.5, 3, 4, 2, 1, white);
    block(0, -0.5, 3.75, 1, 1, 0.5, '#fa798a');
    for (const s of [-1, 1]) {
      block(3.5 * s, 5, 0, 3, 2, 4, color);
      block(4 * s, 6.5, 0, 2, 1, 4, color);
      block(4.5 * s, 7.5, 0, 1, 1, 4, color);
      block(3.5 * s, 5, 2.25, 2, 2, 0.5, '#ffa2a0');
      eye(2.5 * s, 1.5, 3);
      block(5.5 * s, 0, 3.25, 3, 0.5, 0.5, white);
      block(5 * s, -1, 3.25, 2, 0.5, 0.5, white);
      block(2 * s, -5.5, 1.5, 2, 1, 3, white);
    }
    const flick = gesture(1.4, 1.75);
    const tail = joint(6, -4, 0.52 * flick * Math.sin((t - 1.4) * 6.5));
    block(5, -4, -2, 4, 2, 2, color);
    tail(7, -2, -2, 2, 4, 2, color);
    tail(7, 0.5, -2, 2, 1, 2, white);
  } else if (kind === 'owl') {
    const tilt = 0.25 * gesture(3.1, 1.16) - 0.13 * gesture(4.22, 0.52);
    const head = joint(0, 0, tilt);
    const open = 1 - gesture(3.55, 0.22) - gesture(4.51, 0.18);
    block(0, -3, 0, 9, 4, 6, color);
    head(0, 1.75, 0, 10, 6.5, 6, color);
    block(0, -3, 3, 6, 4, 1, '#e0d3ff');
    for (const s of [-1, 1]) {
      head(4 * s, 5.5, 0, 4, 1, 4, color);
      head(5 * s, 6.5, 0, 2, 1, 4, color);
      head(2.5 * s, 1.5, 3, 5, 5, 2, white);
      head(2.5 * s, 1.5, 4, 3, 0.5 + open * 2.5, 1, ink);
      if (open > 0.6) head(2.5 * s - 0.5, 2, 4.6, 1, 1, 0.25, white);
      block(5.5 * s, -1.5, 0, 3, 5, 4, '#7043b5');
      block(5 * s, -4.5, 0, 2, 1, 4, '#7043b5');
      block(2.5 * s, -5.5, 1, 3, 1, 4, '#ffac32');
    }
    head(0, -1, 4, 2, 2, 2, '#ffb426');
    head(0, -2.5, 4, 1, 1, 1, '#f58c1a');
  } else {
    block(-2, -1, 0, 10, 6, 7, color);
    block(-2, 2.5, 0, 8, 1, 5, color);
    block(-7.5, -1.5, 0, 1, 3, 5, color);
    block(-2, -3.5, 0.5, 10, 1, 7, '#bdeaff');
    block(-2, -4.5, 0, 8, 1, 6, white);
    eye(-4, -0.5, 3.5);
    block(0, -2.5, 4, 4, 2, 1, '#2255c3');
    block(1.5, -3.5, 4, 3, 1, 1, '#2255c3');
    const tail = joint(3, -0.5, 0.35 * gesture(4.64, 1.65) * Math.sin((t - 4.64) * 6));
    tail(4, -0.5, 0, 2, 3, 4, color);
    tail(5, 1, 0, 2, 2, 3, color);
    tail(6, 2.5, 0, 4, 1, 3, color);
    const spray = '#67dbff';
    const height = 1 + 1.35 * gesture(4.88, 0.82);
    block(-2, 3 + height / 2, 0, 1, height, 1, spray);
    for (const s of [-1, 1]) {
      tail(6 + 2 * s, 3.5, 0, 2, 1, 3, color);
      tail(6 + 2.5 * s, 4.5, 0, 1, 1, 2, color);
      block(-2 + s, 3.5 + height, 0, 1, 1, 1, spray);
      block(-2 + 2 * s, 4.5 + height, 0, 2, 1, 1, spray);
      block(-2 + 3.5 * s, 3.5 + height, 0, 1, 1, 1, spray);
      // Two short arcs of spray separate from the crest and fall away.
      for (const delay of [0, 0.18]) {
        const u = ((t % 6.4) - 5.04 - delay) / 0.96;
        if (u <= 0 || u >= 1) continue;
        const size = 1 - u * u;
        block(-2 + s * (1 + 4 * u), 6.4 + 9 * u - 11 * u * u, 0, size, size, size, spray);
      }
    }
  }
  const port: Vec3 = [x + 0.42 * scale, y, 0.04];
  iso.glowDot3D(port, 1.7, color, { alpha });
  return port;
}

export interface LaptopOpts {
  scale?: number;
  activity?: number;
  approved?: number;
  z?: number;
}

/** Precision 3D 108-degree reclined open laptop (theme-aware) */
export function drawLaptop(
  iso: IsoEngine,
  ox: number,
  oy: number,
  t: number,
  accent: [number, number, number],
  opts: LaptopOpts = {},
): Vec3 {
  const pal = getIsoPalette();
  const s = opts.scale ?? 1;
  const z0 = opts.z ?? 0;
  const act = clamp01(opts.activity ?? 0.55);
  const approved = clamp01(opts.approved ?? 0);

  const w = 1.65 * s;
  const d = 1.12 * s;
  const deckH = 0.068 * s;

  const port: Vec3 = [ox + w, oy + d * 0.5, 0.04];
  iso.prism(ox, oy, z0, w, d, deckH, pal.laptopDeck);

  iso.panel(ox, oy, z0, w, d, deckH, 'top', {
    u0: 0.07,
    u1: 0.93,
    v0: 0.14,
    v1: 0.63,
    relief: 'inset',
    fill: pal.keyWell,
    stroke: pal.ink(0.18),
    lw: 0.8,
  });

  // Stagger the keycaps inside the recessed deck.
  for (let row = 0; row < 4; row++) {
    const v0 = 0.16 + row * 0.094;
    for (let col = 0; col < 10; col++) {
      const u0 = 0.09 + col * 0.08 + (row % 2) * 0.025;
      iso.panel(ox, oy, z0, w, d, deckH, 'top', {
        u0,
        u1: u0 + 0.067,
        v0,
        v1: v0 + 0.072,
        fill: pal.laptopDeck.color,
        relief: 'raised',
      });
    }
  }
  iso.panel(ox, oy, z0, w, d, deckH, 'top', {
    u0: 0.3,
    u1: 0.7,
    v0: 0.54,
    v1: 0.6,
    relief: 'raised',
    fill: pal.spacebar,
    stroke: pal.ink(0.18),
    lw: 0.6,
  });

  iso.panel(ox, oy, z0, w, d, deckH, 'top', {
    u0: 0.34,
    u1: 0.66,
    v0: 0.69,
    v1: 0.93,
    relief: 'inset',
    fill: pal.trackpad,
    stroke: pal.ink(0.22),
    lw: 0.8,
  });

  iso.panel(ox, oy, z0, w, d, deckH, 'left', {
    u0: 0.42,
    u1: 0.58,
    v0: 0.45,
    v1: 0.92,
    relief: 'inset',
    fill: pal.keyWell,
    stroke: pal.ink(0.24),
    lw: 0.6,
  });

  for (const u of [0.08, 0.74]) {
    iso.panel(ox, oy, z0, w, d, deckH, 'top', {
      u0: u,
      u1: u + 0.18,
      v0: 0.055,
      v1: 0.12,
      fill: pal.lidTop,
      relief: 'raised',
    });
  }
  const lidZ0 = z0 + deckH + 0.01 * s;
  const lidH = 0.96 * s;
  const tilt = 0.32 * s;
  const thick = 0.045 * s;
  const lx0 = ox + 0.02 * s;
  const lx1 = ox + w - 0.02 * s;
  const lyBot = oy + 0.055 * s;
  const lyTop = lyBot - tilt;

  iso.display([lx0, lyBot, lidZ0], [lx1, lyBot, lidZ0], [lx0, lyTop, lidZ0 + lidH], thick, {
    fill: pal.lidBezel,
  });

  const screenPt = (u: number, v: number): Vec3 => [
    lerp(lx0, lx1, u),
    lerp(lyBot, lyTop, v) + 0.012,
    lerp(lidZ0, lidZ0 + lidH, v),
  ];

  iso.display(screenPt(0.055, 0.08), screenPt(0.945, 0.08), screenPt(0.055, 0.91), 0.012, {
    fill: pal.screenFill,
    stroke: approved > 0.2 ? pal.green(0.8) : pal.ink(0.26),
    lw: 0.85,
  });

  iso.glowDot3D(screenPt(0.5, 0.955), 0.9, 'rgba(255,255,255,0.42)', {});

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
    });
  });

  iso.glowDot3D(
    screenPt(0.86, 0.2),
    approved > 0.25 ? 2.1 : 1.5,
    approved > 0.25 ? pal.green(0.95) : rgba(accent, 0.55 + act * 0.45),
    {
      halo: act > 0.35 || approved > 0.25,
    },
  );
  return port;
}

export interface GpuServerOpts {
  w?: number;
  d?: number;
  h?: number;
  z?: number;
  blades?: number;
  bladeLevels?: number[];
  ledColor?: (level: number, blade: number) => string;
  dim?: number;
}

/** Precision 3D GPU Server Rack (theme-aware) */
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
  const colorOf = opts.ledColor ?? ((lvl: number) => rgba(accent, 0.45 + lvl * 0.55));

  iso.prism(ox, oy, z0, w, d, h, {
    ...pal.chassis,
    alpha: 1 - dim * 0.5,
  });

  const alpha = 1 - dim * 0.5;
  iso.panel(ox, oy, z0, w, d, h, 'right', {
    u0: 0.08,
    u1: 0.92,
    v0: 0.08,
    v1: 0.92,
    fill: pal.chassisDark.color,
    relief: 'raised',
    alpha,
  });
  iso.lines(ox, oy, z0, w, d, h, 'right', 7, {
    axis: 'v',
    u0: 0.16,
    u1: 0.82,
    v0: 0.18,
    v1: 0.48,
    color: pal.ink(0.21),
    lw: 1,
    alpha,
  });
  iso.panel(ox, oy, z0, w, d, h, 'left', {
    u0: 0.035,
    u1: 0.965,
    v0: 0.04,
    v1: 0.96,
    fill: pal.panelRecess,
    relief: 'inset',
    alpha,
  });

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
      relief: 'raised',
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
        [ox + 0.28 * w, oy + d + 0.05, z0 + vMid * h],
        [ox + 0.76 * w, oy + d + 0.05, z0 + vMid * h],
      ],
      {
        color: pal.ink(0.14),
        lw: 2.2,
        alpha: 1 - dim * 0.45,
      },
    );

    if (lvl > 0.08) {
      iso.polyLine3D(
        [
          [ox + 0.28 * w, oy + d + 0.056, z0 + vMid * h],
          [ox + barEnd * w, oy + d + 0.056, z0 + vMid * h],
        ],
        {
          color: colorOf(lvl, i),
          lw: 2.4,
          alpha: (0.5 + lvl * 0.5) * (1 - dim * 0.45),
        },
      );
    }

    iso.glowDot3D(
      [ox + 0.86 * w, oy + d + 0.058, z0 + vMid * h],
      lvl > 0.25 ? 2.1 : 1.35,
      lvl > 0.15 ? colorOf(lvl, i) : pal.ink(0.26),
      {
        halo: lvl > 0.3,
        alpha: (lvl > 0.15 ? 0.6 + lvl * 0.4 : 0.6) * (1 - dim * 0.45),
      },
    );
  }

  return {
    frontPort: [ox + w * 0.5, oy + d, z0 + 0.04],
    sidePort: [ox + w, oy + d * 0.5, z0 + 0.04],
    topCenter: [ox + w * 0.5, oy + d * 0.5, z0 + h],
  };
}

// The source stays on the shelf while a smaller matching marker identifies a mount.
type ArtifactKind = 'dataset' | 'model' | 'version';

export function drawArtifact(iso: IsoEngine, kind: ArtifactKind, [x, y, z]: Vec3, size: number) {
  const pal = getIsoPalette();
  const color = kind === 'dataset' ? pal.cyan(1) : rgba(pal.accent);
  const slab = (w: number, level: number, height: number, paint: string) =>
    iso.prism(x - (size * w) / 2, y - (size * w) / 2, z + size * level, size * w, size * w, size * height, {
      color: paint,
    });
  if (kind === 'dataset') {
    for (let i = 0; i < 3; i++) {
      slab(1, i * 0.24, 0.16, color);
      if (i < 2) slab(0.82, i * 0.24 + 0.16, 0.08, pal.keyWell);
    }
  } else {
    slab(1, 0, 0.14, pal.chassis.color);
    slab(0.82, 0.14, 0.8, color);
    if (kind === 'version') {
      for (const offset of [-0.23, 0.09]) {
        iso.prism(x + offset * size, y - 0.28 * size, z + 0.94 * size, 0.14 * size, 0.56 * size, 0.045 * size, {
          color: pal.keyWell,
        });
      }
      slab(0.83, 0.42, 0.1, pal.keyWell);
    } else {
      slab(0.48, 0.94, 0.045, pal.keyWell);
      slab(0.29, 0.985, 0.06, color);
    }
  }
}

export function drawArtifactStore(
  iso: IsoEngine,
  x: number,
  y: number,
  hasModel: boolean,
  leftSlot: 'dataset' | 'empty' | 'version' = 'dataset',
) {
  const pal = getIsoPalette();
  // A low, brushed-metal NAS with four upright drive carriers.
  const w = 2.48,
    d = 1.25,
    h = 1.19;
  const ox = x - w / 2,
    oy = y - d / 2,
    front = y + d / 2;
  const shell = pal.light ? '#dadce1' : '#939aa6';
  const steel = pal.light ? '#939aa6' : '#676f7e';
  const dark = '#171b22';
  const orange = rgba(pal.accent);

  iso.prism(ox + 0.1, oy + 0.06, 0, w - 0.2, d - 0.12, 0.12, { color: dark });
  iso.prism(ox, oy, 0.08, w, d, h - 0.08, { color: shell });
  iso.prism(ox + 0.085, front - 0.035, 0.15, w - 0.17, 0.07, h - 0.22, { color: dark });

  // A pair of drive lights identifies each stored artifact, including the pinned version.
  const lamps = [
    leftSlot === 'dataset' ? pal.cyan(1) : leftSlot === 'version' ? orange : null,
    hasModel ? orange : null,
  ];
  for (let i = 0; i < 4; i++) {
    const cx = ox + 0.365 + i * 0.49;
    const lamp = lamps[Math.floor(i / 2)];
    iso.prism(cx - 0.214, front + 0.032, 0.2, 0.428, 0.075, 0.875, { color: '#39404b' });
    iso.prism(cx - 0.147, front + 0.104, 0.254, 0.294, 0.028, 0.63, { color: dark });
    // Bridge the recessed grip with a metal latch and a lower release tab.
    iso.prism(cx - 0.093, front + 0.13, 0.375, 0.186, 0.075, 0.46, { color: steel });
    iso.prism(cx - 0.112, front + 0.132, 0.284, 0.224, 0.052, 0.075, { color: shell });
    iso.polyLine3D(
      [
        [cx - 0.092, front + 0.116, 0.975],
        [cx + 0.092, front + 0.116, 0.975],
      ],
      {
        color: lamp ?? '#161920',
        lw: 2.2,
      },
    );
  }
  const control = ox + w - 0.243;
  iso.glowDot3D([control, front + 0.055, 0.96], 1.55, pal.green(1), { halo: true });
  iso.glowDot3D([control, front + 0.055, 0.79], 1.2, pal.green(0.85));
  iso.prism(control - 0.072, front + 0.035, 0.28, 0.144, 0.042, 0.145, { color: steel });

  // Recessed side intake. Leave the top cover clear.
  for (let i = 0; i < 7; i++) {
    iso.prism(ox + w - 0.004, oy + 0.26 + i * 0.115, 0.39, 0.015, 0.05, 0.5, { color: dark });
  }
  return {
    frontPort: [x, front + 0.12, 0.04] as Vec3,
    leftPort: [ox, y, 0.04] as Vec3,
    topCenter: [x, y, h] as Vec3,
  };
}

export function drawArtifactPath(iso: IsoEngine, kind: ArtifactKind, path: Vec3[], progress: number) {
  const pal = getIsoPalette();
  const color = kind === 'dataset' ? pal.cyan : (a: number) => rgba(pal.accent, a);
  drawOpticalRail(iso, path, {
    baseColor: color(0.5),
    hotColor: color(1),
    progress: progress < 0 ? -1 : Math.min(1, progress + 0.095),
    lw: 1.7,
    tail: 0.32,
  });
  if (progress >= 0 && progress <= 1) {
    const point = samplePath3D(path, progress);
    drawArtifact(iso, kind, point, 0.37);
  }
}

// Color identifies the submitting agent. Geometry identifies the workload.
export const requests = [
  { kind: 'job', lang: 'zh-Hans', lines: ['我来试试！', '咦？', '跑起来啦！'] },
  { kind: 'devpod', lang: 'fr', lines: ['Ça marche !', 'Hop là !', 'Coucou !'] },
  { kind: 'workflow', lang: 'ja', lines: ['よしっ！', 'ふむふむ…', 'できた！'] },
  { kind: 'job', lang: 'en', lines: ['Here we go!', 'Ooh!', 'One more?'] },
] as const;

export function drawRequest(iso: IsoEngine, owner: number, [x, y, z]: Vec3, size: number) {
  const color = agents[owner].color;
  const ink = getIsoPalette().screenFill;
  const at = (u: number, v: number): Vec3 => [x + u * size, y + v * size, z + 0.105 * size];
  iso.prism(x - 0.5 * size, y - 0.46 * size, z, size, 0.92 * size, 0.1 * size, { color });
  const kind = requests[owner].kind;
  const line = { color: ink, lw: Math.min(2, iso.k * size * 0.085) };
  if (kind === 'devpod') {
    iso.polyLine3D([at(-0.31, -0.26), at(-0.07, 0), at(-0.31, 0.26)], line);
    iso.polyLine3D([at(0.01, 0.24), at(0.33, 0.24)], line);
  } else if (kind === 'workflow') {
    for (const v of [-0.23, 0.23]) {
      iso.polyLine3D([at(-0.28, 0), at(0, 0), at(0, v), at(0.27, v)], line);
    }
    for (const [u, v] of [
      [-0.28, 0],
      [0.27, -0.23],
      [0.27, 0.23],
    ]) {
      iso.prism(...at(u - 0.11, v - 0.11), size * 0.22, size * 0.22, size * 0.018, { color: ink });
    }
  } else {
    iso.prism(...at(-0.36, -0.16), size * 0.72, size * 0.32, size * 0.015, { color: ink });
    iso.prism(x - 0.3 * size, y - 0.09 * size, z + 0.121 * size, size * 0.37, size * 0.18, size * 0.01, {
      color,
    });
  }
}

export function drawScheduler(
  iso: IsoEngine,
  x: number,
  y: number,
  queue: number[],
  routes: number[][],
  pulse: number,
) {
  const pal = getIsoPalette();
  const hot = rgba(pal.accent);
  iso.prism(x - 1.3, y - 1.3, 0, 2.6, 2.6, 0.36, pal.chassisDark);
  iso.prism(x - 1.3, y - 1.3, 0.36, 2.6, 2.6, 0.065, { color: hot });
  iso.prism(x - 1.3, y - 1.3, 0.425, 2.6, 2.6, 0.16, pal.chassis);
  iso.prism(x - 1.21, y - 1.21, 0.585, 2.42, 2.42, 0.035, { color: pal.screenFill });
  // Four recessed docks beside the split H from public/favicon.svg.
  for (let i = 0; i < 4; i++) {
    const row = y + 0.87 - i * 0.58;
    iso.prism(x - 1.16, row - 0.25, 0.62, 0.52, 0.5, 0.018, { color: pal.lidBezel });
    const owner = queue[i];
    if (owner !== undefined) drawRequest(iso, owner, [x - 0.9, row, 0.638], 0.47);
    iso.prism(x - 1.05 + i * 0.47, y + 1.3, 0.1, 0.31, 0.035, 0.11, {
      color: owner === undefined ? pal.keyWell : agents[owner].color,
    });
  }
  // Keep the inlay parallel to the deck and just above its surface.
  const center = x + 0.13;
  for (const offset of [-0.245, 0.245]) {
    iso.prism(center + offset - 0.09, y - 0.39, 0.62, 0.18, 0.78, 0.009, { color: '#08090c' });
    iso.prism(center + offset - 0.072, y - 0.36, 0.629, 0.144, 0.72, 0.006, { color: '#a0a1aa' });
  }
  iso.prism(center - 0.105, y - 0.078, 0.62, 0.21, 0.156, 0.015, { color: hot });
  if (pulse > 0) iso.glowDot3D([center, y, 0.64], 1 + 1.5 * pulse, hot, { halo: true, alpha: pulse });
  const outputs = routes.map((owners, i) => {
    const row = y + 0.9 - (1.8 * i) / (routes.length - 1);
    const edge = x + 1.3;
    return owners.map((owner, j) => {
      const offset = ((owners.length - 1) / 2 - j) * 0.22;
      const line = row + offset;
      const color = agents[owner].color;
      const width = owners.length === 1 ? 0.36 : 0.22;
      iso.prism(x + 0.91, line - width / 2, 0.62, 0.31, width, 0.095, { color });
      const port: Vec3 = [edge, line, 0.04];
      iso.flowLine([[x + 1.21, line, 0.66], [edge, line, 0.66], port], { color, lw: 1.7 });
      return { port, offset };
    });
  });
  return { input: [x - 1.3, y, 0.04] as Vec3, outputs };
}

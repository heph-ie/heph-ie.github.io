/**
 * Orthographic 3D isometric Canvas 2D projection & scene engine.
 * Inspired by tesser.sh's crisp wireframe-on-obsidian isometric machines:
 * - Auto-framing via multi-frame bounding box measurement
 * - Pre-rendered radially faded isometric ground grid
 * - Painter's depth sorting across 3D prisms, quarter-arcs, and floor wires
 * - Viewport (IntersectionObserver) + document.hidden + reduced-motion gating
 */

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];
export type Face = 'top' | 'left' | 'right';

export interface BoxStyle {
  top?: string;
  left?: string;
  right?: string;
  stroke?: string;
  strokeAlpha?: number;
  lw?: number;
  alpha?: number;
}

export interface FaceStyle {
  fill?: string;
  stroke?: string;
  lw?: number;
  alpha?: number;
  dash?: number[];
}

export interface DetailLineStyle {
  color?: string;
  lw?: number;
  alpha?: number;
  dash?: number[];
  axis?: 'u' | 'v';
  u0?: number;
  u1?: number;
  v0?: number;
  v1?: number;
}

export interface WireStyle {
  z?: number;
  color?: string;
  lw?: number;
  dash?: number[];
  offset?: number;
  alpha?: number;
}

export interface SceneDef {
  period: number;
  still: number;
  grid?: boolean;
  pad?: [number, number, number, number];
  draw: (iso: IsoEngine, t: number, accent: [number, number, number]) => void;
}

interface DrawItem {
  d: number;
  s: number;
  f: (ctx: CanvasRenderingContext2D) => void;
}

const COS30 = Math.cos(Math.PI / 6); // 0.8660254
const SIN30 = 0.5;

export const rgba = (rgb: [number, number, number], a = 1): string =>
  `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

export const smooth = (t: number): number => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

export const pulseWindow = (t: number, start: number, dur: number, period: number): number => {
  const phase = (((t - start) % period) + period) % period;
  if (phase > dur) return 0;
  const u = phase / dur;
  if (u < 0.22) return smooth(u / 0.22);
  if (u > 0.72) return smooth((1 - u) / 0.28);
  return 1;
};

export class IsoEngine {
  g: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  k = 1;
  ox = 0;
  oy = 0;
  private items: DrawItem[] = [];
  private under: ((ctx: CanvasRenderingContext2D) => void)[] = [];
  private over: ((ctx: CanvasRenderingContext2D) => void)[] = [];
  private seq = 0;
  measuring = false;
  box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };

  constructor(ctx: CanvasRenderingContext2D) {
    this.g = ctx;
  }

  measure(): void {
    this.measuring = true;
    this.box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  }

  stopMeasure(): void {
    this.measuring = false;
  }

  begin(): void {
    this.items = [];
    this.under = [];
    this.over = [];
    this.seq = 0;
  }

  p(x: number, y: number, z = 0): Vec2 {
    const sx = this.ox + (x - y) * COS30 * this.k;
    const sy = this.oy + ((x + y) * SIN30 - z) * this.k;
    if (this.measuring) {
      if (sx < this.box.x0) this.box.x0 = sx;
      if (sx > this.box.x1) this.box.x1 = sx;
      if (sy < this.box.y0) this.box.y0 = sy;
      if (sy > this.box.y1) this.box.y1 = sy;
    }
    return [sx, sy];
  }

  ground(sx: number, sy: number): Vec2 {
    const a = (sx - this.ox) / (COS30 * this.k);
    const b = (sy - this.oy) / (SIN30 * this.k);
    return [(a + b) * 0.5, (b - a) * 0.5];
  }

  private push(depth: number, f: (ctx: CanvasRenderingContext2D) => void): void {
    this.items.push({ d: depth, s: this.seq++, f });
  }

  /** Ground/elevated polyline wire rendered cleanly beneath 3D solids */
  wire(pts: Vec2[], style: WireStyle = {}): void {
    if (pts.length < 2) return;
    const z = style.z ?? 0;
    const projected = pts.map(([x, y]) => this.p(x, y, z));
    if (this.measuring) return;
    const alpha = style.alpha ?? 1;
    if (alpha <= 0.005) return;

    this.under.push((ctx) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      projected.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = style.color ?? 'rgba(255,255,255,0.28)';
      ctx.lineWidth = style.lw ?? 1;
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'miter';
      if (style.dash) ctx.setLineDash(style.dash);
      if (style.offset) ctx.lineDashOffset = style.offset;
      ctx.stroke();
      ctx.restore();
    });
  }

  /** Extruded 3D axis-aligned isometric prism */
  prism(x: number, y: number, z: number, dx: number, dy: number, dz: number, style: BoxStyle = {}): void {
    this.p(x, y, z);
    const p100 = this.p(x + dx, y, z);
    const p110 = this.p(x + dx, y + dy, z);
    const p010 = this.p(x, y + dy, z);

    const p001 = this.p(x, y, z + dz);
    const p101 = this.p(x + dx, y, z + dz);
    const p111 = this.p(x + dx, y + dy, z + dz);
    const p011 = this.p(x, y + dy, z + dz);

    if (this.measuring) return;
    const alpha = style.alpha ?? 1;
    if (alpha <= 0.005) return;

    const depth = x + dx * 0.5 + (y + dy * 0.5) + (z + dz * 0.5) * 1.5;

    this.push(depth, (ctx) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const stroke = style.stroke ?? 'rgba(255,255,255,0.24)';
      const lw = style.lw ?? 1;

      // Left face (y + dy facing viewer-left)
      ctx.beginPath();
      ctx.moveTo(p010[0], p010[1]);
      ctx.lineTo(p110[0], p110[1]);
      ctx.lineTo(p111[0], p111[1]);
      ctx.lineTo(p011[0], p011[1]);
      ctx.closePath();
      ctx.fillStyle = style.left ?? '#0e0e13';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();

      // Right face (x + dx facing viewer-right)
      ctx.beginPath();
      ctx.moveTo(p100[0], p100[1]);
      ctx.lineTo(p110[0], p110[1]);
      ctx.lineTo(p111[0], p111[1]);
      ctx.lineTo(p101[0], p101[1]);
      ctx.closePath();
      ctx.fillStyle = style.right ?? '#0a0a0e';
      ctx.fill();
      ctx.stroke();

      // Top face (z + dz)
      ctx.beginPath();
      ctx.moveTo(p001[0], p001[1]);
      ctx.lineTo(p101[0], p101[1]);
      ctx.lineTo(p111[0], p111[1]);
      ctx.lineTo(p011[0], p011[1]);
      ctx.closePath();
      ctx.fillStyle = style.top ?? '#15151b';
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    });
  }

  /** Extruded isometric quarter-cylinder pie wedge (signature geometric contrast with cubes) */
  quarter(
    cx: number,
    cy: number,
    z: number,
    r: number,
    dz: number,
    startAngle: number,
    style: BoxStyle = {},
  ): void {
    const steps = 12;
    const topPts: Vec2[] = [this.p(cx, cy, z + dz)];
    const botPts: Vec2[] = [this.p(cx, cy, z)];
    for (let i = 0; i <= steps; i += 1) {
      const a = startAngle + (i / steps) * (Math.PI * 0.5);
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      topPts.push(this.p(px, py, z + dz));
      botPts.push(this.p(px, py, z));
    }

    if (this.measuring) return;
    const alpha = style.alpha ?? 1;
    if (alpha <= 0.005) return;

    const midA = startAngle + Math.PI * 0.25;
    const depth = cx + Math.cos(midA) * r * 0.45 + (cy + Math.sin(midA) * r * 0.45) + (z + dz * 0.5) * 1.5;

    this.push(depth, (ctx) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const stroke = style.stroke ?? 'rgba(255,255,255,0.22)';
      const lw = style.lw ?? 1;

      // Side skirt along curved rim + straight edges
      ctx.beginPath();
      ctx.moveTo(topPts[1][0], topPts[1][1]);
      for (let i = 2; i < topPts.length; i += 1) ctx.lineTo(topPts[i][0], topPts[i][1]);
      for (let i = botPts.length - 1; i >= 1; i -= 1) ctx.lineTo(botPts[i][0], botPts[i][1]);
      ctx.closePath();
      ctx.fillStyle = style.right ?? '#0c0c11';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();

      // Straight radial faces
      [1, topPts.length - 1].forEach((idx) => {
        ctx.beginPath();
        ctx.moveTo(topPts[0][0], topPts[0][1]);
        ctx.lineTo(topPts[idx][0], topPts[idx][1]);
        ctx.lineTo(botPts[idx][0], botPts[idx][1]);
        ctx.lineTo(botPts[0][0], botPts[0][1]);
        ctx.closePath();
        ctx.fillStyle = idx === 1 ? (style.left ?? '#0f0f15') : (style.right ?? '#0a0a0e');
        ctx.fill();
        ctx.stroke();
      });

      // Top wedge
      ctx.beginPath();
      ctx.moveTo(topPts[0][0], topPts[0][1]);
      for (let i = 1; i < topPts.length; i += 1) ctx.lineTo(topPts[i][0], topPts[i][1]);
      ctx.closePath();
      ctx.fillStyle = style.top ?? '#14141a';
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    });
  }

  private facePoint(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    which: Face,
    u: number,
    v: number,
  ): Vec3 {
    if (which === 'top') return [x + u * dx, y + v * dy, z + dz];
    if (which === 'left') return [x + u * dx, y + dy, z + v * dz];
    return [x + dx, y + u * dy, z + v * dz];
  }

  private faceDepth(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
  ): number {
    return x + dx * 0.5 + (y + dy * 0.5) + (z + dz * 0.5) * 1.5;
  }

  private pushFace(points: Vec3[], style: FaceStyle, depth: number): void {
    const projected = points.map(([px, py, pz]) => this.p(px, py, pz));
    if (this.measuring) return;
    const alpha = style.alpha ?? 1;
    if (alpha <= 0.005) return;

    this.push(depth, (ctx) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      projected.forEach(([sx, sy], index) => {
        if (index === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      if (style.fill) {
        ctx.fillStyle = style.fill;
        ctx.fill();
      }
      if (style.stroke) {
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = style.lw ?? 1;
        if (style.dash) ctx.setLineDash(style.dash);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  private pushSegments(segments: Array<[Vec3, Vec3]>, style: DetailLineStyle, depth: number): void {
    const projected = segments.map(
      ([a, b]) => [this.p(a[0], a[1], a[2]), this.p(b[0], b[1], b[2])] as [Vec2, Vec2],
    );
    if (this.measuring) return;
    const alpha = style.alpha ?? 1;
    if (alpha <= 0.005) return;

    this.push(depth, (ctx) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = style.color ?? 'rgba(255,255,255,0.24)';
      ctx.lineWidth = style.lw ?? 1;
      if (style.dash) ctx.setLineDash(style.dash);
      ctx.beginPath();
      projected.forEach(([a, b]) => {
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
      });
      ctx.stroke();
      ctx.restore();
    });
  }

  /** Flat filled/stroked plane on one face of an implied prism volume */
  face(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    which: Face,
    style: FaceStyle = {},
  ): void {
    const points = (
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ] as Array<[number, number]>
    ).map(([u, v]) => this.facePoint(x, y, z, dx, dy, dz, which, u, v));
    this.pushFace(points, style, this.faceDepth(x, y, z, dx, dy, dz) + 0.002);
  }

  /** Inset sub-rectangle on a face, useful for recessed doors, keys and trackpads */
  panel(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    which: Face,
    style: FaceStyle & { u0?: number; u1?: number; v0?: number; v1?: number } = {},
  ): void {
    const u0 = style.u0 ?? 0.08;
    const u1 = style.u1 ?? 0.92;
    const v0 = style.v0 ?? 0.08;
    const v1 = style.v1 ?? 0.92;
    const points = (
      [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ] as Array<[number, number]>
    ).map(([u, v]) => this.facePoint(x, y, z, dx, dy, dz, which, u, v));
    this.pushFace(points, style, this.faceDepth(x, y, z, dx, dy, dz) + 0.003);
  }

  /** Parallel detail lines across a face (louvers, drive bays, key rows) */
  lines(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    which: Face,
    count: number,
    style: DetailLineStyle = {},
  ): void {
    if (count < 1) return;
    const axis = style.axis ?? 'u';
    const u0 = style.u0 ?? 0.08;
    const u1 = style.u1 ?? 0.92;
    const v0 = style.v0 ?? 0.08;
    const v1 = style.v1 ?? 0.92;
    const segments: Array<[Vec3, Vec3]> = [];

    for (let i = 0; i < count; i += 1) {
      const f = (i + 1) / (count + 1);
      if (axis === 'u') {
        const v = v0 + (v1 - v0) * f;
        segments.push([
          this.facePoint(x, y, z, dx, dy, dz, which, u0, v),
          this.facePoint(x, y, z, dx, dy, dz, which, u1, v),
        ]);
      } else {
        const u = u0 + (u1 - u0) * f;
        segments.push([
          this.facePoint(x, y, z, dx, dy, dz, which, u, v0),
          this.facePoint(x, y, z, dx, dy, dz, which, u, v1),
        ]);
      }
    }

    this.pushSegments(segments, style, this.faceDepth(x, y, z, dx, dy, dz) + 0.004);
  }

  /** Small circular detail on a face (LEDs, bolts, lock cores, fan hubs) */
  dot(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    which: Face,
    u: number,
    v: number,
    style: { r?: number; fill?: string; stroke?: string; lw?: number; alpha?: number } = {},
  ): void {
    const [px, py, pz] = this.facePoint(x, y, z, dx, dy, dz, which, u, v);
    const [sx, sy] = this.p(px, py, pz);
    if (this.measuring) return;
    const alpha = style.alpha ?? 1;
    if (alpha <= 0.005) return;

    this.push(this.faceDepth(x, y, z, dx, dy, dz) + 0.005, (ctx) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(sx, sy, style.r ?? 1.5, 0, Math.PI * 2);
      if (style.fill) {
        ctx.fillStyle = style.fill;
        ctx.fill();
      }
      if (style.stroke) {
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = style.lw ?? 1;
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  /** Animated code lines on a screen face */
  screenLines(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    which: Face,
    count: number,
    phase: number,
    style: { color?: string; lw?: number; alpha?: number } = {},
  ): void {
    const segments: Array<[Vec3, Vec3]> = [];
    for (let i = 0; i < count; i += 1) {
      const v = 0.12 + (i / Math.max(1, count - 1)) * 0.76;
      const len = 0.24 + 0.5 * Math.abs(Math.sin(i * 2.7 + phase));
      const u0 = 0.08 + 0.08 * Math.abs(Math.sin(i * 1.3 + phase * 0.3));
      segments.push([
        this.facePoint(x, y, z, dx, dy, dz, which, u0, v),
        this.facePoint(x, y, z, dx, dy, dz, which, Math.min(0.92, u0 + len), v),
      ]);
    }

    this.pushSegments(
      segments,
      { color: 'rgba(255,255,255,0.5)', lw: 1, ...style },
      this.faceDepth(x, y, z, dx, dy, dz) + 0.006,
    );
  }

  /** Dense louver bank on a rack face */
  rackVents(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    which: Face,
    rows: number,
    style: DetailLineStyle = {},
  ): void {
    this.lines(x, y, z, dx, dy, dz, which, rows, {
      axis: 'u',
      u0: 0.5,
      u1: 0.92,
      v0: 0.1,
      v1: 0.9,
      color: 'rgba(255,255,255,0.22)',
      ...style,
    });
  }

  /** Translucent perimeter fence / boundary frame (e.g. Sandboxes) */
  fence(x: number, y: number, z: number, dx: number, dy: number, dz: number, color: string, alpha = 0.65): void {
    this.p(x, y, z);
    const b1 = this.p(x + dx, y, z);
    const b2 = this.p(x + dx, y + dy, z);
    const b3 = this.p(x, y + dy, z);
    const t0 = this.p(x, y, z + dz);
    const t1 = this.p(x + dx, y, z + dz);
    const t2 = this.p(x + dx, y + dy, z + dz);
    const t3 = this.p(x, y + dy, z + dz);

    if (this.measuring) return;

    const depth = x + dx + y + dy + (z + dz) * 1.5;
    this.push(depth, (ctx) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);

      ctx.beginPath();
      ctx.moveTo(t0[0], t0[1]);
      ctx.lineTo(t1[0], t1[1]);
      ctx.lineTo(t2[0], t2[1]);
      ctx.lineTo(t3[0], t3[1]);
      ctx.closePath();

      // Front vertical corner posts
      ctx.moveTo(b1[0], b1[1]);
      ctx.lineTo(t1[0], t1[1]);
      ctx.moveTo(b2[0], b2[1]);
      ctx.lineTo(t2[0], t2[1]);
      ctx.moveTo(b3[0], b3[1]);
      ctx.lineTo(t3[0], t3[1]);
      ctx.stroke();
      ctx.restore();
    });
  }

  /** Glowing molten block helper */
  hotPrism(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    accent: [number, number, number],
    intensity = 1,
  ): void {
    if (intensity <= 0.04) {
      this.prism(x, y, z, dx, dy, dz);
      return;
    }
    this.prism(x, y, z, dx, dy, dz, {
      top: rgba(accent, 0.22 + intensity * 0.72),
      left: rgba(accent, 0.14 + intensity * 0.42),
      right: rgba(accent, 0.09 + intensity * 0.26),
      stroke: rgba(accent, 0.45 + intensity * 0.55),
      lw: 1.15,
    });
  }

  /** Arbitrary 3D polygon (for angled laptop screens, bezels, and tilted surfaces) */
  quad3D(pts: Vec3[], style: FaceStyle = {}, depthOverride?: number): void {
    if (pts.length < 3) return;
    const projected = pts.map(([px, py, pz]) => this.p(px, py, pz));
    if (this.measuring) return;
    const alpha = style.alpha ?? 1;
    if (alpha <= 0.005) return;

    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const [px, py, pz] of pts) {
      cx += px;
      cy += py;
      cz += pz;
    }
    const n = pts.length;
    const depth = depthOverride ?? cx / n + cy / n + (cz / n) * 1.5;

    this.push(depth, (ctx) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      projected.forEach(([sx, sy], idx) => {
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      if (style.fill) {
        ctx.fillStyle = style.fill;
        ctx.fill();
      }
      if (style.stroke) {
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = style.lw ?? 1;
        if (style.dash) ctx.setLineDash(style.dash);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  /** 3D polyline rendered either depth-sorted or cleanly in the foreground overlay */
  polyLine3D(
    pts: Vec3[],
    style: WireStyle & { depth?: number; overlay?: boolean } = {},
  ): void {
    if (pts.length < 2) return;
    const projected = pts.map(([px, py, pz]) => this.p(px, py, pz));
    if (this.measuring) return;
    const alpha = style.alpha ?? 1;
    if (alpha <= 0.005) return;

    const drawFn = (ctx: CanvasRenderingContext2D) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      projected.forEach(([sx, sy], idx) => {
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.strokeStyle = style.color ?? 'rgba(255,255,255,0.28)';
      ctx.lineWidth = style.lw ?? 1;
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'miter';
      ctx.miterLimit = 6;
      if (style.dash) ctx.setLineDash(style.dash);
      if (style.offset) ctx.lineDashOffset = style.offset;
      ctx.stroke();
      ctx.restore();
    };

    if (style.overlay) {
      this.over.push(drawFn);
      return;
    }

    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const [px, py, pz] of pts) {
      cx += px;
      cy += py;
      cz += pz;
    }
    const n = pts.length;
    const depth = style.depth ?? cx / n + cy / n + (cz / n) * 1.5;
    this.push(depth, drawFn);
  }

  /** Glowing optical pulse / LED dot at a 3D point */
  glowDot3D(
    pt: Vec3,
    r: number,
    color: string,
    opts: { alpha?: number; halo?: boolean; overlay?: boolean; depth?: number } = {},
  ): void {
    const [sx, sy] = this.p(pt[0], pt[1], pt[2]);
    if (this.measuring) return;
    const alpha = opts.alpha ?? 1;
    if (alpha <= 0.005) return;

    const drawFn = (ctx: CanvasRenderingContext2D) => {
      ctx.save();
      if (opts.halo) {
        ctx.globalAlpha = alpha * 0.28;
        ctx.beginPath();
        ctx.arc(sx, sy, r * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    };

    if (opts.overlay) {
      this.over.push(drawFn);
      return;
    }
    const depth = opts.depth ?? pt[0] + pt[1] + pt[2] * 1.5 + 0.02;
    this.push(depth, drawFn);
  }

  /** Crisp foreground monospace annotation anchored to a 3D point */
  label3D(
    pt: Vec3,
    text: string,
    opts: {
      color?: string;
      size?: number;
      align?: CanvasTextAlign;
      baseline?: CanvasTextBaseline;
      alpha?: number;
      dx?: number;
      dy?: number;
    } = {},
  ): void {
    const [sx, sy] = this.p(pt[0], pt[1], pt[2]);
    if (this.measuring) return;
    const alpha = opts.alpha ?? 1;
    if (alpha <= 0.005) return;

    this.over.push((ctx) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `600 ${(opts.size ?? 10) + 2.5}px "Geist Mono Variable", ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillStyle = opts.color ?? '#e4e4e7';
      ctx.textAlign = opts.align ?? 'left';
      ctx.textBaseline = opts.baseline ?? 'middle';
      ctx.fillText(text, sx + (opts.dx ?? 0), sy + (opts.dy ?? 0));
      ctx.restore();
    });
  }

  /** Crisp speech bubble with triangular tail & subtle shadow anchored to a 3D point */
  bubble3D(
    pt: Vec3,
    text: string,
    opts: {
      bg: string;
      border: string;
      textColor: string;
      promptColor: string;
      size?: number;
      alpha?: number;
      dy?: number;
    },
  ): void {
    const [sx, sy] = this.p(pt[0], pt[1], pt[2]);
    if (this.measuring) return;
    const alpha = opts.alpha ?? 1;
    if (alpha <= 0.01) return;

    const fontSize = opts.size ?? 12;
    const dy = (opts.dy ?? -20) + (1 - alpha) * 6;

    this.over.push((ctx) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `600 ${fontSize}px "Geist Mono Variable", ui-monospace, SFMono-Regular, Menlo, monospace`;
      const prompt = '$ ';
      const promptW = ctx.measureText(prompt).width;
      const textW = ctx.measureText(text).width;
      const padX = 11;
      const padY = 6;
      const tailH = 7;
      const tailW = 10;
      const boxW = Math.round(promptW + textW + padX * 2);
      const boxH = Math.round(fontSize + padY * 2 + 2);
      const bx = Math.round(sx - boxW * 0.5) + 0.5;
      const by = Math.round(sy + dy - boxH - tailH) + 0.5;
      const tx = Math.round(sx) + 0.5;

      // Speech bubble silhouette (sharp rectangle + classic downward speech tail)
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + boxW, by);
      ctx.lineTo(bx + boxW, by + boxH);
      ctx.lineTo(tx + tailW * 0.5, by + boxH);
      ctx.lineTo(tx, by + boxH + tailH);
      ctx.lineTo(tx - tailW * 0.5, by + boxH);
      ctx.lineTo(bx, by + boxH);
      ctx.closePath();

      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = opts.bg;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = 1.35;
      ctx.stroke();

      // Prompt + command text
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const ty = by + boxH * 0.5 + 0.5;
      ctx.fillStyle = opts.promptColor;
      ctx.fillText(prompt, bx + padX, ty);
      ctx.fillStyle = opts.textColor;
      ctx.fillText(text, bx + padX + promptW, ty);
      ctx.restore();
    });
  }

  flush(gridCanvas?: HTMLCanvasElement | null): void {
    if (this.measuring) return;
    const ctx = this.g;
    if (gridCanvas) ctx.drawImage(gridCanvas, 0, 0, this.w, this.h);
    for (const fn of this.under) fn(ctx);
    this.items.sort((a, b) => a.d - b.d || a.s - b.s);
    for (const item of this.items) item.f(ctx);
    for (const fn of this.over) fn(ctx);
  }
}

/** Pre-render radially faded isometric floor grid onto an offscreen canvas */
export function buildFloorGrid(
  iso: IsoEngine,
  dpr: number,
  xMin: number,
  yMin: number,
  xMax: number,
  yMax: number,
  gridColor = 'rgba(255,255,255,0.095)',
): HTMLCanvasElement | null {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(iso.w * dpr));
  c.height = Math.max(1, Math.round(iso.h * dpr));
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  ctx.beginPath();

  const x0 = Math.floor(xMin) - 1;
  const x1 = Math.ceil(xMax) + 1;
  const y0 = Math.floor(yMin) - 1;
  const y1 = Math.ceil(yMax) + 1;

  for (let x = x0; x <= x1; x += 1) {
    const a = iso.p(x, y0, 0);
    const b = iso.p(x, y1, 0);
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  for (let y = y0; y <= y1; y += 1) {
    const a = iso.p(x0, y, 0);
    const b = iso.p(x1, y, 0);
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  ctx.stroke();

  // Radial destination-in fade mask so the floor dissolves smoothly into void
  ctx.globalCompositeOperation = 'destination-in';
  ctx.translate(iso.w * 0.5, iso.h * 0.5);
  ctx.scale(iso.w * 0.5, iso.h * 0.5);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, 'rgba(0,0,0,0.92)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.48)');
  grad.addColorStop(0.96, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-1, -1, 2, 2);
  return c;
}

import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DynamicDrawUsage,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PCFShadowMap,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Vec3 = [number, number, number];
type Face = 'top' | 'left' | 'right';
export interface BoxStyle {
  color: string;
  alpha?: number;
}

interface FaceStyle {
  relief?: 'raised' | 'inset';
  fill: string;
  alpha?: number;
  stroke?: string;
  lw?: number;
}

interface WireStyle {
  color: string;
  lw?: number;
  alpha?: number;
}

type Region = { u0?: number; u1?: number; v0?: number; v1?: number };
const up = new Vector3(0, 1, 0);
const identity = new Quaternion();
// Scene data is Z-up. Three's camera and lights use Y-up.
const world = ([x, y, z]: Vec3) => new Vector3(x, z, y);
const screenScale = Math.sqrt(1.5);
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

// One draw call per geometry. Reuse the GPU buffers while scroll and time change transforms.
function batches() {
  const shell = new MeshStandardMaterial({ roughness: 0.52, metalness: 0.24 });
  const satin = new MeshStandardMaterial({ roughness: 0.43, metalness: 0.16 });
  const signal = new MeshBasicMaterial();
  const parts = {
    voxel: new InstancedMesh(new BoxGeometry(), satin, 192),
    body: new InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.068), shell, 128),
    detail: new InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, 0.09), satin, 768),
    wire: new InstancedMesh(new CylinderGeometry(1, 1, 1, 8), signal, 1024),
    led: new InstancedMesh(new SphereGeometry(1, 12, 8), signal, 256),
    glow: new InstancedMesh(
      new SphereGeometry(1, 10, 6),
      new MeshBasicMaterial({ transparent: true, opacity: 0.16, depthWrite: false }),
      256,
    ),
  };
  for (const mesh of Object.values(parts)) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.castShadow = mesh.receiveShadow = mesh.material instanceof MeshStandardMaterial;
    mesh.count = 0;
  }
  return parts;
}

const fullscreen = `
  varying vec2 tex;
  void main() {
    tex = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

export class IsoEngine {
  w = 0;
  h = 0;
  k = 1;
  ox = 0;
  oy = 0;
  motionTime = -1;
  private measuring = false;
  box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };

  private renderer?: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  private parts = batches();
  private meshes = Object.values(this.parts);
  private tint = new Color();
  private background = new Color();
  private shadow = new ShadowMaterial();
  private matrix = new Matrix4();
  private grid = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        pointer: { value: new Vector2() },
        time: { value: -1 },
        dots: { value: 0 },
        accent: { value: new Color() },
        size: { value: new Vector2() },
        origin: { value: new Vector2() },
        focus: { value: new Vector2() },
        scale: { value: 1 },
        ink: { value: new Color() },
      },
      vertexShader: fullscreen,
      fragmentShader: `
      varying vec2 tex;
      uniform vec2 size, origin, focus;
      uniform float scale;
      uniform vec3 ink, accent;
      uniform float dots, time;
      uniform vec2 pointer;
      void main() {
        vec2 px = vec2(tex.x, 1.-tex.y)*size;
        vec2 delta = (px-origin)/scale;
        vec2 cell = delta.y + vec2(1., -1.) * delta.x / sqrt(3.);
        vec2 line = abs(fract(cell+.5)-.5) / fwidth(cell);
        float fade = 1.-smoothstep(.16,.64,length(px-focus)/max(size.x,size.y));
        float grid = .074*fade*(1.-smoothstep(.05,.84,min(line.x,line.y)));
        gl_FragColor = vec4(ink, grid);
        if (dots < .01) return;

        vec2 index = round((px-size*.5)/28.);
        vec2 center = index*28.+size*.5;
        float dist = length(px-center);
        if (dist > 3.5) return;
        float noise = fract(sin(dot(index, vec2(12.9898,78.233)))*43758.5453);
        float wave = .5 + .31*sin(dot(index, vec2(.28,.19))-time*1.15)
                        + .19*sin(dot(index, vec2(.14,-.24))+time*.72+noise*2.83);
        float hover = 1.-smoothstep(0.,155.,length(pointer-center));
        float spark = smoothstep(.993,1.,sin(time*1.7+noise*100.))*step(.95,noise);
        if (time < 0.) { wave = .35; hover = 0.; spark = 0.; }
        float heat = max(max(hover,spark),smoothstep(.86,1.,wave));
        float mask = smoothstep(.29,.44,length((center-focus)/vec2(1.38,.92))/min(size.x,size.y));
        float radius = 1.15 + .45*wave + .9*heat;
        float dotAlpha = dots*mask*(.12+.28*wave+.46*heat)*(1.-smoothstep(radius-.5,radius+.5,dist));
        gl_FragColor = vec4(mix(ink,accent,heat),max(grid,dotAlpha));
      }
    `,
    }),
  );
  private screenCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  private layer?: WebGLRenderTarget;
  private composite = new Mesh(
    this.grid.geometry,
    new MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      premultipliedAlpha: true,
    }),
  );

  constructor(private canvas: HTMLCanvasElement) {
    this.camera.position.set(25, 25, 25);
    this.camera.lookAt(0, 0, 0);
    this.grid.frustumCulled = this.composite.frustumCulled = false;
    this.screenCamera.position.z = 1;
    const key = new DirectionalLight(0xfff5eb, 3.1);
    key.target.position.set(4, 0, 0);
    key.position.set(-1, 14, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, far: 40 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias = 0.012;
    key.shadow.bias = -0.00025;
    key.shadow.radius = 6;
    const rim = new DirectionalLight(0xcad8ff, 2.25);
    rim.position.set(3, 4, -6);
    const floor = new Mesh(new PlaneGeometry(60, 60), this.shadow);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.004;
    floor.receiveShadow = true;
    this.scene.add(
      ...this.meshes,
      key,
      key.target,
      rim,
      new HemisphereLight(0xfffaff, 0x90899c, 1.45),
      floor,
    );
  }

  resize(width: number, height: number, dpr: number): void {
    this.w = width;
    this.h = height;
    if (!this.renderer) {
      this.renderer = new WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
      this.renderer.autoClear = false;
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = PCFShadowMap;
    }
    this.renderer.setDrawingBufferSize(width, height, dpr);
    this.layer?.setSize(this.canvas.width, this.canvas.height);
  }

  startFrame(
    focusX: number,
    focusY: number,
    palette: { light: boolean; voidRgb: Vec3; accent: Vec3 },
    dots = 0,
    time = -1,
    pointerX = -9999,
    pointerY = -9999,
  ): void {
    const renderer = this.renderer!;
    const u = this.grid.material.uniforms;
    u.size.value.set(this.w, this.h);
    u.origin.value.set(this.ox, this.oy);
    u.focus.value.set(focusX, focusY);
    u.scale.value = this.k;
    const { light, voidRgb: bg, accent } = palette;
    this.shadow.opacity = light ? 0.23 : 0.58;
    u.ink.value.setScalar(light ? 0 : 1);
    u.accent.value.setRGB(accent[0] / 255, accent[1] / 255, accent[2] / 255);
    u.pointer.value.set(pointerX, pointerY);
    u.dots.value = dots;
    this.motionTime = time;
    u.time.value = time;
    this.background.setRGB(bg[0] / 255, bg[1] / 255, bg[2] / 255);
    renderer.clear();
    renderer.render(this.grid, this.camera);
  }

  measure(): void {
    this.motionTime = -1;
    this.measuring = true;
    this.box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  }

  stopMeasure(): void {
    this.measuring = false;
  }

  private bound([x, y, z]: Vec3): void {
    const sx = (x - y) * Math.sqrt(0.75);
    const sy = (x + y) / 2 - z;
    this.box.x0 = Math.min(this.box.x0, sx);
    this.box.x1 = Math.max(this.box.x1, sx);
    this.box.y0 = Math.min(this.box.y0, sy);
    this.box.y1 = Math.max(this.box.y1, sy);
  }

  begin(): void {
    for (const mesh of this.meshes) mesh.count = 0;
  }

  flush(alpha = 1): void {
    const renderer = this.renderer!;
    const unit = this.k * screenScale;
    this.camera.left = -this.ox / unit;
    this.camera.right = (this.w - this.ox) / unit;
    this.camera.top = this.oy / unit;
    this.camera.bottom = (this.oy - this.h) / unit;
    this.camera.updateProjectionMatrix();
    for (const mesh of this.meshes) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
    // Fade complete depth-tested scenes only during chapter transitions.
    if (alpha >= 0.995) {
      renderer.render(this.scene, this.camera);
      return;
    }
    if (!this.layer) {
      this.layer = new WebGLRenderTarget(this.canvas.width, this.canvas.height, { samples: 2 });
      this.layer.texture.colorSpace = SRGBColorSpace;
      this.composite.material.map = this.layer.texture;
    }
    renderer.setRenderTarget(this.layer);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(null);
    this.composite.material.opacity = alpha;
    renderer.render(this.composite, this.screenCamera);
  }

  // Apply the same focus to every part of a machine, including its lights and cables.
  private focus = 1;

  withFocus<T>(weight: number, draw: () => T): T {
    const previous = this.focus;
    this.focus *= weight;
    try {
      return draw();
    } finally {
      this.focus = previous;
    }
  }

  private put(
    mesh: InstancedMesh,
    pos: Vector3,
    scale: Vector3,
    paint: string,
    alpha = 1,
    rotation = identity,
  ): void {
    alpha *= this.focus;
    if (alpha <= 0.005) return;
    if (paint.startsWith('rgba(')) {
      const [r, g, b, opacity] = paint.slice(5, -1).split(',').map(Number);
      alpha *= opacity;
      if (alpha <= 0.005) return;
      this.tint.setRGB(r / 255, g / 255, b / 255);
    } else {
      this.tint.set(paint).convertLinearToSRGB();
    }
    // Dim inactive parts toward the theme surface while keeping the depth buffer opaque.
    this.tint.lerp(this.background, 1 - alpha).convertSRGBToLinear();
    const i = mesh.count++;
    mesh.setMatrixAt(i, this.matrix.compose(pos, rotation, scale));
    mesh.setColorAt(i, this.tint);
  }

  // Turn the voxel grid just enough to expose the top and side faces of each step.
  voxelModel(origin: Vec3, unit: number, alpha: number) {
    const center = world(origin);
    const orientation = this.camera.quaternion
      .clone()
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.29))
      .multiply(new Quaternion().setFromAxisAngle(up, -0.32));
    // Rotate a whole group around its local hinge, keeping the rest of the model fixed.
    return (pivotX = 0, pivotY = 0, angle = 0) => {
      const rotation = orientation
        .clone()
        .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), angle));
      const pivot = new Vector3(pivotX, pivotY, 0)
        .multiplyScalar(unit)
        .applyQuaternion(orientation)
        .add(center);
      return (x: number, y: number, z: number, w: number, h: number, d: number, color: string) => {
        const position = new Vector3(x - pivotX, y - pivotY, z)
          .multiplyScalar(unit)
          .applyQuaternion(rotation)
          .add(pivot);
        const size = new Vector3(w, h, d).multiplyScalar(unit);
        if (this.measuring) {
          for (const sign of [-1, 1]) {
            const corner = size
              .clone()
              .multiplyScalar(sign / 2)
              .applyQuaternion(orientation)
              .add(position);
            this.bound([corner.x, corner.z, corner.y]);
          }
          return;
        }
        this.put(this.parts.voxel, position, size, color, alpha, rotation);
      };
    };
  }

  prism(x: number, y: number, z: number, w: number, d: number, h: number, style: BoxStyle): void {
    if (this.measuring) {
      this.bound([x, y, z + h]);
      this.bound([x + w, y + d, z]);
      this.bound([x, y + d, z]);
      this.bound([x + w, y, z]);
      return;
    }
    this.put(
      this.parts.body,
      world([x + w / 2, y + d / 2, z + h / 2]),
      new Vector3(w, h, d),
      style.color,
      style.alpha,
    );
  }

  private facePoint(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    face: Face,
    u: number,
    v: number,
    lift: number,
  ): Vec3 {
    if (face === 'top') return [x + w * u, y + d * v, z + h + lift];
    if (face === 'left') return [x + w * u, y + d + lift, z + h * v];
    return [x + w + lift, y + d * u, z + h * v];
  }

  panel(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    face: Face,
    style: FaceStyle & Region,
  ): void {
    if (this.measuring) return;
    const { u0 = 0.08, u1 = 0.92, v0 = 0.08, v1 = 0.92 } = style;
    const width = (u1 - u0) * (face === 'right' ? d : w);
    const height = (v1 - v0) * (face === 'top' ? d : h);
    const short = Math.min(width, height);
    const plate = (
      u: number,
      v: number,
      a: number,
      b: number,
      lift: number,
      thickness: number,
      color: string,
    ) => {
      const center = this.facePoint(x, y, z, w, d, h, face, u, v, lift);
      const size =
        face === 'top'
          ? new Vector3(a, thickness, b)
          : face === 'left'
            ? new Vector3(a, b, thickness)
            : new Vector3(thickness, b, a);
      this.put(this.parts.detail, world(center), size, color, style.alpha);
    };
    const midU = (u0 + u1) / 2;
    const midV = (v0 + v1) / 2;
    const raised = style.relief === 'raised';
    const depth = raised ? Math.min(0.048, short * 0.36) : 0.008;
    if (raised && style.stroke) {
      const border = Math.min(short * 0.07, (style.lw ?? 1) * 0.012);
      plate(midU, midV, width + border, height + border, depth * 0.4, depth * 0.8, style.stroke);
    }
    plate(midU, midV, width, height, depth / 2, depth, style.fill);
    if (style.relief === 'inset') {
      // The surrounding lip rises above the bed and casts a shadow into it.
      const lip = Math.min(0.026 * (style.lw ?? 1), short * 0.12);
      const edge = style.stroke ?? (this.background.r > 0.5 ? '#c7c2b9' : '#34343e');
      for (const u of [u0, u1]) plate(u, midV, lip, height, 0.01, 0.023, edge);
      for (const v of [v0, v1]) plate(midU, v, width, lip, 0.01, 0.023, edge);
    }
  }

  lines(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    face: Face,
    count: number,
    style: WireStyle & Region & { axis: 'u' | 'v' },
  ): void {
    if (this.measuring) return;
    const { u0 = 0.08, u1 = 0.92, v0 = 0.08, v1 = 0.92 } = style;
    const point = (u: number, v: number) =>
      this.facePoint(x, y, z, w, d, h, face, u, v, face === 'top' ? 0.012 : 0.05);
    for (let i = 1; i <= count; i++) {
      const f = i / (count + 1);
      const u = u0 + (u1 - u0) * f;
      const v = v0 + (v1 - v0) * f;
      this.polyLine3D(
        style.axis === 'u' ? [point(u0, v), point(u1, v)] : [point(u, v0), point(u, v1)],
        style,
      );
    }
  }

  dot(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    face: Face,
    u: number,
    v: number,
    style: { fill: string; r: number; alpha?: number },
  ): void {
    this.glowDot3D(this.facePoint(x, y, z, w, d, h, face, u, v, 0.02), style.r, style.fill, style);
  }

  // Slabs for tilted displays and floating workload panels. The front stays on the given plane.
  display(a: Vec3, b: Vec3, d: Vec3, thickness: number, style: FaceStyle): void {
    if (this.measuring) {
      this.bound(a);
      this.bound(b);
      this.bound(d);
      this.bound([b[0], d[1], d[2]]);
      return;
    }
    const base = world(a);
    const right = world(b).sub(base);
    const vertical = world(d).sub(base);
    const size = new Vector3(right.length(), vertical.length(), thickness);
    const normal = new Vector3().crossVectors(right, vertical).normalize();
    const center = base
      .addScaledVector(right, 0.5)
      .addScaledVector(vertical, 0.5)
      .addScaledVector(normal, -thickness / 2);
    const rotation = new Quaternion().setFromRotationMatrix(
      this.matrix.makeBasis(right.normalize(), vertical.normalize(), normal),
    );
    this.put(this.parts.detail, center, size, style.fill, style.alpha, rotation);
    if (style.stroke) {
      this.polyLine3D([a, b, [b[0], d[1], d[2]], d, a], {
        color: style.stroke,
        lw: style.lw,
        alpha: style.alpha,
      });
    }
  }

  flowLine(points: Vec3[], style: WireStyle): void {
    this.polyLine3D(points, style, true);
  }

  polyLine3D(points: Vec3[], style: WireStyle, dashed = false): void {
    if (this.measuring) {
      points.forEach((p) => this.bound(p));
      return;
    }
    const px = 1 / (screenScale * this.k);
    const radius = (style.lw ?? 1) * px * 0.55;
    for (let i = 1; i < points.length; i++) {
      const a = world(points[i - 1]);
      const b = world(points[i]);
      const axis = b.clone().sub(a);
      const length = axis.length();
      if (length < 0.0001) continue;
      axis.normalize();
      const rotation = new Quaternion().setFromUnitVectors(up, axis);
      // Anchor dashes to the world axis so reverse traffic and highlights share gaps.
      if (dashed && axis.x + axis.y + axis.z < 0) {
        a.copy(b);
        axis.negate();
      }
      const pitch = dashed ? (this.k < 30 ? 8 : 12) * px : length;
      const dash = dashed ? pitch * 0.62 : length;
      const origin = dashed ? a.dot(axis) : 0;
      const first = Math.floor(origin / pitch) * pitch - origin;
      for (let pos = first; pos < length; pos += pitch) {
        const start = Math.max(0, pos);
        const segment = Math.min(length, pos + dash) - start;
        if (segment <= 0) continue;
        this.put(
          this.parts.wire,
          a.clone().addScaledVector(axis, start + segment / 2),
          new Vector3(radius, segment, radius),
          style.color,
          style.alpha,
          rotation,
        );
      }
    }
  }

  glowDot3D(point: Vec3, r: number, color: string, opts: { alpha?: number; halo?: boolean } = {}): void {
    if (this.measuring) return this.bound(point);
    const size = new Vector3().setScalar(r / (this.k * screenScale));
    this.put(this.parts.led, world(point), size, color, opts.alpha);
    if (opts.halo) this.put(this.parts.glow, world(point), size.multiplyScalar(2.1), color, opts.alpha);
  }

  checkMark([x, y, z]: Vec3, color: string): void {
    const unit = Math.min(7, Math.max(4, this.k * 0.11)) / this.k;
    const at = (u: number, v: number): Vec3 => [x + u * unit * 0.577, y - u * unit * 0.577, z + v * unit];
    const style = { color, lw: 2 };
    this.polyLine3D([at(-1, 0), at(-0.3, -0.65), at(1, 0.7)], style);
  }
}

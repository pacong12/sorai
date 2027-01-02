import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CubicBezierCurve, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, type IUniform, LatheGeometry, type Material, Matrix4, Mesh, MeshBasicMaterial, type MeshStandardMaterial, InstancedMesh, type Object3D, PlaneGeometry, Points, Quaternion, RingGeometry, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, Vector2, Vector3 } from "three";
import { Many } from "./bali-kit";
import { paint, random, range, Timber, v } from "./kit";
import { tools } from "./tools";

/**
 * T-142: what the garden of light of the Mihrab theme is built of: white stone, star tiles whose lines draw themselves, pierced
 * brass, colored glass and water. There is no living being in any of it. All of it follows the color that the owner chose.
 */
export type Tones = { night: string; dusk: string; tile: string; gold: string; glow: string };
const NAVY: Tones = { night: "#12234a", dusk: "#2b4880", tile: "#2f7f92", gold: "#e8c77a", glow: "#ffe7a8" };
export function tonesOf(page: HTMLElement): Tones {
  const look = getComputedStyle(page);
  const own = (name: keyof Tones) => look.getPropertyValue(`--d-${name}`).trim() || NAVY[name];
  return { night: own("night"), dusk: own("dusk"), tile: own("tile"), gold: own("gold"), glow: own("glow") };
}

// ---- Star patterns, by the old way with a compass: from the middle of every side two lines go inwards, and where they meet are the points of the stars.
type Point = readonly [number, number];
const starOf = (n: number, inner: number, turn: number, angle: number): Point[] => {
  const half = Math.tan(Math.PI / n);
  const s = (inner * half) / (Math.cos(angle) + Math.sin(angle) * half);
  return range(n).flatMap((i): Point[] => {
    const a = turn + (i * 2 * Math.PI) / n;
    const [nx, ny] = [Math.cos(a), Math.sin(a)];
    return [[nx * inner, ny * inner], [nx * inner + s * (-ny * Math.cos(angle) - nx * Math.sin(angle)), ny * inner + s * (nx * Math.cos(angle) - ny * Math.sin(angle))]];
  });
};
const through = (c: CanvasRenderingContext2D, x: number, y: number, points: readonly Point[]) => {
  c.beginPath();
  points.forEach(([px, py], i) => (i ? c.lineTo(x + px, y + py) : c.moveTo(x + px, y + py)));
  c.closePath();
};
/** Each star of a pattern that repeats: where it is, its points, and which kind it is. */
type Cell = { x: number; y: number; points: Point[]; kind: number };
/** Eight points and four, once in a square of 1. */
const EIGHTS = (): Cell[] => {
  const side = 1 / (1 + Math.SQRT2);
  const out: Cell[] = [{ x: 0.5, y: 0.5, points: starOf(8, 0.5, 0, 1.17), kind: 0 }, { x: 0.5, y: 0.5, points: starOf(8, 0.27, Math.PI / 8, 0.95), kind: 1 }];
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) out.push({ x, y, points: starOf(4, side / 2, Math.PI / 4, 1.17), kind: 2 });
  return out;
};
/** Twelve points, six and four, once in a square that stands for 1 by the root of 3. */
const TWELVES = (): Cell[] => {
  const a = 1 / (3 + Math.sqrt(3));
  const tall = Math.sqrt(3);
  const out: Cell[] = [];
  for (const [cx, cy] of [[0, 0], [1, 0], [0.5, tall / 2], [0, tall], [1, tall]] as const) {
    out.push({ x: cx, y: cy, points: starOf(12, (a * (2 + Math.sqrt(3))) / 2, 0, 1.2), kind: 0 }, { x: cx, y: cy, points: starOf(12, a * 1.02, Math.PI / 12, 1.05), kind: 1 });
    for (const i of range(6)) {
      const [b, d] = [(i * Math.PI) / 3, (i * Math.PI) / 3 + Math.PI / 6];
      out.push({ x: cx + Math.cos(b) / 2, y: cy + Math.sin(b) / 2, points: starOf(4, a / 2, b, 1.2), kind: 2 });
      out.push({ x: cx + Math.cos(d) / tall, y: cy + Math.sin(d) / tall, points: starOf(6, (a * tall) / 2, d, 1.2), kind: 3 });
    }
  }
  return out;
};
type Draw = (c: CanvasRenderingContext2D, cell: Cell, i: number) => void;
const pattern = (cells: readonly Cell[], tall: number, size: number, ground: string, fill: Draw | undefined, strokes: readonly (readonly [string, number])[]) => paint(size, size, (c) => {
  c.fillStyle = ground;
  c.fillRect(0, 0, size, size);
  c.scale(size, size / tall);
  c.lineJoin = "round";
  if (fill) cells.forEach((cell, i) => {
    through(c, cell.x, cell.y, cell.points);
    fill(c, cell, i);
  });
  for (const [color, width] of strokes) for (const { x, y, points } of cells) {
    through(c, x, y, points);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
});

// ---- Arches.
export type Arch = "keel" | "lobes" | "horse";
/** From the right foot over the top to the left one; `w` is half as wide as the opening. */
export const archPoints = (w: number, h: number, kind: Arch = "keel"): Vector2[] => {
  const at = (x: number, y: number) => new Vector2(x, y);
  if (kind === "lobes") {
    const LOBES = 9;
    const spring = h - w * 1.12;
    const arc = range(LOBES * 8 + 1).map((i) => {
      const u = i / (LOBES * 8);
      const a = u * Math.PI;
      const r = w * (0.9 + 0.13 * Math.abs(Math.sin(u * Math.PI * LOBES)));
      return at(Math.cos(a) * Math.min(w, r), spring + Math.sin(a) * r * 1.12);
    });
    return [at(w, 0), at(w, spring * 0.985), ...arc, at(-w, spring * 0.985), at(-w, 0)];
  }
  if (kind === "horse") {
    const r = w * 1.14;
    const middle = h - r * 1.12;
    const from = -0.5;
    return [at(w, 0), ...range(41).map((i) => {
      const a = from + (i / 40) * (Math.PI - from * 2);
      return at(Math.cos(a) * r, middle + Math.sin(a) * r * (1 + 0.12 * Math.max(0, Math.sin(a)) ** 8));
    }), at(-w, 0)];
  }
  const spring = h - w * 1.35;
  const right = new CubicBezierCurve(at(w, spring), at(w, spring + w * 0.72), at(w * 0.42, h - w * 0.34), at(0, h)).getPoints(16);
  return [at(w, 0), ...right, ...right.slice(0, -1).reverse().map(({ x, y }) => at(-x, y)), at(-w, 0)];
};
/** A wall with a way through it. */
export const wallWith = (half: number, tall: number, w: number, h: number, kind: Arch = "keel"): Shape => {
  const shape = new Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(-half, tall);
  shape.lineTo(half, tall);
  shape.lineTo(half, 0);
  for (const { x, y } of archPoints(w, h, kind)) shape.lineTo(x, y);
  shape.closePath();
  return shape;
};
/** The edge of an arch, `b` wide. */
export const rimOf = (w: number, h: number, b: number, kind: Arch = "keel"): Shape => {
  const shape = new Shape();
  [...archPoints(w + b, h + b * (kind === "keel" ? 1.5 : 1.1), kind), ...archPoints(w, h, kind).reverse()].forEach(({ x, y }, i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
};
export const openingOf = (w: number, h: number, kind: Arch = "keel"): Shape => new Shape(archPoints(w, h, kind));
export const thick = (shape: Shape, depth: number) => new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -depth / 2);
/** A picture that fills a shape from edge to edge. */
export const filled = (shape: Shape): ShapeGeometry => {
  const geometry = new ShapeGeometry(shape, 16);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox ?? { min: v(0, 0, 0), max: v(1, 1, 0) };
  const [at, uv] = [geometry.getAttribute("position"), geometry.getAttribute("uv")];
  for (const i of range(at.count)) uv.setXY(i, (at.getX(i) - min.x) / (max.x - min.x), (at.getY(i) - min.y) / (max.y - min.y));
  return geometry;
};
/** A flat piece whose pattern is measured in meters. */
export const slab = (w: number, h: number) => {
  const geometry = new PlaneGeometry(w, h);
  const uv = geometry.getAttribute("uv");
  for (const i of range(uv.count)) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
  return geometry;
};
const starShape = (r: number, points = 8, deep = 0.72) => {
  const shape = new Shape();
  for (const i of range(points * 2)) {
    const a = (i / points) * Math.PI;
    const own = i % 2 ? r * deep : r;
    if (i) shape.lineTo(Math.cos(a) * own, Math.sin(a) * own);
    else shape.moveTo(own, 0);
  }
  shape.closePath();
  return shape;
};
export const STAR = new ShapeGeometry(starShape(1));
export const THICK_STAR = new ExtrudeGeometry(starShape(1), { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 });

/** A closed shape through points. */
export function pathOf(points: readonly (readonly [number, number])[]) {
  const path = new Shape();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}
export function circle(r: number, y: number) {
  return pathOf(range(64).map((i) => [Math.cos((i / 64) * Math.PI * 2) * r, y + Math.sin((i / 64) * Math.PI * 2) * r] as const));
}
export function ringShape(r: number, b: number) {
  const shape = circle(r, 0);
  shape.holes.push(circle(r - b, 0));
  return shape;
}
/** A pot for a tree. */
export const JAR = (() => {
  const shape = new CylinderGeometry(0.34, 0.2, 0.62, 8, 1).translate(0, 0.31, 0);
  const uv = shape.getAttribute("uv");
  for (const i of range(uv.count)) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 1);
  return shape;
})();
/** A dome that ends in a point, 1 wide from the middle; its foot is at 0. */
export const ONION = (() => {
  const points = archPoints(1, 1.9).slice(1, 18).reverse();
  const shape = new SphereGeometry(1, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const at_ = shape.getAttribute("position");
  for (const i of range(at_.count)) {
    const k = Math.acos(Math.min(1, at_.getY(i))) / (Math.PI / 2);
    const point = points[Math.round(k * (points.length - 1))] ?? { x: 0, y: 0 };
    const a = Math.atan2(at_.getZ(i), at_.getX(i));
    const r = point.x * (1 + 0.16 * Math.sin(k * Math.PI));
    at_.setXYZ(i, Math.cos(a) * r, point.y - 0.55, Math.sin(a) * r);
  }
  // Six stars around it, so that the pattern is as wide as it is high.
  const uv = shape.getAttribute("uv");
  for (const i of range(uv.count)) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 1.25);
  shape.computeVertexNormals();
  return shape;
})();
/** One blade of the star: a slice of a round picture. */
export function bladeShape(r: number, count: number) {
  const a = Math.PI / count;
  const shape = new BufferGeometry();
  const points = [[0, 0], ...range(5).map((i) => [Math.cos(-a + (i / 4) * 2 * a) * r, Math.sin(-a + (i / 4) * 2 * a) * r])] as [number, number][];
  shape.setAttribute("position", new Float32BufferAttribute(points.flatMap(([x, y]) => [x, y, 0]), 3));
  shape.setAttribute("normal", new Float32BufferAttribute(points.flatMap(() => [0, 0, 1]), 3));
  shape.setAttribute("uv", new Float32BufferAttribute(points.flatMap(([x, y]) => [x / r / 2 + 0.5, y / r / 2 + 0.5]), 2));
  shape.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]);
  return shape;
}
/** The round star itself: sixteen points, the same in every slice. */
export function rosette() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext("2d");
  if (c) {
    c.translate(512, 512);
    c.strokeStyle = "#fff";
    c.lineJoin = "round";
    const star = (n: number, inner: number, angle: number, turn: number, width: number) => {
      const half = Math.tan(Math.PI / n);
      const s = (inner * half) / (Math.cos(angle) + Math.sin(angle) * half);
      c.lineWidth = width;
      c.beginPath();
      for (const i of range(n + 1)) {
        const a = turn + (i * 2 * Math.PI) / n;
        const [nx, ny] = [Math.cos(a), Math.sin(a)];
        c.lineTo(nx * inner, ny * inner);
        c.lineTo(nx * inner + s * (-ny * Math.cos(angle) - nx * Math.sin(angle)), ny * inner + s * (nx * Math.cos(angle) - ny * Math.sin(angle)));
      }
      c.stroke();
    };
    star(16, 500, 1.2, 0, 11);
    star(16, 500, 0.72, 0, 11);
    star(16, 372, 1.18, Math.PI / 16, 11);
    star(16, 372, 0.6, Math.PI / 16, 9);
    star(16, 244, 1.12, 0, 9);
    star(8, 150, 1.05, 0, 9);
    star(16, 128, 0.8, 0, 7);
    for (const [r, width] of [[504, 15], [374, 9], [246, 9], [130, 8], [40, 20]] as const) {
      c.lineWidth = width;
      c.beginPath();
      c.arc(0, 0, r, 0, 7);
      c.stroke();
    }
    // Every blade has an edge of its own.
    for (const i of range(16)) {
      const a = ((i + 0.5) / 16) * Math.PI * 2;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(Math.cos(a) * 40, Math.sin(a) * 40);
      c.lineTo(Math.cos(a) * 506, Math.sin(a) * 506);
      c.stroke();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

export function craft(time: IUniform<number>, tones: Tones) {
  const { std, brass } = tools(time);
  const color = (tone: string) => new Color(tone);
  brass.color.set(tones.gold).lerp(color("#d8973a"), 0.35);
  /** `front`: how far the light has come; everything nearer to the guest shines. `lamp` throws stars on the walls. */
  const light = {
    /** Above this height patterns shine less: words lie there. */
    calm: { value: 99 },
    /** The height where the lamps are brightest. */
    level: { value: 1.1 },
    front: { value: 0 }, lamp: { value: v(0, 3, 0) }, power: { value: 0 }, warm: { value: color(tones.glow).lerp(color("#ffb45a"), 0.45) }, t: time,
    stars: { value: pattern(EIGHTS(), 1, 256, "#000", (c, { kind }) => {
      c.fillStyle = kind === 2 ? "#fff" : kind === 1 ? "#ddd" : "#222";
      c.fill();
    }, [["#000", 0.05]]) },
  };
  const ON = "float on = smoothstep(front - 2.6, front + 1.6, wp.z);";
  /** Stone that the lamps shine on. `lines` draws a pattern of gold light, star after star. */
  const shone = <M extends MeshStandardMaterial>(look: M, wash = 0.5, lines?: { map: ReturnType<typeof paint>; power: number }): M => {
    look.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, light, lines && { lines: { value: lines.map } });
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp; varying vec2 own;").replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 w = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nw = instanceMatrix * w;\n#endif\nwp = (modelMatrix * w).xyz; own = uv; }");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 wp; varying vec2 own; uniform float front, power, t, calm, level; uniform vec3 lamp, warm; uniform sampler2D stars; ${lines ? "uniform sampler2D lines;" : ""}`).replace("#include <emissivemap_fragment>", `
        { ${ON} vec3 d = wp - lamp; float far = max(length(d), .01); d /= far; float s = texture2D(stars, vec2(atan(d.z, d.x) * 3.1831 + t * .04, asin(clamp(d.y, -1., 1.)) * 3.1831 + t * .014)).r;
          float soft = smoothstep(.98, .8, abs(d.y)); totalEmissiveRadiance += diffuseColor.rgb * warm * power * (.1 + s * 1.15 * soft) / (1. + far * far * .07);
          totalEmissiveRadiance += diffuseColor.rgb * warm * on * ${wash.toFixed(2)} * (.25 + .75 * exp(-abs(wp.y - level) * .42));
          ${lines ? `float line = texture2D(lines, own).r; float order = length(fract(own) - .5) * 1.35 + .04; float drawn = smoothstep(order - .07, order + .01, on * 1.12); float spark = drawn * smoothstep(order + .22, order, on * 1.12); totalEmissiveRadiance += warm * line * (drawn * ${lines.power.toFixed(2)} + spark * 3.) * (1. - .72 * smoothstep(calm - .9, calm + .5, wp.y));` : ""} }`);
    };
    look.customProgramCacheKey = () => `shone ${wash} ${lines?.power ?? 0}`;
    return look;
  };

  const dust = paint(256, 256, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = random() > 0.5 ? "rgba(120,105,85,.06)" : "rgba(255,255,255,.3)";
      c.fillRect(random() * 256, random() * 256, 2 + random() * 22, 1 + random() * 3);
    }
  });
  const night = color(tones.night);
  const pale = color("#efe6d6").lerp(color(tones.dusk), 0.08);
  const stone = shone(std(dust, { color: pale, roughness: 0.62 }), 0.64);
  const inlay = shone(std(null, { color: color(tones.tile).lerp(night, 0.35), roughness: 0.3 }), 0.6);
  const shade = shone(std(dust, { color: pale.clone().multiplyScalar(0.62).lerp(night, 0.15), roughness: 0.8 }), 0.42);
  const dark = shone(std(null, { color: night.clone().multiplyScalar(0.55), roughness: 0.5 }), 0.25);
  const gold = shone(std(null, { color: color(tones.gold), roughness: 0.3, metalness: 0.85 }), 0.55);
  const eights = EIGHTS();
  const twelves = TWELVES();
  const TALL = Math.sqrt(3);
  const glazed = (cells: readonly Cell[], tall: number) => pattern(cells, tall, 512, tones.night, (c, { kind }, i) => {
    c.fillStyle = [tones.tile, "#f2ead8", tones.gold, tones.dusk][kind] ?? tones.night;
    if (kind === 0) c.fillStyle = i % 2 ? tones.tile : tones.dusk;
    c.fill();
  }, [["#f6eedc", 0.03], ["#8a744a", 0.006]]);
  const strokes = (cells: readonly Cell[], tall: number, width = 0.02) => pattern(cells, tall, 512, "#000", undefined, [["#fff", width]]);
  /** Small tiles in two patterns; and the same as gold lines on the night. */
  const tiles = shone(std(glazed(eights, 1), { roughness: 0.22, metalness: 0.05 }), 0.42);
  const fine = shone(std(glazed(twelves, TALL), { roughness: 0.22, metalness: 0.05 }), 0.42);
  const lines = strokes(twelves, TALL, 0.014);
  const drawn = shone(std(null, { color: night.clone().multiplyScalar(0.8), roughness: 0.35 }), 0.14, { map: lines, power: 1.15 });
  const drawnEights = shone(std(null, { color: night.clone().multiplyScalar(0.8), roughness: 0.35 }), 0.14, { map: strokes(eights, 1, 0.022), power: 1.15 });
  const LATTICE = (cells: readonly Cell[], tall: number, width: number) => paint(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512);
    c.scale(512, 512 / tall);
    c.lineJoin = "round";
    c.strokeStyle = "#fff";
    c.lineWidth = width;
    for (const { x, y, points } of cells) {
      through(c, x, y, points);
      c.stroke();
    }
  });
  /** One can see through it. */
  const screen = shone(std(LATTICE(eights, 1, 0.07), { color: pale, alphaTest: 0.45, side: DoubleSide, roughness: 0.7 }), 0.75);
  const pierced = shone(std(LATTICE(twelves, TALL, 0.04), { color: color(tones.gold), alphaTest: 0.45, side: DoubleSide, roughness: 0.35, metalness: 0.7 }), 0.8);

  const GLASS = ["#d2213f", "#f3a81c", "#1f63d8", "#16a07a", "#8a35c9", "#f2652a", "#2fb6d8", "#f7dc6a"];
  const stained = pattern(twelves, TALL, 512, "#1f63d8", (c, { kind }, i) => {
    c.fillStyle = GLASS[(i * 3 + kind * 2) % GLASS.length] ?? "#fff";
    c.fill();
  }, [["#0a0a12", 0.022]]);
  const WORLD = "varying vec2 u; varying vec3 wp; varying vec3 n; void main() { u = uv; vec4 w = vec4(position, 1.); vec3 m = normal;\n#ifdef USE_INSTANCING\nw = instanceMatrix * w; m = mat3(instanceMatrix) * m;\n#endif\nwp = (modelMatrix * w).xyz; n = normalize(mat3(modelMatrix) * m); gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.); }";
  /** Windows of colored glass with the evening behind them, and what they throw on the floor. */
  const window_ = new ShaderMaterial({
    uniforms: { ...light, map: { value: stained } }, vertexShader: WORLD, side: DoubleSide,
    fragmentShader: `uniform sampler2D map; uniform float front, t; varying vec2 u; varying vec3 wp; void main() { ${ON} vec3 c = texture2D(map, u).rgb; c *= c; gl_FragColor = vec4(c * (.06 + on * (1.25 + .15 * sin(t * .5 + wp.z))), 1.); }`,
  });
  const thrown = new ShaderMaterial({
    uniforms: { ...light, map: { value: stained } }, vertexShader: WORLD, transparent: true, depthWrite: false, blending: AdditiveBlending,
    fragmentShader: `uniform sampler2D map; uniform float front, t; varying vec2 u; varying vec3 wp; void main() { ${ON} vec3 c = texture2D(map, u + vec2(sin(t * .2 + wp.z) * .004, 0.), 2.).rgb; c *= c; vec2 e = smoothstep(vec2(0.), vec2(.3), vec2(fract(u.x * .999), 1.)); gl_FragColor = vec4(c * on * .34, 1.); }`,
  });
  /** Glass with a flame in it: dark until the light comes. */
  const ember = new ShaderMaterial({
    uniforms: light, vertexShader: WORLD,
    fragmentShader: `uniform float front, t; uniform vec3 warm; uniform sampler2D stars; varying vec2 u; varying vec3 wp; varying vec3 n; void main() { ${ON} float s = texture2D(stars, u * vec2(3., 1.)).r; float f = abs(dot(n, normalize(cameraPosition - wp))); float own = sin(t * 2.3 + wp.x * 7. + wp.z * 3.) * .06; vec3 c = warm * (.5 + f * 1.5) * (.35 + s * 1.1) * (1. + own); gl_FragColor = vec4(c * (.05 + on * 1.25) + warm * .02, 1.); }`,
  });

  // ---- Single pieces.
  const lathe = (profile: readonly (readonly [number, number])[], around = 20) => new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), around);
  /** 1 high up to the capital. */
  const column = lathe([[0, 0], [0.19, 0], [0.19, 0.03], [0.14, 0.045], [0.15, 0.06], [0.115, 0.075], [0.1, 0.8], [0.115, 0.82], [0.1, 0.835], [0.13, 0.9], [0.2, 0.975], [0.21, 1], [0, 1]], 16);
  /** Hangs from 0; the brass and the glass of one lamp. */
  const lampBrass = lathe([[0, 0.02], [0.012, 0], [0.014, -0.12], [0.05, -0.15], [0.035, -0.19], [0.15, -0.3], [0.17, -0.33], [0.15, -0.35], [0.149, -0.35]], 8);
  const lampFoot = lathe([[0.1, -0.7], [0.115, -0.69], [0.115, -0.73], [0.06, -0.77], [0.075, -0.8], [0, -0.92]], 8);
  const lampGlass = lathe([[0.1, -0.7], [0.19, -0.56], [0.205, -0.47], [0.145, -0.35]], 8);
  for (const shape of [lampBrass, lampFoot, lampGlass]) shape.computeVertexNormals();
  const chain = new CylinderGeometry(0.006, 0.006, 1, 4, 1, true).translate(0, 0.5, 0);
  const lamp = (into: Many, x: number, y: number, z: number, size = 1, long = 3) => {
    const at = v(x, y, z);
    into.add(lampBrass, brass, at, undefined, size);
    into.add(lampFoot, brass, at, undefined, size);
    into.add(lampGlass, ember, at, undefined, size);
    into.add(chain, brass, at, undefined, v(1, long, 1));
  };
  /** A cell of the honeycomb vault: a pointed hollow that leans over the one below. */
  const cell = (() => {
    const [places, faces] = [[] as number[], [] as number[]];
    const [ACROSS, UP_] = [10, 6];
    for (const j of range(UP_ + 1)) for (const i of range(ACROSS + 1)) {
      const [u, k] = [(i / ACROSS) * 2 - 1, j / UP_];
      const w = 0.5 * Math.sqrt(1 - (1 - Math.min(1, k * 1.08)) ** 2.2);
      places.push(u * w, k - 0.1 * Math.abs(u), 0.42 * k ** 1.6 - Math.cos((u * Math.PI) / 2) * 0.34 * Math.sin(Math.min(1, k * 1.1) * Math.PI * 0.62) + 0.1);
    }
    for (const j of range(UP_)) for (const i of range(ACROSS)) {
      const q = j * (ACROSS + 1) + i;
      faces.push(q, q + 1, q + ACROSS + 1, q + 1, q + ACROSS + 2, q + ACROSS + 1);
    }
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(places, 3));
    shape.setAttribute("uv", new Float32BufferAttribute(range(places.length / 3).flatMap((i) => [places[i * 3] ?? 0, places[i * 3 + 1] ?? 0]), 2));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    return shape;
  })();
  const comb = shone(std(dust, { color: pale, roughness: 0.7, side: DoubleSide }), 0.7);
  /** Steps of stone on top of a wall. */
  const merlon = (() => {
    const shape = new Shape();
    for (const [i, [x, y]] of ([[-0.34, 0], [-0.34, 0.2], [-0.22, 0.2], [-0.22, 0.38], [-0.1, 0.38], [-0.1, 0.56], [0.1, 0.56], [0.1, 0.38], [0.22, 0.38], [0.22, 0.2], [0.34, 0.2], [0.34, 0]] as const).entries()) if (i) shape.lineTo(x, y); else shape.moveTo(x, y);
    shape.closePath();
    return thick(shape, 0.24);
  })();
  const cypress = (() => {
    const shape = new ConeGeometry(0.5, 1, 14, 26, true).translate(0, 0.5, 0);
    const at = shape.getAttribute("position");
    for (const i of range(at.count)) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      const a = Math.atan2(z, x);
      const r = 0.5 * Math.sin(Math.min(1, (1 - y) * 1.35 + 0.02) * Math.PI * 0.5) * (y < 0.06 ? 0.6 : 1) * (0.86 + 0.1 * Math.sin(a * 7 + Math.sin(y * 9) * 2) * Math.sin(y * 57) + 0.1 * Math.sin(a * 12 - y * 31) * Math.sin(y * 91));
      at.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
    }
    shape.computeVertexNormals();
    return shape;
  })();
  const needles = paint(256, 256, (c) => {
    c.fillStyle = "#4c6a52";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const [x, y, a] = [random() * 256, random() * 256, -Math.PI / 2 + (random() - 0.5) * 1.5];
      c.strokeStyle = `hsl(${135 + random() * 25},${20 + random() * 20}%,${18 + random() * 56}%)`;
      c.lineWidth = 1.5 + random() * 2.5;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
      c.stroke();
    }
  });
  needles.repeat.set(4, 6);
  const leaf = shone(std(needles, { color: color("#4d8a66").lerp(color(tones.tile), 0.12), roughness: 0.95 }), 0.3);

  /** A wall across the way, with its arch: stone, a field of star lines over it, a rim of gold, and steps on top. */
  const portal = (into: Many, z: number, { half = 7, tall = 7.4, w = 1.7, h = 4.4, kind = "keel" as Arch, top = true, field = drawn as Material } = {}) => {
    into.add(thick(wallWith(half, tall, w, h, kind), 0.7), stone, v(0, 0, z));
    for (const e of [-1, 1]) {
      // The field above the arch.
      const panel = wallWith(w + 0.72, h + 1.5, w + 0.2, h + 0.26, kind);
      into.add(new ShapeGeometry(panel, 12), field, v(0, 0, z + e * 0.36), e < 0 ? turnBack : undefined);
      into.add(thick(rimOf(w, h, 0.13, kind), 0.1), gold, v(0, 0, z + e * 0.37));
      into.add(thick(frame(w + 0.72, h + 1.5, 0.09), 0.08), gold, v(0, 0, z + e * 0.37));
      into.add(thick(frame(w + 1.06, h + 1.84, 0.05), 0.06), gold, v(0, 0, z + e * 0.37));
    }
    if (top) for (const i of range(Math.floor(half / 0.84) * 2 + 1)) into.add(merlon, stone, v((i - Math.floor(half / 0.84)) * 0.84, tall, z));
  };
  const turnBack = new Quaternion().setFromAxisAngle(v(0, 1, 0), Math.PI);
  const frame = (w: number, h: number, b: number) => {
    const shape = new Shape();
    for (const [i, [x, y]] of ([[-w - b, 0], [-w - b, h + b], [w + b, h + b], [w + b, 0], [w, 0], [w, h], [-w, h], [-w, 0]] as const).entries()) if (i) shape.lineTo(x, y); else shape.moveTo(x, y);
    shape.closePath();
    return shape;
  };
  /** A photo behind a pointed arch, in a frame of gold with a star at its foot. */
  const framed = (w: number, h: number, edge = 0.06) => {
    const group = new Group();
    const print = new MeshBasicMaterial({ color: 0x8d7a5c });
    const shape = openingOf(w / 2, h);
    const picture = new Mesh(filled(shape), print);
    picture.position.y = -h / 2;
    const rim = new Mesh(thick(rimOf(w / 2, h, edge), 0.08), gold);
    rim.position.y = -h / 2;
    const back = new Mesh(filled(openingOf(w / 2 + edge, h + edge * 1.5)), dark);
    back.position.set(0, -h / 2, -0.03);
    back.rotation.y = Math.PI;
    const bars = new Timber();
    bars.box(gold, w + edge * 4, edge, 0.1, 0, -h / 2 - edge / 2, 0);
    bars.box(gold, w + edge * 2.4, edge * 0.7, 0.13, 0, -h / 2 - edge * 1.3, 0);
    bars.into(group);
    group.add(picture, rim, back);
    return { group, print };
  };
  /** Gold rings of stars around something. */
  const halo = (inner: number, outer: number, turns = 24) => {
    const ring = new RingGeometry(inner, outer, 96, 1);
    const [at, uv] = [ring.getAttribute("position"), ring.getAttribute("uv")];
    for (const i of range(at.count)) {
      const r = Math.hypot(at.getX(i), at.getY(i));
      uv.setXY(i, ((i % 97) / 96) * turns, ((r - inner) / (outer - inner)) * Math.max(1, Math.round(((outer - inner) * turns) / (Math.PI * (inner + outer)))));
    }
    return new Mesh(ring, screenGold);
  };
  const screenGold = shone(std(LATTICE(eights, 1, 0.085), { color: color(tones.gold), alphaTest: 0.45, side: DoubleSide, roughness: 0.3, metalness: 0.8 }), 1.1);

  /** A soft light around every lamp, one cloud for the whole way. */
  const halos = (places: readonly { at: Vector3; size: number }[], height: IUniform<number>) => {
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(places.flatMap(({ at }) => at.toArray()), 3));
    shape.setAttribute("size", new BufferAttribute(Float32Array.from(places, ({ size }) => size), 1));
    const cloud = new Points(shape, new ShaderMaterial({
      uniforms: { ...light, high: height }, transparent: true, depthWrite: false, blending: AdditiveBlending,
      vertexShader: `attribute float size; uniform float high, front, t; varying float a; void main() { vec3 wp = (modelMatrix * vec4(position, 1.)).xyz; ${ON} vec4 m = viewMatrix * vec4(wp, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(size * high * 1.2 / -m.z, 2., high * .5); a = on * (.9 + .1 * sin(t * 2.1 + wp.x * 5. + wp.z * 3.)) * smoothstep(.5, 3., -m.z); }`,
      fragmentShader: "uniform vec3 warm; varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; float s = max(1. - d, 0.); gl_FragColor = vec4(warm * a * (pow(s, 2.5) * .3 + pow(s, 9.) * .7), 1.); }",
    }));
    cloud.frustumCulled = false;
    return cloud;
  };
  /** Water that leaps in a bow from the edge towards the middle; `k` is how far it has come. */
  const jets = (parent: Object3D, places: readonly { at: Vector3; turn: number; size: Vector3 }[], k: IUniform<number>) => {
    const [places_, faces, uvs] = [[] as number[], [] as number[], [] as number[]];
    const [LONG, ROUND] = [26, 5];
    for (const i of range(LONG + 1)) for (const j of range(ROUND + 1)) {
      const [u, a] = [i / LONG, (j / ROUND) * 6.2832];
      const r = 0.005 + u * 0.011;
      places_.push(u + Math.cos(a) * r * 0.4, 4 * u * (1 - u) * 1 + Math.cos(a) * r, Math.sin(a) * r);
      uvs.push(u, j / ROUND);
      if (i < LONG && j < ROUND) {
        const q = i * (ROUND + 1) + j;
        faces.push(q, q + 1, q + ROUND + 1, q + 1, q + ROUND + 2, q + ROUND + 1);
      }
    }
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(places_, 3));
    shape.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
    shape.setIndex(faces);
    const mesh = new InstancedMesh(shape, new ShaderMaterial({
      uniforms: { ...light, k }, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
      vertexShader: "varying vec2 u; varying vec3 wp; uniform float k; void main() { u = uv; vec3 p = position; p.y *= mix(.15, 1., k); vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: "uniform float t, k; uniform vec3 warm; varying vec2 u; varying vec3 wp; float h(float x) { return fract(sin(x * 127.1) * 43758.5); } void main() { float run = u.x * 22. - t * 11.; float own = h(floor(u.y * 5.) + 3.); float drop = .45 + .55 * smoothstep(.25, .75, sin(run + own * 6.28) * .5 + .5 - u.x * .25); float a = drop * smoothstep(k, k - .05, u.x) * (.22 + .36 * (1. - u.x)); gl_FragColor = vec4(mix(vec3(.5, .75, 1.1), warm, .45) * a, 1.); }",
    }), places.length);
    const matrix = new Matrix4();
    places.forEach(({ at, turn, size }, i) => mesh.setMatrixAt(i, matrix.compose(at, new Quaternion().setFromAxisAngle(v(0, 1, 0), turn), size)));
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  };
  /** Light that falls through holes in a roof, a long way down. */
  const shafts = (parent: Object3D, places: readonly { at: Vector3; long: number; r: number; lean: number }[], power: IUniform<number>) => {
    const mesh = new InstancedMesh(new CylinderGeometry(0.55, 1, 1, 8, 1, true).translate(0, -0.5, 0), new ShaderMaterial({
      uniforms: { ...light, much: power }, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
      vertexShader: "uniform float t; varying float d; varying float a; varying vec3 n; varying vec3 wp; void main() { vec4 w = instanceMatrix * vec4(position, 1.); w.x += sin(t * .17 + instanceMatrix[3].z) * .5 * -position.y; d = -position.y; a = .7 + .3 * sin(t * .6 + instanceMatrix[3].x * 5.); w = modelMatrix * w; wp = w.xyz; n = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: "uniform float much; uniform vec3 warm; varying float d, a; varying vec3 n, wp; void main() { float f = abs(dot(normalize(n), normalize(cameraPosition - wp))); gl_FragColor = vec4(mix(vec3(.6, .8, 1.), warm, .45) * much * a * pow(f, 2.2) * (1. - d) * (1. - d) * .5, 1.); }",
    }), places.length);
    const matrix = new Matrix4();
    places.forEach(({ at, long, r, lean }, i) => mesh.setMatrixAt(i, matrix.compose(at, new Quaternion().setFromAxisAngle(v(0, 0, 1), lean), v(r, long, r))));
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  };
  return { std, brass, light, shone, stone, shade, inlay, dark, gold, tiles, fine, lines, drawn, drawnEights, screen, pierced, window_, thrown, ember, comb, leaf, column, lamp, lampGlass, cell, merlon, cypress, portal, frame, framed, halo, halos, jets, shafts, tones, screenGold, LATTICE: () => LATTICE(eights, 1, 0.06) };
}
export type Craft = ReturnType<typeof craft>;

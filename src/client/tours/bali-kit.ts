import { BoxGeometry, BufferGeometry, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedMesh, type IUniform, LatheGeometry, type Material, Matrix4, Mesh, MeshBasicMaterial, type MeshStandardMaterial, type Object3D, PlaneGeometry, Quaternion, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, type Vector3 } from "three";
import { paint, random, range, Timber, UP, v } from "./kit";
import { tools } from "./tools";

/** T-140: what is built by hand on the mountain of the Bali theme: brick and carved stone, thatch in tiers, bamboo and palm leaf, lotus and frangipani. The climb (bali.ts) and the pop-ups (../popups/bali.ts) are made of the same things. */
export const TONES = { BRICK: "#a84a33", CLAY: "#8f3a2b", STONE: "#a89c86", GOLD: "#f6c445", GREEN: "#14503f", INK: "#2a1712", CREAM: "#fff3d8" } as const;

/** One shape many times over; `Timber` does the same for straight pieces. */
export class Many {
  private readonly kinds = new Map<BufferGeometry, Map<Material, Matrix4[]>>();
  add(shape: BufferGeometry, look: Material, at: Vector3, turn?: Quaternion, size: Vector3 | number = 1): void {
    const looks = this.kinds.get(shape) ?? new Map<Material, Matrix4[]>();
    const list = looks.get(look) ?? [];
    list.push(new Matrix4().compose(at, turn ?? new Quaternion(), typeof size === "number" ? v(size, size, size) : size));
    looks.set(look, list);
    this.kinds.set(shape, looks);
  }
  into(parent: Object3D): void {
    for (const [shape, looks] of this.kinds) for (const [look, list] of looks) {
      const mesh = new InstancedMesh(shape, look, list.length);
      list.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
}
export const turnY = (angle: number) => new Quaternion().setFromAxisAngle(UP, angle);

const speckle = (c: CanvasRenderingContext2D, count: number, dark: number, light: number) => {
  const { width, height } = c.canvas;
  for (let i = 0; i < count; i++) {
    c.fillStyle = random() > 0.5 ? `rgba(20,10,5,${random() * dark})` : `rgba(255,240,215,${random() * light})`;
    const size = 1 + random() * 5;
    c.fillRect(random() * width, random() * height, size, size * 0.7);
  }
};
const bricks = (isBump: boolean) => paint(512, 512, (c) => {
  c.fillStyle = isBump ? "#333" : "#6d2f20";
  c.fillRect(0, 0, 512, 512);
  for (const row of range(16)) for (const i of range(6)) {
    const tone = random();
    c.fillStyle = isBump ? "#ddd" : `hsl(${10 + tone * 9},${48 + tone * 10}%,${34 + random() * 12}%)`;
    c.fillRect(i * 102.4 + (row % 2) * 51.2 - 51.2, row * 32, 99.5, 29.5);
  }
  if (!isBump) speckle(c, 2600, 0.3, 0.16);
});
/** Paras, the soft grey stone that temples are carved from. */
const paras = () => paint(512, 512, (c) => {
  c.fillStyle = "#93969a";
  c.fillRect(0, 0, 512, 512);
  speckle(c, 5200, 0.22, 0.2);
  for (let i = 0; i < 46; i++) {
    const [x, y, r] = [random() * 512, random() * 512, 12 + random() * 46];
    const moss = c.createRadialGradient(x, y, 0, x, y, r);
    moss.addColorStop(0, "rgba(74,92,58,.26)");
    moss.addColorStop(1, "rgba(74,88,48,0)");
    c.fillStyle = moss;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
});

type Relief = { ground: string; leaf: string; light: string; eye: string };
/** Patra punggel: plumes of flame-shaped leaves that curl around an eye; one tile goes on into the next. */
export const patra = (look: Relief) => (c: CanvasRenderingContext2D) => {
  const { width: W, height: H } = c.canvas;
  c.fillStyle = look.ground;
  c.fillRect(0, 0, W, H);
  const lobe = (x: number, y: number, angle: number, long: number, tone: string) => {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(0, -long * 0.2);
    c.bezierCurveTo(long * 0.45, -long * 0.42, long * 0.8, -long * 0.16, long, long * 0.3);
    c.bezierCurveTo(long * 0.66, long * 0.1, long * 0.4, long * 0.3, 0, long * 0.2);
    c.fill();
    c.restore();
  };
  const plume = (cx: number, cy: number, size: number, way: 1 | -1, shift: number) => {
    c.save();
    c.translate(cx + shift, cy);
    c.scale(1, way);
    for (const [part, tone] of [[1, look.leaf], [0.66, look.light]] as const)
      for (let k = 0; k < 9; k++) {
        const a = -2.5 + k * 0.5;
        const r = size * (0.5 - k * 0.022);
        lobe(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, a + 0.35, size * (0.66 - k * 0.035) * part, tone);
      }
    c.lineCap = "round";
    for (const [wide, tone] of [[0.17, look.leaf], [0.08, look.light]] as const) {
      c.strokeStyle = tone;
      c.lineWidth = size * wide;
      c.beginPath();
      c.arc(0, 0, size * 0.26, -2.6, 2.1);
      c.stroke();
    }
    c.fillStyle = look.eye;
    c.beginPath();
    c.arc(0, 0, size * 0.12, 0, 7);
    c.fill();
    c.restore();
  };
  const COUNT = 4;
  for (const shift of [-W, 0, W]) for (const i of range(COUNT)) plume(((i + 0.5) * W) / COUNT, H * (i % 2 ? 0.57 : 0.43), H * 0.52, i % 2 ? -1 : 1, shift);
  c.fillStyle = look.light;
  for (const y of [0, H - H * 0.045]) c.fillRect(0, y, W, H * 0.045);
};
/** Prada: gold leaf on cloth, flowers of eight petals in a net of smaller ones. */
export const prada = (ground: string, gold: string, pale: string, across = 5, isQuiet = false) => (c: CanvasRenderingContext2D) => {
  const { width: W, height: H } = c.canvas;
  const cell = W / across;
  c.fillStyle = ground;
  c.fillRect(0, 0, W, H);
  const flower = (x: number, y: number, r: number) => {
    for (const [count, long, wide, tone] of [[8, 1, 0.24, gold], [8, 0.62, 0.12, ground], [8, 0.5, 0.1, pale]] as const)
      for (let k = 0; k < count; k++) {
        c.save();
        c.translate(x, y);
        c.rotate((k / count) * Math.PI * 2);
        c.fillStyle = tone;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(r * wide * 2, -r * long * 0.6, 0, -r * long);
        c.quadraticCurveTo(-r * wide * 2, -r * long * 0.6, 0, 0);
        c.fill();
        c.restore();
      }
    c.fillStyle = gold;
    c.beginPath();
    c.arc(x, y, r * 0.16, 0, 7);
    c.fill();
  };
  for (let y = 0; y < H / cell + 1; y++) for (let x = 0; x < across + 1; x++) {
    // Its middle stays plain, for words.
    if (isQuiet && x > 0 && x < across - 1 && y > 0 && y < H / cell - 1) continue;
    flower((x + 0.5) * cell, (y + 0.5) * cell, cell * 0.36);
    flower(x * cell, y * cell, cell * 0.17);
  }
};
/** The black and white check of the cloth around guardian stones. */
const checks = () => paint(256, 256, (c) => {
  for (const y of range(8)) for (const x of range(8)) {
    c.fillStyle = (x + y) % 2 ? (x % 2 ? "#77716b" : "#15110f") : "#f3eee4";
    c.fillRect(x * 32, y * 32, 32, 32);
  }
});
/** Fibers of the sugar palm, or dry grass: both hang down in layers. */
const thatch = (base: string, light: string) => paint(512, 256, (c) => {
  c.fillStyle = base;
  c.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 1900; i++) {
    c.strokeStyle = random() > 0.5 ? `rgba(8,4,2,${random() * 0.5})` : light;
    c.globalAlpha = random() * 0.5 + 0.1;
    c.lineWidth = 0.6 + random() * 1.7;
    const [x, y] = [random() * 512, random() * 256];
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + random() * 8 - 4, y + 30 + random() * 50);
    c.stroke();
  }
});

/** A frangipani: five petals that turn into each other, yellow at the heart. */
export function frangipani(): BufferGeometry {
  const [places, tones, faces] = [[] as number[], [] as number[], [] as number[]];
  const [heart, rim] = [new Color("#f7b21a"), new Color("#fffaf0")];
  for (const k of range(5)) {
    const a = (k / 5) * Math.PI * 2;
    const base = places.length / 3;
    for (const [out, side, lift, tone] of [[0, 0, 0, 0], [0.45, -0.24, 0.1, 0.55], [0.5, 0.24, 0.2, 0.55], [0.86, -0.25, 0.2, 1], [0.94, 0.16, 0.26, 1], [1.05, -0.08, 0.2, 1]] as const) {
      places.push(Math.cos(a) * out - Math.sin(a) * side, lift, Math.sin(a) * out + Math.cos(a) * side);
      tones.push(...heart.clone().lerp(rim, tone).toArray());
    }
    faces.push(...[0, 1, 2, 1, 3, 2, 3, 4, 2, 3, 5, 4].map((i) => base + i));
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(places, 3));
  shape.setAttribute("color", new Float32BufferAttribute(tones, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}
/** A flame of carved stone that stands on every corner; its foot is at 0, it is 1 high. */
const flameShape = () => {
  const s = new Shape();
  s.moveTo(-0.3, 0);
  s.bezierCurveTo(-0.52, 0.22, -0.34, 0.42, -0.42, 0.62);
  s.bezierCurveTo(-0.28, 0.5, -0.2, 0.56, -0.16, 0.7);
  s.bezierCurveTo(-0.1, 0.84, 0.06, 0.94, 0.2, 1);
  s.bezierCurveTo(0.12, 0.84, 0.22, 0.72, 0.28, 0.6);
  s.bezierCurveTo(0.34, 0.66, 0.42, 0.68, 0.48, 0.64);
  s.bezierCurveTo(0.36, 0.5, 0.52, 0.2, 0.3, 0);
  return s;
};

export type Flower = { at: Vector3; size: number; tone?: string };
/** Lotus flowers. `bloom` opens all of them: 0 is a bud, 1 is open. */
function lotusesOf(std: ReturnType<typeof tools>["std"], flowers: readonly Flower[], bloom: IUniform<number>, rings: readonly (readonly [count: number, size: number, lean: number])[]): Group {
  const petal = new PlaneGeometry(0.62, 1, 4, 7);
  const points = petal.getAttribute("position");
  const tint: number[] = [];
  for (const p of range(points.count)) {
    const [x, u] = [points.getX(p) / 0.31, points.getY(p) + 0.5];
    const wide = Math.sin(Math.min(1, u * 0.94 + 0.1) * Math.PI) ** 0.75 * (1 - u ** 7);
    points.setXYZ(p, x * 0.3 * wide, u, x * x * 0.1 * wide - Math.sin(u * 2.6) * 0.13);
    tint.push(...new Color("#fff2dc").lerp(new Color("#ffffff"), u).toArray());
  }
  petal.setAttribute("color", new Float32BufferAttribute(tint, 3));
  petal.computeVertexNormals();
  const list = flowers.flatMap((flower) => rings.flatMap(([count, size, ring], r) => range(count).map((i) => ({ flower, size, ring, a: (i / count + r * 0.07) * Math.PI * 2 }))));
  const look = std(null, { vertexColors: true, side: DoubleSide, roughness: 0.55, emissive: 0x8a3a52, emissiveIntensity: 0.4 });
  look.onBeforeCompile = (shader) => {
    shader.uniforms.bloom = bloom;
    const lean = "float lean = mix(.1 + ring * .12, .22 + ring * 1.18, bloom); float lc = cos(lean), ls = sin(lean);";
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float ring; uniform float bloom;")
      .replace("#include <beginnormal_vertex>", `${lean} vec3 objectNormal = vec3(normal.x, normal.y * lc - normal.z * ls, normal.y * ls + normal.z * lc);`)
      .replace("#include <begin_vertex>", "vec3 transformed = vec3(position.x, position.y * lc - position.z * ls, position.y * ls + position.z * lc + .06 * ring);");
  };
  look.customProgramCacheKey = () => "lotus";
  const mesh = new InstancedMesh(petal, look, list.length);
  petal.setAttribute("ring", new InstancedBufferAttribute(Float32Array.from(list, ({ ring }) => ring), 1));
  const [matrix, color] = [new Matrix4(), new Color()];
  list.forEach(({ flower, size, a, ring }, i) => {
    const s = flower.size * size;
    mesh.setMatrixAt(i, matrix.compose(flower.at, turnY(a), v(s, s, s)));
    mesh.setColorAt(i, color.set(flower.tone ?? "#f08fae").lerp(new Color("#ffffff"), (1 - ring) * 0.35));
  });
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  const hearts = new InstancedMesh(new CylinderGeometry(0.16, 0.07, 0.2, 14), std(null, { color: 0xf2b632, roughness: 0.6, emissive: 0x7a4a00, emissiveIntensity: 0.5 }), flowers.length);
  flowers.forEach(({ at, size }, i) => hearts.setMatrixAt(i, matrix.compose(at.clone().add(v(0, 0.12 * size, 0)), new Quaternion(), v(size, size, size))));
  hearts.frustumCulled = false;
  const group = new Group();
  group.add(mesh, hearts);
  return group;
}

export function craft(time: IUniform<number>) {
  const kit = tools(time);
  const { std, wood, brass, sheet, turned, folds, inWind, sameSize } = kit;
  /** As `sameSize`, in both directions. */
  const tiled = (look: MeshStandardMaterial, across: number, down: number) => {
    const copy = sameSize(look, across);
    for (const map of [copy.map, copy.bumpMap]) if (map) map.repeat.y = down;
    return copy;
  };
  const deep = new Color(TONES.GOLD).lerp(new Color(0x8a4204), 0.5);
  const gold = std(null, { color: deep, roughness: 0.42, metalness: 0.65 });
  const goldCloth = std(null, { color: deep, roughness: 0.5, metalness: 0.4, side: DoubleSide });
  const whiteCloth = std(null, { color: 0xf4ead6, roughness: 0.85, side: DoubleSide });
  const red = std(null, { color: 0x8e1f1b, roughness: 0.6 });
  const redCloth = std(null, { color: 0x8e1f1b, roughness: 0.85, side: DoubleSide });
  const dark = std(null, { color: 0x1d120e, roughness: 0.9 });
  const teak = std(wood, { color: new Color(2, 1.5, 1.1) });
  const bamboo = std(null, { color: 0xc9ab5a, roughness: 0.55 });
  /** Stones and bricks keep their size, however long the wall is: `tile` is how many meters one picture covers. */
  const bySize = (look: MeshStandardMaterial, tile: number) => {
    look.onBeforeCompile = (shader) => {
      shader.uniforms.tile = { value: tile };
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float tile;").replace("#include <uv_vertex>", `#include <uv_vertex>
        #if defined(USE_INSTANCING) && defined(USE_MAP)
        { vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vec3 q = position * s + instanceMatrix[3].xyz; vec3 n = abs(normal);
          vec2 own = n.y > .7 ? q.xz : n.x > n.z ? q.zy : q.xy; vMapUv = own / tile;
          #ifdef USE_BUMPMAP
          vBumpMapUv = vMapUv;
          #endif
        }
        #endif`);
    };
    look.customProgramCacheKey = () => "by-size";
    return look;
  };
  const brick = bySize(std(bricks(false), { bumpMap: bricks(true), bumpScale: 2, roughness: 0.92 }), 1.3);
  const stone = bySize(std(paras(), { roughness: 0.95, color: new Color(0.86, 0.88, 0.92) }), 1.7);
  const pale = bySize(std(paras(), { roughness: 0.95, color: new Color(1.22, 1.22, 1.2) }), 1.7);
  const reliefOf = (look: Relief, metalness: number) => std(paint(1024, 512, patra(look)), { bumpMap: paint(1024, 512, patra({ ground: "#000", leaf: "#999", light: "#fff", eye: "#ccc" })), bumpScale: 6, roughness: 0.62, metalness });
  const carvedStone = reliefOf({ ground: "#5e4a3a", leaf: "#a5967c", light: "#d2c4a4", eye: "#b9a988" }, 0);
  const carvedGold = reliefOf({ ground: "#6b1712", leaf: "#c98a24", light: "#ffd877", eye: "#fff0c0" }, 0.35);
  const carvedGreen = reliefOf({ ground: "#0f4033", leaf: "#c98a24", light: "#ffd877", eye: "#c4302b" }, 0.3);
  const poleng = std(checks(), { roughness: 0.9, side: DoubleSide });
  const pradaOf = (ground: string, across = 5, isQuiet = false, tall = 1) => {
    const metal = paint(1024, Math.round(1024 * tall), prada("rgb(0,225,0)", "rgb(0,90,190)", "rgb(0,80,150)", across, isQuiet));
    metal.colorSpace = "";
    return std(paint(1024, Math.round(1024 * tall), prada(ground, TONES.GOLD, "#fff0c2", across, isQuiet)), { roughnessMap: metal, metalnessMap: metal, roughness: 1, metalness: 1, side: DoubleSide });
  };
  const [pradaGreen, pradaRed, pradaPlum] = [TONES.GREEN, "#8a1c22", "#46184a"].map((tone) => pradaOf(tone)) as [MeshStandardMaterial, MeshStandardMaterial, MeshStandardMaterial];
  const ijuk = std(thatch("#33281f", "rgba(170,140,110,.5)"), { roughness: 1, side: DoubleSide });
  const grass = std(thatch("#8f7440", "rgba(240,210,140,.6)"), { roughness: 1, side: DoubleSide });
  const palmLeaf = std(null, { color: 0xe6cc74, roughness: 0.7, side: DoubleSide });
  const petal = std(null, { vertexColors: true, side: DoubleSide, roughness: 0.6, emissive: 0xfff0d8, emissiveIntensity: 0.12 });
  const flower = frangipani();

  const flame = new ExtrudeGeometry(flameShape(), { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 5 });
  flame.translate(0, 0, -0.08);

  /**
   * A tower of brick and stone in steps, one on the other. `side` 0 stands in the middle of `x`; 1 or -1 has one face that
   * is cut straight from top to bottom at `x`, as the two halves of a split gate have.
   */
  const tower = (parts: Timber, many: Many, { x, y, z, w, d, body, steps, side = 0, shrink = 0.77 }: { x: number; y: number; z: number; w: number; d: number; body: number; steps: number; side?: number; shrink?: number }) => {
    const block = (look: Material, wide: number, h: number, deep_: number, base: number) => parts.box(look, wide, h, deep_, x + (side * wide) / 2, base + h / 2, z);
    const corners = (wide: number, deep_: number, base: number, size: number) => {
      const xs = side ? [side * wide] : [-wide / 2, wide / 2];
      for (const cx of xs) for (const e of [-1, 1]) {
        const out = Math.sign(cx);
        const at = v(x + cx - out * size * 0.34, base - 0.02, z + e * (deep_ / 2 - size * 0.14));
        many.add(flame, pale, at, turnY(out > 0 ? 0 : Math.PI), v(size, size * 1.15, size));
        many.add(flame, pale, v(x + cx - out * size * 0.1, base - 0.02, z + e * deep_ * 0.2), turnY((out * Math.PI) / 2), v(size * 0.8, size * 0.95, size * 0.8));
      }
      if (side) many.add(flame, pale, v(x + side * size * 0.45, base - 0.02, z + deep_ / 2 - size * 0.12), turnY(side > 0 ? 0 : Math.PI), v(size * 0.7, size * 0.8, size * 0.7));
      many.add(flame, pale, v(x + (side * wide) / 2, base - 0.02, z + deep_ / 2 - size * 0.1), turnY(side < 0 ? Math.PI : 0), v(size * 0.85, size * 0.9, size * 0.7));
    };
    let [top, wide, thick] = [y, w, d];
    block(stone, w * 1.16, 0.26, d * 1.2, top);
    block(pale, w * 1.1, 0.14, d * 1.13, top + 0.26);
    block(brick, w * 1.03, 0.5, d * 1.05, top + 0.4);
    block(pale, w * 1.1, 0.1, d * 1.13, top + 0.9);
    top += 1;
    for (const step of range(steps + 1)) {
      const h = step ? body * 0.34 * shrink ** (step - 1) : body;
      block(brick, wide, h, thick, top);
      if (!step) {
        block(pale, wide * 1.04, 0.12, thick * 1.06, top + h * 0.32);
        block(pale, wide * 1.04, 0.1, thick * 1.06, top + h * 0.78);
      }
      const size = (step ? 0.6 : 0.72) * shrink ** (step * 0.8) * (w / 2);
      const lip = 0.12 * shrink ** (step * 0.6) * Math.max(0.7, w / 2);
      [1.05, 1.13, 1.22, 1.1].forEach((over, i) => block(i % 2 ? stone : pale, wide * over, lip, thick * (over + 0.04), top + h + i * lip));
      top += h + lip * 4;
      corners(wide * 1.2, thick * 1.22, top - lip, size);
      wide *= shrink;
      thick *= shrink;
    }
    block(pale, wide * 0.8, 0.16, thick * 0.8, top);
    many.add(flame, pale, v(x + side * wide * 0.34, top + 0.1, z), turnY(side < 0 ? Math.PI : 0), v(wide * 0.9, wide * 1.5, wide * 0.9));
    return top;
  };
  /** Candi bentar: one mountain, split in two. Each half is a group of its own, to be moved aside. */
  const splitGate = (size = 1) => {
    const halves = [-1, 1].map((side) => {
      const [half, parts, many] = [new Group(), new Timber(), new Many()];
      tower(parts, many, { x: 0, y: 0, z: 0, w: 2.15, d: 1.55, body: 2.5, steps: 5, side });
      tower(parts, many, { x: side * 2.05, y: 0, z: 0, w: 1.25, d: 1.2, body: 1.5, steps: 2, side });
      parts.into(half);
      many.into(half);
      // Carving on the front of each half, and gold where it is split.
      sheet(half, sameSize(carvedStone, 0.75), 1.5, 0.95, side * 1.1, 2.3, 0.79);
      sheet(half, sameSize(carvedStone, 0.55), 0.8, 0.5, side * 2.7, 1.9, 0.62);
      const cut = sheet(half, sameSize(carvedStone, 0.6), 1.4, 2.2, side * -0.012, 2.35, 0, (-side * Math.PI) / 2);
      cut.castShadow = false;
      half.scale.setScalar(size);
      return half;
    });
    return halves as [Group, Group];
  };
  /** Kori agung: a gate with a roof and golden doors. */
  const roofedGate = (size = 1) => {
    const [group, parts, many] = [new Group(), new Timber(), new Many()];
    for (const side of [-1, 1]) tower(parts, many, { x: side * 0.95, y: 0, z: 0, w: 1.5, d: 1.5, body: 2.6, steps: 2, side });
    parts.box(pale, 2.3, 0.24, 1.5, 0, 3.72, 0);
    parts.box(stone, 2.6, 0.18, 1.7, 0, 3.93, 0);
    tower(parts, many, { x: 0, y: 3.5, z: 0, w: 2.1, d: 1.35, body: 0.9, steps: 4 });
    parts.into(group);
    many.into(group);
    sheet(group, sameSize(carvedGold, 0.9), 1.9, 0.62, 0, 4.3, 0.84);
    const leaves = [-1, 1].map((side) => {
      const leaf = new Group();
      leaf.position.set(side * 0.94, 0.2, 0.25);
      const board = new Mesh(new BoxGeometry(0.93, 3.4, 0.08), red);
      board.position.set(-side * 0.465, 1.72, 0);
      board.castShadow = true;
      for (const face of [-1, 1]) {
        const inlay = new Mesh(new PlaneGeometry(0.8, 3.2), tiled(carvedGold, 0.5, 4));
        inlay.position.set(-side * 0.465, 1.72, face * 0.045);
        inlay.rotation.y = face > 0 ? 0 : Math.PI;
        leaf.add(inlay);
      }
      leaf.add(board);
      group.add(leaf);
      return leaf;
    });
    group.scale.setScalar(size);
    return { group, leaves };
  };
  /** Meru: always an odd number of thatched roofs, one over the other. */
  const roofShape = new CylinderGeometry(0.34, 1, 0.62, 4, 3, true);
  {
    roofShape.rotateY(Math.PI / 4);
    const points = roofShape.getAttribute("position");
    for (const p of range(points.count)) {
      const u = points.getY(p) / 0.62 + 0.5;
      const pull = 1 - 0.16 * Math.sin(u * Math.PI);
      points.setX(p, points.getX(p) * pull);
      points.setZ(p, points.getZ(p) * pull);
    }
    roofShape.computeVertexNormals();
  }
  const lid = new CylinderGeometry(1, 0.94, 0.09, 4);
  lid.rotateY(Math.PI / 4);
  const meru = (roofs: number, tall = 1) => {
    const [group, parts, many] = [new Group(), new Timber(), new Many()];
    parts.box(stone, 3, 0.4, 3, 0, 0.2, 0);
    parts.box(brick, 2.6, 0.7, 2.6, 0, 0.75, 0);
    parts.box(pale, 2.8, 0.14, 2.8, 0, 1.15, 0);
    parts.box(red, 1.7, 1.5, 1.7, 0, 1.95, 0);
    for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) parts.box(gold, 0.14, 1.6, 0.14, x, 2, z);
    parts.box(gold, 2.2, 0.1, 2.2, 0, 2.75, 0);
    for (const e of [-1, 1]) sheet(group, sameSize(carvedGold, 0.6), 1.5, 1.3, 0, 1.95, e * 0.86, e > 0 ? 0 : Math.PI);
    let y = 2.85;
    for (const i of range(roofs)) {
      const wide = 2.25 * (1 - (i / (roofs + 2)) * 0.9);
      many.add(roofShape, ijuk, v(0, y + 0.31 * tall, 0), undefined, v(wide, tall, wide));
      many.add(lid, dark, v(0, y, 0), undefined, v(wide * 1.01, 1, wide * 1.01));
      y += 0.62 * tall;
      if (i < roofs - 1) {
        parts.box(red, wide * 0.5, 0.3 * tall, wide * 0.5, 0, y + 0.1 * tall, 0);
        parts.box(gold, wide * 0.56, 0.05, wide * 0.56, 0, y + 0.2 * tall, 0);
        y += 0.26 * tall;
      }
    }
    parts.into(group);
    many.into(group);
    turned(group, brass, [[0.16, 0], [0.2, 0.08], [0.07, 0.16], [0.12, 0.28], [0.03, 0.4], [0.02, 0.7], [0, 0.8]], 0, y - 0.02, 0);
    return group;
  };
  /** A ceremonial umbrella: flat and wide, with a long fringe. */
  const fringeOf = (tone: string) => {
    const map = paint(512, 64, (c) => {
      c.clearRect(0, 0, 512, 64);
      c.fillStyle = TONES.GOLD;
      c.fillRect(0, 0, 512, 12);
      for (const i of range(64)) {
        c.fillStyle = i % 2 ? tone : TONES.GOLD;
        c.fillRect(i * 8 + 1, 10, 6, 38 + (i % 2) * 14);
      }
    });
    map.repeat.set(3, 1);
    return std(map, { alphaTest: 0.5, side: DoubleSide, roughness: 0.8 });
  };
  const fringes = { white: fringeOf("#fff6e2"), gold: fringeOf("#c4302b") };
  const tedung = (size: number, tone: keyof typeof fringes = "gold") => {
    const group = new Group();
    const top = new Mesh(new LatheGeometry([[0.02, 0.4], [0.2, 0.34], [0.6, 0.2], [1, 0]].map(([r = 0, y = 0]) => new Vector2(r, y)), 32), tone === "gold" ? goldCloth : whiteCloth);
    top.castShadow = true;
    const fringe = new Mesh(new CylinderGeometry(1, 1.03, 0.34, 32, 1, true), fringes[tone]);
    fringe.position.y = -0.16;
    const inner = new Mesh(new CylinderGeometry(0.7, 0.72, 0.18, 32, 1, true), redCloth);
    inner.position.y = 0.02;
    group.add(top, fringe, inner);
    turned(group, brass, [[0, 0.36], [0.08, 0.38], [0.04, 0.46], [0.07, 0.54], [0, 0.74]], 0, 0, 0);
    group.scale.setScalar(size);
    return group;
  };
  const tedungOn = (parent: Object3D, size: number, tall: number, x: number, z: number, tone: keyof typeof fringes = "gold", y = 0) => {
    const over = tedung(size, tone);
    over.position.set(x, y + tall, z);
    const pole = new Mesh(new CylinderGeometry(0.022, 0.028, tall, 8), redCloth);
    pole.position.set(x, y + tall / 2, z);
    parent.add(over, pole);
    return over;
  };
  /** A guardian stone in its checked cloth. */
  const guardian = (size = 1) => {
    const [group, parts, many] = [new Group(), new Timber(), new Many()];
    parts.box(stone, 1, 0.3, 1, 0, 0.15, 0);
    parts.box(pale, 0.86, 0.1, 0.86, 0, 0.34, 0);
    parts.box(stone, 0.6, 1, 0.6, 0, 0.88, 0);
    for (const [w, y] of [[0.72, 1.4], [0.9, 1.5], [1, 1.6], [0.8, 1.7]] as const) parts.box(w === 0.9 ? stone : pale, w, 0.1, w, 0, y, 0);
    parts.box(stone, 0.5, 0.42, 0.5, 0, 1.95, 0);
    for (const [w, y] of [[0.7, 2.2], [0.82, 2.29], [0.5, 2.38]] as const) parts.box(pale, w, 0.09, w, 0, y, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) many.add(flame, pale, v(x * 0.34, 1.72, z * 0.36), turnY(x > 0 ? 0 : Math.PI), 0.34);
    many.add(flame, pale, v(0, 2.4, 0), undefined, 0.5);
    parts.into(group);
    many.into(group);
    const skirt = new Mesh(new CylinderGeometry(0.46, 0.52, 0.66, 4, 1, true), poleng);
    skirt.rotation.y = Math.PI / 4;
    skirt.position.y = 0.84;
    const sash = new Mesh(new CylinderGeometry(0.475, 0.485, 0.1, 4, 1, true), goldCloth);
    sash.rotation.y = Math.PI / 4;
    sash.position.y = 1.1;
    group.add(skirt, sash);
    group.scale.setScalar(size);
    return group;
  };

  // ---- Penjor: bamboo that bends under its own ornament, as the tail of a dragon does.
  const bend = new CatmullRomCurve3([v(0, 0, 0), v(0.02, 3, 0), v(0.16, 5.6, 0), v(0.75, 7.6, 0), v(1.75, 8.5, 0), v(2.65, 8.2, 0), v(3.05, 7.3, 0)]);
  const stem = new TubeGeometry(bend, 48, 0.055, 7);
  const strip = new PlaneGeometry(0.1, 1, 1, 6);
  {
    const points = strip.getAttribute("position");
    for (const p of range(points.count)) {
      const u = 0.5 - points.getY(p);
      points.setXYZ(p, points.getX(p) * (1 - u * 0.75), -u * 0.95, Math.sin(u * 1.5) * 0.42);
    }
    strip.computeVertexNormals();
  }
  const fan = new ShapeGeometry((() => {
    const s = new Shape();
    s.moveTo(0, 0);
    for (const i of range(9)) {
      const a = -2.6 + (i / 8) * 2.06;
      s.lineTo(Math.cos(a) * 0.5, Math.sin(a) * 0.5);
      s.lineTo(Math.cos(a + 0.13) * 0.24, Math.sin(a + 0.13) * 0.24);
    }
    s.lineTo(0, 0);
    return s;
  })());
  const windy = inWind(std(null, { color: 0xe6cc74, roughness: 0.7, side: DoubleSide }), "vec3 o = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; transformed.z += sin(uTime * 2. + o.y * 2. + o.z * 3.) * .16 * position.y; transformed.x += sin(uTime * 1.4 + o.x * 4. + o.z) * .1 * position.y;");
  const penjors = (parent: Object3D, places: readonly { at: Vector3; turn: number; size?: number }[]) => {
    const many = new Many();
    const tips: Group[] = [];
    for (const { at, turn, size = 1 } of places) {
      const around = turnY(turn);
      const put = (local: Vector3) => local.multiplyScalar(size).applyQuaternion(around).add(at);
      many.add(stem, bamboo, at, around, size);
      for (const i of range(34)) {
        const u = 0.3 + (i / 34) * 0.68;
        const spot = bend.getPoint(u);
        const own = around.clone().multiply(turnY(i * 2.4));
        many.add(strip, windy, put(spot), own, v(size * 1.1, size * (1 - u * 0.45), size));
        if (i % 3 === 0) many.add(fan, i % 2 ? goldCloth : palmLeaf, put(spot.clone().add(v(0, 0.05, 0.07))), own, size * 1.1);
      }
      for (const [y, look] of [[1.1, whiteCloth], [1.7, goldCloth], [2.3, whiteCloth]] as const) {
        const wrap = new Mesh(new CylinderGeometry(0.1, 0.12, 0.5, 10, 1, true), look);
        wrap.position.copy(put(v(0.01, y, 0)));
        wrap.scale.setScalar(size);
        parent.add(wrap);
      }
      // What hangs from the tip.
      const tip = new Group();
      tip.position.copy(put(bend.getPoint(1)));
      tip.rotation.y = turn;
      tip.scale.setScalar(size);
      const cord = new Timber();
      cord.box(brass, 0.014, 1.5, 0.014, 0, -0.7, 0);
      cord.into(tip);
      for (const [y, s] of [[-0.35, 0.75], [-0.8, 1], [-1.35, 1.3]] as const) for (const k of range(4)) {
        const leaf = new Mesh(fan, k % 2 ? palmLeaf : goldCloth);
        leaf.position.y = y;
        leaf.rotation.y = (k * Math.PI) / 4;
        leaf.scale.setScalar(s * 0.8);
        tip.add(leaf);
      }
      const ring = new Mesh(new TorusGeometry(0.14, 0.03, 6, 18), redCloth);
      ring.position.y = -0.55;
      ring.rotation.x = Math.PI / 2;
      tip.add(ring);
      parent.add(tip);
      tips.push(tip);
    }
    many.into(parent);
    return (t: number) => tips.forEach((tip, i) => {
      tip.rotation.z = Math.sin(t * 1.3 + i * 1.7) * 0.13;
      tip.rotation.x = Math.sin(t * 0.9 + i * 2.3) * 0.1;
    });
  };
  /** Gebogan: fruit and flowers in a tower on a golden foot. */
  const gebogan = (size = 1) => {
    const group = new Group();
    turned(group, brass, [[0, 0], [0.3, 0], [0.32, 0.04], [0.12, 0.12], [0.1, 0.3], [0.34, 0.42], [0.36, 0.46], [0, 0.46]], 0, 0, 0);
    const TONES_ = [0xc8281f, 0xf0a52a, 0x7c9c2c, 0xe36a2a, 0xf4cf4a];
    const list = range(9).flatMap((row) => {
      const r = 0.3 * (1 - row * 0.085);
      const count = Math.max(4, Math.round(r * 34));
      return range(count).map((i) => ({ a: (i / count) * Math.PI * 2 + row * 0.3, r, y: 0.53 + row * 0.13, tone: TONES_[row % 5] ?? 0xc8281f }));
    });
    const fruit = new InstancedMesh(new SphereGeometry(0.078, 10, 8), std(null, { roughness: 0.4 }), list.length);
    const [matrix, tint] = [new Matrix4(), new Color()];
    list.forEach(({ a, r, y, tone }, i) => {
      fruit.setMatrixAt(i, matrix.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r));
      fruit.setColorAt(i, tint.set(tone));
    });
    fruit.castShadow = true;
    const many = new Many();
    for (const i of range(9)) many.add(strip, palmLeaf, v(0, 2, 0), turnY((i / 9) * 6.28).multiply(new Quaternion().setFromAxisAngle(v(1, 0, 0), -2.1)), v(1.2, 0.55, 0.6));
    for (const i of range(14)) many.add(flower, petal, v(Math.cos(i * 2.4) * (0.17 - i * 0.008), 1.66 + i * 0.026, Math.sin(i * 2.4) * (0.17 - i * 0.008)), turnY(i), 0.085);
    many.into(group);
    group.add(fruit);
    group.scale.setScalar(size);
    return group;
  };
  /** An offering: a small tray of palm leaf with flowers in four colors. */
  const trayShape = new CylinderGeometry(0.17, 0.13, 0.05, 4);
  const canangs = (parent: Object3D, places: readonly Vector3[], size = 1) => {
    const many = new Many();
    for (const at of places) {
      many.add(trayShape, palmLeaf, at, turnY(at.x * 3 + at.z), size);
      [[0.06, 0.05], [-0.06, 0.05], [0, -0.07]].forEach(([x = 0, z = 0], i) => many.add(flower, petal, at.clone().add(v(x * size, 0.04 * size, z * size)), turnY(i + at.x), 0.06 * size));
    }
    many.into(parent);
  };
  const pads = (parent: Object3D, places: readonly Vector3[], sizes: readonly number[]) => {
    const pad = new CircleGeometry(1, 28, 0.16, Math.PI * 2 - 0.32);
    pad.rotateX(-Math.PI / 2);
    const mesh = new InstancedMesh(pad, std(paint(256, 256, (c) => {
      c.fillStyle = "#3f7c42";
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = "rgba(200,225,140,.55)";
      c.lineWidth = 3;
      for (const i of range(16)) {
        c.beginPath();
        c.moveTo(128, 128);
        c.lineTo(128 + Math.cos(i * 0.3927) * 128, 128 + Math.sin(i * 0.3927) * 128);
        c.stroke();
      }
    }), { roughness: 0.45, side: DoubleSide }), places.length);
    const [matrix, tint] = [new Matrix4(), new Color()];
    places.forEach((at, i) => {
      const s = sizes[i % sizes.length] ?? 0.4;
      mesh.setMatrixAt(i, matrix.compose(at, turnY(i * 2.1), v(s, s, s)));
      mesh.setColorAt(i, tint.setHSL(0.3 + random() * 0.05, 0.3, 0.7 + random() * 0.3));
    });
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const lotuses = (flowers: readonly Flower[], bloom: IUniform<number>, rings: Parameters<typeof lotusesOf>[3] = [[9, 1, 1], [8, 0.86, 0.62], [6, 0.68, 0.26]]) => lotusesOf(std, flowers, bloom, rings);

  // ---- Leaves: small boughs that face every way, lit as if they were one round mass.
  const boughMap = paint(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    for (const i of range(46)) {
      const a = random() * 6.28;
      const r = random() ** 0.6 * 78;
      c.save();
      c.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
      c.rotate(a + random() - 0.5);
      const tone = 88 + random() * 110 + (i / 46) * 30;
      c.fillStyle = `rgb(${tone * 0.82},${tone},${tone * 0.5})`;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(24, -17, 50, 0);
      c.quadraticCurveTo(24, 17, 0, 0);
      c.fill();
      c.restore();
    }
  });
  const boughLook = inWind(std(boughMap, { alphaTest: 0.45, side: DoubleSide, roughness: 0.9 }), "vec3 o = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; transformed.x += sin(uTime * 1.1 + o.x + o.z * .7) * .05; transformed.y += sin(uTime * 1.5 + o.x * 2.) * .03;");
  const bough = new PlaneGeometry(1, 1);
  bough.setAttribute("normal", new Float32BufferAttribute([0, 1, 0.25, 0, 1, 0.25, 0, 0.7, 0.5, 0, 0.7, 0.5], 3));
  const boughs = (parent: Object3D, list: readonly { at: Vector3; size: number; tone: number }[]) => {
    const mesh = new InstancedMesh(bough, boughLook, list.length);
    const [matrix, turn, tint] = [new Matrix4(), new Quaternion(), new Color()];
    list.forEach(({ at, size, tone }, i) => {
      turn.setFromAxisAngle(UP, random() * 2.4 - 1.2).multiply(new Quaternion().setFromAxisAngle(v(1, 0, 0), random() * 1.1 - 0.75)).multiply(new Quaternion().setFromAxisAngle(v(0, 0, 1), random() * 6.28));
      mesh.setMatrixAt(i, matrix.compose(at, turn, v(size, size, size)));
      mesh.setColorAt(i, tint.setHSL(0.24 + tone * 0.1, 0.42, 0.36 + tone * 0.3));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  };
  /** A frangipani tree: thick bare arms with flowers at their ends. */
  const kamboja = (size = 1) => {
    const [group, many] = [new Group(), new Many()];
    const bark = std(null, { color: 0x8d8172, roughness: 0.95 });
    const ends: Vector3[] = [];
    const arm = (from: Vector3, way: Vector3, long: number, thick: number, left: number) => {
      const to = from.clone().addScaledVector(way, long);
      const limb = new Mesh(new CylinderGeometry(thick * 0.72, thick, long, 8), bark);
      limb.position.copy(from).lerp(to, 0.5);
      limb.quaternion.setFromUnitVectors(UP, way);
      limb.castShadow = true;
      group.add(limb);
      if (!left) return void ends.push(to);
      for (const k of range(left > 2 ? 3 : 2)) {
        const a = k * 2.3 + from.x * 5 + left * 1.3;
        arm(to, way.clone().add(v(Math.cos(a) * 0.75, 0.28, Math.sin(a) * 0.75)).normalize(), long * 0.72, thick * 0.7, left - 1);
      }
    };
    arm(v(0, 0, 0), v(0.08, 1, 0).normalize(), 1.15, 0.14, 3);
    const leaf = new SphereGeometry(0.1, 6, 4);
    leaf.scale(1, 0.12, 3.2);
    leaf.translate(0, 0, 0.34);
    const green = std(null, { color: 0x3c6b34, roughness: 0.6 });
    for (const at of ends) {
      for (const k of range(7)) many.add(leaf, green, at, turnY(k * 0.9 + at.x).multiply(new Quaternion().setFromAxisAngle(v(1, 0, 0), -0.3)), 0.85);
      for (const k of range(4)) many.add(flower, petal, at.clone().add(v(Math.cos(k * 1.6) * 0.13, 0.13 + (k % 2) * 0.05, Math.sin(k * 1.6) * 0.13)), turnY(k), 0.13);
    }
    many.into(group);
    group.scale.setScalar(size);
    return group;
  };
  const boulder = new SphereGeometry(1, 20, 14);
  {
    const points = boulder.getAttribute("position");
    for (const p of range(points.count)) {
      const [x, y, z] = [points.getX(p), points.getY(p), points.getZ(p)];
      const k = 0.96 + 0.2 * Math.sin(x * 3.1 + y * 2.3) * Math.cos(z * 2.7 + y) + 0.06 * Math.sin(y * 7 + x * 5) * Math.cos(z * 6);
      points.setXYZ(p, x * k, y * k, z * k);
    }
    boulder.computeVertexNormals();

  }
  const rock = bySize(std(paras(), { color: new Color(0.5, 0.52, 0.5), roughness: 0.9 }), 1.6);
  const moss = bySize(std(paras(), { color: new Color(0.3, 0.44, 0.2), roughness: 1 }), 1.3);

  /** A gold frame with carving around a photo and a flame on top. */
  const framed = (w: number, h: number, edge: number, isPlain = false) => {
    const group = new Group();
    const print = new MeshBasicMaterial({ color: 0x2a1712, side: DoubleSide });
    const face = new Mesh(new PlaneGeometry(w, h), print);
    face.position.z = 0.01;
    const [bars, many] = [new Timber(), new Many()];
    for (const side of [-1, 1]) {
      bars.box(gold, edge * 0.3, h + edge * 0.6, 0.1, side * (w / 2 + edge * 0.15), 0, 0);
      bars.box(gold, w, edge * 0.3, 0.1, 0, side * (h / 2 + edge * 0.15), 0);
      if (isPlain) continue;
      sheet(group, sameSize(carvedGold, (h + edge * 2) / (edge * 2)), h + edge * 2, edge, side * (w / 2 + edge * 0.8), 0, 0.02).rotation.z = (side * Math.PI) / 2;
      sheet(group, sameSize(carvedGold, w / (edge * 2)), w + edge * 0.5, edge, 0, side * (h / 2 + edge * 0.8), 0.021);
      bars.box(gold, edge * 0.2, h + edge * 2.8, 0.12, side * (w / 2 + edge * 1.4), 0, 0);
      bars.box(gold, w + edge * 2.9, edge * 0.2, 0.12, 0, side * (h / 2 + edge * 1.4), 0);
      bars.box(dark, w + edge * 2.8, h + edge * 2.8, 0.02, 0, 0, -0.03);
      for (const k of range(3)) many.add(flame, gold, v(side * (w * 0.16 + k * w * 0.17), h / 2 + edge * 1.45, 0), turnY(side > 0 ? 0 : Math.PI), edge * (2.1 - k * 0.45));
      many.add(flame, gold, v(side * (w / 2 + edge * 1.3), -h / 2 - edge, 0), turnY(side > 0 ? 0 : Math.PI), edge * 1.5);
    }
    if (!isPlain) many.add(flame, gold, v(0, h / 2 + edge * 1.4, 0.03), undefined, v(edge * 2.4, edge * 3.2, edge * 2));
    bars.into(group);
    many.into(group);
    group.add(face);
    return { group, print };
  };
  /** The pavilion where the couple sits. Its curtains are given back, to open them. */
  const bale = (seat: Group) => {
    const [parts, many] = [new Timber(), new Many()];
    for (const i of range(4)) parts.box(i % 2 ? pale : stone, 8.6 - i * 0.5, 0.2, 6.4 - i * 0.5, 0, 0.1 + i * 0.2, 0.6);
    for (const i of range(4)) parts.box(pale, 2.6, 0.2, 0.4, 0, 0.1 + i * 0.2, 4.9 - i * 0.36);
    const FLOOR_ = 0.82;
    for (const x of [-3.2, 3.2]) for (const z of [-1.7, 2.7]) {
      parts.box(pale, 0.5, 0.4, 0.5, x, FLOOR_ + 0.2, z);
      parts.box(red, 0.24, 3.4, 0.24, x, FLOOR_ + 1.9, z);
      for (const y of [0.55, 1.9, 3.4]) parts.box(gold, 0.32, 0.12, 0.32, x, FLOOR_ + y, z);
    }
    for (const z of [-1.7, 2.7]) {
      parts.box(red, 7.1, 0.26, 0.26, 0, FLOOR_ + 3.68, z);
      parts.box(gold, 7.2, 0.07, 0.34, 0, FLOOR_ + 3.84, z);
    }
    for (const x of [-3.2, 3.2]) parts.box(red, 0.26, 0.26, 4.8, x, FLOOR_ + 3.68, 0.5);
    sheet(seat, sameSize(carvedGold, 4.2), 6.4, 0.62, 0, FLOOR_ + 3.3, 2.72);
    // Dry grass over it, in two roofs.
    const roof = new CylinderGeometry(0.42, 1, 1, 4, 1, true);
    roof.rotateY(Math.PI / 4);
    for (const [w, h, y, look] of [[5.9, 1.7, FLOOR_ + 4.55, grass], [3.1, 1.5, FLOOR_ + 6.1, grass]] as const) {
      many.add(roof, look, v(0, y, 0.5), undefined, v(w, h, w * 0.74));
      many.add(lid, dark, v(0, y - h / 2, 0.5), undefined, v(w * 0.995, 1.6, w * 0.74));
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) many.add(flame, gold, v(x * 4.05, FLOOR_ + 3.72, 0.5 + z * 3), turnY(x > 0 ? 0 : Math.PI), 0.55);
    turned(seat, brass, [[0.5, 0], [0.55, 0.16], [0.2, 0.35], [0.34, 0.6], [0.08, 0.9], [0.05, 1.5], [0, 1.7]], 0, FLOOR_ + 6.8, 0.5);
    // The golden wall: a sun of petals behind the two seats.
    sheet(seat, pradaRed, 6, 3.4, 0, FLOOR_ + 1.7, -1.55);
    const ray = new ExtrudeGeometry(flameShape(), { depth: 0.1, bevelEnabled: false, curveSegments: 5 });
    for (const [count, r, size, look, z] of [[17, 1.5, 0.78, gold, -1.5], [13, 1.14, 0.62, red, -1.42], [11, 0.86, 0.5, gold, -1.34]] as const)
      for (const i of range(count)) {
        const a = (i / (count - 1)) * Math.PI;
        many.add(ray, look, v(Math.cos(a) * r, FLOOR_ + 1.35 + Math.sin(a) * r, z), new Quaternion().setFromAxisAngle(v(0, 0, 1), a - Math.PI / 2), size);
      }
    sheet(seat, sameSize(carvedGold, 0.9), 1.9, 1.1, 0, FLOOR_ + 1.5, -1.24);
    for (const side of [-1, 1]) {
      parts.box(gold, 0.84, 0.12, 0.74, side * 0.5, FLOOR_ + 0.5, -0.6);
      parts.box(red, 0.78, 0.14, 0.68, side * 0.5, FLOOR_ + 0.6, -0.6);
      parts.box(gold, 0.84, 1, 0.08, side * 0.5, FLOOR_ + 1.05, -0.98);
      sheet(seat, sameSize(carvedGreen, 0.45), 0.7, 0.8, side * 0.5, FLOOR_ + 1.06, -0.93);
      many.add(flame, gold, v(side * 0.5, FLOOR_ + 1.54, -0.98), turnY(side > 0 ? 0 : Math.PI), 0.42);
      for (const leg of [-0.36, 0.36]) for (const z of [-0.9, -0.3]) parts.box(gold, 0.09, 0.46, 0.09, side * 0.5 + leg, FLOOR_ + 0.24, z);
      for (const [x, z, s] of [[1.55, -0.5, 1], [2.3, 0.1, 0.86]] as const) {
        const tower_ = gebogan(s);
        tower_.position.set(side * x, FLOOR_, z);
        seat.add(tower_);
      }
      tedungOn(seat, 0.62, 2.9, side * 2.1, -1.1, "white", FLOOR_);
      tedungOn(seat, 0.5, 2.3, side * 2.8, 1.5, "gold", FLOOR_);
    }
    parts.into(seat);
    many.into(seat);
    return [-1, 1].flatMap((side) => [[pradaGreen, 3.05, 2.6], [goldCloth, 2.85, 2.5]].map(([look, x, z]) => {
      const drape = new Mesh(folds(0.62, 3.1, 5, 0.06), look as Material);
      drape.position.set(side * (x as number), FLOOR_ + 1.72, z as number);
      drape.castShadow = true;
      drape.userData = { side, out: x };
      seat.add(drape);
      return drape;
    }));
  };
  return { ...kit, gold, goldCloth, whiteCloth, red, redCloth, dark, teak, bamboo, brick, stone, pale, rock, moss, boulder, carvedStone, carvedGold, carvedGreen, poleng, pradaGreen, pradaRed, pradaPlum, pradaOf, palmLeaf, petal, flower, flame, strip, fan, tower, splitGate, roofedGate, meru, tedung, tedungOn, guardian, penjors, gebogan, canangs, pads, lotuses, boughs, kamboja, framed, bale };
}
export type Craft = ReturnType<typeof craft>;

import {
  AdditiveBlending, AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, Float32BufferAttribute, Fog, Group, HalfFloatType,
  InstancedBufferAttribute, InstancedMesh, LatheGeometry, LoadingManager, type Material, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshStandardMaterial, NoToneMapping, type Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  PointLight, Points, Quaternion, Raycaster, RepeatWrapping, RGBADepthPacking, Scene, ShaderMaterial, SphereGeometry, SpotLight, Sprite, SpriteMaterial, SRGBColorSpace, type Texture, TextureLoader, TorusGeometry, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type IUniform, Camera,
} from "three";
import { beside } from "./lazy";
import type { House, Walk } from "./tour";

/**
 * T-134: a Javanese house to walk through. The rooms come from the page (src/views/public/formats/tour.tsx): a drawn curtain
 * of batik for words, a wall for a portrait, photos on threads for the gallery, and the seat of honor at the end.
 * The guest scrolls from room to room; the camera follows at the pace of somebody walking.
 */
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const range = (count: number) => Array.from({ length: count }, (_, index) => index);
const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** The same house every time. */
let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const UP = v(0, 1, 0);
const FOV = 45;
const HALF_VIEW = Math.tan((FOV / 2) * (Math.PI / 180));
/** Doors: half their opening, and how high they are. */
const DOOR = { w: 0.86, h: 2.55 };
/** From the camera to a curtain when its words are read. */
const READING = 6.9;
const BATIK = ["#0b3a2e", "#10295c", "#54101c", "#4d2a10", "#2e1550"] as const;
const LINE = "rgba(222,178,102,.36)";

type Kind = "curtain" | "wall" | "gallery" | "seat";
type Key = { at: number; eye: Vector3; look: Vector3; stops: boolean };
type Portal = { z: number; /** The room whose words hang on it, and when its curtain starts to show. */ room: number; from: number; opens: boolean };
type Placed = { room: number; z: number; photos: string[] };

/** Where everything in the house stands, going away from the doors along -z. */
function plan(kinds: readonly { kind: Kind; photos: string[] }[]) {
  const keys: Key[] = [];
  const [portals, walls, galleries, pillars, lamps] = [[] as Portal[], [] as (Placed & { side: 1 | -1 })[], [] as Placed[], [] as number[], [] as number[]];
  let z = -1.7;
  let side: 1 | -1 = -1;
  let shownFrom = -1;
  const key = (at: number, eye: Vector3, look: Vector3, stops = false) => keys.push({ at, eye, look, stops });
  kinds.forEach(({ kind, photos }, i) => {
    const room = i + 1;
    if (kind === "curtain") {
      const cloth = z - READING;
      key(room, v(0, 2.15, z), v(0, 2.62, cloth), true);
      key(room + 0.55, v(0, 2.05, cloth + 0.9), v(0, 2.1, cloth - 5.4));
      portals.push({ z: cloth, room, from: shownFrom, opens: true });
      pillars.push(z, z - 2.3, z - 4.6);
      lamps.push(z - 3, z - 5.1);
      shownFrom = room;
      z = cloth - 3.6;
      side = -1;
    } else if (kind === "wall") {
      key(room, v(-side * 1.05, 1.95, z), v(side * 3.3, 1.93, z), true);
      key(room + 0.5, v(0, 1.98, z + 0.1), v(0, 2.05, z - 4.4));
      walls.push({ room, z, side, photos });
      if (side === 1) z -= 3;
      side = side === 1 ? -1 : 1;
    } else if (kind === "gallery") {
      if (side === 1) z -= 3;
      side = -1;
      key(room, v(0, 2, z), v(0, 2.12, z - 6.3), true);
      key(room + 0.5, v(0, 2, z - 1.4), v(0, 2.12, z - 8));
      galleries.push({ room, z, photos });
      pillars.push(z - 1.7);
      lamps.push(z - 2.4);
      z -= 2.8;
    } else {
      key(room, v(0, 2.05, z), v(0, 2.25, z - 7.7), true);
      portals.push({ z: z - 7.7, room, from: shownFrom, opens: false });
      pillars.push(z - 1.2, z - 3.6);
      lamps.push(z - 3, z - 5);
      z -= 7.7;
    }
  });
  return { keys, portals, walls, galleries, pillars, lamps, end: z };
}

/** A soft line through all places: slow at every stop, walking on in between. */
function along(keys: readonly Key[], at: number, what: "eye" | "look", out: Vector3): Vector3 {
  let i = 0;
  while (i < keys.length - 2 && at > (keys[i + 1]?.at ?? 0)) i++;
  const [a, b] = [keys[i], keys[i + 1] ?? keys[i]];
  if (!a || !b || a === b) return out.copy(a?.[what] ?? out);
  const span = b.at - a.at;
  const u = Math.min(1, Math.max(0, (at - a.at) / span));
  const slope = (n: number, axis: "x" | "y" | "z") => {
    const [before, here, next] = [keys[n - 1], keys[n], keys[n + 1]];
    if (!before || !next || here?.stops) return 0;
    return ((next[what][axis] - before[what][axis]) / (next.at - before.at)) * 1.25;
  };
  const [u2, u3] = [u * u, u * u * u];
  const on = (axis: "x" | "y" | "z") => (2 * u3 - 3 * u2 + 1) * a[what][axis] + (u3 - 2 * u2 + u) * span * slope(i, axis) + (3 * u2 - 2 * u3) * b[what][axis] + (u3 - u2) * span * slope(i + 1, axis);
  return out.set(on("x"), on("y"), on("z"));
}

const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
};
const grain = () => paint(256, 1024, (c) => {
  c.fillStyle = "#4a2513";
  c.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 520; i++) {
    const x = random() * 256;
    c.strokeStyle = random() > 0.5 ? `rgba(20,8,3,${random() * 0.35})` : `rgba(150,85,40,${random() * 0.2})`;
    c.lineWidth = 0.5 + random() * 2;
    c.beginPath();
    c.moveTo(x, 0);
    c.bezierCurveTo(x + random() * 16 - 8, 307, x + random() * 20 - 10, 614, x + random() * 12 - 6, 1024);
    c.stroke();
  }
});
/** Kawung, the old pattern of four palm fruits. */
const batik = (ground: string, across: number, down: number) => {
  const texture = paint(512, 512, (c) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = LINE;
    c.lineWidth = 2.4;
    for (let i = -1; i < 5; i++)
      for (let j = -1; j < 5; j++)
        for (const o of [0, 0.5])
          for (let turn = 0; turn < 4; turn++) {
            c.save();
            c.translate((i + o) * 128, (j + o) * 128);
            c.rotate((turn * Math.PI) / 2 + Math.PI / 4);
            c.beginPath();
            c.ellipse(32, 0, 27, 13, 0, 0, 7);
            c.stroke();
            c.beginPath();
            c.arc(32, 0, 2.8, 0, 7);
            c.stroke();
            c.restore();
          }
  });
  texture.repeat.set(across, down);
  return texture;
};
const tiles = () => paint(1024, 1024, (c) => {
  c.fillStyle = "#7a4a2a";
  c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 16; i++) {
    const [x, y, tone] = [(i % 4) * 256, Math.floor(i / 4) * 256, 0.75 + random() * 0.2];
    c.fillStyle = `rgb(${118 * tone},${68 * tone},${38 * tone})`;
    c.fillRect(x + 2, y + 2, 252, 252);
    c.save();
    c.translate(x + 128, y + 128);
    c.strokeStyle = "rgba(232,184,104,.55)";
    c.lineWidth = 3;
    for (let turn = 0; turn < 4; turn++) {
      c.rotate(Math.PI / 2);
      c.beginPath();
      c.ellipse(56, 0, 46, 23, 0, 0, 7);
      c.stroke();
      c.beginPath();
      c.arc(128, 128, 43, 0, 7);
      c.stroke();
    }
    c.restore();
  }
});

/** What warm metal reflects: a dark hall with a few lamps and a strip of moonlight. */
function reflections(renderer: WebGLRenderer): Texture {
  const hall = new Scene();
  hall.background = new Color(0x0c0705);
  const lamp = (color: number, power: number, at: Vector3, w: number, h: number) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: 2 }));
    mesh.position.copy(at);
    mesh.lookAt(0, 0, 0);
    hall.add(mesh);
  };
  lamp(0xffc070, 7, v(0, 5, 3), 5, 1.5);
  lamp(0xff9a50, 4, v(-6, 2, 1), 1.5, 5);
  lamp(0x8fa5d8, 2.2, v(6, 3, 3), 1.5, 5);
  lamp(0xffd9a0, 2, v(0, 1, -6), 6, 3);
  lamp(0xffe2b8, 3, v(2, 2, 7), 2, 2);
  return new PMREMGenerator(renderer).fromScene(hall, 0.03).texture;
}

/** Under this height the relief of scripts/render-gebyok.ts is a hole. */
const HOLE = "0.14";
/** Gilded relief from one picture: red and green lean, blue is the height, and with it the gold, the shine and the holes. */
function carved(relief: Texture, isOpen: boolean, tint = 1): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ map: relief, normalMap: relief, normalScale: new Vector2(1.5, 1.5), side: 2, metalness: 1, roughness: 1, color: new Color(tint, tint, tint) });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <map_fragment>", `vec4 relief = texture2D(map, vMapUv); float raised = relief.b; ${isOpen ? `if (raised < ${HOLE}) discard;` : ""} diffuseColor.rgb *= mix(vec3(.0103, .0037, .0018), vec3(.61, .254, .048), raised * raised);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = .75 - .4 * raised;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = .75 * raised * raised;")
      .replace("#include <normal_fragment_maps>", "vec2 lean = (relief.xy * 2. - 1.); normal = normalize(tbn * vec3(lean * normalScale, sqrt(max(.02, 1. - dot(lean, lean)))));");
  };
  material.customProgramCacheKey = () => `carved-${isOpen}`;
  return material;
}
function shadowOf(relief: Texture): MeshDepthMaterial {
  const material = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: relief, side: 2 });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `if (texture2D(map, vMapUv).b < ${HOLE}) discard;`);
  };
  return material;
}

/** Straight pieces of wood are one cube many times over, so that a whole house takes a few draws. */
class Timber {
  private readonly parts = new Map<Material, Matrix4[]>();
  box(material: Material, w: number, h: number, d: number, x: number, y: number, z: number): void {
    const list = this.parts.get(material) ?? [];
    list.push(new Matrix4().compose(v(x, y, z), new Quaternion(), v(w, h, d)));
    this.parts.set(material, list);
  }
  into(parent: Object3D): void {
    const cube = new BoxGeometry(1, 1, 1);
    for (const [material, list] of this.parts) {
      const mesh = new InstancedMesh(cube, material, list.length);
      list.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      parent.add(mesh);
    }
  }
}

type Bud = { at: Vector3; hangs: number; phase: number; turn: Quaternion; size: number };
const facing = (direction: Vector3) => new Quaternion().setFromUnitVectors(UP, direction.normalize());
/** Jasmine on threads: strands that hang and swags from hook to hook. */
class Garland {
  readonly buds: Bud[] = [];
  readonly tips: Bud[] = [];
  strand(x: number, y: number, z: number, length: number, size = 1): void {
    const phase = random() * 6;
    const step = 0.027 * size;
    for (let i = 0; i < Math.floor(length / step); i++)
      for (let k = 0; k < 4; k++) {
        const a = k * 1.571 + i * 0.785 + random() * 0.35;
        this.buds.push({ at: v(x + Math.cos(a) * 0.016 * size, y - i * step, z + Math.sin(a) * 0.016 * size), hangs: i * step, phase, turn: facing(v(Math.cos(a), 0.75, Math.sin(a))), size });
      }
    this.tips.push({ at: v(x, y - length - 0.06 * size, z), hangs: length, phase, turn: facing(v(0, -1, 0)), size: size * 2.2 });
  }
  swag(from: Vector3, to: Vector3, dip: number, size = 1): void {
    const count = Math.floor((from.distanceTo(to) * 1.12) / (0.022 * size));
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const middle = from.clone().lerp(to, u);
      middle.y -= dip * 4 * u * (1 - u);
      for (let k = 0; k < 4; k++) {
        const t = k * 1.571 + i * 0.8;
        const out = v(0.25 * (u - 0.5), Math.cos(t), Math.sin(t)).normalize();
        this.buds.push({ at: middle.clone().addScaledVector(out, 0.022 * size), hangs: 0, phase: 0, turn: facing(out.clone()), size });
      }
    }
  }
  into(parent: Object3D, time: IUniform<number>): void {
    for (const [list, color] of [[this.buds, 0xfffaf0], [this.tips, 0xf4d58a]] as const) {
      const bud = new SphereGeometry(0.0118, 7, 6);
      bud.scale(1, 1.9, 1);
      bud.translate(0, 0.012, 0);
      const material = new MeshStandardMaterial({ color, roughness: 0.55, emissive: color, emissiveIntensity: 0.03 });
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = time;
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec2 sways; uniform float uTime;")
          .replace("#include <project_vertex>", "vec4 bud = instanceMatrix * vec4(transformed, 1.); float far = sways.x * sways.x * .012 + sways.x * .008; bud.x += sin(uTime * 1.1 + sways.y) * far; bud.z += cos(uTime * .8 + sways.y * 1.7) * far * .6; vec4 mvPosition = modelViewMatrix * bud; gl_Position = projectionMatrix * mvPosition;");
      };
      const mesh = new InstancedMesh(bud, material, list.length);
      const sways = new Float32Array(list.length * 2);
      const [matrix, tint] = [new Matrix4(), new Color()];
      list.forEach(({ at, turn, size, hangs, phase }, i) => {
        mesh.setMatrixAt(i, matrix.compose(at, turn, v(size, size, size)));
        mesh.setColorAt(i, tint.setHSL(0.13, 0.3, 0.6 + random() * 0.16));
        sways.set([hangs, phase], i * 2);
      });
      bud.setAttribute("sways", new InstancedBufferAttribute(sways, 2));
      mesh.frustumCulled = false;
      parent.add(mesh);
    }
  }
}

/** One open flower: five rings of petals that bend further out. */
function blossom(): BufferGeometry {
  const [places, shades, faces] = [[] as number[], [] as number[], [] as number[]];
  const RINGS = [[3, 0.15, 0.5], [4, 0.4, 0.62], [6, 0.75, 0.78], [7, 1.05, 0.92], [8, 1.3, 1]] as const;
  const [LONG, WIDE] = [5, 4];
  RINGS.forEach(([petals, open, length], ring) => {
    for (let i = 0; i < petals; i++) {
      const [turn, base] = [((i + ring * 0.37) / petals) * Math.PI * 2, places.length / 3];
      for (let a = 0; a <= LONG; a++)
        for (let b = 0; b <= WIDE; b++) {
          const [u, x] = [a / LONG, (b / WIDE - 0.5) * 2];
          const bend = open * (0.35 + u * 0.85);
          const out = 0.05 + Math.sin(bend) * u * length + (1 - x * x) * 0.06;
          const across = x * Math.sin(Math.min(1, u * 1.02) * 2.6 + 0.25) * 0.42 * length;
          places.push(Math.cos(turn) * out - Math.sin(turn) * across, Math.cos(bend) * u * length + 0.081 * x * x * length, Math.sin(turn) * out + Math.cos(turn) * across);
          const shade = 0.55 + 0.45 * u;
          shades.push(shade, shade, shade);
        }
      for (let a = 0; a < LONG; a++)
        for (let b = 0; b < WIDE; b++) {
          const q = base + a * (WIDE + 1) + b;
          faces.push(q, q + 1, q + WIDE + 1, q + 1, q + WIDE + 2, q + WIDE + 1);
        }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(places, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(shades, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}
const PETALS = [0xd9c4a4, 0xd8ab86, 0xb8604a, 0x7d0e1c, 0xddd0b8] as const;
/** A heap of flowers on both sides of the way, in front of z. */
function flowers(parent: Object3D, z: number): void {
  const spots = [-1, 1].flatMap((side) => range(95).map(() => {
    const [u, a] = [random(), random() * Math.PI];
    const reach = 0.62 * (1 - u * 0.65) * (0.75 + random() * 0.3);
    return { at: v(side * 1.35 + Math.cos(a) * reach, 0.3 + u * 1.5, z + 1.05 + Math.sin(a) * reach * 0.7), out: v(Math.cos(a), 0.35 + u * 0.7, Math.sin(a) + 0.35).normalize(), size: 0.1 + random() * 0.08 };
  }));
  const [matrix, tint] = [new Matrix4(), new Color()];
  const heads = new InstancedMesh(blossom(), new MeshStandardMaterial({ vertexColors: true, side: 2, roughness: 0.7 }), spots.length);
  spots.forEach(({ at, out, size }, i) => {
    heads.setMatrixAt(i, matrix.compose(at, facing(out.clone()), v(size, size, size)));
    heads.setColorAt(i, tint.set(PETALS[Math.floor(random() * PETALS.length)] ?? PETALS[0]));
  });
  const leaf = new SphereGeometry(1, 8, 6);
  leaf.scale(0.05, 0.24, 0.012);
  const LEAVES = 220;
  const leaves = new InstancedMesh(leaf, new MeshStandardMaterial({ color: 0x2f5a34, roughness: 0.6 }), LEAVES);
  range(LEAVES).forEach((i) => {
    const spot = spots[i % spots.length];
    if (!spot) return;
    const out = spot.out.clone().add(v(random() - 0.5, random() * 0.6 - 0.2, random() - 0.5)).normalize();
    leaves.setMatrixAt(i, matrix.compose(spot.at.clone().addScaledVector(out, 0.02), facing(out), v(1, 0.7 + random() * 0.5, 1)));
  });
  parent.add(heads, leaves);
}

const FULL = "varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const pass = (fragment: string, uniforms: Record<string, IUniform>) => new ShaderMaterial({ vertexShader: FULL, fragmentShader: `varying vec2 u; ${fragment}`, uniforms, depthTest: false, depthWrite: false });
/** Rays from the doors, a glow around lamps, and the colors of film. */
function finish(renderer: WebGLRenderer) {
  const picture = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 });
  const small = () => new WebGLRenderTarget(4, 4, { type: HalfFloatType });
  const [a, b, rays, glow] = [small(), small(), small(), small()];
  const quad = new Mesh(new PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const stage = new Scene();
  stage.add(quad);
  const eye = new Camera();
  const from = { value: null as Texture | null };
  const step = { value: new Vector2() };
  const middle = { value: new Vector2() };
  const reach = { value: 0.4 };
  const strength = { value: 1 };
  const bright = pass("uniform sampler2D a; uniform vec2 p; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i % 2) - .5, float(i / 2) - .5) * p * 2.; c += min(texture2D(a, u + o).rgb, vec3(4.)); } c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.85, 1.9, l), 1.); }", { a: from, p: step });
  const ray = pass("uniform sampler2D a; uniform vec2 c; uniform float s; void main() { vec2 d = (u - c) * s; vec3 o = vec3(0.); float w = 0.; for (int i = 0; i < 12; i++) { float f = float(i) / 12.; float k = 1. - f * .8; o += texture2D(a, u - d * f).rgb * k; w += k; } gl_FragColor = vec4(o / w, 1.); }", { a: from, c: middle, s: reach });
  const blur = pass("uniform sampler2D a; uniform vec2 p; void main() { vec3 o = vec3(0.); float w = 0.; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 14.); o += texture2D(a, u + p * float(i)).rgb * k; w += k; } gl_FragColor = vec4(o / w, 1.); }", { a: from, p: step });
  const film = pass(
    "uniform sampler2D a, b, g; uniform float r; vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); } void main() { vec3 c = texture2D(a, u).rgb + texture2D(b, u).rgb * r + texture2D(g, u).rgb * .2; vec2 e = u - .5; c *= 1. - dot(e, e) * .9; c = pow(aces(c * 1.15), vec3(1. / 2.2)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.98, 78.2))) * 43758.5) - .5) / 160.; gl_FragColor = vec4(c, 1.); }",
    { a: { value: picture.texture }, b: { value: rays.texture }, g: { value: glow.texture }, r: strength },
  );
  const run = (material: ShaderMaterial, source: Texture, to: WebGLRenderTarget | null) => {
    from.value = source;
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(stage, eye);
  };
  let size = { w: 4, h: 4 };
  return {
    resize(w: number, h: number) {
      size = { w, h };
      picture.setSize(w, h);
      for (const target of [a, b, rays, glow]) target.setSize(w >> 2, h >> 2);
    },
    /** `source` is where the rays come from, on the screen. */
    render(scene: Scene, camera: PerspectiveCamera, source: Vector3, power: number) {
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      strength.value = power;
      middle.value.set(source.x / 2 + 0.5, source.y / 2 + 0.5);
      step.value.set(1 / size.w, 1 / size.h);
      run(bright, picture.texture, a);
      reach.value = 0.42;
      run(ray, a.texture, b);
      reach.value = 0.14;
      run(ray, b.texture, rays);
      step.value.set(5.6 / size.w, 0);
      run(blur, a.texture, b);
      step.value.set(0, 5.6 / size.h);
      run(blur, b.texture, glow);
      run(film, picture.texture, null);
    },
  };
}

type Options = { isInside: boolean; firstRoom: number; giveUp: () => void };
const LONG_TAP_PX = 12;
/** Slower than this for a while and the picture gets coarser; still this slow at its coarsest and the page takes over. */
const [SLOW_S, HOPELESS_S, COARSER, COARSEST] = [0.027, 0.09, 0.8, 0.5];

export async function start({ main, cover, inside, rooms, nav }: House, { isInside, firstRoom, giveUp }: Options): Promise<Walk> {
  const canvas = document.createElement("canvas");
  canvas.className = "tour-canvas";
  canvas.ariaHidden = "true";
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NoToneMapping;
  const scene = new Scene();
  scene.background = new Color(0x0b0604);
  scene.fog = new Fog(0x1a0d06, 9, 24);
  scene.environment = reflections(renderer);
  scene.environmentIntensity = 0.55;
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  const time: IUniform<number> = { value: 0 };
  const house = plan(rooms.map((room) => ({ kind: (room.dataset.room ?? "curtain") as Kind, photos: room.dataset.photos?.split(" ") ?? [] })));

  const loading = new LoadingManager();
  const arrived = new Promise<void>((resolve, reject) => {
    loading.onLoad = resolve;
    loading.onError = reject;
  });
  const reliefs = new TextureLoader(loading);
  const relief = (name: string, down = 1) => {
    const texture = reliefs.load(beside(`gebyok/${name}.jpg`));
    // Without the condition the lower edge of a single relief would show as a line along its top.
    if (down > 1) texture.wrapT = RepeatWrapping;
    texture.repeat.set(1, down);
    texture.anisotropy = 8;
    return texture;
  };
  const wood = grain();
  const teak = new MeshStandardMaterial({ map: wood, roughness: 0.42, metalness: 0.05 });
  const gold = new MeshStandardMaterial({ color: 0xc98f3c, roughness: 0.3, metalness: 0.9 });
  const dark = new MeshStandardMaterial({ color: 0x1d0d06, roughness: 0.8 });
  const panel = (parent: Object3D, name: string, w: number, h: number, x: number, y: number, z: number, isOpen: boolean, down = 1) => {
    const shape = new PlaneGeometry(w, h);
    const texture = relief(name, down);
    const mesh = new Mesh(shape, carved(texture, isOpen));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    if (isOpen) {
      mesh.customDepthMaterial = shadowOf(texture);
      // The same shape a few times behind itself gives the wood its thickness.
      const edge = carved(texture, true, 0.4);
      for (let i = 1; i < 5; i++) {
        const layer = new Mesh(shape, edge);
        layer.position.z = -i * 0.008;
        mesh.add(layer);
      }
    }
    parent.add(mesh);
    return mesh;
  };
  const baluster = (parent: Object3D, x: number, from: number, to: number, z: number, radius: number) => {
    const height = to - from;
    const profile = range(49).map((i) => {
      const u = i / 48;
      return new Vector2(radius * (u < 0.12 || u > 0.88 ? 1.35 + 0.25 * Math.sin(u * 160) : 1 + 0.16 * Math.abs(Math.sin(u * Math.PI * 9))), u * height);
    });
    const mesh = new Mesh(new LatheGeometry(profile, 16), gold);
    mesh.position.set(x, from, z);
    mesh.castShadow = true;
    parent.add(mesh);
  };

  // The doors, seen from the yard.
  const gate = new Group();
  const gateWood = new Timber();
  const doors = [-1, 1].map((side) => {
    const door = new Group();
    const parts = new Timber();
    const [rail, middle, { w, h }] = [0.085, (-side * DOOR.w) / 2, DOOR];
    door.position.set(side * w, 0.06, 0);
    for (const x of [middle - w / 2 + rail / 2, middle + w / 2 - rail / 2]) parts.box(teak, rail, h, 0.07, x, h / 2, 0);
    for (const y of [rail / 2, 0.66, h - rail / 2]) parts.box(teak, w - rail * 2, rail, 0.066, middle, y, 0);
    parts.box(teak, w - rail * 2, 0.62 - rail, 0.03, middle, 0.33, -0.012);
    parts.into(door);
    panel(door, "foot", w - rail * 2 - 0.02, 0.6 - rail, middle, 0.35, 0.008, false);
    panel(door, "door", w - rail * 2, h - 0.66 - rail * 1.5, middle, (h + 0.66) / 2 - rail / 4 + 0.02, 0.018, true);
    const ring = new Mesh(new TorusGeometry(0.055, 0.011, 12, 32), gold);
    ring.position.set(middle - side * (w / 2 - rail / 2), 1.2, 0.07);
    door.add(ring);
    gate.add(door);
    return door;
  });
  const [post, outer, top] = [DOOR.w + 0.075, DOOR.w + 0.65, DOOR.h];
  for (const side of [-1, 1]) {
    gateWood.box(teak, 0.13, top + 0.12, 0.16, side * post, top / 2 + 0.06, -0.01);
    gateWood.box(teak, 0.15, top + 0.75, 0.2, side * outer, top / 2 + 0.375, -0.01);
    gateWood.box(teak, 0.26, 0.16, 0.3, side * outer, 0.08, 0);
    baluster(gate, side * post, 0.12, top + 0.08, 0.1, 0.032);
    baluster(gate, side * outer, 0.16, top + 0.6, 0.12, 0.04);
    panel(gate, "door", 0.42, top - 0.1, side * (DOOR.w + 0.36), top / 2 + 0.08, 0.02, true, 3);
    const knob = new Mesh(new SphereGeometry(0.1, 20, 14), gold);
    knob.scale.y = 1.35;
    knob.position.set(side * outer, top + 0.86, 0);
    gate.add(knob);
    // Wide screens see the front of the house go on.
    for (const i of range(5)) {
      const x = side * (DOOR.w + 1.02 + i * 0.72);
      panel(gate, "door", 0.52, top - 0.1, x, top / 2 + 0.08, -0.12, false, 3);
      gateWood.box(teak, 0.12, top + 0.3, 0.16, x + side * 0.36, top / 2 + 0.15, -0.1);
      gateWood.box(teak, 0.62, 0.1, 0.14, x, top + 0.13, -0.1);
      gateWood.box(teak, 0.62, 0.1, 0.14, x, 0.08, -0.1);
    }
    gateWood.box(dark, 9, 9, 0.1, side * (DOOR.w + 5.2), 4.5, -0.25);
  }
  gateWood.box(teak, DOOR.w * 2 + 1.2, 0.1, 0.18, 0, top + 0.11, -0.01);
  gateWood.box(teak, DOOR.w * 2 + 1.45, 0.09, 0.26, 0, top + 0.63, 0);
  gateWood.box(gold, DOOR.w * 2 + 1.45, 0.014, 0.28, 0, top + 0.685, 0);
  gateWood.box(teak, DOOR.w * 2 + 1.6, 0.06, 0.5, 0, 0.03, 0);
  panel(gate, "frieze", DOOR.w * 2 + 1.14, 0.42, 0, top + 0.37, 0.03, true);
  panel(gate, "crest", 2.6, 1.05, 0, top + 1.2, 0.04, true);
  gateWood.into(gate);
  const gateFlowers = new Garland();
  const [hook, wide] = [top + 0.66, DOOR.w + 0.62];
  for (const i of range(4)) gateFlowers.swag(v(-wide + (i * wide) / 2, hook, 0.2), v(-wide + ((i + 1) * wide) / 2, hook, 0.2), 0.2);
  for (const side of [-1, 1]) [1.15, 0.85, 0.55].forEach((length, i) => gateFlowers.strand(side * (wide - i * 0.075), hook, 0.22 + i * 0.01, length));
  for (const i of [1, 2, 3]) gateFlowers.strand(-wide + (i * wide) / 2, hook, 0.2, 0.24);
  gateFlowers.into(gate, time);

  // The house: walls, floor and roof as long as the walk.
  const hall = new Group();
  const timber = new Timber();
  const length = Math.abs(house.end) + 1.2;
  const middleOfHall = -length / 2 - 0.2;
  const plank = wood.clone();
  plank.repeat.set(length / 2, 1.2);
  const planks = new MeshStandardMaterial({ map: plank, color: 0xb08a70, roughness: 0.6 });
  for (const side of [-1, 1]) {
    const wall = new Mesh(new PlaneGeometry(length, 6.8), planks);
    wall.rotation.y = (-side * Math.PI) / 2;
    wall.position.set(side * 3.3, 3.4, middleOfHall);
    hall.add(wall);
    for (let z = -1.4; z > house.end; z -= 2.1) if (!house.walls.some((place) => place.side === side && Math.abs(place.z - z) < 0.9)) timber.box(teak, 0.12, 6.8, 0.16, side * 3.25, 3.4, z);
    timber.box(teak, 0.14, 0.12, length, side * 3.24, 1.05, middleOfHall);
    timber.box(gold, 0.15, 0.02, length, side * 3.235, 1.125, middleOfHall);
    timber.box(gold, 0.05, 0.014, length - 2, side * 0.72, 0.012, middleOfHall);
    for (const z of house.pillars) {
      const x = side * 1.72;
      timber.box(teak, 0.24, 6.6, 0.24, x, 3.3, z);
      timber.box(teak, 0.42, 0.36, 0.42, x, 0.18, z);
      for (const y of [0.5, 3.6]) timber.box(gold, 0.27, 0.05, 0.27, x, y, z);
    }
  }
  for (const z of house.pillars) timber.box(teak, 6.6, 0.22, 0.2, 0, 5.2, z);
  const roof = new Mesh(new PlaneGeometry(6.6, length), new MeshStandardMaterial({ color: 0x1c0c06, roughness: 0.9 }));
  roof.rotation.x = Math.PI / 2;
  roof.position.set(0, 6.7, middleOfHall);
  hall.add(roof);
  const tile = tiles();
  const FLOOR = length + 14;
  tile.repeat.set(5, FLOOR / 3);
  const floor = new Mesh(new PlaneGeometry(14, FLOOR), new MeshStandardMaterial({ map: tile, roughness: 0.38, metalness: 0.1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 8 - FLOOR / 2;
  floor.receiveShadow = true;
  const carpet = new Mesh(new PlaneGeometry(1.5, length - 2), new MeshStandardMaterial({ color: 0x4a0a12, roughness: 0.9 }));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.01, middleOfHall);
  hall.add(carpet);

  // A carved frame across the way, with jasmine and flowers. Every curtain hangs in one like it.
  const makePortal = () => {
    const group = new Group();
    const frame = new Timber();
    for (const side of [-1, 1]) {
      panel(group, "door", 0.95, 4.2, side * 1.75, 2.35, 0.2, true, 2);
      frame.box(teak, 0.14, 4.5, 0.2, side * 1.23, 2.25, 0.2);
      frame.box(teak, 0.14, 4.5, 0.2, side * 2.28, 2.25, 0.2);
      baluster(group, side * 1.23, 0.1, 4.45, 0.34, 0.05);
    }
    frame.into(group);
    panel(group, "frieze", 4.7, 0.8, 0, 4.75, 0.25, true);
    panel(group, "crest", 4.4, 1.75, 0, 5.95, 0.28, true);
    const garland = new Garland();
    for (const side of [-1, 1]) for (const i of range(6)) garland.strand(side * (1.15 - i * 0.075), 4.45, 0.75, 2.8 - i * 0.42, 1.25);
    for (const i of range(3)) garland.swag(v(-1.15 + i * 0.766, 4.45, 0.75), v(-1.15 + (i + 1) * 0.766, 4.45, 0.75), 0.26, 1.3);
    garland.into(group, time);
    flowers(group, 0);
    return group;
  };
  const model = makePortal();
  const own = getComputedStyle(main).getPropertyValue("--d-cloth").trim() || BATIK[0];
  const cloths = [own, ...BATIK.filter((color) => color !== own)];
  const portals = house.portals.map((place, i) => {
    const group = i === 0 ? model : model.clone();
    group.position.z = place.z;
    hall.add(group);
    const color = cloths[i % cloths.length] ?? own;
    if (!place.opens) {
      const cloth = new Mesh(new PlaneGeometry(9, 6.8), new MeshStandardMaterial({ map: batik(own === BATIK[2] ? BATIK[1] : BATIK[2], 5, 4), roughness: 0.75 }));
      cloth.position.set(0, 3.2, place.z);
      hall.add(cloth);
      return { place, group, halves: [] };
    }
    const material = new MeshStandardMaterial({ map: batik(color, 1.35, 4), roughness: 0.7, side: 2 });
    const halves = [-1, 1].map((side) => {
      const half = new Group();
      half.position.set(side * 1.24, 2.25, place.z);
      const folds = new PlaneGeometry(1.25, 4.5, 90, 1);
      const points = folds.getAttribute("position");
      for (const p of range(points.count)) points.setZ(p, Math.sin((points.getX(p) + 0.625) * 31.4) * 0.028);
      folds.computeVertexNormals();
      const mesh = new Mesh(folds, material);
      mesh.position.x = -side * 0.62;
      half.add(mesh);
      hall.add(half);
      return half;
    });
    return { place, group, halves };
  });

  // Photos come from the page itself, two rooms before the guest gets to them.
  const photos = new TextureLoader();
  const waiting: { room: number; load: () => void }[] = [];
  const FRAME = { ratio: 666 / 512, inX: 1 - (2 * 74) / 512, inY: 1 - (2 * 74) / 666 };
  const framed = (src: string, room: number, w: number): Group => {
    const group = new Group();
    const h = w * FRAME.ratio;
    const back = new Mesh(new PlaneGeometry(w * 0.96, h * 0.96), dark);
    back.position.z = -0.05;
    const [pw, ph] = [w * FRAME.inX + 0.02, h * FRAME.inY + 0.02];
    const print = new MeshBasicMaterial({ color: 0x1d0d06 });
    const face = new Mesh(new PlaneGeometry(pw, ph), print);
    face.position.z = -0.042;
    group.add(back, face);
    panel(group, "frame", w, h, 0, 0, 0, true);
    waiting.push({
      room,
      load: () => void photos.load(src, (texture) => {
        const { width, height } = texture.image as HTMLImageElement;
        const [shape, wanted] = [width / height, pw / ph];
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 8;
        if (shape > wanted) {
          texture.repeat.set(wanted / shape, 1);
          texture.offset.set((1 - wanted / shape) / 2, 0);
        } else {
          // Faces are in the upper part of a tall photo.
          texture.repeat.set(1, shape / wanted);
          texture.offset.set(0, (1 - shape / wanted) * 0.65);
        }
        print.map = texture;
        print.color.setRGB(0.6, 0.56, 0.52);
        print.needsUpdate = true;
      }),
    });
    return group;
  };
  for (const { room, z, side, photos: [src] } of house.walls) {
    if (!src) continue;
    const picture = framed(src, room, 1.42);
    picture.position.set(side * 3.1, 2.42, z);
    picture.rotation.y = (-side * Math.PI) / 2;
    hall.add(picture);
    for (const beside of [-1, 1]) panel(hall, "door", 0.5, 3.4, side * 3.2, 2.9, z + beside * 1.25, false, 4).rotation.y = (-side * Math.PI) / 2;
  }
  /** x, height, how far in and how wide, for up to five photos; the first is the largest. */
  const PLACES = [[-0.33, 2.72, 3, 0.62], [0.36, 2.42, 3.3, 0.52], [-0.4, 1.86, 3.6, 0.54], [0.36, 1.62, 4, 0.55], [0.42, 3.38, 4.2, 0.62]] as const;
  const hanging: { group: Group; x: number; room: number; index: number }[] = [];
  const HOOKS = 5.1;
  for (const { room, z, photos: list } of house.galleries)
    list.slice(0, PLACES.length).forEach((src, index) => {
      const [x, y, deep, w] = PLACES[index] ?? PLACES[0];
      const place = list.length === 1 ? 0 : x;
      const group = new Group();
      const picture = framed(src, room, list.length === 1 ? 0.95 : w);
      picture.position.y = y - HOOKS;
      group.add(picture);
      const thread = HOOKS - y - (w * FRAME.ratio) / 2;
      const threads = new Timber();
      for (const side of [-1, 1]) threads.box(gold, 0.006, thread, 0.006, side * w * 0.4, -thread / 2, -0.02);
      threads.into(group);
      group.position.set(place, HOOKS, z - deep);
      hall.add(group);
      hanging.push({ group, x: place || 0.4, room, index });
    });

  // The seat of honor, between state umbrellas.
  const seat = house.end + 1.25;
  {
    const cushion = new MeshStandardMaterial({ color: 0x0b3a2e, roughness: 0.85 });
    timber.box(teak, 4.2, 0.24, 2.6, 0, 0.12, house.end + 1.3);
    timber.box(teak, 1.62, 0.12, 0.62, 0, 0.56, seat);
    timber.box(cushion, 1.5, 0.42, 0.05, 0, 0.86, seat - 0.31);
    const pad = new Mesh(new CapsuleGeometry(0.09, 1.36, 6, 16), cushion);
    pad.rotation.z = Math.PI / 2;
    pad.scale.set(1, 1, 3);
    pad.position.set(0, 0.66, seat);
    hall.add(pad);
    panel(hall, "crest", 1.8, 0.78, 0, 1.3, seat - 0.27, true);
    const cloth = [0xc08a34, 0x7a1420].map((color, i) => new MeshStandardMaterial({ color, metalness: i ? 0.1 : 0.7, roughness: 0.4, side: 2 }));
    for (const side of [-1, 1]) {
      for (const z of [-0.26, 0.26]) baluster(hall, side * 0.76, 0.24, 0.52, seat + z, 0.04);
      baluster(hall, side * 0.79, 0.6, 1, seat + 0.24, 0.03);
      const arm = new Mesh(new CapsuleGeometry(0.035, 0.46, 6, 12), gold);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(side * 0.79, 1.02, seat);
      hall.add(arm);
      const [x, z] = [side * 1.02, seat - 0.5];
      baluster(hall, x, 0.24, 2.5, z, 0.018);
      for (const tier of range(3)) {
        const [reach, y] = [0.4 - tier * 0.1, 1.95 + tier * 0.24];
        const shade = new Mesh(new ConeGeometry(reach, 0.17, 24, 1, true), cloth[tier % 2]);
        shade.position.set(x, y + 0.1, z);
        const fringe = new Mesh(new CylinderGeometry(reach, reach, 0.075, 24, 1, true), gold);
        fringe.position.set(x, y - 0.02, z);
        hall.add(shade, fringe);
      }
    }
  }

  // Lamps on both sides of the way.
  {
    const spot = paint(128, 128, (c) => {
      const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      fade.addColorStop(0, "rgba(255,255,255,1)");
      fade.addColorStop(0.2, "rgba(255,255,255,.45)");
      fade.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = fade;
      c.fillRect(0, 0, 128, 128);
    });
    const halo = new SpriteMaterial({ map: spot, color: new Color(1.1, 0.55, 0.2), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 });
    const places = house.lamps.flatMap((z) => [-1, 1].map((side) => v(side * 1.3, 3.5, z)));
    const bulbs = new InstancedMesh(new SphereGeometry(0.1, 18, 12), new MeshBasicMaterial({ color: new Color(3.2, 1.9, 0.85) }), places.length);
    const caps = new InstancedMesh(new ConeGeometry(0.16, 0.13, 8), gold, places.length);
    bulbs.frustumCulled = caps.frustumCulled = false;
    const matrix = new Matrix4();
    places.forEach((at, i) => {
      bulbs.setMatrixAt(i, matrix.compose(at, new Quaternion(), v(1, 1.25, 1)));
      caps.setMatrixAt(i, matrix.makeTranslation(at.x, at.y + 0.17, at.z));
      timber.box(gold, 0.012, 1.6, 0.012, at.x, at.y + 0.95, at.z);
      const light = new Sprite(halo);
      light.scale.setScalar(1.1);
      light.position.copy(at);
      hall.add(light);
    });
    hall.add(bulbs, caps);
  }
  timber.into(hall);

  // Light: behind the doors at first, then with the guest.
  const behindDoors = new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, t: time },
    vertexShader: "varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec2 u; uniform float k, t; void main() { vec2 p = (u - vec2(.5, .42)) * vec2(1., 1.15); float d = length(p) * 2.; float f = .94 + .06 * sin(t * 2.1) * sin(t * 3.7 + 1.); vec3 c = mix(vec3(1.75, .9, .3), vec3(.42, .12, .025), smoothstep(0., .95, d)); gl_FragColor = vec4(c * f, k * (1. - smoothstep(.7, .98, u.y)) * smoothstep(.02, .12, u.x) * (1. - smoothstep(.88, .98, u.x))); }",
  });
  const lampRoom = new Mesh(new PlaneGeometry(3.2, 4.3), behindDoors);
  lampRoom.position.set(0, 2.1, -0.35);
  const spill = new SpotLight(0xffb060, 0, 16, 0.62, 0.5, 1.4);
  spill.position.set(0, 4.4, -3.4);
  spill.target.position.set(0, 0, 1.7);
  spill.castShadow = true;
  spill.shadow.mapSize.set(1536, 1536);
  spill.shadow.camera.near = 1;
  spill.shadow.bias = -0.0006;
  const front = new SpotLight(0xffd2a0, 0, 18, 0.5, 0.8, 1.2);
  front.position.set(-2.6, 5.6, 5.4);
  front.target.position.set(0, 1.9, 0);
  const moon = new DirectionalLight(0x8ea6e0, 0.35);
  moon.position.set(4, 5, 6);
  const [ahead, near] = [new PointLight(0xffc582, 0, 14, 1.3), new PointLight(0xffb070, 0, 9, 1.3)];
  const wash = new SpotLight(0xffe0b0, 0, 14, 0.6, 0.9, 1);
  scene.add(gate, hall, floor, lampRoom, spill, spill.target, front, front.target, moon, ahead, near, wash, wash.target, new AmbientLight(0xffd9a8, 0.05));

  // Dust in the light, in a box that goes along with the guest.
  const DUST = 260;
  const dustPlaces = new BufferGeometry();
  dustPlaces.setAttribute("position", new BufferAttribute(Float32Array.from({ length: DUST * 3 }, (_, i) => (i % 3 === 0 ? (random() - 0.5) * 4 : i % 3 === 1 ? random() * 4.4 : random() * 9)), 3));
  dustPlaces.setAttribute("own", new BufferAttribute(Float32Array.from({ length: DUST }, random), 1));
  const dustLook = { k: { value: 0.4 }, h: { value: 800 }, z: { value: 0 } };
  const dust = new Points(dustPlaces, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { t: time, ...dustLook },
    vertexShader: "attribute float own; uniform float t, h, z; varying float a; void main() { vec3 p = position; p.y = mod(p.y + t * (.03 + own * .05), 4.4); p.x += sin(t * .3 + own * 40.) * .2; p.z = z - mod(z + p.z, 9.); vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp((.006 + own * .012) * h / -m.z * 2., 1., 14.); a = (.35 + .65 * sin(t * (.6 + own) + own * 60.)) * smoothstep(.3, 1.5, -m.z); }",
    fragmentShader: "uniform float k; varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1.4, .85, .4) * max(a, 0.) * k * pow(max(1. - d, 0.), 2.), 1.); }",
  }));
  dust.frustumCulled = false;
  scene.add(dust);

  const picture = finish(renderer);
  let share = 1;
  let distance = 8;
  let seen = { w: 0, h: 0 };
  const resize = () => {
    const [w, h] = [window.innerWidth, window.innerHeight];
    // The keyboard of a phone takes half the screen; the house stays as it is behind it.
    if (w === seen.w && h < seen.h && document.activeElement?.matches("input, textarea, select")) return;
    seen = { w, h };
    const ratio = Math.min(window.devicePixelRatio, 1.75) * share;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    const [pw, ph] = [Math.round(w * ratio), Math.round(h * ratio)];
    picture.resize(pw, ph);
    dustLook.h.value = ph;
    camera.aspect = w / h;
    distance = Math.max(7.9, 1.6 / (HALF_VIEW * camera.aspect));
    camera.updateProjectionMatrix();
  };

  const last = rooms.length;
  const next = nav.querySelector<HTMLButtonElement>("[data-tour-next]");
  const dots = [...nav.querySelectorAll<HTMLAnchorElement>("a")];
  const wanted = () => 1 + inside.scrollTop / Math.max(1, inside.clientHeight);
  const goTo = (room: number) => {
    inside.scrollTo({ top: (room - 1) * inside.clientHeight, behavior: "instant" });
  };
  let shown = 0;
  const nextWord = next?.dataset.tourNext ?? "";
  const show = (room: number) => {
    if (room === shown) return;
    shown = room;
    dots.forEach((dot, i) => {
      if (i === room - 1) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    });
    if (next) {
      const name = rooms[room]?.dataset.name;
      const label = document.createElement("span");
      label.textContent = name ? `${nextWord}: ${name}` : nextWord;
      next.replaceChildren(label);
      next.style.visibility = room >= last ? "hidden" : "";
    }
    for (let i = waiting.length - 1; i >= 0; i--) if ((waiting[i]?.room ?? 0) <= room + 2) waiting.splice(i, 1)[0]?.load();
  };

  let [openedAt, walked, pace, before, slow, stopped] = [-1, 1, 0, 0, 0.016, false];
  /** The room to be in when the doors are left behind; somebody who was here before starts there. */
  if (isInside) [openedAt, walked] = [-99, firstRoom + 1];
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const began = performance.now() / 1000;
  const [eye, look, ahead3, source] = [v(0, 0, 0), v(0, 0, 0), v(0, 0, 0), v(0, 0, 0)];
  let request = 0;
  let skipped = false;

  const draw = (now: number) => {
    if (stopped) return;
    request = window.requestAnimationFrame(draw);
    const t = now / 1000;
    const still = main.dataset.inside !== undefined && Math.abs(pace) < 0.004;
    // Somebody who reads or writes needs no more than half of the pictures.
    skipped = still && !skipped;
    if (skipped) return;
    const step = Math.min(0.1, t - (before || t));
    before = t;
    time.value = t;
    const opened = openedAt === -1 ? 0 : openedAt < 0 ? 99 : t - openedAt;
    const isWalking = opened > 4.4;
    if (isWalking !== (main.dataset.inside !== undefined)) main.toggleAttribute("data-inside", isWalking);
    const target = isWalking ? Math.min(last, wanted()) : walked;
    const gap = target - walked;
    // Further than the next room the guest walks faster.
    const speed = Math.sign(gap) * Math.min(0.4 * Math.max(1, Math.abs(gap)), Math.abs(gap) * 1.7);
    pace += (speed - pace) * Math.min(1, step * 3.2);
    walked += pace * step;
    if (Math.abs(gap) < 0.0005 && Math.abs(pace) < 0.002) pace = 0;
    show(Math.round(Math.max(1, target)));
    rooms.forEach((room, i) => {
      const k = isWalking ? Math.min(1, Math.max(0, 1.3 - Math.abs(walked - i - 1) * 6.5)) : 0;
      room.style.opacity = k.toFixed(3);
      room.style.visibility = k > 0 ? "visible" : "hidden";
    });
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;

    const lit = smooth(0.2, 2.4, t - began);
    const [swing, enter] = [smooth(0.35, 3.1, opened), smooth(1.3, 5.2, opened)];
    doors.forEach((door, i) => {
      door.rotation.y = (i ? -1 : 1) * swing * 1.82;
    });
    const light = behindDoors.uniforms.k;
    if (light) light.value = lit * (1 - smooth(0.7, 2.4, opened));
    lampRoom.visible = opened < 2.5;
    hall.visible = opened > 0.01;
    gate.visible = walked < 1.5;
    for (const { place, group, halves } of portals) {
      const isNear = walked > place.from + 0.02 && walked < place.room + 1;
      group.visible = isNear;
      const k = smooth(place.room + 0.04, place.room + 0.44, walked);
      for (const half of halves) {
        half.scale.x = 1 - k * 0.86;
        half.visible = isNear;
      }
    }
    for (const { group, x, room, index } of hanging) {
      group.visible = Math.abs(walked - room) < 1;
      group.position.x = (x === 0.4 && index === 0 ? 0 : x) + Math.sign(x) * smooth(room + 0.02, room + 0.5, walked) * 0.95;
      group.rotation.z = Math.sin(t * 0.7 + index * 7) * 0.012;
    }
    spill.intensity = lit * (130 + swing * 110) * (1 - smooth(3, 4.6, opened));
    spill.shadow.autoUpdate = opened < 5;
    front.intensity = walked < 1.5 ? 18 + lit * 42 : 0;
    dustLook.k.value = lit * (0.5 + swing * 0.6);

    along(house.keys, walked, "eye", eye);
    along(house.keys, walked, "look", look);
    const yard = HALF_VIEW * distance * 0.77;
    const back = distance + 0.5 - smooth(0, 5, t - began) * 0.5;
    const footsteps = Math.min(1, Math.abs(pace) * 3) * 0.012 * Math.sin(t * 7.2);
    camera.position.set(Math.sin(t * 0.22) * 0.13 * (1 - enter * 0.7) + pointer.sx * 0.4 + eye.x * enter, yard + (eye.y - yard) * enter - pointer.sy * 0.2 + footsteps, back + (eye.z - back) * enter);
    source.set(0, 1.5, -1.2).lerp(look, enter);
    ahead3.copy(look).sub(eye).setY(0).normalize();
    look.set(pointer.sx * 0.1 + look.x * enter, yard + (look.y - yard) * enter, look.z * enter);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    source.project(camera);
    dustLook.z.value = camera.position.z + 0.5;
    const on = smooth(0.1, 1.8, opened);
    ahead.position.copy(eye).addScaledVector(ahead3, 3).setY(3.7);
    ahead.intensity = on * 9;
    near.position.copy(eye).addScaledVector(ahead3, 0.6).setY(3.3);
    near.intensity = on * 7;
    wash.position.copy(eye).addScaledVector(ahead3, 1.6).setY(4.3);
    wash.target.position.copy(eye).addScaledVector(ahead3, READING).setY(2.4);
    wash.intensity = on * 11;
    picture.render(scene, camera, source, 0.5 + swing * (1 - enter) * 0.75 - enter * 0.42);

    if (t - began < 3 || still || step >= 0.1) return;
    slow += (step - slow) * 0.03;
    if (slow > SLOW_S && share > COARSEST) {
      share *= COARSER;
      slow = 0.016;
      resize();
    } else if (slow > HOPELESS_S) leave();
  };

  const stop = () => {
    stopped = true;
    window.cancelAnimationFrame(request);
    window.removeEventListener("resize", resize);
    canvas.remove();
    renderer.dispose();
  };
  /** The page goes on as a long page, at the part the guest was reading. */
  function leave(): void {
    if (stopped) return;
    stop();
    for (const room of rooms) room.removeAttribute("style");
    main.removeAttribute("data-inside");
    giveUp();
    if (openedAt !== -1) rooms[Math.max(0, shown - 1)]?.scrollIntoView();
  }

  await arrived;
  resize();
  main.prepend(canvas);
  canvas.addEventListener("webglcontextlost", leave);
  // Everything once out of sight, so that nothing has to be prepared on the way.
  await renderer.compileAsync(scene, camera);
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    pointer.x = event.clientX / window.innerWidth - 0.5;
    pointer.y = event.clientY / window.innerHeight - 0.5;
  }, { passive: true });
  next?.addEventListener("click", () => {
    const room = Math.min(last, Math.round(wanted()) + 1);
    goTo(room);
    rooms[room - 1]?.focus({ preventScroll: true });
  });
  dots.forEach((dot, i) => dot.addEventListener("click", (event) => {
    event.preventDefault();
    goTo(i + 1);
  }));
  // A tap on a photo that hangs in the gallery opens it as it does on the page.
  const finger = new Raycaster();
  let tap = v(0, 0, 0);
  inside.addEventListener("pointerdown", ({ clientX, clientY }) => {
    tap = v(clientX, clientY, 0);
  });
  inside.addEventListener("click", (event) => {
    const room = event.target instanceof Element ? event.target.closest('[data-room="gallery"]') : null;
    if (!room || tap.distanceTo(v(event.clientX, event.clientY, 0)) > LONG_TAP_PX) return;
    finger.setFromCamera(new Vector2((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2), camera);
    const hit = hanging.filter(({ group }) => group.visible).map((photo) => ({ photo, at: finger.intersectObject(photo.group, true)[0]?.distance ?? Infinity })).sort((a, b) => a.at - b.at)[0];
    if (hit && hit.at < Infinity) document.querySelectorAll<HTMLElement>("#gallery .photo-card:not([aria-hidden])")[hit.photo.index]?.click();
  });

  show(walked);
  request = window.requestAnimationFrame(draw);
  return {
    open: () => {
      if (openedAt === -1) openedAt = performance.now() / 1000;
      goTo(1);
    },
    goTo: (room) => goTo(room + 1),
    stop,
  };
}

import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, Group, HemisphereLight, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, PMREMGenerator, PointLight, Points, Quaternion, Scene, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3 } from "three";
import type { House, Walk } from "../tour";
import { along, HALF_VIEW, type Key, random, range, smooth, Timber, v } from "./kit";
import { craft, FLOOR, stones } from "./minang-kit";
import { flameCloud } from "./tools";
import { type MakePlace, type Options, type Place, type RoomPlan, walkThrough } from "./walk";

/**
 * T-138: a day in a nagari. It starts in the morning in front of a rumah gadang and ends at night, and every room is another
 * place: the songket on the wall rolls up and the valley lies behind it, over the terraces, between cloths in the wind, along a
 * jetty at sunset, among photos that hang from umbrellas in the sky, through a ring of dancing plates with candles, and over a
 * lake full of lights to the pelaminan on the water. The camera never does the same twice.
 */
const WALL = -6.2;
const EYE = FLOOR + 1.55;
const CEILING = FLOOR + 3.35;
const WATER = -0.3;
/** One step of the terraces. */
const STEP = 0.62;

type Scenery = "hall" | "terrace" | "portrait" | "cloths" | "jetty" | "sky" | "barn" | "dance" | "candles" | "seat";
/** Pages of words go through these in turn; a long invitation comes back to the ones after the valley. */
const SHOWN: readonly Scenery[] = ["hall", "terrace", "cloths", "jetty", "barn", "dance", "candles"];
const AGAIN: readonly Scenery[] = ["cloths", "jetty", "barn", "dance"];
const LONG: Record<Scenery, number> = { hall: 7.5, terrace: 19, portrait: 9, cloths: 15, jetty: 14, sky: 15, barn: 14, dance: 14, candles: 15, seat: 9 };
const ON_WATER: readonly Scenery[] = ["jetty", "sky", "candles", "seat"];

type Stop = RoomPlan & { room: number; scenery: Scenery; /** What is looked at stands here; the guest some meters before it. */ z: number; side: 1 | -1 };
function plan(rooms: readonly RoomPlan[]) {
  const keys: Key[] = [];
  const stops: Stop[] = [];
  let [edge, words, portraits] = [1, 0, 0];
  const key = (at: number, eye: Vector3, look: Vector3, isStop = false) => keys.push({ at, eye, look, stops: isStop });
  rooms.forEach(({ kind, photos }, i) => {
    const room = i + 1;
    const scenery: Scenery = kind === "wall" ? "portrait" : kind === "gallery" ? "sky" : kind === "seat" ? "seat" : (SHOWN[words++] ?? AGAIN[(words - 1 - SHOWN.length) % AGAIN.length] ?? "cloths");
    const side = kind === "wall" && portraits++ % 2 ? -1 : 1;
    edge -= LONG[scenery];
    const z = edge;
    stops.push({ kind, photos, room, scenery, z, side });
    if (scenery === "hall") {
      key(room, v(0, EYE, -0.95), v(0, FLOOR + 1.72, WALL), true);
      key(room + 0.42, v(0, FLOOR + 1.75, WALL + 0.2), v(0, FLOOR + 1.1, WALL - 12));
    } else if (scenery === "terrace") {
      key(room, v(0, 7.6, z + 9), v(0, 4.6, z - 4), true);
      key(room + 0.5, v(2.6, 4.4, z + 1), v(0, 2, z - 9));
    } else if (scenery === "portrait") {
      key(room, v(side * 1.5, 1.7, z + 4.3), v(-side * 1.15, 1.66, z), true);
      key(room + 0.5, v(side * 1.9, 2.3, z + 0.4), v(side * 0.2, 2, z - 6));
    } else if (scenery === "cloths") {
      key(room, v(0, 1.6, z + 5.6), v(0, 2.3, z), true);
      key(room + 0.3, v(0.5, 1.15, z + 1), v(0, 2, z - 6));
      key(room + 0.62, v(-0.6, 3.4, z - 5), v(0, 1.4, z - 15));
    } else if (scenery === "jetty") {
      key(room, v(0, 1.9, z + 6), v(0, 1.75, z), true);
      key(room + 0.5, v(1.2, 1.7, z - 1), v(0, 3, z - 9));
    } else if (scenery === "sky") {
      key(room, v(0, 6.2, z + 6), v(0, 6.3, z), true);
      key(room + 0.5, v(0, 7.8, z - 1), v(0, 2.5, z - 11));
    } else if (scenery === "barn") {
      key(room, v(-0.6, 1.25, z + 6.4), v(0, 2.3, z), true);
      key(room + 0.5, v(3.4, 2.6, z + 0.5), v(0, 1.7, z - 8));
    } else if (scenery === "dance") {
      key(room, v(0, 1.9, z + 5.4), v(0, 1.9, z), true);
      key(room + 0.45, v(0, 1.3, z), v(0, 2.2, z - 7));
    } else if (scenery === "candles") {
      key(room, v(0, 1.15, z + 6), v(0, 1.75, z), true);
      key(room + 0.5, v(-0.9, 0.55, z), v(0, 1.8, z - 9));
    } else key(room, v(0, 1.95, z + 7.2), v(0, 1.62, z), true);
  });
  return { keys, stops, end: edge };
}

/** The sky and the light over the day: 0 when the guest is in the house, 1 at the end. */
const DAY = [
  { at: 0, top: 0x1f6590, mid: 0x86bccb, low: 0xffdca0, sun: 0xffdf9f, power: 3.3, all: 1.25, stars: 0, hill: 0x3f7a4a, from: [-0.6, 0.62, 0.75] },
  { at: 0.28, top: 0x1f6fb0, mid: 0x7fc0dd, low: 0xe9efcf, sun: 0xfff0d0, power: 3.4, all: 1.35, stars: 0, hill: 0x3c7c48, from: [-0.45, 0.85, 0.1] },
  { at: 0.52, top: 0x39619b, mid: 0xee9c62, low: 0xffc763, sun: 0xffa648, power: 3.2, all: 1, stars: 0, hill: 0x47603f, from: [-0.16, 0.17, -1] },
  { at: 0.68, top: 0x1b2358, mid: 0x93477a, low: 0xf2703f, sun: 0xff6a34, power: 1.3, all: 0.75, stars: 0.25, hill: 0x2c3550, from: [-0.12, 0.035, -1] },
  { at: 0.82, top: 0x060b24, mid: 0x152252, low: 0x3f3a6e, sun: 0x8fa8ee, power: 0.7, all: 0.5, stars: 1, hill: 0x10182f, from: [0.35, 0.5, -0.9] },
  { at: 1, top: 0x04071a, mid: 0x0f1a44, low: 0x30305f, sun: 0x8fa8ee, power: 0.7, all: 0.45, stars: 1, hill: 0x0c1226, from: [0.35, 0.55, -0.9] },
] as const;

const nagari: MakePlace = ({ main, renderer, rooms, time, height, photo }) => {
  const day = plan(rooms);
  const last = rooms.length;
  const { CLOTH, DARK, GOLD, std, wood, gold, brass, teak, redwood, shade, velvet, night, goldCloth, sameSize, carvedRed, carvedGreen, woven, sheet, turned, folds, inWind, roof, tongues, beadAt, beads, cloths, gonjong, umbrella, house, barn, palms, marawa, pelaminan } = craft(main, time);
  const scene = new Scene();
  const fog = new Fog(0xffdca0, 24, 95);
  scene.fog = fog;

  // ---- The sky, and three rows of hills under it that go along with the guest.
  const sky = { top: { value: new Color() }, mid: { value: new Color() }, low: { value: new Color() }, glow: { value: new Color() }, from: { value: new Vector3(0, 1, 0) }, stars: { value: 0 }, t: time };
  const SKY_COLOR = `uniform vec3 top, mid, low, glow, from; uniform float stars, t;
    vec3 skyAt(vec3 d) { float h = max(d.y, 0.); vec3 c = mix(low, mid, smoothstep(0., .2, h)); c = mix(c, top, smoothstep(.12, .75, h)); float s = max(dot(d, normalize(from)), 0.); return c + glow * (pow(s, 7.) * .22 + pow(s, 90.) * .5); }`;
  const dome = new Mesh(new SphereGeometry(200, 40, 24), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: sky,
    vertexShader: "varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; ${SKY_COLOR}
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
      void main() {
        vec3 n = normalize(d); vec3 c = skyAt(n); vec3 f = normalize(from);
        float s = dot(n, f); c += glow * smoothstep(.9991, .9995, s) * 5.;
        vec2 p = n.xz / (n.y + .12) * 1.5 + t * .006; float cloud = noise(p * 1.6) * .5 + noise(p * 3.7) * .28 + noise(p * 9.) * .16 + noise(p * 21.) * .06;
        cloud = smoothstep(.5, .82, cloud) * smoothstep(.02, .22, n.y); vec3 lit = mix(mid, low, .45) * 1.15 + glow * (.1 + .35 * pow(max(s, 0.), 3.));
        c = mix(c, lit, cloud * .75);
        vec2 g = vec2(atan(n.x, n.z) * 70., n.y * 90.); vec2 cell = floor(g); float r = hash(cell); vec2 off = fract(g) - .5 - (vec2(hash(cell + 3.), hash(cell + 9.)) - .5) * .6;
        c += stars * (1. - cloud) * step(.86, r) * smoothstep(.16 * (r - .84) * 8., 0., length(off)) * (.5 + .5 * sin(t * (1. + r * 3.) + r * 90.)) * vec3(1.5, 1.45, 1.3) * smoothstep(.02, .2, n.y);
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  dome.frustumCulled = false;
  scene.add(dome);
  const hills = [[150, 30, 0.35, 5], [110, 17, 0.6, 9], [78, 8.5, 0.85, 15]].map(([far = 100, tall = 10, near = 0.5, turns = 8], row) => {
    const AROUND = 300;
    const [places, faces] = [[] as number[], [] as number[]];
    for (const i of range(AROUND + 1)) {
      const a = (i / AROUND) * Math.PI * 2;
      // Two volcanoes stand behind the valley.
      const cone = row ? 0 : Math.max(Math.exp(-(((a - 4.35) / 0.2) ** 2)) * 1.15, Math.exp(-(((a - 5.15) / 0.16) ** 2)) * 0.85);
      const top = tall * (0.3 + 0.2 * Math.sin(a * turns + row) + 0.11 * Math.sin(a * turns * 2.7 + 2) + 0.045 * Math.sin(a * turns * 9) + cone);
      places.push(Math.cos(a) * far, top, Math.sin(a) * far, Math.cos(a) * far, -12, Math.sin(a) * far);
      if (i < AROUND) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(places, 3));
    shape.setIndex(faces);
    const hill = { value: new Color() };
    const mesh = new Mesh(shape, new ShaderMaterial({
      side: DoubleSide, uniforms: { ...sky, hill, near: { value: near } },
      vertexShader: "varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec3 p; uniform vec3 hill; uniform float near; ${SKY_COLOR} void main() { float mist = smoothstep(${(tall * 0.75).toFixed(1)}, -1., p.y); vec3 air = mix(mid, low, .6); gl_FragColor = vec4(mix(mix(air, hill, near), low, mist * (1. - near * .45)), 1.); }`,
    }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, hill };
  });

  // ---- The land: a flat yard, terraces on both sides of the way, and lakes.
  const lakes = day.stops.flatMap((stop, i) => {
    if (!ON_WATER.includes(stop.scenery)) return [];
    const [before, after] = [day.stops[i - 1], day.stops[i + 1]];
    // The shore is behind the guest, and one lake goes on into the next.
    return [[stop.z + (before && ON_WATER.includes(before.scenery) ? LONG[stop.scenery] : 7), !after ? stop.z - 90 : ON_WATER.includes(after.scenery) ? after.z : stop.z - 5] as const];
  });
  const isWater = (z: number) => lakes.some(([from, to]) => z < from && z > to);
  const wetAt = (z: number) => [-3, -1.5, 0, 1.5, 3].reduce((sum, d) => sum + (isWater(z + d) ? 0.2 : 0), 0);
  const landAt = (x: number, z: number): number => {
    const wobble = Math.sin(z * 0.21) * 1.6 + Math.sin(z * 0.083 + 2) * 2.2 + Math.sin(x * 0.13 + z * 0.05) * 1.1;
    const wet = wetAt(z);
    const start = z > -7 ? 15 : 3.2 + wet * 17;
    const q = Math.max(0, Math.abs(x) - start + wobble * 0.5) * (0.24 + 0.05 * Math.sin(z * 0.06));
    const steps = q / STEP;
    const terrace = STEP * (Math.floor(steps) + smooth(0.84, 1, steps - Math.floor(steps)));
    return Math.min(terrace, 15) - wet * 2.2 * (1 - smooth(14, 22, Math.abs(x)));
  };
  {
    const [NEAR, FAR] = [22, -Math.max(70, -day.end + 75)];
    const [ACROSS, DEEP] = [230, Math.round((NEAR - FAR) / 0.55)];
    const [places, faces] = [[] as number[], [] as number[]];
    for (const j of range(DEEP + 1))
      for (const i of range(ACROSS + 1)) {
        const u = (i / ACROSS) * 2 - 1;
        const [x, z] = [Math.sign(u) * (Math.abs(u) * 18 + Math.abs(u) ** 4 * 52), NEAR + ((FAR - NEAR) * j) / DEEP];
        places.push(x, landAt(x, z), z);
      }
    for (const j of range(DEEP)) for (const i of range(ACROSS)) {
      const q = j * (ACROSS + 1) + i;
      faces.push(q, q + 1, q + ACROSS + 1, q + 1, q + ACROSS + 2, q + ACROSS + 1);
    }
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(places, 3));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    const earth = std(null, { roughness: 0.95 });
    earth.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp = position;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 wp; float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }")
        .replace("#include <map_fragment>", `
          float level = floor(wp.y / ${STEP} + .04); float up = fract(wp.y / ${STEP} + .04); float riser = smoothstep(.07, .14, up) * step(.02, wp.y);
          float kind = hash(vec2(level, floor(wp.z / 17. + level * .37))); float fine = noise(wp.xz * 9.) * .5 + noise(wp.xz * 31.) * .5; float rows = .5 + .5 * sin(wp.z * 15. + sin(wp.x * .7) * 2.);
          vec3 young = mix(vec3(.10, .27, .035), vec3(.27, .46, .07), rows * .6 + fine * .4); vec3 ripe = mix(vec3(.42, .27, .04), vec3(.66, .47, .1), rows * .5 + fine * .5);
          vec3 field = mix(young, ripe, smoothstep(.55, .75, kind)); vec3 bank = mix(vec3(.05, .1, .02), vec3(.15, .19, .05), fine);
          vec3 lawn = mix(vec3(.12, .24, .04), vec3(.25, .38, .08), fine);
          diffuseColor.rgb = wp.y < .02 ? lawn : mix(field, bank, riser); if (wp.y < ${WATER}) diffuseColor.rgb = vec3(.06, .08, .05);`);
    };
    const land = new Mesh(shape, earth);
    land.receiveShadow = true;
    land.frustumCulled = false;
    scene.add(land);
  }
  // Rice beside the way, moving in the wind.
  {
    const blade = new BufferGeometry();
    const points: number[] = [];
    for (const k of range(6)) {
      const [a, lean, tall] = [k * 1.05, 0.1 + (k % 3) * 0.05, 0.34 + (k % 2) * 0.12];
      const [c, n] = [Math.cos(a), Math.sin(a)];
      points.push(-n * 0.013, 0, c * 0.013, n * 0.013, 0, -c * 0.013, c * lean, tall, n * lean);
    }
    blade.setAttribute("position", new Float32BufferAttribute(points, 3));
    blade.setAttribute("normal", new Float32BufferAttribute(points.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const spots: Vector3[] = [];
    for (let tries = 0; tries < 30000 && spots.length < 5200; tries++) {
      const [x, z] = [(random() > 0.5 ? 1 : -1) * (1.7 + random() ** 1.5 * 11), -8 + random() * (day.end + 8)];
      const y = landAt(x, z);
      if (y > -0.05 && Math.abs(landAt(x + 0.3, z) - y) < 0.05 && Math.abs(landAt(x - 0.3, z) - y) < 0.05 && (y > 0.1 || random() < 0.35)) spots.push(v(x, y, z));
    }
    const look = inWind(std(null, { side: DoubleSide, roughness: 0.8 }), "vec3 at = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float gust = sin(uTime * 1.5 + at.x * .5 + at.z * .35) + .5 * sin(uTime * 3.7 + at.x * 2.); transformed.x += gust * position.y * .16; transformed.z += gust * position.y * .07;");
    const rice = new InstancedMesh(blade, look, spots.length);
    const [matrix, turn, tint] = [new Matrix4(), new Quaternion(), new Color()];
    spots.forEach((at, i) => {
      turn.setFromAxisAngle(v(0, 1, 0), random() * 6);
      const size = 0.9 + random() * 0.7;
      rice.setMatrixAt(i, matrix.compose(at, turn, v(size, size, size)));
      rice.setColorAt(i, tint.setHSL(0.16 + random() * 0.1, 0.62, 0.27 + random() * 0.14));
    });
    rice.frustumCulled = false;
    scene.add(rice);
  }
  // Water: the sky upside down, broken by small waves.
  const lake = new Mesh(new PlaneGeometry(190, -day.end + 110), new ShaderMaterial({
    uniforms: { ...sky, eye: { value: v(0, 0, 0) } },
    vertexShader: "varying vec3 p; void main() { p = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }",
    fragmentShader: `varying vec3 p; uniform vec3 eye; ${SKY_COLOR}
      vec2 wave(vec2 q) { return vec2(sin(q.x * 1.9 + t * .9 + sin(q.y * 1.3 + t * .4)) + .6 * sin(q.x * 5.1 - t * 1.3 + q.y * 2.3) + .35 * sin(q.x * 11. + q.y * 7. + t * 2.), sin(q.y * 2.3 - t * .8 + sin(q.x * 1.1 - t * .5)) + .6 * sin(q.y * 6.1 + t * 1.5 - q.x * 1.7) + .35 * sin(q.y * 13. - q.x * 5. - t * 2.3)); }
      void main() { vec3 d = p - eye; float far = length(d); d /= far; vec2 w = wave(p.xz) * .035 / (1. + far * .035); vec3 n = normalize(vec3(w.x, 1., w.y)); vec3 r = reflect(d, n); r.y = abs(r.y); float f = .12 + .88 * pow(1. - max(dot(-d, n), 0.), 3.5);
        vec3 c = mix(mix(top, mid, .35) * .32, skyAt(r), f); float s = max(dot(r, normalize(from)), 0.); c += glow * (pow(s, 240.) * 2.6 + pow(s, 40.) * .18); gl_FragColor = vec4(mix(c, low, smoothstep(45., 110., far)), 1.); }`,
  }));
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(0, WATER, day.end / 2 - 40);
  scene.add(lake);

  // ---- The yard and the house on its posts.
  const yard = new Group();
  const paving = stones();
  paving.repeat.set(1, 8);
  const path = new Mesh(new PlaneGeometry(2.3, 34), std(paving, { roughness: 0.95 }));
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.015, 4 + 17);
  path.receiveShadow = true;
  yard.add(path);
  const { roofs, leaves } = house(yard);
  for (const side of [-1, 1]) {
    const store = barn();
    store.position.set(side * 8.4, 0, 3.4);
    store.rotation.y = -side * 0.35;
    yard.add(store);
  }
  palms(yard, [[-12.5, -5, 8.5], [-9.2, -9, 10.5], [-15.5, 2, 7.5], [12, -6, 9.5], [9, -10, 11], [15.2, 0, 8], [-19, -6, 9], [19.5, -8, 10]]);
  // The tall flags along the way.
  marawa(yard, [-1, 1].flatMap((side) => range(4).map((i) => v(side * (2.1 + i * 0.5), 0, 4.6 + i * 1.5))));
  scene.add(yard);

  const hanging: { group: Group; index: number; room: number; phase: number; place: (wide: number, arrived: number) => void }[] = [];
  const frameOf = (parent: Object3D, src: string, room: number, w: number, h: number, edge: number) => {
    const print = new MeshBasicMaterial({ color: 0x3a1a14, side: DoubleSide });
    const face = new Mesh(new PlaneGeometry(w, h), print);
    const bars = new Timber();
    for (const side of [-1, 1]) {
      bars.box(gold, edge, h + edge * 2, 0.05, side * (w / 2 + edge / 2), 0, 0);
      bars.box(gold, w, edge, 0.05, 0, side * (h / 2 + edge / 2), 0);
      bars.box(velvet, edge * 0.34, h + edge * 0.9, 0.056, side * (w / 2 + edge / 2), 0, 0);
      bars.box(velvet, w + edge * 0.4, edge * 0.34, 0.056, 0, side * (h / 2 + edge / 2), 0);
    }
    bars.into(parent);
    parent.add(face);
    photo(src, room, print, w / h);
    return face;
  };

  // ---- Fire: every flame of torches, candles and plates is a point of one cloud.
  const flames: { at: Vector3; size: number }[] = [];
  const torch = (parent: Object3D, wood_: Timber, x: number, y: number, z: number, tall: number) => {
    wood_.box(teak, 0.06, tall, 0.06, x, y + tall / 2, z);
    turned(parent, brass, [[0, 0], [0.05, 0], [0.11, 0.12], [0.12, 0.17], [0, 0.15]], x, y + tall - 0.02, z);
    flames.push({ at: v(parent.position.x + x, parent.position.y + y + tall + 0.28, parent.position.z + z), size: 0.34 });
  };

  // ---- Every place on the way.
  const places = new Map<number, Group>();
  const moves: ((walked: number, t: number, wide: number) => void)[] = [];
  const plates: { group: Group; room: number; list: { ring: number; a: number; mesh: InstancedMesh; flame: number; i: number }[] }[] = [];
  const windy = "float down = .5 - uv.y; float free = clamp(1. - uv.y, 0., 1.); transformed.z += (sin(uTime * 1.7 + w.x * 1.3 + w.z * .7 - uv.y * 3.) * .34 + sin(uTime * 2.9 + w.x * 3.1 + w.z) * .1) * free * free; transformed.x += sin(uTime * 1.1 + w.z) * .09 * free;";
  const flown = [CLOTH, "#123f35", "#3a1640", DARK].map((ground) => inWind(woven(ground), windy));
  const wavy = (w: number, h: number) => new PlaneGeometry(w, h, 18, 22);
  let sunken = 0;
  for (const { scenery, photos, room, z, side } of day.stops) {
    const here = new Group();
    here.position.z = z;
    places.set(room, here);
    scene.add(here);
    const wooden = new Timber();
    if (scenery === "hall") {
      // One room of the house. What hangs in front of the guest is rolled up later, and there is the valley.
      here.position.set(0, 0, 0);
      const [W, OPEN] = [5.2, 1.5];
      const floorWood = wood.clone();
      floorWood.rotation = Math.PI / 2;
      floorWood.repeat.set(3, 2);
      const planks = new Mesh(new PlaneGeometry(W * 2, -WALL), std(floorWood, { color: new Color(2.7, 2.1, 1.6), roughness: 0.42 }));
      planks.rotation.x = -Math.PI / 2;
      planks.position.set(0, FLOOR, WALL / 2);
      here.add(planks);
      for (const [dz, lean] of [[WALL * 0.75, 1], [WALL * 0.25, -1]] as const) {
        const half = new Mesh(new PlaneGeometry(W * 2, 3.55), shade.clone());
        half.material.side = DoubleSide;
        half.position.set(0, CEILING + 0.85, dz);
        half.rotation.x = Math.PI / 2 - lean * 0.5;
        here.add(half);
      }
      for (const x of range(6)) wooden.box(redwood, 0.13, 0.16, -WALL, -4.75 + x * 1.9, CEILING + 0.05, WALL / 2);
      for (const e of [-1, 1]) {
        for (const [a, b] of [[OPEN, 2.35], [3.55, W]] as const) {
          for (const [material, low, high] of [[carvedRed, 0, 1.05], [carvedGreen, 1.05, 2.55], [carvedRed, 2.55, 3.35]] as const) sheet(here, sameSize(material, (b - a) / ((high - low) * 2)), b - a, high - low, (e * (a + b)) / 2, FLOOR + (low + high) / 2, WALL);
          for (const y of [1.05, 2.55]) wooden.box(gold, b - a, 0.06, 0.08, (e * (a + b)) / 2, FLOOR + y, WALL + 0.02);
        }
        sheet(here, sameSize(carvedRed, 0.75), 1.2, 0.8, e * 2.95, FLOOR + 0.4, WALL);
        sheet(here, sameSize(carvedRed, 0.75), 1.2, 0.8, e * 2.95, FLOOR + 2.95, WALL);
        for (const x of [2.35, 3.55]) wooden.box(gold, 0.09, 1.85, 0.16, e * x, FLOOR + 1.68, WALL + 0.03);
        for (const y of [0.8, 2.55]) wooden.box(gold, 1.4, 0.09, 0.2, e * 2.95, FLOOR + y, WALL + 0.04);
        for (const i of range(6)) wooden.box(redwood, 0.03, 0.34, 0.03, e * (2.5 + i * 0.18), FLOOR + 1, WALL + 0.02);
        wooden.box(gold, 0.14, 3.35, 0.2, e * OPEN, FLOOR + 1.67, WALL + 0.02);
        const drape = new Mesh(folds(0.62, 3.2, 5, 0.045), goldCloth);
        drape.position.set(e * 1.62, FLOOR + 1.65, WALL + 0.36);
        here.add(drape);
        wooden.box(redwood, 0.1, CEILING + 1.6 - FLOOR, -WALL, e * W, (CEILING + 1.6 + FLOOR) / 2, WALL / 2);
        range(3).forEach((tier) => {
          const pad = new Mesh(new CapsuleGeometry(0.1, 0.42, 5, 14), [velvet, goldCloth, night][tier % 3]);
          pad.rotation.z = Math.PI / 2;
          pad.scale.z = 1.5;
          pad.position.set(e * 1.25, FLOOR + 0.13 + tier * 0.19, WALL + 1.05);
          here.add(pad);
        });
      }
      tongues(here, 37, (i) => ({ at: v(-4.86 + i * 0.27, CEILING - 0.08, WALL + 0.24) }));
      wooden.box(gold, 3.6, 0.08, 0.1, 0, FLOOR + 3.24, WALL + 0.36);
      beads(here, range(4).map((i) => [v(-1.7 + i * 0.85, FLOOR + 2.95, WALL + 0.5), v(-0.85 + i * 0.85, FLOOR + 2.95, WALL + 0.5), 0.2] as const));
      const hung = new Group();
      hung.position.set(0, FLOOR + 3.25, WALL + 0.3);
      sheet(hung, cloths[0] ?? velvet, 2.5, 3.05, 0, -1.525, 0);
      here.add(hung);
      const roll = new Mesh(new CylinderGeometry(0.07, 0.07, 2.62, 18), cloths[0]);
      roll.rotation.z = Math.PI / 2;
      here.add(roll);
      moves.push((walked) => {
        const k = smooth(room + 0.02, room + 0.26, walked);
        hung.scale.y = 1 - k * 0.985;
        roll.scale.set(1 + k * 1.6, 1, 1 + k * 1.6);
        roll.position.set(0, FLOOR + 3.25 - 3.05 * (1 - k * 0.985), WALL + 0.32);
      });
    } else if (scenery === "terrace") {
      // Houses of the village down in the valley, and smoke from their kitchens.
      for (const [x, dz, size, turn] of [[-8.5, -7, 0.42, 0.5], [9.5, -12, 0.5, -0.6], [-12, -19, 0.45, 0.7], [6.8, -22, 0.36, -0.2]] as const) {
        const cottage = new Group();
        const walls = new Timber();
        walls.box(carvedRed, 8, 2.6, 4.6, 0, 2.7, 0);
        for (const i of range(5)) walls.box(teak, 0.25, 1.5, 0.25, -3.6 + i * 1.8, 0.75, 2);
        for (const i of range(4)) walls.box(night, 0.8, 1.1, 0.05, -2.7 + i * 1.8, 2.9, 2.32);
        walls.into(cottage);
        roof(cottage, 5.4, 3.4, 3.4, 0, 3.9, 0);
        roof(cottage, 3, 2.9, 2.4, 0, 4.9, 0);
        cottage.scale.setScalar(size);
        cottage.rotation.y = turn;
        cottage.position.set(x, landAt(x, z + dz), dz);
        here.add(cottage);
      }
    } else if (scenery === "portrait") {
      const x = -side * 1.15;
      const stand = new Group();
      stand.position.x = x;
      stand.rotation.y = side * 0.48;
      const bars = new Timber();
      for (const e of [-1, 1]) {
        bars.box(redwood, 0.09, 3.1, 0.09, e * 0.8, 1.2, -0.06);
        bars.box(gold, 0.13, 0.07, 0.13, e * 0.8, 2.6, -0.06);
      }
      bars.box(redwood, 1.9, 0.08, 0.08, 0, 2.66, -0.06);
      bars.box(redwood, 1.7, 0.08, 0.08, 0, 0.72, -0.06);
      bars.into(stand);
      const picture = new Group();
      picture.position.y = 1.68;
      stand.add(picture);
      if (photos[0]) frameOf(picture, photos[0], room, 1.16, 1.5, 0.1);
      for (const [size, lift, material] of [[1, 0, gold], [0.86, 0.012, velvet], [0.62, 0.024, gold]] as const) {
        const top = new Mesh(gonjong, material);
        top.scale.set(size * 1.25, size * 0.8, 1);
        top.position.set(0, 1, 0.03 + lift);
        picture.add(top);
      }
      for (const e of [-1, 1]) {
        const shadeOver = umbrella(0.66);
        shadeOver.position.set(e * 1.42, 2.75 + (e > 0 ? 0.3 : 0), -0.3);
        shadeOver.rotation.z = -e * 0.14;
        const pole = new Mesh(new CylinderGeometry(0.018, 0.018, 3.2, 8), brass);
        pole.position.set(e * 1.42, 1.2 + (e > 0 ? 0.3 : 0), -0.3);
        stand.add(shadeOver, pole);
        moves.push((_, t) => {
          shadeOver.rotation.y = t * 0.25 * e;
        });
      }
      here.add(stand);
      // More umbrellas behind it, as in a procession through the fields.
      range(6).forEach((i) => {
        const far = umbrella(0.5 + (i % 3) * 0.08);
        const [fx, fy, fz] = [x + (i - 2.5) * 1.5, 2.5 + (i % 2) * 0.55 + (i % 3) * 0.2, -2.6 - (i % 3) * 1.3];
        const pole = new Mesh(new CylinderGeometry(0.016, 0.016, fy, 8), brass);
        pole.position.set(fx, fy / 2, fz);
        here.add(far, pole);
        moves.push((_, t) => {
          far.position.set(fx, fy + Math.sin(t * 1.1 + i) * 0.05, fz);
          far.rotation.set(Math.sin(t * 0.7 + i) * 0.07, t * 0.3, Math.cos(t * 0.6 + i) * 0.07);
        });
      });
    } else if (scenery === "cloths") {
      // Songket hung out on bamboo: a lane of it, and one across the way.
      for (const i of range(5))
        for (const e of [-1, 1]) {
          const dz = 5 - i * 2.7;
          const cloth = new Mesh(wavy(2, 2.7), flown[(i + (e > 0 ? 2 : 0)) % flown.length]);
          cloth.position.set(e * (1.75 + (i % 2) * 0.35), 2.15 + (i % 3) * 0.25, dz);
          cloth.rotation.y = -e * (0.75 + (i % 2) * 0.3);
          cloth.castShadow = true;
          here.add(cloth);
          for (const d of [-1.06, 1.06]) wooden.box(teak, 0.06, 4.4, 0.06, e * (1.75 + (i % 2) * 0.35) + Math.cos(0.9) * d, 2.1, dz + e * Math.sin(0.9) * d);
        }
      for (const [x, y, dz] of [[-1.35, 4.6, -1], [1.3, 5, -2.4], [0, 5.3, 1.6]] as const) {
        const over = new Mesh(wavy(2.2, 2), flown[(room + Math.round(y)) % flown.length]);
        over.position.set(x, y, dz);
        over.rotation.x = -0.9;
        here.add(over);
      }
      const across = new Mesh(wavy(3, 3.2), flown[room % flown.length]);
      here.add(across);
      moves.push((walked) => {
        // The wind takes it up just before the guest would walk into it.
        const k = smooth(room + 0.04, room + 0.28, walked);
        across.position.set(0, 2.25 + k * 2.9, -0.4);
        across.rotation.x = -k * 1.9;
      });
    } else if (scenery === "jetty") {
      for (const i of range(32)) wooden.box(i % 3 ? teak : redwood, 1.9, 0.06, 0.34, 0, 0.1, 9 - i * 0.37);
      for (const i of range(7)) for (const e of [-1, 1]) wooden.box(teak, 0.13, 1.9, 0.13, e * 0.95, -0.35, 8.8 - i * 1.85);
      for (const i of range(3)) for (const e of [-1, 1]) torch(here, wooden, e * 1.25, -0.3, 2.6 - i * 2.4, 1.75);
      // Boats with their sails up.
      [[-4.2, -3, 1], [4.8, -7, -1], [-7.5, -13, 1], [3, -17, 1]].forEach(([x = 0, dz = 0, e = 1], i) => {
        const boat = new Group();
        const hull = new Mesh(new SphereGeometry(1, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), redwood);
        hull.scale.set(1.5, 0.42, 0.42);
        hull.material = redwood.clone();
        hull.material.side = DoubleSide;
        const mast = new Mesh(new CylinderGeometry(0.025, 0.035, 2.6, 8), teak);
        mast.position.y = 1.25;
        const sail = new Shape();
        sail.moveTo(0, 0);
        sail.quadraticCurveTo(0.75, 0.9, 0.1, 2.2);
        sail.lineTo(0, 2.2);
        const canvas = new Mesh(new ShapeGeometry(sail, 10), [goldCloth, velvet, velvet, goldCloth][i]);
        canvas.position.set(0.04, 0.35, 0);
        boat.add(hull, mast, canvas);
        boat.scale.set(e, 1, 1);
        here.add(boat);
        moves.push((_, t) => {
          boat.position.set(x + e * (Math.sin(t * 0.07 + i) * 0.8), 0.02 + Math.sin(t * 0.9 + i) * 0.04, dz);
          boat.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.05;
        });
      });
    } else if (scenery === "sky") {
      // Photos fly under umbrellas over the lake; empty umbrellas fly with them.
      const PLACES = [[0, 6.35, 0, 6.5, 0.4, 0.78], [-0.52, 7.55, -1.5, 7.05, -0.6, 0.5], [0.52, 7.7, 1.5, 7.2, -0.9, 0.5], [-0.56, 5.1, -2.7, 6.1, -0.3, 0.5], [0.58, 5, 2.7, 6, -0.1, 0.5]] as const;
      photos.slice(0, PLACES.length).forEach((src, index) => {
        const [nx, ny, wx, wy, dz, w] = PLACES[index] ?? PLACES[0];
        const group = new Group();
        const picture = new Group();
        frameOf(picture, src, room, w, w * 1.2, 0.04);
        const over = umbrella(w * 0.62);
        over.position.y = w * 1.2;
        const threads = new Timber();
        for (const e of [-1, 1]) threads.box(brass, 0.006, w * 0.5, 0.006, e * w * 0.42, w * 0.84, 0);
        threads.into(picture);
        picture.add(over);
        group.add(picture);
        here.add(group);
        hanging.push({ group, index, room, phase: index * 1.9, place: (wide, arrived) => {
          const size = 1 + 0.45 * wide;
          group.scale.setScalar(size);
          group.position.set(nx + (wx - nx) * wide, ny + (wy - ny) * wide - (1 - arrived) * (5 + index), dz);
        } });
      });
      range(16).forEach((i) => {
        const free = umbrella(0.45 + random() * 0.4);
        const [x, y, dz] = [(i % 2 ? 1 : -1) * (3.4 + random() * 8), 3.5 + random() * 7, -2 - random() * 15];
        here.add(free);
        moves.push((walked, t) => {
          free.position.set(x + Math.sin(t * 0.21 + i) * 0.6, y + Math.sin(t * 0.5 + i * 1.7) * 0.3 - (1 - smooth(room - 0.9, room - 0.05, walked)) * 7, dz);
          free.rotation.set(Math.sin(t * 0.4 + i) * 0.16, t * 0.3, Math.cos(t * 0.37 + i) * 0.16);
        });
      });
    } else if (scenery === "barn") {
      for (const [x, dz, size, turn] of [[-2.9, -0.8, 1.15, 0.5], [3, -2.6, 1.25, -0.45], [0.2, -8, 1.5, 0]] as const) {
        const store = barn();
        store.scale.setScalar(size);
        store.position.set(x, 0, dz);
        store.rotation.y = turn;
        here.add(store);
      }
      // Sheaves of ripe rice, and torches.
      const SHEAVES = [[-1.5, 0.9], [-1.95, 1.7], [1.6, 0.6], [2.15, 1.5], [-0.9, -1.8], [1, -2]] as const;
      const EACH = 46;
      const stalk = new CylinderGeometry(0.014, 0.008, 1.1, 4);
      stalk.translate(0, 0.55, 0);
      const ear = new SphereGeometry(0.035, 6, 5);
      ear.scale(1, 3, 1);
      ear.translate(0, 1.12, 0);
      const [stalks, ears] = [new InstancedMesh(stalk, std(null, { color: 0xb98a3a, roughness: 0.9 }), SHEAVES.length * EACH), new InstancedMesh(ear, std(null, { color: 0xe0ab45, roughness: 0.8 }), SHEAVES.length * EACH)];
      SHEAVES.forEach(([x, dz], n) => {
        for (const i of range(EACH)) {
          const [a, out] = [random() * 6.28, random() ** 0.6];
          const place = new Matrix4().compose(v(x + Math.cos(a) * out * 0.07, 0, dz + Math.sin(a) * out * 0.07), new Quaternion().setFromUnitVectors(v(0, 1, 0), v(Math.cos(a) * out * 0.3, 1, Math.sin(a) * out * 0.3).normalize()), v(1, 0.8 + random() * 0.35, 1));
          stalks.setMatrixAt(n * EACH + i, place);
          ears.setMatrixAt(n * EACH + i, place);
        }
        const tie = new Mesh(new TorusGeometry(0.17, 0.03, 6, 16), velvet);
        tie.rotation.x = Math.PI / 2;
        tie.position.set(x, 0.42, dz);
        here.add(tie);
      });
      stalks.frustumCulled = ears.frustumCulled = false;
      here.add(stalks, ears);
      for (const [x, dz] of [[-1.35, 2.2], [1.35, 2.2], [-3.9, 1.6], [4.2, 0.2], [-1.3, -5], [1.3, -5]] as const) torch(here, wooden, x, 0, dz, 1.55);
    } else if (scenery === "dance") {
      // Plates with a candle each, in three rings, as in the dance of Solok.
      const plate = new LatheGeometry([[0, 0], [0.09, 0], [0.17, 0.035], [0.175, 0.04], [0.09, 0.012], [0, 0.012]].map(([r = 0, y = 0]) => new Vector2(r, y)), 20);
      const porcelain = std(null, { color: 0xfff6e4, roughness: 0.25, emissive: 0xffa040, emissiveIntensity: 0.35, side: DoubleSide });
      const RINGS = [[1.75, 9], [2.6, 14], [3.6, 20]] as const;
      const count = RINGS.reduce((sum, [, n]) => sum + n, 0);
      const mesh = new InstancedMesh(plate, porcelain, count);
      mesh.frustumCulled = false;
      here.add(mesh);
      const list: (typeof plates)[number]["list"] = [];
      RINGS.forEach(([ring, n]) => range(n).forEach((i) => {
        list.push({ ring, a: (i / n) * Math.PI * 2, mesh, flame: flames.length, i: list.length });
        flames.push({ at: v(0, 0, z), size: 0.2 });
      }));
      plates.push({ group: here, room, list });
      range(10).forEach((i) => {
        const a = (i / 10) * Math.PI * 2 + 0.31;
        torch(here, wooden, Math.sin(a) * 5.4, 0, Math.cos(a) * 5.4, 1.7);
      });
      const round = new Mesh(new TorusGeometry(4.5, 0.05, 6, 60), goldCloth);
      round.rotation.x = Math.PI / 2;
      round.position.y = 0.02;
      here.add(round);
    } else if (scenery === "candles") sunken = z;
    wooden.into(here);
  }

  // ---- The pelaminan on the water.
  const seatRoom = last;
  const end = day.end;
  const seat = new Group();
  seat.position.set(0, 0.15, end - 1);
  scene.add(seat);
  const openingDrapes = pelaminan(seat);
  // Strings of small lamps from the roof out over the water.
  const lamp = new MeshBasicMaterial({ color: 0x000000 });
  {
    const posts = new Timber();
    const strings: (readonly [Vector3, Vector3, number])[] = [];
    for (const e of [-1, 1]) {
      for (const i of range(4)) posts.box(teak, 0.07, 4.2, 0.07, e * (3.4 + i * 0.5), 1.6, 5 + i * 3);
      for (const i of range(4)) strings.push([v(e * (3.2 + Math.max(0, i - 1) * 0.5 + (i ? 0.2 : 0)), i ? 3.6 : 4.3, i ? 5 + (i - 1) * 3 : 3.3), v(e * (3.4 + i * 0.5), 3.6, 5 + i * 3), 0.55]);
      strings.push([v(0, 7.2, 1.6), v(e * 3.4, 3.6, 5), 0.5], [v(e * 3.2, 4.3, 3.3), v(0, 4.3, 3.3), 0.3]);
    }
    posts.into(seat);
    beads(seat, strings, lamp, 0.035);
  }
  // Candles in leaves, all over the last lake.
  const cups = new InstancedMesh(new CylinderGeometry(0.15, 0.07, 0.07, 9), std(null, { color: 0x6b8f3c, roughness: 0.7 }), 190);
  {
    const from = (sunken || end + 9) + 7;
    const spots = range(190).map((i) => {
      const near = i < 60;
      return v((random() > 0.5 ? 1 : -1) * (near ? 0.55 + random() * 2.6 : 1.5 + random() ** 1.3 * 15), WATER + 0.05, near ? from - random() * 16 : from - random() * (from - end + 14));
    }).filter((at) => Math.abs(at.x) > 3.9 || at.z > end + 3.2);
    spots.forEach((at, i) => {
      cups.setMatrixAt(i, beadAt.makeTranslation(at.x, at.y, at.z));
      flames.push({ at: at.clone().add(v(0, 0.14, 0)), size: 0.16 });
    });
    cups.count = spots.length;
    cups.frustumCulled = false;
    scene.add(cups);
  }
  const torchPlaces = new Float32Array(flames.flatMap(({ at }) => at.toArray()));
  const firePlaces = new BufferAttribute(torchPlaces, 3);
  const fire = new BufferGeometry();
  fire.setAttribute("position", firePlaces);
  fire.setAttribute("size", new BufferAttribute(Float32Array.from(flames, ({ size }) => size), 1));
  const lit = { value: 0 };
  const mirrored = flameCloud(fire, { t: time, h: height, lit }, WATER);
  scene.add(flameCloud(fire, { t: time, h: height, lit }), mirrored);

  // Gold leaf that falls at the end.
  const LEAVES = 260;
  const leafGold = new InstancedMesh(new PlaneGeometry(0.05, 0.075), std(null, { color: GOLD, roughness: 0.3, metalness: 0.6, side: DoubleSide, emissive: new Color(GOLD), emissiveIntensity: 0.35 }), LEAVES);
  leafGold.frustumCulled = false;
  seat.add(leafGold);
  const falling = range(LEAVES).map(() => ({ x: (random() - 0.5) * 7, z: 0.5 + random() * 6, from: random() * 6, speed: 0.45 + random() * 0.4, turn: random() * 6 }));

  // ---- Light.
  const all = new HemisphereLight(0xdcecf4, 0x8f7a45, 1.3);
  const sun = new DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -11, near: 5, far: 70 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  const beside = new PointLight(0xffc27a, 0, 15, 1.2);
  const glow = new PointLight(0xffa04a, 0, 16, 1.1);
  scene.add(all, sun, sun.target, beside, glow);
  const gloom = new Mesh(new PlaneGeometry(1.5, 2.4), new MeshBasicMaterial({ color: 0x2b120b, transparent: true }));
  gloom.position.set(0, FLOOR + 1.15, -0.06);
  yard.add(gloom);
  const reflected = new Scene();
  reflected.background = new Color(0x8a7a5a);
  for (const [tone, at, size] of [[0xfff0d0, v(-4, 6, 6), 5], [0xffc070, v(6, 2, -4), 4], [0x9fc4e0, v(0, 7, 0), 7]] as const) {
    const shine = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ color: new Color(tone).multiplyScalar(3), side: DoubleSide }));
    shine.position.copy(at);
    shine.lookAt(0, 0, 0);
    reflected.add(shine);
  }
  scene.environment = new PMREMGenerator(renderer).fromScene(reflected, 0.05).texture;

  // Birds by day; pollen in the sun that turns into fireflies.
  const birds = range(11).map((i) => {
    const bird = new Group();
    const wing = new BufferGeometry();
    wing.setAttribute("position", new Float32BufferAttribute([0, 0, -0.12, 0, 0, 0.16, 0.75, 0.08, 0.02], 3));
    const look = new MeshBasicMaterial({ color: 0x2c3640, side: DoubleSide });
    for (const e of [-1, 1]) {
      const mesh = new Mesh(wing, look);
      mesh.scale.x = e;
      bird.add(mesh);
    }
    bird.userData = { phase: i * 1.37, row: i };
    scene.add(bird);
    return bird;
  });
  const DUST = 240;
  const specks = new BufferGeometry();
  specks.setAttribute("position", new BufferAttribute(Float32Array.from({ length: DUST * 3 }, () => random()), 3));
  specks.setAttribute("own", new BufferAttribute(Float32Array.from({ length: DUST }, random), 1));
  const air = { at: { value: v(0, 0, 0) }, tone: { value: new Color() }, size: { value: 1 } };
  const dust = new Points(specks, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { t: time, h: height, ...air },
    vertexShader: "attribute float own; uniform float t, h, size; uniform vec3 at; varying float a; void main() { vec3 box = vec3(11., 5., 11.); vec3 p = position * box + vec3(sin(t * .3 + own * 50.) * .8, sin(t * .23 + own * 70.) * .5, cos(t * .27 + own * 30.) * .8); p = at + mod(p - at, box) - box * vec3(.5, .35, .95); vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp((.006 + own * .01) * size * h / -m.z * 2., 1., 26.); a = max(0., .25 + .75 * sin(t * (.6 + own) + own * 60.)) * smoothstep(.4, 1.6, -m.z); }",
    fragmentShader: "uniform vec3 tone; varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(tone * a * pow(max(1. - d, 0.), 2.), 1.); }",
  }));
  dust.frustumCulled = false;
  scene.add(dust);

  const [eye, look, source, sunFrom] = [v(0, 0, 0), v(0, 0, 0), v(0, 0, 0), v(0, 1, 0)];
  const [tintA, tintB] = [new Color(), new Color()];
  const [matrix, turn, tilt] = [new Matrix4(), new Quaternion(), new Vector3()];
  let hour = -1;
  const setHour = (at: number) => {
    if (Math.abs(at - hour) < 0.0004) return;
    hour = at;
    let i = 0;
    while (i < DAY.length - 2 && at > (DAY[i + 1]?.at ?? 1)) i++;
    const [a, b] = [DAY[i] ?? DAY[0], DAY[i + 1] ?? DAY[0]];
    const u = smooth(a.at, b.at, at);
    const between = (what: "top" | "mid" | "low" | "sun" | "hill", out: Color) => out.copy(tintA.set(a[what])).lerp(tintB.set(b[what]), u);
    between("top", sky.top.value);
    between("mid", sky.mid.value);
    between("low", sky.low.value);
    between("sun", sun.color);
    sun.intensity = a.power + (b.power - a.power) * u;
    sky.glow.value.copy(sun.color).multiplyScalar(0.25 + sun.intensity * 0.24);
    sunFrom.fromArray(a.from).lerp(tilt.fromArray(b.from), u).normalize();
    sky.from.value.copy(sunFrom);
    sky.stars.value = a.stars + (b.stars - a.stars) * u;
    all.intensity = a.all + (b.all - a.all) * u;
    all.color.copy(sky.mid.value).lerp(tintA.set(0xffffff), 0.55);
    fog.color.copy(sky.low.value).lerp(sky.mid.value, 0.35);
    hills.forEach(({ hill }) => between("hill", hill.value));
    const isNight = smooth(0.5, 0.8, at);
    lit.value = smooth(0.42, 0.66, at);
    scene.environmentIntensity = 0.5 - isNight * 0.3;
    air.tone.value.setRGB(1, 0.85, 0.45).lerp(tintA.setRGB(1.5, 1.9, 0.5), isNight).multiplyScalar(0.45 + isNight * 0.8);
    air.size.value = 1 + isNight * 1.3;
  };

  const frame: Place["frame"] = ({ t, began, opened, walked, pace, pointer, aspect }, camera) => {
    const distance = Math.max(15.5, 6.6 / (HALF_VIEW * aspect));
    const wide = smooth(0.75, 1.3, aspect);
    const [swing, go, enter] = [smooth(1.9, 3.6, opened), smooth(0.15, 4.6, opened), smooth(3.9, 5.6, opened)];
    along(day.keys, walked, "eye", eye);
    along(day.keys, walked, "look", look);
    setHour(last > 1 ? Math.max(0, (walked - 1) / (last - 1)) : 0);
    if (enter < 1) {
      // Over the grass at the height of a guest, then up the stairs.
      const view = HALF_VIEW * distance * 0.68;
      const z = distance + 2 * (1 - smooth(0, 5, began)) + (1.5 - distance) * go;
      const climb = smooth(5.4, 1.6, z);
      const y = Math.max(1.75 + climb * (EYE - 1.75), view + (1.75 - view) * smooth(0, 0.62, go));
      camera.position.set(Math.sin(t * 0.2) * 0.25 * (1 - go) + pointer.x * 0.8 * (1 - go), y, z);
      const lookY = view + (FLOOR + 1.3 - view) * smooth(0, 0.7, go);
      camera.position.lerp(eye, enter);
      look.lerp(v(0, lookY, -2), 1 - enter);
    } else camera.position.copy(eye);
    // Nobody stands still in the open: a slow breath, more of it in the air and on the water.
    const loose = Math.min(1, Math.max(0, walked - 1.4)) * enter;
    camera.position.x += Math.sin(t * 0.31) * 0.12 * loose + pointer.x * 0.5 * enter;
    camera.position.y += Math.sin(t * 0.47) * 0.05 * loose + (loose < 0.5 ? Math.min(1, Math.abs(pace) * 3) * 0.012 * Math.sin(t * 7.2) : 0) - pointer.y * 0.25 * enter;
    camera.lookAt(look);

    const { x, z } = camera.position;
    const isOut = z < WALL - 0.4;
    const isInside = z < 0.1 && !isOut;
    yard.visible = z > 0.1;
    roofs.visible = z > 3.4;
    (gloom.material as MeshBasicMaterial).opacity = smooth(2, 3.4, z);
    gloom.visible = z > 1.9;
    leaves.forEach((leaf, i) => {
      leaf.rotation.y = (i ? 1 : -1) * swing * 1.9;
    });
    for (const [room, place] of places) place.visible = room === 1 && day.stops[0]?.scenery === "hall" ? z < 3.4 && walked < 2 : Math.abs(walked - room) < 2.6 && (room === 1 || walked > 1.01 || opened > 5);
    seat.visible = walked > last - 4;
    for (const move of moves) move(walked, t, wide);
    dome.position.copy(camera.position);
    hills.forEach(({ mesh }, i) => mesh.position.set(x * (1 - i * 0.2), 0, z));
    (lake.material as ShaderMaterial).uniforms.eye?.value.copy(camera.position);
    lake.visible = walked > 1.02;
    for (const bird of birds) {
      bird.visible = hour < 0.66;
      const { phase, row } = bird.userData as { phase: number; row: number };
      const way = ((t * 1.1 + phase * 2.6) % 50) - 25;
      bird.position.set(way, 9.5 + (row % 5) * 0.8 + Math.sin(t * 0.5 + phase) * 0.5, z - 27 - (row % 3) * 3);
      bird.children.forEach((wing, i) => {
        wing.rotation.z = (i ? 1 : -1) * Math.sin(t * 7 + phase * 3) * 0.55;
      });
    }
    for (const { group, room, phase, place } of hanging) {
      group.visible = Math.abs(walked - room) < 1.4;
      place(wide, smooth(room - 0.75, room - 0.06, walked));
      group.position.y += Math.sin(t * 0.7 + phase) * 0.05 + smooth(room + 0.05, room + 0.8, walked) * 4;
      group.rotation.set(0, Math.sin(t * 0.45 + phase) * 0.09, Math.sin(t * 0.8 + phase) * 0.03);
    }
    for (const { group, room, list } of plates) {
      if (Math.abs(walked - room) > 1.6) continue;
      // The dancers turn faster while the guest goes through.
      const spread = 1 + smooth(room + 0.02, room + 0.4, walked) * 0.35 - (1 - smooth(room - 0.6, room - 0.05, walked)) * 0.55;
      for (const { ring, a, mesh, flame, i } of list) {
        const way = ring > 2 && ring < 3 ? -1 : 1;
        const angle = a + way * t * 0.42;
        const y = 1.9 + Math.sin(angle * 3 + t * 1.3 + ring) * (0.35 + ring * 0.2) + (ring - 2.6) * 0.25;
        tilt.set(Math.sin(angle) * ring * spread, y, Math.cos(angle) * ring * 0.85 * spread);
        mesh.setMatrixAt(i, matrix.compose(tilt, turn.setFromAxisAngle(v(Math.cos(angle), 0, -Math.sin(angle)), 0.35 * Math.sin(t * 1.6 + a * 2)), v(1, 1, 1)));
        firePlaces.setXYZ(flame, tilt.x, tilt.y + 0.19, tilt.z + group.position.z);
      }
      for (const { mesh } of list.slice(0, 1)) mesh.instanceMatrix.needsUpdate = true;
      firePlaces.needsUpdate = true;
    }
    mirrored.visible = cups.visible = walked > last - 5;

    // The pelaminan: its curtains part, its lamps come on and the gold falls when the guest gets there.
    const arrived = seatRoom > 1 ? smooth(seatRoom - 0.42, seatRoom - 0.02, walked) : 1;
    openingDrapes.forEach((drape, i) => {
      const e = i % 2 ? 1 : -1;
      const out = [2.75, 2.4, 2.05][Math.floor(i / 2)] ?? 2;
      const wait = Math.floor(i / 2) * 0.12;
      const k = smooth(wait, wait + 0.65, arrived);
      drape.scale.x = 1 + (1 - k) * 3.4;
      drape.position.x = e * (out - (1 - k) * (out - 1.08));
    });
    lamp.color.setRGB(3.2, 1.9, 0.75).multiplyScalar(smooth(0.3, 0.8, arrived) + lit.value * 0.25);
    leafGold.visible = arrived > 0.5;
    if (leafGold.visible) {
      falling.forEach((leaf, i) => {
        const y = 5.5 - ((t * leaf.speed + leaf.from) % 6);
        matrix.compose(tilt.set(leaf.x + Math.sin(t * 0.8 + leaf.turn) * 0.25, y, leaf.z), turn.setFromAxisAngle(v(0.6, 0.5, 0.62), t * 2.2 + leaf.turn), v(1, 1, 1));
        leafGold.setMatrixAt(i, matrix);
      });
      leafGold.instanceMatrix.needsUpdate = true;
    }

    const indoors = isInside ? 1 : z > 0 ? smooth(3, 0, z) : smooth(WALL - 5, WALL, z);
    sun.castShadow = true;
    sun.target.position.set(0, 1.5, z > 4 ? 0 : z - 7);
    sun.position.copy(sun.target.position).addScaledVector(sunFrom, 32);
    beside.position.copy(camera.position).add(v(0, 0.9, -1.8));
    beside.intensity = indoors * 8 + lit.value * 5 + arrived * 5 * lit.value;
    glow.position.set(0, 2.6, seat.visible && walked > last - 0.6 ? end + 2.6 : look.z + 0.8);
    glow.intensity = lit.value * (9 + Math.sin(t * 8) * 0.5 + Math.sin(t * 13) * 0.4) + arrived * 6;
    air.at.value.copy(camera.position);
    source.copy(camera.position).addScaledVector(sunFrom, 100);
    const facing = Math.max(0, -sunFrom.z);
    return { source, rays: isInside ? 0.05 : 0.12 + facing * 0.4 * (1 - sky.stars.value) };
  };
  return { scene, film: { glowsFrom: 1.2, glow: 0.2, exposure: 0.95, edge: 0.55 }, opensIn: 5.6, frame, hanging, far: 420 };
};

export const start = (house: House, options: Options): Promise<Walk> => walkThrough(nagari, house, options);

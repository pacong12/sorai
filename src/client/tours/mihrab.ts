import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, Group, HemisphereLight, InstancedMesh, type Material, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Points, Quaternion, Scene, ShaderMaterial, ShapeGeometry, SphereGeometry, TubeGeometry, type Vector3 } from "three";
import type { House, Walk } from "../tour";
import { Many, turnY } from "./bali-kit";
import { along, HALF_VIEW, type Key, random, range, smooth, Timber, v } from "./kit";
import { type Arch, archPoints, bladeShape, circle, craft, filled, JAR, ONION, openingOf, pathOf, rimOf, ringShape, rosette, slab, STAR, thick, THICK_STAR, tonesOf, wallWith } from "./mihrab-kit";
import { mirror } from "./mirror";
import { type MakePlace, type Options, type Place, type RoomPlan, walkThrough } from "./walk";

/**
 * T-142: a garden of light. The guest glides low over water that shows everything twice, through a palace that is dark until they
 * come: lamp after lamp goes on ahead of them and star patterns draw themselves in gold. A star of brass opens like an eye; then a
 * court, a hall of colored glass, bows of water, a forest of pillars under a pierced roof, a sky of lamps, stars on a lake, a vault like a honeycomb, and last a
 * dome that opens to the night.
 */
type Scenery = "court" | "glass" | "portrait" | "garden" | "hall" | "pond" | "lamps" | "lake" | "iwan" | "dome";
/** Pages of words go through these in turn; the last of them is always the vault before the dome. */
const FIRST: readonly Scenery[] = ["court", "glass", "garden", "hall", "lamps", "lake"];
const AGAIN: readonly Scenery[] = ["garden", "hall", "lamps", "lake"];
/** How far it is to the next place, and the way into it. */
const SHAPE: Record<Scenery, { long: number; w: number; h: number; kind: Arch }> = {
  court: { long: 22, w: 2, h: 5.2, kind: "keel" },
  glass: { long: 19, w: 1.55, h: 4.5, kind: "keel" },
  portrait: { long: 15, w: 1.6, h: 4.3, kind: "horse" },
  garden: { long: 22, w: 1.75, h: 4.5, kind: "lobes" },
  hall: { long: 20, w: 1.5, h: 4.1, kind: "horse" },
  pond: { long: 19, w: 1.8, h: 4.9, kind: "keel" },
  lamps: { long: 19, w: 1.6, h: 4.4, kind: "lobes" },
  lake: { long: 40, w: 1.7, h: 4.6, kind: "horse" },
  iwan: { long: 19, w: 1.8, h: 4.8, kind: "lobes" },
  dome: { long: 0, w: 1.9, h: 5, kind: "keel" },
};
/** The guest stops this far behind the way in, which is this far in front of the middle of a place. */
const [STOP, GATE] = [6.2, 8.8];
type Stop = { kind: RoomPlan["kind"]; photos: string[]; room: number; scenery: Scenery; z: number; side: 1 | -1 };
function plan(rooms: readonly RoomPlan[]) {
  const words = rooms.filter(({ kind }) => kind === "curtain").length;
  const ofWords = (i: number): Scenery => (i && i === words - 1 ? "iwan" : (FIRST[i] ?? AGAIN[(i - FIRST.length) % AGAIN.length] ?? "garden"));
  const keys: Key[] = [];
  const stops: Stop[] = [];
  let [z, word, portraits] = [-GATE, 0, 0];
  rooms.forEach(({ kind, photos }, i) => {
    const scenery: Scenery = kind === "wall" ? "portrait" : kind === "gallery" ? "pond" : kind === "seat" ? "dome" : ofWords(word++);
    stops.push({ kind, photos, room: i + 1, scenery, z, side: kind === "wall" && portraits++ % 2 ? -1 : 1 });
    z -= SHAPE[scenery].long;
  });
  type At = readonly [number, number, number];
  const key = (at: number, [x, y, d]: At, [lx, ly, ld]: At, { z: z_ }: Stop, isStop = false) => keys.push({ at, eye: v(x, y, z_ + d), look: v(lx, ly, z_ + ld), stops: isStop });
  for (const stop of stops) {
    const { scenery, room, side } = stop;
    const { long } = SHAPE[scenery];
    const out = () => key(room + 0.72, [0, 1.5, GATE - long + 2.6], [0, 1.9, -long], stop);
    if (scenery === "court") {
      key(room, [0, 1.5, STOP], [0, 2.15, -4], stop, true);
      key(room + 0.34, [-0.75, 0.5, -1.5], [0.5, 1.8, -11], stop);
      out();
    } else if (scenery === "glass") {
      key(room, [0.6, 1.55, STOP], [-1.35, 2.15, 0], stop, true);
      key(room + 0.3, [0.85, 1.25, 1.2], [-1.9, 2.1, -3.6], stop);
      out();
    } else if (scenery === "portrait") {
      key(room, [side * 0.25, 1.55, 5.9], [0, 1.72, 0], stop, true);
      key(room + 0.34, [side * 1.85, 1, 0.8], [side * 0.9, 1.9, -6], stop);
      out();
    } else if (scenery === "garden") {
      key(room, [0, 3.1, 7.3], [0, 1.35, -5], stop, true);
      key(room + 0.36, [0, 0.62, -1.2], [0, 1.9, -10], stop);
      out();
    } else if (scenery === "hall") {
      key(room, [-0.95, 1.5, STOP], [1.75, 2.35, -3], stop, true);
      key(room + 0.33, [-0.5, 1, -0.6], [1.1, 3.7, -7], stop);
      out();
    } else if (scenery === "pond") {
      key(room, [0, 1.75, 6.4], [0, 1.85, 0], stop, true);
      key(room + 0.34, [0.2, 0.75, 0.4], [0, 2.1, -7], stop);
      out();
    } else if (scenery === "lamps") {
      key(room, [0, 1.6, STOP], [0, 3.15, -3], stop, true);
      key(room + 0.36, [0.55, 2.4, -1.4], [-0.5, 2.5, -9], stop);
      out();
    } else if (scenery === "lake") {
      key(room, [-0.6, 1.1, STOP], [-2.1, 2.2, -5], stop, true);
      key(room + 0.36, [0.6, 0.55, -3.5], [-0.4, 1.9, -14], stop);
      out();
    } else if (scenery === "iwan") {
      key(room, [0, 1.5, STOP], [0, 2.9, -3], stop, true);
      key(room + 0.34, [0, 1.1, 0], [0, 4.1, -8], stop);
      out();
    } else key(room, [0, 2.5, 7.4], [0, 5.1, 0], stop, true);
  }
  return { keys, stops, end: z };
}

const garden: MakePlace = ({ main, renderer, rooms, time, height, photo }) => {
  const way = plan(rooms);
  const last = rooms.length;
  const tones = tonesOf(main);
  const kit = craft(time, tones);
  const { brass, light, stone, shade, inlay, dark, gold, tiles, fine, drawn, drawnEights, screen, pierced, ember, comb, leaf, lamp } = kit;
  const scene = new Scene();
  const deep = new Color("#0a1738").lerp(new Color(tones.night), 0.5);
  const fog = new Fog(0x000000, 14, 95);
  scene.fog = fog;

  // ---- The night, with a thin moon.
  const sky = { top: { value: new Color() }, mid: { value: new Color() }, low: { value: new Color() }, stars: { value: 0.4 }, moonAt: { value: v(0.2, 0.5, -1).normalize() }, t: time };
  const dome = new Mesh(new SphereGeometry(200, 40, 24), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: sky,
    vertexShader: "varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, moonAt; uniform float stars, t; float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
      void main() { vec3 n = normalize(d); float h = abs(n.y); vec3 c = mix(low, mid, smoothstep(0., .3, h)); c = mix(c, top, smoothstep(.2, .95, h));
        float way = noise(n.xz * 3. + n.y * 2.) * .6 + noise(n.xy * 9.) * .4; c += mid * stars * smoothstep(.45, .9, way) * smoothstep(.55, .1, abs(n.x * .8 + n.z * .25 + n.y * .1)) * .9;
        for (int k = 0; k < 2; k++) { float s = k == 0 ? 60. : 130.; vec3 q = n * s; vec2 g = abs(n.y) > .7 ? q.xz : vec2(atan(n.x, n.z) * s, q.y); vec2 cell = floor(g); float r = hash(cell + float(k) * 17.); vec2 off = fract(g) - .5 - (vec2(hash(cell + 3.), hash(cell + 9.)) - .5) * .6; c += stars * step(.8, r) * smoothstep(.17 * (r - .78) * 5., 0., length(off)) * (.55 + .45 * sin(t * (1. + r * 3.) + r * 90.)) * vec3(1.2, 1.3, 1.6) * smoothstep(.02, .2, h); }
        vec3 m = normalize(moonAt); vec3 side = normalize(cross(m, vec3(0., 1., 0.))); vec2 q = vec2(dot(n, side), dot(n, cross(side, m))) / .05; float front = step(0., dot(n, m));
        float disc = smoothstep(1., .95, length(q)) * smoothstep(.86, .92, length(q - vec2(-.36, .22))); c += front * (disc * vec3(2.2, 2., 1.5) + vec3(.5, .6, .9) * exp(-length(q) * .55) * .5);
        gl_FragColor = vec4(c, 1.); }`,
  }));
  dome.frustumCulled = false;
  scene.add(dome);

  const { water, render } = mirror(renderer, { deep: { value: deep.clone().multiplyScalar(0.09) }, glow: light.warm, rough: { value: 0.5 }, t: time }, new PlaneGeometry(70, 190));
  scene.add(water);

  // ---- The places.
  const places = new Map<number, Group>();
  const halos: { at: Vector3; size: number }[] = [];
  const moves: ((walked: number, t: number, wide: number) => void)[] = [];
  const hanging: { group: Group; index: number; room: number; place: (wide: number, k: number, t: number) => void }[] = [];
  /** Where the lamp of a place hangs that throws stars on its walls, and how bright it is. */
  const lanterns = new Map<number, { at: Vector3; power: number }>();
  const left = turnY(Math.PI / 2);
  const right = turnY(-Math.PI / 2);
  const face = (e: number) => (e > 0 ? right : left);
  const bay = thick(wallWith(1.25, 4.3, 0.92, 3.3), 0.3);
  const bayRim = thick(rimOf(0.9, 3.27, 0.09), 0.36);
  const spandrel = new ShapeGeometry(wallWith(1.02, 3.5, 0.995, 3.42), 10);
  const lattice = filledMetric(openingOf(0.9, 3.25));
  const big = new Map<string, ReturnType<typeof filled>>();
  const openings = (w: number, h: number) => {
    const own = big.get(`${w} ${h}`) ?? filledMetric(openingOf(w, h));
    big.set(`${w} ${h}`, own);
    return own;
  };

  for (const [index, { scenery, photos, room, z, side }] of way.stops.entries()) {
    const here = new Group();
    here.position.z = z;
    places.set(room, here);
    scene.add(here);
    const [walls, parts] = [new Many(), new Timber()];
    const { long, w, h, kind } = SHAPE[scenery];
    const end = GATE - (long || 18);
    const middle = (GATE + end) / 2;
    const deepness = GATE - end;
    const glow = (x: number, y: number, dz: number, size: number) => halos.push({ at: v(x, y, z + dz), size });
    const isOpen = scenery === "court" || scenery === "garden" || scenery === "lake";
    // The way in. The first is the one with the brass star, outside.
    if (index) kit.portal(walls, GATE, { w, h, kind, half: scenery === "lake" ? 9 : scenery === "iwan" ? 4.7 : 7, tall: scenery === "iwan" || way.stops[index - 1]?.scenery === "iwan" ? 8.6 : 7.4, field: way.stops[index - 1]?.scenery === "glass" ? kit.window_ : index % 2 ? drawn : drawnEights });
    lanterns.set(room, { at: v(0, 4.6, z - 1), power: 1 });
    /** A walk of stone along the water, with a line of tiles at its edge. */
    const walk = (from: number, to: number, x = 2.15, out = 5) => {
      for (const e of [-1, 1]) {
        parts.box(stone, out, 0.24, from - to, e * (x + out / 2), 0.06, (from + to) / 2);
        parts.box(gold, 0.05, 0.05, from - to, e * (x + 0.03), 0.18, (from + to) / 2);
        walls.add(slab(from - to, 0.16), tiles, v(e * (x - 0.004), 0.08, (from + to) / 2), face(e));
      }
    };
    /** A row of arches on each side, with a lamp in every second one. */
    const arcade = (x: number, count: number, from: number, isScreened: (i: number) => boolean) => {
      for (const e of [-1, 1]) {
        for (const i of range(count)) {
          const dz = from - 1.25 - i * 2.5;
          walls.add(bay, stone, v(e * x, 0.15, dz), face(e));
          walls.add(bayRim, gold, v(e * x, 0.15, dz), face(e));
          walls.add(spandrel, fine, v(e * (x - 0.16), 0.15, dz), face(e));
          walls.add(kit.column, stone, v(e * (x - 0.14), 0.15, dz + 1.25), undefined, v(1, 2.5, 1));
          if (isScreened(i)) walls.add(lattice, screen, v(e * (x + 0.05), 0.15, dz), face(e));
          lamp(walls, e * (x + 0.75), 3.25, dz, 0.85, 1);
          glow(e * (x + 0.75), 2.85, dz, 1.5);
        }
        walls.add(slab(count * 2.5, 4.4), shade, v(e * (x + 2), 2.2, from - count * 1.25), face(e));
        walls.add(slab(count * 2.5, 1.05), tiles, v(e * (x + 1.99), 0.7, from - count * 1.25), face(e));
        parts.box(stone, 0.5, 0.16, count * 2.5, e * (x + 0.05), 4.5, from - count * 1.25);
        parts.box(gold, 0.06, 0.05, count * 2.5, e * (x - 0.19), 4.41, from - count * 1.25);
        parts.box(shade, 2.2, 0.14, count * 2.5, e * (x + 1), 4.56, from - count * 1.25);
      }
    };
    const merlons = (x: number, y: number, from: number, to: number) => {
      for (const e of [-1, 1]) for (let dz = from - 0.4; dz > to; dz -= 0.84) walls.add(kit.merlon, stone, v(e * x, y, dz), face(e), 0.85);
    };
    /** A flat roof with stars in gold on the night, and beams across it. */
    const roof = (half: number, y: number, look = drawn) => {
      walls.add(slab(half * 2, deepness), look, v(0, y, middle), new Quaternion().setFromAxisAngle(v(1, 0, 0), Math.PI / 2));
      for (let dz = GATE - 1.6; dz > end + 0.8; dz -= 2.4) parts.box(gold, half * 2, 0.1, 0.1, 0, y - 0.05, dz);
    };
    /** A small round house on the water. */
    const kiosk = (into: Many, x: number, dz: number) => {
      into.add(KIOSK_FLOOR, stone, v(x, 0.1, dz));
      into.add(KIOSK_RING, tiles, v(x, 2.75, dz));
      into.add(ONION, tiles, v(x, 2.92, dz), undefined, 1.38);
      for (const i of range(8)) {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        into.add(kit.column, stone, v(x + Math.cos(a) * 1.15, 0.2, dz + Math.sin(a) * 1.15), undefined, v(0.9, 2.45, 0.9));
      }
      lamp(into, x, 2.5, dz, 1, 0.3);
      glow(x, 2.05, dz, 3);
    };
    const jars = (x: number, dz: number, size = 1) => {
      walls.add(JAR, tiles, v(x, 0.18, dz), undefined, size);
      walls.add(kit.cypress, leaf, v(x, 0.18 + 0.62 * size, dz), turnY(x * 7 + dz), v(0.85 * size, 2.6 * size, 0.85 * size));
    };

    if (scenery === "court") {
      walk(GATE - 0.3, end + 0.3);
      arcade(3.5, 8, GATE - 0.35, (i) => i % 3 === 1);
      merlons(3.45, 4.62, GATE, end);
      for (const e of [-1, 1]) for (const i of range(4)) jars(e * 2.62, 5.3 - i * 4.9, 1 + (i % 2) * 0.12);
      // Stars that float on the pool.
      for (const i of range(9)) {
        const at = v((i % 2 ? 1 : -1) * (0.75 + random() * 0.9), 0.05, 4 - i * 1.9);
        walls.add(STAR, ember, at, LYING, 0.16);
        glow(at.x, 0.1, at.z, 0.7);
      }
      lanterns.set(room, { at: v(0, 3.4, z - 2), power: 0.35 });
    } else if (scenery === "glass") {
      // Windows of colored glass on both sides; their colors lie on stone and water.
      const X = 2.45;
      walk(GATE - 0.3, end + 0.3, 1.35, 1.3);
      roof(X + 0.2, 6);
      for (const e of [-1, 1]) {
        for (const i of range(6)) {
          const dz = 7 - i * 3;
          walls.add(WINDOW_WALL, stone, v(e * X, 0.1, dz), face(e));
          walls.add(openings(0.95, 4.2), kit.window_, v(e * (X + 0.1), 0.75, dz), face(e));
          walls.add(WINDOW_RIM, gold, v(e * (X - 0.14), 0.75, dz), face(e));
          walls.add(slab(3, 0.64), tiles, v(e * (X - 0.16), 0.42, dz), face(e));
          walls.add(kit.column, stone, v(e * (X - 0.2), 0.15, dz + 1.5), undefined, v(1.15, 5.7, 1.15));
          // What falls through them.
          const throw_ = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(v(0, 0, e), v(-e * 0.93, 0, -0.36).normalize(), v(0, 1, 0)));
          walls.add(openings(0.95, 4.2), kit.thrown, v(e * (X - 0.15), 0.192, dz), throw_, v(1, 0.33, 1));
        }
      }
      for (const i of range(3)) {
        lamp(walls, 0, 4.9, 2 - i * 4.6, 1.5, 1.4);
        glow(0, 4.2, 2 - i * 4.6, 2.2);
      }
      lanterns.set(room, { at: v(0, 4.3, z - 2), power: 0.5 });
    } else if (scenery === "portrait") {
      walk(GATE - 0.3, end + 0.3, 1.7, 4);
      roof(4.4, 5.9, drawnEights);
      for (const e of [-1, 1]) {
        walls.add(slab(deepness, 6), stone, v(e * 4, 3, middle), face(e));
        walls.add(slab(deepness, 1.3), fine, v(e * 3.99, 0.85, middle), face(e));
        for (const i of range(4)) walls.add(kit.column, stone, v(e * 3.3, 0.15, 6.6 - i * 4), undefined, v(1.2, 5.7, 1.2));
        for (const i of range(3)) {
          lamp(walls, e * 2.3, 3.9 - (i % 2) * 0.5, 3.6 - i * 3.6, 1, 2.4);
          glow(e * 2.3, 3.45 - (i % 2) * 0.5, 3.6 - i * 3.6, 1.5);
        }
      }
      const stand = new Group();
      const { group, print } = kit.framed(1.3, 1.95, 0.055);
      group.position.y = 1.72;
      if (photos[0]) photo(photos[0], room, print, 1.3 / 1.95);
      const [inner, outer] = [kit.halo(1.16, 1.5, 40), kit.halo(1.62, 2.2, 32)];
      for (const [ring, back] of [[inner, -0.12], [outer, -0.3]] as const) {
        ring.position.set(0, 1.8, back);
        stand.add(ring);
      }
      const base = new Mesh(new CylinderGeometry(0.75, 0.95, 0.42, 8), tiles);
      base.position.y = 0.2;
      const lip = new Mesh(new CylinderGeometry(0.82, 0.82, 0.07, 8), gold);
      lip.position.y = 0.43;
      stand.add(group, base, lip);
      here.add(stand);
      moves.push((walked, t) => {
        const k = smooth(room - 0.5, room, walked);
        inner.rotation.z = t * 0.05 - (1 - k) * 2.4;
        outer.rotation.z = -t * 0.035 + (1 - k) * 1.8;
        outer.scale.setScalar(0.55 + 0.45 * k);
        stand.position.y = -0.9 * (1 - k);
      });
      lanterns.set(room, { at: v(0, 1.9, z - 1.1), power: 1.15 });
      glow(0, 1.9, -0.8, 4.5);
    } else if (scenery === "garden") {
      walk(GATE - 0.3, end + 0.3, 1.9, 6);
      const k = { value: 0 };
      kit.jets(here, range(18).flatMap((i) => [-1, 1].map((e) => ({ at: v(e * 1.86, 0.2, 5 - i * 1.05), turn: e > 0 ? Math.PI : 0, size: v(1.65, 1.85 + (i % 2) * 0.25, 1) }))), k);
      moves.push((walked) => {
        k.value = smooth(room - 0.45, room + 0.1, walked);
      });
      // Hedges with white roses, and rows of cypresses behind.
      const leaves: Vector3[] = [];
      for (const e of [-1, 1]) {
        parts.box(leaf, 0.66, 0.5, deepness - 1.5, e * 2.95, 0.42, middle);
        for (const _ of range(520)) leaves.push(v(e * (2.95 + (random() - 0.5) * 0.76), 0.35 + random() * 0.42, middle + (random() - 0.5) * (deepness - 1.6)));
        for (const i of range(8)) {
          walls.add(kit.cypress, leaf, v(e * (4 + (i % 2) * 0.35), 0.1, 7 - i * 2.6), turnY(i * 2 + e), v(1.25, 5.2 + (i % 3) * 0.7, 1.25));
          lamp(walls, e * 2.25, 1.45, 6 - i * 2.6, 0.75, 0.02);
          parts.box(brass, 0.03, 1.3, 0.03, e * 2.33, 0.8, 6 - i * 2.6);
          parts.box(brass, 0.12, 0.03, 0.03, e * 2.29, 1.45, 6 - i * 2.6);
          glow(e * 2.25, 1.05, 6 - i * 2.6, 1.3);
        }
        walls.add(slab(deepness, 3.6), stone, v(e * 5.6, 1.8, middle), face(e));
        walls.add(slab(deepness, 1.2), drawnEights, v(e * 5.59, 2.6, middle), face(e));
      }
      merlons(5.6, 3.6, GATE, end);
      foliage(here, leaves, leaf, 0.13, ROSE, 7);
      lanterns.set(room, { at: v(0, 3.6, z - 3), power: 0.3 });
    } else if (scenery === "hall") {
      // Two rows of pillars on each side, bows of two colors between them, and a roof with holes like stars.
      roof(6, 6.2, dark as typeof drawn);
      const X = [1.75, 3.9] as const;
      for (const x of X) for (const e of [-1, 1]) for (const i of range(8)) {
        const dz = 7.2 - i * 2.4;
        walls.add(kit.column, stone, v(e * x, 0, dz), undefined, v(1.1, 2.9, 1.1));
        parts.box(shade, 0.5, 0.5, 0.5, e * x, -0.1, dz);
        if (i < 7) BOWS.forEach((bow, n) => walls.add(bow, n % 2 ? stone : inlay, v(e * x, 2.9, dz - 1.2), left));
        if (i < 7) BOWS.forEach((bow, n) => walls.add(bow, n % 2 ? stone : inlay, v(e * x, 4, dz - 1.2), left));
        parts.box(stone, 0.34, 1.2, 0.34, e * x, 3.5, dz);
        if (x === X[0]) BOWS.forEach((bow, n) => walls.add(bow, n % 2 ? stone : inlay, v(e * 2.825, 2.9, dz), undefined, v(0.9, 1, 1)));
      }
      const holes = range(44).map((i) => v(((i * 0.618) % 1) * 7.6 - 3.8, 6.17, 7.4 - (i / 44) * 17));
      holes.forEach((at, i) => walls.add(STAR, ember, at, CEILING, 0.1 + (i % 4) * 0.045));
      kit.shafts(here, holes.filter((_, i) => i % 2 === 0).map((at, i) => ({ at, long: 6.1, r: 0.3 + (i % 3) * 0.12, lean: 0.14 + (i % 4) * 0.03 })), { value: 1 });
      for (const i of range(3)) glow((i - 1) * 1.6, 5.9, 2 - i * 4, 2);
      for (const e of [-1, 1]) {
        walls.add(slab(deepness, 6.2), shade, v(e * 6, 3.1, middle), face(e));
        for (const i of range(7)) {
          lamp(walls, e * 2.82, 2.5, 6 - i * 2.4, 0.7, 1.5);
          glow(e * 2.82, 2.2, 6 - i * 2.4, 1.1);
        }
      }
      lanterns.set(room, { at: v(0, 5.4, z - 2), power: 0.75 });
    } else if (scenery === "pond") {
      // Photos come down as lanterns.
      walk(GATE - 0.3, end + 0.3, 3.2, 4);
      arcade(4.6, 7, GATE - 0.4, () => false);
      roof(6.8, 7.3);
      const PLACES = [[0, 2.5, 0.3, 0.86, 0, 2.3, 0.3], [-0.56, 1.15, 1.5, 0.5, -1.7, 1.55, 0.6], [0.56, 1.25, 1.3, 0.5, 1.7, 1.65, 0.5], [-0.62, 3.65, -1.3, 0.54, -3.05, 2.5, -0.5], [0.66, 3.85, -1.5, 0.54, 3.05, 2.6, -0.5]] as const;
      photos.slice(0, PLACES.length).forEach((src, i) => {
        const [nx, ny, nz, wide_, wx, wy, wz] = PLACES[i] ?? PLACES[0];
        const group = new Group();
        const tall = wide_ * 1.42;
        const { group: picture, print } = kit.framed(wide_, tall, 0.022 + wide_ * 0.03);
        photo(src, room, print, 1 / 1.42);
        const [cord, caps] = [new Timber(), new Many()];
        cord.box(brass, 0.014, 9, 0.014, 0, tall / 2 + 4.6, 0);
        cord.box(gold, wide_ * 0.5, 0.03, 0.16, 0, -tall / 2 - 0.09, 0);
        caps.add(THICK_STAR, gold, v(0, tall / 2 + wide_ * 0.17, -0.01), undefined, wide_ * 0.1);
        caps.add(THICK_STAR, gold, v(0, -tall / 2 - wide_ * 0.17, -0.01), undefined, wide_ * 0.075);
        for (const e of [-1, 1]) caps.add(kit.lampGlass, ember, v(e * (wide_ / 2 + 0.1), -tall / 2 + 0.34 * wide_ + 0.2, 0), undefined, wide_ * 0.42);
        cord.into(group);
        caps.into(group);
        group.add(picture);
        here.add(group);
        hanging.push({ group, index: i, room, place: (wide, k, t) => {
          const own = smooth(i * 0.1, 0.6 + i * 0.1, k);
          group.scale.setScalar(1 + 0.25 * wide);
          group.position.set(nx + (wx - nx) * wide, ny + (wy - ny) * wide + (1 - own) * 6, nz + (wz - nz) * wide);
          group.rotation.set(0, (1 - own) * 3.2 * (i % 2 ? 1 : -1) + Math.sin(t * 0.45 + i * 1.7) * 0.09, Math.sin(t * 0.6 + i * 2) * 0.008);
        } });
      });
      for (const e of [-1, 1]) for (const i of range(5)) {
        lamp(walls, e * (2.35 + (i % 2) * 0.5), 4.4 - (i % 3) * 0.5, 3 - i * 2.6, 1.1, 3.4);
        glow(e * (2.35 + (i % 2) * 0.5), 3.9 - (i % 3) * 0.5, 3 - i * 2.6, 1.7);
      }
      lanterns.set(room, { at: v(0, 5, z - 1), power: 0.5 });
    } else if (scenery === "lamps") {
      // A round room full of lamps, ring over ring; one sees no walls, only lights and their lights in the water.
      for (const e of [-1, 1]) walls.add(slab(deepness, 9), dark, v(e * 7, 4.5, middle), face(e));
      const RINGS = [[1.5, 3.9, 12], [2.4, 3.1, 18], [3.3, 4.5, 22], [4.3, 2.5, 26], [5.3, 3.7, 30], [3.9, 6, 20], [2.2, 5.6, 12]] as const;
      for (const [r, y, count] of RINGS) for (const i of range(count)) {
        const a = (i / count) * Math.PI * 2 + r;
        const at = v(Math.cos(a) * r, y + Math.sin(a * 3 + r) * 0.28, -3 + Math.sin(a) * r * 1.15);
        lamp(walls, at.x, at.y, at.z, 0.72 + (i % 3) * 0.12, 8 - at.y);
        if (i % 2 === 0) glow(at.x, at.y - 0.4, at.z, 1.15);
      }
      for (const r of [1.5, 2.4, 3.3]) {
        const ring = new Mesh(thick(ringShape(r, 0.05), 0.05), brass);
        ring.rotation.x = Math.PI / 2;
        ring.scale.y = 1.15;
        ring.position.set(0, r === 1.5 ? 4.25 : r === 2.4 ? 3.45 : 4.9, -3);
        here.add(ring);
      }
      for (const i of range(26)) {
        const a = i * 2.4;
        const r = 1.1 + Math.sqrt(i) * 0.95;
        walls.add(STAR, ember, v(Math.cos(a) * r, 0.04, -2 + Math.sin(a) * r), LYING, 0.1);
      }
      lanterns.set(room, { at: v(0, 3.4, z - 3), power: 0.6 });
    } else if (scenery === "lake") {
      // Open water: hundreds of small stars have been set afloat, and they make way.
      const COUNT = 320;
      const boats = new InstancedMesh(THICK_STAR, ember, COUNT);
      boats.frustumCulled = false;
      here.add(boats);
      const own = range(COUNT).map((i) => ({ x: (random() - 0.5) * 17, z: 6 - random() * (deepness - 4), s: 0.07 + random() * 0.07, turn: i }));
      const [matrix, turn, spot, size] = [new Matrix4(), new Quaternion(), v(0, 0, 0), v(1, 1, 1)];
      moves.push((walked, t) => {
        if (Math.abs(walked - room) > 1.5) return;
        own.forEach(({ x, z: dz, s, turn: a }, i) => {
          const drift = x + Math.sin(t * 0.12 + a) * 0.25;
          // Around the guest stays a clear lane.
          const lane = drift + Math.sign(drift) * 0.75 * Math.exp(-Math.abs(drift));
          boats.setMatrixAt(i, matrix.compose(spot.set(lane, 0.02 + Math.sin(t * 1.1 + a) * 0.012, dz + Math.cos(t * 0.1 + a) * 0.25), turn.setFromAxisAngle(AXIS, t * 0.1 + a).premultiply(LYING), size.setScalar(s)));
        });
        boats.instanceMatrix.needsUpdate = true;
      });
      own.forEach(({ x, z: dz, s }, i) => i % 3 === 0 && glow(x + Math.sign(x) * 0.75 * Math.exp(-Math.abs(x)), 0.14, dz, s * 7));
      // Small houses on the water, far apart.
      for (const [x, dz] of [[-5.4, -2.5], [5.6, -5.5], [-6.4, -11], [6.2, 2]] as const) kiosk(walls, x, dz);
      lanterns.set(room, { at: v(0, 4, z - 4), power: 0.15 });
    } else if (scenery === "iwan") {
      // A half dome of cells under a wall where the largest pattern draws itself.
      walk(GATE - 0.3, end + 0.3, 1.9, 4);
      for (const e of [-1, 1]) {
        walls.add(slab(deepness, 8.4), stone, v(e * 4.4, 4.2, middle), face(e));
        walls.add(slab(deepness, 1.3), tiles, v(e * 4.39, 0.85, middle), face(e));
        walls.add(slab(deepness, 3.4), drawn, v(e * 4.38, 3.9, middle), face(e));
        for (const i of range(5)) {
          walls.add(kit.column, stone, v(e * 3.6, 0.15, 7.4 - i * 3.8), undefined, v(1.3, 5.6, 1.3));
          lamp(walls, e * 2.9, 3.6, 5.6 - i * 3.8, 1, 3.6);
          glow(e * 2.9, 3.15, 5.6 - i * 3.8, 1.5);
        }
      }
      parts.box(dark, 9, 0.1, deepness - 4.4, 0, 8.4, middle + 2.2);
      const TIERS = 9;
      for (const i of range(TIERS)) {
        const up = (i / TIERS) * Math.PI * 0.5;
        const r = 4.25 * Math.cos(up) ** 0.8;
        const count = Math.max(5, Math.round(17 * Math.cos(up)));
        const wide = (Math.PI * r) / count;
        for (const k of range(count)) {
          const a = ((k + (i % 2 ? 0.5 : 0)) / count) * Math.PI + (i % 2 ? 0 : Math.PI / count / 2);
          walls.add(kit.cell, comb, v(Math.cos(a) * r, 4.9 + i * 0.42, end + 0.35 + Math.sin(a) * r * 0.9), turnY(Math.PI / 2 - a), v(wide * 1.12, 0.62, wide * 1.05));
        }
      }
      walls.add(slab(9, 4), stone, v(0, 6.8, end + 0.34));
      glow(0, 4.6, end + 1.6, 4);
      lanterns.set(room, { at: v(0, 4.5, z + end + 2.6), power: 1.1 });
    } else {
      // Eight arches around still water, and over them a dome of brass that opens.
      const R = 7.6;
      for (const i of range(8)) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
        if (i === 0) continue;
        const [x, dz] = [Math.cos(a) * R, Math.sin(a) * R];
        const turn = turnY(-a - Math.PI / 2);
        walls.add(ROOM_WALL, stone, v(x, 0, dz), turn);
        walls.add(ROOM_RIM, gold, v(x, 0, dz), turn);
        const inward = v(-Math.cos(a), 0, -Math.sin(a));
        walls.add(ROOM_FIELD, drawnEights, v(x, 0, dz).addScaledVector(inward, 0.24), turn);
        walls.add(openings(1.5, 3.9), screen, v(x, 0, dz), turn);
        lamp(walls, x * 0.8, 3.7, dz * 0.8, 1.2, 1.6);
        glow(x * 0.8, 3.15, dz * 0.8, 2);
      }
      for (const i of range(8)) {
        const a = ((i + 0.5) / 8) * Math.PI * 2 + Math.PI / 2;
        const [x, dz] = [Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05];
        walls.add(kit.column, stone, v(x, 0, dz), undefined, v(2, 5.2, 2));
      }
      for (const i of range(3)) for (const k of range(40 - i * 2)) {
        const a = ((k + (i % 2) * 0.5) / (40 - i * 2)) * Math.PI * 2;
        const r = 7.35 - i * 0.32;
        walls.add(kit.cell, comb, v(Math.cos(a) * r, 5.1 + i * 0.5, Math.sin(a) * r), turnY(Math.PI / 2 - a), v(1.2, 0.7, 1.1));
      }
      const ring = new Mesh(thick(ringShape(6.7, 0.14), 0.2), gold);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 6.75;
      here.add(ring);
      // In the middle a star of eight steps, with lamps on it.
      for (const [s, y, look] of [[1.9, 0.02, stone], [1.35, 0.2, tiles], [0.85, 0.38, gold]] as const) walls.add(THICK_STAR, look, v(0, y, 0), LYING, v(s, s, 1));
      for (const i of range(16)) {
        const a = (i / 16) * Math.PI * 2;
        const r = i % 2 ? 1.35 : 1.75;
        walls.add(kit.lampGlass, ember, v(Math.cos(a) * r, 0.78, Math.sin(a) * r), undefined, 0.75);
        glow(Math.cos(a) * r, 0.5, Math.sin(a) * r, 0.9);
      }
      for (const i of range(54)) {
        const a = i * 2.4;
        const r = 2.4 + Math.sqrt(i) * 0.62;
        walls.add(STAR, ember, v(Math.cos(a) * r, 0.04, Math.sin(a) * r), LYING, 0.09);
      }
      lanterns.set(room, { at: v(0, 2.2, z), power: 1.1 });
    }
    walls.into(here);
    parts.into(here);
  }

  // ---- The dome: sixteen leaves of pierced brass, hinged at its ring.
  const seat = way.stops.at(-1)?.z ?? 0;
  const LEAVES = 16;
  const petals = new InstancedMesh(petalShape(6.6, 5.2, LEAVES), pierced, LEAVES);
  const ribs = new InstancedMesh(ribShape(6.6, 5.2), gold, LEAVES);
  for (const mesh of [petals, ribs]) {
    mesh.frustumCulled = false;
    mesh.position.set(0, 6.85, seat);
    scene.add(mesh);
  }
  const openDome = (() => {
    const [matrix, out, tilt, turn] = [new Matrix4(), new Matrix4(), new Matrix4(), new Matrix4()];
    return (k: number) => range(LEAVES).forEach((i) => {
      // Each goes out over the ring it stands on, one a little after the other.
      const own = smooth(0, 1, Math.min(1, Math.max(0, k * 1.5 - (i % 2) * 0.35)));
      out.makeTranslation(6.6, 0, 0);
      tilt.makeRotationZ(-own * 1.55);
      turn.makeRotationY((i / LEAVES) * Math.PI * 2);
      matrix.copy(turn).multiply(out).multiply(tilt);
      petals.setMatrixAt(i, matrix);
      ribs.setMatrixAt(i, matrix);
      petals.instanceMatrix.needsUpdate = ribs.instanceMatrix.needsUpdate = true;
    });
  })();

  // ---- Outside: a wall with a star of brass in its middle, that opens like an eye.
  const outside = new Group();
  scene.add(outside);
  const EYE = { r: 1.78, y: 2.75 };
  const blades = new InstancedMesh(bladeShape(EYE.r * 1.03, 16), kit.shone(kit.std(rosette(), { color: new Color(tones.gold), alphaTest: 0.4, side: DoubleSide, roughness: 0.3, metalness: 0.75 }), 0.9), 16);
  blades.frustumCulled = false;
  blades.position.set(0, EYE.y, -0.2);
  const shutEye = (() => {
    const [matrix, turn, slip, roll, back] = [new Matrix4(), new Matrix4(), new Matrix4(), new Matrix4(), new Matrix4()];
    return (k: number) => {
      range(16).forEach((i) => {
        turn.makeRotationZ((i / 16) * Math.PI * 2 + k * 0.9);
        // Around its outer corner, as the blades of a lens do.
        slip.makeTranslation(EYE.r, 0, -i * 0.002);
        roll.makeRotationZ(-k * 2.05);
        back.makeTranslation(-EYE.r, 0, 0);
        blades.setMatrixAt(i, matrix.copy(turn).multiply(slip).multiply(roll).multiply(back));
      });
      blades.instanceMatrix.needsUpdate = true;
    };
  })();
  {
    const [walls, parts] = [new Many(), new Timber()];
    const wall = openingWall(8.5, 7.6, EYE.r, EYE.y);
    walls.add(thick(wall, 0.9), stone, v(0, 0, 0));
    const field = openingOf(2.5, 6.6);
    field.holes.push(circle(EYE.r + 0.16, EYE.y));
    walls.add(new ShapeGeometry(field, 24), drawn, v(0, 0, 0.462));
    walls.add(thick(rimOf(2.5, 6.6, 0.14), 0.14), gold, v(0, 0, 0.47));
    walls.add(thick(kit.frame(2.95, 7.25, 0.08), 0.08), gold, v(0, 0, 0.47));
    for (const [r, b] of [[EYE.r, 0.13], [EYE.r + 0.2, 0.04]] as const) {
      const ring = new Mesh(thick(ringShape(r + b, b), 0.2), gold);
      ring.position.set(0, EYE.y, 0.46);
      outside.add(ring);
    }
    for (const i of range(21)) walls.add(kit.merlon, stone, v((i - 10) * 0.84, 7.6, 0));
    for (const e of [-1, 1]) {
      for (const [y, h, kind] of [[0.4, 3.1, "keel"], [4, 2.7, "keel"]] as const) for (const i of range(2)) {
        const x = e * (4.15 + i * 2.1);
        walls.add(openings(0.72, h), y > 1 ? tiles : drawnEights, v(x, y, 0.456));
        walls.add(thick(rimOf(0.72, h, 0.07, kind), 0.1), gold, v(x, y, 0.46));
      }
      // Two slender towers.
      for (const [r, y, h] of [[0.55, 0, 9.5], [0.42, 9.5, 3]] as const) walls.add(new CylinderGeometry(r * 0.92, r, h, 16), stone, v(e * 7.4, y + h / 2, -0.6));
      for (const y of [6.9, 9.5]) {
        walls.add(new CylinderGeometry(0.78, 0.5, 0.35, 16), gold, v(e * 7.4, y, -0.6));
        for (const k of range(12)) parts.box(gold, 0.05, 0.4, 0.05, e * 7.4 + Math.cos(k * 0.5236) * 0.72, y + 0.35, -0.6 + Math.sin(k * 0.5236) * 0.72);
      }
      walls.add(ONION, tiles, v(e * 7.4, 12.5, -0.6), undefined, 0.5);
      parts.box(stone, 6, 0.24, 20, e * 5.3, 0.06, 10.4);
      walls.add(slab(20, 0.16), tiles, v(e * 2.296, 0.08, 10.4), face(e));
      parts.box(gold, 0.05, 0.05, 20, e * 2.33, 0.18, 10.4);
      for (const i of range(5)) {
        const dz = 2.6 + i * 3;
        walls.add(JAR, tiles, v(e * 3, 0.18, dz), undefined, 1.15);
        walls.add(kit.cypress, leaf, v(e * 3, 0.9, dz), turnY(i), v(1.1, 3.4, 1.1));
        walls.add(STAR, ember, v(e * (1.2 + (i % 2) * 0.5), 0.05, dz - 1), LYING, 0.15);
        halos.push({ at: v(e * (1.2 + (i % 2) * 0.5), 0.1, dz - 1), size: 0.7 });
      }
    }
    walls.into(outside);
    parts.into(outside);
    outside.add(blades);
  }
  // What shines through the star while it is shut.
  const behind = new Mesh(new PlaneGeometry(6, 6), new ShaderMaterial({
    uniforms: { warm: light.warm, k: { value: 1 } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: "varying vec2 u; void main() { u = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform vec3 warm; uniform float k; varying vec2 u; void main() { float d = length(u) * 2.; gl_FragColor = vec4(warm * k * (pow(max(1. - d, 0.), 2.) * 1.1 + pow(max(1. - d, 0.), 8.) * 2.2), 1.); }",
  }));
  behind.position.set(0, EYE.y, -1.6);
  scene.add(behind);

  // ---- The palace far away: domes that one sees over the walls, and on the lake.
  const palace = new Group();
  {
    const tint = new MeshBasicMaterial({ color: deep.clone().lerp(new Color(tones.dusk), 0.35).multiplyScalar(0.55), fog: false });
    const many = new Many();
    for (const [x, r, y] of [[0, 9, 17], [-15, 4.6, 11], [15, 4.6, 11], [-25, 3.4, 8], [25, 3.4, 8]] as const) {
      many.add(ONION, tint, v(x, y, 0), undefined, r);
      many.add(new CylinderGeometry(r, r, y, 20), tint, v(x, y / 2, 0));
    }
    for (const x of [-33, -20, 20, 33]) {
      many.add(new CylinderGeometry(0.9, 1.3, 33, 10), tint, v(x, 16.5, 0));
      many.add(ONION, tint, v(x, 33, 0), undefined, 1.5);
    }
    const base = new Timber();
    base.box(tint, 80, 7, 1, 0, 3.5, 0);
    const lit = new MeshBasicMaterial({ color: new Color(tones.glow).multiplyScalar(1.1), fog: false });
    for (const i of range(37)) many.add(filled(openingOf(0.5, 2)), lit, v((i - 18) * 2, 2.4, 0.8));
    for (const i of range(9)) many.add(filled(openingOf(0.35, 2)), lit, v((i - 4) * 1.9, 13, 9.3));
    many.into(palace);
    base.into(palace);
  }
  scene.add(palace);

  scene.add(kit.halos(halos, height));
  // ---- Small lights that rise.
  const SPECKS = 170;
  const specks = new BufferGeometry();
  specks.setAttribute("position", new BufferAttribute(Float32Array.from({ length: SPECKS * 3 }, () => random()), 3));
  specks.setAttribute("own", new BufferAttribute(Float32Array.from({ length: SPECKS }, random), 1));
  const at = { value: v(0, 0, 0) };
  const dust = new Points(specks, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { t: time, h: height, at, warm: light.warm },
    vertexShader: "attribute float own; uniform float t, h; uniform vec3 at; varying float a; void main() { vec3 box = vec3(11., 7., 13.); vec3 p = position * box + vec3(sin(t * .2 + own * 50.) * .5, t * (.08 + own * .12), cos(t * .17 + own * 30.) * .5); p = at + mod(p - at, box) - box * vec3(.5, .3, .97); vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp((.006 + own * .012) * h / -m.z * 2., 1., 20.); a = (.4 + .6 * sin(t * (.5 + own) + own * 60.)) * smoothstep(.4, 2., -m.z) * step(.05, p.y); }",
    fragmentShader: "uniform vec3 warm; varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(warm * max(a, 0.) * .55 * pow(max(1. - d, 0.), 2.), 1.); }",
  }));
  dust.frustumCulled = false;
  scene.add(dust);

  // ---- Light. At night without shadows: the lamps are in the stone itself (mihrab-kit.ts).
  renderer.shadowMap.enabled = false;
  const all = new HemisphereLight(0xffffff, 0x8a7a64, 1);
  const moon = new DirectionalLight(0xffffff, 0.6);
  scene.add(all, moon, moon.target);
  const reflected = new Scene();
  reflected.background = deep.clone().multiplyScalar(0.8);
  for (const [tone, spot, size] of [["#ffcf8a", v(-4, 3, 6), 4], ["#ffb060", v(6, 1, -4), 3], ["#9fb4f0", v(0, 7, 0), 6]] as const) {
    const shine = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ color: new Color(tone).multiplyScalar(2.6), side: DoubleSide }));
    shine.position.copy(spot);
    shine.lookAt(0, 0, 0);
    reflected.add(shine);
  }
  scene.environment = new PMREMGenerator(renderer).fromScene(reflected, 0.05).texture;
  scene.environmentIntensity = 0.4;
  const [dusk, night] = [new Color(tones.dusk), new Color(tones.night)];
  const [ember_, tint] = [new Color("#e08a5c"), new Color()];
  const setHour = (k: number) => {
    sky.top.value.copy(deep).multiplyScalar(0.7 - 0.35 * k);
    sky.mid.value.copy(dusk).lerp(night, 0.35 + 0.5 * k).multiplyScalar(0.85 - 0.3 * k);
    sky.low.value.copy(dusk).lerp(ember_, 0.5 * (1 - k)).multiplyScalar(0.9 - 0.45 * k);
    sky.stars.value = 0.35 + k * 0.65;
    sky.moonAt.value.set(0.26 - k * 0.1, 0.34 + k * 0.42, -1).normalize();
    fog.color.copy(sky.low.value).lerp(sky.mid.value, 0.6).multiplyScalar(0.55);
    all.color.copy(dusk).lerp(tint.set(0xffffff), 0.3);
    all.groundColor.copy(night).lerp(dusk, 0.4);
    all.intensity = 1.05 - k * 0.25;
    moon.color.copy(dusk).lerp(tint.set(0xffffff), 0.55);
  };

  const [eye, look, source, spot] = [v(0, 0, 0), v(0, 0, 0), v(0, 0, 0), v(0, 0, 0)];
  const starts = way.stops.map(({ z }) => z + GATE);
  const frame: Place["frame"] = ({ t, began, opened, walked, pace, pointer, aspect }, camera) => {
    const distance = Math.max(10.5, 2.35 / (HALF_VIEW * aspect) + 0.5);
    const wide = smooth(0.75, 1.3, aspect);
    const [turn, go, enter] = [smooth(0.1, 2.4, opened), smooth(0.9, 4.6, opened), smooth(3.4, 5.4, opened)];
    along(way.keys, walked, "eye", eye);
    along(way.keys, walked, "look", look);
    setHour(last > 1 ? Math.max(0, (walked - 1) / (last - 1)) : 1);
    if (enter < 1) {
      const z = distance + 1.6 * (1 - smooth(0, 5, began)) + (-2.4 - distance) * go;
      camera.position.set(Math.sin(t * 0.18) * 0.22 * (1 - go) + pointer.x * 0.8 * (1 - go), 1.5 + (EYE.y - 0.35 - 1.5) * smooth(0, 0.8, go) * (1 - enter), z);
      camera.position.lerp(eye, enter);
      look.lerp(spot.set(0, 3.1 - 0.5 * go, -4), 1 - enter);
    } else camera.position.copy(eye);
    // Gliding, not walking: long, slow waves.
    const loose = Math.min(1, Math.max(0, walked - 1)) * enter;
    camera.position.x += Math.sin(t * 0.21) * 0.07 * loose + pointer.x * 0.5 * enter;
    camera.position.y = Math.max(0.32, camera.position.y + Math.sin(t * 0.47) * 0.035 - pointer.y * 0.25 * enter);
    camera.lookAt(look);
    camera.rotateZ(Math.sin(t * 0.33) * 0.004 + pace * -0.01 * Math.sin(walked * 3.1));
    const { z } = camera.position;
    light.calm.value = z > 0 ? 4.9 : 99;

    shutEye(turn);
    outside.visible = blades.visible = z > -4;
    behind.visible = z > -1.4 && turn < 1;
    const shine = (behind.material as ShaderMaterial).uniforms.k;
    if (shine) shine.value = (0.35 + 0.65 * smooth(0.2, 3, began)) * (1 - smooth(0.5, 1, turn));
    for (const [room, place] of places) place.visible = Math.abs(walked - room) < 1.02 + (room > walked ? 0.25 : 0) && (room === 1 || walked > 1.01 || opened > 5);
    const nearEnd = walked > last - 1.3;
    petals.visible = ribs.visible = nearEnd;
    for (const move of moves) move(walked, t, wide);

    // Light goes ahead: a place is dark until the guest is on the way into it.
    const n = Math.min(last - 1, Math.max(0, Math.floor(walked - 0.4)));
    const into = smooth(0, 0.6, walked - 0.4 - n);
    const [from, to] = [starts[n] ?? 0, starts[n + 1] ?? (starts[n] ?? 0) - 18];
    const isIn = walked > 1.001 ? 1 : smooth(1.6, 6.4, opened);
    light.front.value = walked <= 1.001 ? 24 - 24 * smooth(0.1, 2.6, began) + (to - 2.5) * isIn : from - 2.5 + (to - from) * into;
    const nearest = Math.min(last, Math.max(1, Math.round(walked)));
    const lantern = lanterns.get(nearest);
    if (lantern) light.lamp.value.copy(lantern.at);
    light.power.value = (lantern?.power ?? 0) * smooth(0.5, 0.2, Math.abs(walked - nearest)) * smooth(1.5, 5, opened) * 2.4;

    const arrived = last > 1 ? smooth(last - 0.42, last - 0.02, walked) : smooth(3.5, 7, opened);
    if (nearEnd) openDome(arrived);
    for (const { group, room, place } of hanging) {
      group.visible = Math.abs(walked - room) < 1.2;
      const leaving = smooth(room + 0.03, room + 0.3, walked);
      place(wide, smooth(room - 0.5, room - 0.02, walked), t);
      group.position.y += leaving * 4.5;
    }
    dome.position.copy(camera.position);
    palace.position.set(camera.position.x * 0.9, -1.5, z - 135);
    palace.visible = !nearEnd;
    water.position.z = z - 70;
    at.value.copy(camera.position);
    moon.target.position.set(0, 0, z - 5);
    moon.position.copy(moon.target.position).add(spot.set(6, 12, 9));
    render(scene, camera, height.value * aspect, height.value);
    if (enter < 1) source.set(0, EYE.y, -1.6);
    else source.copy(camera.position).addScaledVector(sky.moonAt.value, 100);
    return { source, rays: enter < 1 ? (z > -0.6 ? 0.55 + turn * 0.25 : 0) : 0.1 * smooth(0, 0.2, walked - 1 + (opened - 5.4) * 0.1) };
  };
  return { scene, film: { glowsFrom: 0.95, glow: 0.3, exposure: 1.12, edge: 0.55 }, opensIn: 5.4, frame, hanging, far: 260 };
};

// ---- Shapes that only this way has.
const AXIS = v(0, 0, 1);
const LYING = new Quaternion().setFromAxisAngle(v(1, 0, 0), -Math.PI / 2);
const CEILING = new Quaternion().setFromAxisAngle(v(1, 0, 0), Math.PI / 2);
const filledMetric = (shape: ReturnType<typeof openingOf>) => new ShapeGeometry(shape, 14);
const WINDOW_WALL = (() => {
  const shape = pathOf([[-1.5, 0], [1.5, 0], [1.5, 6], [-1.5, 6]]);
  shape.holes.push(pathOf(archPoints(0.95, 4.2).map(({ x, y }) => [x, y + 0.65] as const)));
  return thick(shape, 0.3);
})();
const WINDOW_RIM = thick(rimOf(0.95, 4.2, 0.07), 0.1);
const ROOM_WALL = thick(wallWith(3.2, 5.4, 1.5, 3.9), 0.45);
const ROOM_RIM = thick(rimOf(1.48, 3.87, 0.13), 0.56);
const ROOM_FIELD = new ShapeGeometry(wallWith(2, 4.9, 1.66, 4.15), 12);
function openingWall(half: number, tall: number, r: number, y: number) {
  const shape = pathOf([[-half, 0], [half, 0], [half, tall], [-half, tall]]);
  shape.holes.push(circle(r, y));
  return shape;
}
/** Stones of an arch, one by one, so that they can have two colors. */
const BOWS = range(9).map((i) => {
  const [a, b] = [(i / 9) * Math.PI, ((i + 1) / 9) * Math.PI];
  const points = [...range(5).map((k) => a + ((b - a) * k) / 4).map((u) => [Math.cos(u) * 1.2, Math.sin(u) * 1.15] as const), ...range(5).map((k) => b + ((a - b) * k) / 4).map((u) => [Math.cos(u) * 0.9, Math.sin(u) * 0.86] as const)];
  return thick(pathOf(points), 0.3);
});
const curveOf = (r: number, tall: number, u: number) => ({ x: r * Math.cos(u * Math.PI * 0.5) ** 0.85, y: tall * Math.sin(u * Math.PI * 0.5) * (1 + 0.16 * u ** 6) });
/** One of the leaves of the dome, its foot at 0. */
function petalShape(r: number, tall: number, count: number) {
  const [UP_, ACROSS] = [14, 3];
  const [places, uvs, faces] = [[] as number[], [] as number[], [] as number[]];
  for (const j of range(UP_ + 1)) for (const i of range(ACROSS + 1)) {
    const { x, y } = curveOf(r, tall, j / UP_);
    const a = ((i / ACROSS) * 2 - 1) * (Math.PI / count);
    places.push(Math.cos(a) * x - r, y, Math.sin(a) * x);
    uvs.push((i / ACROSS) * 1.5 * (x / r) + 0.75 * (1 - x / r), (j / UP_) * 5);
    if (j < UP_ && i < ACROSS) {
      const q = j * (ACROSS + 1) + i;
      faces.push(q, q + ACROSS + 1, q + 1, q + 1, q + ACROSS + 1, q + ACROSS + 2);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(places, 3));
  shape.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}
function ribShape(r: number, tall: number) {
  const line = new CatmullRomCurve3(range(15).map((j) => {
    const { x, y } = curveOf(r, tall, j / 14);
    const a = Math.PI / 16;
    return v(Math.cos(a) * x - r, y, Math.sin(a) * x);
  }));
  return new TubeGeometry(line, 20, 0.055, 6);
}
const ROSE = new SphereGeometry(1, 6, 5);
/** Small leaves over a hedge, and a flower here and there. */
function foliage(parent: Group, leaves: readonly Vector3[], look: Material, size: number, flower: BufferGeometry, every: number) {
  const shape = new PlaneGeometry(1, 1);
  const mesh = new InstancedMesh(shape, look, leaves.length);
  const roses = new InstancedMesh(flower, new MeshBasicMaterial({ color: 0xb9b4a8 }), Math.ceil(leaves.length / every));
  const matrix = new Matrix4();
  const turn = new Quaternion();
  leaves.forEach((at_, i) => {
    turn.setFromAxisAngle(v(random() - 0.5, random(), random() - 0.5).normalize(), random() * 6);
    mesh.setMatrixAt(i, matrix.compose(at_, turn, v(size, size, size)));
    if (i % every === 0) roses.setMatrixAt(i / every, matrix.compose(at_.clone().setY(at_.y + 0.05), turn, v(0.045, 0.045, 0.045)));
  });
  parent.add(mesh, roses);
}
const KIOSK_FLOOR = new CylinderGeometry(1.5, 1.6, 0.3, 8);
const KIOSK_RING = new CylinderGeometry(1.42, 1.35, 0.36, 8);

export const start = (house: House, options: Options): Promise<Walk> => walkThrough(garden, house, options);

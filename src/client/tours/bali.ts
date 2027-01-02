import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, Group, HemisphereLight, InstancedMesh, type IUniform, Matrix4, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, PMREMGenerator, PointLight, Points, Quaternion, Scene, ShaderMaterial, SphereGeometry, TubeGeometry, CatmullRomCurve3, Vector3 } from "three";
import type { House, Walk } from "../tour";
import { craft, type Flower, Many, turnY } from "./bali-kit";
import { along, HALF_VIEW, type Key, random, range, smooth, Timber, v } from "./kit";
import { flameCloud } from "./tools";
import { type MakePlace, type Options, type Place, type RoomPlan, walkThrough } from "./walk";

/**
 * T-140: one climb up a holy mountain, from sunset to the full moon. The two halves of a split gate slide apart before the sun;
 * then every room lies higher than the one before: around a screen of stone, under bending penjor, between the spouts of a holy
 * spring, through a waterfall that parts, over a pond where lotus flowers lift the photos, past a banyan full of fireflies, into
 * the clouds and through golden doors out of them, to a pavilion above a sea of clouds.
 */
type Scenery = "screen" | "penjor" | "portrait" | "spring" | "falls" | "pond" | "forest" | "mist" | "heaven" | "seat";
/** Pages of words go through these in turn. A long invitation comes back to `AGAIN` below the clouds. */
const FIRST: readonly Scenery[] = ["screen", "penjor", "spring", "falls", "forest", "mist", "heaven"];
const AGAIN: readonly Scenery[] = ["forest", "penjor", "spring"];
/** How far it is to the next place, how much higher that is, how wide the level ground is, and whether rocks (1) or the valley (-1) are beside it. */
const SHAPE: Record<Scenery, { long: number; rise: number; half: number; side: number }> = {
  screen: { long: 15, rise: 2.4, half: 6.5, side: -0.3 },
  penjor: { long: 17, rise: 3.2, half: 3.4, side: -1 },
  portrait: { long: 12, rise: 2.2, half: 4.2, side: -0.7 },
  spring: { long: 16, rise: 3, half: 4.6, side: 0.9 },
  falls: { long: 19, rise: 4.4, half: 7.5, side: 1 },
  pond: { long: 19, rise: 2.6, half: 9, side: -0.35 },
  forest: { long: 17, rise: 3.6, half: 4, side: 0.35 },
  mist: { long: 18, rise: 4.6, half: 4.4, side: -1 },
  heaven: { long: 26, rise: 2.8, half: 5.5, side: -1 },
  seat: { long: 0, rise: 0, half: 7, side: -1 },
};
const STEP = 0.19;
const GATE_Z = 0;

type Stop = { kind: RoomPlan["kind"]; photos: string[]; room: number; scenery: Scenery; z: number; y: number; side: 1 | -1 };
function plan(rooms: readonly RoomPlan[]) {
  const words = rooms.filter(({ kind }) => kind === "curtain").length;
  // The last two before the seat are always the clouds and the golden doors, however short the invitation is.
  const ofWords = (i: number): Scenery => {
    if (i && i === words - 1) return "heaven";
    if (i > 1 && i === words - 2) return "mist";
    return i < 5 ? (FIRST[i] ?? "forest") : (AGAIN[(i - 5) % AGAIN.length] ?? "forest");
  };
  const keys: Key[] = [];
  const stops: Stop[] = [];
  let [z, y, word, portraits] = [-9.5, 0, 0, 0];
  rooms.forEach(({ kind, photos }, i) => {
    const scenery: Scenery = kind === "wall" ? "portrait" : kind === "gallery" ? "pond" : kind === "seat" ? "seat" : ofWords(word++);
    const side = kind === "wall" && portraits++ % 2 ? -1 : 1;
    stops.push({ kind, photos, room: i + 1, scenery, z, y, side });
    z -= SHAPE[scenery].long;
    y += SHAPE[scenery].rise;
  });
  const key = (at: number, [x, h, d]: readonly [number, number, number], [lx, lh, ld]: readonly [number, number, number], { y: y_, z: z_ }: Stop, isStop = false) => keys.push({ at, eye: v(x, y_ + h, z_ + d), look: v(lx, y_ + lh, z_ + ld), stops: isStop });
  for (const stop of stops) {
    const { scenery, room, side } = stop;
    const { long, rise } = SHAPE[scenery];
    const up = [0, rise + 1.9, -long - 1] as const;
    if (scenery === "screen") {
      key(room, [0, 1.95, 6.5], [0, 2.3, 0], stop, true);
      key(room + 0.3, [3.55, 1.7, 1.5], [3.1, 1.7, -5], stop);
      key(room + 0.58, [2, 1.9, -4.4], up, stop);
    } else if (scenery === "penjor") {
      key(room, [0, 1.6, 6.2], [0, 2.5, -1], stop, true);
      key(room + 0.5, [0.5, 3.1, -4], up, stop);
    } else if (scenery === "portrait") {
      key(room, [side * 0.3, 1.45, 5.7], [0, 1.5, 0], stop, true);
      key(room + 0.34, [side * 2.35, 1.9, 1.2], [side * 1.5, 2.2, -6], stop);
      key(room + 0.66, [side * 0.7, 2.6, -4.5], up, stop);
    } else if (scenery === "spring") {
      key(room, [0, 1.5, 6.4], [0, 1.75, -1], stop, true);
      key(room + 0.5, [-0.4, 2.7, -3.4], up, stop);
    } else if (scenery === "falls") {
      key(room, [0, 1.6, 8.2], [0, 3.1, 0], stop, true);
      key(room + 0.42, [0, 2, -0.4], [0, 4, -8], stop);
      key(room + 0.7, [0.3, 4.8, -6.4], up, stop);
    } else if (scenery === "pond") {
      key(room, [0, 2.5, 6.4], [0, 1.85, 0], stop, true);
      key(room + 0.26, [0, 1.2, 3.6], [0, 1.5, -4], stop);
      key(room + 0.62, [0.5, 3.4, -6.6], up, stop);
    } else if (scenery === "forest") {
      key(room, [0.4, 1.5, 6.3], [-0.3, 2.7, -1], stop, true);
      key(room + 0.5, [0.9, 3.5, -4], up, stop);
    } else if (scenery === "mist") {
      key(room, [0, 1.7, 6.4], [0, 3.1, -2], stop, true);
      key(room + 0.5, [-0.5, 4.2, -4.8], up, stop);
    } else if (scenery === "heaven") {
      key(room, [0, 1.3, 9], [0, 3.2, 0], stop, true);
      key(room + 0.36, [0, 1.7, 1.6], [0, 2.2, -8], stop);
      // Out over the clouds, and down to the pavilion.
      key(room + 0.66, [-7.6, 8.4, -7.5], [1.6, 7.4, -long], stop);
    } else key(room, [0, 1.75, 14.2], [0, 4.5, 0], stop, true);
  }
  return { keys, stops, end: z, top: y };
}

/** Sunset at the foot, full moon at the top. */
const DUSK = [
  { at: 0, top: 0x3c4f93, mid: 0xe98a62, low: 0xffc465, sun: 0xffa050, power: 3.1, all: 1.15, stars: 0, hill: 0x5a4a63, moon: 0 },
  { at: 0.2, top: 0x343c86, mid: 0xd96a6c, low: 0xffa04c, sun: 0xff8442, power: 2.5, all: 1.05, stars: 0.05, hill: 0x4a3c60, moon: 0 },
  { at: 0.42, top: 0x1f2560, mid: 0x77468a, low: 0xe4685a, sun: 0xff7a5c, power: 1.25, all: 0.9, stars: 0.35, hill: 0x2f2b55, moon: 0.35 },
  { at: 0.64, top: 0x0b1138, mid: 0x26295f, low: 0x614676, sun: 0x9db4ff, power: 1.1, all: 0.66, stars: 0.9, hill: 0x191c42, moon: 0.9 },
  { at: 1, top: 0x050922, mid: 0x152353, low: 0x3d4b86, sun: 0xb4c8ff, power: 1.75, all: 0.7, stars: 1, hill: 0x141a3e, moon: 1 },
] as const;

const mountain: MakePlace = ({ renderer, rooms, time, height, photo }) => {
  const way = plan(rooms);
  const last = rooms.length;
  const kit = craft(time);
  const { std, gold, brass, brick, stone, pale, rock, moss, boulder, carvedStone, pradaPlum, redCloth, petal, flower, flame, sameSize, sheet, beads } = kit;
  const scene = new Scene();
  const fog = new Fog(0xffc465, 20, 120);
  scene.fog = fog;
  const misty = way.stops.find(({ scenery }) => scenery === "mist");
  const upper = way.stops.find(({ scenery }) => scenery === "heaven");
  /** The top of the clouds: over the heads of who stands in the mist, under the feet of who goes through the golden doors. */
  const CLOUDS = upper ? upper.y - 1.5 : way.top - 2.5;
  const ABYSS = -16;

  // ---- The sky with its moon.
  const sky = { top: { value: new Color() }, mid: { value: new Color() }, low: { value: new Color() }, glow: { value: new Color() }, from: { value: new Vector3(0, 0.1, -1) }, moonAt: { value: new Vector3(0, 0.3, -1) }, moon: { value: 0 }, wide: { value: 0.05 }, stars: { value: 0 }, t: time };
  const NOISE = `float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 3.) * .26 + noise(p * 4.3 + 7.) * .14 + noise(p * 9.1) * .07; }`;
  const SKY = `uniform vec3 top, mid, low, glow, from, moonAt; uniform float stars, t, moon, wide;
    vec3 skyAt(vec3 d) { float h = max(d.y, 0.); vec3 c = mix(low, mid, smoothstep(0., .2, h)); c = mix(c, top, smoothstep(.12, .7, h)); float s = max(dot(d, normalize(from)), 0.); c += glow * (pow(s, 6.) * .24 + pow(s, 70.) * .5) * (1. - moon); float m = max(dot(d, normalize(moonAt)), 0.); return c + vec3(.5, .62, 1.) * moon * (pow(m, 14.) * .2 + pow(m, 160.) * .3); }`;
  const dome = new Mesh(new SphereGeometry(300, 40, 24), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: sky,
    vertexShader: "varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; ${NOISE} ${SKY}
      void main() {
        vec3 n = normalize(d); vec3 c = skyAt(n); vec3 f = normalize(from); float s = dot(n, f);
        c += glow * smoothstep(.9982, .9989, s) * 2.6 * (1. - moon);
        // Long bands of cloud over the sunset.
        vec2 p = vec2(atan(n.x, -n.z) * 2.2 + t * .004, n.y * 13.); float band = fbm(p * vec2(1.4, 1.)); band = smoothstep(.45, .78, band) * smoothstep(.03, .1, n.y) * smoothstep(.75, .25, n.y);
        c = mix(c, mix(mid, glow, .35) * 1.1 + glow * .5 * pow(max(s, 0.), 5.), band * .62 * (1. - moon * .75));
        vec2 g = vec2(atan(n.x, n.z) * 80., n.y * 100.); vec2 cell = floor(g); float r = hash(cell); vec2 off = fract(g) - .5 - (vec2(hash(cell + 3.), hash(cell + 9.)) - .5) * .6;
        vec3 m = normalize(moonAt); float a = acos(clamp(dot(n, m), -1., 1.)) / wide;
        c += stars * (1. - band) * step(.84, r) * smoothstep(.16 * (r - .82) * 7., 0., length(off)) * (.5 + .5 * sin(t * (1. + r * 3.) + r * 90.)) * vec3(1.3, 1.4, 1.6) * smoothstep(.02, .2, n.y) * smoothstep(1., 1.3, a);
        vec3 side = normalize(cross(m, vec3(0., 1., 0.))); vec2 q = vec2(dot(n, side), dot(n, cross(side, m))) / wide;
        float seas = fbm(q * 2.2 + 4.) * .7 + fbm(q * 5. + 9.) * .3; vec3 face = mix(vec3(.92, .87, .74), vec3(.4, .42, .5), smoothstep(.36, .64, seas)) * (1. - .22 * a * a);
        c = mix(c, face, moon * smoothstep(1., .975, a));
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  dome.frustumCulled = false;
  scene.add(dome);
  // Mount Agung ahead, other tops around it.
  const hills = [[230, 62, 0.35, 5], [170, 24, 0.62, 9]].map(([far = 200, tall = 20, near = 0.5, turns = 8], row) => {
    const AROUND = 320;
    const [places, faces] = [[] as number[], [] as number[]];
    for (const i of range(AROUND + 1)) {
      const a = (i / AROUND) * Math.PI * 2;
      const off = Math.abs(a - Math.PI * 1.5 - 0.3);
      const cone = row ? 0 : Math.max(0, 1 - off / 0.62) ** 1.5 * 1.02 - Math.max(0, 1 - off / 0.035) * 0.035;
      const rough = (0.5 + 0.5 * Math.sin(a * turns + row)) * 0.16 + 0.05 * Math.sin(a * turns * 2.7 + 2) + 0.018 * Math.sin(a * turns * 9) + 0.01 * Math.sin(a * turns * 23);
      places.push(Math.cos(a) * far, tall * (0.1 + rough + cone), Math.sin(a) * far, Math.cos(a) * far, -60, Math.sin(a) * far);
      if (i < AROUND) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(places, 3));
    shape.setIndex(faces);
    const hill = { value: new Color() };
    const mesh = new Mesh(shape, new ShaderMaterial({
      side: DoubleSide, uniforms: { ...sky, hill, near: { value: near } },
      vertexShader: "varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec3 p; uniform vec3 hill; uniform float near; ${SKY} void main() { float mist = smoothstep(${(tall * 0.5).toFixed(1)}, -4., p.y); gl_FragColor = vec4(mix(mix(mix(mid, low, .5), hill, near + .25), low, mist * .85), 1.); }`,
    }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, hill };
  });

  // ---- The mountain itself. The way is level at every stop, and stairs between them.
  const stretch = (z: number) => {
    const stops = way.stops;
    let i = 0;
    while (i < stops.length - 1 && z <= (stops[i + 1]?.z ?? 0)) i++;
    const [here, next] = [stops[i], stops[i + 1]];
    return { here: here ?? { z: 0, y: 0, scenery: "screen" as Scenery }, next };
  };
  /** The stairs of a stretch begin behind the place and end before the next one. */
  const LEVEL = { behind: { screen: 5.2, penjor: 3, portrait: 2.6, spring: 4.4, falls: 3.4, pond: 8.6, forest: 3.2, mist: 3.4, heaven: 2.4, seat: 99 } satisfies Record<Scenery, number>, before: { screen: 20, penjor: 7, portrait: 5, spring: 7, falls: 8.8, pond: 7.4, forest: 7, mist: 7, heaven: 9.6, seat: 14 } satisfies Record<Scenery, number> };
  const pathAt = (z: number): number => {
    const { here, next } = stretch(z);
    if (!next || z > here.z) return here.y;
    const [from, to] = [here.z - LEVEL.behind[here.scenery], next.z + LEVEL.before[next.scenery]];
    return here.y + (next.y - here.y) * Math.min(1, Math.max(0, (z - from) / (to - from)));
  };
  const mixed = (z: number, what: "half" | "side") => {
    const { here, next } = stretch(z);
    const a = SHAPE[here.scenery][what];
    if (!next || z > here.z) return a;
    const u = smooth(here.z - LEVEL.behind[here.scenery] * 0.8, next.z + LEVEL.before[next.scenery] * 0.9, z);
    const b = SHAPE[next.scenery][what];
    const thin = what === "half" ? (a + (b - a) * u) * (1 - 0.6 * Math.sin(u * Math.PI)) : a + (b - a) * u;
    return what === "half" ? Math.max(1.9, thin) : thin;
  };
  const ponds = way.stops.filter(({ scenery }) => scenery === "pond" || scenery === "falls" || scenery === "spring");
  const wetAt = (x: number, z: number): number => ponds.reduce((deepest, { scenery, z: pz }) => {
    const [dx, dz] = [Math.abs(x), z - pz];
    if (scenery === "pond") return Math.max(deepest, smooth(0, 0.8, Math.min(8.2 - Math.hypot(dx, (dz - 0.5) * 1.12), 9)));
    if (scenery === "falls") return Math.max(deepest, dx < 1.45 ? 0 : smooth(0, 0.6, Math.min(6.2 - dx, 6 - dz, dz + 2)));
    return Math.max(deepest, dx < 2 ? 0 : smooth(0, 0.25, Math.min(3.4 - dx, 5.4 - dz, dz + 3.4)));
  }, 0);
  // The land is worked out row by row, and what belongs to the whole row only once.
  const row = { z: Number.NaN, base: 0, half: 0, side: 0 };
  const landAt = (x: number, z: number): number => {
    if (row.z !== z) Object.assign(row, { z, base: pathAt(z), half: mixed(z, "half"), side: mixed(z, "side") });
    const { base } = row;
    const out = Math.max(0, Math.abs(x) - row.half + Math.sin(z * 0.5 + x * 0.2) * 0.35);
    const side = z > 6 ? -0.25 : row.side + 0.25 * Math.sin(z * 0.11 + Math.sign(x) * 2);
    const bumps = Math.sin(x * 0.7 + z * 0.33) * 0.35 + Math.sin(x * 0.31 - z * 0.57) * 0.5;
    const slope = side > 0 ? Math.min(9 + bumps * 2, out * 1.5 * side) : -(out ** 1.18) * 0.62 * -side;
    return Math.max(ABYSS, base - 0.03 + slope + bumps * smooth(0.5, 5, out) - wetAt(x, z) * 0.9);
  };
  {
    const [NEAR, FAR] = [30, way.end - 34];
    const [ACROSS, DEEP] = [120, Math.round((NEAR - FAR) / 0.7)];
    const [places, faces] = [[] as number[], [] as number[]];
    for (const j of range(DEEP + 1)) for (const i of range(ACROSS + 1)) {
      const u = (i / ACROSS) * 2 - 1;
      const [x, z] = [Math.sign(u) * (Math.abs(u) * 15 + Math.abs(u) ** 4 * 58), NEAR + ((FAR - NEAR) * j) / DEEP];
      places.push(x, z < way.end - 12 ? landAt(x, z) - (way.end - 12 - z) * 1.3 : landAt(x, z), z);
    }
    for (const j of range(DEEP)) for (const i of range(ACROSS)) {
      const q = j * (ACROSS + 1) + i;
      faces.push(q, q + 1, q + ACROSS + 1, q + 1, q + ACROSS + 2, q + ACROSS + 1);
    }
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(places, 3));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    const earth = std(null, { roughness: 1 });
    earth.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp; varying vec3 up;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp = position; up = normal;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 wp; varying vec3 up; ${NOISE}`).replace("#include <map_fragment>", `
        float fine = noise(wp.xz * 7. + wp.y * 5.3) * .5 + noise(wp.xz * 27. + wp.y * 19.) * .5; float steep = smoothstep(.88, .6, normalize(up).y);
        vec3 green = mix(vec3(.05, .12, .03), vec3(.17, .26, .07), fine); vec3 cliff = mix(vec3(.07, .07, .06), vec3(.24, .22, .19), noise(vec2(wp.x + wp.z, wp.y * 1.3) * 1.1) * .6 + fine * .4);
        diffuseColor.rgb = mix(green, mix(cliff, green * .8, .25 + .5 * fine), steep);`);
    };
    const land = new Mesh(shape, earth);
    land.receiveShadow = true;
    land.frustumCulled = false;
    scene.add(land);
  }

  // ---- Stairs and paving, one stone at a time.
  const many = new Many();
  const parts = new Timber();
  {
    for (const [i, here] of way.stops.entries()) {
      const next = way.stops[i + 1];
      if (next) {
        const [from, to] = [here.z - LEVEL.behind[here.scenery], next.z + LEVEL.before[next.scenery]];
        const count = Math.round((next.y - here.y) / STEP);
        const deep = (from - to) / count;
        for (const k of range(count)) {
          const [y, z] = [here.y + (k + 1) * STEP, from - (k + 0.5) * deep];
          parts.box(k % 2 ? pale : stone, 2.9, 0.5, deep + 0.04, 0, y - 0.25, z);
          if (k % 3 === 0) for (const e of [-1, 1]) parts.box(stone, 0.34, 0.75, deep * 3 + 0.02, e * 1.62, y + 0.1, z - deep);
        }
        for (const e of [-1, 1]) for (const [y, z] of [[here.y, from + 0.25], [next.y, to - 0.1]] as const) {
          parts.box(pale, 0.62, 1, 0.62, e * 1.68, y + 0.45, z);
          parts.box(stone, 0.78, 0.12, 0.78, e * 1.68, y + 0.98, z);
          many.add(flame, pale, v(e * 1.68, y + 1.02, z), turnY(e > 0 ? 0 : Math.PI), 0.62);
        }
      }
      // Level ground: large stones, with grass between them.
      const [z0, z1] = [here.z + (i ? LEVEL.before[here.scenery] : 27), here.z - Math.min(7, LEVEL.behind[here.scenery])];
      const wide = here.scenery === "screen" ? 3 : 1;
      for (let z = z0; z > z1; z -= 0.92) for (const k of range(wide * 2 + 1)) {
        const x = (k - wide) * 0.98 + (random() - 0.5) * 0.06;
        if (i === 0 && z > here.z + 10 && Math.abs(x) > 1.2) continue;
        parts.box(random() > 0.5 ? pale : stone, 0.93 - random() * 0.05, 0.16, 0.87, x, here.y - 0.045 + random() * 0.02, z - 0.46);
      }
    }
  }

  // ---- Water: still in ponds, falling in front of rocks.
  const waters: Mesh[] = [];
  const pool = (w: number, d: number, x: number, y: number, z: number) => {
    const mesh = new Mesh(new PlaneGeometry(w, d), new ShaderMaterial({
      uniforms: { ...sky, eye: { value: v(0, 0, 0) } },
      vertexShader: "varying vec3 p; void main() { p = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }",
      fragmentShader: `varying vec3 p; uniform vec3 eye; ${SKY} void main() { vec3 d = normalize(p - eye); vec2 q = p.xz; vec2 w = vec2(sin(q.x * 2.3 + t * .7 + sin(q.y * 1.7 + t * .4)) + .5 * sin(q.x * 6.1 - t * 1.1 + q.y * 2.7), sin(q.y * 2.6 - t * .6 + sin(q.x * 1.3)) + .5 * sin(q.y * 7.1 + t * 1.3 - q.x * 2.)) * .022;
        vec3 n = normalize(vec3(w.x, 1., w.y)); vec3 r = reflect(d, n); r.y = abs(r.y); float f = .1 + .9 * pow(1. - max(dot(-d, n), 0.), 3.); vec3 c = mix(vec3(.012, .05, .05) + top * .12, skyAt(r), f); float s = max(dot(r, normalize(moon > .5 ? moonAt : from)), 0.); c += (moon > .5 ? vec3(.9, 1., 1.2) : glow) * (pow(s, 300.) * 2.4 + pow(s, 40.) * .2); gl_FragColor = vec4(c, 1.); }`,
    }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    scene.add(mesh);
    waters.push(mesh);
  };
  const tone = { value: new Color(1, 1, 1) };
  /** `part` opens it in the middle, `gap` wide at most. */
  const curtain = (parent: Object3D, w: number, h: number, x: number, y: number, z: number, part: IUniform<number>, speed = 1) => {
    const mesh = new Mesh(new PlaneGeometry(w, h, 30, 1), new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, uniforms: { t: time, part, tone, shape: { value: new Vector3(w, h, speed) } },
      vertexShader: "varying vec2 u; uniform vec3 shape; void main() { u = uv; vec3 q = position; q.z += sin(uv.x * 19.) * .12 + sin(uv.x * 47.) * .05 + (1. - uv.y) * .35; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }",
      fragmentShader: `varying vec2 u; uniform float t, part; uniform vec3 tone, shape; ${NOISE}
        void main() { float x = u.x * shape.x; float fall = (1. - u.y) * shape.y; float y = fall / (1. + fall * .045) + t * 0.; float run = u.y * shape.y + t * 5.2 * shape.z;
          float thin = noise(vec2(x * 7., run * .55)) * .5 + noise(vec2(x * 17., run * 1.1)) * .32 + noise(vec2(x * 41., run * 2.)) * .18; float rope = noise(vec2(x * 2.1, run * .16));
          float a = smoothstep(.36, .74, thin * .62 + rope * .5); float edge = smoothstep(0., .07, u.x) * smoothstep(1., .93, u.x);
          float open = abs(x - shape.x * .5) - part * (1.7 + .5 * smoothstep(0., .5, u.y) * 0.) + (rope - .5) * .45; float hole = mix(1., smoothstep(-.05, .32, open), step(.001, part)); hole = max(hole, smoothstep(.36, .5, u.y));
          float lip = part * smoothstep(.55, .1, open) * smoothstep(-.05, .2, open) * (1. - smoothstep(.36, .5, u.y));
          vec3 c = mix(tone * vec3(.45, .58, .66), tone * vec3(1.05, 1.08, 1.1), a) + tone * lip * .5; gl_FragColor = vec4(c, (.16 + a * .8) * edge * hole); }`,
    }));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  /** Fine drops that stand in the air. */
  const puffs: { at: Vector3; size: number; own: number }[] = [];

  const flames: { at: Vector3; size: number }[] = [];
  const bowl = (parent: Group, x: number, y: number, z: number, size = 0.26) => {
    kit.turned(parent, brass, [[0, 0], [0.08, 0], [0.05, 0.05], [0.15, 0.12], [0.16, 0.15], [0, 0.12]], x, y, z);
    flames.push({ at: v(parent.position.x + x, parent.position.y + y + 0.3, parent.position.z + z), size });
  };
  /** A stone lantern whose light shines through four windows. */
  const glass = new MeshBasicMaterial({ color: 0x000000 });
  const lantern = (wood: Timber, caps: Many, x: number, y: number, z: number, size = 1) => {
    wood.box(stone, 0.34 * size, 0.9 * size, 0.34 * size, x, y + 0.45 * size, z);
    wood.box(pale, 0.56 * size, 0.1 * size, 0.56 * size, x, y + 0.94 * size, z);
    wood.box(glass, 0.3 * size, 0.34 * size, 0.3 * size, x, y + 1.16 * size, z);
    for (const a of [-1, 1]) for (const b of [-1, 1]) wood.box(pale, 0.08 * size, 0.36 * size, 0.08 * size, x + a * 0.17 * size, y + 1.16 * size, z + b * 0.17 * size);
    wood.box(pale, 0.62 * size, 0.1 * size, 0.62 * size, x, y + 1.38 * size, z);
    wood.box(stone, 0.4 * size, 0.1 * size, 0.4 * size, x, y + 1.47 * size, z);
    caps.add(flame, pale, v(x, y + 1.5 * size, z), undefined, 0.36 * size);
  };

  // ---- The split gate, with the sun behind it.
  const outside = new Group();
  const halves = kit.splitGate(1.12);
  halves.forEach((half) => outside.add(half));
  {
    const [walls, tops] = [new Timber(), new Many()];
    for (const e of [-1, 1]) {
      walls.box(brick, 9, 1.9, 0.6, e * 8.1, 0.95, GATE_Z);
      walls.box(pale, 9.1, 0.14, 0.8, e * 8.1, 1.95, GATE_Z);
      walls.box(stone, 9.1, 0.12, 0.66, e * 8.1, 2.08, GATE_Z);
      for (const i of range(4)) {
        walls.box(stone, 0.7, 2.5, 0.8, e * (5 + i * 2.2), 1.25, GATE_Z);
        tops.add(flame, pale, v(e * (5 + i * 2.2), 2.5, GATE_Z), turnY(e > 0 ? 0 : Math.PI), 0.75);
      }
      const keeper = kit.guardian(1.15);
      keeper.position.set(e * 2.75, 0, 2.3);
      outside.add(keeper);
      kit.tedungOn(outside, 0.85, 3.7, e * 3.75, 2, e > 0 ? "white" : "white");
      lantern(walls, tops, e * 1.75, 0, 5.2, 1);
      lantern(walls, tops, e * 1.75, 0, 9.4, 1);
    }
    walls.into(outside);
    tops.into(outside);
    kit.canangs(outside, [-1, 1].flatMap((e) => [v(e * 2.75, 0.06, 3.2), v(e * 2.35, 0.06, 3.35), v(e * 1.1, 0.06, 1.6)]), 1.1);
  }
  const swayOut = kit.penjors(outside, [-1, 1].flatMap((e) => [{ at: v(e * 4.9, 0, 4.2), turn: e > 0 ? Math.PI : 0, size: 1.08 }, { at: v(e * 4.6, 0, 9), turn: e > 0 ? Math.PI : 0, size: 1 }]));
  scene.add(outside);

  // ---- Every place on the way.
  const places = new Map<number, Group>();
  const moves: ((walked: number, t: number, wide: number) => void)[] = [];
  const hanging: { group: Group; index: number; room: number; phase: number; place: (wide: number, k: number, t: number) => void }[] = [];
  const shut = { value: 0 };
  /** Leaves of the whole way, and of one place. */
  const greens: { at: Vector3; size: number; tone: number }[] = [];
  let leaves_ = greens;
  /** Leaves in one round mass around `at`. */
  const bush = (at: Vector3, r: number, count: number, tone_ = 0.4, size = 0.9) => {
    for (const _ of range(count)) {
      const [a, b] = [random() * 6.28, random() * 1.5 - 0.35];
      leaves_.push({ at: at.clone().add(v(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r * 0.8, Math.sin(a) * Math.cos(b) * r)), size: size * (0.7 + random() * 0.7), tone: tone_ + random() * 0.4 + Math.sin(b) * 0.25 });
    }
  };
  for (const { scenery, photos, room, z, y, side } of way.stops) {
    const here = new Group();
    here.position.set(0, y, z);
    places.set(room, here);
    scene.add(here);
    const [wood, tops] = [new Timber(), new Many()];
    leaves_ = [];
    if (scenery === "screen") {
      // Aling-aling: bad spirits only go straight on, so a wall stands behind every gate. Guests go around it.
      wood.box(stone, 5.5, 0.4, 0.9, 0, 0.2, -0.2);
      wood.box(pale, 5.2, 0.12, 0.76, 0, 0.46, -0.2);
      wood.box(brick, 4.7, 4, 0.5, 0, 2.5, -0.2);
      for (const [w, h] of [[4.9, 4.52], [5.3, 4.66], [5.7, 4.8], [5, 4.94]] as const) wood.box(h === 4.66 ? stone : pale, w, 0.15, 0.7 + (w - 4.9) * 0.5, 0, h, -0.2);
      for (const e of [-1, 1]) {
        sheet(here, sameSize(carvedStone, 2), 3.7, 0.94, e * 1.82, 2.5, 0.061).rotation.z = Math.PI / 2;
        for (const i of range(3)) tops.add(flame, pale, v(e * (2.5 - i * 0.68), 5, -0.2), turnY(e > 0 ? 0 : Math.PI), 1 - i * 0.05 + (i === 2 ? 0.3 : 0));
        kit.tedungOn(here, 0.7, 3.5, e * 2.5, 0.55, "gold");
        lantern(wood, tops, e * 2.05, 0, 1.5, 0.95);
        bowl(here, e * 1.5, 0.52, 0.18, 0.2);
      }
      tops.add(flame, pale, v(0, 5, -0.15), undefined, v(1.7, 2, 1.4));
      // The words are read on green cloth with gold leaf.
      sheet(here, kit.pradaOf("#0c3a2e", 8, true, 1.4), 2.55, 3.57, 0, 2.5, 0.075);
      for (const [w, h, x, y_] of [[2.7, 0.07, 0, 4.3], [2.7, 0.07, 0, 0.7], [0.07, 3.6, -1.31, 2.5], [0.07, 3.6, 1.31, 2.5]] as const) wood.box(gold, w, h, 0.12, x, y_, 0.08);
      kit.canangs(here, [v(-1.1, 0.55, 0.15), v(1.1, 0.55, 0.15), v(0.3, 0.02, 1), v(-0.4, 0.02, 1.1)], 1);
      const tree = kit.kamboja(1.5);
      tree.position.set(-4.6, -0.05, -1.6);
      const other = kit.kamboja(1.25);
      other.position.set(5, -0.05, -2.8);
      here.add(tree, other);
    } else if (scenery === "penjor") {
      const sway = kit.penjors(here, range(5).flatMap((i) => [-1, 1].map((e) => ({ at: v(e * (2.5 + (i % 2) * 0.25), 0, 4.6 - i * 3.1), turn: e > 0 ? Math.PI : 0, size: 0.92 + (i % 3) * 0.07 }))));
      moves.push((walked, t) => {
        if (Math.abs(walked - room) < 2.4) sway(t);
      });
      for (const e of [-1, 1]) for (const i of range(4)) lantern(wood, tops, e * 2, 0, 3.4 - i * 2.9, 0.8);
      kit.canangs(here, range(5).flatMap((i) => [-1, 1].map((e) => v(e * 2.2, 0.03, 4.7 - i * 3.1))), 1);
    } else if (scenery === "portrait") {
      // Under a carved frame, between umbrellas.
      const stand = new Group();
      const { group, print } = kit.framed(1.2, 1.55, 0.2);
      group.position.y = 1.95;
      stand.add(group);
      if (photos[0]) photo(photos[0], room, print, 1.2 / 1.55);
      const bars = new Timber();
      bars.box(stone, 2.1, 0.5, 0.7, 0, 0.25, -0.05);
      bars.box(pale, 2.3, 0.14, 0.84, 0, 0.56, -0.05);
      bars.box(brick, 1.9, 0.42, 0.5, 0, 0.8, -0.05);
      bars.box(pale, 2, 0.1, 0.6, 0, 0.98, -0.05);
      bars.into(stand);
      here.add(stand);
      for (const e of [-1, 1]) {
        kit.tedungOn(here, 0.66, 3.15, e * 1.5, -0.45, side > 0 ? "gold" : "white");
        const keeper = kit.guardian(0.72);
        keeper.position.set(e * 1.62, 0, 0.35);
        here.add(keeper);
        bowl(here, e * 0.82, 0.63, 0.25, 0.2);
      }
      kit.canangs(here, [v(-0.35, 0.66, 0.24), v(0.35, 0.66, 0.24), v(0, 0.66, 0.26)], 0.9);
      const tree = kit.kamboja(1.35);
      tree.position.set(side * -3.3, 0, -1.9);
      here.add(tree);
    } else if (scenery === "spring") {
      // Holy water from a row of spouts on both sides.
      for (const e of [-1, 1]) {
        wood.box(stone, 0.9, 2.5, 9.4, e * 3.95, 0.9, 0.9);
        wood.box(pale, 1.1, 0.14, 9.6, e * 3.9, 2.2, 0.9);
        wood.box(stone, 0.2, 0.6, 9, e * 1.9, -0.12, 0.9);
        wood.box(pale, 0.34, 0.1, 9.1, e * 1.9, 0.2, 0.9);
        sheet(here, sameSize(carvedStone, 5), 9.2, 0.9, e * 3.49, 1.62, 0.9, (-e * Math.PI) / 2);
        for (const i of range(7)) {
          const sz = 4.6 - i * 1.25;
          // A mouth of carved stone, a round of water.
          wood.box(pale, 0.3, 0.34, 0.34, e * 3.4, 1.02, sz);
          tops.add(flame, pale, v(e * 3.42, 1.16, sz), turnY(Math.PI / 2), 0.42);
          tops.add(flame, pale, v(e * 3.9, 2.24, sz + 0.6), turnY(Math.PI / 2), 0.62);
          const jet = new TubeGeometry(new CatmullRomCurve3([v(e * 3.3, 1, sz), v(e * 3.02, 0.99, sz), v(e * 2.78, 0.62, sz), v(e * 2.66, -0.2, sz)]), 16, 0.045, 7);
          const stream = new Mesh(jet, new ShaderMaterial({
            transparent: true, depthWrite: false, uniforms: { t: time, tone },
            vertexShader: "varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * uv.x * .02, 1.); }",
            fragmentShader: `varying vec2 u; uniform float t; uniform vec3 tone; ${NOISE} void main() { float n = noise(vec2(u.x * 9. - t * 7., u.y * 14.)); gl_FragColor = vec4(tone * (.65 + n * .6), .5 + n * .5); }`,
          }));
          here.add(stream);
          puffs.push({ at: v(e * 2.64, y - 0.12, z + sz), size: 0.34, own: random() });
          if (i < 6) bowl(here, e * 3.8, 2.27, sz - 0.62, 0.2);
        }
        pool(1.6, 8.9, e * 2.66, y - 0.16, z + 0.9);
      }
      kit.canangs(here, range(6).flatMap((i) => [-1, 1].map((e) => v(e * 1.9, 0.27, 4.4 - i * 1.4))), 0.9);
      const [near, far] = [kit.meru(3), kit.meru(3)];
      near.position.set(-6.4, 0.5, -3.6);
      far.position.set(6.6, 0.5, -4.4);
      here.add(near, far);
    } else if (scenery === "falls") {
      // A wall of rocks with a cave in the middle; the stairs go on through it, behind the water.
      const stack = (x: number, y_: number, dz: number, s: number, look = random() > 0.45 ? rock : moss) => tops.add(boulder, look, v(x, y_, dz), turnY(random() * 6), v(s * (0.9 + random() * 0.4), s * (0.75 + random() * 0.4), s * (0.9 + random() * 0.3)));
      for (const row of range(9)) for (const i of range(13)) {
        const [x, h] = [(i - 6) * 1.75 + (row % 2) * 0.8 + (random() - 0.5) * 0.7, row * 1.45];
        if (Math.abs(x) < 3 && h < 4) continue;
        stack(x, h, (Math.abs(x) < 3.4 ? -3.9 : -2.6) - random() * 0.8 - Math.abs(x) * 0.05 + row * 0.07, 1.35);
      }
      for (const e of [-1, 1]) for (const i of range(5)) stack(e * 2.75, i * 1.05, -2.6, 0.95);
      for (const i of range(5)) stack((i - 2) * 1.1, 4.75 + (2 - Math.abs(i - 2)) * 0.15, -3.1, 0.9);
      for (const _ of range(16)) stack((random() > 0.5 ? 1 : -1) * (2.3 + random() * 4.8), -0.25, -1 + random() * 6.5, 0.28 + random() * 0.36);
      const open = { value: 0 };
      curtain(here, 4.6, 12.4, 0, 6, -1.35, open);
      curtain(here, 2.2, 9, -6.2, 4.2, -1.5, shut, 0.9);
      curtain(here, 1.6, 10, 5.9, 4.8, -1.5, shut, 1.1);
      moves.push((walked) => {
        open.value = smooth(room + 0.03, room + 0.3, walked);
      });
      pool(12.6, 8.4, 0, y - 0.2, z + 2);
      for (const i of range(30)) puffs.push({ at: v((i / 29 - 0.5) * 8 + (random() - 0.5), y + 0.1 + random() * 0.8, z - 0.9 + random() * 1.2), size: 1.3 + random() * 1.5, own: random() });
      for (const i of range(26)) bush(v((random() > 0.5 ? 1 : -1) * (3.2 + random() * 8), y + 2 + random() * 10, z - 1.8 + random() * 0.8), 0.7, 8, 0.3 + (i % 3) * 0.15, 0.85);
      for (const e of [-1, 1]) lantern(wood, tops, e * 1.75, 0, 7.6, 0.9);
    } else if (scenery === "pond") {
      // Lotus flowers bring up the photos.
      pool(19, 17, 0, y - 0.22, z + 0.5);
      for (const e of [-1, 1]) for (const i of range(7)) {
        parts.box(pale, 0.16, 0.5, 0.16, e * 1.55, y + 0.1, z + 5.6 - i * 2.1);
        many.add(flame, pale, v(e * 1.55, y + 0.34, z + 5.6 - i * 2.1), turnY(e > 0 ? 0 : Math.PI), 0.3);
      }
      const spots = range(42).map((i) => {
        const a = i * 2.4;
        const r = 2.3 + (i / 42) ** 0.6 * 5.3;
        return v(Math.sign(Math.cos(a)) * Math.max(1.9, Math.abs(Math.cos(a) * r)), 0, Math.sin(a) * r * 0.9 + 0.5);
      });
      const bloom = { value: 0 };
      const flowers: Flower[] = spots.slice(0, 20).map((at, i) => ({ at: at.clone().setY(-0.08 + (i % 3) * 0.1), size: 0.44 + (i % 4) * 0.09, tone: ["#f08fae", "#fbe4ec", "#e8709a", "#ffd9c0"][i % 4] ?? "#f08fae" }));
      here.add(kit.lotuses(flowers, bloom));
      kit.pads(here, [...spots, ...spots.map((at) => v(at.x * 1.03 + 0.5, 0, at.z + 0.6))].map((at) => at.clone().setY(-0.19 + random() * 0.012)), [0.5, 0.36, 0.62, 0.42]);
      moves.push((walked) => {
        bloom.value = smooth(room - 0.5, room - 0.02, walked) - smooth(room + 0.75, room + 1.3, walked) * 0.4;
      });
      // Narrow and wide: [x, y, z, width] of the photos.
      const PLACES = [[0, 2.35, 0.3, 0.86, 0, 2.15, 0.3], [-0.56, 1.12, 1.5, 0.52, -1.75, 1.75, 0.5], [0.56, 1.2, 1.3, 0.52, 1.75, 1.85, 0.5], [-0.6, 3.3, -1.2, 0.56, -3.2, 2.2, -0.4], [0.64, 3.45, -1.4, 0.56, 3.2, 2.3, -0.4]] as const;
      const isBig = bloom;
      const under: Flower[] = [{ at: v(0, 0, 0), size: 0.46 }];
      photos.slice(0, PLACES.length).forEach((src, index) => {
        const [nx, ny, nz, w, wx, wy, wz] = PLACES[index] ?? PLACES[0];
        const group = new Group();
        const { group: picture, print } = kit.framed(w, w * 1.25, 0.05 + w * 0.04, true);
        photo(src, room, print, 0.8);
        const seat = kit.lotuses(under, isBig);
        seat.position.y = -w * 0.625 - 0.14;
        group.add(picture, seat);
        here.add(group);
        hanging.push({ group, index, room, phase: index * 1.9, place: (wide, k, t) => {
          // Each after the other, up from the water.
          const own = smooth(index * 0.1, 0.6 + index * 0.1, k);
          group.scale.setScalar((0.25 + 0.75 * own) * (1 + 0.2 * wide));
          group.position.set(nx + (wx - nx) * wide, -0.9 + (ny + (wy - ny) * wide + 0.9) * own + Math.sin(t * 0.8 + index * 1.9) * 0.05, nz + (wz - nz) * wide);
        } });
      });
      const shrine = kit.meru(5);
      shrine.position.set(-7.4, 0.1, -8.4);
      const gate = kit.meru(3);
      gate.position.set(7.2, 0.1, -8);
      here.add(shrine, gate);
      for (const e of [-1, 1]) for (const i of range(3)) lantern(wood, tops, e * 1.95, -0.05, 6.4 - i * 7.3, 0.8);
    } else if (scenery === "forest") {
      // A banyan as old as the temple, its roots hanging over the way.
      const bark = std(kit.wood, { color: new Color(1.15, 1.5, 1.75), roughness: 1 });
      const [tx, tz] = [-3.7, -3.4];
      for (const i of range(15)) {
        const a = (i / 15) * 6.28;
        const r = 0.9 + random() * 0.5;
        const line = new CatmullRomCurve3([v(tx + Math.cos(a) * r * 2.3, -0.4, tz + Math.sin(a) * r * 1.9), v(tx + Math.cos(a) * r, 1, tz + Math.sin(a) * r), v(tx + Math.cos(a + 0.5) * 0.7, 3.4, tz + Math.sin(a + 0.5) * 0.7), v(tx + Math.cos(a + 0.9) * 1.1, 5.6, tz + Math.sin(a + 0.9) * 1.1), v(tx + Math.cos(a + 1) * (3.6 + random() * 2), 7.4 + random(), tz + Math.sin(a + 1) * 3.6)]);
        const root = new Mesh(new TubeGeometry(line, 22, 0.24 + random() * 0.14, 6), bark);
        root.castShadow = root.receiveShadow = true;
        here.add(root);
      }
      for (const i of range(46)) {
        const a = i * 2.4;
        const r = 1 + Math.sqrt(i) * 0.95;
        bush(v(tx + 1.2 + Math.cos(a) * r, y + 7.6 + Math.sin(i * 1.7) * 0.8 - r * 0.1, z + tz + Math.sin(a) * r), 1.15, 13, 0.12, 1.35);
      }
      const threads = new Timber();
      for (const _ of range(84)) {
        const [x, dz, long] = [tx + (random() - 0.25) * 9.5, tz + (random() - 0.5) * 9, 1 + random() * 3.1];
        if (Math.abs(x) < 1.1 && long > 2) continue;
        threads.box(bark, 0.025, long, 0.025, x, 7.1 - long / 2, dz);
      }
      threads.into(here);
      const sash = new Mesh(new CylinderGeometry(1.24, 1.42, 1, 22, 1, true), kit.poleng);
      sash.position.set(tx, 1.15, tz);
      (sash.material as typeof kit.poleng).map?.repeat.set(3, 0.6);
      here.add(sash);
      for (const [x, dz, s] of [[2.5, 1.6, 1], [-2.3, 2.7, 0.82], [2.7, -3.2, 1.05]] as const) {
        const keeper = kit.guardian(s);
        keeper.position.set(x, 0, dz);
        here.add(keeper);
        kit.tedungOn(here, 0.6, 3, x + 0.1, dz - 0.5, "white");
        bowl(here, x - Math.sign(x) * 0.75, 0.02, dz + 0.4, 0.24);
      }
      for (const e of [-1, 1]) for (const i of range(3)) lantern(wood, tops, e * 1.85, 0, 4.4 - i * 3.2, 0.85);
      kit.canangs(here, [v(1.9, 0.03, 2.3), v(-1.8, 0.03, 3.3), v(2, 0.03, -2.4), v(-2.2, 0.03, -1.5)], 1.1);
    } else if (scenery === "mist") {
      // Roofs come out of the clouds one after the other.
      for (const [x, dz, roofs, s] of [[-3.5, -1, 7, 0.95], [3.7, -3.4, 9, 0.95], [-5.4, -7.4, 11, 1.05], [5.6, 1.4, 5, 0.9], [6.4, -10, 11, 1.15]] as const) {
        const shrine = kit.meru(roofs);
        shrine.scale.setScalar(s);
        shrine.position.set(x, landAt(x, z + dz) < y - 1.5 ? -0.6 : 0, dz);
        here.add(shrine);
        wood.box(stone, 4, 5, 4, x, -2.6, dz);
      }
      for (const e of [-1, 1]) for (const i of range(6)) lantern(wood, tops, e * 1.9, 0, 5.4 - i * 2.2, 0.95);
      for (const e of [-1, 1]) for (const i of range(3)) kit.tedungOn(here, 0.6, 3.1, e * 2.25, 3.6 - i * 3.3, i % 2 ? "gold" : "white");
    } else if (scenery === "heaven") {
      const { group, leaves } = kit.roofedGate(1.15);
      here.add(group);
      moves.push((walked) => {
        const k = smooth(room + 0.02, room + 0.3, walked);
        leaves.forEach((leaf, i) => {
          leaf.rotation.y = (i ? 1 : -1) * k * 1.95;
        });
      });
      for (const e of [-1, 1]) {
        wood.box(brick, 5, 1.7, 0.6, e * 5.4, 0.85, 0);
        wood.box(pale, 5.1, 0.14, 0.8, e * 5.4, 1.75, 0);
        for (const i of range(3)) tops.add(flame, pale, v(e * (4 + i * 1.7), 1.8, 0), turnY(e > 0 ? 0 : Math.PI), 0.7);
        kit.tedungOn(here, 0.8, 3.7, e * 2.9, 1.5, "gold");
        const keeper = kit.guardian(1);
        keeper.position.set(e * 2.3, 0, 2.3);
        here.add(keeper);
        bowl(here, e * 1.6, 0.02, 3, 0.3);
        for (const i of range(3)) lantern(wood, tops, e * 1.85, 0, 5 + i * 1.9, 0.9);
      }
      const silk = pradaPlum;
      for (const e of [-1, 1]) {
        wood.box(redCloth, 0.05, 5.2, 0.05, e * 3.9, 2.6, 2.4);
        const banner = new Mesh(new PlaneGeometry(0.8, 3.6, 4, 16), kit.inWind(silk.clone(), "float free = 1. - uv.y; transformed.z += sin(uTime * 1.7 + w.x + uv.y * 4.) * .3 * free; transformed.x += sin(uTime * 1.2 + w.x) * .1 * free;"));
        banner.position.set(e * 4.35, 3.3, 2.4);
        here.add(banner);
      }
    }
    wood.into(here);
    tops.into(here);
    if (leaves_.length) kit.boughs(here, leaves_.map((leaf) => ({ ...leaf, at: leaf.at.sub(here.position) })));
  }
  leaves_ = greens;

  // ---- The pavilion at the top, in front of the moon.
  const seatStop = way.stops.at(-1) ?? { z: 0, y: 0 };
  const seat = new Group();
  seat.position.set(0, seatStop.y, seatStop.z);
  scene.add(seat);
  const drapes = kit.bale(seat);
  const swayTop = kit.penjors(seat, [-1, 1].flatMap((e) => [{ at: v(e * 4.9, 0, 4.4), turn: e > 0 ? Math.PI : 0, size: 0.9 }, { at: v(e * 5.4, 0, 1), turn: e > 0 ? Math.PI : 0, size: 1.05 }]));
  const lamp = new MeshBasicMaterial({ color: 0x000000 });
  {
    const [wood, tops] = [new Timber(), new Many()];
    for (const e of [-1, 1]) for (const i of range(3)) lantern(wood, tops, e * 1.9, 0, 9.4 - i * 1.7, 0.85);
    for (const [x, dz, roofs, s] of [[-8.6, -4.5, 9, 1], [8.8, -5.6, 11, 1.05]] as const) {
      const shrine = kit.meru(roofs);
      shrine.scale.setScalar(s);
      shrine.position.set(x, -1.4, dz);
      seat.add(shrine);
      wood.box(stone, 3.8, 6, 3.8, x, -4.3, dz);
    }
    wood.into(seat);
    tops.into(seat);
    beads(seat, [-1, 1].flatMap((e) => [[v(e * 3.2, 4.5, 2.75), v(0, 4.5, 2.75), 0.34], [v(e * 3.2, 4.45, 2.75), v(e * 4.9, 5.6, 4.4), 0.5], [v(e * 3.2, 4.6, 2.7), v(e * 5.4, 6.4, 1), 0.5]] as const), lamp, 0.032);
    kit.canangs(seat, [v(-1.1, 0.9, 1.9), v(1.1, 0.9, 1.9), v(-0.7, 0.04, 5.4), v(0.7, 0.04, 5.4), v(-1.5, 0.04, 5.6), v(1.5, 0.04, 5.6)], 1.2);
    for (const e of [-1, 1]) for (const i of range(3)) bowl(seat, e * (1.15 + i * 0.5), 0.84, 2.3 - i * 0.1, 0.22);
    const tree = kit.kamboja(1.9);
    tree.position.set(-6.1, -0.1, 2.6);
    const other = kit.kamboja(1.6);
    other.position.set(6.5, -0.1, 2.9);
    seat.add(tree, other);
  }

  // ---- Leaves and boulders beside the whole way; palms below, bare rock above.
  {
    const free = (x: number, z: number) => wetAt(x, z) < 0.05 && Math.abs(x) > (z > -18 && z < 1 ? 5.4 : 2.4);
    const foot = Math.max(way.end + 14, (misty?.z ?? way.end) + 4);
    for (let tries = 0; tries < 2400 && greens.length < 5200; tries++) {
      const [x, z] = [(random() > 0.5 ? 1 : -1) * (2.5 + random() ** 1.4 * 17), 22 + random() * (way.end - 20)];
      if (!free(x, z) || (z < foot && random() > 0.35)) continue;
      const y = landAt(x, z);
      if (y < ABYSS + 1) continue;
      const near = Math.abs(x) - mixed(z, "half");
      if (near < 0.15 && z < 14) continue;
      bush(v(x, y + 0.1, z), 0.4 + random() * 0.55, near > 3 ? 7 : 5, 0.1 + random() * 0.35, near > 3 ? 1.35 : 0.72);
    }
    for (const _ of range(260)) {
      const [x, z] = [(random() > 0.5 ? 1 : -1) * (2.3 + random() ** 1.5 * 12), 16 + random() * (way.end - 14)];
      if (!free(x, z)) continue;
      const s = 0.2 + random() * 0.75;
      many.add(boulder, random() > 0.5 ? rock : moss, v(x, landAt(x, z) + s * 0.1, z), turnY(random() * 6), v(s, s * 0.75, s));
    }
    const grove = [[-10, 7, 10], [-7.6, 1, 11.5], [10.5, 6, 9], [8.4, -1, 12], [-12, -6, 12], [11.5, -9, 10.5], [-8.6, 14, 9], [9, 13, 10], [-7, -22, 9], [7.6, -25, 10.5], [-8.5, -33, 9.5], [8.6, -40, 10]] as const;
    const stand = new Group();
    scene.add(stand);
    // Palms stand on level ground in the kit; here each gets the height of its own spot.
    for (const [x, z, h] of grove) {
      const own = new Group();
      own.position.y = landAt(x, z);
      kit.palms(own, [[x, z, h]]);
      stand.add(own);
    }
    kit.boughs(scene, greens);
  }
  parts.into(scene);
  many.into(scene);

  // ---- Clouds: a sea of them, and some that come over the way.
  const sea = new Mesh(new PlaneGeometry(520, 520, 1, 1), new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...sky, eye: { value: v(0, 0, 0) }, all: { value: 0 } },
    vertexShader: "varying vec3 p; void main() { p = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }",
    fragmentShader: `varying vec3 p; uniform vec3 eye; uniform float all; ${NOISE} ${SKY}
      float heap(vec2 q) { return fbm(q + vec2(t * .018, t * .01)) * .72 + fbm(q * 3.1 - t * .012) * .28; }
      void main() { vec2 q = p.xz * .042; float h = heap(q); vec3 L = normalize(mix(from, moonAt, moon)); vec2 l = normalize(L.xz) * .16; float lit = clamp((h - heap(q + l)) * 4.2 + .46, 0., 1.);
        float far = length(p.xz - eye.xz); vec3 shade = mix(mid, top, .35) * .85; vec3 light = mix(mix(low, glow, .5) * 1.1, vec3(.72, .8, 1.02), moon); vec3 c = mix(shade, light, lit * lit * .9 + .08);
        vec3 d = normalize(p - eye); c += vec3(.5, .6, .85) * moon * pow(max(dot(normalize(vec3(d.x, -d.y, d.z)), normalize(moonAt)), 0.), 18.) * .55;
        c = mix(c, mix(low, mid, .3), smoothstep(90., 250., far)); gl_FragColor = vec4(c, all * smoothstep(.2, .46, h + smoothstep(20., 70., far) * .4) * smoothstep(1.5, 11., far)); }`,
  }));
  sea.rotation.x = -Math.PI / 2;
  sea.frustumCulled = false;
  const seas = [0, 1, 2].map((i) => {
    const layer = i ? sea.clone() : sea;
    layer.position.y = CLOUDS - 1.2 + i * 0.75;
    layer.renderOrder = i;
    scene.add(layer);
    return layer;
  });
  if (misty) for (const i of range(64)) puffs.push({ at: v((random() - 0.5) * 24, misty.y - 1 + random() * 7, misty.z + 7 - random() * (misty.z - way.end + 2)), size: 5 + random() * 7, own: 10 + (i % 9) * 0.1 });
  const air = new BufferGeometry();
  air.setAttribute("position", new Float32BufferAttribute(puffs.flatMap(({ at }) => at.toArray()), 3));
  air.setAttribute("size", new Float32BufferAttribute(puffs.map(({ size }) => size), 1));
  air.setAttribute("own", new Float32BufferAttribute(puffs.map(({ own }) => own), 1));
  const spray = new Points(air, new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: time, h: height, tone },
    vertexShader: "attribute float size, own; uniform float t, h; varying float a; varying float k; void main() { vec3 p = position; float big = step(5., own); k = own; float life = fract(t * mix(.24, .03, big) + own * 7.7 + position.x * .37); p.y += life * size * mix(.55, .1, big); p.x += sin(t * .2 + own * 40.) * size * .12 + big * (life - .5) * 4.; vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = min(size * h * 1.1 / -m.z, h * .9); a = sin(life * 3.14159) * mix(.16, .2, big) * smoothstep(.6, 5., -m.z); }",
    fragmentShader: `uniform vec3 tone; uniform float t; varying float a; varying float k; ${NOISE} void main() { vec2 q = gl_PointCoord - .5; float d = length(q) * 2.; float n = fbm(q * 3. + k * 9. + t * .03); gl_FragColor = vec4(tone * .95, a * smoothstep(1., .1, d + (n - .45) * .9)); }`,
  }));
  spray.frustumCulled = false;
  spray.renderOrder = 5;
  scene.add(spray);

  // ---- Fire, fireflies, and frangipani that the wind brings.
  const fire = new BufferGeometry();
  fire.setAttribute("position", new BufferAttribute(new Float32Array(flames.flatMap(({ at }) => at.toArray())), 3));
  fire.setAttribute("size", new BufferAttribute(Float32Array.from(flames, ({ size }) => size), 1));
  const lit = { value: 0 };
  scene.add(flameCloud(fire, { t: time, h: height, lit }));
  const SPECKS = 220;
  const specks = new BufferGeometry();
  specks.setAttribute("position", new BufferAttribute(Float32Array.from({ length: SPECKS * 3 }, () => random()), 3));
  specks.setAttribute("own", new BufferAttribute(Float32Array.from({ length: SPECKS }, random), 1));
  const dust = { at: { value: v(0, 0, 0) }, tone: { value: new Color() }, size: { value: 1 } };
  const flies = new Points(specks, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { t: time, h: height, ...dust },
    vertexShader: "attribute float own; uniform float t, h, size; uniform vec3 at; varying float a; void main() { vec3 box = vec3(12., 6., 12.); vec3 p = position * box + vec3(sin(t * .3 + own * 50.) * .9, sin(t * .21 + own * 70.) * .6, cos(t * .27 + own * 30.) * .9); p = at + mod(p - at, box) - box * vec3(.5, .35, .95); vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp((.006 + own * .01) * size * h / -m.z * 2., 1., 26.); a = max(0., .2 + .8 * sin(t * (.6 + own) + own * 60.)) * smoothstep(.4, 1.6, -m.z); }",
    fragmentShader: "uniform vec3 tone; varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(tone * a * pow(max(1. - d, 0.), 2.), 1.); }",
  }));
  flies.frustumCulled = false;
  scene.add(flies);
  const PETALS = 120;
  const blown = new InstancedMesh(flower, petal, PETALS);
  blown.frustumCulled = false;
  scene.add(blown);
  const wind = range(PETALS).map(() => ({ x: random() * 12, y: random() * 7, z: random() * 13, speed: 0.35 + random() * 0.4, turn: random() * 6, size: 0.045 + random() * 0.04 }));
  // Some already lie on the stairs.
  {
    const lying = range(420).flatMap(() => {
      const z = 12 + random() * (way.end - 8);
      const x = (random() - 0.5) * 5;
      return wetAt(x, z) > 0 ? [] : [{ x, z }];
    });
    const fallen = new InstancedMesh(flower, petal, lying.length);
    lying.forEach(({ x, z }, i) => {
      const s = 0.055 + random() * 0.035;
      fallen.setMatrixAt(i, new Matrix4().compose(v(x, pathAt(z) + 0.07 + (Math.abs(x) < 1.45 && Math.abs(pathAt(z + 0.3) - pathAt(z - 0.3)) > 0.02 ? 0.15 : 0), z), turnY(random() * 6), v(s, s, s)));
    });
    fallen.frustumCulled = false;
    scene.add(fallen);
  }

  // ---- Light.
  const all = new HemisphereLight(0xdcecf4, 0x6a5040, 1.2);
  const sun = new DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -11, near: 4, far: 80 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.05;
  const beside = new PointLight(0xffc27a, 0, 16, 1.2);
  const ahead = new PointLight(0xff9a48, 0, 17, 1.1);
  scene.add(all, sun, sun.target, beside, ahead);
  const reflected = new Scene();
  reflected.background = new Color(0x6a5a66);
  for (const [shade, at, size] of [[0xffd0a0, v(-4, 4, 6), 5], [0xff9a50, v(6, 2, -4), 4], [0x9fb4f0, v(0, 7, 0), 7]] as const) {
    const shine = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ color: new Color(shade).multiplyScalar(3), side: DoubleSide }));
    shine.position.copy(at);
    shine.lookAt(0, 0, 0);
    reflected.add(shine);
  }
  scene.environment = new PMREMGenerator(renderer).fromScene(reflected, 0.05).texture;

  const [eye, look, source, sunFrom, moonFrom] = [v(0, 0, 0), v(0, 0, 0), v(0, 0, 0), v(0, 1, 0), v(0, 1, 0)];
  const [tintA, tintB] = [new Color(), new Color()];
  const [matrix, turn, spot] = [new Matrix4(), new Quaternion(), v(0, 0, 0)];
  const setHour = (at: number) => {
    let i = 0;
    while (i < DUSK.length - 2 && at > (DUSK[i + 1]?.at ?? 1)) i++;
    const [a, b] = [DUSK[i] ?? DUSK[0], DUSK[i + 1] ?? DUSK[0]];
    const u = smooth(a.at, b.at, at);
    const between = (what: "top" | "mid" | "low" | "sun" | "hill", out: Color) => out.copy(tintA.set(a[what])).lerp(tintB.set(b[what]), u);
    const number = (what: "power" | "all" | "stars" | "moon") => a[what] + (b[what] - a[what]) * u;
    between("top", sky.top.value);
    between("mid", sky.mid.value);
    between("low", sky.low.value);
    between("sun", sun.color);
    sky.glow.value.copy(sun.color).multiplyScalar(0.3 + number("power") * 0.22);
    sky.stars.value = number("stars");
    sky.moon.value = number("moon");
    sky.wide.value = 0.055 + smooth(0.75, 1, at) * 0.16;
    sky.from.value.set(0.02, 0.13 - at * 0.34, -1).normalize();
    // It rises while the guest climbs, and stands behind the pavilion in the end.
    moonFrom.set(0.34 * (1 - smooth(0.7, 1, at)), 0.16 + smooth(0.35, 0.85, at) * 0.3 - smooth(0.85, 1, at) * 0.03, -1).normalize();
    sky.moonAt.value.copy(moonFrom);
    // By night the light comes from the moon, but from high and a little to the side, so that there is something to see.
    sunFrom.set(-0.42, 0.62, 0.5).lerp(spot.set(0.5, 0.95, 0.3), smooth(0.4, 0.62, at)).normalize();
    sun.intensity = number("power");
    all.intensity = number("all");
    all.color.copy(sky.mid.value).lerp(tintA.set(0xffffff), 0.45);
    all.groundColor.copy(sky.low.value).multiplyScalar(0.45);
    fog.color.copy(sky.low.value).lerp(sky.mid.value, 0.42);
    hills.forEach(({ hill }) => between("hill", hill.value));
    const isNight = smooth(0.25, 0.6, at);
    lit.value = 0.55 + isNight * 0.45;
    glass.color.setRGB(3, 1.55, 0.5).multiplyScalar(0.55 + isNight * 0.5);
    tone.value.copy(sky.low.value).lerp(tintA.set(0xffffff), 0.45).multiplyScalar(0.85).lerp(tintB.setRGB(0.42, 0.5, 0.74), isNight);
    scene.environmentIntensity = 0.55 - isNight * 0.25;
    dust.tone.value.setRGB(1, 0.72, 0.4).lerp(tintA.setRGB(1.5, 1.9, 0.5), isNight).multiplyScalar(0.5 + isNight * 0.7);
    dust.size.value = 1 + isNight * 1.2;
    return isNight;
  };

  const frame: Place["frame"] = ({ t, began, opened, walked, pace, pointer, aspect }, camera) => {
    const distance = Math.max(15, 6.2 / (HALF_VIEW * aspect) * 0.52 + 6);
    const wide = smooth(0.75, 1.3, aspect);
    const [slide, go, enter] = [smooth(0.15, 3.3, opened), smooth(1.1, 5, opened), smooth(3.9, 5.5, opened)];
    along(way.keys, walked, "eye", eye);
    along(way.keys, walked, "look", look);
    const hour = last > 1 ? Math.max(0, (walked - 1) / (last - 1)) : 1;
    const isNight = setHour(hour);
    if (enter < 1) {
      const z = distance + 2.4 * (1 - smooth(0, 5, began)) + (-1.5 - distance) * go;
      camera.position.set(Math.sin(t * 0.2) * 0.25 * (1 - go) + pointer.x * 0.9 * (1 - go), 1.35 + 0.35 * go, z);
      camera.position.lerp(eye, enter);
      look.lerp(spot.set(0, 4.9 + (2.1 - 4.9) * smooth(0, 0.7, go), -2), 1 - enter);
    } else camera.position.copy(eye);
    const loose = Math.min(1, Math.max(0, walked - 1)) * enter;
    camera.position.x += Math.sin(t * 0.29) * 0.1 * loose + pointer.x * 0.5 * enter;
    camera.position.y += Math.sin(t * 0.43) * 0.05 * loose + Math.min(1, Math.abs(pace) * 3) * 0.014 * Math.sin(t * 6.4) * loose - pointer.y * 0.25 * enter;
    camera.lookAt(look);
    const { x, y, z } = camera.position;

    // The mountain opens: stone over stone, with a tremble.
    const tremble = Math.sin(slide * Math.PI) * 0.012;
    halves.forEach((half, i) => half.position.set((i ? 1 : -1) * (0.01 + slide * 1.42) + Math.sin(t * 43 + i) * tremble, Math.sin(t * 51) * tremble, GATE_Z));
    outside.visible = z > -2;
    for (const [room, place] of places) place.visible = Math.abs(walked - room) < 2.7 && (room === 1 || walked > 1.01 || opened > 5);
    seat.visible = walked > last - 3;
    if (outside.visible) swayOut(t);
    if (seat.visible) swayTop(t);
    for (const move of moves) move(walked, t, wide);
    for (const water of waters) {
      water.visible = Math.abs(water.position.z - z) < 45;
      (water.material as ShaderMaterial).uniforms.eye?.value.copy(camera.position);
    }
    dome.position.copy(camera.position);
    hills.forEach(({ mesh }) => mesh.position.set(x * 0.9, y * 0.75, z));
    // In the clouds one sees only the next stone; over them, for ever.
    const inCloud = misty ? smooth(6.5, 0.5, Math.abs(y - (misty.y + 2.4))) * smooth(misty.room - 0.9, misty.room - 0.3, walked) : 0;
    fog.near = 22 - inCloud * 19.5;
    fog.far = 130 - inCloud * 101;
    fog.color.lerp(tintA.setRGB(0.3, 0.33, 0.52), inCloud * 0.6);
    const above = smooth(CLOUDS - 1, CLOUDS + 1.2, y);
    seas.forEach((layer) => {
      layer.visible = above > 0;
      layer.position.x = x;
      layer.position.z = z;
    });
    const { eye: seaEye, all: seaAll } = sea.material.uniforms;
    seaEye?.value.copy(camera.position);
    if (seaAll) seaAll.value = above;

    for (const { group, room, place } of hanging) {
      group.visible = Math.abs(walked - room) < 1.4;
      // They part and go down again when the guest walks on between them.
      const leaving = smooth(room + 0.04, room + 0.34, walked);
      place(wide, smooth(room - 0.5, room - 0.02, walked), t);
      group.position.x *= 1 + leaving * 2.2;
      group.position.y += leaving * 2.6;
      group.rotation.set(0, Math.sin(t * 0.4 + group.id) * 0.07, 0);
    }
    const arrived = last > 1 ? smooth(last - 0.4, last - 0.02, walked) : 1;
    for (const drape of drapes) {
      const { side, out } = drape.userData as { side: number; out: number };
      drape.scale.x = 1 + (1 - arrived) * 3.9;
      drape.position.x = side * (out - (1 - arrived) * (out - 1.3));
    }
    lamp.color.setRGB(3.2, 1.9, 0.75).multiplyScalar(0.25 + arrived * 0.75);
    wind.forEach((own, i) => {
      const down = (own.y - t * own.speed * 0.6 + 700) % 7;
      spot.set(((own.x + t * own.speed * 0.5 - x + 1200) % 12) + x - 6, y - 2.6 + down, ((own.z - z + 1300) % 13) + z - 13);
      blown.setMatrixAt(i, matrix.compose(spot, turn.setFromAxisAngle(look.clone().set(0.5, 0.7, 0.5).normalize(), t * 1.4 + own.turn), v(1, 1, 1).multiplyScalar(own.size * smooth(1.2, 2.6, z - spot.z))));
    });
    blown.instanceMatrix.needsUpdate = true;
    blown.visible = opened > 0 || began > 0.5;

    sun.target.position.set(0, pathAt(z - 6) + 1, z > 4 ? 0 : z - 7);
    sun.position.copy(sun.target.position).addScaledVector(sunFrom, 34);
    beside.position.copy(camera.position).add(spot.set(0, 1, -1.6));
    beside.intensity = 2 + isNight * 5 + arrived * 3;
    along(way.keys, walked, "look", spot);
    ahead.position.copy(spot).add(source.set(0, 0.6, 1.2));
    if (walked > last - 0.5) ahead.position.set(0, seatStop.y + 3, seatStop.z + 2);
    ahead.intensity = 3 + isNight * 9 + Math.sin(t * 8) * 0.3 + arrived * 7;
    dust.at.value.copy(camera.position);
    source.copy(camera.position).addScaledVector(sky.moon.value > 0.5 ? moonFrom : sky.from.value, 100);
    return { source, rays: enter < 1 ? 0.34 + slide * 0.3 * (1 - enter) : 0.14 + sky.moon.value * 0.1 };
  };
  return { scene, film: { glowsFrom: 1.1, glow: 0.24, exposure: 1, edge: 0.6 }, opensIn: 5.5, frame, hanging, far: 480 };
};

export const start = (house: House, options: Options): Promise<Walk> => walkThrough(mountain, house, options);

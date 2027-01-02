import { AdditiveBlending, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, type IUniform, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, ShaderMaterial, Shape, SphereGeometry, TubeGeometry, CatmullRomCurve3, type Vector3 } from "three";
import { type Craft, Many, turnY } from "../tours/bali-kit";
import { paint, random, range, smooth, Timber, v } from "../tours/kit";
import { paperTools, shadowed, type Sky, sky } from "./paper";
import { PopUp, type Stage } from "./stage";

/** T-140: what stands behind the windows of the Bali book, and what its envelope and its folded card are made of. Measured in meters; a picture is 12 meters wide. */
export const ACROSS = 12;
/** `k`: how far the picture has come forward. */
export type Standing = { pop: PopUp; move: (t: number, k: number) => void };
const SUNRISE: Sky = { top: "#7c8fd0", low: "#ffd0a0", sun: [0, 0.42, 0.13, "#fff0c0"], clouds: "#ffe9d8" };
const NOON: Sky = { top: "#4fa6d8", low: "#dff3ee", sun: [0.3, 0.76, 0.05, "#fffbe0"], clouds: "#ffffff" };
const SUNSET: Sky = { top: "#5a3d8c", low: "#ff9a4c", sun: [0.2, 0.34, 0.1, "#ffdf8a"], clouds: "#f2866a" };
const DUSK: Sky = { top: "#2a2468", low: "#d8607a", stars: 30, clouds: "#7d4a8c" };
const NIGHT: Sky = { top: "#070d30", low: "#3a4690", sun: [0, 0.56, 0.14, "#fff6dc"], stars: 130, clouds: "#26306e" };
export const SKIES = { SUNRISE, NOON, SUNSET, DUSK, NIGHT };

export const WAVES = `float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }`;

/** Goldfish seen from above, each on a round of its own. They bend as they swim. */
export function koiOf(kit: Craft, time: IUniform<number>, count: number) {
  const body = new SphereGeometry(1, 14, 20);
  body.rotateX(Math.PI / 2);
  const points = body.getAttribute("position");
  for (const p of range(points.count)) {
    const z = points.getZ(p);
    const thick = z > 0 ? 1 - z * 0.28 : 1 + z * 0.72;
    points.setXYZ(p, points.getX(p) * 0.25 * thick, points.getY(p) * 0.19 * thick, z);
  }
  body.computeVertexNormals();
  const skin = paint(256, 256, (c) => {
    c.fillStyle = "#fffaf0";
    c.fillRect(0, 0, 256, 256);
    for (const [tone, n] of [["#f0581c", 9], ["#d8340f", 5], ["#231a18", 3]] as const) for (let i = 0; i < n; i++) {
      c.fillStyle = tone;
      c.beginPath();
      c.ellipse(random() * 256, 30 + random() * 190, 18 + random() * 34, 12 + random() * 24, random() * 3, 0, 7);
      c.fill();
    }
  });
  const swim = "float own = float(gl_InstanceID) * 1.7; float back = .35 - position.z; transformed.x += sin(uTime * 4.2 + own - back * 2.6) * .11 * back * back * .8;";
  const scales = kit.inWind(kit.std(skin, { roughness: 0.35 }), swim);
  const tailShape = new PlaneGeometry(1, 1, 6, 6);
  const tail = tailShape.getAttribute("position");
  for (const p of range(tail.count)) {
    const [x, u] = [tail.getX(p), 0.5 - tail.getY(p)];
    tail.setXYZ(p, x * (0.1 + u * 0.75), 0.01, -0.84 - u * (0.55 + Math.abs(x) * 0.5));
  }
  tailShape.computeVertexNormals();
  const side = new PlaneGeometry(0.34, 0.2, 2, 1);
  side.rotateX(-Math.PI / 2);
  side.rotateY(0.6);
  side.translate(0.3, 0, 0.3);
  const other = side.clone().scale(-1, 1, 1);
  const thin = kit.inWind(kit.std(null, { color: 0xffb488, roughness: 0.5, side: DoubleSide, transparent: true, opacity: 0.82 }), swim);
  const meshes = [[body, scales], [tailShape, thin], [side, thin], [other, thin]].map(([shape, look]) => {
    const mesh = new InstancedMesh(shape as SphereGeometry, look as typeof thin, count);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    return mesh;
  });
  const [matrix, turn] = [new Matrix4(), new Quaternion()];
  return { meshes, set(i: number, at: Vector3, angle: number, size: number, around?: Quaternion) {
    turn.copy(turnY(angle));
    if (around) turn.premultiply(around);
    matrix.compose(at, turn, v(size, size, size));
    for (const mesh of meshes) {
      mesh.setMatrixAt(i, matrix);
      mesh.instanceMatrix.needsUpdate = true;
    }
  } };
}

export function paperShop(kit: Craft, stage: Pick<Stage, "time" | "height">) {
  const { time } = stage;
  const tools = paperTools(kit.std, stage);
  const { paper, cut, ridge, ground, candles, birds } = tools;
  const open = (scale: number) => new PopUp(scale);
  const board = (pop: PopUp, look: Sky, z = -5.4, wide = 14, tall = 14) => {
    const mesh = new Mesh(new PlaneGeometry(wide, tall), kit.std(sky(look, wide / tall), { roughness: 0.95 }));
    mesh.position.set(0, tall / 2 - 1, z);
    pop.group.add(mesh);
    return mesh;
  };
  const glass = (strength: number) => new MeshBasicMaterial({ color: new Color(1, 0.5, 0.15).multiplyScalar(strength) });
  const lanterns = (pop: PopUp, places: readonly (readonly [number, number])[], from = 0.5) => {
    const all = new Group();
    const [wood, tops, light] = [new Timber(), new Many(), glass(1.9)];
    for (const [x, z] of places) {
      wood.box(kit.stone, 0.4, 0.8, 0.4, x, 0.4, z);
      wood.box(kit.pale, 0.62, 0.1, 0.62, x, 0.85, z);
      wood.box(light, 0.36, 0.4, 0.36, x, 1.1, z);
      wood.box(kit.pale, 0.66, 0.1, 0.66, x, 1.35, z);
      tops.add(kit.flame, kit.pale, v(x, 1.4, z), undefined, 0.4);
    }
    wood.into(all);
    tops.into(all);
    pop.unfold(all, from);
  };
  const shrine = (pop: PopUp, roofs: number, x: number, z: number, size: number, from = 0.3) => {
    const all = kit.meru(roofs);
    all.position.set(x, 0.05, z);
    pop.unfold(all, from, size);
    return all;
  };
  const palms = (pop: PopUp, places: readonly (readonly [number, number, number])[], size = 0.55) => {
    const grove = new Group();
    kit.palms(grove, places.map(([x, z, h]) => [x / size, z / size, h / size] as const));
    pop.unfold(grove, 0.35, size);
  };
  /** The two halves of the gate; `part` moves them aside. */
  const gate = (pop: PopUp, size: number, z: number, from = 0.2) => {
    const all = new Group();
    const halves = kit.splitGate();
    all.add(...halves);
    all.position.z = z;
    pop.unfold(all, from, size);
    return (part: number) => halves.forEach((half, i) => half.position.setX((i ? 1 : -1) * (0.02 + part * 1.3)));
  };
  /** Water that lies flat: still, with light on it. `tones`: deep, light and glitter. */
  const water = (w: number, d: number, tones: readonly [string, string, string], lit: IUniform<number> = { value: 1 }) => {
    const [deep, light, shine] = tones.map((tone) => ({ value: new Color(tone) }));
    const mesh = new Mesh(new PlaneGeometry(w, d), new ShaderMaterial({
      uniforms: { t: time, deep: deep ?? { value: new Color() }, light: light ?? { value: new Color() }, shine: shine ?? { value: new Color() }, lit },
      vertexShader: "varying vec3 p; varying vec3 e; varying vec3 o; void main() { p = (modelMatrix * vec4(position, 1.)).xyz; o = modelMatrix[3].xyz; e = cameraPosition; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }",
      fragmentShader: `varying vec3 p; varying vec3 e; varying vec3 o; uniform float t, lit; uniform vec3 deep, light, shine; ${WAVES}
        void main() { vec3 d = normalize(p - e); vec2 q = p.xz * vec2(5., 12.); float a = noise(q + vec2(t * .35, t * .2)); float b = noise(q * 2.3 - vec2(t * .3, t * .5)); vec3 n = normalize(vec3((a - .5) * .5, 1., (b - .5) * .5)); vec3 r = reflect(d, n);
          float f = pow(1. - max(dot(-d, n), 0.), 2.4); vec3 c = mix(deep, light, clamp(f * 1.2 + (a * b - .25) * .3, 0., 1.)); float k = max(e.z - p.z, .01); float way = (p.x - mix(e.x, o.x, clamp(k / (e.z - o.z + 3.4), 0., 1.))) / k; float s = smoothstep(.5, .74, a * .55 + b * .5) * exp(-way * way * 42.); c += shine * s * .95 * lit; gl_FragColor = vec4(c, 1.); }`,
    }));
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };
  /** A moon of its own light, with a glow around it. */
  const moon = (r: number) => {
    const group = new Group();
    const face = paint(512, 512, (c) => {
      c.fillStyle = "#fff4d8";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 60; i++) {
        const [x, y, s] = [random() * 512, random() * 512, 14 + random() * 62];
        const sea = c.createRadialGradient(x, y, 0, x, y, s);
        sea.addColorStop(0, "rgba(150,140,130,.28)");
        sea.addColorStop(1, "rgba(150,140,130,0)");
        c.fillStyle = sea;
        c.fillRect(x - s, y - s, s * 2, s * 2);
      }
    });
    const disc = new Mesh(new CircleGeometry(r, 48), new MeshBasicMaterial({ map: face, color: new Color(1.02, 1, 0.94), fog: false }));
    const halo = new Mesh(new PlaneGeometry(r * 7, r * 7), new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending,
      vertexShader: "varying vec2 u; void main() { u = (uv - .5) * 7.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "varying vec2 u; void main() { float d = length(u); gl_FragColor = vec4(vec3(.5, .55, .9) * pow(max(1. - d / 3.5, 0.), 2.6) * .55, 1.); }",
    }));
    halo.position.z = -0.01;
    group.add(halo, disc);
    return group;
  };

  // ---- The places of the book, each with a movement of its own.
  const dawn = (scale: number): Standing => {
    const pop = open(scale);
    board(pop, SUNRISE);
    ground(pop, "#8fa757", 13, 9);
    pop.hinge(ridge(14, 5.4, 0.9, 1.2, "#a58fb8"), 0, -4.9, 0.05);
    pop.hinge(ridge(14, 2.5, 2, 3, "#6f8f70"), 0, -4.3, 0.12);
    shrine(pop, 5, -3.9, -2.8, 0.62);
    shrine(pop, 7, 3.9, -2.9, 0.62, 0.35);
    const part = gate(pop, 0.72, -1.1);
    palms(pop, [[-5.2, -0.6, 4.4], [5.4, -0.9, 4.8]]);
    lanterns(pop, [[-1.3, 1.5], [1.3, 1.5]]);
    const fly = birds(pop, 6, "#fffaf0", -3.2);
    return { pop, move: (t, k) => {
      part(smooth(0.7, 1, k) * (0.9 + Math.sin(t * 0.5) * 0.06));
      fly(t);
    } };
  };
  /** A temple on a rock in the sea; the waves come and go. */
  const sea = (scale: number): Standing => {
    const pop = open(scale);
    board(pop, SUNSET);
    const rock = new Group();
    const many = new Many();
    for (const [x, y, z, s] of [[0, 0.5, 0, 1.5], [-1.5, 0.3, 0.2, 1.2], [1.4, 0.35, 0.1, 1.2], [0.3, 1.25, -0.2, 1.3], [-0.9, 1.15, -0.1, 1], [2.3, 0, 0.5, 0.7], [-2.4, 0, 0.4, 0.75]] as const) many.add(kit.boulder, x > 1 ? kit.moss : kit.rock, v(x, y, z), turnY(x * 3), v(s, s * 0.85, s));
    many.into(rock);
    for (const [roofs, x, s] of [[5, 0.25, 0.42], [3, -1.15, 0.34], [3, 1.45, 0.3]] as const) {
      const house = kit.meru(roofs);
      house.scale.setScalar(s);
      house.position.set(x, x === 0.25 ? 2.2 : 1.5, -0.2);
      rock.add(house);
    }
    rock.position.set(-0.6, 0.2, -2.2);
    pop.unfold(rock, 0.15, 1.15);
    const waves = range(7).map((i) => {
      const shape = new Shape();
      shape.moveTo(-8, 0);
      // Crests that curl over, as in a woodcut.
      for (const j of range(12)) {
        const x = -8 + j * 1.4;
        shape.bezierCurveTo(x + 0.3, 0.55, x + 0.7, 0.95, x + 1.15, 0.72);
        shape.bezierCurveTo(x + 0.95, 0.62, x + 1.05, 0.4, x + 1.4, 0.42);
      }
      shape.lineTo(8.8, 0);
      const wave = cut(shape, ["#f6a56a", "#d77f74", "#8f6f96", "#4f6f9e", "#35628f", "#2a5480", "#e9f4f2"][i] ?? "#35628f", 0.06);
      pop.hinge(wave, 0, -3.6 + i * 0.98, 0.15 + i * 0.07);
      return wave;
    });
    const fly = birds(pop, 5, "#fff2d8", -3.4);
    return { pop, move: (t) => {
      waves.forEach((wave, i) => {
        wave.position.x = Math.sin(t * (0.45 + i * 0.04) + i * 2.1) * 0.55;
        wave.scale.y = 1 + Math.sin(t * 0.8 + i * 1.3) * 0.16 + (i === 6 ? -0.45 : 0);
      });
      fly(t);
    } };
  };
  /** Kites of Sanur: a fish, a leaf, and the dragon with its long tail. */
  const kites = (scale: number): Standing => {
    const pop = open(scale);
    board(pop, NOON);
    ground(pop, "#ecd7a4", 13, 9);
    pop.hinge(ridge(14, 1.5, 2.4, 0.4, "#5fa6b8"), 0, -4.8, 0.05);
    pop.hinge(ridge(14, 0.9, 3.4, 2, "#8fd0cf"), 0, -4.2, 0.1);
    palms(pop, [[-5.3, -2.4, 5], [5.4, -2, 5.4], [-4.6, 0.8, 3.6]]);
    const wing = new Shape();
    wing.moveTo(0, 0.9);
    wing.bezierCurveTo(0.4, 0.5, 1.2, 0.9, 1.7, 0.35);
    wing.bezierCurveTo(1.2, 0.2, 0.9, -0.2, 0.3, -0.3);
    wing.bezierCurveTo(0.35, -0.8, 0.9, -0.9, 0.8, -1.4);
    wing.quadraticCurveTo(0.3, -1, 0, -0.9);
    wing.quadraticCurveTo(-0.3, -1, -0.8, -1.4);
    wing.bezierCurveTo(-0.9, -0.9, -0.35, -0.8, -0.3, -0.3);
    wing.bezierCurveTo(-0.9, -0.2, -1.2, 0.2, -1.7, 0.35);
    wing.bezierCurveTo(-1.2, 0.9, -0.4, 0.5, 0, 0.9);
    const LOOKS = [["#c4302b", "#fff6e2", "#1d1512", 1.15, 0, 6.1, -2.4], ["#f6c445", "#c4302b", "#fff6e2", 0.8, -3.1, 4.9, -1.5], ["#fff6e2", "#1f7a55", "#f6c445", 0.72, 3.2, 4.6, -1.2]] as const;
    const all = LOOKS.map(([a, b, c, size, x, y, z], i) => {
      const kite = new Group();
      for (const [tone, s, lift] of [[a, 1, 0], [b, 0.68, 0.06], [c, 0.36, 0.11]] as const) {
        const layer = cut(wing, tone, 0.04);
        layer.scale.set(s, s, 1);
        layer.position.z = lift;
        kite.add(layer);
      }
      const LONG = i ? 5 : 15;
      const ribbon = new PlaneGeometry(0.42, LONG, 1, 60);
      const band = paint(64, 1024, (d) => range(24).forEach((n) => {
        d.fillStyle = [a, b, c][n % 3] ?? a;
        d.fillRect(0, n * 43, 64, 43);
      }));
      const tail = new Mesh(ribbon, kit.std(band, { side: DoubleSide, roughness: 0.85 }));
      tail.frustumCulled = false;
      tail.castShadow = true;
      pop.group.add(kite, tail);
      const spots = ribbon.getAttribute("position");
      let out = 0;
      pop.add(0.35 + i * 0.12, (k) => {
        out = k;
      });
      return (t: number) => {
        const s = size * Math.max(0.001, out);
        const [kx, ky] = [x + Math.sin(t * 0.5 + i * 2) * 0.7, y - (1 - out) * 4 + Math.sin(t * 0.83 + i) * 0.35];
        kite.position.set(kx, ky, z);
        kite.scale.setScalar(s);
        kite.rotation.set(-0.25, Math.sin(t * 0.6 + i) * 0.3, Math.sin(t * 0.7 + i * 1.7) * 0.2);
        for (const row of range(61)) {
          const u = row / 60;
          const a_ = t * 1.5 - u * (i ? 4 : 8) + i;
          const px = kx + Math.sin(a_) * u * (i ? 0.8 : 2.4) + Math.sin(a_ * 0.5) * u * 1.3;
          const py = ky - size * 0.9 - u * (i ? 2.3 : 3.6) + Math.cos(a_ * 0.8) * u * 0.6;
          for (const e of [0, 1]) spots.setXYZ(row * 2 + e, px + (e - 0.5) * 0.42 * size * (1 - u * 0.6) * out, py + (e - 0.5) * 0.12, z - 0.1 + Math.cos(a_) * u * 0.9);
        }
        spots.needsUpdate = true;
        ribbon.computeVertexNormals();
      };
    });
    return { pop, move: (t) => {
      for (const fly of all) fly(t);
    } };
  };
  /** A waterfall of paper strips between cliffs. */
  const falls = (scale: number): Standing => {
    const pop = open(scale);
    board(pop, { top: "#2f7f7a", low: "#d8efc8", clouds: "#bfe3cf" });
    ground(pop, "#3f8f92", 13, 9);
    const cliff = (side: number, wide: number, tall: number, tone: string, z: number, from: number) => {
      const shape = new Shape();
      shape.moveTo(side * 8, 0);
      shape.lineTo(side * 8, tall);
      for (const i of range(12)) shape.lineTo(side * (8 - wide * (0.45 + i * 0.05) - Math.sin(i * 2.1) * 0.32), tall - (i / 11) * tall * 0.98);
      shape.lineTo(side * (8 - wide), 0);
      pop.hinge(cut(shape, tone, 0.2), 0, z, from);
    };
    pop.hinge(ridge(15, 7.4, 1, 0.5, "#3f7a5c"), 0, -4.9, 0.05);
    for (const side of [-1, 1]) {
      cliff(side, 6.4, 8.4, "#2f5f4c", -4.3, 0.1);
      cliff(side, 5.2, 7, "#3d7a50", -3, 0.18);
      cliff(side, 3.9, 5.2, "#5a9a56", -1.6, 0.26);
    }
    const stream = new Mesh(new PlaneGeometry(3.4, 7.6, 20, 1), new ShaderMaterial({
      transparent: true, side: DoubleSide, uniforms: { t: time },
      vertexShader: "varying vec2 u; void main() { u = uv; vec3 q = position; q.z += sin(uv.x * 15.) * .12 + (1. - uv.y) * .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }",
      fragmentShader: `varying vec2 u; uniform float t; ${WAVES} void main() { float a = noise(vec2(u.x * 16., u.y * 3.4 + t * 1.5)); float b = noise(vec2(u.x * 42., u.y * 7. + t * 2.7)); float s = floor((a * .6 + b * .4) * 5.) / 5.; vec3 c = mix(vec3(.36, .62, .68), vec3(1., 1., .98), s * 1.35); gl_FragColor = vec4(c, smoothstep(0., .06, u.x) * smoothstep(1., .94, u.x)); }`,
    }));
    stream.position.set(0, 3.9, -3.9);
    pop.group.add(stream);
    pop.add(0.3, (k) => stream.scale.set(1, Math.max(0.01, k), 1));
    const foam = range(9).map((i) => {
      const puff = new Mesh(new CylinderGeometry(0.5 + (i % 3) * 0.2, 0.5 + (i % 3) * 0.2, 0.08, 24), paper(i % 2 ? "#ffffff" : "#d8f0ee"));
      puff.rotation.x = Math.PI / 2;
      puff.castShadow = true;
      pop.group.add(puff);
      return puff;
    });
    const leaves = new Group();
    for (const [x, z, a] of [[-4.6, 0.6, 0.5], [-3.4, 1.6, 0.15], [4.7, 0.4, -0.5], [3.5, 1.7, -0.15], [-5.6, 1.8, 0.3], [5.7, 1.7, -0.35]] as const) for (const i of range(5)) {
      const leaf = new Shape();
      leaf.moveTo(0, 0);
      leaf.quadraticCurveTo(-0.5, 1.1, 0, 2.3);
      leaf.quadraticCurveTo(0.5, 1.1, 0, 0);
      const blade = cut(leaf, ["#2f7a44", "#4f9a48", "#7fb84f"][i % 3] ?? "#4f9a48", 0.04);
      blade.position.set(x, 0.05, z + i * 0.05);
      blade.rotation.z = a + (i - 2) * 0.48;
      leaves.add(blade);
    }
    pop.unfold(leaves, 0.5);
    let out = 0;
    pop.add(0.5, (k) => {
      out = k;
    });
    return { pop, move: (t) => foam.forEach((puff, i) => {
      const life = (t * 0.45 + i * 0.37) % 1;
      puff.position.set((i - 4) * 0.42 + Math.sin(i * 3) * 0.2, 0.25 + Math.sin(life * Math.PI) * 0.7, -3 + (i % 3) * 0.35);
      puff.scale.setScalar(Math.max(0.001, out * Math.sin(life * Math.PI)));
    }) };
  };
  /** Lotus flowers open, and fish go round under them. */
  const pond = (scale: number): Standing => {
    const pop = open(scale);
    board(pop, { top: "#e88f9a", low: "#ffe6c0", sun: [-0.25, 0.5, 0.09, "#fff8dc"], clouds: "#fff2ea" });
    ground(pop, "#1f5f66", 13, 9);
    pop.hinge(ridge(14, 2.3, 1.7, 5, "#b9708a"), 0, -4.8, 0.08);
    shrine(pop, 3, 0, -3.6, 0.72);
    shrine(pop, 3, -3.6, -3.9, 0.5, 0.4);
    shrine(pop, 3, 3.6, -3.9, 0.5, 0.4);
    const bloom = { value: 0 };
    const bed = new Group();
    const FLOWERS = [[-2.2, 1.2, 1.25, "#f08fae"], [2.3, 0.7, 1.4, "#fbe4ec"], [0.1, 2.5, 1.5, "#e8709a"], [-4.6, -0.7, 1, "#fbe4ec"], [4.8, -0.9, 1, "#f08fae"], [-4.8, 2.6, 1.05, "#ffd9c0"], [4.9, 2.4, 1.1, "#e8709a"]] as const;
    bed.add(kit.lotuses(FLOWERS.map(([x, z, size, tone]) => ({ at: v(x, 0.25, z), size, tone })), bloom));
    kit.pads(bed, FLOWERS.flatMap(([x, z]) => [v(x + 0.7, 0.16, z + 0.5), v(x - 0.8, 0.17, z + 0.2), v(x + 0.1, 0.155, z - 0.8)]), [0.85, 0.65, 0.75]);
    pop.unfold(bed, 0.25);
    const koi = koiOf(kit, time, 6);
    pop.group.add(...koi.meshes);
    let out = 0;
    pop.add(0.5, (k) => {
      out = k;
    });
    const at = v(0, 0, 0);
    return { pop, move: (t, k) => {
      bloom.value = smooth(0.55, 1, k) * (0.86 + Math.sin(t * 0.6) * 0.08);
      for (const i of range(6)) {
        const a = t * (0.32 + i * 0.03) * (i % 2 ? 1 : -1) + i * 1.9;
        const [rx, rz] = [2.2 + (i % 3) * 1.2, 1.3 + (i % 2) * 0.9];
        at.set(Math.cos(a) * rx, 0.24, 1 + Math.sin(a) * rz);
        koi.set(i, at, Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz) + (i % 2 ? 0 : Math.PI), Math.max(0.001, 0.62 * out));
      }
    } };
  };
  /** Penjor on both sides of the road, and umbrellas that go by. */
  const road = (scale: number): Standing => {
    const pop = open(scale);
    board(pop, DUSK);
    ground(pop, "#6a4a58", 13, 9);
    pop.hinge(ridge(14, 2.8, 1.6, 2.4, "#5a3a72"), 0, -4.8, 0.06);
    const way = new Shape();
    way.moveTo(-2.2, -3);
    way.lineTo(2.2, -3);
    way.lineTo(0.7, 4.6);
    way.lineTo(-0.7, 4.6);
    const path = cut(way, "#c9a98c", 0.06);
    path.rotation.x = -Math.PI / 2;
    path.position.y = 0.1;
    pop.group.add(path);
    const poles = new Group();
    const sway = kit.penjors(poles, range(3).flatMap((i) => [-1, 1].map((e) => ({ at: v(e * (4.6 - i * 0.75), 0, 2.2 - i * 2.5), turn: e > 0 ? Math.PI : 0, size: 0.8 - i * 0.1 }))));
    pop.unfold(poles, 0.2);
    const part = gate(pop, 0.42, -4);
    part(0.75);
    const walkers = range(6).map((i) => {
      const over = kit.tedung(0.62, i % 2 ? "white" : "gold");
      const pole = new Mesh(new CylinderGeometry(0.035, 0.035, 2, 8), kit.redCloth);
      pole.position.y = -1;
      over.add(pole);
      pop.group.add(over);
      return over;
    });
    let out = 0;
    pop.add(0.55, (k) => {
      out = k;
    });
    lanterns(pop, [[-2.5, 2.9], [2.5, 2.9], [-1.9, 0.3], [1.9, 0.3]]);
    return { pop, move: (t) => {
      sway(t);
      walkers.forEach((over, i) => {
        const u = (t * 0.045 + i / 6) % 1;
        over.position.set((i % 2 ? 0.55 : -0.55) * (1.4 - u * 0.8), 1.75 + Math.abs(Math.sin(t * 2.4 + i * 1.3)) * 0.14, 3.6 - u * 7);
        over.scale.setScalar(Math.max(0.001, 0.62 * out * smooth(0, 0.08, u) * smooth(1, 0.9, u)));
        over.rotation.y = t * 0.6;
      });
    } };
  };
  /** The old banyan, with lights in the air under it. */
  const forest = (scale: number): Standing => {
    const pop = open(scale);
    board(pop, { top: "#0d2438", low: "#3f7a72", stars: 40, clouds: "#1c4450" });
    ground(pop, "#274a34", 13, 9);
    pop.hinge(ridge(14, 4.2, 1.8, 2, "#1f4a48"), 0, -4.9, 0.05);
    const tree = new Group();
    const bark = kit.std(kit.wood, { color: new Color(1.5, 1.6, 1.6), roughness: 1 });
    for (const i of range(11)) {
      const a = (i / 11) * 6.28;
      const line = new CatmullRomCurve3([v(Math.cos(a) * 1.9, 0, Math.sin(a) * 1.3), v(Math.cos(a) * 0.8, 0.9, Math.sin(a) * 0.7), v(Math.cos(a + 0.6) * 0.55, 2.8, Math.sin(a + 0.6) * 0.5), v(Math.cos(a + 1) * 1.1, 4.3, Math.sin(a + 1) * 0.9), v(Math.cos(a + 1.1) * 3.8, 5.6, Math.sin(a + 1.1) * 1.8)]);
      tree.add(new Mesh(new TubeGeometry(line, 18, 0.2, 6), bark));
    }
    shadowed(tree);
    const cloth = new Mesh(new CylinderGeometry(0.98, 1.16, 0.9, 20, 1, true), kit.poleng.clone());
    cloth.position.y = 1;
    tree.add(cloth);
    const crown = range(330).map((i) => {
      const a = i * 2.4;
      const r = Math.sqrt(i / 330) * 5.6;
      return { at: v(Math.cos(a) * r, 5.9 + Math.cos(r * 0.28) * 1.1 + Math.sin(i * 1.9) * 0.6, Math.sin(a) * r * 0.42), size: 1.5 + random() * 0.9, tone: 0.1 + random() * 0.4 };
    });
    kit.boughs(tree, crown);
    const threads = new Timber();
    for (const i of range(26)) {
      const long = 1 + random() * 2.6;
      threads.box(bark, 0.05, long, 0.05, (i - 13) * 0.4, 5.5 - long / 2, (random() - 0.3) * 2.2);
    }
    threads.into(tree);
    tree.position.z = -2;
    pop.unfold(tree, 0.15, 1.02);
    for (const side of [-1, 1]) {
      const keeper = kit.guardian(1.1);
      keeper.position.set(side * 3.2, 0.05, 0.8);
      pop.unfold(keeper, 0.45, 1.1);
    }
    const places = range(26).map(() => ({ at: v((random() - 0.5) * 11, 0.6 + random() * 4, -1 + random() * 4), size: 0.13 + random() * 0.1 }));
    const { lit, spots } = candles(pop, scale, places);
    lanterns(pop, [[-1.6, 2.2], [1.6, 2.2]]);
    return { pop, move: (t, k) => {
      lit.value = smooth(0.7, 1, k);
      places.forEach(({ at }, i) => spots.setXYZ(i, at.x + Math.sin(t * 0.5 + i * 2) * 0.7, at.y + Math.sin(t * 0.8 + i) * 0.35, at.z + Math.cos(t * 0.4 + i * 3) * 0.5));
      spots.needsUpdate = true;
    } };
  };
  /** The pavilion under the full moon; frangipani falls. */
  const seat = (scale: number): Standing => {
    const pop = open(scale);
    board(pop, NIGHT);
    ground(pop, "#28305e", 13, 9);
    const clouds = range(4).map((i) => {
      const shape = new Shape();
      shape.moveTo(-8, 0);
      for (const j of range(9)) shape.absarc(-7 + j * 1.75, 0.5, 0.95 + Math.sin(j * 2.3 + i) * 0.22, Math.PI, 0, true);
      shape.lineTo(8.6, 0);
      const bank = cut(shape, ["#6f7cc4", "#8f9ad8", "#aeb8ea", "#d4daf6"][i] ?? "#aeb8ea", 0.1);
      pop.hinge(bank, 0, -4.6 + ([0, 0.7, 7.2, 7.9][i] ?? 0), 0.1 + i * 0.1);
      return bank;
    });
    const all = new Group();
    const drapes = kit.bale(all);
    all.position.z = -1.6;
    pop.unfold(all, 0.2, 0.74);
    shrine(pop, 9, -4.9, -3.1, 0.62, 0.35);
    shrine(pop, 11, 4.9, -3.2, 0.62, 0.35);
    const spots = [-1, 1].flatMap((e) => range(4).map((i) => ({ at: v(e * (1.5 + i * 0.6), 0.62, 2.6 - i * 0.2), size: 0.34 })));
    const { lit } = candles(pop, scale, spots);
    const COUNT = 46;
    const falling = range(COUNT).map(() => ({ x: (random() - 0.5) * 11, z: -2 + random() * 5, from: random() * 8, speed: 0.5 + random() * 0.4, turn: random() * 6 }));
    const petals = new InstancedMesh(kit.flower, kit.petal, COUNT);
    petals.frustumCulled = false;
    pop.group.add(petals);
    const [matrix, turn, at, axis] = [new Matrix4(), new Quaternion(), v(0, 0, 0), v(0.5, 0.7, 0.5).normalize()];
    return { pop, move: (t, k) => {
      lit.value = smooth(0.8, 1, k);
      const parted = smooth(0.7, 1, k);
      for (const drape of drapes) {
        const { side, out } = drape.userData as { side: number; out: number };
        drape.scale.x = 1 + (1 - parted) * 3.9;
        drape.position.x = side * (out - (1 - parted) * (out - 1.3));
      }
      clouds.forEach((bank, i) => {
        bank.position.x = Math.sin(t * 0.22 + i * 1.9) * 0.7;
      });
      petals.visible = k > 0.9;
      falling.forEach((own, i) => petals.setMatrixAt(i, matrix.compose(at.set(own.x + Math.sin(t * 0.7 + own.turn) * 0.5, 8 - ((t * own.speed + own.from) % 8), own.z), turn.setFromAxisAngle(axis, t * 1.3 + own.turn), v(0.17, 0.17, 0.17))));
      petals.instanceMatrix.needsUpdate = true;
    } };
  };
  return { ...tools, board, shrine, palms, gate, lanterns, water, moon, places: { dawn, sea, kites, falls, pond, road, forest, seat } };
}
export type PaperShop = ReturnType<typeof paperShop>;

import { BoxGeometry, BufferGeometry, CircleGeometry, Color, ConeGeometry, DoubleSide, Float32BufferAttribute, Group, type IUniform, LatheGeometry, type Material, Mesh, MeshBasicMaterial, MeshDepthMaterial, type MeshStandardMaterial, type Object3D, PlaneGeometry, Quaternion, RGBADepthPacking, ShaderMaterial, SphereGeometry, type Texture, TorusGeometry, Vector2, Vector4 } from "three";
import { Many, turnY } from "../tours/bali-kit";
import { Garland } from "../tours/gebyok-kit";
import { HALF_VIEW, paint, random, range, smooth, Timber, v } from "../tours/kit";
import { flameCloud } from "../tours/tools";
import { craft, gunungan, type Kit, ORDER, painted, PUPPETS, puppets, slope, wax } from "./gebyok-scenes";
import { boxOf, mixBox, openedOn, place, shadowed, surroundings } from "./paper";
import { between, type Box, emptyView, makeStage, type PopUpPage, type Shown, type Stage, type Stop, viewOf, wordsOn } from "./stage";

/**
 * T-143: the Gebyok theme on paper, out of four crafts of Java. The envelope is the chest of a puppeteer: it opens, the white
 * screen goes up, and the story is told in shadows. The book is a wayang beber, a painted scroll that runs from one roller to
 * the other. The folded card becomes the floor of a joglo that puts itself together without a nail. The sheet is batik: the
 * lines are drawn with wax and then dyed while the guest goes down.
 */
type Site = { stage: Stage; kit: Kit; page: PopUpPage };
type Now = Parameters<Parameters<Stage["run"]>[0]>[0];
const upright = (w: number, h: number, y = 0, z = 0) => [v(-w / 2, y + h, z), v(w / 2, y + h, z), v(-w / 2, y, z), v(w / 2, y, z)];
const LYING = new Quaternion().setFromAxisAngle(v(1, 0, 0), -Math.PI / 2);
const gently = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2);
const between01 = (from: number, to: number, x: number) => Math.min(1, Math.max(0, (x - from) / (to - from)));

/** Carved wood with holes, and its thickness behind it. */
function carving({ open }: Kit, name: "door" | "crest" | "frieze", w: number, h: number, deep = 0.012): Group {
  const group = new Group();
  const shape = new PlaneGeometry(w, h);
  for (const i of range(3)) {
    const mesh = new Mesh(shape, open[name].look);
    mesh.position.z = -i * deep * 0.5;
    mesh.customDepthMaterial = open[name].shadow;
    mesh.castShadow = !i;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
function flames(stage: Stage, spots: readonly { x: number; y: number; z: number; size: number }[], lit: IUniform<number>): Object3D {
  const fire = new BufferGeometry();
  fire.setAttribute("position", new Float32BufferAttribute(spots.flatMap(({ x, y, z }) => [x, y, z]), 3));
  fire.setAttribute("size", new Float32BufferAttribute(spots.map(({ size }) => size), 1));
  return flameCloud(fire, { t: stage.time, h: stage.height, lit });
}
/** A small lamp of brass on a foot. */
const LAMP = new LatheGeometry(([[0, 0], [0.05, 0], [0.045, 0.012], [0.014, 0.022], [0.011, 0.06], [0.02, 0.07], [0.046, 0.085], [0.05, 0.1], [0.04, 0.1], [0, 0.088]] as const).map(([r, y]) => new Vector2(r, y)), 20);
function table(stage: Stage, kit: Kit, tint: number, y = -0.002): Mesh {
  const boards = kit.sameSize(kit.teak, 1);
  const shape = new PlaneGeometry(16, 16);
  const uv = shape.getAttribute("uv");
  for (const i of range(uv.count)) uv.setXY(i, uv.getY(i) * 9, uv.getX(i) * 4 + 0.5);
  boards.color.multiplyScalar(tint);
  const top = new Mesh(shape, boards);
  top.rotation.x = -Math.PI / 2;
  top.position.y = y;
  top.receiveShadow = true;
  stage.scene.add(top);
  return top;
}

// ---- The envelope: a chest, a screen and its shadows.
async function envelope(site: Site): Promise<Stop> {
  const { stage, kit, page: { host, main } } = site;
  const { scene, camera, sun, all, time } = stage;
  const { tones } = kit;
  surroundings(stage, ["#0d0503", "#241007"], ["#ffb45a", "#ff8a3a", "#ffd9a0"]);
  table(stage, kit, 0.55);
  sun.color.set("#ffd2a0");
  sun.position.set(-1.4, 3, 1.7);
  all.color.set("#ffc890");
  all.groundColor.set("#2a1006");

  const [W, D, H] = [1.5, 0.96, 0.17];
  const chest = new Group();
  scene.add(chest);
  {
    const wood = new Timber();
    for (const e of [-1, 1]) {
      wood.box(kit.teak, W, H, 0.045, 0, H / 2, (e * (D - 0.045)) / 2);
      wood.box(kit.teak, 0.045, H, D, (e * (W - 0.045)) / 2, H / 2, 0);
      wood.box(kit.gold, W + 0.012, 0.014, 0.05, 0, 0.03, (e * (D - 0.045)) / 2);
      for (const k of [-1, 1]) wood.box(kit.gold, 0.06, H + 0.004, 0.06, (e * (W - 0.05)) / 2, H / 2, (k * (D - 0.05)) / 2);
    }
    wood.box(kit.dark, W - 0.08, 0.004, D - 0.08, 0, 0.003, 0);
    wood.into(chest);
    const front = carving(kit, "frieze", W * 0.86, H * 0.66);
    front.position.set(0, H * 0.52, D / 2 + 0.004);
    chest.add(front);
  }
  // The lid, with its hinge at the back.
  const lid = new Group();
  lid.position.set(0, H, -D / 2);
  chest.add(lid);
  {
    const wood = new Timber();
    wood.box(kit.teak, W + 0.03, 0.04, D + 0.03, 0, 0.02, D / 2);
    for (const e of [-1, 1]) {
      wood.box(kit.gold, W + 0.034, 0.012, 0.03, 0, 0.038, D / 2 + (e * D) / 2);
      wood.box(kit.gold, 0.03, 0.012, D + 0.034, (e * W) / 2, 0.038, D / 2);
    }
    wood.into(lid);
    const cloth = new Mesh(new PlaneGeometry(W * 0.56, D * 0.82), kit.printed(tones.cloth, 4));
    cloth.rotation.x = -Math.PI / 2;
    cloth.position.set(0, 0.0415, D / 2);
    lid.add(cloth);
    for (const e of [-1, 1]) {
      const vines = carving(kit, "door", 0.25, D * 0.86);
      vines.rotation.x = -Math.PI / 2;
      vines.position.set(e * (W * 0.28 + 0.15), 0.05, D / 2);
      lid.add(vines);
      const line = new Mesh(new BoxGeometry(0.012, 0.014, D * 0.84), kit.gold);
      line.position.set(e * W * 0.283, 0.044, D / 2);
      lid.add(line);
    }
    shadowed(lid);
  }
  const hide = puppets({ fill: "#2a1005", second: "#8a3c12" });
  const gilt = puppets({ fill: "#f6cf78", second: "#d9973a" });
  const leather = new Mesh(new PlaneGeometry(1, 1), kit.std(gilt, { alphaTest: 0.5, alphaToCoverage: true, side: DoubleSide, roughness: 0.42, metalness: 0.45 })).material as MeshStandardMaterial;
  const puppet = (cell: number, size: number, flip = 1) => {
    const shape = new PlaneGeometry(size, size).translate(0, size / 2, 0);
    const uv = shape.getAttribute("uv");
    for (const i of range(4)) uv.setXY(i, ((cell % 4) + (flip > 0 ? uv.getX(i) : 1 - uv.getX(i))) / 4, (Math.floor(cell / 4) + uv.getY(i)) / 2);
    const mesh = new Mesh(shape, leather);
    mesh.castShadow = true;
    return mesh;
  };
  // The seal is the puppet itself, in gold on the cloth.
  const seal = new Group();
  for (const i of range(3)) {
    const one = puppet(PUPPETS.gunungan, 0.62);
    one.rotation.x = -Math.PI / 2;
    one.position.set(0, 0.046 + i * 0.005, D / 2 + 0.3);
    seal.add(one);
  }
  lid.add(seal);

  // The screen. Shadows are puppets that somebody holds near the cloth, or further from it and then larger and softer.
  const [SW, SH] = [1.36, 0.86];
  const COUNT = 11;
  const spots = range(COUNT).map(() => new Vector4(0, 0, 1, 0));
  const looks = range(COUNT).map(() => new Vector4(0, 0, 0, 1));
  const lit = { value: 0 };
  const lamp = { value: new Vector2(0, 0.62) };
  const moon = { value: 0 };
  const cloth = new Mesh(new PlaneGeometry(SW, SH).translate(0, SH / 2, 0), new ShaderMaterial({
    side: DoubleSide,
    uniforms: { map: { value: hide }, spots: { value: spots }, looks: { value: looks }, lit, lamp, moon, t: time, edge: { value: new Color(tones.red) }, size: { value: new Vector2(SW, SH) } },
    vertexShader: "varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D map; uniform vec4 spots[${COUNT}], looks[${COUNT}]; uniform float lit, moon, t; uniform vec2 lamp, size; uniform vec3 edge; varying vec2 p;
      void main() { float near = length(p - lamp); float flicker = 1. + sin(t * 11.) * .025 + sin(t * 17.3) * .018;
        vec3 c = mix(vec3(.10, .065, .04), vec3(1.25, .74, .34) * exp(-near * 1.7) + vec3(.62, .3, .1) * exp(-near * .7), lit * flicker);
        c += vec3(.9, .72, .4) * moon * smoothstep(.155, .145, length(p - vec2(.34, .66)));
        for (int i = 0; i < ${COUNT}; i++) { vec2 q = p - spots[i].xy; float a = spots[i].w; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; q /= vec2(spots[i].z, abs(spots[i].z)); vec2 uv = vec2(q.x + .5, q.y); vec2 cell = vec2(mod(looks[i].x, 4.), floor(looks[i].x / 4. + .01));
          vec4 s = texture2D(map, (cell + clamp(uv, .015, .985)) / vec2(4., 2.), looks[i].y); float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
          c *= mix(vec3(1.), s.rgb * .55 + .015, s.a * inside * looks[i].z); }
        c *= .94 + .06 * sin(p.x * 900.) * sin(p.y * 900.);
        float border = max(step(p.y, .05), step(size.y - .05, p.y)); c = mix(c, edge * (.25 + lit * .9 * exp(-near * 1.1)), border);
        gl_FragColor = vec4(c, 1.); }`,
  }));
  const kelir = new Group();
  kelir.add(cloth);
  {
    const wood = new Timber();
    for (const e of [-1, 1]) {
      wood.box(kit.teak, 0.035, SH + 0.1, 0.035, (e * (SW + 0.035)) / 2, SH / 2 + 0.02, 0);
      wood.box(kit.gold, 0.044, 0.02, 0.044, (e * (SW + 0.035)) / 2, SH * 0.5, 0);
    }
    wood.box(kit.teak, SW + 0.07, 0.04, 0.035, 0, SH + 0.02, 0);
    wood.box(kit.teak, SW + 0.07, 0.03, 0.035, 0, -0.015, 0);
    wood.into(kelir);
    const crest = carving(kit, "crest", 0.95, 0.3);
    crest.position.set(0, SH + 0.185, 0.01);
    kelir.add(crest);
    for (const e of [-1, 1]) {
      const knob = new Mesh(new SphereGeometry(0.032, 16, 12), kit.gold);
      knob.scale.y = 1.5;
      knob.position.set((e * (SW + 0.035)) / 2, SH + 0.1, 0);
      kelir.add(knob);
    }
  }
  kelir.position.z = -0.24;
  chest.add(kelir);
  // Puppets that wait on both sides, the largest outside.
  const waiting = [-1, 1].flatMap((e) => range(5).map((i) => {
    const one = puppet(i === 2 ? PUPPETS.umbrella : PUPPETS.gunungan, 0.5 + i * 0.07, e);
    const foot = new Group();
    foot.add(one);
    chest.add(foot);
    return { foot, e, i };
  }));
  const lamps = [[-0.98, 0.5], [0.98, 0.5], [-1.24, 0.12], [1.24, 0.12], [-0.62, 0.86], [0.62, 0.86]] as const;
  const many = new Many();
  for (const [x, z] of lamps) many.add(LAMP, kit.brass, v(x, 0, z));
  many.into(scene);
  const burning = { value: 0.8 };
  scene.add(flames(stage, lamps.map(([x, z]) => ({ x, y: 0.12, z, size: 0.075 })), burning));
  const petals = new Garland();
  for (const e of [-1, 1]) petals.swag(v(e * 0.7, SH + 0.05, 0.03), v(0, SH + 0.05, 0.03), 0.07, 0.5);
  for (const e of [-1, 1]) for (const i of range(3)) petals.strand(e * (0.69 - i * 0.03), SH + 0.04, 0.03, 0.34 - i * 0.08, 0.5);
  petals.into(kelir, time);

  const names = document.createElement("p");
  names.className = "popup-names font-card";
  names.ariaHidden = "true";
  names.textContent = host.querySelector(".envelope-card .font-card")?.textContent ?? "";
  host.append(names);
  const opened = openedOn(host);
  host.dataset.opensIn = "6200";
  const dom = host.querySelector(".envelope");
  const [closed, wide] = [emptyView(), emptyView()];
  const shut = [-1, 1].flatMap((x) => [-1, 1].map((z) => v((x * W) / 2, H, (z * D) / 2)));
  const standing = [v(-0.82, 0, 0.5), v(0.82, 0, 0.5), v(-0.72, H + SH + 0.2, -0.24), v(0.72, H + SH + 0.2, -0.24)];
  const source = v(0, 0, 0);
  const covered = () => Math.min(1, window.scrollY / Math.max(1, stage.size.h));
  const cast = (i: number, cell: number, x: number, y: number, size: number, lean: number, blur: number, strength: number) => {
    spots[i]?.set(x, y, size, lean);
    looks[i]?.set(cell, blur, strength, 1);
  };
  const frame = ({ t, began, pointer, aspect }: Now): Shown => {
    const s = opened(t);
    const gone = covered();
    viewOf(shut, boxOf(stage.canvas, dom, { left: 0.06, right: 0.94, top: 0.3, bottom: 0.62 }), aspect, 1.02 + pointer.y * 0.16, pointer.x * 0.4 + Math.sin(t * 0.4) * 0.05, closed);
    viewOf(standing, { left: 0.03, right: 0.97, top: 0.22 - gone * 0.12, bottom: Math.min(0.84, Math.max(0.44, 0.94 - gone)) }, aspect, 0.16 - pointer.y * 0.08, pointer.x * 0.5 + Math.sin(t * 0.25) * 0.09 * smooth(5, 8, s), wide);
    between(closed, wide, smooth(0.7, 3.2, s), camera);
    chest.scale.setScalar(0.92 + 0.08 * smooth(0, 1.2, began));
    lid.rotation.x = -gently(between01(0.15, 1.7, s)) * 2.75;
    const up = gently(between01(1.2, 2.7, s));
    kelir.position.y = H * 0.9 + (up - 1) * (SH + 0.36 + H);
    kelir.visible = s > 0.9;
    for (const { foot, e, i } of waiting) {
      const own = gently(between01(1.9 + i * 0.13, 3 + i * 0.13, s));
      foot.visible = own > 0;
      foot.position.set(e * (0.16 + own * (0.62 + i * 0.075)), H * 0.2 + Math.sin(own * Math.PI) * 0.45 - (1 - own) * 0.4, -0.12 + i * 0.05);
      foot.rotation.set(0, -e * (0.3 + i * 0.05), e * ((1 - own) * 2.4 - i * 0.05 * own) + Math.sin(t * 0.9 + i) * 0.006);
    }
    // The play: the mountain trembles in the middle, parts, and behind it the place of the feast appears.
    lit.value = smooth(2.3, 3.1, s);
    moon.value = smooth(4.4, 6.2, s);
    lamp.value.set(Math.sin(t * 1.3) * 0.025, 0.6 + Math.cos(t * 1.1) * 0.012);
    const shake = Math.sin(s * 24) * 0.035 * (1 - smooth(3.3, 3.9, s)) * smooth(2.5, 2.8, s);
    const part = smooth(3.7, 4.9, s);
    for (const [i, e] of [[0, -1], [1, 1]] as const) cast(i, PUPPETS.gunungan, e * part * 0.56 + shake, 0.02 + Math.abs(shake) * 0.4, (0.86 - part * 0.2) * -e, e * part * -0.1 + shake, 1.6 - part * 1.3, i && !part ? 0 : 0.97);
    const rise = smooth(4, 5.2, s);
    cast(2, PUPPETS.joglo, 0, 0.045 - (1 - rise) * 0.75, 0.68, 0, (1 - rise) * 3 + 0.2, 0.96);
    for (const [i, e] of [[3, -1], [4, 1]] as const) {
      const own = smooth(4.4 + i * 0.1, 5.7 + i * 0.1, s);
      cast(i, i === 3 ? PUPPETS.banyan : PUPPETS.palm, e * (0.36 + (1 - own) * 0.6), 0.04, 0.58 * e, Math.sin(t * 0.7 + i) * 0.015, 1.8, 0.62 * own);
    }
    for (const [i, e] of [[5, -1], [6, 1]] as const) {
      const own = smooth(5.3, 7, s);
      cast(i, PUPPETS.peacock, e * (0.2 + (1 - own) * 0.55), 0.045 + Math.abs(Math.sin(own * 14)) * 0.012, -0.25 * e, Math.sin(t * 1.2 + i) * 0.03, 0, 0.98 * smooth(0, 0.1, own));
    }
    for (const i of range(4)) {
      const way = ((t * 0.045 + i * 0.27) % 1) * 2 - 1;
      cast(7 + i, PUPPETS.bird, way * 0.85, 0.5 + i * 0.06 + Math.sin(t + i) * 0.015, (0.12 - i * 0.012) * (0.8 + 0.2 * Math.sin(t * 5 + i * 2)), 0.1, 0.6, 0.85 * smooth(4.6, 5.6, s));
    }
    sun.intensity = 2.1 - smooth(0.6, 2.6, s) * 1.35;
    all.intensity = 0.95 - smooth(0.6, 2.6, s) * 0.35;
    main.toggleAttribute("data-risen", s > 4.2);
    main.toggleAttribute("data-covered", gone > 0.3);
    source.set(0, H + 0.6, -0.3);
    return { source, rays: 0.02 + 0.13 * lit.value };
  };
  return stage.run(frame, () => covered() > 0.97);
}

// ---- The book: a scroll between two rollers.
/** Everything on the scroll lies in one plane until it comes to a roller, and then goes around it. */
type Bend = { shift: IUniform<number>; half: IUniform<number>; rolls: IUniform<Vector2> };
const BENT = `vec4 bent(vec4 w) { float e = sign(w.x); float r = e < 0. ? rolls.x : rolls.y; float over = abs(w.x) - half_; if (over > 0.) { float a = min(over / r, 4.6); float far = r + w.z; w.x = e * (half_ + sin(a) * far); w.z = -r + cos(a) * far; } return w; }`;
function onScroll<M extends Material>(look: M, { half, rolls }: Bend): M {
  const before = look.onBeforeCompile.bind(look);
  look.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, { half_: half, rolls });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float half_; uniform vec2 rolls; ${BENT}`)
      .replace("#include <project_vertex>", "vec4 onRoll = bent(modelMatrix * vec4(transformed, 1.)); vec4 mvPosition = viewMatrix * onRoll; gl_Position = projectionMatrix * mvPosition;")
      .replace("#include <worldpos_vertex>", "#if defined(USE_SHADOWMAP) || defined(USE_ENVMAP) || defined(DISTANCE)\nvec4 worldPosition = onRoll;\n#endif")
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n{ float flat_ = (modelMatrix * vec4(position, 1.)).x; float r = flat_ < 0. ? rolls.x : rolls.y; float a = sign(flat_) * clamp((abs(flat_) - half_) / r, 0., 4.6); objectNormal = vec3(objectNormal.x * cos(a) + objectNormal.z * sin(a), objectNormal.y, objectNormal.z * cos(a) - objectNormal.x * sin(a)); }");
  };
  look.customProgramCacheKey = () => "scroll";
  return look;
}
async function book(site: Site): Promise<Stop> {
  const { stage, kit, page: { host, main } } = site;
  const { scene, camera, sun, all } = stage;
  const { tones } = kit;
  const pages = [...host.querySelectorAll<HTMLElement>(".book-page")];
  const last = pages.length - 1;
  const words = host.querySelector<HTMLElement>(".book");
  const way = document.documentElement.dir === "rtl" ? -1 : 1;
  surroundings(stage, ["#1a0a05", "#3c1c0c"], ["#ffb45a", "#ff9a4a", "#ffe0b0"]);
  table(stage, kit, 0.8, -0.13);
  sun.color.set("#ffe6c4");
  sun.intensity = 2.5;
  all.color.set("#ffe2c0");
  all.groundColor.set("#5a2f18");
  all.intensity = 1.25;
  const bend: Bend = { shift: { value: 0 }, half: { value: 0.5 }, rolls: { value: new Vector2(0.06, 0.06) } };

  const aged = paint(512, 1024, (c) => {
    c.fillStyle = "#f3e4c2";
    c.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(${random() > 0.5 ? "120,80,30" : "255,250,230"},${random() * 0.09})`;
      c.fillRect(random() * 512, random() * 1024, 2 + random() * 26, 1 + random() * 2);
    }
    for (const y of [0, 984]) {
      c.fillStyle = tones.red;
      c.fillRect(0, y, 512, 40);
      c.fillStyle = tones.gold;
      c.fillRect(0, y ? 978 : 40, 512, 6);
      for (const i of range(16)) {
        c.beginPath();
        c.moveTo(i * 32, y ? 1018 : 6);
        c.lineTo(i * 32 + 16, y ? 992 : 32);
        c.lineTo(i * 32 + 32, y ? 1018 : 6);
        c.fill();
      }
    }
  });
  const bare = onScroll(kit.std(aged, { roughness: 0.92, side: DoubleSide }), bend);
  const depthOf = (map: Texture | null) => onScroll(new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map, alphaTest: 0.5, side: DoubleSide }), bend);
  const printOf = (map: Texture) => ({ look: onScroll(kit.std(map, { roughness: 0.85, alphaTest: 0.5, alphaToCoverage: true, side: DoubleSide }), bend), shade: depthOf(map) });
  const frame_ = (() => {
    const map = paint(1024, 1024, (c) => {
      c.strokeStyle = tones.gold;
      c.lineWidth = 34;
      c.strokeRect(20, 20, 984, 984);
      c.strokeStyle = tones.red;
      c.lineWidth = 12;
      c.strokeRect(20, 20, 984, 984);
      c.strokeStyle = "#3a1c0c";
      c.lineWidth = 3;
      c.strokeRect(4, 4, 1016, 1016);
      c.strokeRect(38, 38, 948, 948);
      for (const [x, y, sx, sy] of [[38, 38, 1, 1], [986, 38, -1, 1], [38, 986, 1, -1], [986, 986, -1, -1]] as const) {
        c.save();
        c.translate(x, y);
        c.scale(sx, sy);
        c.fillStyle = tones.gold;
        c.beginPath();
        c.moveTo(-8, -8);
        c.lineTo(150, -8);
        c.bezierCurveTo(140, 50, 90, 30, 84, 62);
        c.bezierCurveTo(78, 90, 50, 78, 50, 100);
        c.bezierCurveTo(30, 100, 50, 140, -8, 150);
        c.fill();
        c.strokeStyle = tones.red;
        c.lineWidth = 7;
        c.beginPath();
        c.arc(42, 42, 24, 0, 5);
        c.stroke();
        c.restore();
      }
    });
    return printOf(map);
  })();
  const coverMaps = new Map<boolean, ReturnType<typeof printOf>>();
  const coverOf = (isUpright: boolean) => {
    const known = coverMaps.get(isUpright);
    if (known) return known;
    const [w, h] = isUpright ? [1024, 1782] : [1782, 1024];
    const made = printOf(paint(w, h, (c) => {
      c.fillStyle = tones.cloth;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = tones.gold;
      c.globalAlpha = 0.5;
      c.lineWidth = 3;
      for (const i of range(Math.ceil(w / 64) + 1)) for (const k of range(Math.ceil(h / 64) + 1)) if ((i + k) % 2 === 0) for (const turn of range(4)) {
        c.save();
        c.translate(i * 64, k * 64);
        c.rotate(turn * 1.5708 + 0.7854);
        for (const r of [38, 22]) {
          c.beginPath();
          c.ellipse(45, 0, r, r * 0.5, 0, 0, 7);
          c.stroke();
        }
        c.restore();
      }
      c.globalAlpha = 1;
      // A quiet field for the names.
      const [mx, my] = [w * 0.13, h * 0.12];
      c.fillStyle = tones.cloth;
      c.strokeStyle = tones.gold;
      c.lineWidth = 14;
      c.beginPath();
      c.roundRect(mx, my, w - mx * 2, h - my * 2, 90);
      c.fill();
      c.stroke();
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(mx + 24, my + 24, w - mx * 2 - 48, h - my * 2 - 48, 70);
      c.stroke();
      c.lineWidth = 26;
      c.strokeRect(13, 13, w - 26, h - 26);
    }));
    coverMaps.set(isUpright, made);
    return made;
  };
  const goldLeaf = printOf(paint(1024, 1024, (c) => {
    c.translate(512, 1016);
    c.scale(1000, -1000);
    gunungan(c, { fill: "#e9b24c", line: "#4a230e", second: "#f3cd78", cut: tones.red });
  }));
  /** `part` is a quarter of the picture: across and up. */
  const sheetOf = (w: number, h: number, { look, shade }: ReturnType<typeof printOf>, z: number, part?: number) => {
    const shape = new PlaneGeometry(w, h, 20, 1);
    const uv = shape.getAttribute("uv");
    if (part === undefined) for (const i of range(uv.count)) uv.setXY(i, uv.getX(i) * 0.99 + 0.005, uv.getY(i) * 0.99 + 0.005);
    else for (const i of range(uv.count)) uv.setXY(i, (uv.getX(i) * 0.98 + 0.01 + (part % 2)) / 2, (uv.getY(i) * 0.98 + 0.01 + (part < 2 ? 1 : 0)) / 2);
    const mesh = new Mesh(shape, look);
    mesh.position.z = z;
    mesh.customDepthMaterial = shade;
    mesh.castShadow = z > 0.01;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  };

  type Place = { group: Group; near: Mesh[] };
  const prints = new Map<string, ReturnType<typeof printOf>>();
  const layOut = (isUpright: boolean) => {
    const [W, H] = isUpright ? [1, 1.74] : [1.95, 1.12];
    const PITCH = W + 0.2;
    const spot = isUpright ? { x: 0, y: 1.24, w: W * 0.9, h: 0.79 } : { x: -W * 0.24 * way, y: H / 2, w: W * 0.44, h: H * 0.86 };
    const paperBox = isUpright ? { x: 0, y: 0.43, w: W * 0.9, h: 0.72 } : { x: W * 0.235 * way, y: H * 0.5, w: W * 0.45, h: H * 0.86 };
    const stand = new Group();
    const scroll = new Mesh(new PlaneGeometry(W + 0.9, H, 160, 1).translate(0, H / 2, 0), bare);
    scroll.frustumCulled = false;
    scroll.receiveShadow = scroll.castShadow = true;
    scroll.customDepthMaterial = depthOf(null);
    stand.add(scroll);
    const rollers = [-1, 1].map((e) => {
      const roller = new Group();
      const own = new Many();
      own.add(kit.ROUND, kit.teak, v(0, -0.09, 0), undefined, v(0.03, H + 0.2, 0.03));
      for (const y of [-0.035, H + 0.008]) own.add(kit.ROUND, kit.gold, v(0, y, 0), undefined, v(0.058, 0.026, 0.058));
      for (const y of [-0.06, H + 0.034]) own.add(kit.ROUND, kit.teak, v(0, y, 0), undefined, v(0.045, 0.026, 0.045));
      own.add(KNOB, kit.gold, v(0, H + 0.13, 0), undefined, v(0.034, 0.05, 0.034));
      // Pegs, so that one sees it turn.
      for (const i of range(4)) own.add(KNOB, kit.gold, v(Math.cos(i * 1.571) * 0.055, H + 0.05, Math.sin(i * 1.571) * 0.055), undefined, 0.012);
      own.into(roller);
      stand.add(roller);
      return { e, roller };
    });
    {
      const wood = new Timber();
      wood.box(kit.teak, W + 0.5, 0.1, 0.24, 0, -0.08, -0.06);
      wood.box(kit.gold, W + 0.505, 0.014, 0.245, 0, -0.034, -0.06);
      for (const e of [-1, 1]) wood.box(kit.teak, 0.2, 0.05, 0.44, e * (W / 2 + 0.1), -0.11, -0.06);
      wood.into(stand);
      const vines = carving(kit, "frieze", Math.min(1.2, W) * 0.94, 0.075);
      vines.position.set(0, -0.083, 0.064);
      stand.add(vines);
    }
    shadowed(stand);
    // Behind it the carved wall of a house.
    const wall = new Group();
    {
      const wood = new Timber();
      wood.box(kit.dark, 9, 5, 0.05, 0, 1.6, -0.1);
      for (const i of range(9)) {
        const panel = new Mesh(new PlaneGeometry(0.62, 1.3), kit.open.door.solid);
        panel.position.set((i - 4) * 0.8, 1, -0.05);
        wall.add(panel);
        wood.box(kit.teak, 0.13, 4, 0.1, (i - 4.5) * 0.8, 1.4, -0.04);
        wood.box(kit.teak, 0.7, 0.62, 0.03, (i - 4) * 0.8, 1.99, -0.06);
      }
      for (const y of [0.3, 1.67, 2.32]) wood.box(kit.teak, 8, 0.08, 0.12, 0, y, -0.03);
      wood.into(wall);
      for (const i of range(5)) {
        const vines = carving(kit, "frieze", 1.5, 0.3);
        vines.position.set((i - 2) * 1.55, 2.0, -0.02);
        wall.add(vines);
      }
    }
    wall.position.set(0, -0.13, -1.15);
    stand.add(wall);
    const lamps = [-1, 1].flatMap((e) => [[W / 2 + 0.36, 0.1], [W / 2 + 0.55, -0.25]].map(([x = 0, z = 0]) => ({ x: e * x, z })));
    const own = new Many();
    for (const { x, z } of lamps) own.add(LAMP, kit.brass, v(x, -0.13, z), undefined, 1.5);
    own.into(stand);
    stand.add(flames(stage, lamps.map(({ x, z }) => ({ x, y: 0.05, z, size: 0.1 })), { value: 0.75 }));
    const slides = new Group();
    stand.add(slides);
    return { isUpright, W, H, PITCH, spot, paperBox, stand, rollers, slides, made: new Map<number, Place>() };
  };
  let desk = layOut(window.innerWidth <= window.innerHeight);
  scene.add(desk.stand);
  const names = (index: number) => (index === last ? "seat" : (ORDER[last - 1 > ORDER.length ? (index - 1) % ORDER.length : Math.round(((index - 1) / Math.max(1, last - 2)) * (ORDER.length - 1))] ?? ORDER[0]));
  const standsOn = (index: number): Place => {
    const known = desk.made.get(index);
    if (known) return known;
    const { W, H, PITCH, spot, paperBox, slides } = desk;
    const group = new Group();
    group.position.x = way * index * PITCH;
    const near: Mesh[] = [];
    if (!index) {
      const cover = sheetOf(W * 0.96, H * 0.93, coverOf(desk.isUpright), 0.004);
      cover.position.y = H / 2;
      group.add(cover);
      for (const e of [-1, 1]) for (const k of range(2)) {
        const size = desk.isUpright ? 0.3 : 0.4;
        const leaf = sheetOf(size, size, goldLeaf, 0.02 + k * 0.012);
        leaf.position.set(e * (W * 0.48 - size * 0.34), desk.isUpright ? H * 0.145 : H * 0.24, leaf.position.z);
        group.add(leaf);
      }
    } else {
      const name = names(index);
      const print = prints.get(name) ?? printOf(painted(tones, name));
      prints.set(name, print);
      for (const [part, z] of [[0, 0.003], [1, 0.022], [2, 0.046], [3, 0.07]] as const) {
        const layer = sheetOf(spot.w, spot.h, print, z, part);
        layer.position.set(spot.x, spot.y, z);
        group.add(layer);
        near.push(layer);
      }
      const edge = sheetOf(spot.w + 0.04, spot.h + 0.04, frame_, 0.088);
      edge.position.set(spot.x, spot.y, 0.088);
      group.add(edge);
      if (!desk.isUpright || index) {
        const line = sheetOf(paperBox.w + 0.03, 0.006, { look: lineLook, shade: lineShade }, 0.004);
        line.position.set(paperBox.x, desk.isUpright ? 0.065 : 0.05, 0.004);
        group.add(line);
      }
    }
    slides.add(group);
    const own = { group, near };
    desk.made.set(index, own);
    return own;
  };
  const lineLook = onScroll(kit.std(null, { color: new Color(tones.gold), side: DoubleSide }), bend);
  const lineShade = depthOf(null);
  const current = () => pages.filter((one) => one.hasAttribute("data-turned")).length;
  let target = current();
  new MutationObserver(() => {
    target = current();
  }).observe(host, { subtree: true, attributes: true, attributeFilter: ["data-turned"] });
  let at = target;
  for (const index of [target, target + 1]) if (index <= last) standsOn(index);

  const view = emptyView();
  const source = v(0, 0, 0);
  let [known, wantsWords] = ["", true];
  const greeting = host.querySelector(".book-greeting");
  const buttons = host.querySelector(".steps-nav");
  const frame = ({ t, step, began, pointer, aspect }: Now): Shown => {
    const isUpright = aspect <= 1;
    if (isUpright !== desk.isUpright) {
      scene.remove(desk.stand);
      desk = layOut(isUpright);
      scene.add(desk.stand);
      known = "";
    }
    const gap = target - at;
    at += Math.sign(gap) * Math.min(Math.abs(gap), step * 0.6 * Math.max(1, Math.abs(gap) * 1.25));
    const isMoving = gap !== 0;
    const { W, H, PITCH, rollers, slides, paperBox } = desk;
    const index = Math.floor(at);
    const turned = index + smooth(0, 1, at - index);
    const run = way * turned * PITCH;
    slides.position.x = -run;
    aged.repeat.set((W + 0.9) / 0.87, 1);
    aged.offset.x = (run / 0.87) % 1;
    // What has been read is on one roller, and what is to come on the other.
    const read = last ? turned / last : 0;
    const [first, second] = [0.05 + read * 0.032, 0.05 + (1 - read) * 0.032];
    bend.rolls.value.set(way > 0 ? first : second, way > 0 ? second : first);
    bend.half.value = W / 2 + 0.06;
    for (const { e, roller } of rollers) {
      const r = e < 0 ? bend.rolls.value.x : bend.rolls.value.y;
      roller.position.set(e * bend.half.value, 0, -r);
      roller.rotation.y = -run / r;
    }
    for (const [own, { group, near }] of desk.made) {
      group.visible = Math.abs(own - turned) < 1.35;
      // The layers rise as the place arrives, as if it breathed in.
      const here = 1 - Math.min(1, Math.abs(own - turned) * 1.6);
      near.forEach((layer, i) => {
        if (!i) return;
        layer.position.z = 0.003 + i * (0.008 + 0.015 * here);
        layer.position.x = desk.spot.x + (i === 3 ? Math.sin(t * 0.6) * 0.003 : 0);
      });
    }
    const edges = { top: (greeting ? boxOf(stage.canvas, greeting, { left: 0, right: 1, top: 0, bottom: 0.06 }).bottom : 0.03) + 0.035, bottom: boxOf(stage.canvas, buttons, { left: 0, right: 1, top: 0.91, bottom: 1 }).top - 0.035 };
    const box: Box = { left: isUpright ? 0.03 : 0.05, right: isUpright ? 0.97 : 0.95, ...edges };
    viewOf(upright(W + 0.14, H), box, aspect, 0.03 + pointer.y * 0.06, pointer.x * 0.2 + Math.sin(t * 0.3) * 0.02, view);
    between(view, view, 0, camera);
    const back = Math.sin((at - index) * Math.PI) ** 2;
    camera.position.z += back * 0.5 + (1 - smooth(0, 1.6, began)) * 0.8;
    camera.position.x += way * back * 0.1;

    const size = `${stage.size.w}x${stage.size.h}`;
    if (known !== size && words) {
      known = size;
      const still = viewOf(upright(W + 0.14, H), box, aspect, 0.03, 0, emptyView());
      place(words, "cover", wordsOn(upright(W * 0.68, H * 0.68, H * 0.16, 0), still, stage.size));
      place(words, "page", wordsOn(upright(paperBox.w, paperBox.h, paperBox.y - paperBox.h / 2, 0.004).map((p) => p.setX(p.x + paperBox.x)), still, stage.size));
    }
    if (!isMoving) for (const near of [target, target + 1, target - 1]) if (near >= 0 && near <= last && !desk.made.has(near)) {
      void stage.warm(standsOn(near).group);
      break;
    }
    if (isMoving) for (const near of [index, index + 1]) if (near >= 0 && near <= last) standsOn(near);
    sun.target.position.set(0, H * 0.5, 0);
    sun.target.updateMatrixWorld();
    sun.position.set(-1.5 * way + pointer.x, H * 0.5 + 1.9, 2.6);
    const shows = Math.abs(gap) < 0.1;
    if (shows !== wantsWords) main.toggleAttribute("data-turning", !shows);
    wantsWords = shows;
    source.set(-1, H + 0.6, -0.6);
    return { source, rays: 0.04 };
  };
  return stage.run(frame, () => window.scrollY > host.offsetTop + host.offsetHeight);
}
const KNOB = new SphereGeometry(1, 14, 10);

// ---- The folded card: a joglo that puts itself together.
async function fold(site: Site): Promise<Stop> {
  const { stage, kit, page: { host, main } } = site;
  const { scene, camera, sun, all, time } = stage;
  const { tones } = kit;
  surroundings(stage, ["#f0c48c", "#fbe7c6"], ["#ffffff", "#ffe0a8", "#cfe0a8"]);
  const ground = table(stage, kit, 1.5, -0.03);
  (ground.material as MeshStandardMaterial).color.set("#c98a5a");
  const [W, H] = [1.24, 1.62];

  // The card itself: it falls back and is the floor.
  const card = new Group();
  scene.add(card);
  {
    const wood = new Timber();
    wood.box(kit.teak, W, H, 0.03, 0, H / 2, -0.015);
    for (const e of [-1, 1]) {
      wood.box(kit.gold, 0.02, H, 0.034, (e * (W - 0.02)) / 2, H / 2, -0.014);
      wood.box(kit.gold, W, 0.02, 0.034, 0, H / 2 + (e * (H - 0.02)) / 2, -0.014);
    }
    wood.into(card);
    const cloth = new Mesh(new PlaneGeometry(W - 0.1, H - 0.1), kit.printed(tones.cloth, 5));
    cloth.position.set(0, H / 2, 0.0015);
    card.add(cloth);
  }
  const ornaments = new Group();
  card.add(ornaments);
  {
    const plain = new Mesh(new PlaneGeometry(W - 0.24, 0.56), kit.std(null, { color: new Color(tones.cloth), roughness: 0.9 }));
    plain.position.set(0, H - 0.4, 0.004);
    ornaments.add(plain);
    const wood = new Timber();
    for (const e of [-1, 1]) {
      wood.box(kit.gold, W - 0.22, 0.01, 0.012, 0, H - 0.4 + e * 0.285, 0.004);
      wood.box(kit.gold, 0.01, 0.58, 0.012, (e * (W - 0.23)) / 2, H - 0.4, 0.004);
    }
    wood.into(ornaments);
    const map = puppets({ fill: "#f6cf78", second: "#e3a748" });
    const look = kit.std(map, { alphaTest: 0.5, alphaToCoverage: true, roughness: 0.38, metalness: 0.5 });
    for (const [x, size, lean] of [[-0.3, 0.5, 0.16], [0.3, 0.5, -0.16], [0, 0.78, 0]] as const) for (const i of range(3)) {
      const shape = new PlaneGeometry(size, size).translate(0, size / 2, 0);
      const uv = shape.getAttribute("uv");
      for (const k of range(4)) uv.setXY(k, uv.getX(k) / 4, uv.getY(k) / 2);
      const one = new Mesh(shape, look);
      one.position.set(x, 0.1, (x ? 0.006 : 0.02) + i * 0.005);
      one.rotation.z = lean;
      ornaments.add(one);
    }
  }
  shadowed(card);

  // All the pieces, and how each comes to its place: from where, when, and with how much of a turn.
  type Piece = { object: Object3D; at: [number, number, number]; from: [number, number, number]; when: number; long: number; spin: [number, number, number] };
  const house = new Group();
  const MIDDLE = -H / 2;
  house.position.z = MIDDLE;
  scene.add(house);
  const pieces: Piece[] = [];
  const piece = (object: Object3D, at: Piece["at"], from: Piece["from"], when: number, { long = 0.55, spin = [0, 0, 0] }: Partial<Pick<Piece, "long" | "spin">> = {}) => {
    shadowed(object);
    house.add(object);
    pieces.push({ object, at, from, when, long, spin });
    return object;
  };
  const block = (w: number, h: number, d: number, look: Material = kit.teak) => new Mesh(new BoxGeometry(w, h, d), look);
  const [INNER, OUTER, LOW, HIGH] = [0.27, 0.54, 0.56, 0.78];
  const post = (h: number, r: number) => {
    const group = new Group();
    const many = new Many();
    many.add(kit.ROUND, kit.stone, v(0, 0, 0), undefined, v(r * 2.1, 0.035, r * 2.1));
    many.into(group);
    const wood = new Timber();
    wood.box(kit.teak, r * 2, h, r * 2, 0, h / 2, 0);
    for (const y of [0.06, h * 0.5, h - 0.05]) wood.box(kit.gold, r * 2.25, 0.014, r * 2.25, 0, y, 0);
    wood.into(group);
    return group;
  };
  for (const [i, [x, z]] of ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).entries()) piece(post(HIGH, 0.024), [x * INNER, 0, z * INNER], [x * 0.25, 1.3, z * 0.2], 1 + i * 0.11, { spin: [0, 1.6, 0] });
  // Beams go through each other at the corners.
  for (const e of [-1, 1]) {
    piece(block(INNER * 2 + 0.2, 0.05, 0.03), [0, HIGH - 0.07, e * INNER], [e * 1.5, 0, 0], 1.5 + (e + 1) * 0.06);
    piece(block(0.03, 0.05, INNER * 2 + 0.2), [e * INNER, HIGH - 0.02, 0], [0, 0, 1.5 * e], 1.68 + (e + 1) * 0.06);
  }
  // Tumpang sari: frames on frames that grow up into the roof.
  for (const i of range(4)) {
    const tier = new Group();
    const wood = new Timber();
    const r = INNER + 0.03 - i * 0.055;
    for (const e of [-1, 1]) {
      wood.box(i % 2 ? kit.gold : kit.teak, r * 2, 0.028, 0.035, 0, 0, e * r);
      wood.box(i % 2 ? kit.gold : kit.teak, 0.035, 0.028, r * 2, e * r, 0, 0);
    }
    wood.into(tier);
    piece(tier, [0, HIGH + 0.02 + i * 0.03, 0], [0, 1.1 + i * 0.1, 0], 1.9 + i * 0.12, { spin: [0, 0.8, 0] });
  }
  const around = [-1, -1 / 3, 1 / 3, 1].flatMap((x) => [-1, -1 / 3, 1 / 3, 1].filter((z) => Math.max(Math.abs(x), Math.abs(z)) === 1).map((z) => [x, z] as const)).filter(([x, z]) => z < 1 || Math.abs(x) === 1);
  around.forEach(([x, z], i) => piece(post(LOW, 0.015), [x * OUTER, 0, z * OUTER], [x * 0.9, 0.35, z * 0.6], 1.7 + i * 0.06, { spin: [z * 1.2, 0, -x * 1.2] }));
  for (const e of [-1, 1]) {
    piece(block(OUTER * 2 + 0.12, 0.035, 0.028), [0, LOW, e * OUTER], [0, 0.9, e * 0.5], 2.3 + (e + 1) * 0.05);
    piece(block(0.028, 0.035, OUTER * 2 + 0.12), [e * OUTER, LOW - 0.03, 0], [e * 0.9, 0.5, 0], 2.36 + (e + 1) * 0.05);
  }
  // The gebyok: the carved wall with the photo in its door.
  const photo = host.querySelector<HTMLImageElement>(".fold-back .framed-photo > img, .fold-back img");
  {
    const wall = new Group();
    const wood = new Timber();
    const [w, h] = [INNER * 2 - 0.04, 0.6];
    wood.box(kit.dark, w, h, 0.012, 0, h / 2, -0.012);
    for (const x of [-w / 2, -0.15, 0.15, w / 2]) wood.box(kit.teak, 0.022, h, 0.03, x, h / 2, 0);
    for (const y of [0.012, h]) wood.box(kit.teak, w + 0.02, 0.024, 0.034, 0, y, 0);
    for (const e of [-1, 1]) {
      const vines = new Mesh(new PlaneGeometry(0.1, h - 0.04), kit.open.door.solid);
      vines.position.set(e * 0.2, h / 2, 0.002);
      wall.add(vines);
      wood.box(kit.gold, 0.008, h * 0.74, 0.034, e * 0.135, h * 0.4, 0.002);
    }
    wood.box(kit.gold, 0.278, 0.008, 0.034, 0, 0.045, 0.002);
    wood.box(kit.gold, 0.278, 0.008, 0.034, 0, 0.475, 0.002);
    wood.into(wall);
    const over = carving(kit, "frieze", 0.28, 0.09);
    over.position.set(0, 0.535, 0.01);
    wall.add(over);
    const crest = carving(kit, "crest", w * 1.04, 0.17);
    crest.position.set(0, h + 0.09, 0.006);
    wall.add(crest);
    const print = new MeshBasicMaterial({ color: new Color(tones.red) });
    const picture = new Mesh(new PlaneGeometry(0.262, 0.42), print);
    picture.position.set(0, 0.26, 0.006);
    wall.add(picture);
    if (photo) stage.photo(photo.currentSrc || photo.src, print, 0.262 / 0.42);
    piece(wall, [0, 0, -INNER + 0.02], [0, 0.02, -1.1], 2.5, { long: 0.7, spin: [-1.2, 0, 0] });
  }
  // The roof: four wide slopes, four steep ones, and the ridge that holds them.
  const [EAVES, NECK, TOP] = [LOW - 0.075, 0.33, HIGH + 0.46];
  const [BRIM, RIDGE, KNEE] = [0.74, 0.19, HIGH + 0.06];
  for (const i of range(4)) {
    const turn = turnY((i * Math.PI) / 2);
    const isSide = i % 2;
    const [down, neck] = [BRIM, NECK];
    const low = new Group();
    low.add(new Mesh(slope([[-down, EAVES, down], [down, EAVES, down], [neck, KNEE, neck], [-neck, KNEE, neck]], new BufferGeometry()), kit.shingles));
    const trim = block(down * 2, 0.018, 0.016, kit.gold);
    trim.position.set(0, EAVES, down);
    low.add(trim);
    const lowHolder = new Group();
    lowHolder.quaternion.copy(turn);
    lowHolder.add(shadowed(low));
    house.add(lowHolder);
    pieces.push({ object: low, at: [0, 0, 0], from: [0, 0.55, 0.9], when: 2.9 + i * 0.1, long: 0.6, spin: [0.5, 0, 0] });
    const [far, half] = isSide ? [RIDGE, 0.012] : [0.012, RIDGE];
    const high = new Group();
    high.add(new Mesh(slope([[-neck, KNEE, neck], [neck, KNEE, neck], [half, TOP, far], [-half, TOP, far]], new BufferGeometry()), kit.shingles));
    const highHolder = new Group();
    highHolder.quaternion.copy(turn);
    highHolder.add(shadowed(high));
    house.add(highHolder);
    pieces.push({ object: high, at: [0, 0, 0], from: [0, 0.9, 0.5], when: 3.3 + i * 0.09, long: 0.6, spin: [0.4, 0, 0] });
  }
  {
    const ridge = new Group();
    const wood = new Timber();
    wood.box(kit.gold, RIDGE * 2 + 0.05, 0.03, 0.035, 0, 0, 0);
    wood.into(ridge);
    const many = new Many();
    for (const e of [-1, 1]) many.add(HORN, kit.gold, v(e * (RIDGE + 0.02), 0.03, 0), new Quaternion().setFromAxisAngle(v(0, 0, 1), -e * 0.45));
    many.add(KNOB, kit.gold, v(0, 0.045, 0), undefined, v(0.03, 0.042, 0.03));
    many.add(HORN, kit.gold, v(0, 0.1, 0));
    many.into(ridge);
    piece(ridge, [0, TOP + 0.008, 0], [0, 1.1, 0], 3.85, { long: 0.45 });
  }
  // What makes it a feast: lamps, jasmine and umbrellas.
  const feast = new Group();
  scene.add(feast);
  const lit = { value: 0 };
  const many = new Many();
  const SPOTS = [[-0.4, 0.46], [0.4, 0.46], [-0.17, 0.5], [0.17, 0.5]] as const;
  for (const [x, z] of SPOTS) many.add(LAMP, kit.brass, v(x, 0, MIDDLE + z + 0.16), undefined, 0.8);
  for (const e of [-1, 1]) {
    many.add(kit.ROUND, kit.gold, v(e * 0.56, 0, MIDDLE + 0.74), undefined, v(0.006, 0.62, 0.006));
    for (const [y, r] of [[0.44, 0.12], [0.54, 0.085], [0.62, 0.05]] as const) {
      many.add(SHADE, kit.printed(tones.red, 3), v(e * 0.56, y, MIDDLE + 0.74), undefined, v(r, r * 0.55, r));
      many.add(RING, kit.gold, v(e * 0.56, y, MIDDLE + 0.74), LYING, r);
    }
  }
  many.into(feast);
  const jasmine = new Garland();
  for (const i of range(4)) jasmine.swag(v(-OUTER + i * 0.27, LOW - 0.02, MIDDLE + OUTER + 0.03), v(-OUTER + (i + 1) * 0.27, LOW - 0.02, MIDDLE + OUTER + 0.03), 0.06, 0.5);
  for (const i of range(5)) jasmine.strand(-OUTER + i * 0.27, LOW - 0.02, MIDDLE + OUTER + 0.03, 0.14, 0.5);
  jasmine.into(feast, time);
  feast.add(flames(stage, [...SPOTS.map(([x, z]) => ({ x, y: 0.095, z: MIDDLE + z + 0.16, size: 0.05 })), { x: 0, y: 0.7, z: MIDDLE, size: 0.1 }], lit));
  const warmth = new Mesh(new CircleGeometry(0.62, 32), new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { lit }, vertexShader: "varying vec2 p; void main() { p = position.xy / .62; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform float lit; varying vec2 p; void main() { float k = max(0., 1. - length(p)); gl_FragColor = vec4(1., .62, .25, k * k * .55 * lit); }" }));
  warmth.rotation.x = -Math.PI / 2;
  warmth.position.set(0, 0.008, MIDDLE);
  feast.add(warmth);

  const opened = openedOn(host);
  host.dataset.opensIn = "4700";
  const inside = host.querySelector<HTMLElement>("#inside");
  const [closed, wide] = [emptyView(), emptyView()];
  const shut = upright(W, H);
  const standing = [v(-0.66, 0, MIDDLE + 0.8), v(0.66, 0, MIDDLE + 0.8), v(-BRIM, EAVES, MIDDLE + BRIM), v(BRIM, EAVES, MIDDLE + BRIM), v(0, TOP + 0.2, MIDDLE)];
  const source = v(0, 0, 0);
  let [shownAt, known] = [0, ""];
  const words = host.querySelector<HTMLElement>(".fold-front");
  const greeting = host.querySelector(":scope > div:not(.fold, .popup-holder)");
  const SHUT: Box = { left: 0.06, right: 0.94, top: 0.13, bottom: 0.8 };
  const frame = ({ t, pointer, aspect }: Now): Shown => {
    const s = opened(t);
    if (inside && !inside.inert) shownAt ||= t;
    const under = Math.max(0.11, boxOf(stage.canvas, greeting, { left: 0, right: 1, top: 0, bottom: 0.08 }).bottom + 0.025);
    if (!shownAt) SHUT.top = under + 0.02;
    viewOf(shut, SHUT, aspect, 0.06 + pointer.y * 0.1, pointer.x * 0.24, closed);
    const up = shownAt ? smooth(0, 1.1, t - shownAt) : 0;
    viewOf(standing, mixBox({ left: 0.05, right: 0.95, top: under + 0.06, bottom: 0.84 }, { left: 0.03, right: 0.97, top: under, bottom: aspect > 1 ? 0.62 : 0.51 }, up), aspect, 0.17 - pointer.y * 0.12, pointer.x * 0.6 + Math.sin(t * 0.28) * 0.2 * smooth(4, 7, s) + 0.32 * (1 - smooth(1, 4.4, s)), wide);
    between(closed, wide, smooth(0.3, 2, s), camera);
    const size = `${stage.size.w}x${stage.size.h}`;
    if (words && known !== size) {
      known = size;
      place(words, "words", wordsOn(shut, viewOf(shut, SHUT, aspect, 0.06, 0, emptyView()), stage.size));
    }
    const fallen = between01(0.15, 1.05, s);
    card.rotation.x = -(fallen >= 1 ? 1 : fallen ** 2) * (Math.PI / 2);
    card.position.y = Math.sin(between01(1.05, 1.3, s) * Math.PI) * 0.02;
    // The puppets on its front sink into it, so that the floor is even.
    ornaments.scale.z = Math.max(0.02, 1 - smooth(0.4, 1, s));
    ornaments.visible = s < 1;
    house.visible = s > 0.9;
    for (const { object, at, from, when, long, spin } of pieces) {
      const k = between01(when, when + long, s);
      object.visible = k > 0;
      // It comes fast, and the last bit is a knock.
      const left = 1 - gently(k);
      const knock = Math.sin(between01(when + long, when + long + 0.16, s) * Math.PI) * 0.006;
      object.position.set(at[0] + from[0] * left, at[1] + from[1] * left - knock, at[2] + from[2] * left);
      object.rotation.set(spin[0] * left, spin[1] * left, spin[2] * left);
    }
    const party = smooth(4, 4.9, s);
    feast.visible = party > 0;
    feast.scale.y = Math.max(0.01, gently(between01(3.9, 4.7, s)));
    lit.value = party * (0.95 + Math.sin(t * 9) * 0.04);
    const evening = smooth(3.6, 5.6, s);
    sun.position.set(-1.7 + evening * 0.6, 2.6 - evening * 0.5, 2.2);
    sun.target.position.set(0, 0.4, MIDDLE * 0.6);
    sun.target.updateMatrixWorld();
    sun.color.set("#fff0d8").lerp(new Color("#ffb070"), evening);
    sun.intensity = 2.6 - evening * 0.5;
    all.intensity = 1.35 - evening * 0.25;
    main.toggleAttribute("data-risen", s > 2.4);
    source.set(-1.2, 2, MIDDLE - 1);
    return { source, rays: 0.04 + evening * 0.05 };
  };
  return stage.run(frame, () => window.scrollY > stage.size.h * 0.98);
}
const HORN = new ConeGeometry(0.014, 0.09, 8);
const SHADE = new ConeGeometry(1, 1, 20, 1, true).translate(0, 0.5, 0);
const RING = new TorusGeometry(1, 0.05, 6, 24);

// ---- The sheet: batik, drawn with wax and dyed. One unit is a hundred pixels of the page.
async function sheet(site: Site): Promise<Stop> {
  const { stage, kit, page: { host, main } } = site;
  const { scene, camera, sun, all, time, renderer } = stage;
  const { tones } = kit;
  const PX = 1 / 100;
  const card = host.querySelector<HTMLElement>(".sheet");
  const drawing = host.querySelector<HTMLElement>(".sheet .scene");
  if (!card) throw new Error("no sheet");
  camera.far = 90;
  renderer.shadowMap.enabled = false;
  sun.color.set("#fff0d4");
  sun.intensity = 2;
  all.color.set("#fff4e0");
  all.groundColor.set("#a88a60");
  all.intensity = 1.6;

  // A yard in the morning, where the cloths of the whole village dry.
  const sky = new Mesh(new PlaneGeometry(90, 70), new MeshBasicMaterial({ fog: false, map: paint(512, 1024, (c) => {
    const wash = c.createLinearGradient(0, 0, 0, 1024);
    wash.addColorStop(0, "#9fc4c6");
    wash.addColorStop(0.55, "#f4e2bb");
    wash.addColorStop(1, "#e9b985");
    c.fillStyle = wash;
    c.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 260; i++) {
      const [x, y, r] = [random() * 512, random() * 1024, 8 + random() * 26];
      c.fillStyle = `hsla(${70 + random() * 50},35%,${38 + random() * 25}%,.13)`;
      c.beginPath();
      c.ellipse(x, y, r * 0.55, r * 0.5, 0, 0, 7);
      c.fill();
    }
  }) }));
  sky.position.z = -34;
  scene.add(sky);
  const S = 6.2;
  const cloths = [[tones.cloth, 3], ["#5b2a12", 4], ["#1d2f5c", 3], [tones.red, 4], ["#e8d9b4", 3]].map(([ground, size], i) => kit.inWind(kit.printed(String(ground), Number(size), i === 4 ? "#7a3d1c" : "#e2b766"), "float low = clamp(-position.y, 0., 1.); transformed.z += sin(uTime * 1.1 + w.x * 1.7 + w.y) * .16 * low + sin(uTime * .6 + w.x * .8) * .1 * low; transformed.x += sin(uTime * .9 + w.x) * .05 * low;"));
  const bamboo = kit.std(null, { color: 0xc9a25a, roughness: 0.6 });
  const hanging = new PlaneGeometry(1, 1, 12, 8).translate(0, -0.5, 0);
  {
    const uv = hanging.getAttribute("uv");
    for (const i of range(uv.count)) uv.setXY(i, uv.getX(i) * 0.9, uv.getY(i) * 1.5);
  }
  const storeys = range(5).map((n) => {
    const [many, group] = [new Many(), new Group()];
    for (const [row, z] of [[0, -3.1], [1, -5.6]] as const) {
      const y = row * 2.6;
      const turned = new Quaternion().setFromAxisAngle(v(0, 0, 1), Math.PI / 2);
      many.add(kit.ROUND, bamboo, v(13, y, z), turned, v(0.07, 26, 0.07));
      for (const i of range(9)) {
        const x = (i - 4) * 2.75 + row * 1.2;
        many.add(kit.ROUND, bamboo, v(x + 1.37, -S + y, z - 0.1), undefined, v(0.075, S + 0.1, 0.075));
        if ((i * 3 + n + row) % 7 === 5) continue;
        many.add(hanging, cloths[(i * 2 + n * 3 + row) % cloths.length] ?? kit.dark, v(x, y + 0.05, z + 0.08), undefined, v(2.3, 3.5 + ((i + n) % 3) * 0.5, 1));
      }
    }
    many.into(group);
    scene.add(group);
    return group;
  });
  const yard = new Mesh(new PlaneGeometry(60, 30), kit.std(null, { color: 0xb98355, roughness: 1 }));
  yard.rotation.x = -Math.PI / 2;
  scene.add(yard);

  // The cloth. Below the canting it is white with a thin line of pencil; the wax follows, and then one dye after the other.
  const patterns = wax();
  const looks = {
    kawung: { value: patterns[0] }, parang: { value: patterns[1] }, ceplok: { value: patterns[2] }, t: time,
    size: { value: new Vector2(3, 10) }, front: { value: 0 }, head: { value: 2 }, rim: { value: 0.3 },
    ground: { value: new Color(tones.cloth) }, soga: { value: new Color("#8a4a1e") }, pale: { value: new Color("#f3e3bd") }, gold: { value: new Color(tones.gold) }, leather: { value: puppets({ fill: "#fff", second: "#fff" }) },
  };
  const cloth = new Mesh(new PlaneGeometry(1, 1, 24, 60), new ShaderMaterial({
    side: DoubleSide, uniforms: looks,
    vertexShader: "uniform vec2 size; uniform float t; varying vec2 p; varying float shade; void main() { p = vec2(uv.x * size.x, (1. - uv.y) * size.y); vec3 at = position; float a = at.x * 9. + t * .5; float soft = .012 + .01 * uv.y; at.z += sin(a) * soft; shade = 1. + cos(a) * .035; gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.); }",
    fragmentShader: `uniform sampler2D kawung, parang, ceplok, leather; uniform vec2 size; uniform float front, head, rim, t; uniform vec3 ground, soga, pale, gold; varying vec2 p; varying float shade;
      float hash(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
      float soft(vec2 c) { vec2 i = floor(c); vec2 f = fract(c); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
      void main() {
        float below = p.y - head; float band = below < 0. ? 0. : 1. + mod(floor(below / 7.), 2.);
        float cell = band < .5 ? .95 : .62; vec2 uv = vec2(p.x - size.x * .5, -p.y) / cell;
        vec3 k = texture2D(kawung, uv).rgb; vec3 b = texture2D(parang, uv).rgb; vec3 f = texture2D(ceplok, uv).rgb;
        vec3 ink = band < .5 ? f : band < 1.5 ? k : b;
        // Triangles at the foot, as on every cloth that is worn.
        float foot = size.y - p.y; float tooth = abs(fract(p.x / .34) - .5) * 2.; float teeth = step(foot, .62) * step(foot * 1.7, 1. - tooth);
        float side = min(p.x, size.x - p.x); float field = smoothstep(rim, rim + .02, side) * step(0., below) * step(.66, foot);
        float line = max(ink.r, max(smoothstep(.02, .012, abs(side - rim)) * step(0., below), max(smoothstep(.022, .014, abs(below)), smoothstep(.02, .012, abs(side - .05)))));
        float own = soft(p * 3.1) * .55 + soft(p * 9.) * .18 + .12 * sin(p.x * 2.3); float done = front - p.y - own;
        float drawn = smoothstep(0., .06, done); float first = smoothstep(.55, 1.1, done); float second = smoothstep(1.15, 1.8, done);
        float crackle = smoothstep(.985, 1., 1. - abs(sin(p.x * 31. + sin(p.y * 17.) * 2.)) * .02 - hash(floor(p * 60.)) * .02);
        vec3 mori = vec3(.9, .81, .63) * (.985 + .015 * sin(p.x * 400.) * sin(p.y * 400.));
        vec3 dyed = mix(mix(mori, ground, first), mix(mori, mix(mix(pale, soga, .25), soga, second), first), ink.g); dyed = mix(dyed, mix(mori, mix(pale, gold, second), first), ink.b); dyed = mix(dyed, mix(ground, gold, .85), teeth * first);
        vec3 c = mix(mori, dyed, 1.); c = mix(c, vec3(.55, .5, .45), line * .22 * (1. - drawn));
        c = mix(c, mix(vec3(.62, .3, .06), pale, second), line * drawn); c += vec3(1., .55, .15) * line * smoothstep(.0, .05, done) * smoothstep(.3, .08, done) * .7;
        c = mix(c, ground * .5, crackle * second * .25 * (1. - field));
        // Where the words stand it is quiet.
        vec3 calm = mix(vec3(.95, .835, .63), vec3(.8, .62, .36), line * drawn * .16); c = mix(c, calm, field * smoothstep(-.9, .2, done + .5));
        c = mix(c, mori, field * (1. - smoothstep(-.9, .2, done + .5)));
        // The names of the card stand on the darkest part of it.
        vec2 q = (p - vec2(size.x * .5, head * .48)) / vec2(min(size.x * .41, 3.2), head * .45); float plate = smoothstep(1.02, .98, pow(pow(abs(q.x), 3.) + pow(abs(q.y), 3.), 1. / 3.)); float ring = smoothstep(.035, .015, abs(pow(pow(abs(q.x), 3.) + pow(abs(q.y), 3.), 1. / 3.) - .96));
        c = mix(c, mix(mix(mori, ground * .8, first), gold, ring * drawn), plate * smoothstep(-.1, .4, done + .4));
        // The tree of life under the names.
        vec2 g = (p - vec2(size.x * .5, head * .9)) / (head * .52); g.y = -g.y; float tree = texture2D(leather, (clamp(vec2(g.x + .5, g.y), .01, .99)) / vec2(4., 2.)).a * step(abs(g.x), .5) * step(0., g.y) * step(g.y, 1.); c = mix(c, mix(vec3(.62, .3, .06), gold, first), tree * drawn);
        gl_FragColor = vec4(c * shade, 1.); }`,
  }));
  cloth.frustumCulled = false;
  const rack = new Group();
  scene.add(cloth, rack);

  // The canting: a small copper kettle with a spout, on a handle of bamboo.
  const tool = new Group();
  {
    const many = new Many();
    const lean = new Quaternion().setFromAxisAngle(v(0, 0, 1), -0.95);
    many.add(kit.ROUND, bamboo, v(0.2, 0.2, 0.06), lean, v(0.045, 1.05, 0.045));
    many.add(kit.ROUND, kit.teak, v(0.98, 0.76, 0.06), lean, v(0.052, 0.12, 0.052));
    many.add(KNOB, kit.copper, v(0.14, 0.17, 0.06), undefined, v(0.13, 0.095, 0.11));
    many.add(RING, kit.brass, v(0.14, 0.235, 0.06), LYING, 0.08);
    many.add(HORN, kit.copper, v(0.035, 0.075, 0.03), new Quaternion().setFromAxisAngle(v(0, 0, 1), 2.55), v(1.7, 1.9, 1.7));
    many.into(tool);
    const drop = new Mesh(new SphereGeometry(0.022, 10, 8), new MeshBasicMaterial({ color: new Color(3, 1.5, 0.35) }));
    tool.add(drop);
  }
  scene.add(tool);
  // At the end: the stove with the pan of wax.
  const stove = new Group();
  const coals = { value: 1 };
  {
    const clay = kit.std(null, { color: 0xa4532f, roughness: 0.95 });
    const pot = new Mesh(new LatheGeometry(([[0, 0], [0.5, 0], [0.46, 0.1], [0.3, 0.24], [0.36, 0.42], [0.56, 0.62], [0.58, 0.72], [0.5, 0.72], [0.34, 0.5], [0, 0.44]] as const).map(([r, y]) => new Vector2(r, y)), 28), clay);
    const pan = new Mesh(new SphereGeometry(0.58, 24, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), kit.std(null, { color: 0x2c2622, roughness: 0.5, metalness: 0.7, side: DoubleSide }));
    pan.position.y = 1.22;
    const melted = new Mesh(new CircleGeometry(0.5, 28), kit.std(null, { color: 0xb8742a, roughness: 0.12, metalness: 0.1, emissive: 0x6a3208, emissiveIntensity: 0.6 }));
    melted.rotation.x = -Math.PI / 2;
    melted.position.y = 0.94;
    stove.add(pot, pan, melted, flames(stage, range(9).map((i) => ({ x: Math.cos(i * 2.4) * 0.3, y: 0.66, z: 0.2 + Math.sin(i * 2.4) * 0.28, size: 0.16 })), coals));
    const many = new Many();
    for (const [x, tone] of [[-1.5, tones.cloth], [1.5, "#5b2a12"], [2.35, tones.red]] as const) {
      many.add(BOWL, clay, v(x, 0, 0.1), undefined, 1.15);
      many.add(new CircleGeometry(0.36, 24), kit.std(null, { color: new Color(tone), roughness: 0.1 }), v(x, 0.36, 0.1), LYING);
    }
    many.into(stove);
  }
  scene.add(stove);

  const page = { left: 0, width: 1, top: 0, height: 1, seen: 0, head: 2 };
  const measure = () => {
    const [own, around, spot] = [card.getBoundingClientRect(), host.getBoundingClientRect(), drawing?.getBoundingClientRect()];
    Object.assign(page, { left: own.left - around.left, width: own.width, top: own.top - around.top, height: own.height, head: (spot?.bottom ?? own.top + 220) - own.top, seen: stage.canvas.getBoundingClientRect().top - around.top });
  };
  const isBack = host.querySelector(".alert") !== null || window.location.hash !== "";
  const source = v(0, 0, 0);
  let [built, shown, front, side] = ["", "", 0, 1];
  const frame = ({ t, step, began, pointer }: Now): Shown => {
    const { w, h } = stage.size;
    measure();
    const scrolled = Math.max(0, page.seen);
    const distance = ((h * PX) / 2) / HALF_VIEW;
    // The ground is a little under the end of the page.
    const up = (y: number) => (page.top + page.height + 74 - y) * PX;
    const eye = up(scrolled + h / 2);
    camera.position.set(pointer.x * 0.3, Math.max(0.6, eye), distance);
    camera.position.y = eye;
    camera.rotation.set(0, 0, 0);
    const x = (page.left + page.width / 2 - w / 2) * PX;
    const [wide, tall] = [page.width * PX, page.height * PX];
    // Wax runs ahead of what the guest reads, and never goes back.
    const wanted = isBack ? tall + 4 : (scrolled + h * 0.98 - page.top) * PX * smooth(0.3, 3, began) + 0.5 * smooth(2, 4, began);
    front = Math.max(front, Math.min(tall + 3.5, front + Math.max(0, wanted - front) * Math.min(1, step * 3)));
    looks.front.value = front;
    looks.size.value.set(wide, tall);
    looks.head.value = page.head * PX;
    looks.rim.value = Math.min(0.55, Math.max(0.17, wide * 0.055));
    cloth.scale.set(wide, tall, 1);
    cloth.position.set(x, up(page.top + page.height / 2), 0);
    const seen = (isBack ? 1 : smooth(0.9, 2, began)).toFixed(3);
    if (seen !== shown) card.style.setProperty("--risen", seen);
    shown = seen;
    if (built !== `${Math.round(wide * 20)}`) {
      built = `${Math.round(wide * 20)}`;
      rack.clear();
      const many = new Many();
      const turned = new Quaternion().setFromAxisAngle(v(0, 0, 1), Math.PI / 2);
      many.add(kit.ROUND, kit.teak, v(wide / 2 + 0.3, 0, 0), turned, v(0.06, wide + 0.6, 0.06));
      for (const e of [-1, 1]) {
        many.add(KNOB, kit.gold, v(e * (wide / 2 + 0.34), 0, 0), undefined, v(0.1, 0.08, 0.08));
        many.add(kit.ROUND, kit.gold, v(e * (wide / 2 + 0.08) + 0.03, 0, 0), turned, v(0.07, 0.06, 0.07));
      }
      for (const i of range(Math.ceil(wide / 0.5))) many.add(RING, kit.gold, v((i - (Math.ceil(wide / 0.5) - 1) / 2) * 0.5, 0, 0), turnY(Math.PI / 2), v(0.085, 0.085, 0.3));
      many.into(rack);
      void stage.warm(rack);
    }
    rack.position.set(x, up(page.top) + 0.03, 0.02);
    // The hand goes along the edge where the line is wet: over the whole head of the cloth, and then beside the words.
    const inHead = front < looks.head.value + 0.2;
    if (Math.sin(t * 0.35) > 0.2) side = 1;
    const wet = front - 0.3;
    const reach = inHead ? Math.sin(t * 2.3) * wide * 0.38 : side * (wide / 2 - looks.rim.value * (0.5 + 0.35 * Math.sin(t * 3.1)));
    const small = w > 900 ? 1.15 : 0.85;
    tool.position.set(x + reach, up(page.top) - wet + Math.sin(t * 4.3) * 0.05, 0.08 + Math.abs(Math.sin(t * 2.1)) * 0.02);
    tool.scale.setScalar(small);
    tool.rotation.z = Math.sin(t * 2.3) * 0.08;
    tool.visible = wet < tall + 0.3;

    const lowest = Math.floor((camera.position.y - h * PX) / S);
    storeys.forEach((one, i) => {
      const floor = lowest + ((((i - lowest) % 5) + 5) % 5);
      one.visible = floor >= 0;
      one.position.y = (floor + 1) * S;
    });
    sky.position.y = camera.position.y * 0.9 + 4;
    stove.position.set(x, 0, 0.9);
    stove.scale.setScalar(w > 900 ? 0.72 : 0.5);
    stove.visible = camera.position.y < h * PX * 1.1;
    sun.target.position.set(0, camera.position.y, 0);
    sun.target.updateMatrixWorld();
    sun.position.set(-5 + pointer.x * 5, camera.position.y + 6, 8);
    main.toggleAttribute("data-risen", isBack || began > 2);
    source.set(-7, camera.position.y + 9, -10);
    return { source, rays: 0.07 };
  };
  return stage.run(frame);
}
const BOWL = new LatheGeometry(([[0, 0], [0.22, 0], [0.36, 0.14], [0.42, 0.36], [0.38, 0.37], [0.3, 0.16], [0, 0.06]] as const).map(([r, y]) => new Vector2(r, y)), 24);

const FORMATS = { envelope, fold, book, sheet };
const FILM = { glowsFrom: 1, glow: 0.26, exposure: 1.06, edge: 0.55 };
export async function start(page: PopUpPage): Promise<Stop> {
  const make = FORMATS[page.main.dataset.format as keyof typeof FORMATS];
  if (!make) throw new Error(page.main.dataset.format);
  const isPaper = make === book || make === sheet;
  const stage = makeStage(page, { ...FILM, ...(isPaper && { glow: 0.14, glowsFrom: 1.2, edge: 0.35 }) });
  return make({ stage, kit: await craft(stage, page.main), page });
}

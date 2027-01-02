import { BoxGeometry, type BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, type MeshStandardMaterial, type Object3D, PlaneGeometry, Quaternion, ShaderMaterial, Shape } from "three";
import { Many, turnY } from "../tours/bali-kit";
import { HALF_VIEW, paint, random, range, smooth, Timber, v } from "../tours/kit";
import { bladeShape, type Craft, craft, filled, JAR, openingOf, rimOf, ringShape, rosette, slab, STAR, thick, THICK_STAR, tonesOf, wallWith } from "../tours/mihrab-kit";
import { mirror } from "../tours/mirror";
import { type Scene, sceneShop } from "./mihrab-scenes";
import { boxOf, mixBox, openedOn, place, shadowed, surroundings } from "./paper";
import { between, type Box, emptyView, makeStage, PopUp, type PopUpPage, type Shown, type Stage, type Stop, viewOf, wordsOn } from "./stage";

/**
 * T-142: the Mihrab theme on paper, made of light. The envelope is a star of eight points: its tips turn open one after the other
 * around a pool, lines of gold run out over the table, and a palace comes up with its picture in the water. The book is a small
 * round house on the water that turns, with a place behind every arch. The folded card closes into a lantern of six sides that
 * throws its stars on the walls. The sheet hangs in a deep court: one goes down past storeys of arches until the water.
 */
type Site = { stage: Stage; kit: Craft; shop: ReturnType<typeof sceneShop>; page: PopUpPage };
type Now = Parameters<Parameters<Stage["run"]>[0]>[0];
const upright = (w: number, h: number, y = 0, z = 0) => [v(-w / 2, y + h, z), v(w / 2, y + h, z), v(-w / 2, y, z), v(w / 2, y, z)];
const LYING = new Quaternion().setFromAxisAngle(v(1, 0, 0), -Math.PI / 2);
/** A pattern that is measured in meters, for something small. */
const finer = <G extends BufferGeometry>(shape: G, by: number): G => {
  const uv = shape.getAttribute("uv");
  for (const i of range(uv.count)) uv.setXY(i, uv.getX(i) * by, uv.getY(i) * by);
  return shape;
};
const moonlit = ({ sun, all }: Stage, { tones }: Craft) => {
  sun.color.set(tones.dusk).lerp(new Color("#ffffff"), 0.72);
  sun.intensity = 1.5;
  all.color.set(tones.dusk).lerp(new Color("#ffffff"), 0.55);
  all.groundColor.set(tones.night);
  all.intensity = 1.1;
};
const nightOf = (kit: Craft, much = 0.5) => `#${new Color("#03050f").lerp(new Color(kit.tones.night), much).getHexString()}`;

// ---- The envelope.
async function envelope(site: Site): Promise<Stop> {
  const { stage, kit, shop, page: { host, main } } = site;
  const { scene, camera, sun, time, renderer, height } = stage;
  const { light } = kit;
  const room = nightOf(kit, 0.75);
  surroundings(stage, [nightOf(kit, 0.25), room], [kit.tones.glow, kit.tones.gold, kit.tones.tile, "#ffcf8a"]);
  scene.fog = null;
  moonlit(stage, kit);
  sun.position.set(-1.6, 3.2, 1.9);

  // The table: dark, until lines of light run out over it.
  const wave = { value: 0 };
  const table = new Mesh(new PlaneGeometry(26, 26), new ShaderMaterial({
    uniforms: { wave, t: time, warm: light.warm, ground: { value: new Color(room) }, map: { value: kit.lines } },
    vertexShader: "varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform float wave, t; uniform vec3 warm, ground; uniform sampler2D map; varying vec2 p; void main() { float r = length(p); float line = texture2D(map, p * vec2(1.1, .635)).r; float own = length(fract(p * 1.1) - .5) * .5; float on = smoothstep(r + own, r + own - .35, wave); float edge = on * smoothstep(wave - 1.1, wave - .1, r + own);
      vec3 c = ground * (.55 + .5 * exp(-r * .5)) + warm * line * on * (.34 / (1. + r * r * .16) + edge * .9) + warm * .1 * exp(-r * 1.1) * min(wave, 1.); gl_FragColor = vec4(mix(c, ground, smoothstep(4., 11., r)), 1.); }`,
  }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.02;
  scene.add(table);

  const R = 0.9;
  const inner = R * Math.cos(Math.PI / 8);
  const side = 2 * R * Math.sin(Math.PI / 8);
  const body = new Group();
  scene.add(body);
  const base = new Mesh(new CylinderGeometry(R, R, 0.016, 8).rotateY(Math.PI / 8), kit.gold);
  base.position.y = -0.01;
  body.add(base);
  const pool = mirror(renderer, { deep: { value: new Color(kit.tones.night).multiplyScalar(0.22) }, glow: light.warm, rough: { value: 0.22 }, t: time }, new CircleGeometry(R * 0.965, 8, Math.PI / 8), 0.6);
  body.add(pool.water);
  // Eight points, each on the next one as in a flower that somebody folded.
  const shape = new Shape();
  shape.moveTo(-side / 2, 0);
  shape.lineTo(0, inner * 1.015);
  shape.lineTo(side / 2, 0);
  shape.closePath();
  const rim = new Shape();
  for (const [i, [x, y]] of ([[-side / 2, 0], [0, inner * 1.015], [side / 2, 0], [side / 2 - 0.03, 0.018], [0, inner * 1.015 - 0.055], [-side / 2 + 0.03, 0.018]] as const).entries()) if (i) rim.lineTo(x, y); else rim.moveTo(x, y);
  rim.closePath();
  const cloth = finer(new ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: false }), 2.6);
  const cord = new ExtrudeGeometry(rim, { depth: 0.008, bevelEnabled: false });
  const flaps = range(8).map((i) => {
    const holder = new Group();
    holder.rotation.y = (i * Math.PI) / 4;
    const flap = new Group();
    for (const [form, look, y] of [[cloth, kit.drawn, 0.006], [cloth, kit.fine, 0.001], [cord, kit.gold, 0.007]] as const) {
      const sheet_ = new Mesh(form, look);
      sheet_.rotation.x = Math.PI / 2;
      sheet_.position.y = y;
      flap.add(sheet_);
    }
    flap.position.set(0, 0.012 + i * 0.0015, -inner);
    holder.add(shadowed(flap));
    body.add(holder);
    return flap;
  });
  const seal = new Group();
  for (const [size, look, y] of [[0.17, kit.gold, 0], [0.115, kit.inlay, 0.028], [0.06, kit.ember, 0.05]] as const) {
    const star = new Mesh(THICK_STAR, look);
    star.quaternion.copy(LYING);
    star.scale.set(size, size, 0.13);
    star.position.y = y;
    seal.add(star);
  }
  body.add(seal);

  const SCALE = 0.098;
  const pop = new PopUp(1);
  scene.add(pop.group);
  for (const { object, from } of shop.palace(SCALE).parts) pop.unfold(shadowed(object), from, SCALE);
  const lights = new Group();
  shop.halo(lights, [{ at: v(0, 0.2, 0.36), size: 3 }, { at: v(-0.36, 0.2, 0), size: 2 }, { at: v(0.36, 0.2, 0), size: 2 }, { at: v(0, 0.42, 0.2), size: 3.4 }], SCALE);
  scene.add(lights);
  // Small stars float on the pool, and lie on the table as somebody would strew them.
  const afloat = new Many();
  for (const i of range(16)) afloat.add(STAR, kit.ember, v(Math.cos(i * 0.3927 + 0.2) * 0.72, 0.004, Math.sin(i * 0.3927 + 0.2) * 0.72), LYING, 0.016 + (i % 3) * 0.005);
  for (const i of range(34)) {
    const [a, r] = [i * 2.4, 1.75 + (i % 11) * 0.3];
    afloat.add(THICK_STAR, i % 3 ? kit.gold : kit.ember, v(Math.cos(a) * r, -0.012, Math.sin(a) * r), LYING.clone().multiply(new Quaternion().setFromAxisAngle(v(0, 0, 1), i)), 0.026 + (i % 4) * 0.009);
  }
  const strewn = new Group();
  afloat.into(strewn);
  scene.add(strewn);

  const names = document.createElement("p");
  names.className = "popup-names font-card";
  names.ariaHidden = "true";
  names.textContent = host.querySelector(".envelope-card .font-card")?.textContent ?? "";
  host.append(names);
  const opened = openedOn(host);
  host.dataset.opensIn = "5600";
  const dom = host.querySelector(".envelope");
  const [closed, wide] = [emptyView(), emptyView()];
  const shut = range(8).map((i) => v(Math.cos(i * 0.785 + 0.39) * R, 0, Math.sin(i * 0.785 + 0.39) * R));
  const standing = [v(-0.88, 0, 0.3), v(0.88, 0, 0.3), v(0, 0, 0.9), v(-0.5, 0.8, 0), v(0.5, 0.8, 0)];
  const source = v(0, 0, 0);
  const covered = () => Math.min(1, window.scrollY / Math.max(1, stage.size.h));
  const frame = ({ t, began, pointer, aspect }: Now): Shown => {
    const s = opened(t);
    const gone = covered();
    viewOf(shut, boxOf(stage.canvas, dom, { left: 0.06, right: 0.94, top: 0.3, bottom: 0.62 }), aspect, 1.12 + pointer.y * 0.16, pointer.x * 0.4 + Math.sin(t * 0.4) * 0.04, closed);
    viewOf(standing, { left: 0.03, right: 0.97, top: 0.25 - gone * 0.14, bottom: Math.min(0.84, Math.max(0.42, 0.92 - gone)) }, aspect, 0.3 - pointer.y * 0.1, pointer.x * 0.6 + Math.sin(t * 0.22) * 0.16 * smooth(5, 8, s), wide);
    between(closed, wide, smooth(1.6, 5, s), camera);
    const landing = 1 - smooth(0, 1.3, began);
    const loose = smooth(0.05, 1, s);
    body.rotation.y = landing * -1.2 + Math.sin(t * 0.3) * 0.02 + smooth(0.2, 3, s) * Math.PI * 0.5;
    pool.water.rotation.z = -body.rotation.y;
    body.scale.setScalar(0.9 + 0.1 * (1 - landing));
    seal.position.y = 0.05 + loose * 0.55;
    seal.rotation.y = -t * 0.2 - loose * 5;
    seal.scale.setScalar(Math.max(0.001, 1 + Math.sin(t * 2) * 0.02 - smooth(0.75, 1.3, s)));
    flaps.forEach((flap, i) => {
      flap.rotation.x = -smooth(0.55 + i * 0.17, 1.65 + i * 0.17, s) * (Math.PI - 0.02);
    });
    const risen = smooth(2.5, 5, s);
    pop.raise(risen);
    wave.value = 1.25 * smooth(0.2, 2.2, began) + smooth(0.9, 5, s) * 8;
    // First only the lines of the envelope shine, then lamp after lamp of the palace.
    light.front.value = s > 2.4 ? 3.2 - 7 * smooth(3.2, 5.6, s) : -4 * smooth(0, 1.6, began);
    light.lamp.value.set(0, 0.62, 0.9);
    light.power.value = 0.16 * risen;
    lights.visible = strewn.visible = s > 1.2;
    lights.scale.setScalar(Math.max(0.001, risen));
    main.toggleAttribute("data-risen", s > 4);
    main.toggleAttribute("data-covered", gone > 0.3);
    if (s > 0.5) pool.render(scene, camera, height.value * aspect, height.value);
    source.set(0, 0.4, 0);
    return { source, rays: 0.05 + 0.12 * risen };
  };
  return stage.run(frame, () => covered() > 0.97);
}

// ---- The book: a house of six sides that turns on the water.
async function book(site: Site): Promise<Stop> {
  const { stage, kit, shop, page: { host, main } } = site;
  const { scene, camera, sun, time, renderer, height } = stage;
  const { light } = kit;
  const pages = [...host.querySelectorAll<HTMLElement>(".book-page")];
  const last = pages.length - 1;
  const words = host.querySelector<HTMLElement>(".book");
  const way = document.documentElement.dir === "rtl" ? -1 : 1;
  surroundings(stage, [nightOf(kit, 0.5), nightOf(kit, 1)], [kit.tones.glow, kit.tones.gold, kit.tones.dusk, "#ffcf8a"]);
  scene.fog = null;
  moonlit(stage, kit);
  light.front.value = -99;
  const water = mirror(renderer, { deep: { value: new Color(kit.tones.night).multiplyScalar(0.16) }, glow: light.warm, rough: { value: 0.35 }, t: time }, new PlaneGeometry(40, 40), 0.5);
  scene.add(water.water);
  {
    // Mist where the water meets the night.
    const mist = new Mesh(new PlaneGeometry(60, 3.4), new MeshBasicMaterial({ transparent: true, depthWrite: false, map: paint(8, 128, (c) => {
      const wash = c.createLinearGradient(0, 0, 0, 128);
      const tone = new Color(nightOf(kit, 1)).lerp(new Color(kit.tones.dusk), 0.35).getStyle().replace("rgb(", "rgba(").replace(")", "");
      for (const [at, much] of [[0, 0], [0.5, 1], [1, 0]] as const) wash.addColorStop(at, `${tone},${much})`);
      c.clearRect(0, 0, 8, 128);
      c.fillStyle = wash;
      c.fillRect(0, 0, 8, 128);
    }) }));
    mist.position.z = -16;
    scene.add(mist);
  }
  {
    const stars = new Many();
    for (const i of range(70)) stars.add(STAR, kit.ember, v((random() - 0.5) * 12, 0.006, 0.5 - random() * 8), LYING, 0.02 + random() * 0.025);
    stars.into(scene);
  }

  const { court, glass, jets, pillars, lamps, lake, combs, dome } = shop.places;
  const BETWEEN = [glass, jets, pillars, lamps, lake, combs];
  const made = new Map<number, Scene>();
  const SIXTH = Math.PI / 3;
  const page = kit.std(paint(512, 512, (c) => {
    c.fillStyle = "#fffaf0";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(150,120,70,${random() * 0.06})`;
      c.fillRect(random() * 512, random() * 512, 3 + random() * 12, 1.5);
    }
  }), { roughness: 0.85 });
  const star = kit.shone(kit.std(rosette(), { color: new Color(kit.tones.gold), alphaTest: 0.4, side: DoubleSide, roughness: 0.3, metalness: 0.75 }), 0.9);
  const layOut = (isUpright: boolean) => {
    const [W, H] = isUpright ? [1, 1.74] : [1.95, 1.12];
    const arch = isUpright ? { x: 0, y: 0.84, w: 0.41, h: 0.84 } : { x: -W * 0.245 * way, y: 0.07, w: 0.43, h: 0.98 };
    const paperBox = isUpright ? { x: 0, y: 0.43, w: W * 0.9, h: 0.72 } : { x: W * 0.235 * way, y: H * 0.5, w: W * 0.45, h: H * 0.9 };
    const deep = W / 2 / Math.tan(SIXTH / 2);
    const drum = new Group();
    drum.position.z = -deep;
    const wall = new Shape();
    for (const [i, [x, y]] of ([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]] as const).entries()) if (i) wall.lineTo(x, y); else wall.moveTo(x, y);
    const solid = finer(thick(wall, 0.03), 2.4);
    wall.holes.push(movedTo(openingOf(arch.w, arch.h), arch.x, arch.y));
    const open = finer(thick(wall, 0.03), 2.4);
    const rim = thick(rimOf(arch.w - 0.004, arch.h - 0.008, 0.022), 0.05);
    const many = (build: (many: Many, wood: Timber) => void) => {
      const [own, wood, group] = [new Many(), new Timber(), new Group()];
      build(own, wood);
      own.into(group);
      wood.into(group);
      return group;
    };
    const posts = (own: Many, wood: Timber) => {
      for (const e of [-1, 1]) own.add(kit.column, kit.stone, v((e * W) / 2, 0.02, 0), undefined, v(0.24, H, 0.24));
      wood.box(kit.gold, W, 0.02, 0.05, 0, 0.03, 0);
      wood.box(kit.gold, W, 0.02, 0.05, 0, H - 0.01, 0);
    };
    /** A side without words, and the cover with its star. */
    const plain = (isCover: boolean) => many((own, wood) => {
      own.add(solid, kit.drawn, v(0, 0, 0));
      const r = Math.min(W, H) * 0.44;
      if (isCover) {
        for (const i of range(16)) own.add(bladeShape(r, 16), star, v(0, H / 2, 0.02), new Quaternion().setFromAxisAngle(v(0, 0, 1), (i * Math.PI) / 8));
        own.add(thick(ringShape(r + 0.02, 0.03), 0.03), kit.gold, v(0, H / 2, 0.02));
        own.add(new CircleGeometry(r, 48), kit.dark, v(0, H / 2, 0.0165));
      } else {
        own.add(rim, kit.gold, v(0, arch.y * 0.5, 0.01));
        own.add(finer(filled(openingOf(arch.w, arch.h)), 2), kit.fine, v(0, arch.y * 0.5, 0.0165));
      }
      posts(own, wood);
    });
    const slot = (i: number, build: Object3D) => {
      const holder = new Group();
      holder.rotation.y = way * i * SIXTH;
      build.position.z = deep;
      holder.add(build);
      drum.add(holder);
      return holder;
    };
    const sides = pages.map((_, i) => {
      const own = i ? many((all, wood) => {
        all.add(open, kit.drawn, v(0, 0, 0));
        all.add(rim, kit.gold, v(arch.x, arch.y, 0));
        wood.box(page as MeshStandardMaterial, paperBox.w, paperBox.h, 0.014, paperBox.x, paperBox.y, 0.016);
        for (const e of [-1, 1]) {
          wood.box(kit.gold, 0.012, paperBox.h + 0.02, 0.02, paperBox.x + (e * (paperBox.w + 0.01)) / 2, paperBox.y, 0.017);
          wood.box(kit.gold, paperBox.w + 0.02, 0.012, 0.02, paperBox.x, paperBox.y + (e * (paperBox.h + 0.01)) / 2, 0.017);
        }
        posts(all, wood);
      }) : plain(true);
      const stands = new Group();
      stands.position.set(arch.x, arch.y - 0.002, -0.02);
      own.add(stands);
      return { i, holder: slot(i, own), stands };
    });
    const blanks = [-2, -1, last + 1, last + 2].map((i) => ({ i, holder: slot(i, plain(false)) }));
    const roof = many((own) => {
      const turned = Math.PI / 6;
      own.add(new CylinderGeometry(W * 1.07, W * 1.07, 0.07, 6).rotateY(turned), kit.stone, v(0, H + 0.035, 0));
      own.add(new CylinderGeometry(W * 1.09, W * 1.05, 0.03, 6).rotateY(turned), kit.gold, v(0, H + 0.08, 0));
      own.add(new CylinderGeometry(W * 1.12, W * 1.16, 0.05, 6).rotateY(turned), kit.stone, v(0, 0.012, 0));
      own.add(finer(new CylinderGeometry(W * 0.74, W * 0.78, 0.16, 24, 1), 1), kit.fine, v(0, H + 0.16, 0));
      shop.dome(own, 0, H + 0.23, 0, W * 0.78, kit.fine);
      for (const i of range(6)) for (const k of range(5)) {
        const turn = turnY(i * SIXTH);
        own.add(kit.merlon, kit.stone, v((k - 2) * W * 0.2, H + 0.09, deep * 1.04).applyQuaternion(turn), turn, W * 0.15);
      }
    });
    drum.add(roof);
    shadowed(drum);
    return { isUpright, W, H, deep, drum, sides, blanks, paperBox, scale: (arch.w * 2) / 4.3 };
  };
  let house = layOut(window.innerWidth <= window.innerHeight);
  scene.add(house.drum);
  const standsOn = (index: number): Scene => {
    const known = made.get(index);
    if (known) return known;
    const count = last - 2;
    const make = index === last ? dome : index === 1 ? court : (BETWEEN[count > BETWEEN.length ? (index - 2) % BETWEEN.length : Math.round(((index - 2) / Math.max(1, count - 1)) * (BETWEEN.length - 1))] ?? court);
    const own = make(house.scale);
    made.set(index, own);
    house.sides[index]?.stands.add(own.group);
    return own;
  };
  const current = () => pages.filter((one) => one.hasAttribute("data-turned")).length;
  let target = current();
  new MutationObserver(() => {
    target = current();
  }).observe(host, { subtree: true, attributes: true, attributeFilter: ["data-turned"] });
  let at = target;
  for (const index of [target, target + 1]) if (index >= 1 && index <= last) standsOn(index);

  const view = emptyView();
  const source = v(0, 0, 0);
  let [known, wantsWords] = ["", true];
  const greeting = host.querySelector(".book-greeting");
  const buttons = host.querySelector(".steps-nav");
  const frame = ({ t, step, began, pointer, aspect }: Now): Shown => {
    const isUpright = aspect <= 1;
    if (isUpright !== house.isUpright) {
      scene.remove(house.drum);
      house = layOut(isUpright);
      scene.add(house.drum);
      for (const [index, { group }] of made) {
        group.scale.setScalar(house.scale);
        house.sides[index]?.stands.add(group);
      }
      known = "";
    }
    const gap = target - at;
    at += Math.sign(gap) * Math.min(Math.abs(gap), step * 0.62 * Math.max(1, Math.abs(gap) * 1.25));
    const isMoving = gap !== 0;
    const { W, H, deep, drum, sides, blanks, paperBox } = house;
    const index = Math.floor(at);
    // It starts slowly and comes to rest softly, as something heavy that floats.
    const turned = index + smooth(0.02, 0.98, at - index);
    drum.rotation.y = -way * turned * SIXTH;
    drum.position.y = Math.sin(t * 0.9) * 0.004;
    drum.rotation.z = Math.sin(t * 0.7) * 0.0015;
    for (const { i, holder } of [...sides, ...blanks]) holder.visible = Math.abs(i - turned) < 1.75;
    const edges = { top: (greeting ? boxOf(stage.canvas, greeting, { left: 0, right: 1, top: 0, bottom: 0.06 }).bottom : 0.03) + 0.02, bottom: boxOf(stage.canvas, buttons, { left: 0, right: 1, top: 0.91, bottom: 1 }).top - 0.02 };
    const box: Box = { left: isUpright ? 0.03 : 0.05, right: isUpright ? 0.97 : 0.95, ...edges };
    viewOf(upright(W, H), box, aspect, 0.045 + pointer.y * 0.05, pointer.x * 0.16, view);
    between(view, view, 0, camera);
    // On the way one sees the whole house, with its dome and its picture in the water.
    const back = Math.sin((at - index) * Math.PI) ** 2;
    camera.position.z += back * (isUpright ? 1.9 : 1.5) + (1 - smooth(0, 1.6, began)) * 1.2;
    camera.position.y += back * 0.12;
    camera.position.x += Math.sin(t * 0.3) * 0.02;
    camera.position.y = Math.max(0.1, camera.position.y);

    const size = `${stage.size.w}x${stage.size.h}`;
    if (known !== size && words) {
      known = size;
      const still = viewOf(upright(W, H), box, aspect, 0.045, 0, emptyView());
      place(words, "cover", wordsOn(upright(W * 0.72, H * 0.8, H * 0.1, 0.02), still, stage.size));
      place(words, "page", wordsOn(upright(paperBox.w, paperBox.h, paperBox.y - paperBox.h / 2, 0.024).map((p) => p.setX(p.x + paperBox.x)), still, stage.size));
    }
    for (const [own, { move }] of made) {
      const away = at - own;
      move(away >= 0 ? 1 - smooth(0.15, 0.6, away) : smooth(-0.55, 0, away), t);
    }
    if (!isMoving) for (const near of [target + 1, target - 1]) if (near >= 1 && near <= last && !made.has(near)) {
      const { group, move } = standsOn(near);
      move(0, t);
      void stage.warm(group);
      break;
    }
    if (isMoving) for (const near of [index, index + 1]) if (near >= 1 && near <= last) standsOn(near);

    light.lamp.value.set(0, H * 0.72, -deep * 0.55);
    light.power.value = 0.12;
    sun.target.position.set(0, H * 0.5, -0.3);
    sun.target.updateMatrixWorld();
    sun.position.set(-1.3 * way + pointer.x, H * 0.5 + 1.6, 3.4);
    const shows = Math.abs(gap) < 0.1;
    if (shows !== wantsWords) main.toggleAttribute("data-turning", !shows);
    wantsWords = shows;
    water.render(scene, camera, height.value * aspect, height.value);
    source.set(0, H * 0.7, -0.4);
    return { source, rays: 0.05 + back * 0.08 };
  };
  return stage.run(frame, () => window.scrollY > host.offsetTop + host.offsetHeight);
}
/** The same outline somewhere else. */
function movedTo(shape: Shape, x: number, y: number): Shape {
  const out = new Shape();
  shape.getPoints().forEach((point, i) => (i ? out.lineTo(point.x + x, point.y + y) : out.moveTo(point.x + x, point.y + y)));
  out.closePath();
  return out;
}

// ---- The folded card: a strip of six sides that closes into a lantern.
async function fold(site: Site): Promise<Stop> {
  const { stage, kit, shop, page: { host, main } } = site;
  const { scene, camera, sun, all } = stage;
  const { light } = kit;
  const room = nightOf(kit, 0.7);
  surroundings(stage, [nightOf(kit, 0.3), room], [kit.tones.dusk]);
  scene.fog = null;
  moonlit(stage, kit);
  sun.position.set(-1.2, 2.4, 3.2);
  light.front.value = 99;
  const wall = kit.shone(kit.std(null, { color: new Color(kit.tones.night).lerp(new Color(kit.tones.dusk), 0.35).multiplyScalar(0.8), roughness: 0.95 }), 0.1);
  {
    // Floor and wall in one: it goes up in a bow, so that no edge lies behind the card.
    const [FLOOR, BOW, WALL] = [6, 3, 7];
    const bend = (BOW * Math.PI) / 2;
    const cove = new PlaneGeometry(30, FLOOR + bend + WALL, 1, 48);
    const at = cove.getAttribute("position");
    for (const i of range(at.count)) {
      const d = at.getY(i) + (FLOOR + bend + WALL) / 2;
      const a = Math.min(Math.PI / 2, Math.max(0, d - FLOOR) / BOW);
      at.setXYZ(i, at.getX(i), BOW * (1 - Math.cos(a)) + Math.max(0, d - FLOOR - bend), 4.6 - Math.min(d, FLOOR) - BOW * Math.sin(a));
    }
    cove.computeVertexNormals();
    const ground = new Mesh(cove, wall);
    ground.receiveShadow = true;
    scene.add(ground);
  }

  const [W, H] = [1.24, 1.62];
  const arch = { w: 0.37, h: 0.95, y: 0.1 };
  const photo = host.querySelector<HTMLImageElement>(".fold-back .framed-photo > img, .fold-back img");
  const face = new Shape();
  for (const [i, [x, y]] of ([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]] as const).entries()) if (i) face.lineTo(x, y); else face.moveTo(x, y);
  face.holes.push(movedTo(openingOf(arch.w, arch.h), 0, arch.y));
  const board = thick(face, 0.014);
  const paper = kit.shone(kit.std(null, { color: 0xfff6e4, roughness: 0.9, side: DoubleSide }), 0.3);
  const lattice = finer(new PlaneGeometry(arch.w * 2, arch.h), 1);
  {
    const uv = lattice.getAttribute("uv");
    for (const i of range(uv.count)) uv.setXY(i, uv.getX(i) * arch.w * 2 * 4.05, uv.getY(i) * arch.h * 4.05);
  }
  const frame_ = (() => {
    const [own, wood] = [new Many(), new Timber()];
    for (const e of [-1, 1]) {
      wood.box(kit.gold, 0.022, H, 0.026, (e * (W - 0.02)) / 2, H / 2, 0);
      wood.box(kit.gold, W, 0.022, 0.026, 0, H / 2 + (e * (H - 0.02)) / 2, 0);
      wood.box(kit.gold, 0.006, H - 0.1, 0.018, e * (W / 2 - 0.05), H / 2, 0);
      for (const y of [0.16, 0.42, 0.68]) own.add(THICK_STAR, kit.gold, v(e * (W / 2 - 0.15), y, 0), undefined, v(0.045, 0.045, 0.05));
      own.add(THICK_STAR, kit.inlay, v(e * (W / 2 - 0.15), 0.94, 0), undefined, v(0.075, 0.075, 0.05));
    }
    own.add(thick(rimOf(arch.w - 0.002, arch.h - 0.004, 0.024), 0.03), kit.gold, v(0, arch.y, 0));
    return (parent: Group) => {
      own.into(parent);
      wood.into(parent);
    };
  })();
  const side = () => {
    const group = new Group();
    const grid = new Mesh(lattice, kit.screenGold);
    grid.position.set(0, arch.y + arch.h / 2, 0);
    group.add(new Mesh(board, paper), grid);
    frame_(group);
    return shadowed(group);
  };
  const lantern = new Group();
  scene.add(lantern);
  const SIXTH = Math.PI / 3;
  const radius = (W / 2) / Math.tan(SIXTH / 2);
  const front = side();
  lantern.add(front);
  // Three go round on the right, two on the left, each on the edge of the one before.
  const hinges = [1, -1].flatMap((e) => {
    let parent: Object3D = lantern;
    return range(e > 0 ? 3 : 2).map((i) => {
      const hinge = new Group();
      hinge.position.set(i ? e * W : (e * W) / 2, 0, -0.004);
      const own = side();
      own.position.x = (e * W) / 2;
      hinge.add(own);
      parent.add(hinge);
      parent = hinge;
      return { hinge, e, i };
    });
  });
  const print = new MeshBasicMaterial({ color: 0x8a7a5c, transparent: true, opacity: 0 });
  if (photo) {
    const picture = new Mesh(filled(openingOf(arch.w - 0.012, arch.h - 0.02)), print);
    picture.position.set(0, arch.y + 0.006, 0.009);
    front.add(picture);
    stage.photo(photo.currentSrc || photo.src, print, (arch.w * 2) / arch.h);
  }
  const roof = new Group();
  {
    const own = new Many();
    const turned = Math.PI / 6;
    own.add(new CylinderGeometry(W * 1.06, W * 1.06, 0.06, 6).rotateY(turned), kit.gold, v(0, 0.03, 0));
    own.add(new CylinderGeometry(W * 0.78, W * 1.02, 0.2, 6).rotateY(turned), kit.inlay, v(0, 0.16, 0));
    own.add(finer(new CylinderGeometry(W * 0.56, W * 0.56, 0.1, 24), 1), kit.gold, v(0, 0.3, 0));
    shop.dome(own, 0, 0.35, 0, W * 0.54, kit.brass);
    own.into(roof);
    roof.position.z = -radius;
    shadowed(roof);
  }
  const foot = new Mesh(new CylinderGeometry(W * 1.07, W * 1.13, 0.05, 6).rotateY(Math.PI / 6), kit.gold);
  foot.position.set(0, 0.005, -radius);
  const flame = new Mesh(new CylinderGeometry(0.1, 0.13, 0.5, 20), kit.ember);
  flame.position.set(0, 0.35, -radius);
  lantern.add(roof, foot, flame);
  const glow = new Group();
  shop.halo(glow, [{ at: v(0, 0.75, -radius), size: 3.6 }], 1);
  lantern.add(glow);

  const opened = openedOn(host);
  host.dataset.opensIn = "3600";
  const inside = host.querySelector<HTMLElement>("#inside");
  const [closed, wide] = [emptyView(), emptyView()];
  const shut = upright(W, H);
  const standing = [...upright(W * 1.9, H, 0, -radius * 0.5), v(0, H + 1.62, -radius)];
  const source = v(0, 0, 0);
  let [shownAt, known] = [0, ""];
  const words = host.querySelector<HTMLElement>(".fold-front");
  const greeting = host.querySelector(":scope > div:not(.fold, .popup-holder)");
  const SHUT: Box = { left: 0.06, right: 0.94, top: 0.13, bottom: 0.8 };
  const frame = ({ t, began, pointer, aspect }: Now): Shown => {
    const s = opened(t);
    if (inside && !inside.inert) shownAt ||= t;
    const under = Math.max(0.11, boxOf(stage.canvas, greeting, { left: 0, right: 1, top: 0, bottom: 0.08 }).bottom + 0.025);
    if (!shownAt) SHUT.top = under + 0.02;
    viewOf(shut, SHUT, aspect, 0.06 + pointer.y * 0.1, pointer.x * 0.24, closed);
    const up = shownAt ? smooth(0, 1.1, t - shownAt) : 0;
    viewOf(standing, mixBox({ left: 0.04, right: 0.96, top: under, bottom: 0.9 }, { left: 0.03, right: 0.97, top: under - 0.02, bottom: aspect > 1 ? 0.62 : 0.51 }, up), aspect, 0.1 - pointer.y * 0.1, pointer.x * 0.5 + Math.sin(t * 0.3) * 0.16 * smooth(3, 6, s), wide);
    between(closed, wide, smooth(0.2, 2.6, s), camera);
    const size = `${stage.size.w}x${stage.size.h}`;
    if (words && known !== size) {
      known = size;
      place(words, "words", wordsOn(shut, viewOf(shut, SHUT, aspect, 0.06, 0, emptyView()), stage.size));
    }
    // Rolled up behind the front until somebody opens it.
    for (const { hinge, e, i } of hinges) {
      const k = smooth(0.15 + i * 0.35 + (e > 0 ? 0 : 0.2), 1.75 + i * 0.35 + (e > 0 ? 0 : 0.2), s);
      hinge.rotation.y = e * (Math.PI - 0.012 - (Math.PI - 0.012 - SIXTH) * k);
      hinge.visible = s > 0;
    }
    const covers = smooth(1.5, 2.7, s);
    roof.visible = foot.visible = flame.visible = covers > 0;
    roof.position.y = H + (1 - covers) * 1.6;
    roof.rotation.y = (1 - covers) * 2.2;
    foot.scale.setScalar(Math.max(0.001, covers));
    flame.scale.setScalar(Math.max(0.001, smooth(1.2, 2, s)));
    const lit = smooth(2.1, 3.7, s);
    const flicker = 1 + Math.sin(t * 7.3) * 0.02 + Math.sin(t * 11.7) * 0.015;
    light.front.value = 99 - 199 * smooth(2, 2.2, s);
    light.lamp.value.set(0, 0.85 + Math.sin(t * 0.5) * 0.02, -radius);
    light.power.value = (lit * 2.1 + (s ? 0 : 0.16 * smooth(0, 1.5, began))) * flicker;
    glow.visible = lit > 0;
    glow.scale.setScalar(Math.max(0.001, lit));
    print.opacity = photo ? smooth(2.3, 3.5, s) : 0;
    sun.intensity = 2 - lit * 1.5;
    all.intensity = 1.35 - lit * 0.75;
    main.toggleAttribute("data-risen", s > 2.4);
    source.set(0, 0.8, -radius);
    return { source, rays: 0.03 + lit * 0.3 };
  };
  return stage.run(frame, () => window.scrollY > stage.size.h * 0.98);
}

// ---- The sheet: it hangs in a court that goes down to the water. One unit is a hundred pixels of the page.
async function sheet(site: Site): Promise<Stop> {
  const { stage, kit, shop, page: { host, main } } = site;
  const { scene, camera, sun, all, time, renderer, height } = stage;
  const { light } = kit;
  const PX = 1 / 100;
  const card = host.querySelector<HTMLElement>(".sheet");
  const drawing = host.querySelector<HTMLElement>(".sheet .scene");
  if (!card) throw new Error("no sheet");
  camera.far = 90;
  moonlit(stage, kit);
  renderer.shadowMap.enabled = false;
  light.front.value = -99;
  sun.intensity = 1.2;
  all.intensity = 1.25;

  const sky = new Mesh(new PlaneGeometry(90, 60), new MeshBasicMaterial({ map: paint(1024, 1024, (c) => {
    const wash = c.createLinearGradient(0, 0, 0, 1024);
    wash.addColorStop(0.1, nightOf(kit, 0.45));
    wash.addColorStop(0.9, kit.tones.dusk);
    c.fillStyle = wash;
    c.fillRect(0, 0, 1024, 1024);
    for (const _ of range(700)) {
      c.fillStyle = `rgba(255,246,220,${0.3 + random() * 0.7})`;
      const r = 0.5 + random() * 1.1;
      c.fillRect(random() * 1024, random() * 1024, r, r);
    }
  }) }));
  sky.position.z = -40;
  scene.add(sky);

  // One storey of the court; five of them are enough, they come by again.
  const S = 5.4;
  const WALL = -4.6;
  const BAYS = 9;
  const arch = thick(wallWith(1.45, S, 1.05, 3.7), 0.4);
  const rim = thick(rimOf(1.03, 3.67, 0.08), 0.5);
  const storey = (isTop: boolean) => {
    const [many, wood, group] = [new Many(), new Timber(), new Group()];
    const halos = [];
    for (const i of range(BAYS)) {
      const x = (i - (BAYS - 1) / 2) * 2.9;
      if (isTop) {
        for (const k of range(4)) many.add(kit.merlon, kit.stone, v(x - 1.09 + k * 0.725, 0.15, WALL), undefined, 0.85);
        continue;
      }
      many.add(arch, kit.stone, v(x, 0, WALL));
      many.add(rim, kit.gold, v(x, 0, WALL));
      many.add(slab(2.1, 0.95), kit.screen, v(x, 0.5, WALL + 0.1));
      many.add(slab(2.86, 1.05), i % 2 ? kit.drawnEights : kit.fine, v(x, S - 0.62, WALL + 0.215));
      many.add(filled(openingOf(0.6, 2.4)), i % 2 ? kit.window_ : kit.ember, v(x, 0.4, WALL - 1.75));
      many.add(kit.column, kit.stone, v(x + 1.45, 0, WALL + 0.25), undefined, v(1.2, 3.5, 1.2));
      kit.lamp(many, x, 3.1, WALL - 0.6, 1.25, 1.2);
      halos.push({ at: v(x, 2.55, WALL - 0.5), size: 2.2 });
    }
    const wide = BAYS * 2.9;
    if (!isTop) {
      many.add(slab(wide, S), kit.shade, v(0, S / 2, WALL - 1.8));
      wood.box(kit.shade, wide, 0.2, 2.2, 0, 0, WALL - 0.9);
      wood.box(kit.gold, wide, 0.07, 0.08, 0, 1.02, WALL + 0.12);
      shop.halo(group, halos, 1);
    }
    wood.box(kit.stone, wide, 0.24, 0.7, 0, 0.02, WALL + 0.15);
    wood.box(kit.gold, wide, 0.06, 0.72, 0, 0.16, WALL + 0.15);
    many.into(group);
    wood.into(group);
    scene.add(group);
    return group;
  };
  const storeys = range(5).map(() => storey(false));
  const crown = storey(true);
  const water = mirror(renderer, { deep: { value: new Color(kit.tones.night).multiplyScalar(0.2) }, glow: light.warm, rough: { value: 0.4 }, t: time }, new PlaneGeometry(60, 30), 0.5);
  water.water.position.z = -2;
  scene.add(water.water);
  const afloat = new Group();
  {
    const many = new Many();
    const spots = range(36).map(() => v((random() - 0.5) * 15, 0.05, -3.8 + random() * 7));
    spots.forEach((at, i) => many.add(THICK_STAR, kit.ember, at, LYING.clone().multiply(new Quaternion().setFromAxisAngle(v(0, 0, 1), i)), 0.11 + (i % 3) * 0.03));
    for (const e of [-1, 1]) for (const i of range(3)) {
      many.add(JAR, kit.tiles, v(e * (2.9 + i * 2.9), 0.1, WALL + 1), undefined, 1.1);
      many.add(kit.cypress, kit.leaf, v(e * (2.9 + i * 2.9), 0.7, WALL + 1), undefined, v(0.9, 2.8, 0.9));
    }
    many.into(afloat);
    shop.halo(afloat, spots.map((at) => ({ at, size: 0.9 })), 1);
  }
  scene.add(afloat);

  // The page: cream, with small tiles along its sides, and above the words an arch to look through.
  const paper = kit.std(paint(512, 512, (c) => {
    c.fillStyle = "#fffaf0";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(150,120,70,${random() * 0.05})`;
      c.fillRect(random() * 512, random() * 512, 3 + random() * 14, 1.5);
    }
  }), { roughness: 0.9, color: 0xf4f0e8 });
  const border = kit.tiles.clone();
  border.onBeforeCompile = () => {};
  border.customProgramCacheKey = () => "border";
  border.map = kit.tiles.map?.clone() ?? null;
  const sheet_ = new Group();
  const middle = new Mesh(new PlaneGeometry(1, 1), paper);
  const sides = [-1, 1].map((side) => ({ side, mesh: new Mesh(new PlaneGeometry(1, 1), border), bars: [new Mesh(new BoxGeometry(1, 1, 1), kit.gold), new Mesh(new BoxGeometry(1, 1, 1), kit.gold)] as const }));
  sheet_.add(middle, ...sides.flatMap(({ mesh, bars }) => [mesh, ...bars]));
  const head = new Group();
  const foot = new Group();
  sheet_.add(head, foot);
  scene.add(sheet_);
  const view = shop.places.court(1, { half: 2.6, hasSky: false });
  head.add(view.group);
  // The sky fills the arch exactly, wherever one looks from: it is drawn in the arch, but lies behind the court.
  const evening = new ShaderMaterial({
    uniforms: { deep: { value: -3.95 }, top: { value: new Color(kit.tones.dusk) }, low: { value: new Color("#e09a78") }, tall: { value: 1 } },
    vertexShader: "uniform float deep; varying vec2 p; varying float d; void main() { p = position.xy; vec4 at = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * at; float z = (viewMatrix * vec4(0., cameraPosition.y, deep, 1.)).z; d = (projectionMatrix[2][2] * z + projectionMatrix[3][2]) / -z * .5 + .5; }",
    fragmentShader: `uniform vec3 top, low; uniform float tall; varying vec2 p; varying float d; float chance(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() { float up = clamp(p.y / tall, 0., 1.); vec2 cell = floor(p * 9.); vec2 off = vec2(chance(cell), chance(cell + 7.)) * .7 + .15; float star = step(.86, chance(cell + 3.)) * smoothstep(.13, .04, length(fract(p * 9.) - off)) * smoothstep(.3, .6, up); gl_FragColor = vec4(mix(low, top, smoothstep(.05, .75, up)) + star * .8, 1.); gl_FragDepth = d; }`,
  });
  const gate = new Group();
  head.add(gate);
  // Lamps along both sides.
  const lampsOn = [-1, 1].map((side) => {
    const own = new Group();
    const many = new Many();
    for (const i of range(4)) kit.lamp(many, 0, -i * 4.4, 0, 0.95, 4.4);
    many.into(own);
    shop.halo(own, range(4).map((i) => ({ at: v(0, -i * 4.4 - 0.45, 0.1), size: 1.25 })), 1);
    scene.add(own);
    return { side, own };
  });

  const page = { left: 0, width: 1, top: 0, height: 1, seen: 0, spot: 0, tall: 1 };
  const measure = () => {
    const [own, ground, spot] = [card.getBoundingClientRect(), host.getBoundingClientRect(), drawing?.getBoundingClientRect()];
    Object.assign(page, { left: own.left - ground.left, width: own.width, top: own.top - ground.top, height: own.height, spot: (spot?.bottom ?? own.top + 220) - ground.top, seen: stage.canvas.getBoundingClientRect().top - ground.top });
  };
  const isBack = host.querySelector(".alert") !== null || window.location.hash !== "";
  const source = v(0, 0, 0);
  let [built, shown] = ["", ""];
  const frame = ({ t, began, pointer, aspect }: Now): Shown => {
    const { w, h } = stage.size;
    measure();
    const scrolled = Math.max(0, page.seen);
    const distance = ((h * PX) / 2) / HALF_VIEW;
    // The water is a little under the end of the page.
    const up = (y: number) => (page.top + page.height + 46 - y) * PX;
    const eye = up(scrolled + h / 2);
    camera.position.set(0, Math.max(0.3, eye), distance);
    camera.rotation.set(0, 0, 0);
    const x = (page.left + page.width / 2 - w / 2) * PX;
    const wide = page.width * PX;
    const k = isBack ? 1 : smooth(0.5, 2.3, began);
    // A line of light that becomes a page.
    sheet_.position.x = x;
    sheet_.scale.x = 0.006 + 0.994 * k;
    const band = Math.min(0.42, Math.max(0.15, wide * 0.05));
    const split = Math.max(page.top + 40, page.spot);
    const [from, to] = [Math.max(split, scrolled - 200), Math.max(split + 1, Math.min(page.top + page.height, scrolled + h + 200))];
    const tall = (to - from) * PX;
    const centre = up((from + to) / 2);
    middle.visible = to > from + 1;
    middle.scale.set(wide - band, tall, 1);
    middle.position.set(0, centre, 0);
    for (const { side, mesh, bars } of sides) {
      mesh.scale.set(band, tall, 1);
      mesh.position.set((side * (wide - band)) / 2, centre, 0.012);
      bars.forEach((bar, i) => {
        bar.scale.set(0.035, tall, 0.05);
        bar.position.set(side * (wide / 2 - (i ? band : 0)), centre, 0.02);
      });
    }
    border.map?.repeat.set(1, tall / band);
    border.map?.offset.set(0, (up(to) / band) % 1);
    paper.map?.repeat.set(wide / 5, tall / 5);
    paper.map?.offset.set(0, (up(to) / 5) % 1);
    const seen = smooth(0.72, 1, k).toFixed(3);
    if (seen !== shown) card.style.setProperty("--risen", seen);
    shown = seen;

    const topTall = (split - page.top) * PX;
    const size = `${Math.round(wide * 50)} ${Math.round(topTall * 50)}`;
    if (built !== size) {
      built = size;
      gate.clear();
      foot.clear();
      const [half, opens] = [Math.min(wide * 0.4, topTall * 0.47), topTall - 0.34];
      const [many, wood] = [new Many(), new Timber()];
      many.add(finer(thick(wallWith(wide / 2, topTall, half, opens), 0.1), 1.1), kit.drawn, v(0, 0, -0.05));
      many.add(thick(rimOf(half - 0.01, opens - 0.02, 0.06), 0.16), kit.gold, v(0, 0, -0.03));
      wood.box(kit.gold, wide + 0.1, 0.07, 0.12, 0, topTall, 0);
      wood.box(kit.gold, wide, 0.05, 0.08, 0, 0.0, 0.02);
      for (const e of [-1, 1]) wood.box(kit.gold, 0.035, topTall, 0.06, (e * wide) / 2, topTall / 2, 0.01);
      for (const i of range(Math.floor(wide / 0.4) + 1)) many.add(kit.merlon, kit.gold, v((i - Math.floor(wide / 0.4) / 2) * 0.4, topTall + 0.03, 0), undefined, 0.42);
      many.into(gate);
      wood.into(gate);
      const scale = (half * 2) / 4.4;
      view.group.scale.set(scale, scale, Math.min(scale, 0.72));
      evening.uniforms.tall = { value: opens };
      const sky_ = new Mesh(filled(openingOf(half, opens)), evening);
      sky_.position.z = -0.06;
      gate.add(sky_);
      const end = new Many();
      for (const i of range(Math.floor(wide / 0.3))) end.add(THICK_STAR, i % 2 ? kit.gold : kit.inlay, v((i - (Math.floor(wide / 0.3) - 1) / 2) * 0.3, -0.06, 0), undefined, 0.11);
      const bar = new Timber();
      bar.box(kit.gold, wide + 0.1, 0.07, 0.12, 0, 0.02, 0);
      end.into(foot);
      bar.into(foot);
      void stage.warm(gate);
      void stage.warm(foot);
    }
    head.position.y = up(split);
    head.visible = up(page.top) > eye - h * PX && up(split) < eye + h * PX;
    foot.position.set(0, up(page.top + page.height), 0.03);
    view.group.position.z = -0.1;
    view.move(0.25 + 0.75 * smooth(1.4, 3.2, began), t);

    // The storeys stand still; the guest goes down past them.
    const highest = Math.max(1, Math.floor((up(page.top) - 1.5) / S));
    const first = Math.floor(camera.position.y / S) - 2;
    storeys.forEach((one, i) => {
      const floor = first + ((((i - first) % 5) + 5) % 5);
      one.visible = floor >= 0 && floor < highest;
      one.position.y = floor * S;
    });
    crown.position.y = highest * S;
    sky.position.y = camera.position.y * 0.94 + 6;
    for (const { side, own } of lampsOn) {
      const gapOf = 4.4;
      const top = Math.min(up(page.top) + 0.2, Math.ceil((camera.position.y + 5) / gapOf) * gapOf);
      own.position.set(x + side * (wide / 2 + (w > 900 ? 0.75 : 0.04)), top - (side > 0 ? 1.4 : 3.2), w > 900 ? 0.5 : 0.22);
      own.scale.setScalar(w > 900 ? 1 : 0.5);
      own.rotation.z = Math.sin(t * 0.7 + side) * 0.006;
    }
    const isLow = camera.position.y < h * PX * 1.1;
    water.water.visible = afloat.visible = isLow;
    light.level.value = camera.position.y;
    light.lamp.value.set(Math.sin(t * 0.15) * 3, camera.position.y + 1, WALL + 3);
    light.power.value = 0.9;
    sun.target.position.set(0, camera.position.y, 0);
    sun.target.updateMatrixWorld();
    sun.position.set(-4 + pointer.x * 5, camera.position.y + 5, 9);
    main.toggleAttribute("data-risen", k >= 1);
    if (isLow) water.render(scene, camera, height.value * aspect, height.value);
    source.set(0, camera.position.y + 12, -10);
    return { source, rays: 0.04 };
  };
  return stage.run(frame);
}

const FORMATS = { envelope, fold, book, sheet };
const FILM = { glowsFrom: 0.95, glow: 0.3, exposure: 1.08, edge: 0.5 };
export async function start(page: PopUpPage): Promise<Stop> {
  const make = FORMATS[page.main.dataset.format as keyof typeof FORMATS];
  if (!make) throw new Error(page.main.dataset.format);
  const isPaper = make === book || make === sheet;
  const stage = makeStage(page, { ...FILM, ...(isPaper && { glow: 0.16, glowsFrom: 1.15, edge: 0.3 }) });
  const kit = craft(stage.time, tonesOf(page.main));
  return make({ stage, kit, shop: sceneShop(kit, stage.height), page });
}

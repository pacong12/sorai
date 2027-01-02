import { BoxGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, type MeshStandardMaterial, type Object3D, Path, PlaneGeometry, PointLight, Quaternion, ShaderMaterial, Shape } from "three";
import { type Craft, craft, Many, turnY } from "../tours/bali-kit";
import { HALF_VIEW, paint, random, range, smooth, Timber, v } from "../tours/kit";
import { ACROSS, koiOf, type PaperShop, paperShop, type Standing, WAVES } from "./bali-scenes";
import { boxOf, flat, mixBox, openedOn, place, shadowed, surroundings } from "./paper";
import { between, type Box, emptyView, makeStage, PopUp, type PopUpPage, type Shown, type Stage, type Stop, viewOf, wordsOn } from "./stage";

/**
 * T-140: the Bali theme on paper. Nothing here opens as in the Minang theme: the envelope lies on a pond at night and opens to four
 * sides like a lotus, out of which a temple rises while the moon comes up; the book is a screen that stands and unfolds sideways,
 * with a small theater in every panel; the folded card is a split gate of two doors with a morning in many layers behind it; and the
 * sheet is a long lamak of palm leaf on the water, with goldfish under it.
 */
type Site = { stage: Stage; kit: Craft; shop: PaperShop; page: PopUpPage };
type Now = Parameters<Parameters<Stage["run"]>[0]>[0];
const FILM = { glowsFrom: 1.1, glow: 0.24, exposure: 1.02, edge: 0.55 };
const upright = (w: number, h: number, y = 0, z = 0) => [v(-w / 2, y + h, z), v(w / 2, y + h, z), v(-w / 2, y, z), v(w / 2, y, z)];

// ---- The envelope.
async function envelope(site: Site): Promise<Stop> {
  const { stage, kit, shop, page: { host, main } } = site;
  const { scene, camera, sun, all, time } = stage;
  surroundings(stage, ["#070b28", "#2a2f6a"], ["#8fa4ff", "#ffcf8a", "#5a6ad0", "#ffe8c0"]);
  sun.color.set(0xc4d0ff);
  sun.intensity = 1.9;
  sun.position.set(-1.6, 3.2, 1.5);
  all.color.set(0x9fb0f0);
  all.groundColor.set(0x5a3a4a);
  all.intensity = 1.15;
  const lamp = new PointLight(0xffa850, 1.6, 5, 1.4);
  lamp.position.set(0.5, 0.9, 0.8);
  scene.add(lamp);

  const glitter = { value: 0 };
  const lake = shop.water(16, 16, ["#04101f", "#262e7c", "#ffe9c0"], glitter);
  lake.position.y = -0.03;
  scene.add(lake);
  const moon = shop.moon(0.62);
  scene.add(moon);

  // Cloth on four sides, tip to tip.
  const [W, D] = [1.5, 1.02];
  const outer = kit.pradaOf("#8a1c22", 6);
  const lining = kit.pradaOf("#14503f", 6);
  const body = new Group();
  const base = new Mesh(new BoxGeometry(W, 0.01, D), lining);
  base.position.y = 0.004;
  body.add(base);
  const flapOf = (wide: number, tall: number, lift: number) => {
    const shape = new Shape();
    shape.moveTo(-wide / 2, 0);
    shape.quadraticCurveTo(-wide * 0.2, tall * 0.42, 0, tall);
    shape.quadraticCurveTo(wide * 0.2, tall * 0.42, wide / 2, 0);
    const out = new Group();
    for (const [look, y] of [[outer, 0.004], [lining, 0]] as const) {
      const cloth = new Mesh(new ExtrudeGeometry(shape, { depth: 0.003, bevelEnabled: false, curveSegments: 14 }), look);
      cloth.rotation.x = Math.PI / 2;
      cloth.position.y = y;
      out.add(cloth);
    }
    const points = shape.getPoints(14);
    points.slice(1, -1).forEach((b, i) => {
      const a = points[i] ?? b;
      const cord = new Mesh(new CylinderGeometry(0.006, 0.006, a.distanceTo(b) + 0.004, 6), kit.brass);
      cord.position.set((a.x + b.x) / 2, 0.006, (a.y + b.y) / 2);
      cord.quaternion.setFromUnitVectors(v(0, 1, 0), v(b.x - a.x, 0, b.y - a.y).normalize());
      out.add(cord);
    });
    out.position.y = lift;
    return shadowed(out);
  };
  // Left, right, near, and the far one on top.
  const SIDES = [[D, W / 2, -Math.PI / 2, W / 2], [D, W / 2, Math.PI / 2, W / 2], [W, D / 2, Math.PI, D / 2], [W, D / 2, 0, D / 2]] as const;
  const flaps = SIDES.map(([wide, tall, turn, away], i) => {
    const holder = new Group();
    holder.rotation.y = turn;
    const flap = flapOf(wide, tall * 1.06, 0);
    flap.position.set(0, 0.014 + i * 0.011, -away);
    holder.add(flap);
    body.add(holder);
    return flap;
  });
  scene.add(body);
  const seal = new Group();
  const many = new Many();
  many.add(kit.flower, kit.petal, v(0, 0.02, 0), undefined, 0.17);
  many.into(seal);
  const disc = new Mesh(new CylinderGeometry(0.125, 0.135, 0.022, 32), kit.brass);
  seal.add(shadowed(disc));
  body.add(seal);

  // The flower out of it, and the temple out of the flower.
  const bloom = { value: 0 };
  const lotus = new Group();
  lotus.add(kit.lotuses([{ at: v(0, 0, 0), size: 0.92, tone: "#ec6f9c" }], bloom, [[11, 1, 1], [10, 0.84, 0.84]]));
  lotus.position.y = 0.03;
  scene.add(lotus);
  const scale = 0.098;
  const pop = new PopUp(scale);
  pop.group.position.set(0, 0.15, 0);
  scene.add(pop.group);
  const island = new Mesh(new CylinderGeometry(4.5, 3.4, 0.9, 40), kit.std(null, { color: 0xd9a441, roughness: 0.6 }));
  island.position.y = -0.3;
  const lawn = new Mesh(new CylinderGeometry(4.35, 4.35, 0.1, 40), shop.paper("#56804a"));
  lawn.position.y = 0.18;
  pop.group.add(shadowed(island), shadowed(lawn));
  shop.shrine(pop, 11, 0, -1.9, 0.84, 0.2);
  shop.shrine(pop, 5, -2.7, -0.9, 0.62, 0.32);
  shop.shrine(pop, 5, 2.7, -0.9, 0.62, 0.32);
  const part = shop.gate(pop, 0.5, 1.2, 0.3);
  const poles = new Group();
  const sway = kit.penjors(poles, [-1, 1].map((e) => ({ at: v(e * 3.5, 0.1, 1.5), turn: e > 0 ? Math.PI : 0, size: 0.62 })));
  pop.unfold(poles, 0.5);
  shop.lanterns(pop, [[-0.9, 3], [0.9, 3], [-2.6, 2.1], [2.6, 2.1]]);

  // Little flowers with a light in each, all over the pond.
  const spots = range(30).map((i) => {
    const a = i * 2.4 + 0.5;
    const r = 1.35 + (i % 10) * 0.33 + Math.floor(i / 10) * 0.2;
    return v(Math.cos(a) * r, -0.02, Math.sin(a) * r * 0.9 - 0.3);
  });
  const open = { value: 0.8 };
  const floating = new Group();
  floating.add(kit.lotuses(spots.map((at, i) => ({ at, size: 0.1 + (i % 4) * 0.022, tone: ["#f08fae", "#fbe4ec", "#ffd9c0"][i % 3] ?? "#f08fae" })), open));
  kit.pads(floating, spots.map((at) => v(at.x + 0.12, -0.026, at.z + 0.07)), [0.13, 0.1, 0.16]);
  scene.add(floating);
  const lights = shop.candles(pop, 1, spots.filter((_, i) => i % 2 === 0).map((at) => ({ at: at.clone().add(v(0, 0.09, 0)), size: 0.045 })), scene);
  lights.lit.value = 1;

  const names = document.createElement("p");
  names.className = "popup-names font-card";
  names.ariaHidden = "true";
  names.textContent = host.querySelector(".envelope-card .font-card")?.textContent ?? "";
  host.append(names);
  const opened = openedOn(host);
  host.dataset.opensIn = "5600";
  const dom = host.querySelector(".envelope");
  const [closed, wide] = [emptyView(), emptyView()];
  const shut = [...flat(W, D / 2, -D / 2), v(0, 0.08, 0)];
  const standing = [v(-0.82, 0.95, 0), v(0.82, 0.95, 0), v(-0.86, 0, 0.55), v(0.86, 0, 0.55), v(0, 1.28, -0.1)];
  const source = v(0, 0, 0);
  const covered = () => Math.min(1, window.scrollY / Math.max(1, stage.size.h));
  const frame = ({ t, began, pointer, aspect }: Now): Shown => {
    const s = opened(t);
    const gone = covered();
    viewOf(shut, boxOf(stage.canvas, dom, { left: 0.06, right: 0.94, top: 0.3, bottom: 0.62 }), aspect, 1.1 + pointer.y * 0.16, pointer.x * 0.4 + Math.sin(t * 0.4) * 0.04, closed);
    viewOf(standing, { left: 0.02, right: 0.98, top: 0.24 - gone * 0.14, bottom: Math.min(0.88, Math.max(0.42, 0.94 - gone)) }, aspect, 0.24 - pointer.y * 0.1, pointer.x * 0.6 + Math.sin(t * 0.28) * 0.12 * smooth(5, 8, s), wide);
    between(closed, wide, smooth(1.5, 5, s), camera);
    // It rocks on the water.
    const landing = 1 - smooth(0, 1.2, began);
    body.position.y = landing * 0.35 + Math.sin(t * 1.2) * 0.006;
    body.rotation.set(Math.sin(t * 0.9) * 0.012, landing * -0.35 + Math.sin(t * 0.5) * 0.012, Math.sin(t * 0.75) * 0.012);
    const loose = smooth(0.05, 0.9, s);
    seal.position.set(0, 0.066 + loose * 0.5 + Math.sin(loose * Math.PI) * 0.1, -loose * 0.1);
    seal.rotation.y = t * 0.15 + loose * 4;
    seal.scale.setScalar(Math.max(0.001, 1 - smooth(0.7, 1.25, s)));
    // The last one that was folded is the first to open.
    flaps.forEach((flap, i) => {
      flap.rotation.x = -smooth(0.5 + (3 - i) * 0.3, 1.5 + (3 - i) * 0.3, s) * (Math.PI - 0.09 - i * 0.01);
    });
    const grown = smooth(1.5, 2.6, s);
    lotus.scale.setScalar(Math.max(0.001, grown));
    lotus.visible = grown > 0;
    lotus.position.y = 0.01 + Math.sin(t * 1.2) * 0.006;
    bloom.value = smooth(2, 3.9, s) * (0.97 + Math.sin(t * 0.7) * 0.03);
    const risen = smooth(2.5, 4.9, s);
    pop.raise(risen);
    island.scale.setScalar(Math.max(0.001, smooth(0, 0.3, risen)));
    lawn.scale.copy(island.scale);
    pop.group.position.y = 0.05 + 0.13 * smooth(0, 0.5, risen);
    part(smooth(4.6, 6.2, s) * 0.8);
    sway(t);
    const up = smooth(2.4, 6, s);
    moon.position.set(0.0, -0.7 + up * (aspect > 1 ? 1.62 : 2.2), -3.4);
    moon.lookAt(camera.position);
    glitter.value = up;
    sun.intensity = 1.9 + up * 0.6;
    lamp.intensity = 1.6 + Math.sin(t * 8) * 0.06 + risen * 0.8;
    main.toggleAttribute("data-risen", s > 4);
    main.toggleAttribute("data-covered", gone > 0.3);
    source.copy(moon.position);
    return { source, rays: 0.06 + 0.1 * up };
  };
  time.value = 0;
  return stage.run(frame, () => covered() > 0.97);
}

/** Paper with gold along its edges, for panels and doors. */
const gilded = (kit: Craft, w: number, h: number, ground: string, metal = true) => kit.std(paint(Math.round(768 * Math.min(1, w / h)), Math.round(768 * Math.min(1, h / w)), (c) => {
  const { width, height } = c.canvas;
  c.fillStyle = ground;
  c.fillRect(0, 0, width, height);
  for (let i = 0; i < 1600; i++) {
    c.fillStyle = `rgba(150,110,60,${random() * 0.07})`;
    c.fillRect(random() * width, random() * height, 2 + random() * 8, 1.5);
  }
  c.strokeStyle = "#c8932e";
  for (const [inset, line] of [[10, 5], [20, 2]] as const) {
    c.lineWidth = line;
    c.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  }
  for (const x of [15, width - 15]) for (const y of [15, height - 15]) for (const k of range(8)) {
    c.fillStyle = k % 2 ? "#a8322a" : "#e0a83a";
    c.beginPath();
    c.ellipse(x + Math.cos((k * Math.PI) / 4) * 13, y + Math.sin((k * Math.PI) / 4) * 13, 12, 5, (k * Math.PI) / 4, 0, 7);
    c.fill();
  }
}), { roughness: metal ? 0.8 : 0.92, side: DoubleSide });

// ---- The book: a screen of panels that unfolds to one side.
async function book(site: Site): Promise<Stop> {
  const { stage, kit, shop, page: { host, main } } = site;
  const { scene, camera, sun, all } = stage;
  const pages = [...host.querySelectorAll<HTMLElement>(".book-page")];
  const last = pages.length - 1;
  const words = host.querySelector<HTMLElement>(".book");
  const mirrored = document.documentElement.dir === "rtl" ? -1 : 1;
  surroundings(stage, ["#24123a", "#8a4a58"], ["#ffcf8a", "#ff9a6a", "#ffe8c0", "#c86a8a"]);
  const room = scene.children.at(-1);
  // The screen is long, and the guest goes along it: nothing is far from the middle here.
  scene.fog = null;
  const slab = kit.std(paint(512, 512, (c) => {
    c.fillStyle = "#3a2a33";
    c.fillRect(0, 0, 512, 512);
    for (const y of range(4)) for (const x of range(4)) {
      const tone = 62 + random() * 22;
      c.fillStyle = `rgb(${tone * 1.12},${tone * 0.9},${tone})`;
      c.fillRect(x * 128 + 2, y * 128 + 2, 124, 124);
    }
  }), { roughness: 0.34, metalness: 0.1 });
  slab.map?.repeat.set(24, 9);
  const floor = new Mesh(new PlaneGeometry(40, 15), slab);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const lamp = new PointLight(0xffb060, 1.4, 5, 1.3);
  scene.add(lamp);
  {
    const fallen = new InstancedMesh(kit.flower, kit.petal, 150);
    for (const i of range(150)) fallen.setMatrixAt(i, new Matrix4().compose(v((random() - 0.3) * 24 * mirrored, 0.012, 0.15 + random() ** 1.5 * 2.2), turnY(random() * 6), v(0.045, 0.045, 0.045)));
    fallen.frustumCulled = false;
    scene.add(fallen);
  }

  const { dawn, sea, kites, falls, pond, road, forest, seat } = shop.places;
  const BETWEEN = [sea, kites, falls, pond, road, forest];
  const made = new Map<number, Standing>();
  const THICK = 0.035;
  const layOut = (isUpright: boolean) => {
    const [W, H] = isUpright ? [1, 1.74] : [1.95, 1.1];
    // Where the theater is, and where the words are, from the middle of the panel.
    const window_ = isUpright ? { x: 0, y: H * 0.715, w: W * 0.86, h: H * 0.47 } : { x: -W * 0.235 * mirrored, y: H * 0.5, w: W * 0.47, h: H * 0.86 };
    const paperBox = isUpright ? { x: 0, y: H * 0.24, w: W * 0.94, h: H * 0.43 } : { x: W * 0.25 * mirrored, y: H * 0.5, w: W * 0.45, h: H * 0.94 };
    const group = new Group();
    const face = gilded(kit, W, H, "#fffaf0");
    for (const map of [face.map]) {
      map?.repeat.set(1 / W, 1 / H);
      map?.offset.set(0.5, 0);
    }
    const shape = new Shape();
    for (const [i, [x, y]] of ([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]] as const).entries()) i ? shape.lineTo(x, y) : shape.moveTo(x, y);
    // The opening has the steps of a split gate at its top.
    const hole = new Path();
    const { x: hx, y: hy, w: hw, h: hh } = window_;
    const [l, r, b, t] = [hx - hw / 2, hx + hw / 2, hy - hh / 2, hy + hh / 2];
    const s = Math.min(hw, hh) * 0.055;
    const outline: [number, number][] = [[l, b], [r, b], [r, t - s * 3], [r - s, t - s * 3], [r - s, t - s * 2], [r - s * 2, t - s * 2], [r - s * 2, t - s], [r - s * 3.4, t - s], [r - s * 3.4, t], [l + s * 3.4, t], [l + s * 3.4, t - s], [l + s * 2, t - s], [l + s * 2, t - s * 2], [l + s, t - s * 2], [l + s, t - s * 3], [l, t - s * 3]];
    outline.forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y)));
    const edges = new Timber();
    outline.forEach(([x, y], i) => {
      const [nx, ny] = outline[(i + 1) % outline.length] ?? [x, y];
      edges.box(kit.gold, Math.abs(nx - x) + 0.016, Math.abs(ny - y) + 0.016, THICK + 0.02, (x + nx) / 2, (y + ny) / 2, 0);
    });
    shape.holes.push(hole);
    const sheetShape = new ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false });
    const solid = new BoxGeometry(W, H, THICK);
    solid.translate(0, H / 2, 0);
    const wood = kit.std(kit.wood, { color: new Color(2.3, 1.25, 0.95), roughness: 0.55 });
    const scale = (hw / ACROSS) * 1.04;
    const panels = pages.map((_, i) => {
      const pivot = new Group();
      const panel = new Group();
      panel.position.x = (mirrored * W) / 2;
      pivot.add(panel);
      const frame = new Timber();
      for (const side of [-1, 1]) {
        frame.box(kit.red, 0.03, H + 0.03, THICK + 0.022, side * (W / 2), H / 2, 0);
        frame.box(kit.gold, W, 0.022, THICK + 0.024, 0, side > 0 ? H : 0.011, 0);
      }
      if (i) {
        const board = new Mesh(sheetShape, [face, shop.edge]);
        board.position.z = -THICK / 2;
        panel.add(board);
        edges.into(panel);
      } else {
        // The cover: carved wood, as the boards around a book of palm leaves.
        panel.add(new Mesh(solid, wood));
        for (const [x, y, w, h, turn] of [[0, H - 0.1, W - 0.1, 0.15, 0], [0, 0.1, W - 0.1, 0.15, 0], [-W / 2 + 0.1, H / 2, H - 0.36, 0.13, Math.PI / 2], [W / 2 - 0.1, H / 2, H - 0.36, 0.13, -Math.PI / 2]] as const) kit.sheet(panel, kit.sameSize(kit.carvedGold, w / (h * 2)), w, h, x, y, THICK / 2 + 0.006).rotation.z = turn;
        for (const side of [-1, 1]) {
          frame.box(kit.gold, 0.012, H - 0.36, 0.014, side * (W / 2 - 0.175), H / 2, THICK / 2 + 0.005);
          frame.box(kit.gold, W - 0.35, 0.012, 0.014, 0, H / 2 + side * (H / 2 - 0.185), THICK / 2 + 0.005);
        }
      }
      frame.into(panel);
      shadowed(panel);
      const scenes = new Group();
      scenes.position.set(hx - (isUpright ? 0 : 0.02 * mirrored), b + 0.004, 0);
      // Beside the words the window is not in the middle, and the guest sees more of its outer side.
      scenes.scale.x = isUpright ? 1 : 1.06;
      panel.add(scenes);
      group.add(pivot);
      return { pivot, scenes };
    });
    return { isUpright, W, H, group, panels, paperBox, scale };
  };
  let screen = layOut(stage.canvas.clientWidth <= stage.canvas.clientHeight || window.innerWidth <= window.innerHeight);
  scene.add(screen.group);
  const standsOn = (index: number): Standing => {
    const known = made.get(index);
    if (known) return known;
    const count = last - 2;
    const make = index === last ? seat : index === 1 ? dawn : (BETWEEN[count > BETWEEN.length ? (index - 2) % BETWEEN.length : Math.round(((index - 2) / Math.max(1, count - 1)) * (BETWEEN.length - 1))] ?? sea);
    const standing = make(screen.scale);
    made.set(index, standing);
    screen.panels[index]?.scenes.add(standing.pop.group);
    return standing;
  };

  const current = () => pages.filter((page) => page.hasAttribute("data-turned")).length;
  let target = current();
  new MutationObserver(() => {
    target = current();
  }).observe(host, { subtree: true, attributes: true, attributeFilter: ["data-turned"] });
  let at = target;
  for (const index of [target, target + 1]) if (index >= 1 && index <= last) standsOn(index).pop.raise(1);

  const [here, next] = [emptyView(), emptyView()];
  const source = v(0, 0, 0);
  let [known, wantsWords] = ["", true];
  const greeting = host.querySelector(".book-greeting");
  const buttons = host.querySelector(".steps-nav");
  const LEAN = 0.2;
  const PITCH = 0.05;
  const tints = [new Color(0xffe6c4), new Color(0xfff6e8), new Color(0xffb884), new Color(0xb4c0ff)];
  const spot = v(0, 0, 0);
  const frame = ({ t, step, began, pointer, aspect }: Now): Shown => {
    const isUpright = aspect <= 1;
    if (isUpright !== screen.isUpright) {
      scene.remove(screen.group);
      screen = layOut(isUpright);
      scene.add(screen.group);
      for (const [index, { pop }] of made) {
        pop.group.scale.setScalar(screen.scale);
        screen.panels[index]?.scenes.add(pop.group);
      }
      known = "";
    }
    const gap = target - at;
    at += Math.sign(gap) * Math.min(Math.abs(gap), step * 0.66 * Math.max(1, Math.abs(gap) * 1.25));
    const isMoving = gap !== 0;
    const index = Math.min(last, Math.floor(at));
    const { W, H, panels, paperBox } = screen;

    // Every panel is folded behind the one before it until the guest comes to it.
    const turnOf = (i: number) => {
      const out = i ? smooth(i - 0.95, i - 0.1, at) : 1;
      const own = i ? LEAN : LEAN * smooth(0, 0.8, at);
      return (i % 2 ? 1 : -1) * mirrored * (own + (Math.PI / 2 - 0.02 - own) * (1 - out));
    };
    spot.set(0, 0, 0);
    const views = [here, next];
    const edges = { top: (greeting ? boxOf(stage.canvas, greeting, { left: 0, right: 1, top: 0, bottom: 0.06 }).bottom : 0.03) + 0.02, bottom: boxOf(stage.canvas, buttons, { left: 0, right: 1, top: 0.91, bottom: 1 }).top - 0.02 };
    const box: Box = { left: isUpright ? 0.03 : 0.05, right: isUpright ? 0.97 : 0.95, ...edges };
    panels.forEach(({ pivot }, i) => {
      const turn = turnOf(i);
      pivot.position.copy(spot);
      pivot.rotation.y = turn;
      const which = i - index;
      if (which === 0 || which === 1) {
        const settled = which || i > at ? (i % 2 ? 1 : -1) * mirrored * (i ? LEAN : 0) : turn;
        const way = v(Math.cos(settled) * mirrored, 0, -Math.sin(settled) * mirrored);
        const points = [0, 1].flatMap((side) => [0, H].map((y) => spot.clone().addScaledVector(way, side * W).setY(y)));
        const view = views[which];
        if (view) viewOf(points, box, aspect, PITCH + pointer.y * 0.06, settled + pointer.x * 0.12, view);
      }
      spot.add(v(Math.cos(turn) * W * mirrored, 0, -Math.sin(turn) * W * mirrored));
    });
    if (index >= last) between(here, here, 0, camera);
    else between(here, next, smooth(0.08, 0.92, at - index), camera);
    // Halfway it steps back a little, to see the screen unfold.
    camera.position.z += Math.sin((at - index) * Math.PI) * 0.55;
    camera.position.x += Math.sin(t * 0.3) * 0.02;

    const shape = `${stage.size.w}x${stage.size.h}`;
    if (known !== shape && words) {
      known = shape;
      const still = viewOf(upright(W, H), box, aspect, PITCH, 0, emptyView());
      place(words, "cover", wordsOn(upright(W * 0.72, H * 0.8, H * 0.1, THICK), still, stage.size));
      place(words, "page", wordsOn(upright(paperBox.w, paperBox.h, paperBox.y - paperBox.h / 2, THICK).map((p) => p.setX(p.x + paperBox.x)), still, stage.size));
    }

    for (const [own, { pop, move }] of made) {
      const away = at - own;
      const risen = away >= 0 ? 1 - smooth(0.1, 0.55, away) : smooth(-0.42, 0, away);
      pop.raise(risen);
      if (risen <= 0.002) continue;
      move(t, risen);
      // What is in the theater comes a little out of it.
      pop.group.position.z = -2.1 * screen.scale + 0.07 * smooth(0.5, 1, risen);
      // Not deep, or it would stand in the one behind the next panel.
      pop.group.scale.z = screen.scale * 0.55;
    }
    if (!isMoving) for (const near of [target + 1, target - 1, target]) if (near >= 1 && near <= last && !made.has(near)) {
      const { pop } = standsOn(near);
      pop.raise(0);
      void stage.warm(pop.group);
      break;
    }
    if (isMoving) for (const near of [index, index + 1]) if (near >= 1 && near <= last) standsOn(near);

    const hour = last > 1 ? Math.max(0, at - 1) / (last - 1) : 0;
    const part = Math.min(2.999, hour * 3);
    sun.color.copy(tints[Math.floor(part)] ?? sun.color).lerp(tints[Math.floor(part) + 1] ?? sun.color, part % 1);
    const isNight = smooth(0.6, 1, hour);
    sun.intensity = 2.8 - isNight * 1.1;
    all.intensity = 1.3 - isNight * 0.35;
    const middle = panels[Math.round(at)]?.pivot.position ?? source;
    sun.target.position.set(middle.x + (mirrored * W) / 2, H * 0.5, middle.z);
    sun.target.updateMatrixWorld();
    sun.position.copy(sun.target.position).add(v(-1.1 * mirrored + pointer.x, 1.5, 3));
    lamp.position.copy(sun.target.position).add(v(0.5, 0.2, 1));
    lamp.intensity = 0.5 + isNight * 1.3 + (1 - smooth(0, 1, at)) * 0.6;
    floor.position.x = Math.round(middle.x / 1.667) * 1.667;
    if (room) room.position.copy(camera.position);
    screen.group.scale.y = smooth(0, 0.9, began) * 0.06 + 0.94;
    const shows = Math.abs(gap) < 0.12;
    if (shows !== wantsWords) main.toggleAttribute("data-turning", !shows);
    wantsWords = shows;
    source.copy(sun.target.position);
    return { source, rays: 0.05 };
  };
  return stage.run(frame, () => window.scrollY > host.offsetTop + host.offsetHeight);
}

// ---- The folded card: two doors, and a morning in layers.
async function fold(site: Site): Promise<Stop> {
  const { stage, kit, shop, page: { host, main } } = site;
  const { scene, camera, sun, all } = stage;
  surroundings(stage, ["#f4b9a0", "#ffe3c0"], ["#fff6e0", "#ffd08a", "#ff9a7a", "#ffffff"]);
  const table = new Mesh(new PlaneGeometry(14, 14), kit.std(paint(512, 512, (c) => {
    // A mat of split palm leaf, laid slantwise.
    for (const y of range(16)) for (const x of range(16)) {
      const tone = 186 + random() * 34 - ((x + y) % 4 === 0 ? 34 : 0);
      c.fillStyle = `rgb(${tone},${tone * 0.86},${tone * 0.6})`;
      c.fillRect(x * 32, y * 32, 31, 31);
    }
  }), { roughness: 0.9 }));
  (table.material as MeshStandardMaterial).map?.repeat.set(16, 16);
  table.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  table.receiveShadow = true;
  scene.add(table);
  sun.color.set(0xffe2bc);
  sun.intensity = 2.7;
  sun.position.set(-1.7, 2.9, 2.8);
  all.intensity = 1.35;
  const glow = new PointLight(0xffc070, 0, 4, 1.2);
  glow.position.set(0, 0.9, -0.5);
  scene.add(glow);

  const [W, H] = [1.24, 1.62];
  const photo = host.querySelector<HTMLImageElement>(".fold-back .framed-photo > img, .fold-back img");
  const scale = W / ACROSS;
  // Doors, each with its half of the gate.
  const paper = gilded(kit, W, H, "#fff6e6");
  const inner = kit.pradaOf("#b0453a", 4);
  const doors = [-1, 1].map((side) => {
    const hinge = new Group();
    hinge.position.set((side * W) / 2, 0, 0);
    const shape = new PlaneGeometry(W / 2, H);
    const uv = shape.getAttribute("uv");
    for (const p of range(4)) uv.setX(p, uv.getX(p) / 2 + (side > 0 ? 0.5 : 0));
    const board = new Mesh(new BoxGeometry(W / 2 - 0.002, H, 0.012), shop.edge);
    board.position.set((-side * W) / 4, H / 2, 0);
    const front = new Mesh(shape, paper);
    front.position.set((-side * W) / 4, H / 2, 0.0075);
    const back = new Mesh(new PlaneGeometry(W / 2, H), inner);
    back.position.set((-side * W) / 4, H / 2, -0.0075);
    back.rotation.y = Math.PI;
    hinge.add(board, front, back);
    const relief = new Group();
    // Hills behind the gate, cut where the card opens.
    const hills = ([["#e9b7a0", 0.34, 0.6], ["#b9a06a", 0.22, 2.4], ["#7f9a58", 0.11, 4.2]] as const).map(([tone, tall, phase], i) => {
      const hill = new Shape();
      hill.moveTo(0, 0);
      for (const j of range(17)) hill.lineTo((side * j * (W / 2 - 0.05)) / 16, tall * (0.72 + 0.28 * Math.cos(j * 0.32 + phase * (j / 16))) * (1 - j * 0.012));
      hill.lineTo(side * (W / 2 - 0.05), 0);
      const mesh = shop.cut(hill, tone, 0.008);
      mesh.position.z = i * 0.008;
      return mesh;
    });
    const half = kit.splitGate(0.096)[side > 0 ? 1 : 0];
    half.scale.z = 0.022;
    half.position.z = 0.03;
    relief.add(...hills, half);
    relief.position.set((-side * W) / 2, 0.035, 0.01);
    hinge.add(relief);
    shadowed(hinge);
    scene.add(hinge);
    return { hinge, side };
  });

  // Behind them, one layer behind the other; they move apart as the doors open.
  const layers: { object: Object3D; z: number }[] = [];
  const layer = (object: Object3D, z: number) => {
    scene.add(object);
    layers.push({ object, z });
    return object;
  };
  const arch = (tone: string, wide: number, tall: number, z: number) => {
    const shape = new Shape();
    shape.moveTo(-W / 2, 0);
    shape.lineTo(W / 2, 0);
    shape.lineTo(W / 2, H);
    shape.lineTo(-W / 2, H);
    const hole = new Path();
    hole.moveTo(-wide / 2, 0);
    // The outline of a mountain in steps, as on the gate.
    const STEPS = 5;
    for (const i of range(STEPS)) {
      const [x, y] = [(wide / 2) * (1 - (i / STEPS) * 0.72), tall * (0.46 + (i / STEPS) * 0.54)];
      hole.lineTo(-x, y);
      hole.lineTo(-x + (wide / 2) * 0.06, y + 0.02);
    }
    for (const i of range(STEPS).reverse()) {
      const [x, y] = [(wide / 2) * (1 - (i / STEPS) * 0.72), tall * (0.46 + (i / STEPS) * 0.54)];
      hole.lineTo(x - (wide / 2) * 0.06, y + 0.02);
      hole.lineTo(x, y);
    }
    hole.lineTo(wide / 2, 0);
    shape.holes.push(hole);
    layer(shop.cut(shape, tone, 0.012), z);
  };
  arch("#8f3a4a", 1.02, 1.5, -0.03);
  const front = new Group();
  {
    // Flowers on the first one.
    for (const side of [-1, 1]) {
      const own = new Group();
      const many = new Many();
      for (const [x, y, size] of [[0.1, 0.1, 0.1], [0.21, 0.07, 0.07], [0.07, 0.21, 0.07], [0.29, 0.055, 0.045], [0.055, 0.29, 0.045]] as const) many.add(kit.flower, kit.petal, v(side * (W / 2 - x), H - y, 0.02), new Quaternion().setFromAxisAngle(v(1, 0, 0), Math.PI / 2).premultiply(new Quaternion().setFromAxisAngle(v(0, 0, 1), x * 20)), size);
      for (const i of range(9)) many.add(kit.fan, kit.goldCloth, v(side * (W / 2 - 0.035), 0.12 + i * 0.115, 0.012), new Quaternion().setFromAxisAngle(v(0, 0, 1), (side * Math.PI) / 2), 0.1);
      many.into(own);
      front.add(own);
    }
    layer(front, -0.016);
  }
  arch("#b9564f", 0.93, 1.42, -0.17);
  arch("#dd7f5c", 0.85, 1.35, -0.31);
  arch("#f2a873", 0.78, 1.28, -0.45);
  const sky = new Mesh(new PlaneGeometry(W, H), new MeshBasicMaterial({ map: paint(512, 512, (c) => {
    const wash = c.createRadialGradient(256, 240, 30, 256, 240, 330);
    wash.addColorStop(0, "#fff4c8");
    wash.addColorStop(0.35, "#ffd398");
    wash.addColorStop(1, "#f08f8a");
    c.fillStyle = wash;
    c.fillRect(0, 0, 512, 512);
  }) }));
  sky.position.y = H * 0.5;
  const behind = new Group();
  behind.add(sky);
  layer(behind, -1.15);
  const pop = new PopUp(scale);
  const garden = new Group();
  garden.add(pop.group);
  layer(garden, -0.72);
  pop.group.position.y = 0.01;
  const ground = new Mesh(new BoxGeometry(11.6, 0.14, 11), shop.paper("#5f7436"));
  ground.position.set(0, 0, 1.2);
  ground.receiveShadow = true;
  pop.group.add(ground);
  pop.hinge(shop.ridge(13, 5, 0.9, 1.2, "#d98a86"), 0, -3.6, 0.1);
  pop.hinge(shop.ridge(13, 2.6, 2, 3, "#9a9a5a"), 0, -3, 0.18);
  shop.shrine(pop, 9, -3.1, -1.6, 0.62, 0.3);
  shop.shrine(pop, 9, 3.1, -1.6, 0.62, 0.3);
  const stairs = new Group();
  const stones = new Timber();
  for (const i of range(9)) stones.box(i % 2 ? kit.pale : kit.stone, 2.5 - i * 0.07, 0.26, 0.5, 0, 0.13 + i * 0.26, 3.2 - i * 0.5);
  stones.box(kit.pale, 4.6, 2.4, 2, 0, 1.2, -2);
  stones.into(stairs);
  pop.unfold(stairs, 0.2);
  const poles = new Group();
  const sway = kit.penjors(poles, [-1, 1].map((e) => ({ at: v(e * 3.9, 0, 3.4), turn: e > 0 ? Math.PI : 0, size: 0.86 })));
  pop.unfold(poles, 0.45);
  shop.lanterns(pop, [[-1.7, 3.3], [1.7, 3.3], [-1.6, 1.4], [1.6, 1.4]]);
  const fly = shop.birds(pop, 6, "#fff8ee", -2.2);
  // In the sun: the photo, or the sun itself.
  const disc = new Group();
  const light = new Mesh(new CircleGeometry(3.2, 56), new MeshBasicMaterial({ color: new Color(1.25, 1.1, 0.72) }));
  const rays = new Group();
  for (const i of range(28)) {
    const ray = new Shape();
    ray.moveTo(-0.24, 3.1);
    ray.quadraticCurveTo(-0.1, 3.8, 0.1, 4.3 + (i % 2) * 0.5);
    ray.quadraticCurveTo(0.32, 3.7, 0.24, 3.1);
    const blade = shop.cut(ray, i % 2 ? "#f6c445" : "#e8954a", 0.06);
    blade.rotation.z = (i / 28) * Math.PI * 2;
    rays.add(blade);
  }
  disc.add(rays, light);
  if (photo) {
    const print = new MeshBasicMaterial({ color: 0x8a4a30 });
    const face = new Mesh(new CircleGeometry(2.8, 56), print);
    face.position.z = 0.1;
    disc.add(face);
    stage.photo(photo.currentSrc || photo.src, print, 1);
  }
  disc.position.set(0, 7.7, -2.4);
  pop.group.add(disc);
  pop.add(0.35, (k) => disc.scale.setScalar(Math.max(0.001, k)));

  const opened = openedOn(host);
  host.dataset.opensIn = "3600";
  const inside = host.querySelector<HTMLElement>("#inside");
  const [closed, wide] = [emptyView(), emptyView()];
  const shut = upright(W, H);
  const standing = [...upright(W * 1.03, H), v(0, H, -0.5)];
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
    viewOf(shut, SHUT, aspect, 0.08 + pointer.y * 0.1, pointer.x * 0.24, closed);
    const up = shownAt ? smooth(0, 1.1, t - shownAt) : 0;
    const full: Box = { left: 0.04, right: 0.96, top: under, bottom: 0.93 };
    viewOf(standing, mixBox(full, { left: 0.03, right: 0.97, top: under - 0.02, bottom: aspect > 1 ? 0.63 : 0.52 }, up), aspect, 0.1 - pointer.y * 0.1, pointer.x * 0.5 + Math.sin(t * 0.34) * 0.13 * smooth(3, 6, s), wide);
    between(closed, wide, smooth(0.5, 3, s), camera);
    const shape = `${stage.size.w}x${stage.size.h}`;
    if (words && known !== shape) {
      known = shape;
      place(words, "words", wordsOn(shut, viewOf(shut, SHUT, aspect, 0.08, 0, emptyView()), stage.size));
    }
    // The doors breathe until somebody opens them.
    const peek = s ? 0 : Math.max(0, Math.sin(t * 1.5) - 0.6) * 0.3;
    const open = smooth(0, 2.3, s);
    for (const { hinge, side } of doors) hinge.rotation.y = side * (peek + open * 2.3);
    const apart = smooth(0.5, 2.9, s);
    for (const { object, z } of layers) object.position.z = -0.02 + z * (0.12 + 0.88 * apart);
    // All of it is behind the doors while they are shut.
    sky.scale.set(0.9 + apart * 0.34, 0.96 + apart * 0.06, 1);
    garden.scale.z = 0.08 + 0.92 * apart;
    front.visible = apart > 0;
    front.scale.z = Math.max(0.01, apart);
    const risen = Math.max(smooth(0.5, 3.1, s), 0.04);
    pop.raise(risen);
    sway(t);
    fly(t);
    rays.rotation.z = t * 0.06;
    glow.intensity = 0.4 + peek * 3 + apart * 1.5;
    main.toggleAttribute("data-risen", s > 2.2);
    source.set(0, 0.78, -0.9);
    return { source, rays: 0.06 + peek * 0.4 + 0.14 * apart };
  };
  return stage.run(frame, () => window.scrollY > stage.size.h * 0.98);
}

// ---- The sheet: a long lamak on the water, seen from above. One unit is a hundred pixels of the page.
async function sheet(site: Site): Promise<Stop> {
  const { stage, kit, page: { host, main } } = site;
  const { scene, camera, sun, all, time } = stage;
  const PX = 1 / 100;
  const card = host.querySelector<HTMLElement>(".sheet");
  const drawing = host.querySelector<HTMLElement>(".sheet .scene");
  if (!card) throw new Error("no sheet");
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 40 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.camera.updateProjectionMatrix();
  camera.far = 60;

  // The bed of the pond, with light that dances on it.
  const tint = { value: 0 };
  const shift = { value: 0 };
  const bed = new Mesh(new PlaneGeometry(44, 30), new ShaderMaterial({
    uniforms: { t: time, tint, shift },
    vertexShader: "varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 p; uniform float t, tint, shift; ${WAVES}
      float web(vec2 q) { float a = noise(q + t * .25); float b = noise(q * 1.1 - t * .2 + 7.); return pow(1. - abs(a - b), 14.); }
      void main() { vec2 q = p + vec2(0., -shift); float stones = noise(q * 1.7) * .5 + noise(q * 4.3) * .3 + noise(q * 9.) * .2; vec3 deep = mix(vec3(.01, .11, .12), vec3(.02, .05, .15), tint); vec3 c = mix(deep, deep * 2.6 + vec3(.01, .05, .03), stones); c += mix(vec3(.25, .5, .4), vec3(.3, .36, .6), tint) * (web(q * 1.3) * .55 + web(q * 2.9 + 3.) * .25); gl_FragColor = vec4(c, 1.); }`,
  }));
  bed.position.z = -2.2;
  scene.add(bed);
  const face = new Quaternion().setFromAxisAngle(v(1, 0, 0), Math.PI / 2);
  const KOI = 9;
  const koi = koiOf(kit, time, KOI);
  scene.add(...koi.meshes);

  // Palm leaf, sewn together: cream in the middle, patterns cut out of green and brown along both sides.
  const weave = kit.std(paint(1024, 1024, (c) => {
    c.fillStyle = "#fffbef";
    c.fillRect(0, 0, 1024, 1024);
    for (const i of range(16)) {
      const edge = c.createLinearGradient(i * 64, 0, i * 64 + 64, 0);
      edge.addColorStop(0, "rgba(150,120,50,.16)");
      edge.addColorStop(0.08, "rgba(150,120,50,0)");
      edge.addColorStop(0.9, "rgba(255,255,255,.1)");
      edge.addColorStop(1, "rgba(150,120,50,.1)");
      c.fillStyle = edge;
      c.fillRect(i * 64, 0, 64, 1024);
    }
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = `rgba(170,140,70,${random() * 0.07})`;
      c.fillRect(random() * 1024, random() * 1024, 1.5, 20 + random() * 90);
    }
  }), { roughness: 0.75, transparent: true, opacity: 0.94 });
  const pattern = kit.std(paint(256, 1024, (c) => {
    c.fillStyle = "#2f6a3a";
    c.fillRect(0, 0, 256, 1024);
    for (const i of range(4)) {
      const y = i * 256 + 128;
      for (const [r, tone] of [[112, "#f3e2a0"], [90, "#8f3a2b"], [70, "#f3e2a0"], [46, "#2f6a3a"], [26, "#f6c445"]] as const) {
        c.fillStyle = tone;
        c.beginPath();
        // Steps instead of slanted lines, as somebody cuts them out of a leaf.
        for (const [sx, sy] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) {
          const corner = range(5).map((k) => [(k / 4) * r, r - (k / 4) * r] as const);
          for (const [a, b] of sx === sy ? corner : [...corner].reverse()) c.lineTo(128 + sx * a, y - sy * b);
        }
        c.fill();
      }
    }
    for (const x of [0, 236]) {
      c.fillStyle = "#f3e2a0";
      c.fillRect(x, 0, 20, 1024);
      c.fillStyle = "#8f3a2b";
      for (const i of range(32)) c.fillRect(x + 5, i * 32 + 6, 10, 18);
    }
  }), { roughness: 0.75 });
  const cloth = new Group();
  const middle = new Mesh(new PlaneGeometry(1, 1), weave);
  const sides = [-1, 1].map((side) => ({ side, mesh: new Mesh(new PlaneGeometry(1, 1), pattern) }));
  const shadow = new Mesh(new PlaneGeometry(1, 1), kit.dark);
  shadow.castShadow = true;
  (shadow.material as MeshStandardMaterial).colorWrite = false;
  (shadow.material as MeshStandardMaterial).depthWrite = false;
  cloth.add(middle, shadow, ...sides.map(({ mesh }) => mesh));
  for (const mesh of [middle, ...sides.map((one) => one.mesh)]) mesh.receiveShadow = true;
  scene.add(cloth);
  const ends = new Group();
  const foot = new Group();
  scene.add(ends, foot);

  // Leaves and flowers that float, more of them at the top; some lie over the edge of the sheet.
  const open = { value: 0 };
  const garden = new Group();
  const flowers = range(26).map((i) => ({ x: (i % 2 ? 1 : -1) * (0.15 + (i % 5) * 0.62 + random() * 0.3), y: -0.4 + i * 1.9 - (i < 8 ? i * 1.25 : 9.5), size: 0.34 + (i % 4) * 0.09, tone: ["#f08fae", "#fbe4ec", "#e8709a", "#ffd9c0"][i % 4] ?? "#f08fae" }));
  const TALL = flowers.at(-1)?.y ?? 30;
  const beds = [-1, 1].map((side) => {
    const own = flowers.filter(({ x }) => Math.sign(x) === side);
    const group = new Group();
    const turned = new Group();
    turned.quaternion.copy(face);
    turned.add(kit.lotuses(own.map(({ x, y, size, tone }) => ({ at: v(x, 0.05, y), size, tone })), open));
    kit.pads(turned, own.flatMap(({ x, y, size }) => [v(x + side * 0.42, 0, y + 0.3), v(x - side * 0.25, 0.012, y + 0.42), v(x + side * 0.15, 0.022, y - 0.4 - size * 0.3)]), [0.42, 0.34, 0.5, 0.28]);
    group.add(turned);
    garden.add(group);
    return { side, group };
  });
  scene.add(garden);
  // One great flower where the drawing of the page was.
  const great = { value: 0 };
  const heart = new Group();
  const inner = new Group();
  inner.quaternion.copy(face);
  inner.add(kit.lotuses([{ at: v(0, 0.1, 0), size: 1, tone: "#ec6f9c" }], great, [[13, 1, 1], [12, 0.86, 0.9], [10, 0.68, 0.72], [8, 0.5, 0.5]]));
  {
    const many = new Many();
    for (const i of range(16)) many.add(kit.flower, kit.petal, v(Math.cos(i * 0.3927) * 1.16, 0.06, Math.sin(i * 0.3927) * 1.16), turnY(i * 1.7), 0.15);
    for (const i of range(20)) many.add(kit.strip, kit.palmLeaf, v(Math.cos(i * 0.314) * 0.7, 0.03, Math.sin(i * 0.314) * 0.7), turnY(-i * 0.314 - Math.PI / 2).multiply(new Quaternion().setFromAxisAngle(v(1, 0, 0), 1.35)), v(1.5, 0.95, 1));
    many.into(inner);
  }
  heart.add(inner);
  scene.add(heart);

  const page = { left: 0, width: 1, top: 0, height: 1, seen: 0, flower: 0, flowerTall: 1 };
  const measure = () => {
    const [own, ground, spot] = [card.getBoundingClientRect(), host.getBoundingClientRect(), drawing?.getBoundingClientRect()];
    Object.assign(page, { left: own.left - ground.left, width: own.width, top: own.top - ground.top, height: own.height, flower: (spot ? (spot.top + spot.bottom) / 2 : own.top) - ground.top, flowerTall: spot?.height ?? 200 });
    page.seen = stage.canvas.getBoundingClientRect().top - ground.top;
  };
  const isBack = host.querySelector(".alert") !== null || window.location.hash !== "";
  const source = v(0, 0, 0);
  const at = v(0, 0, 0);
  const fringe = { wide: 0 };
  const swimmers = range(KOI).map((i) => ({ x: 0, y: 0, a: i * 1.3, size: 0.42 + (i % 3) * 0.12, own: random() * 10 }));
  let [scrolledBefore, shown] = [0, ""];
  const frame = ({ t, step, began, pointer, aspect }: Now): Shown => {
    const { w, h } = stage.size;
    measure();
    const scrolled = Math.max(0, page.seen);
    const distance = ((h * PX) / 2) / HALF_VIEW;
    camera.position.set(0, 0, distance);
    camera.rotation.set(0, 0, 0);
    camera.aspect = aspect;
    const up = (y: number) => (h / 2 - (y - scrolled)) * PX;
    const wide = page.width * PX;
    const x = (page.left + page.width / 2 - w / 2) * PX;
    const [start, end] = [page.top, page.top + page.height];
    const risen = isBack ? 1 : smooth(0.9, 2.5, began);
    const float = Math.sin(t * 0.8) * 0.02;
    // It comes up from under the water.
    cloth.position.z = -1.9 * (1 - risen) + float * 0.5;
    weave.opacity = 0.94 * (0.25 + 0.75 * risen);
    const [from, to] = [Math.max(start, scrolled - 160), Math.max(start + 1, Math.min(end, scrolled + h + 160))];
    const tall = Math.max(0.01, (to - from) * PX);
    const rim = Math.min(0.5, Math.max(0.16, wide * 0.045));
    middle.scale.set(wide - rim * 1.8, tall, 1);
    middle.position.set(x, up((from + to) / 2), 0);
    shadow.scale.set(wide, tall, 1);
    shadow.position.set(x, up((from + to) / 2), -0.1);
    for (const { side, mesh } of sides) {
      mesh.scale.set(rim, tall, 1);
      mesh.position.set(x + (side * (wide - rim)) / 2, up((from + to) / 2), 0.01);
    }
    for (const [map, tile, across] of [[weave.map, 5, (wide - rim * 1.8) / 5], [pattern.map, rim * 4, 1]] as const) {
      map?.repeat.set(across, tall / tile);
      map?.offset.set(0, (-to * PX) / tile);
    }
    // Only when it changes: every time, the whole sheet is styled again.
    const seen = risen.toFixed(3);
    if (seen !== shown) card.style.setProperty("--risen", seen);
    shown = seen;
    if (Math.abs(fringe.wide - wide) > 0.02) {
      fringe.wide = wide;
      for (const [parent, way] of [[ends, 1], [foot, -1]] as const) {
        parent.clear();
        const count = Math.floor(wide / 0.24);
        const leaves = new Many();
        const down = new Quaternion().setFromAxisAngle(v(0, 0, 1), way > 0 ? Math.PI : 0);
        for (const i of range(count)) {
          const px = (i - (count - 1) / 2) * 0.24;
          leaves.add(kit.strip, kit.palmLeaf, v(px, 0, 0.02), down, v(1.9, way > 0 ? 0.42 : 0.9 + (i % 2) * 0.3, 0.35));
          if (i % 2 === 0) leaves.add(kit.fan, i % 4 ? kit.goldCloth : kit.palmLeaf, v(px + 0.12, 0, 0.05), down, 0.62);
        }
        leaves.into(parent);
        const bar = new Timber();
        bar.box(kit.gold, wide + 0.12, 0.09, 0.07, 0, 0, 0.05);
        bar.box(kit.red, wide + 0.1, 0.05, 0.08, 0, way * 0.07, 0.05);
        bar.into(parent);
      }
      void stage.warm(ends);
      void stage.warm(foot);
    }
    ends.position.set(x, up(start), cloth.position.z);
    foot.position.set(x, up(end), cloth.position.z);

    // Water plants move away from the middle as the sheet comes up.
    const moved = scrolled * PX;
    open.value = 0.35 + 0.65 * smooth(1.2, 3.2, began);
    for (const { side, group } of beds) {
      const edge = x + side * (wide / 2 + (w > 900 ? 0.5 : 0.02));
      group.position.set(side * (1 - risen) * -wide * 0.34 + (edge - 0) * (0.35 + 0.65 * risen) + Math.sin(t * 0.4 + side) * 0.05, up(0) - moved * -0.06 - 0.5, 0.06);
      // A long page comes by the same flowers again.
      const lowest = -(moved * 0.94) / TALL;
      group.position.y -= Math.max(0, Math.floor(-lowest)) * TALL;
      group.scale.setScalar(w > 900 ? 1.25 : 0.72);
      group.rotation.z = Math.sin(t * 0.3 + side * 2) * 0.015;
    }
    const size = Math.min(page.flowerTall * PX * 0.47, wide * 0.3);
    great.value = smooth(2, 4, began) * (0.96 + Math.sin(t * 0.6) * 0.04);
    heart.scale.setScalar(Math.max(0.001, size * smooth(1.6, 3, began)));
    heart.position.set(x, up(page.flower), 0.05 + float);
    heart.rotation.set(-0.24 - pointer.y * 0.5, pointer.x * 0.6 + Math.sin(t * 0.4) * 0.06, t * 0.02);
    heart.visible = Math.abs(heart.position.y) < h * PX;

    const jump = (scrolled - scrolledBefore) * PX;
    scrolledBefore = scrolled;
    const [half, high] = [(w * PX) / 2 + 1.2, (h * PX) / 2 + 1.2];
    swimmers.forEach((one, i) => {
      if (began < 0.1) Object.assign(one, { x: Math.cos(i * 2.4) * half * 0.8, y: Math.sin(i * 2.4) * high * 0.8 });
      // They look for the edges, where they can be seen, and come to the mouse.
      one.a += Math.sin(t * 0.5 + one.own * 3) * step * 0.7;
      const want = Math.atan2(Math.sin(t * 0.13 + one.own) * high * 0.8 - one.y, (i % 2 ? 1 : -1) * Math.min(half - 1, wide / 2 + 0.35) * Math.cos(t * 0.09 + one.own * 2) - pointer.x * 2 - one.x);
      const off = Math.atan2(Math.sin(want - one.a), Math.cos(want - one.a));
      one.a += off * step * 0.55;
      const pace = (0.5 + Math.sin(t * 0.8 + one.own) * 0.2) * (1 + Math.min(3, Math.abs(jump) * 30));
      one.x += Math.cos(one.a) * pace * step;
      one.y += Math.sin(one.a) * pace * step + jump * 0.8;
      if (one.y > high) one.y -= high * 2;
      if (one.y < -high) one.y += high * 2;
      koi.set(i, at.set(one.x, one.y, -1.15 - (i % 3) * 0.15), one.a + Math.PI / 2, one.size, face);
    });

    const along = scrolled / Math.max(1, page.height);
    tint.value = along;
    shift.value = -moved * 0.85;
    sun.position.set(-4 + along * 7 + pointer.x * 4, 5.5, 9);
    sun.target.position.set(0, 0, 0);
    sun.color.setRGB(1, 0.93 - along * 0.06, 0.8 + along * 0.06);
    sun.intensity = 2.9;
    all.intensity = 2.05;
    main.toggleAttribute("data-risen", risen >= 1);
    source.set(-6, 8, 0);
    return { source, rays: 0.03 };
  };
  return stage.run(frame);
}

const FORMATS = { envelope, fold, book, sheet };
export async function start(page: PopUpPage): Promise<Stop> {
  const make = FORMATS[page.main.dataset.format as keyof typeof FORMATS];
  if (!make) throw new Error(page.main.dataset.format);
  const isPaper = make === book || make === sheet;
  const stage = makeStage(page, { ...FILM, exposure: isPaper ? 1.14 : FILM.exposure, edge: isPaper ? 0.4 : FILM.edge });
  const kit = craft(stage.time);
  return make({ stage, kit, shop: paperShop(kit, stage), page });
}

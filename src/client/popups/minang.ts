import { BoxGeometry, type BufferGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, type MeshStandardMaterial, type Object3D, PlaneGeometry, PointLight, Shape, ShapeGeometry, TorusGeometry, Vector2, type Vector3 } from "three";
import { HALF_VIEW, paint, random, range, smooth, Timber, v } from "../tours/kit";
import { craft, fern } from "../tours/minang-kit";
import { ACROSS, type Craft, paperShop, type PaperShop, SKIES, type Standing } from "./minang-scenes";
import { boxOf, flat, mixBox, openedOn, place, shadowed, sky, surroundings } from "./paper";
import { between, type Box, emptyView, makeStage, PopUp, type PopUpPage, type Shown, type Stage, type Stop, type View, viewOf, wordsOn } from "./stage";

/**
 * T-139: the Minang theme on paper. Every format has a movement, a light and a place of its own: an envelope of songket in the
 * evening, out of which a house with lit windows rises; a pop-up book that goes from morning to night, with another place on every
 * page; a folded card in the morning sun, whose fold becomes a valley; and a cloth that is unrolled on a carved wall.
 */
type Site = { stage: Stage; kit: Craft; shop: PaperShop; page: PopUpPage };
const FILM = { glowsFrom: 1.15, glow: 0.2, exposure: 1, edge: 0.55 };
/** What the cards lie on. */
function table({ stage, kit }: Site, tone: Color): void {
  const wood = kit.wood.clone();
  wood.repeat.set(9, 2.6);
  wood.rotation = Math.PI / 2;
  const top = new Mesh(new PlaneGeometry(14, 14), kit.std(wood, { color: tone, roughness: 0.55 }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = -0.02;
  top.receiveShadow = true;
  stage.scene.add(top);
}

/** Songket for a cover: shoots of gold along the edges and a fern in the middle band. */
const wrapper = (kit: Craft, ground: string) => paint(1024, 1024, (c) => {
  c.fillStyle = ground;
  c.fillRect(0, 0, 1024, 1024);
  for (let row = 0; row < 16; row++) for (let i = 0; i < 16; i++) {
    const [x, y] = [i * 64 + (row % 2 ? 32 : 0), row * 64 + 32];
    for (const [r, tone] of [[15, kit.GOLD], [9, ground], [4.5, "#fff0c2"]] as const) {
      c.fillStyle = tone;
      c.beginPath();
      c.moveTo(x, y - r * 1.25);
      c.lineTo(x + r, y);
      c.lineTo(x, y + r * 1.25);
      c.lineTo(x - r, y);
      c.fill();
    }
  }
});

/** A card of two halves. `open(k)`: the upper half stands up at the far edge and becomes the sky. */
function foldedCard({ kit, shop }: Site, wide: number, deep: number, cover: MeshStandardMaterial, inner: MeshStandardMaterial) {
  const THICK = 0.012;
  const group = new Group();
  const base = new Mesh(new BoxGeometry(wide, THICK, deep), shop.edge);
  base.position.set(0, THICK / 2, deep / 2);
  const lid = new Group();
  lid.position.y = THICK;
  const half = new Mesh(new BoxGeometry(wide, THICK, deep), shop.edge);
  half.position.set(0, THICK / 2, deep / 2);
  const front = new Mesh(new PlaneGeometry(wide, deep), cover);
  front.rotation.x = -Math.PI / 2;
  front.position.set(0, THICK + 0.001, deep / 2);
  const inside = new Mesh(new PlaneGeometry(wide, deep), inner);
  // Seen once the lid stands: its foot is the fold.
  inside.rotation.set(Math.PI / 2, 0, 0);
  inside.position.set(0, -0.001, deep / 2);
  inner.side = DoubleSide;
  lid.add(half, front, inside);
  shadowed(lid);
  base.receiveShadow = base.castShadow = true;
  const rim = new Timber();
  for (const side of [-1, 1]) {
    rim.box(kit.gold, 0.008, 0.004, deep - 0.05, side * (wide / 2 - 0.025), THICK + 0.002, deep / 2);
    rim.box(kit.gold, wide - 0.05, 0.004, 0.008, 0, THICK + 0.002, deep / 2 + side * (deep / 2 - 0.025));
  }
  rim.into(lid);
  group.add(base, lid);
  return { group, lid, open: (k: number) => {
    lid.rotation.x = -k * (Math.PI / 2 + 0.06);
  } };
}

// ---- The envelope.
async function envelope(site: Site): Promise<Stop> {
  const { stage, kit, shop, page: { host, main } } = site;
  const { scene, camera, sun, all } = stage;
  table(site, new Color(1.15, 0.72, 0.5));
  surroundings(stage, ["#150b1c", "#4a2115"], ["#ffb45a", "#ff8a3c", "#ffd9a0", "#c8502e"]);
  sun.color.set(0xffb070);
  sun.intensity = 2.3;
  sun.position.set(-2.2, 2.9, 1.7);
  all.intensity = 0.85;
  const lamp = new PointLight(0xffa850, 2.4, 6, 1.4);
  lamp.position.set(0.9, 0.9, 0.7);
  scene.add(lamp);

  const [W, D] = [1.5, 1.02];
  const silk = (map: ReturnType<typeof paint>) => kit.std(map, { roughness: 0.62, metalness: 0.12, side: DoubleSide });
  const cloth = wrapper(kit, kit.CLOTH);
  cloth.repeat.set(1.15, 1.15);
  const [outer, lining] = [silk(cloth), kit.std(paint(1024, 512, fern({ ground: "#e3b04b", vine: "#8a1a20", leaf: "#a8641a", flower: "#fff1d0", line: "#5e0d15" })), { roughness: 0.5, metalness: 0.25, side: DoubleSide })];
  const body = new Group();
  const back = new Mesh(new BoxGeometry(W, 0.008, D), outer);
  back.position.y = 0.002;
  const inner = new Mesh(new PlaneGeometry(W - 0.02, D - 0.02), lining);
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.008;
  body.add(back, inner);
  const sheetOf = (points: readonly (readonly [number, number])[], deep: number) => {
    const shape = new Shape();
    points.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
    const mesh = new Mesh(new ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false }), outer);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };
  const trim = (parent: Object3D, points: readonly Vector3[]) => points.slice(1).forEach((b, i) => {
    const a = points[i] ?? b;
    const cord = new Mesh(new CylinderGeometry(0.007, 0.007, a.distanceTo(b), 8), kit.brass);
    cord.position.copy(a).add(b).multiplyScalar(0.5);
    cord.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
    cord.castShadow = true;
    parent.add(cord);
  });
  const sides = sheetOf([[-W / 2, -D / 2], [-0.02, 0.03], [0.02, 0.03], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]], 0.006);
  sides.position.y = 0.05;
  const foot = sheetOf([[-W / 2, D / 2], [-0.06, -0.01], [0.06, -0.01], [W / 2, D / 2]], 0.005);
  foot.position.y = 0.058;
  const walls = new Timber();
  walls.box(outer, W, 0.052, 0.008, 0, 0.028, D / 2);
  for (const side of [-1, 1]) walls.box(outer, 0.008, 0.052, D, (side * W) / 2, 0.028, 0);
  walls.into(body);
  body.add(sides, foot);
  trim(body, [v(-W / 2, 0.064, D / 2), v(-0.06, 0.064, -0.01), v(0.06, 0.064, -0.01), v(W / 2, 0.064, D / 2)]);
  trim(body, [v(-W / 2, 0.056, -D / 2), v(-W / 2, 0.056, D / 2), v(W / 2, 0.056, D / 2), v(W / 2, 0.056, -D / 2)]);
  const flap = new Group();
  flap.position.set(0, 0.066, -D / 2);
  const TIP = D * 0.62;
  const upper = sheetOf([[-W / 2, 0], [W / 2, 0], [0.05, TIP], [-0.05, TIP]], 0.006);
  const under = new Mesh(new ShapeGeometry(new Shape([[-W / 2 + 0.02, 0], [W / 2 - 0.02, 0], [0.04, -TIP + 0.02], [-0.04, -TIP + 0.02]].map(([x = 0, y = 0]) => new Vector2(x, y)))), lining);
  under.rotation.x = -Math.PI / 2;
  under.position.y = -0.003;
  flap.add(upper, under);
  trim(flap, [v(-W / 2, 0.008, 0), v(-0.05, 0.008, TIP), v(0.05, 0.008, TIP), v(W / 2, 0.008, 0)]);
  body.add(flap);
  shadowed(body);
  scene.add(body);

  // The seal, which breaks along the middle.
  const halves = [-1, 1].map((side) => {
    const half = new Group();
    const disc = new Mesh(new CylinderGeometry(0.125, 0.135, 0.03, 30, 1, false, side > 0 ? 0 : Math.PI, Math.PI), kit.brass);
    const ring = new Mesh(new TorusGeometry(0.1, 0.008, 8, 30, Math.PI), kit.redwood);
    ring.rotation.set(-Math.PI / 2, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    ring.position.y = 0.016;
    const sign = new Shape();
    sign.moveTo(0, -0.045);
    sign.lineTo(side * 0.045, -0.045);
    sign.lineTo(side * 0.05, 0);
    sign.lineTo(side * 0.085, 0.055);
    sign.quadraticCurveTo(side * 0.045, 0.022, 0, 0.02);
    const mark = new Mesh(new ExtrudeGeometry(sign, { depth: 0.008, bevelEnabled: false }), kit.std(null, { color: 0x8a1a20, roughness: 0.5, side: DoubleSide }));
    mark.rotation.x = -Math.PI / 2;
    mark.position.y = 0.014;
    half.add(disc, ring, mark);
    shadowed(half);
    scene.add(half);
    return { half, side };
  });
  const SEAL = v(0, 0.088, -D / 2 + TIP - 0.06);

  // The card, with the evening in it.
  const [CW, CD] = [1.36, 0.88];
  const scale = (CW / ACROSS) * 0.97;
  const evening = kit.std(sky({ ...SKIES.DUSK, top: "#141a4c", low: "#e8804c", sun: [0.3, 0.74, 0.055, "#fff4d2"], stars: 90, clouds: "#5d4580" }, CW / CD), { roughness: 0.95 });
  const cover = wrapper(kit, "#fbf0d8");
  const card = foldedCard(site, CW, CD, silk(cover), evening);
  scene.add(card.group);
  const pop = new PopUp(scale);
  pop.group.position.set(0, 0.013, CD * 0.53);
  card.group.add(pop.group);
  shop.ground(pop, "#3c5a46", 11.6, 7.6, 0);
  pop.hinge(shop.ridge(11.4, 3, 1.6, 0.8, "#4a3f6e"), 0, -3.7, 0.1);
  pop.hinge(shop.ridge(11.4, 1.7, 2.4, 2, "#2e4a4a"), 0, -3.45, 0.18);
  const { leaves } = shop.house(pop, 0.56, -0.2, 0.2, 0.7);
  shop.trees(pop, [[-4.7, -1.5, 4.6], [4.9, -1.9, 5], [-5.2, 1.3, 3.2], [5.2, 1.1, 3.4]]);
  shop.flagsAt(pop, [[2.3, 2], [3.1, 2.6]]);
  const torches = [-1, 1].flatMap((side) => range(3).map((i) => v(side * (1.15 + i * 0.14), 0.34, 2.2 + i * 0.6)));
  const glows = shop.candles(pop, scale, torches.map((at) => ({ at, size: 0.42 })));
  // Lanterns go up into the evening.
  const paperLamp = shop.glass(0.95);
  const lanterns = range(9).map((i) => {
    const lantern = new Mesh(new CylinderGeometry(0.2, 0.15, 0.42, 10), paperLamp);
    pop.group.add(lantern);
    return { lantern, x: (random() - 0.5) * 9.5, z: -2.6 + random() * 3.5, from: i * 0.9 };
  });

  // Their names stand in the sky above the house until the page has come up.
  const names = document.createElement("p");
  names.className = "popup-names font-card";
  names.ariaHidden = "true";
  names.textContent = host.querySelector(".envelope-card .font-card")?.textContent ?? "";
  host.append(names);
  const opened = openedOn(host);
  // The card is there, and the camera has come down to it.
  const OPENS_IN_S = 5.8;
  host.dataset.opensIn = String(OPENS_IN_S * 1000);
  const dom = host.querySelector(".envelope");
  const closed: View = emptyView();
  const wide: View = emptyView();
  const shut = [...flat(W, D / 2, -D / 2), v(0, 0.1, 0)];
  const standing = [v(-CW / 2, CD + 0.1, -CD / 2), v(CW / 2, CD + 0.1, -CD / 2), v(-CW / 2, 0, CD / 2 - 0.05), v(CW / 2, 0, CD / 2 - 0.05)];
  const source = v(0, 0, 0);
  const covered = () => Math.min(1, window.scrollY / Math.max(1, stage.size.h));
  const frame = ({ t, began, pointer, aspect }: Parameters<Parameters<Stage["run"]>[0]>[0]): Shown => {
    const s = opened(t);
    const box = boxOf(stage.canvas, dom, { left: 0.06, right: 0.94, top: 0.3, bottom: 0.62 });
    viewOf(shut, box, aspect, 1.02 + pointer.y * 0.16, pointer.x * 0.4 + Math.sin(t * 0.5) * 0.05, closed);
    const gone = covered();
    viewOf(standing, { left: 0.04, right: 0.96, top: 0.17 - gone * 0.09, bottom: Math.min(0.9, Math.max(0.4, 0.97 - gone)) }, aspect, 0.24 - pointer.y * 0.1, pointer.x * 0.5 + Math.sin(t * 0.3) * 0.09 * smooth(5, 8, s), wide);
    between(closed, wide, smooth(1.9, 5.2, s), camera);
    // It comes down onto the table, and breathes until it is opened.
    const landing = 1 - smooth(0, 1.1, began);
    body.position.y = landing * 0.5 + (s ? 0 : (1 + Math.sin(t * 1.3)) * 0.008);
    body.rotation.y = landing * 0.3;
    const broken = smooth(0.1, 0.95, s);
    for (const { half, side } of halves) {
      half.position.copy(SEAL).add(v(side * broken * 0.75, body.position.y + Math.sin(broken * Math.PI) * 0.3 - broken * 0.07, broken * 0.4));
      half.rotation.set(0, side * broken * -1.6, side * broken * -2.9);
      half.scale.setScalar(Math.max(0.001, 1 - smooth(0.75, 1.3, s)));
    }
    flap.rotation.x = -smooth(0.55, 1.4, s) * (Math.PI - 0.06);
    const [out, home] = [smooth(1.15, 2.1, s), smooth(2, 3, s)];
    card.group.position.set(0, 0.016 + body.position.y + out * 0.06 + Math.sin(home * Math.PI) * 0.35, -CD / 2 - out * 1.08 * (1 - home) + 0.02);
    const open = smooth(2.75, 4.2, s);
    card.open(open);
    card.lid.scale.setScalar(1);
    const risen = smooth(2.85, 5, s);
    pop.raise(risen);
    glows.lit.value = smooth(0.85, 1, risen);
    leaves.forEach((leaf, i) => {
      leaf.rotation.y = (i ? 1 : -1) * smooth(4.7, 6, s) * 1.9;
    });
    for (const { lantern, x, z, from } of lanterns) {
      const up = ((t * 0.5 + from) % 8) / 8;
      lantern.position.set(x + Math.sin(t * 0.5 + from) * 0.3, 2.2 + up * 12, z);
      lantern.scale.setScalar(Math.max(0.001, smooth(4.4, 5.4, s) * Math.sin(up * Math.PI) ** 0.4));
    }
    lamp.intensity = 2.4 + Math.sin(t * 8) * 0.08 + Math.sin(t * 13) * 0.06;
    sun.intensity = 2.3 - risen * 1.2;
    main.toggleAttribute("data-risen", s > 4);
    main.toggleAttribute("data-covered", gone > 0.3);
    source.set(0, 0.2, 0);
    return { source, rays: 0.1 * risen };
  };
  return stage.run(frame, () => covered() > 0.97);
}

// ---- The folded card.
async function fold(site: Site): Promise<Stop> {
  const { stage, kit, shop, page: { host, main } } = site;
  const { scene, camera, sun, all } = stage;
  table(site, new Color(3.1, 2.5, 1.8));
  surroundings(stage, ["#a9cfa0", "#f3dcae"], ["#fff6cf", "#7fb56a", "#d8ee9a", "#ffffff", "#5c9a58"]);
  sun.color.set(0xfff0cf);
  sun.intensity = 3;
  sun.position.set(2.3, 2.8, 1.9);
  all.intensity = 1.15;
  // A palm outside the picture: its shadow moves over the table.
  const shade = new Group();
  kit.palms(shade, [[0, 0, 0.5]]);
  shade.scale.setScalar(0.3);
  shade.position.set(1.15, 1.2, 1.5);
  // Only its shadow is there.
  shade.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    part.material = (part.material as MeshStandardMaterial).clone();
    part.material.colorWrite = part.material.depthWrite = false;
  });
  scene.add(shade);

  const [W, D] = [1.25, 1.34];
  const scale = (W / ACROSS) * 0.97;
  const photo = host.querySelector<HTMLImageElement>(".fold-back .framed-photo > img, .fold-back img");
  const morning = kit.std(sky({ ...SKIES.DAWN, sun: [0, 0.6, photo ? 0.27 : 0.15, "#fff0b8"] }, W / D), { roughness: 0.95 });
  const map = paint(1024, 1024, (c) => {
    const ground = c.createLinearGradient(0, 0, 0, 1024);
    ground.addColorStop(0, "#fff6e0");
    ground.addColorStop(1, "#fbe3bd");
    c.fillStyle = ground;
    c.fillRect(0, 0, 1024, 1024);
  });
  const card = foldedCard(site, W, D, kit.std(map, { roughness: 0.9 }), morning);
  card.group.position.z = -D / 2;
  scene.add(card.group);
  // The valley and its house are already there on the cover, as a relief.
  const relief = new Group();
  const layers = [shop.ridge(11, 3.4, 1.4, 0.6, "#9cc3a0"), shop.ridge(11, 2.3, 2, 2.4, "#6aa05c"), shop.ridge(11, 1.3, 2.4, 4, "#c8323a")];
  layers.forEach((layer, i) => {
    layer.position.set(0, -i * 0.02, i * 0.1);
    relief.add(layer);
  });
  const small = new Group();
  kit.house(small);
  small.scale.set(0.44, 0.44, 0.035);
  small.position.set(0, 0.9, 0.24);
  relief.add(small);
  relief.scale.setScalar(scale);
  relief.rotation.x = -Math.PI / 2;
  relief.position.set(0, 0.014, D - 0.045);
  card.lid.add(relief);

  const pop = new PopUp(scale);
  pop.group.position.set(0, 0.013, D * 0.385);
  card.group.add(pop.group);
  shop.ground(pop, "#86a94e", 11.5, 8.8, 0.3);
  pop.hinge(shop.ridge(11.4, 4.4, 1.3, 1.1, "#8fbdb0"), 0, -4.2, 0.05);
  pop.hinge(shop.ridge(11.4, 3, 2.1, 3, "#5d9a66"), 0, -3.9, 0.12);
  // The fold becomes steps with water between them.
  const STEPS = ["#c9bf55", "#7aa845", "#9dbb4b", "#5f9640"];
  STEPS.forEach((color, i) => {
    const [wide, deep] = [10.8 - i * 1.5, 1.35];
    const box = new Mesh(new BoxGeometry(wide, 0.55, deep), [shop.edge, shop.edge, shop.paper(color), shop.edge, kit.carvedRed, shop.edge]);
    shadowed(box);
    pop.group.add(box);
    pop.add(0.12 + (3 - i) * 0.12, (k) => {
      box.scale.y = Math.max(0.01, k * (i + 1));
      box.position.set(0, (0.55 * k * (i + 1)) / 2 + 0.1, 2 - i * 1.3);
    });
  });
  const { all: house, leaves } = shop.house(pop, 0.42, -2, 0.4);
  pop.add(0.4, (k) => {
    house.position.y = 2.2 * k;
  });
  const hut = kit.barn();
  const other = kit.barn();
  for (const [barn, x] of [[hut, -3.5], [other, 3.5]] as const) {
    barn.position.set(x, 0.1, -1);
    pop.unfold(barn, 0.5, 0.75);
  }
  const gate = new Group();
  const shades = [-4.9, 4.9].flatMap((x) => ([[2.7, 2.4], [0.9, 3.2]] as const).map(([z, tall]) => shop.umbrellaOn(gate, 0.62, tall, x, z)));
  pop.unfold(gate, 0.55);
  const fly = shop.birds(pop, 6, "#fff8ea", -2.6);
  if (photo) {
    // In the sun, under a roof of its own.
    const frame = new Group();
    const print = new MeshBasicMaterial({ color: 0x3a1a14 });
    const [w, h] = [2.9, 3.3];
    const face = new Mesh(new PlaneGeometry(w, h), print);
    face.position.z = 0.06;
    const bars = new Timber();
    for (const side of [-1, 1]) {
      bars.box(kit.gold, 0.18, h + 0.36, 0.14, side * (w / 2 + 0.09), 0, 0.05);
      bars.box(kit.gold, w, 0.18, 0.14, 0, side * (h / 2 + 0.09), 0.05);
    }
    bars.into(frame);
    for (const [size, lift, look] of [[1, 0.06, kit.gold], [0.84, 0.09, kit.velvet]] as const) {
      const top = new Mesh(kit.gonjong, look);
      top.scale.set(size * 2.75, size * 2, 1);
      top.position.set(0, h / 2 + 0.16, lift);
      frame.add(top);
    }
    frame.add(face);
    frame.position.set(0, 7.6, -4.3);
    pop.group.add(frame);
    pop.add(0.6, (k) => frame.scale.setScalar(Math.max(0.001, k)));
    stage.photo(photo.currentSrc || photo.src, print, w / h);
  }

  const opened = openedOn(host);
  host.dataset.opensIn = "3600";
  const inside = host.querySelector<HTMLElement>("#inside");
  const [closed, wide] = [emptyView(), emptyView()];
  const lying = flat(W, D / 2, -D / 2);
  const standing = [v(-W / 2, D * 0.99, -D / 2), v(W / 2, D * 0.99, -D / 2), v(-W / 2, 0, D / 2 - 0.16), v(W / 2, 0, D / 2 - 0.16)];
  const source = v(0, 0, 0);
  let [shownAt, known] = [0, ""];
  const words = host.querySelector<HTMLElement>(".fold-front");
  const greeting = host.querySelector(":scope > div:not(.fold, .popup-holder)");
  const SHUT: Box = { left: 0.05, right: 0.95, top: 0.13, bottom: 0.8 };
  const frame = ({ t, pointer, aspect }: Parameters<Parameters<Stage["run"]>[0]>[0]): Shown => {
    const s = opened(t);
    if (inside && !inside.inert) shownAt ||= t;
    const under = Math.max(0.11, boxOf(stage.canvas, greeting, { left: 0, right: 1, top: 0, bottom: 0.08 }).bottom + 0.025);
    if (!shownAt) SHUT.top = under + 0.02;
    viewOf(lying, SHUT, aspect, 1.06 + pointer.y * 0.14, pointer.x * 0.3, closed);
    const up = shownAt ? smooth(0, 1.1, t - shownAt) : 0;
    const full: Box = { left: 0.03, right: 0.97, top: under + 0.03, bottom: 0.94 };
    viewOf(standing, mixBox(full, { left: 0.03, right: 0.97, top: under, bottom: aspect > 1 ? 0.61 : 0.5 }, up), aspect, 0.3 - pointer.y * 0.12, pointer.x * 0.5 + Math.sin(t * 0.32) * 0.1 * smooth(3, 6, s), wide);
    between(closed, wide, smooth(0.2, 2.8, s), camera);
    const shape = `${stage.size.w}x${stage.size.h}`;
    if (words && known !== shape) {
      known = shape;
      const still = viewOf(lying, SHUT, aspect, 1.06, 0, emptyView());
      place(words, "words", wordsOn(lying, still, stage.size));
    }
    // It lifts a little now and then, so that it is clear that it opens.
    const peek = s ? 0 : Math.max(0, Math.sin(t * 1.5) - 0.72) * 0.32;
    const open = smooth(0, 2, s);
    card.open(Math.max(open, peek));
    relief.visible = open < 0.97;
    const risen = smooth(0.7, 3.1, s);
    pop.raise(risen);
    fly(t);
    shades.forEach((over, i) => {
      over.rotation.y = t * (i % 2 ? 0.5 : -0.5);
    });
    leaves.forEach((leaf, i) => {
      leaf.rotation.y = (i ? 1 : -1) * smooth(2.8, 4, s) * 1.8;
    });
    shade.rotation.set(Math.sin(t * 0.7) * 0.05, Math.sin(t * 0.4) * 0.08, Math.sin(t * 0.55) * 0.05);
    main.toggleAttribute("data-risen", s > 2.2);
    source.set(0, 0.7, -0.5);
    return { source, rays: 0.12 * risen };
  };
  return stage.run(frame, () => window.scrollY > stage.size.h * 0.98);
}

// ---- The book.
/** One leaf on its way over, bent by the air: a strip of paper that is worked out again for every picture. */
function leafOf(look: MeshStandardMaterial, wide: number, deep: number, isUpright: boolean, way: number) {
  const ALONG = 18;
  const shape: BufferGeometry = new PlaneGeometry(1, 1, 1, ALONG);
  const points = shape.getAttribute("position");
  const mesh = new Mesh(shape, look);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const reach = isUpright ? deep : wide;
  return { mesh, turn(angle: number, y: number) {
    let [out, up] = [0, 0];
    for (const row of range(ALONG + 1)) {
      if (row) {
        // The far end comes after the part at the hinge.
        const own = angle - Math.sin(angle) * 0.75 * (row / ALONG) ** 1.3;
        out += (Math.cos(own) * reach) / ALONG;
        up += (Math.sin(own) * reach) / ALONG;
      }
      for (const side of [0, 1]) {
        const p = row * 2 + side;
        if (isUpright) points.setXYZ(p, (side - 0.5) * wide, y + Math.max(0, up), out);
        else points.setXYZ(p, out * way, y + Math.max(0, up), (side - 0.5) * deep);
      }
    }
    points.needsUpdate = true;
    shape.computeVertexNormals();
  } };
}

async function book(site: Site): Promise<Stop> {
  const { stage, kit, shop, page: { host, main } } = site;
  const { scene, camera, sun, all } = stage;
  const pages = [...host.querySelectorAll<HTMLElement>(".book-page")];
  const last = pages.length - 1;
  const words = host.querySelector<HTMLElement>(".book");
  const mirrored = document.documentElement.dir === "rtl" ? -1 : 1;
  // A mat of pandan leaves.
  const weave = paint(512, 512, (c) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const isOver = (x + y) % 2 === 0;
      const tone = 150 + random() * 26 - (Math.floor(x / 4) % 4 === 1 && Math.floor(y / 4) % 2 ? 26 : 0);
      c.fillStyle = `rgb(${tone},${tone * 0.76},${tone * 0.46})`;
      c.fillRect(x * 32, y * 32, 32, 32);
      const edge = isOver ? c.createLinearGradient(x * 32, 0, x * 32 + 32, 0) : c.createLinearGradient(0, y * 32, 0, y * 32 + 32);
      edge.addColorStop(0, "rgba(30,12,0,.6)");
      edge.addColorStop(0.2, "rgba(30,12,0,0)");
      edge.addColorStop(0.8, "rgba(30,12,0,0)");
      edge.addColorStop(1, "rgba(30,12,0,.6)");
      c.fillStyle = edge;
      c.fillRect(x * 32, y * 32, 32, 32);
    }
  });
  weave.repeat.set(26, 26);
  const mat = new Mesh(new PlaneGeometry(14, 14), kit.std(weave, { roughness: 0.85 }));
  mat.rotation.x = -Math.PI / 2;
  mat.position.y = -0.085;
  mat.receiveShadow = true;
  scene.add(mat);
  surroundings(stage, ["#3a2414", "#8a6334"], ["#ffdf9a", "#c98a3c", "#fff0c8", "#7a4a22"]);
  const lamp = new PointLight(0xffd9a0, 0, 7, 1.2);
  scene.add(lamp);

  const printed = (w: number, h: number) => kit.std(paint(1024, Math.round((1024 * h) / w), (c) => {
    const { width, height } = c.canvas;
    c.fillStyle = "#fffaf0";
    c.fillRect(0, 0, width, height);
    for (let i = 0; i < 2500; i++) {
      c.fillStyle = `rgba(150,110,60,${random() * 0.06})`;
      c.fillRect(random() * width, random() * height, 2 + random() * 8, 1.5);
    }
    c.strokeStyle = "#c8932e";
    for (const [inset, line] of [[22, 7], [37, 2.5]] as const) {
      c.lineWidth = line;
      c.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
    }
    for (const x of [30, width - 30]) for (const y of [30, height - 30]) for (const [r, tone] of [[25, "#9c1c26"], [13, "#f0c14f"]] as const) {
      c.fillStyle = tone;
      c.beginPath();
      c.moveTo(x, y - r);
      c.lineTo(x + r, y);
      c.lineTo(x, y + r);
      c.lineTo(x - r, y);
      c.fill();
    }
  }), { roughness: 0.9, side: DoubleSide });

  const SCALE = 1 / ACROSS;
  const { morning, fields, lake, carousel, store, dance, cloths, seat } = shop.places;
  /** From morning to night. A long book comes back to the ones between the first and the last. */
  const BETWEEN = [fields, cloths, lake, carousel, store, dance];
  const made = new Map<number, Standing>();
  const standsOn = (index: number) => {
    const known = made.get(index);
    if (known) return known;
    const count = last - 2;
    const make = index === last ? seat : index === 1 ? morning : (BETWEEN[count > BETWEEN.length ? (index - 2) % BETWEEN.length : Math.round(((index - 2) / Math.max(1, count - 1)) * (BETWEEN.length - 1))] ?? fields);
    const standing = make(SCALE);
    made.set(index, standing);
    book_.scenes.add(standing.pop.group);
    return standing;
  };

  /** Everything whose place depends on whether the screen is upright. */
  const layOut = (isUpright: boolean) => {
    const [W, D] = isUpright ? [1.04, 1.62] : [1.08, 1.42];
    const group = new Group();
    const side = (sign: 1 | -1) => (isUpright ? v(0, 0, (sign * D) / 2) : v((sign * W * mirrored) / 2, 0, 0));
    const red = kit.woven(kit.CLOTH);
    const paper = printed(W, D);
    const binding = kit.std(null, { color: new Color(kit.DARK), roughness: 0.7 });
    const stacks = ([1, -1] as const).map((sign) => {
      const stack = new Group();
      const board = new Mesh(new BoxGeometry(W + 0.05, 0.02, D + 0.05), binding);
      const block = new Mesh(new BoxGeometry(W, 1, D), shop.edge);
      const top = new Mesh(new PlaneGeometry(W, D), paper);
      top.rotation.x = -Math.PI / 2;
      stack.add(board, block, top);
      shadowed(stack);
      stack.position.copy(side(sign));
      group.add(stack);
      return { stack, board, block, top };
    });
    const cover = new Group();
    const face = new Mesh(new BoxGeometry(W + 0.05, 0.022, D + 0.05), binding);
    const front = new Mesh(new PlaneGeometry(W + 0.05, D + 0.05), red);
    front.rotation.x = -Math.PI / 2;
    front.position.y = 0.012;
    const end = new Mesh(new PlaneGeometry(W, D), paper);
    end.rotation.x = Math.PI / 2;
    end.position.y = -0.012;
    const corners = new Timber();
    for (const x of [-1, 1]) for (const z of [-1, 1]) corners.box(kit.brass, 0.1, 0.032, 0.1, x * (W / 2 - 0.02), 0.001, z * (D / 2 - 0.02));
    const holder = new Group();
    holder.add(face, front, end);
    corners.into(holder);
    holder.position.copy(side(1));
    cover.add(shadowed(holder));
    group.add(cover);
    const leaf = leafOf(paper, W, D, isUpright, mirrored);
    group.add(leaf.mesh);
    const scenes = new Group();
    scenes.position.copy(isUpright ? v(0, 0, -0.4) : v((-W * mirrored) / 2, 0, 0.1));
    group.add(scenes);
    for (const { pop } of made.values()) scenes.add(pop.group);
    const near = side(1);
    const corner = (x: number, z: number, y = 0.03) => v(near.x + (x * W) / 2, y, near.z + (z * D) / 2);
    const page = [corner(-1, -1), corner(1, -1), corner(-1, 1), corner(1, 1)];
    const top = 0.74;
    const back = scenes.position.z - 4.5 * SCALE;
    const spread = isUpright ? [...page, v(-0.5, top, back), v(0.5, top, back)] : [...page, v(near.x - W * 1.5 * mirrored, 0, D / 2), v(-W * mirrored, top, back), v(0, top, back), v(-W * mirrored, 0, -D / 2)];
    return { isUpright, group, stacks, cover, leaf, scenes, page, spread };
  };
  let book_ = layOut(stage.canvas.clientWidth <= stage.canvas.clientHeight || window.innerWidth <= window.innerHeight);
  scene.add(book_.group);

  const current = () => pages.filter((page) => page.hasAttribute("data-turned")).length;
  let target = current();
  new MutationObserver(() => {
    target = current();
  }).observe(host, { subtree: true, attributes: true, attributeFilter: ["data-turned"] });
  let at = target;
  for (const index of [target, target + 1]) if (index >= 1 && index <= last) standsOn(index).pop.raise(1);

  const [closed, wide] = [emptyView(), emptyView()];
  const source = v(0, 0, 0);
  let [known, wantsWords] = ["", true];
  const greeting = host.querySelector(".book-greeting");
  const buttons = host.querySelector(".steps-nav");
  const PITCH = { closed: 1.14, upright: 0.6, wide: 0.8 };
  const tones = [new Color(0xffe6b8), new Color(0xffffff), new Color(0xffb066), new Color(0x8f9be8)];
  const frame = ({ t, step, pointer, aspect }: Parameters<Parameters<Stage["run"]>[0]>[0]): Shown => {
    const isUpright = aspect <= 1;
    if (isUpright !== book_.isUpright) {
      scene.remove(book_.group);
      book_ = layOut(isUpright);
      scene.add(book_.group);
      known = "";
    }
    const gap = target - at;
    // A page takes its time; somebody who is in a hurry gets there faster.
    at += Math.sign(gap) * Math.min(Math.abs(gap), step * 0.62 * Math.max(1, Math.abs(gap) * 1.25));
    const isMoving = gap !== 0;
    const index = Math.floor(at);
    const turned = at - index;
    const k = Math.min(1, at);

    const shape = `${stage.size.w}x${stage.size.h}`;
    const pitch = isUpright ? PITCH.upright : PITCH.wide;
    const edges = { top: (greeting ? boxOf(stage.canvas, greeting, { left: 0, right: 1, top: 0, bottom: 0.06 }).bottom : 0.03) + 0.015, bottom: boxOf(stage.canvas, buttons, { left: 0, right: 1, top: 0.91, bottom: 1 }).top - 0.012 };
    const [shutBox, openBox]: Box[] = [{ left: 0.06, right: 0.94, ...edges }, { left: isUpright ? -0.09 : 0.03, right: isUpright ? 1.09 : 0.97, ...edges }];
    if (!shutBox || !openBox) return { source, rays: 0 };
    viewOf(book_.page, shutBox, aspect, PITCH.closed + pointer.y * 0.1, pointer.x * 0.16, closed);
    viewOf(book_.spread, openBox, aspect, pitch + pointer.y * 0.04, pointer.x * 0.05, wide);
    between(closed, wide, smooth(0.1, 0.95, k), camera);
    if (known !== shape && words) {
      known = shape;
      const still = emptyView();
      place(words, "cover", wordsOn(book_.page, viewOf(book_.page, shutBox, aspect, PITCH.closed, 0, still), stage.size));
      place(words, "page", wordsOn(book_.page, viewOf(book_.spread, openBox, aspect, pitch, 0, still), stage.size));
    }

    // What has been read lies on the other side.
    const THICK = 0.07;
    const read = last > 1 ? Math.max(0, at - 1) / (last - 1) : 1;
    const heights = [0.012 + THICK * (1 - read * 0.85), 0.012 + THICK * read * 0.85];
    book_.stacks.forEach(({ stack, board, block, top }, i) => {
      const tall = heights[i] ?? 0.02;
      stack.position.y = -0.08;
      board.position.y = 0.01;
      block.scale.y = tall;
      block.position.y = 0.02 + tall / 2;
      top.position.y = 0.021 + tall;
      stack.visible = i === 0 || at >= 1;
    });
    const [high, low] = heights.map((tall) => tall - 0.058) as [number, number];
    book_.scenes.position.y = low;
    const covers = at < 1 ? turned : 1;
    const swing = smooth(0.12, 0.72, covers) * Math.PI;
    const { cover, leaf } = book_;
    cover.visible = at < 1;
    cover.position.y = high * (1 - swing / Math.PI) + 0.014 + (low * swing) / Math.PI;
    if (isUpright) cover.rotation.x = -swing;
    else cover.rotation.z = swing * mirrored;
    leaf.mesh.visible = at > 1 && turned > 0;
    if (leaf.mesh.visible) {
      const angle = smooth(0.16, 0.74, turned) * Math.PI;
      leaf.turn(angle, 0.002 + high + ((low - high) * angle) / Math.PI);
    }

    for (const [own, standing] of made) {
      const away = at - own;
      // The old place is flat before the leaf comes over it; the new one stands up when the leaf lies down.
      const risen = away >= 0 ? 1 - smooth(0.02, 0.3, away) : smooth(-0.34, 0, away);
      standing.pop.raise(risen);
      if (risen > 0.002) standing.move(t, risen);
    }
    // The next place is built while the guest reads, so that turning a page never waits for it.
    if (!isMoving) for (const next of [target + 1, target - 1, target]) if (next >= 1 && next <= last && !made.has(next)) {
      const { pop } = standsOn(next);
      pop.raise(0);
      void stage.warm(pop.group);
      break;
    }
    if (isMoving) for (const next of [index, index + 1]) if (next >= 1 && next <= last) standsOn(next);

    const hour = last > 1 ? Math.max(0, at - 1) / (last - 1) : 0;
    const part = Math.min(2.999, hour * 3);
    sun.color.copy(tones[Math.floor(part)] ?? sun.color).lerp(tones[Math.floor(part) + 1] ?? sun.color, part % 1);
    const isNight = smooth(0.55, 1, hour);
    sun.intensity = 2.9 - isNight * 2.1;
    all.intensity = 1.25 - isNight * 0.62;
    scene.environmentIntensity = 0.5 - isNight * 0.22;
    sun.position.set(-1.6 + hour * 3, 3, 1.6 - hour * 0.6);
    // By night somebody holds a lamp over the words.
    const middle = book_.page[0]?.clone().add(book_.page[3] ?? source).multiplyScalar(0.5) ?? source;
    lamp.position.set(middle.x, 1.15, middle.z + 0.1);
    lamp.intensity = isNight * 2.7;
    const shows = Math.abs(gap) < 0.16;
    if (shows !== wantsWords) main.toggleAttribute("data-turning", !shows);
    wantsWords = shows;
    source.set(0, 0.5, -0.6);
    return { source, rays: 0.06 };
  };
  return stage.run(frame, () => window.scrollY > host.offsetTop + host.offsetHeight);
}

// ---- The sheet: a cloth that is unrolled on the wall of the house. One unit is a hundred pixels of the page, so words and cloth go together.
async function sheet(site: Site): Promise<Stop> {
  const { stage, kit, shop, page: { host, main } } = site;
  const { scene, camera, sun, all } = stage;
  const PX = 1 / 100;
  const card = host.querySelector<HTMLElement>(".sheet");
  const drawing = host.querySelector<HTMLElement>(".sheet .scene");
  if (!card) throw new Error("no sheet");
  sun.shadow.camera.left = sun.shadow.camera.bottom = -9;
  sun.shadow.camera.right = sun.shadow.camera.top = 9;
  sun.shadow.camera.far = 40;
  sun.shadow.normalBias = 0.03;
  sun.shadow.camera.updateProjectionMatrix();
  camera.far = 60;

  // The wall goes by more slowly than the cloth in front of it.
  const wall = new Group();
  const BAND = 3.2;
  const WALL_WIDE = 34;
  const wallOf = (look: MeshStandardMaterial) => kit.sameSize(look, WALL_WIDE / (BAND * 2));
  const looks = [wallOf(kit.carvedRed), wallOf(kit.carvedGreen)];
  const beams = new Timber();
  for (const i of range(9)) {
    const band = new Mesh(new PlaneGeometry(WALL_WIDE, BAND), looks[i % 2]);
    band.position.set(0, (4 - i) * BAND, 0);
    band.receiveShadow = true;
    wall.add(band);
    beams.box(kit.redwood, WALL_WIDE, 0.34, 0.22, 0, (4.5 - i) * BAND, 0.06);
    beams.box(kit.gold, WALL_WIDE, 0.07, 0.26, 0, (4.5 - i) * BAND + 0.2, 0.06);
  }
  beams.into(wall);
  wall.position.z = -1.6;
  scene.add(wall);

  // Ivory silk, with the gold and red of songket along both sides.
  const TILE = 7.2;
  const ivory = (metal: boolean) => paint(1024, 1024, (c) => {
    const [ground, gold] = metal ? ["rgb(0,225,0)", "rgb(0,170,40)"] : ["#fffaee", "#e6bd6e"];
    c.fillStyle = ground;
    c.fillRect(0, 0, 1024, 1024);
    c.globalAlpha = metal ? 1 : 0.2;
    for (let row = 0; row < 8; row++) for (let i = 0; i < 8; i++) {
      const [x, y] = [i * 128 + (row % 2 ? 64 : 0) + 32, row * 128 + 64];
      for (const [r, tone] of [[15, gold], [8, ground], [3.5, gold]] as const) {
        c.fillStyle = tone;
        c.beginPath();
        c.moveTo(x, y - r * 1.3);
        c.lineTo(x + r, y);
        c.lineTo(x, y + r * 1.3);
        c.lineTo(x - r, y);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  });
  const border = (metal: boolean) => paint(256, 1024, (c) => {
    const [ground, gold, pale] = metal ? ["rgb(0,225,0)", "rgb(0,95,190)", "rgb(0,85,150)"] : [kit.CLOTH, kit.GOLD, "#fff0c2"];
    c.fillStyle = ground;
    c.fillRect(0, 0, 256, 1024);
    c.fillStyle = gold;
    for (const x of [8, 226]) c.fillRect(x, 0, 22, 1024);
    for (let i = 0; i < 8; i++) for (const [r, tone] of [[62, gold], [44, ground], [28, pale], [15, ground]] as const) {
      c.fillStyle = tone;
      c.beginPath();
      c.moveTo(128, i * 128 + 64 - r);
      c.lineTo(128 + r * 1.2, i * 128 + 64);
      c.lineTo(128, i * 128 + 64 + r);
      c.lineTo(128 - r * 1.2, i * 128 + 64);
      c.fill();
    }
  });
  const WIND = "float y = w.y * .8; transformed.z += sin(uTime * 1.1 + y * 1.3 + w.x * .5) * .05 + sin(uTime * .7 - w.x * 1.1 + y * .4) * .045;";
  const silk = (draw: (metal: boolean) => ReturnType<typeof paint>) => {
    const metal = draw(true);
    metal.colorSpace = "";
    return kit.inWind(kit.std(draw(false), { roughnessMap: metal, metalnessMap: metal, roughness: 1, metalness: 1, side: DoubleSide }), WIND);
  };
  const [middleLook, edgeLook] = [silk(ivory), silk(border)];
  const cloth = new Group();
  const middle = new Mesh(new PlaneGeometry(1, 1, 24, 48), middleLook);
  const edges = [-1, 1].map((side) => ({ side, mesh: new Mesh(new PlaneGeometry(1, 1, 3, 48), edgeLook) }));
  cloth.add(middle, ...edges.map(({ mesh }) => mesh));
  // A cloth that moves would throw spots of shadow on itself; a board behind it throws the shadow on the wall.
  for (const mesh of [middle, ...edges.map((edge) => edge.mesh)]) mesh.receiveShadow = true;
  const behind = new Mesh(new PlaneGeometry(1, 1), kit.night);
  behind.castShadow = true;
  cloth.add(behind);
  scene.add(cloth);
  const textures = [middleLook, edgeLook].flatMap((look) => [look.map, look.roughnessMap, look.metalnessMap]).filter((map) => map !== null);

  // It hangs from a pole with gold at both ends, and is rolled on another.
  const pole = (thick: number, look: MeshStandardMaterial) => {
    const group = new Group();
    const rod = new Mesh(new CylinderGeometry(thick, thick, 1, 20), look);
    rod.rotation.z = Math.PI / 2;
    const ends = [-1, 1].map((side) => kit.turned(group, kit.brass, [[0, 0], [0.13, 0], [0.16, 0.06], [0.1, 0.14], [0.2, 0.26], [0.16, 0.4], [0.03, 0.55], [0, 0.72]], 0, 0, 0)).map((end, i) => {
      end.rotation.z = i ? -Math.PI / 2 : Math.PI / 2;
      return end;
    });
    group.add(rod);
    shadowed(group);
    scene.add(group);
    return { group, rod, size: (wide: number) => {
      rod.scale.y = wide;
      ends.forEach((end, i) => end.position.setX(((i ? 1 : -1) * wide) / 2));
    } };
  };
  const [upper, roll] = [pole(0.09, kit.redwood), pole(1, edgeLook.clone() as MeshStandardMaterial)];
  const rolled = roll.rod.material as MeshStandardMaterial;
  rolled.color.set(0xffffff);
  const foot = new Group();
  scene.add(foot);
  const drapes = [-1, 1].map((side) => {
    const drape = new Mesh(kit.folds(3.4, 30, 7, 0.16), kit.velvet);
    drape.castShadow = drape.receiveShadow = true;
    scene.add(drape);
    return { side, drape };
  });

  // The house stands out of the cloth where the drawing was.
  const relief = new PopUp(1);
  const model = new Group();
  const { leaves } = kit.house(model);
  relief.unfold(model, 0.15, 0.62);
  model.position.y = 0.1;
  shop.trees(relief, [[-5.2, -0.4, 4.6], [5.2, -0.5, 5], [-6.6, 0, 3.3], [6.6, 0, 3.6]]);
  shop.flagsAt(relief, [[2.5, 1.5], [3.4, 1.9]]);
  const lawn = shop.ridge(15, 0.8, 1.2, 0.9, "#6f9a48");
  const hills = shop.ridge(15, 3.6, 1.4, 0.5, "#a8c79c");
  lawn.position.z = 1.1;
  hills.position.z = -0.4;
  relief.unfold(lawn, 0);
  relief.unfold(hills, 0.1);
  const umbrellas = new Group();
  const shades = [-4.6, 4.6].map((x) => shop.umbrellaOn(umbrellas, 0.75, 3, x, 1));
  relief.unfold(umbrellas, 0.45);
  const figure = new Group();
  // Less deep than it is: a relief, so that nothing in it comes near the camera.
  figure.add(relief.group);
  scene.add(figure);

  const page = { left: 0, width: 1, top: 0, height: 1, seen: 0, house: 0, houseTall: 1 };
  const measure = () => {
    const [own, ground, spot] = [card.getBoundingClientRect(), host.getBoundingClientRect(), drawing?.getBoundingClientRect()];
    Object.assign(page, { left: own.left - ground.left, width: own.width, top: own.top - ground.top, height: own.height, house: (spot?.bottom ?? own.top) - ground.top, houseTall: spot?.height ?? 200 });
    page.seen = stage.canvas.getBoundingClientRect().top - ground.top;
  };
  const fringe = { wide: 0 };
  let shownTo = "";
  /** Words that scroll take the cloth with them, so then every picture counts. */
  const before = { at: 0, t: 0 };
  const source = v(0, 0, 0);
  const isBack = host.querySelector(".alert") !== null || window.location.hash !== "";
  const frame = ({ t, began, pointer, aspect }: Parameters<Parameters<Stage["run"]>[0]>[0]): Shown => {
    const { w, h } = stage.size;
    measure();
    // The picture stays in view until the wall ends, and then goes up with it.
    const scrolled = Math.max(0, page.seen);
    const distance = ((h * PX) / 2) / HALF_VIEW;
    camera.position.set(0, 0, distance);
    camera.rotation.set(0, 0, 0);
    camera.aspect = aspect;
    /** From a place on the page to one in the picture. */
    const up = (y: number) => (h / 2 - (y - scrolled)) * PX;
    const wide = page.width * PX;
    const x = (page.left + page.width / 2 - w / 2) * PX;
    const [start, end] = [page.top, page.top + page.height];
    const unrolled = isBack ? 1 : smooth(0.25, 2.1, began);
    const isOut = unrolled >= 1;
    // While it unrolls the roll is in view; then it is at the end of the cloth.
    const bottom = isOut ? end : Math.min(end, start + 8 + (scrolled + h + 60 - start) * unrolled);
    const [from, to] = [Math.max(start, scrolled - 160), Math.max(start + 1, Math.min(bottom, scrolled + h + 160))];
    const tall = Math.max(0.01, (to - from) * PX);
    const rim = Math.min(0.42, Math.max(0.13, wide * 0.036));
    for (const [mesh, across, at, z] of [[middle, wide - rim * 1.6, 0, 0], ...edges.map(({ side, mesh }) => [mesh, rim, (side * (wide - rim)) / 2, 0.02] as const)] as const) {
      mesh.scale.set(across, tall, 1);
      mesh.position.set(x + at, up((from + to) / 2), z);
    }
    behind.scale.set(wide - 0.1, tall, 1);
    behind.position.set(x, up((from + to) / 2), -0.3);
    for (const map of textures) {
      const isEdge = map === edgeLook.map || map === edgeLook.roughnessMap || map === edgeLook.metalnessMap;
      const tile = isEdge ? rim * 4 : TILE;
      map.repeat.set(isEdge ? 1 : (wide - rim * 1.6) / TILE, tall / tile);
      map.offset.set(isEdge ? 0 : -((wide - rim * 1.6) / TILE) / 2, (-to * PX) / tile);
    }
    upper.size(wide + 0.3);
    upper.group.position.set(x, up(start) + 0.02, 0.1);
    const left = Math.max(0, 1 - unrolled);
    const thick = 0.07 + 0.3 * Math.sqrt(left);
    roll.size(wide + 0.16);
    roll.rod.scale.x = roll.rod.scale.z = thick;
    roll.rod.rotation.x = bottom * PX * 1.4;
    roll.group.position.set(x, up(bottom), thick);
    const seen = isOut ? "100%" : `${Math.max(0, bottom - start).toFixed(0)}px`;
    if (seen !== shownTo) card.style.setProperty("--unrolled", seen);
    shownTo = seen;
    if (scrolled !== before.at) Object.assign(before, { at: scrolled, t });
    if (Math.abs(fringe.wide - wide) > 0.02) {
      fringe.wide = wide;
      foot.clear();
      const count = Math.floor((wide - 0.1) / 0.27);
      kit.tongues(foot, count, (i) => ({ at: v((i - (count - 1) / 2) * 0.27, 0, 0) }));
      void stage.warm(foot);
    }
    foot.visible = isOut;
    foot.position.set(x, up(end) - 0.04, 0.05);
    for (const { side, drape } of drapes) {
      drape.visible = w > 900;
      drape.position.set(side * Math.max(wide / 2 + 1.2, (w * PX) / 2 + 0.6), 0, -0.5);
    }
    wall.position.y = ((scrolled * PX * 0.45) % (BAND * 2)) - BAND;
    wall.position.x = -pointer.x * 0.25;

    const size = Math.min((page.houseTall * PX) / 6.4, (wide * 0.96) / 15);
    const risen = isBack ? 1 : smooth(1.5, 3.6, began);
    relief.raise(risen);
    figure.scale.set(size, size, size * 0.42);
    figure.position.set(x, up(page.house) + 0.06, size * 0.42 * 4.4 + 0.1);
    figure.rotation.set(0.02, pointer.x * 0.35 + Math.sin(t * 0.4) * 0.07, 0);
    figure.visible = Math.abs(figure.position.y) < h * PX;
    shades.forEach((over, i) => {
      over.rotation.y = t * (i ? 0.5 : -0.5);
    });
    leaves.forEach((leaf, i) => {
      leaf.rotation.y = (i ? 1 : -1) * smooth(0.95, 1, risen) * 1.8;
    });
    // The light goes along the cloth, so that its gold comes and goes.
    const along = scrolled / Math.max(1, page.height);
    sun.position.set(-5 + along * 9 + pointer.x * 5, 6.5 + Math.sin(t * 0.35), 8.5);
    sun.target.position.set(0, 0, 0);
    sun.color.setRGB(1, 0.95 - along * 0.1, 0.84 - along * 0.16);
    sun.intensity = 2.8;
    all.intensity = 1.5;
    main.toggleAttribute("data-risen", isOut);
    source.set(-6, 8, 0);
    return { source, rays: 0.05, isStill: isOut && risen >= 1 && t - before.t > 0.6 };
  };
  return stage.run(frame);
}

const FORMATS = { envelope, fold, book, sheet };
export async function start(page: PopUpPage): Promise<Stop> {
  const make = FORMATS[page.main.dataset.format as keyof typeof FORMATS];
  if (!make) throw new Error(page.main.dataset.format);
  // Words are read on white cloth and paper in these two.
  const isPaper = make === book || make === sheet;
  const stage = makeStage(page, { ...FILM, exposure: isPaper ? 1.18 : FILM.exposure, edge: isPaper ? 0.4 : FILM.edge });
  const kit = craft(page.main, stage.time);
  return make({ stage, kit, shop: paperShop(kit, stage), page });
}

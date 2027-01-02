import { AdditiveBlending, AmbientLight, BufferAttribute, BufferGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, Fog, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Object3D, PlaneGeometry, PointLight, Points, Quaternion, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, SpotLight, Sprite, SpriteMaterial, TextureLoader, TorusGeometry, Vector2, Vector3 } from "three";
import { beside } from "../lazy";
import type { House, Walk } from "../tour";
import { BATIK, batik, tiles, reflections, carved, shadowOf, Garland, flowers } from "./gebyok-kit";
import { along, grain, HALF_VIEW, type Key, paint, random, range, smooth, Timber, UP, v } from "./kit";
import { type Kind, type MakePlace, type Options, type Place, walkThrough } from "./walk";

/**
 * T-134: a Javanese house to walk through. The rooms come from the page (src/views/public/formats/tour.tsx): a drawn curtain
 * of batik for words, a wall for a portrait, photos on threads for the gallery, and the seat of honor at the end.
 * The guest scrolls from room to room; the camera follows at the pace of somebody walking.
 */
/** Doors: half their opening, and how high they are. */
const DOOR = { w: 0.86, h: 2.55 };
/** From the camera to a curtain when its words are read. */
const READING = 6.9;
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

const javaneseHouse: MakePlace = ({ main, renderer, rooms, time, height, loading, photo }) => {
  const scene = new Scene();
  scene.background = new Color(0x0b0604);
  scene.fog = new Fog(0x1a0d06, 9, 24);
  scene.environment = reflections(renderer);
  scene.environmentIntensity = 0.55;
  const house = plan(rooms);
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
    photo(src, room, print, pw / ph);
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
  const dustLook = { k: { value: 0.4 }, h: height, z: { value: 0 } };
  const dust = new Points(dustPlaces, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { t: time, ...dustLook },
    vertexShader: "attribute float own; uniform float t, h, z; varying float a; void main() { vec3 p = position; p.y = mod(p.y + t * (.03 + own * .05), 4.4); p.x += sin(t * .3 + own * 40.) * .2; p.z = z - mod(z + p.z, 9.); vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp((.006 + own * .012) * h / -m.z * 2., 1., 14.); a = (.35 + .65 * sin(t * (.6 + own) + own * 60.)) * smoothstep(.3, 1.5, -m.z); }",
    fragmentShader: "uniform float k; varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1.4, .85, .4) * max(a, 0.) * k * pow(max(1. - d, 0.), 2.), 1.); }",
  }));
  dust.frustumCulled = false;
  scene.add(dust);

  const [eye, look, ahead3, source] = [v(0, 0, 0), v(0, 0, 0), v(0, 0, 0), v(0, 0, 0)];
  const frame: Place["frame"] = ({ t, began, opened, walked, pace, pointer, aspect }, camera) => {
    const lit = smooth(0.2, 2.4, began);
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
    const distance = Math.max(7.9, 1.6 / (HALF_VIEW * aspect));
    const yard = HALF_VIEW * distance * 0.77;
    const back = distance + 0.5 - smooth(0, 5, began) * 0.5;
    const footsteps = Math.min(1, Math.abs(pace) * 3) * 0.012 * Math.sin(t * 7.2);
    camera.position.set(Math.sin(t * 0.22) * 0.13 * (1 - enter * 0.7) + pointer.x * 0.4 + eye.x * enter, yard + (eye.y - yard) * enter - pointer.y * 0.2 + footsteps, back + (eye.z - back) * enter);
    source.set(0, 1.5, -1.2).lerp(look, enter);
    ahead3.copy(look).sub(eye).setY(0).normalize();
    look.set(pointer.x * 0.1 + look.x * enter, yard + (look.y - yard) * enter, look.z * enter);
    camera.lookAt(look);
    dustLook.z.value = camera.position.z + 0.5;
    const on = smooth(0.1, 1.8, opened);
    ahead.position.copy(eye).addScaledVector(ahead3, 3).setY(3.7);
    ahead.intensity = on * 9;
    near.position.copy(eye).addScaledVector(ahead3, 0.6).setY(3.3);
    near.intensity = on * 7;
    wash.position.copy(eye).addScaledVector(ahead3, 1.6).setY(4.3);
    wash.target.position.copy(eye).addScaledVector(ahead3, READING).setY(2.4);
    wash.intensity = on * 11;
    return { source, rays: 0.5 + swing * (1 - enter) * 0.75 - enter * 0.42 };
  };
  return { scene, opensIn: 4.4, frame, hanging };
};

export const start = (house: House, options: Options): Promise<Walk> => walkThrough(javaneseHouse, house, options);

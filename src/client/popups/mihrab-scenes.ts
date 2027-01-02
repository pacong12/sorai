import { CylinderGeometry, Group, type IUniform, InstancedMesh, type Material, Matrix4, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, Quaternion, SphereGeometry, type Vector3 } from "three";
import { Many, turnY } from "../tours/bali-kit";
import { paint, random, range, Timber, v } from "../tours/kit";
import { type Craft, filled, JAR, ONION, openingOf, pathOf, rimOf, ringShape, slab, STAR, thick, THICK_STAR, wallWith } from "../tours/mihrab-kit";

/** T-142: small places for the paper of the Mihrab theme, in meters as in the walk (../tours/mihrab.ts). Their front is at z = 0 and they go back from there. */
export type Scene = { group: Group; /** `k` from 0 to 1: how much of it is there. */ move: (k: number, t: number) => void };
const LYING = new Quaternion().setFromAxisAngle(v(1, 0, 0), -Math.PI / 2);
const onLeft = turnY(Math.PI / 2);
const onRight = turnY(-Math.PI / 2);

export function sceneShop(kit: Craft, height: IUniform<number>) {
  const { stone, shade, dark, gold, tiles, fine, drawn, drawnEights, ember, leaf, brass, lamp } = kit;
  const halo = (parent: Object3D, places: readonly { at: Vector3; size: number }[], scale: number) => parent.add(kit.halos(places.map(({ at, size }) => ({ at, size: size * scale })), height));
  const dome = (into: Many, x: number, y: number, z: number, r: number, look: Material = tiles) => {
    into.add(ONION, look, v(x, y, z), undefined, r);
    into.add(BALL, gold, v(x, y + r * 1.4, z), undefined, r * 0.09);
    into.add(BALL, gold, v(x, y + r * 1.56, z), undefined, r * 0.06);
    into.add(NEEDLE, gold, v(x, y + r * 1.35, z), undefined, v(r * 0.03, r * 0.5, r * 0.03));
  };
  const tower = (into: Many, x: number, z: number, h: number, r = 0.3) => {
    into.add(ROUND, stone, v(x, 0, z), undefined, v(r, h, r));
    for (const y of [h * 0.62, h]) {
      into.add(CUP, gold, v(x, y, z), undefined, v(r * 1.5, 0.22, r * 1.5));
      into.add(ROUND, stone, v(x, y + 0.2, z), undefined, v(r * 0.72, h * 0.14, r * 0.72));
    }
    dome(into, x, h * 1.14 + 0.2, z, r * 0.95);
  };
  const facade = thick(wallWith(2.5, 3.2, 0.95, 2.5), 0.2);
  const facadeRim = thick(rimOf(0.94, 2.49, 0.08), 0.26);
  const field = thick(wallWith(1.35, 3.05, 1.04, 2.64), 0.01);
  const door = filled(openingOf(0.95, 2.5));
  const small = filled(openingOf(0.3, 1));
  const smallRim = thick(rimOf(0.3, 1, 0.045), 0.06);
  /** The palace that stands far away in the walk, here so near that one could touch it. Each part comes up after the other. */
  const palace = (scale: number): { parts: { object: Object3D; from: number }[] } => {
    const part = (from: number, build: (many: Many, wood: Timber) => void) => {
      const [many, wood, object] = [new Many(), new Timber(), new Group()];
      build(many, wood);
      many.into(object);
      wood.into(object);
      return { object, from };
    };
    return { parts: [
      part(0, (many) => {
        many.add(new CylinderGeometry(6.1, 6.3, 0.3, 8).rotateY(Math.PI / 8), stone, v(0, 0.15, 0));
        many.add(new CylinderGeometry(6.16, 6.16, 0.1, 8, 1, true).rotateY(Math.PI / 8), gold, v(0, 0.26, 0));
        for (const i of range(4)) {
          const a = (i * Math.PI) / 2 + Math.PI / 4;
          many.add(JAR, tiles, v(Math.cos(a) * 4.9, 0.3, Math.sin(a) * 4.9), undefined, 0.8);
          many.add(kit.cypress, leaf, v(Math.cos(a) * 4.9, 0.72, Math.sin(a) * 4.9), turnY(i), v(0.75, 2, 0.75));
        }
        for (const e of [-1, 1]) for (const i of range(3)) {
          many.add(kit.cypress, leaf, v(e * (1.5 + i * 0.75), 0.3, 4.35 - i * 0.2), turnY(i + e), v(0.5, 1.25 + i * 0.2, 0.5));
          many.add(kit.lampGlass, ember, v(e * 0.85, 0.92, 5.1 - i * 0.75), undefined, 0.5);
        }
      }),
      part(0.12, (many, wood) => {
        wood.box(shade, 4.7, 3.1, 4.7, 0, 1.85, 0);
        wood.box(stone, 5.2, 0.16, 5.2, 0, 3.55, 0);
        wood.box(gold, 5.24, 0.05, 5.24, 0, 3.47, 0);
        for (const i of range(4)) {
          const turn = turnY((i * Math.PI) / 2);
          const out = v(0, 0, 2.42).applyQuaternion(turn).setY(0.3);
          const ahead = (d: number, x = 0, y = 0) => v(x, y, d).applyQuaternion(turn).add(out);
          many.add(facade, stone, out, turn);
          many.add(facadeRim, gold, out, turn);
          many.add(field, drawnEights, ahead(0.105), turn);
          many.add(door, ember, ahead(-0.04), turn);
          for (const e of [-1, 1]) for (const y of [0.25, 1.75]) {
            many.add(small, y > 1 ? ember : fine, ahead(0.106, e * 1.95, y), turn);
            many.add(smallRim, gold, ahead(0.1, e * 1.95, y), turn);
          }
          for (const k of range(7)) many.add(kit.merlon, stone, ahead(0, (k - 3) * 0.74, 3.3), turn, 0.62);
        }
      }),
      part(0.34, (many) => {
        many.add(ROUND, stone, v(0, 3.6, 0), undefined, v(1.75, 0.95, 1.75));
        many.add(ROUND, gold, v(0, 4.5, 0), undefined, v(1.86, 0.09, 1.86));
        for (const i of range(12)) many.add(small, ember, v(Math.sin(i * 0.5236) * 1.76, 3.72, Math.cos(i * 0.5236) * 1.76), turnY(i * 0.5236), v(0.75, 0.68, 1));
        dome(many, 0, 4.55, 0, 1.95, fine);
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
          many.add(ROUND, stone, v(x * 2, 3.6, z * 2), undefined, v(0.42, 0.55, 0.42));
          dome(many, x * 2, 4.14, z * 2, 0.5);
        }
      }),
      part(0.5, (many) => {
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) tower(many, x * 3.7, z * 3.1, 5.4);
      }),
    ].map((one) => {
      one.object.scale.setScalar(scale);
      return one;
    }) };
  };

  // ---- Places for a window with a pointed arch: 5 wide, 5.6 high, at most 5 deep.
  const evening = (top: string, low: string, stars = 60) => new MeshBasicMaterial({ fog: false, map: paint(256, 256, (c) => {
    const wash = c.createLinearGradient(0, 0, 0, 256);
    wash.addColorStop(0, top);
    wash.addColorStop(1, low);
    c.fillStyle = wash;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#fff6dc";
    for (const _ of range(stars)) c.fillRect(random() * 256, random() * 170, 1 + random(), 1 + random());
  }) });
  const { night, dusk } = kit.tones;
  const NIGHT = evening(night, dusk);
  const DUSK_ = evening(dusk, "#e09a78", 24);
  const water = new MeshBasicMaterial({ fog: false, map: paint(128, 256, (c) => {
    const wash = c.createLinearGradient(0, 0, 0, 256);
    wash.addColorStop(0, dusk);
    wash.addColorStop(1, night);
    c.fillStyle = wash;
    c.fillRect(0, 0, 128, 256);
    for (const _ of range(70)) {
      c.fillStyle = `rgba(255,226,160,${random() * 0.4})`;
      c.fillRect(random() * 128, random() * 256, 6 + random() * 22, 1.4);
    }
  }) });
  /** What lies over or under a place. In front it is no wider than the side of the house it stands in, and wider to the back. */
  const lying = (isOver: boolean) => {
    const plane = new PlaneGeometry(1, 5.2);
    const at = plane.getAttribute("position");
    for (const i of range(at.count)) at.setX(i, at.getX(i) * (at.getY(i) > 0 === isOver ? 4.9 : 9.5));
    const uv = plane.getAttribute("uv");
    for (const i of range(uv.count)) uv.setX(i, uv.getX(i) * 6);
    return plane;
  };
  const overhead = (top: string) => new MeshBasicMaterial({ fog: false, color: top });
  const CEILINGS = new Map<Material, Material>([[NIGHT, overhead(night)], [DUSK_, overhead(dusk)]]);
  /** `half`: how far it goes to the sides. Without a sky, whoever shows it has one. */
  type Extent = { half?: number; hasSky?: boolean };
  type Build = (many: Many, wood: Timber, group: Group, half: number) => { places?: { at: Vector3; size: number }[]; move?: (k: number, t: number) => void; back?: Material | null; floor?: Material } | void;
  const scene = (build: Build) => (scale: number, { half = 2.45, hasSky = true }: Extent = {}): Scene => {
    const [group, inner, many, wood] = [new Group(), new Group(), new Many(), new Timber()];
    const { places = [], move, back = NIGHT, floor = water } = build(many, wood, inner, half) ?? {};
    // The sky ends under the roof of whatever stands around it, and goes on over the head of the guest.
    if (back && hasSky) {
      many.add(new PlaneGeometry(9, 4.92), back, v(0, 2.16, -5));
      many.add(lying(true), CEILINGS.get(back) ?? back, v(0, 4.6, -2.5), LYING.clone().invert());
    }
    many.add(hasSky ? lying(false) : slab(half * 2, 5.2), floor, v(0, 0, -2.4), LYING);
    many.into(inner);
    wood.into(inner);
    if (places.length) halo(inner, places, scale);
    group.add(inner);
    group.scale.setScalar(scale);
    return { group, move: (k, t) => {
      group.visible = k > 0.002;
      // It comes forward out of the dark.
      inner.position.z = (1 - k) * -2.2;
      inner.scale.set(0.75 + 0.25 * k, 0.55 + 0.45 * k, Math.max(0.05, k));
      move?.(k, t);
    } };
  };
  const walk = (many: Many, wood: Timber, half = 2.45) => {
    const x = 1.15;
    for (const e of [-1, 1]) {
      wood.box(stone, half - x, 0.2, 5, (e * (x + half)) / 2, 0.1, -2.5);
      wood.box(gold, 0.05, 0.05, 5, e * (x + 0.02), 0.2, -2.5);
      many.add(slab(5, 0.18), tiles, v(e * (x - 0.005), 0.09, -2.5), e > 0 ? onRight : onLeft);
    }
  };
  const swing = (parent: Object3D, build: (many: Many) => void, x: number, y: number, z: number) => {
    const [many, hook] = [new Many(), new Group()];
    build(many);
    many.into(hook);
    hook.position.set(x, y, z);
    parent.add(hook);
    return hook;
  };
  const bay = thick(wallWith(1, 3.4, 0.72, 2.6), 0.25);
  const bayRim = thick(rimOf(0.71, 2.58, 0.07), 0.3);
  const arches = (many: Many, x: number, y = 0.2, size = 1) => {
    for (const e of [-1, 1]) for (const i of range(3)) {
      many.add(bay, stone, v(e * x, y, -0.9 - i * 1.7), e > 0 ? onRight : onLeft, v(0.85, size, 1));
      many.add(bayRim, gold, v(e * x, y, -0.9 - i * 1.7), e > 0 ? onRight : onLeft, v(0.85, size, 1));
    }
  };
  const places = {
    /** A court with a pool and cypresses, and the palace at its end. */
    court: scene((many, wood, group, half) => {
      walk(many, wood, half);
      arches(many, 2.35);
      const far = new Group();
      for (const { object } of palace(0.5).parts) far.add(object);
      far.position.set(0, 0, -4);
      far.scale.setScalar(0.9);
      group.add(far);
      for (const e of [-1, 1]) for (const i of range(3)) {
        many.add(JAR, tiles, v(e * 1.5, 0.2, -0.5 - i * 1.4), undefined, 0.6);
        many.add(kit.cypress, leaf, v(e * 1.5, 0.52, -0.5 - i * 1.4), turnY(i * 2), v(0.55, 1.7, 0.55));
      }
      return { back: DUSK_, places: [-1, 1].flatMap((e) => range(3).map((i) => ({ at: v(e * 2.1, 2, -0.9 - i * 1.7), size: 1.1 }))) };
    }),
    /** Windows of colored glass all around. */
    glass: scene((many, wood) => {
      walk(many, wood);
      const big = openingGlass(0.62, 3.4);
      for (const [x, z, turn] of [[-2.3, -1, onLeft], [-2.3, -2.8, onLeft], [2.3, -1, onRight], [2.3, -2.8, onRight], [-1.35, -4.2, undefined], [0, -4.2, undefined], [1.35, -4.2, undefined]] as const) {
        const tall = x === 0 ? 1.28 : 1;
        many.add(big, kit.window_, v(x, 0.5, z), turn, v(1, tall, 1));
        many.add(GLASS_RIM, gold, v(x, 0.5, z), turn, v(1, tall, 1));
      }
      wood.box(shade, 9, 8, 0.1, 0, 3, -4.35);
      for (const e of [-1, 1]) wood.box(shade, 0.1, 8, 5, e * 2.45, 3, -2.4);
      lamp(many, 0, 4.9, -1.6, 1.7, 3);
      return { places: [{ at: v(0, 4.1, -1.6), size: 2.4 }] };
    }),
    /** Bows of water over a channel between roses. */
    jets: scene((many, wood, group) => {
      walk(many, wood);
      const much = { value: 0 };
      kit.jets(group, range(9).flatMap((i) => [-1, 1].map((e) => ({ at: v(e * 1.12, 0.22, -0.2 - i * 0.52), turn: e > 0 ? Math.PI : 0, size: v(1, 1.7 + (i % 2) * 0.3, 1) }))), much);
      const roses = new InstancedMesh(BALL, new MeshBasicMaterial({ color: 0xcfc8ba }), 90);
      const matrix = new Matrix4();
      for (const i of range(90)) roses.setMatrixAt(i, matrix.makeScale(0.06, 0.06, 0.06).setPosition((i % 2 ? 1 : -1) * (1.4 + random() * 0.5), 0.62 + random() * 0.2, -random() * 4.6));
      group.add(roses);
      for (const e of [-1, 1]) {
        wood.box(leaf, 0.55, 0.5, 4.8, e * 1.65, 0.45, -2.4);
        for (const i of range(4)) many.add(kit.cypress, leaf, v(e * 2.35, 0.2, -0.4 - i * 1.25), turnY(i + e), v(0.8, 3.1 + (i % 2) * 0.5, 0.8));
      }
      const gate = { x: 0, z: -4.5 };
      many.add(facade, stone, v(gate.x, 0, gate.z));
      many.add(facadeRim, gold, v(gate.x, 0, gate.z));
      many.add(field, drawnEights, v(gate.x, 0, gate.z + 0.11));
      for (const k of range(7)) many.add(kit.merlon, stone, v((k - 3) * 0.74, 3.2, gate.z), undefined, 0.62);
      return { back: DUSK_, move: (k) => {
        much.value = k;
      } };
    }),
    /** Pillars with bows in two colors, and light through a roof with stars. */
    pillars: scene((many, wood, group) => {
      for (const x of [-1.85, -0.95, 0.95, 1.85]) for (const i of range(4)) {
        many.add(kit.column, stone, v(x, 0, -0.5 - i * 1.3), undefined, v(0.72, 2.3, 0.72));
        if (i < 3) BOW.forEach((bow, n) => many.add(bow, n % 2 ? stone : kit.inlay, v(x, 2.3, -1.15 - i * 1.3), onLeft));
      }
      wood.box(dark, 7, 0.1, 5.4, 0, 4.9, -2.5);
      const holes = range(22).map((i) => v(((i * 0.618) % 1) * 4.4 - 2.2, 4.84, -0.2 - (i / 22) * 4.4));
      holes.forEach((at, i) => many.add(STAR, ember, at, LYING.clone().invert(), 0.1 + (i % 3) * 0.05));
      const power = { value: 0 };
      kit.shafts(group, holes.filter((_, i) => i % 2 === 0).map((at, i) => ({ at, long: 4.8, r: 0.22 + (i % 3) * 0.07, lean: 0.12 + (i % 3) * 0.03 })), power);
      return { move: (k) => {
        power.value = k * 0.8;
      } };
    }),
    /** A hundred lamps. */
    lamps: scene((many, _, group) => {
      const spots: { at: Vector3; size: number }[] = [];
      for (const [r, y, count] of [[0.8, 3.1, 7], [1.5, 3.9, 11], [2.1, 2.5, 13], [1.6, 5, 9]] as const) for (const i of range(count)) {
        const a = (i / count) * Math.PI * 2 + r * 2;
        const at = v(Math.cos(a) * r, y + Math.sin(a * 3) * 0.2, -2.3 + Math.sin(a) * r);
        lamp(many, at.x, at.y, at.z, 0.72, 7 - at.y);
        spots.push({ at: at.clone().setY(at.y - 0.35), size: 1 });
      }
      const ring = new Mesh(thick(ringShape(1.5, 0.05), 0.05), brass);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 4.1, -2.3);
      group.add(ring);
      for (const i of range(16)) many.add(STAR, ember, v(Math.cos(i * 2.4) * (0.5 + i * 0.12), 0.05, -2.2 + Math.sin(i * 2.4) * (0.5 + i * 0.1)), LYING, 0.09);
      return { places: spots };
    }),
    /** Stars afloat around a small round house. */
    lake: scene((many, _, group) => {
      for (const { object } of palace(0.42).parts.slice(1)) {
        object.position.set(0, 0, -3.9);
        group.add(object);
      }
      const COUNT = 46;
      const boats = new InstancedMesh(THICK_STAR, ember, COUNT);
      boats.frustumCulled = false;
      group.add(boats);
      const own = range(COUNT).map((i) => ({ x: (random() - 0.5) * 5, z: -random() * 3.6, s: 0.07 + random() * 0.06, a: i }));
      const [matrix, turn] = [new Matrix4(), new Quaternion()];
      return { back: DUSK_, places: own.filter((_one, i) => i % 3 === 0).map(({ x, z, s }) => ({ at: v(x, 0.12, z), size: s * 6 })), move: (_k, t) => {
        own.forEach(({ x, z, s, a }, i) => boats.setMatrixAt(i, matrix.compose(v(x + Math.sin(t * 0.3 + a) * 0.06, 0.05 + Math.sin(t + a) * 0.01, z), turn.setFromAxisAngle(v(0, 0, 1), t * 0.1 + a).premultiply(LYING), v(s, s, s))));
        boats.instanceMatrix.needsUpdate = true;
      } };
    }),
    /** A half dome of cells over a door of gold lines. */
    combs: scene((many, wood) => {
      walk(many, wood);
      for (const e of [-1, 1]) {
        wood.box(stone, 0.2, 6, 5, e * 2.5, 3, -2.5);
        many.add(slab(4.8, 2.6), drawn, v(e * 2.39, 1.9, -2.4), e > 0 ? onRight : onLeft);
      }
      wood.box(stone, 5, 6, 0.2, 0, 3, -4.6);
      many.add(field, drawnEights, v(0, 0.2, -4.48));
      many.add(door, ember, v(0, 0.2, -4.47));
      many.add(facadeRim, gold, v(0, 0.2, -4.48));
      for (const i of range(7)) {
        const up = (i / 7) * Math.PI * 0.5;
        const r = 2.45 * Math.cos(up) ** 0.8;
        const count = Math.max(4, Math.round(12 * Math.cos(up)));
        for (const k of range(count)) {
          const a = ((k + 0.5) / count) * Math.PI;
          many.add(kit.cell, kit.comb, v(Math.cos(a) * r, 3.3 + i * 0.3, -4.4 + Math.sin(a) * r * 0.95), turnY(Math.PI / 2 - a), v(((Math.PI * r) / count) * 1.12, 0.46, 0.7));
        }
      }
      return { places: [{ at: v(0, 2.9, -3.4), size: 2.6 }] };
    }),
    /** The last: a lamp as large as a house, under the open night. */
    dome: scene((many, wood, group) => {
      for (const [s, y, look] of [[1.9, 0.02, stone], [1.4, 0.2, tiles], [0.95, 0.38, gold]] as const) many.add(THICK_STAR, look, v(0, y, -2.4), LYING, v(s, s, 1));
      const great = swing(group, (one) => lamp(one, 0, 0, 0, 3.3, 4), 0, 4.3, -2.4);
      for (const i of range(6)) {
        const a = (i / 5) * Math.PI;
        many.add(kit.column, stone, v(Math.cos(a) * 2.35, 0, -2.4 - Math.sin(a) * 2), undefined, v(1, 3.6, 1));
      }
      for (const i of range(14)) many.add(kit.lampGlass, ember, v(Math.cos(i * 0.449) * 1.55, 0.62, -2.4 + Math.sin(i * 0.449) * 1.55), undefined, 0.6);
      wood.box(gold, 0.01, 0.01, 0.01, 0, 0, -3);
      return { places: [{ at: v(0, 2.3, -2.4), size: 5 }], move: (_k, t) => {
        great.rotation.set(0, t * 0.25, Math.sin(t * 0.8) * 0.02);
      } };
    }),
  };
  return { palace, places, halo, dome, tower };
}

const BALL = new SphereGeometry(1, 10, 8);
const NEEDLE = new CylinderGeometry(0.4, 1, 1, 6).translate(0, 0.5, 0);
const ROUND = new CylinderGeometry(1, 1, 1, 20).translate(0, 0.5, 0);
const CUP = new CylinderGeometry(1, 0.7, 1, 16).translate(0, 0.5, 0);
const GLASS_RIM = thick(rimOf(0.61, 3.38, 0.07), 0.16);
/** A window whose pattern is measured, not stretched. */
function openingGlass(w: number, h: number) {
  const geometry = filled(openingOf(w, h));
  const [at, uv] = [geometry.getAttribute("position"), geometry.getAttribute("uv")];
  for (const i of range(at.count)) uv.setXY(i, at.getX(i) * 1.2, at.getY(i) * 0.7);
  return geometry;
}
const BOW = range(7).map((i) => {
  const [a, b] = [(i / 7) * Math.PI, ((i + 1) / 7) * Math.PI];
  const arc = (from: number, to: number, r: number) => range(4).map((k) => from + ((to - from) * k) / 3).map((u) => [Math.cos(u) * r, Math.sin(u) * r] as const);
  return thick(pathOf([...arc(a, b, 0.76), ...arc(b, a, 0.54)]), 0.24);
});

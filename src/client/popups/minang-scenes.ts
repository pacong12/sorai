import { Color, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector2 } from "three";
import { random, range, smooth, Timber, v } from "../tours/kit";
import { type craft, FLOOR } from "../tours/minang-kit";

import { paperTools, type Sky, sky } from "./paper";
import { PopUp, type Stage } from "./stage";

/** What stands up from the pages of the Minang theme. Everything is measured in meters of the nagari; a page is 12 meters wide. */
export const ACROSS = 12;
export type Craft = ReturnType<typeof craft>;
/** `k`: how far the page is open. */
export type Standing = { pop: PopUp; move: (t: number, k: number) => void };
const [DAWN, NOON, GOLDEN, DUSK, NIGHT] = [
  { top: "#4f9fc4", low: "#ffe3ad", sun: [-0.2, 0.56, 0.1, "#fff3c4"], clouds: "#fff8e8" },
  { top: "#3f95cf", low: "#dff1e2", sun: [0.28, 0.66, 0.07, "#fffbe0"], clouds: "#ffffff" },
  { top: "#4a6fa8", low: "#ffbf6b", sun: [0.06, 0.34, 0.17, "#ffe9a8"], clouds: "#ffd9a0" },
  { top: "#2b2a66", low: "#f0764a", sun: [-0.16, 0.25, 0.14, "#ffb765"], stars: 30, clouds: "#a8527a" },
  { top: "#0a1034", low: "#39386f", sun: [0.24, 0.66, 0.075, "#fff4d2"], stars: 120, clouds: "#27306a" },
] as const satisfies readonly Sky[];
export const SKIES = { DAWN, NOON, GOLDEN, DUSK, NIGHT };

export function paperShop(kit: Craft, { time, height }: Pick<Stage, "time" | "height">) {
  const { paper, edge, grain, cut, ridge, ground, candles, birds } = paperTools(kit.std, { time, height });
  const { std, gold, brass, teak, redwood, velvet, goldCloth, night } = kit;
  /** The board at the back of every page; its upper edge goes up at both ends, as the roof of a rumah gadang does. */
  const backdrop = (look: Sky, wide = 11.6, tall = 8.2) => {
    const shape = new Shape();
    shape.moveTo(-wide / 2, 0);
    shape.lineTo(-wide / 2 - 0.25, tall);
    shape.bezierCurveTo(-wide / 2 + 0.5, tall * 0.8, -wide * 0.25, tall * 0.79, 0, tall * 0.79);
    shape.bezierCurveTo(wide * 0.25, tall * 0.79, wide / 2 - 0.5, tall * 0.8, wide / 2 + 0.25, tall);
    shape.lineTo(wide / 2, 0);
    const across = wide + 0.5;
    const map = sky(look, across / tall);
    map.repeat.set(1 / across, 1 / tall);
    map.offset.set(0.5, 0);
    const board = cut(shape, std(map, { roughness: 0.95 }), 0.14);
    const line = new Group();
    const points = shape.getPoints(24).filter(({ y }) => y > tall * 0.5);
    const trim = new Timber();
    trim.into(line);
    points.slice(1).forEach((b, i) => {
      const a = points[i] ?? b;
      const bar = new Mesh(new CylinderGeometry(0.07, 0.07, a.distanceTo(b) + 0.04, 6), gold);
      bar.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0.15);
      bar.rotation.z = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
      line.add(bar);
    });
    for (const side of [-1, 1]) {
      const tip = new Mesh(new SphereGeometry(0.2, 14, 10), brass);
      tip.position.set(side * (wide / 2 + 0.25), tall + 0.1, 0.07);
      line.add(tip);
    }
    board.add(line);
    return board;
  };
  const glass = (strength: number) => new MeshBasicMaterial({ color: new Color(1, 0.48, 0.13).multiplyScalar(strength) });
  const house = (pop: PopUp, size: number, z: number, from = 0.2, lights = 0) => {
    const all = new Group();
    all.position.z = z;
    const { leaves } = kit.house(all);
    const gloom = new Mesh(new PlaneGeometry(1.5, 2.4), lights ? glass(1.25 * lights) : new MeshBasicMaterial({ color: 0x2b120b }));
    gloom.position.set(0, FLOOR + 1.15, -0.06);
    all.add(gloom);
    if (lights) for (const x of [-3.35, -1.75, 1.75, 3.35]) {
      const window = new Mesh(new PlaneGeometry(0.72, 1.22), glass(1.5 * lights));
      window.position.set(x, FLOOR + 1.68, 0.065);
      all.add(window);
    }
    pop.unfold(all, from, size);
    return { all, leaves };
  };
  const flagsAt = (pop: PopUp, places: readonly (readonly [x: number, z: number])[], tall = 0.72) => {
    for (const side of [-1, 1]) {
      const row = new Group();
      kit.marawa(row, places.map(([x, z]) => v((side * x) / tall, 0, z / tall)));
      pop.unfold(row, 0.5, tall);
    }
  };
  const trees = (pop: PopUp, places: readonly (readonly [number, number, number])[], size = 0.55) => {
    const grove = new Group();
    kit.palms(grove, places.map(([x, z, h]) => [x / size, z / size, h / size] as const));
    pop.unfold(grove, 0.35, size);
  };
  const open = (scale: number) => new PopUp(scale);
  const umbrellaOn = (parent: Object3D, size: number, tall: number, x: number, z: number) => {
    const over = kit.umbrella(size);
    over.position.set(x, tall, z);
    const pole = new Mesh(new CylinderGeometry(0.03, 0.03, tall, 8), brass);
    pole.position.set(x, tall / 2, z);
    parent.add(over, pole);
    return over;
  };
  // ---- The places, each with a movement of its own.
  const morning = (scale: number): Standing => {
    const pop = open(scale);
    ground(pop, "#7fa652");
    pop.hinge(backdrop(DAWN), 0, -4.5);
    pop.hinge(ridge(11.2, 3.9, 1.4, 0.6, "#7fb0a0"), 0, -4.1, 0.08);
    pop.hinge(ridge(11.4, 2.6, 2, 2.4, "#4f8a5a"), 0, -3.8, 0.16);
    const { leaves } = house(pop, 0.55, -0.4);
    trees(pop, [[-4.7, -1.6, 4.4], [4.8, -2, 5], [-5.1, 1, 3.3], [5.2, 0.8, 3.5]]);
    flagsAt(pop, [[1.7, 1.9], [2.5, 2.5], [3.3, 3.1]]);
    const fly = birds(pop, 5, "#fff8ea", -3);
    return { pop, move: (t, k) => {
      fly(t);
      leaves.forEach((leaf, i) => {
        leaf.rotation.y = (i ? 1 : -1) * smooth(0.85, 1, k) * 1.8;
      });
    } };
  };

  const fields = (scale: number): Standing => {
    const pop = open(scale);
    ground(pop, "#a9bf55");
    pop.hinge(backdrop(NOON), 0, -4.5);
    pop.hinge(ridge(11.3, 4.6, 1.2, 4.2, "#8cb9b4"), 0, -4.15, 0.06);
    // Steps of paper: each goes up after the one below it.
    const COLORS = ["#d2c45a", "#9dbb4b", "#7aa845", "#c9b64c", "#5f9640", "#86b04a"];
    COLORS.forEach((color, i) => {
      const [wide, deep] = [10.6 - i * 1.15, 6.6 - i * 1.02];
      const shape = new Shape();
      for (const j of range(41)) {
        const a = (j / 40) * Math.PI;
        const r = 1 + Math.sin(a * 5 + i * 1.3) * 0.055;
        const [x, y] = [Math.cos(a) * (wide / 2) * r, -Math.sin(a) * deep * r];
        if (j) shape.lineTo(x, y);
        else shape.moveTo(x, y);
      }
      const step = cut(shape, color, 0.5);
      step.rotation.x = -Math.PI / 2;
      step.position.set((i % 2 ? 0.35 : -0.25) * Math.min(1, i), 0.1, -3.8);
      pop.group.add(step);
      pop.add(0.1 + i * 0.13, (k) => {
        step.position.y = 0.1 + k * i * 0.5;
        step.scale.z = Math.max(0.02, k);
      });
    });
    const hut = kit.barn();
    hut.position.set(0.3, 3.1, -3.1);
    pop.group.add(hut);
    pop.add(0.85, (k) => hut.scale.setScalar(Math.max(0.001, k * 0.5)));
    // Rows of young rice along the edges of the steps.
    const spots = COLORS.flatMap((_, i) => range(34 - i * 4).map((j, __, all) => {
      const a = 0.12 + (j / (all.length - 1)) * (Math.PI - 0.24);
      return { i, at: v(Math.cos(a) * (10.6 - i * 1.15) * 0.46 + (i % 2 ? 0.35 : -0.25) * Math.min(1, i), 0, -3.8 + Math.sin(a) * (6.6 - i * 1.02) * 0.92), turn: random() * 3 };
    }));
    const tuft = new Shape();
    tuft.moveTo(-0.05, 0);
    for (const [x, y] of [[-0.24, 0.5], [-0.05, 0.3], [0, 0.66], [0.07, 0.3], [0.25, 0.46], [0.05, 0]] as const) tuft.lineTo(x, y);
    const rice = new InstancedMesh(new ExtrudeGeometry(tuft, { depth: 0.02, bevelEnabled: false }), paper("#4d8a3a"), spots.length);
    rice.castShadow = true;
    rice.frustumCulled = false;
    pop.group.add(rice);
    const [matrix, turn, size] = [new Matrix4(), new Quaternion(), v(1, 1, 1)];
    let grown = 0;
    pop.add(0.8, (k) => {
      grown = k;
    });
    const fly = birds(pop, 7, "#ffffff", -2.6);
    return { pop, move: (t) => {
      fly(t * 1.3);
      spots.forEach(({ at, i, turn: own }, n) => {
        turn.setFromAxisAngle(v(0, 0, 1), Math.sin(t * 1.7 + at.x * 0.8 + at.z) * 0.16);
        size.setScalar(Math.max(0.001, grown) * (0.85 + own * 0.1));
        rice.setMatrixAt(n, matrix.compose(v(at.x, 0.58 + i * 0.5, at.z), turn, size));
      });
      rice.instanceMatrix.needsUpdate = true;
    } };
  };

  const lake = (scale: number): Standing => {
    const pop = open(scale);
    ground(pop, "#3f7f9c");
    pop.hinge(backdrop(GOLDEN), 0, -4.5);
    pop.hinge(ridge(11.4, 3.3, 1.7, 1.2, "#8a7592"), 0, -4.1, 0.08);
    pop.hinge(ridge(11.6, 1.8, 2.6, 3.4, "#5b5f7c"), 0, -3.75, 0.14);
    const waves = range(6).map((i) => {
      const shape = new Shape();
      shape.moveTo(-5.6, 0);
      for (const j of range(81)) shape.lineTo(-5.6 + j * 0.14, 0.5 + 0.16 * Math.sin(j * 0.56) + 0.05 * Math.sin(j * 1.4));
      shape.lineTo(5.6, 0);
      const wave = cut(shape, ["#f2b06a", "#d9926e", "#7f9fae", "#4f90a8", "#3a7c99", "#2c6a88"][i] ?? "#3a7c99", 0.06);
      pop.hinge(wave, 0, -3 + i * 1.18, 0.2 + i * 0.07);
      return wave;
    });
    const boats = [[-2.2, 0.1, 1.05, 1], [2.3, -1.1, 0.85, -1], [0.3, 1.9, 1.25, 1]].map(([x = 0, z = 0, size = 1, way = 1], i) => {
      const boat = new Group();
      const hull = new Shape();
      hull.moveTo(-1.5, 0.55);
      hull.quadraticCurveTo(-0.9, 0, 0, 0);
      hull.quadraticCurveTo(0.9, 0, 1.6, 0.7);
      hull.quadraticCurveTo(0.8, 0.36, 0, 0.36);
      hull.quadraticCurveTo(-0.8, 0.36, -1.5, 0.55);
      const sail = new Shape();
      sail.moveTo(0.06, 0.5);
      sail.quadraticCurveTo(1.35, 1.1, 0.06, 2.9);
      const jib = new Shape();
      jib.moveTo(-0.06, 0.6);
      jib.quadraticCurveTo(-0.75, 1, -0.06, 2.2);
      const mast = new Mesh(new CylinderGeometry(0.035, 0.045, 2.8, 8), teak);
      mast.position.set(0, 1.6, 0.05);
      const [wood, big, small] = [cut(hull, "#8a2f24", 0.3), cut(sail, i % 2 ? "#f0c14f" : "#fff4dd", 0.03), cut(jib, "#c8323a", 0.03)];
      wood.position.z = -0.12;
      boat.add(wood, big, small, mast);
      boat.position.set(x, 0, z);
      pop.group.add(boat);
      let grown = 0;
      pop.add(0.55 + i * 0.1, (k) => {
        grown = k;
      });
      return (t: number) => {
        boat.scale.set(way * size, size * Math.max(0.004, grown), size);
        boat.position.set(x + Math.sin(t * 0.22 + i * 2) * 1.1 * way, 0.28 + Math.sin(t * 1.1 + i) * 0.07, z);
        boat.rotation.z = Math.sin(t * 0.9 + i * 1.4) * 0.07;
      };
    });
    const fly = birds(pop, 4, "#fff2d8", -2.8);
    return { pop, move: (t) => {
      waves.forEach((wave, i) => {
        wave.position.x = Math.sin(t * (0.5 + i * 0.05) + i * 2.1) * 0.35;
      });
      for (const sail of boats) sail(t);
      fly(t);
    } };
  };

  /** A carousel of umbrellas, with ribbons to its foot. */
  const carousel = (scale: number): Standing => {
    const pop = open(scale);
    ground(pop, "#e3c79a");
    pop.hinge(backdrop({ top: "#7c3f74", low: "#ffd39a", sun: [0, 0.5, 0.24, "#ffeebc"], clouds: "#ffdcc0" }), 0, -4.5);
    pop.hinge(ridge(11.4, 2.4, 2, 0.4, "#b0705f"), 0, -4.05, 0.1);
    const wheel = new Group();
    const middle = new Mesh(new CylinderGeometry(0.1, 0.16, 5.6, 14), redwood);
    middle.position.y = 2.8;
    const crown = kit.umbrella(1.9);
    crown.position.y = 5.55;
    const second = kit.umbrella(1.15);
    second.position.y = 6.15;
    wheel.add(middle, crown, second);
    const hung = range(8).map((i) => {
      const a = (i / 8) * Math.PI * 2;
      const arm = new Group();
      arm.rotation.y = a;
      const small = kit.umbrella(0.62);
      const thread = new Mesh(new CylinderGeometry(0.014, 0.014, 2.3, 4), brass);
      const ribbon = new Mesh(new CylinderGeometry(0.02, 0.02, 3.1, 4), [velvet, goldCloth, night][i % 3]);
      ribbon.position.set(1, 1.25, 0);
      ribbon.rotation.z = -0.75;
      arm.add(small, thread, ribbon);
      wheel.add(arm);
      return { arm, small, thread, i };
    });
    const foot = new Mesh(new CylinderGeometry(1.5, 1.8, 0.45, 32), kit.carvedRed);
    foot.position.y = 0.3;
    wheel.add(foot);
    wheel.position.z = -0.6;
    pop.unfold(wheel, 0.25, 0.98);
    return { pop, move: (t, k) => {
      wheel.rotation.y = t * 0.35 + (1 - k) * 3;
      for (const { small, thread, i } of hung) {
        const [r, y] = [2.9 * smooth(0.5, 1, k), 3 + Math.sin(t * 1.1 + i * 1.57) * 0.45];
        small.position.set(r, y, 0);
        small.rotation.y = -t;
        thread.position.set(r * 0.8, (y + 5.3) / 2, 0);
        thread.rotation.z = 0.3;
      }
    } };
  };

  const store = (scale: number): Standing => {
    const pop = open(scale);
    ground(pop, "#b48a4a");
    pop.hinge(backdrop(DUSK), 0, -4.5);
    pop.hinge(ridge(11.4, 2.9, 1.8, 5, "#5a3a68"), 0, -4.05, 0.1);
    for (const [x, z, size, turn, from] of [[-3.3, -1.4, 1.15, 0.45, 0.2], [3.3, -1.5, 1.15, -0.45, 0.3], [0, -2.6, 1.4, 0, 0.42]] as const) {
      const barn = kit.barn();
      barn.position.set(x, 0.1, z);
      barn.rotation.y = turn;
      pop.unfold(barn, from, size);
    }
    trees(pop, [[-5.2, -2.8, 4.6], [5.2, -3, 4.9]]);
    const sheaf = new Shape();
    sheaf.moveTo(-0.12, 0);
    sheaf.bezierCurveTo(-0.5, 0.15, -0.1, 0.6, -0.55, 1.35);
    sheaf.quadraticCurveTo(0, 1.75, 0.55, 1.35);
    sheaf.bezierCurveTo(0.1, 0.6, 0.5, 0.15, 0.12, 0);
    [[-1.9, 1.1], [-3.4, 1.6], [1.9, 1.1], [3.4, 1.6], [-0.9, 2.4], [0.9, 2.4]].forEach(([x = 0, z = 0], i) => {
      const bundle = cut(sheaf, i % 2 ? "#e9b949" : "#d9a23a", 0.16);
      const tie = new Mesh(new TorusGeometry(0.2, 0.06, 6, 14), velvet);
      tie.rotation.x = Math.PI / 2;
      tie.position.set(0, 0.55, 0.08);
      bundle.add(tie);
      pop.hinge(bundle, x, z, 0.45 + i * 0.05);
    });
    const fires = [[-2.5, 2.8], [2.5, 2.8], [-4.8, 0.6], [4.8, 0.6]] as const;
    const poles = new Group();
    const sticks = new Timber();
    for (const [x, z] of fires) sticks.box(teak, 0.09, 1.8, 0.09, x, 0.9, z);
    sticks.into(poles);
    pop.unfold(poles, 0.5);
    const { lit } = candles(pop, scale, fires.map(([x, z]) => ({ at: v(x, 2.1, z), size: 0.5 })));
    return { pop, move: (_, k) => {
      lit.value = smooth(0.8, 1, k);
    } };
  };

  /** Plates with candles go round and up and down, as in the dance of Solok. */
  const dance = (scale: number): Standing => {
    const pop = open(scale);
    ground(pop, "#5a2438");
    pop.hinge(backdrop({ top: "#1a1440", low: "#a04a5c", stars: 60, clouds: "#5a3568" }), 0, -4.5);
    const RINGS = [[1.5, 8], [2.7, 13], [3.9, 18]] as const;
    for (const [r] of RINGS) {
      const ring = new Mesh(new TorusGeometry(r, 0.045, 6, 60), gold);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.16, -0.3);
      ring.scale.y = 0.85;
      pop.group.add(ring);
      pop.add(0.2, (k) => ring.scale.set(Math.max(0.01, k), Math.max(0.01, k * 0.85), 1));
    }
    const house_ = new Group();
    kit.house(house_);
    house_.position.set(0, 0, -3.2);
    house_.scale.set(0.5, 0.5, 0.12);
    const flat = new Group();
    flat.add(house_);
    pop.unfold(flat, 0.2);
    const all = RINGS.flatMap(([ring, n]) => range(n).map((i) => ({ ring, a: (i / n) * Math.PI * 2 })));
    const dish = new LatheGeometry([[0, 0], [0.18, 0], [0.34, 0.07], [0.35, 0.08], [0.18, 0.024], [0, 0.024]].map(([r = 0, y = 0]) => new Vector2(r, y)), 20);
    const plates = new InstancedMesh(dish, std(null, { color: 0xfff6e4, roughness: 0.25, emissive: 0xffa040, emissiveIntensity: 0.4, side: 2 }), all.length);
    plates.frustumCulled = false;
    pop.group.add(plates);
    const { lit, spots } = candles(pop, scale, all.map(() => ({ at: v(0, 0, 0), size: 0.34 })));
    const [matrix, turn, at, one] = [new Matrix4(), new Quaternion(), v(0, 0, 0), v(1, 1, 1)];
    return { pop, move: (t, k) => {
      const up = smooth(0.35, 1, k);
      lit.value = smooth(0.7, 1, k);
      all.forEach(({ ring, a }, i) => {
        const angle = a + (ring === 2.7 ? -1 : 1) * t * 0.5;
        at.set(Math.sin(angle) * ring * up, 0.2 + up * (1.5 + (3.9 - ring) * 0.75 + Math.sin(angle * 3 + t * 1.4 + ring) * 0.5), -0.3 + Math.cos(angle) * ring * 0.85 * up);
        turn.setFromAxisAngle(v(Math.cos(angle), 0, -Math.sin(angle)), 0.4 * Math.sin(t * 1.6 + a * 2));
        plates.setMatrixAt(i, matrix.compose(at, turn, one));
        spots.setXYZ(i, at.x, at.y + 0.34, at.z);
      });
      plates.instanceMatrix.needsUpdate = true;
      spots.needsUpdate = true;
    } };
  };

  const cloths = (scale: number): Standing => {
    const pop = open(scale);
    ground(pop, "#cfae7a");
    pop.hinge(backdrop(GOLDEN), 0, -4.5);
    pop.hinge(ridge(11.3, 2.6, 1.5, 2, "#9a7f6a"), 0, -4.05, 0.1);
    const poles = new Group();
    const wood = new Timber();
    const lines = [[-2.9, 4.6], [-1.1, 3.7], [0.7, 2.9]] as const;
    for (const [z, tall] of lines) {
      for (const x of [-4.4, 4.4]) wood.box(teak, 0.12, tall, 0.12, x, tall / 2, z);
      wood.box(teak, 9.2, 0.1, 0.1, 0, tall - 0.1, z);
    }
    wood.into(poles);
    pop.unfold(poles, 0.15);
    const hung = lines.flatMap(([z, tall], row) => range(4 - (row === 2 ? 1 : 0)).map((i, _, all) => {
      const cloth = new Mesh(new PlaneGeometry(1.75, tall * 0.72, 14, 16), kit.inWind(kit.woven(["#9c1c26", "#123f35", "#3a1640", "#a86a14"][(i + row) % 4] ?? "#9c1c26"), "float free = 1. - uv.y; transformed.z += (sin(uTime * 1.8 + w.x * 9. + w.z * 5. - uv.y * 3.) * .34 + sin(uTime * 3.1 + w.x * 17.) * .1) * free * free;"));
      cloth.castShadow = true;
      const holder = new Group();
      cloth.position.y = -tall * 0.36;
      holder.position.set((i - (all.length - 1) / 2) * 2.15, tall - 0.14, z + 0.07);
      holder.add(cloth);
      pop.group.add(holder);
      pop.add(0.4 + (i + row) * 0.07, (k) => holder.scale.set(1, Math.max(0.004, k), 1));
      return holder;
    }));
    return { pop, move: (t) => hung.forEach((holder, i) => {
      holder.rotation.x = Math.sin(t * 0.9 + i) * 0.05;
    }) };
  };

  const seat = (scale: number): Standing => {
    const pop = open(scale);
    ground(pop, "#3a1526");
    pop.hinge(backdrop(NIGHT, 11.8, 8.8), 0, -4.5);
    const all = new Group();
    const drapes = kit.pelaminan(all);
    all.position.z = -2.9;
    pop.unfold(all, 0.2, 0.72);
    const steps = new Timber();
    for (const i of range(3)) steps.box(i % 2 ? goldCloth : velvet, 3.4 - i * 0.3, 0.16 + i * 0.16, 0.6, 0, 0.1 + i * 0.07, 1.9 - i * 0.5);
    const stairs = new Group();
    steps.into(stairs);
    pop.unfold(stairs, 0.3);
    const shades = new Group();
    for (const x of [-4.5, 4.5]) for (const [z, tall] of [[-1.5, 3.5], [0.6, 2.9], [2.4, 2.3]] as const) umbrellaOn(shades, 0.62, tall, x, z);
    pop.unfold(shades, 0.45);
    const places = [-1, 1].flatMap((side) => range(7).map((i) => ({ at: v(side * (1.5 + (i % 2) * 0.9 + i * 0.13), 0.5, 3.4 - i * 0.55), size: 0.3 })));
    const { lit } = candles(pop, scale, places);
    const cups = new InstancedMesh(new CylinderGeometry(0.16, 0.1, 0.16, 12), brass, places.length);
    places.forEach(({ at }, i) => cups.setMatrixAt(i, new Matrix4().makeTranslation(at.x, 0.2, at.z)));
    pop.group.add(cups);
    const LEAVES = 110;
    const foil = new InstancedMesh(new PlaneGeometry(0.1, 0.15), std(null, { color: kit.GOLD, roughness: 0.3, metalness: 0.6, side: 2, emissive: new Color(kit.GOLD), emissiveIntensity: 0.4 }), LEAVES);
    foil.frustumCulled = false;
    pop.group.add(foil);
    const falling = range(LEAVES).map(() => ({ x: (random() - 0.5) * 10, z: -2 + random() * 5.5, from: random() * 7, speed: 0.6 + random() * 0.5, turn: random() * 6 }));
    const [matrix, turn, at, one] = [new Matrix4(), new Quaternion(), v(0, 0, 0), v(1, 1, 1)];
    return { pop, move: (t, k) => {
      lit.value = smooth(0.8, 1, k);
      const parted = smooth(0.75, 1, k);
      drapes.forEach((drape, i) => {
        const out = [2.75, 2.4, 2.05][Math.floor(i / 2)] ?? 2;
        drape.scale.x = 1 + (1 - parted) * 3.4;
        drape.position.x = (i % 2 ? 1 : -1) * (out - (1 - parted) * (out - 1.08));
      });
      foil.visible = k > 0.95;
      falling.forEach((leaf, i) => foil.setMatrixAt(i, matrix.compose(at.set(leaf.x + Math.sin(t * 0.8 + leaf.turn) * 0.3, 7 - ((t * leaf.speed + leaf.from) % 7), leaf.z), turn.setFromAxisAngle(v(0.6, 0.5, 0.62), t * 2.2 + leaf.turn), one)));
      foil.instanceMatrix.needsUpdate = true;
    } };
  };

  return { paper, edge, grain, cut, ridge, backdrop, ground, candles, glass, house, flagsAt, trees, birds, umbrellaOn, places: { morning, fields, lake, carousel, store, dance, cloths, seat } };
}
export type PaperShop = ReturnType<typeof paperShop>;

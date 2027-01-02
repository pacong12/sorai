import { BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, type IUniform, type Material, Matrix4, Mesh, type Object3D, PlaneGeometry, Quaternion, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { paint, random, range, Timber, v } from "./kit";
import { tools } from "./tools";

/** T-138: what is built by hand in the nagari of the Minang theme: carved wood, songket, roofs, umbrellas, the house and the pelaminan. The walk (minang.ts) and the pop-ups (../popups/minang.ts) are made of the same things. */
export const FLOOR = 1.7;

type Cut = { ground: string; vine: string; leaf: string; flower: string; line: string };
/** Kaluak paku, the fern shoot that curls inward first and then out to the world; one tile goes on into the next. */
export const fern = (cut: Cut) => (c: CanvasRenderingContext2D) => {
  const [W, H] = [1024, 512];
  c.fillStyle = cut.ground;
  c.fillRect(0, 0, W, H);
  c.lineCap = c.lineJoin = "round";
  const coil = (x: number, y: number, r: number, from: number, side: 1 | -1, color: string) => {
    const point = (u: number) => {
      const [a, reach] = [from + side * u * Math.PI * 2 * 1.7, r * (1 - u) ** 0.8];
      return [x + Math.cos(a) * reach, y + Math.sin(a) * reach, a, reach] as const;
    };
    for (let i = 0; i < 13; i++) {
      const [px, py, a, reach] = point((i / 13) * 0.62);
      c.save();
      c.translate(px, py);
      c.rotate(a + side * 0.75);
      c.fillStyle = cut.leaf;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(reach * 0.2, -reach * 0.2, reach * 0.48, reach * 0.04);
      c.quadraticCurveTo(reach * 0.2, reach * 0.16, 0, 0);
      c.fill();
      c.restore();
    }
    for (const [width, style] of [[1, color], [0.28, cut.line]] as const)
      for (let i = 0; i < 40; i++) {
        const [[ax, ay], [bx, by]] = [point(i / 42), point((i + 1.2) / 42)];
        c.strokeStyle = style;
        c.lineWidth = Math.max(1.5, r * 0.15 * (1 - i / 60) * width);
        c.beginPath();
        c.moveTo(ax, ay);
        c.lineTo(bx, by);
        c.stroke();
      }
  };
  const flower = (x: number, y: number, r: number) => {
    for (const [reach, count, color] of [[1, 8, cut.flower], [0.6, 8, cut.leaf]] as const)
      for (let i = 0; i < count; i++) {
        c.save();
        c.translate(x, y);
        c.rotate(((i + (reach < 1 ? 0.5 : 0)) * Math.PI * 2) / count);
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(r * reach * 0.6, 0, r * reach * 0.42, r * reach * 0.2, 0, 0, 7);
        c.fill();
        c.restore();
      }
    c.fillStyle = cut.vine;
    c.beginPath();
    c.arc(x, y, r * 0.24, 0, 7);
    c.fill();
  };
  const middle = H / 2;
  const wave = (x: number) => middle + Math.sin((x / W) * Math.PI * 4) * 62;
  c.strokeStyle = cut.vine;
  c.lineWidth = 17;
  c.beginPath();
  for (let x = -20; x <= W + 20; x += 8) c.lineTo(x, wave(x));
  c.stroke();
  for (const shift of [-W, 0, W])
    range(4).forEach((i) => {
      const [x, up] = [shift + 128 + i * 256, i % 2 ? 1 : -1];
      coil(x + 6, middle - up * 62, 92, up > 0 ? Math.PI * 0.75 : -Math.PI * 0.75, up > 0 ? 1 : -1, cut.vine);
      coil(x + 118, middle - up * 142, 48, up > 0 ? Math.PI * 0.9 : -Math.PI * 0.9, up > 0 ? 1 : -1, cut.vine);
      coil(x - 96, middle - up * 132, 42, up > 0 ? 0.2 : -0.2, up > 0 ? -1 : 1, cut.vine);
      flower(x + 128, middle + up * 20, 38);
    });
  // Ducks going home in a row: hooks along both edges.
  for (const y of [24, H - 24]) {
    c.fillStyle = cut.ground;
    c.fillRect(0, y - 24, W, 48);
    c.strokeStyle = cut.vine;
    c.lineWidth = 5;
    for (const edge of [y - 20, y + 20]) {
      c.beginPath();
      c.moveTo(0, edge);
      c.lineTo(W, edge);
      c.stroke();
    }
    for (let i = 0; i < 32; i++) {
      const x = i * 32 + 16;
      c.strokeStyle = i % 2 ? cut.flower : cut.leaf;
      c.beginPath();
      c.moveTo(x - 15, y + 8);
      c.bezierCurveTo(x - 6, y + 14, x + 2, y + 4, x + 1, y - 2);
      c.bezierCurveTo(x, y - 12, x + 15, y - 12, x + 12, y);
      c.stroke();
    }
  }
};

/** Songket: threads of gold on cloth. `part` paints either its color or what in it is metal. */
export const songket = (ground: string, gold: string, pale: string) => (c: CanvasRenderingContext2D) => {
  const [W, H] = [1024, 1280];
  c.fillStyle = ground;
  c.fillRect(0, 0, W, H);
  const diamond = (x: number, y: number, rx: number, ry: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y - ry);
    c.lineTo(x + rx, y);
    c.lineTo(x, y + ry);
    c.lineTo(x - rx, y);
    c.fill();
  };
  for (let row = 0; row < 15; row++)
    for (let i = 0; i <= 12; i++) {
      const [x, y] = [i * 85.33 + (row % 2 ? 42.6 : 0), 200 + row * 62];
      // The middle stays plain, for words.
      if (x > 138 && x < 886 && y > 196 && y < 1130) continue;
      diamond(x, y, 13, 17, gold);
      diamond(x, y, 7, 9, ground);
      diamond(x, y, 3.5, 4.5, pale);
    }
  c.strokeStyle = gold;
  for (const [inset, width] of [[0, 5], [13, 2]] as const) {
    c.lineWidth = width;
    c.strokeRect(150 + inset, 186 + inset, 724 - inset * 2, 950 - inset * 2);
  }
  for (const x of [150, 874]) for (const y of [186, 1136]) {
    diamond(x, y, 30, 38, gold);
    diamond(x, y, 19, 25, ground);
    diamond(x, y, 9, 12, pale);
  }
  const shoots = (base: number, up: 1 | -1) => {
    c.fillStyle = gold;
    c.fillRect(0, base - (up > 0 ? 8 : 0), W, 8);
    for (let i = 0; i < 12; i++) {
      const x = i * 85.33 + 42.66;
      for (const [part, color] of [[1, gold], [0.82, ground], [0.64, pale], [0.5, ground], [0.32, gold]] as const) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x - 40 * part, base - up * 10);
        c.lineTo(x, base - up * (10 + 66 * part));
        c.lineTo(x + 40 * part, base - up * 10);
        c.fill();
      }
    }
  };
  const band = (y: number) => {
    c.fillStyle = gold;
    c.fillRect(0, y - 20, W, 40);
    for (let i = 0; i < 26; i++) {
      diamond(i * 40 + 12, y, 17, 15, ground);
      diamond(i * 40 + 12, y, 8, 7, pale);
    }
  };
  shoots(H - 42, 1);
  shoots(42, -1);
  band(H - 21);
  band(21);
};
const METAL = { ground: "rgb(0,225,0)", gold: "rgb(0,95,190)", pale: "rgb(0,85,150)" };

/** Fibers of the sugar palm, in layers. */
const thatch = () => paint(512, 512, (c) => {
  c.fillStyle = "#54443b";
  c.fillRect(0, 0, 512, 512);
  for (let layer = 0; layer < 8; layer++) {
    const y = layer * 64;
    const shade = c.createLinearGradient(0, y, 0, y + 64);
    shade.addColorStop(0, "rgba(15,8,5,.75)");
    shade.addColorStop(0.3, "rgba(15,8,5,0)");
    c.fillStyle = shade;
    c.fillRect(0, y, 512, 64);
    for (let i = 0; i < 300; i++) {
      c.strokeStyle = random() > 0.5 ? `rgba(20,12,8,${random() * 0.5})` : `rgba(190,160,130,${random() * 0.22})`;
      c.lineWidth = 0.6 + random() * 1.6;
      const x = random() * 512;
      c.beginPath();
      c.moveTo(x, y + random() * 20);
      c.lineTo(x + random() * 8 - 4, y + 44 + random() * 24);
      c.stroke();
    }
  }
});
export const stones = () => paint(512, 1024, (c) => {
  c.fillStyle = "#8d8266";
  c.fillRect(0, 0, 512, 1024);
  for (let row = 0; row < 13; row++)
    for (let i = -1; i < 5; i++) {
      const [x, y, w] = [i * 118 + (row % 2) * 55 + random() * 14, row * 79 + random() * 6, 98 + random() * 14];
      const tone = 168 + random() * 46;
      c.fillStyle = `rgb(${tone},${tone * 0.93},${tone * 0.79})`;
      c.beginPath();
      c.roundRect(x, y, w, 66, 20);
      c.fill();
    }
});

/** A saddle of a roof with its tips to the sky: w to each side, h from the eaves to the tips. */
function saddle(w: number, h: number, deep: number): BufferGeometry {
  const [ALONG, UP] = [72, 10];
  const [places, uvs, faces] = [[] as number[], [] as number[], [] as number[]];
  for (const side of [1, -1]) {
    const base = places.length / 3;
    for (let i = 0; i <= ALONG; i++) {
      const u = (i / ALONG) * 2 - 1;
      const far = Math.abs(u);
      const ridge = h * (0.3 + 0.7 * far ** 2.7);
      const eave = h * 0.13 * far ** 3;
      const width = deep * (1 - 0.93 * far ** 3.4);
      for (let k = 0; k <= UP; k++) {
        const s = k / UP;
        places.push(u * w * (1 + 0.16 * s * far), eave + (ridge - eave) * s ** 1.2, side * width * (1 - s) ** 0.9);
        uvs.push(u * w * 0.5, s * 1.3);
      }
    }
    for (let i = 0; i < ALONG; i++)
      for (let k = 0; k < UP; k++) {
        const q = base + i * (UP + 1) + k;
        const [b, c] = [q + UP + 1, q + 1];
        if (side > 0) faces.push(q, b, c, c, b, b + 1);
        else faces.push(q, c, b, c, b + 1, b);
      }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(places, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

export function craft(main: HTMLElement, time: IUniform<number>) {
  const own = getComputedStyle(main);
  const color = (name: string, other: string) => own.getPropertyValue(`--d-${name}`).trim() || other;
  const [CLOTH, DARK, GOLD] = [color("cloth", "#9c1c26"), color("dark", "#5e0d15"), color("gold", "#f0c14f")];
  const { std, sameSize, sheet, turned, folds, inWind, beadAt, beads, palms, wood, brass } = tools(time);
  /** The gold of the palette is paint; in the sun it has to be deeper to look like metal and silk. */
  const deep = new Color(GOLD).lerp(new Color(0x7c3c04), 0.55);
  const gold = std(null, { color: deep, roughness: 0.52, metalness: 0.5 });
  const teak = std(wood, { color: new Color(2.2, 1.9, 1.6) });
  const redwood = std(wood, { color: new Color(2.6, 1.5, 1.25) });
  const shade = std(wood, { color: new Color(1.1, 0.9, 0.8), roughness: 0.9 });
  const velvet = std(null, { color: new Color(CLOTH).multiplyScalar(0.72), roughness: 0.85, side: DoubleSide });
  const night = std(null, { color: 0x231a1c, roughness: 0.85, side: DoubleSide });
  const goldCloth = std(null, { color: deep, roughness: 0.5, metalness: 0.45, side: DoubleSide });
  const carvingOf = (cut: Cut, across: number, down = 1) => {
    const map = paint(1024, 512, fern(cut));
    const bump = paint(1024, 512, fern({ ground: "#000", vine: "#fff", leaf: "#999", flower: "#ccc", line: "#777" }));
    for (const texture of [map, bump]) texture.repeat.set(across, down);
    return std(map, { bumpMap: bump, bumpScale: 5, roughness: 0.5, metalness: 0.08 });
  };
  const RED: Cut = { ground: "#7a1517", vine: GOLD, leaf: "#3f7d4a", flower: "#fff1d0", line: "#8a5a12" };
  const GREEN: Cut = { ground: "#123f35", vine: GOLD, leaf: "#b3302a", flower: "#fff1d0", line: "#8a5a12" };
  const [carvedRed, carvedGreen] = [carvingOf(RED, 1), carvingOf(GREEN, 1)];
  const woven = (ground: string) => {
    const metal = paint(1024, 1280, songket(METAL.ground, METAL.gold, METAL.pale));
    metal.colorSpace = "";
    return std(paint(1024, 1280, songket(ground, GOLD, "#fff0c2")), { roughnessMap: metal, metalnessMap: metal, roughness: 1, metalness: 1, side: DoubleSide });
  };
  const ijuk = std(thatch(), { roughness: 0.95, side: DoubleSide });
  const roof = (parent: Object3D, w: number, h: number, deep: number, x: number, y: number, z: number) => {
    const group = new Group();
    const mesh = new Mesh(saddle(w, h, deep), ijuk);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    for (const side of [-1, 1]) {
      const spire = new Mesh(new ConeGeometry(0.055 * (0.6 + h / 5), h * 0.36, 10), brass);
      spire.position.set(side * (w * 1.16 + h * 0.035), h * 1.14, 0);
      spire.rotation.z = -side * 0.2;
      const ball = new Mesh(new SphereGeometry(0.085 * (0.6 + h / 5), 14, 10), brass);
      ball.position.set(side * w * 1.16, h * 1.0, 0);
      group.add(spire, ball);
    }
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };
  // Tongues of cloth in three colors, from one end of the house to the other.
  const tongue = new Shape();
  tongue.moveTo(-0.13, 0);
  tongue.lineTo(0.13, 0);
  tongue.lineTo(0.13, -0.3);
  tongue.quadraticCurveTo(0.1, -0.42, 0, -0.52);
  tongue.quadraticCurveTo(-0.1, -0.42, -0.13, -0.3);
  const tongueShape = new ShapeGeometry(tongue, 6);
  const tongues = (parent: Object3D, count: number, place: (i: number) => { at: Vector3; turn?: number; size?: number }) => {
    [velvet, goldCloth, night].forEach((material, kind) => {
      const list = range(count).filter((i) => i % 3 === kind);
      for (const [mesh, scale, lift] of [[new InstancedMesh(tongueShape, material, list.length), 1, 0], [new InstancedMesh(tongueShape, kind === 1 ? velvet : goldCloth, list.length), 0.45, 0.006]] as const) {
        const [matrix, turn] = [new Matrix4(), new Quaternion()];
        list.forEach((i, k) => {
          const { at, turn: angle = 0, size = 1 } = place(i);
          turn.setFromAxisAngle(v(0, 1, 0), angle);
          mesh.setMatrixAt(k, matrix.compose(at.clone().add(v(Math.sin(angle) * lift, scale < 1 ? -0.1 * size : 0, Math.cos(angle) * lift)), turn, v(size * scale, size * scale, size)));
        });
        mesh.frustumCulled = false;
        parent.add(mesh);
      }
    });
  };
  const cloths = [CLOTH, DARK, "#123f35", "#3a1640"].map(woven);
  const CARANO = [[0, 0], [0.2, 0], [0.21, 0.02], [0.08, 0.07], [0.05, 0.14], [0.1, 0.2], [0.26, 0.28], [0.3, 0.38], [0.31, 0.39], [0.27, 0.36], [0, 0.3]] as const;
  const cut = new Shape();
  cut.moveTo(-0.66, 0);
  cut.bezierCurveTo(-0.72, 0.16, -0.76, 0.3, -0.79, 0.46);
  cut.bezierCurveTo(-0.62, 0.26, -0.34, 0.17, 0, 0.16);
  cut.bezierCurveTo(0.34, 0.17, 0.62, 0.26, 0.79, 0.46);
  cut.bezierCurveTo(0.76, 0.3, 0.72, 0.16, 0.66, 0);
  const gonjong = new ShapeGeometry(cut, 14);
  const umbrella = (size: number) => {
    const group = new Group();
    const top = new Mesh(new ConeGeometry(size, size * 0.5, 28, 1, true), goldCloth);
    top.castShadow = true;
    const fringe = new Mesh(new CylinderGeometry(size, size * 1.02, size * 0.2, 28, 1, true), velvet);
    fringe.position.y = -size * 0.34;
    const knob = new Mesh(new SphereGeometry(size * 0.07, 12, 8), brass);
    knob.position.y = size * 0.27;
    const inner = new Mesh(new CylinderGeometry(size * 0.68, size * 0.69, size * 0.09, 28, 1, true), velvet);
    inner.position.y = -size * 0.1;
    group.add(top, fringe, knob, inner);
    return group;
  };
  /** The rumah gadang on its posts, with a porch, stairs, and doors that open. Its front wall is at z = 0. */
  const house = (yard: Group) => {
    const beams = new Timber();
    /** Above the head of somebody who stands in the door, and in the way of the ceiling. */
    const roofs = new Group();
    yard.add(roofs);
    const EAVES = FLOOR + 3.15;
    {
      // Walls that lean out as they go up, carved all over.
      const [low, high, deep] = [4.5, 5, 6.1];
      const lean = (bottom: number, top: number, h: number, across: number) => {
        const shape = new PlaneGeometry(1, h, 1, 1);
        const [points, uv] = [shape.getAttribute("position"), shape.getAttribute("uv")];
        for (const p of range(4)) {
          points.setX(p, Math.sign(points.getX(p)) * (points.getY(p) > 0 ? top : bottom));
          uv.setX(p, (points.getX(p) / top) * across);
        }
        return shape;
      };
      for (const side of [-1, 1]) {
        // Left and right of the porch, in three bands: carving, windows, carving.
        const bands: readonly (readonly [Material, number, number])[] = [[carvedRed, FLOOR + 0.45, 0.9], [sameSize(carvedGreen, 1), FLOOR + 1.66, 1.5], [carvedRed, FLOOR + 2.78, 0.74]];
        for (const [material, y, h] of bands) {
          const mesh = new Mesh(lean(low / 2 - 0.42, high / 2 - 0.45, h, 0.9), material);
          mesh.position.set(side * (low / 2 + 0.42), y, 0);
          mesh.receiveShadow = true;
          yard.add(mesh);
        }
        for (const x of [1.75, 3.35]) {
          beams.box(gold, 0.92, 1.42, 0.05, side * x, FLOOR + 1.68, 0.02);
          beams.box(night, 0.76, 1.26, 0.06, side * x, FLOOR + 1.68, 0.025);
          for (const leaf of [-1, 1]) {
            const shutter = new Group();
            shutter.position.set(side * x + leaf * 0.39, FLOOR + 1.68, 0.06);
            shutter.rotation.y = leaf * 1.0;
            const board = new Mesh(new BoxGeometry(0.39, 1.26, 0.04), redwood);
            board.position.x = leaf * 0.2;
            board.castShadow = true;
            const inlay = new Mesh(new PlaneGeometry(0.28, 1.08), sameSize(carvedGreen, 0.25));
            inlay.position.set(leaf * 0.2, 0, 0.026);
            shutter.add(board, inlay);
            yard.add(shutter);
          }
        }
        for (const x of [0.9, 2.55, 4.5]) beams.box(redwood, 0.16, EAVES - FLOOR, 0.2, side * x, (EAVES + FLOOR) / 2, 0.02);
        const end = sheet(yard, sameSize(carvedRed, 2), deep, EAVES - FLOOR, side * 4.75, (EAVES + FLOOR) / 2, -deep / 2, (side * Math.PI) / 2);
        end.castShadow = true;
      }
      for (const y of [FLOOR, FLOOR + 0.92, FLOOR + 2.42]) for (const side of [-1, 1]) beams.box(gold, 3.75, 0.07, 0.1, side * 2.75, y, 0.05);
      beams.box(redwood, 9.4, 0.22, deep, 0, FLOOR - 0.12, -deep / 2);
      beams.box(redwood, 10.2, 0.16, 0.24, 0, EAVES, 0.1);
      for (const i of range(7)) for (const z of [-0.2, -3, -5.8]) beams.box(teak, 0.24, FLOOR - 0.3, 0.24, -4.4 + i * 1.467, FLOOR / 2 - 0.15, z);
      for (const i of range(62)) if (Math.abs(-4.4 + i * 0.144) > 1.15) beams.box(teak, 0.05, FLOOR - 0.35, 0.04, -4.4 + i * 0.144, FLOOR / 2 - 0.02, -0.05);
      beams.box(shade, 9, FLOOR - 0.2, 0.04, 0, FLOOR / 2, -0.35);
      roof(roofs, 6.3, 3.5, 3.9, 0, EAVES - 0.05, -2.7);
      roof(roofs, 4.1, 3.1, 2.9, 0, EAVES + 0.95, -2.7);
      roof(roofs, 2.2, 2.7, 2, 0, EAVES + 1.85, -2.7);
    }
    // The porch, its stairs and the doors.
    const leaves = [-1, 1].map((side) => {
      const leaf = new Group();
      leaf.position.set(side * 0.68, FLOOR + 1.12, 0.02);
      const board = new Mesh(new BoxGeometry(0.68, 2.24, 0.05), redwood);
      board.position.x = -side * 0.34;
      const inlay = new Mesh(new PlaneGeometry(0.52, 2.02), sameSize(carvedRed, 0.28));
      inlay.position.set(-side * 0.34, 0, 0.03);
      const ring = new Mesh(new TorusGeometry(0.05, 0.011, 8, 20), brass);
      ring.position.set(-side * 0.6, 0, 0.06);
      leaf.add(board, inlay, ring);
      yard.add(leaf);
      return leaf;
    });
    {
      beams.box(redwood, 2.9, 0.18, 1.5, 0, FLOOR - 0.09, 0.75);
      beams.box(gold, 2.94, 0.05, 1.52, 0, FLOOR - 0.03, 0.76);
      sheet(yard, sameSize(carvedRed, 1.2), 1.8, 0.66, 0, FLOOR + 2.66, 0.07);
      for (const side of [-1, 1]) {
        beams.box(gold, 0.1, 2.34, 0.14, side * 0.74, FLOOR + 1.16, 0.04);
        beams.box(teak, 0.22, FLOOR, 0.22, side * 1.3, FLOOR / 2, 1.35);
        beams.box(redwood, 0.2, 2.5, 0.2, side * 1.3, FLOOR + 1.25, 1.35);
        for (const y of [0.25, 2.3]) beams.box(gold, 0.25, 0.07, 0.25, side * 1.3, FLOOR + y, 1.35);
        beams.box(redwood, 0.08, 0.08, 1.35, side * 1.3, FLOOR + 0.82, 0.68);
        for (const i of range(6)) beams.box(gold, 0.035, 0.8, 0.035, side * 1.3, FLOOR + 0.4, 0.15 + i * 0.2);
      }
      beams.box(gold, 1.56, 0.1, 0.14, 0, FLOOR + 2.31, 0.04);
      beams.box(redwood, 3, 0.16, 0.16, 0, FLOOR + 2.58, 1.35);
      sheet(yard, sameSize(carvedGreen, 1.5), 2.6, 0.42, 0, FLOOR + 2.86, 1.36);
      roof(yard, 1.95, 2, 1.25, 0, FLOOR + 2.98, 0.75);
      const STEPS = 8;
      for (const i of range(STEPS)) {
        const [y, z] = [FLOOR - ((i + 1) * FLOOR) / (STEPS + 1), 1.62 + i * 0.29];
        beams.box(teak, 1.9, 0.07, 0.33, 0, y, z);
        beams.box(gold, 1.9, 0.02, 0.02, 0, y + 0.03, z + 0.165);
        for (const side of [-1, 1]) beams.box(redwood, 0.12, 0.34, 0.33, side * 1, y + 0.02, z);
      }
      for (const side of [-1, 1]) turned(yard, brass, [[0, 0], [0.16, 0], [0.18, 0.05], [0.07, 0.12], [0.05, 0.3], [0.13, 0.4], [0.2, 0.52], [0.21, 0.6], [0.1, 0.62], [0, 0.72]], side * 1.35, 0, 4.1);
    }
    beams.into(yard);
    return { roofs, leaves };
  };
  /** A barn for rice on four legs. */
  const barn = () => {
    const group = new Group();
    const legs = new Timber();
    for (const x of [-0.7, 0.7]) for (const z of [-0.6, 0.6]) legs.box(teak, 0.15, 1.3, 0.15, x, 0.65, z);
    legs.box(redwood, 1.9, 0.12, 1.7, 0, 1.3, 0);
    legs.into(group);
    for (const [turn, x, z] of [[0, 0, 0.72], [Math.PI / 2, 0.82, 0], [-Math.PI / 2, -0.82, 0]] as const) sheet(group, sameSize(carvedRed, 0.8), 1.64, 1.5, x, 2.1, z, turn);
    roof(group, 1.35, 1.7, 1.05, 0, 2.8, 0);
    return group;
  };
  /** Marawa: black, red and gold, in the wind. Those right of the middle fly to the right. */
  const marawa = (yard: Object3D, PLACES: readonly Vector3[]) => {
    const silk = paint(192, 512, (c) => {
      // Upright bands; lying ones would be the flag of another country.
      ["#1c1718", CLOTH, GOLD].forEach((tone, i) => {
        c.fillStyle = tone;
        c.fillRect(i * 64, 0, 64, 512);
      });
    });
    const banner = new PlaneGeometry(1, 3.9, 14, 26);
    const points = banner.getAttribute("position");
    for (const p of range(points.count)) {
      const down = (1.95 - points.getY(p)) / 3.9;
      points.setX(p, (points.getX(p) + 0.5) * (1.05 - down * 0.78));
    }
    const flying = std(silk, { side: DoubleSide, roughness: 0.6 });
    flying.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace(
        "#include <begin_vertex>",
        "vec3 transformed = position; float away = position.x; float own = instanceMatrix[3].z * 1.7 + instanceMatrix[3].x; transformed.z += sin(away * 5. - uTime * 3.1 + own + position.y * .9) * .17 * away; transformed.y -= away * away * .12; transformed.x *= .93 + .05 * sin(uTime * 2. + own);",
      );
    };
    const flags = new InstancedMesh(banner, flying, PLACES.length);
    const poles = new InstancedMesh(new CylinderGeometry(0.022, 0.032, 4.2, 8), redwood, PLACES.length);
    const tips = new InstancedMesh(new SphereGeometry(0.06, 12, 8), brass, PLACES.length);
    const matrix = new Matrix4();
    PLACES.forEach((at, i) => {
      flags.setMatrixAt(i, matrix.compose(v(at.x, 2.72, at.z), new Quaternion().setFromAxisAngle(v(0, 1, 0), at.x > 0 ? -0.25 : Math.PI + 0.25), v(0.72, 0.72, 1)));
      poles.setMatrixAt(i, matrix.makeTranslation(at.x, 2.1, at.z));
      tips.setMatrixAt(i, matrix.makeTranslation(at.x, 4.24, at.z));
    });
    poles.castShadow = true;
    for (const mesh of [flags, poles, tips]) {
      mesh.frustumCulled = false;
      yard.add(mesh);
    }
  };
  /** The pelaminan, where the couple sits. Its curtains are given back, to open them. */
  const pelaminan = (seat: Group) => {
    const openingDrapes: Mesh[] = [];
    const s = new Timber();
    s.box(velvet, 5.9, 5.4, 0.06, 0, 2.7, 0.04);
    s.box(redwood, 4.6, 0.22, 2.3, 0, 0.11, 1.2);
    s.box(goldCloth, 4.64, 0.06, 2.34, 0, 0.2, 1.2);
    s.box(velvet, 4.4, 0.24, 2.2, 0, 0.13, 1.2);
    sheet(seat, cloths[0] ?? velvet, 2.5, 3.8, 0, 2.3, 0.12);
    for (const side of [-1, 1]) sheet(seat, cloths[1] ?? velvet, 1.5, 3.8, side * 1.95, 2.3, 0.1);
    // Three frames, one before the other, each with its own row of tongues.
    [[2.75, 4.05, 0.5], [2.4, 3.86, 1.2], [2.05, 3.67, 1.9]].forEach(([w = 2, top = 3, deep = 1], tier) => {
      for (const side of [-1, 1]) {
        const drape = new Mesh(folds(0.5, top, 5, 0.05), [velvet, goldCloth, velvet][tier]);
        drape.position.set(side * w, top / 2 + 0.05, deep);
        seat.add(drape);
        openingDrapes.push(drape);
        s.box(brass, 0.4, 0.05, 0.16, side * w, 1.15, deep);
      }
      s.box(gold, w * 2 + 0.5, 0.1, 0.12, 0, top, deep);
      const count = Math.floor((w * 2 + 0.4) / 0.26);
      tongues(seat, count, (i) => ({ at: v((i - (count - 1) / 2) * 0.26, top, deep + 0.08) }));
    });
    // Seats for two, with the great round cushions beside them.
    for (const side of [-1, 1]) {
      s.box(gold, 0.84, 0.1, 0.74, side * 0.48, 0.66, 0.95);
      s.box(velvet, 0.78, 0.12, 0.68, side * 0.48, 0.73, 0.95);
      s.box(velvet, 0.8, 0.9, 0.08, side * 0.48, 1.18, 0.6);
      sheet(seat, sameSize(carvedRed, 0.5), 0.7, 0.72, side * 0.48, 1.2, 0.645);
      for (const edge of [-0.41, 0.41]) s.box(gold, 0.06, 0.95, 0.1, side * 0.48 + edge, 1.18, 0.6);
      const back = new Mesh(gonjong, gold);
      back.scale.set(0.58, 0.42, 1);
      back.position.set(side * 0.48, 1.63, 0.65);
      seat.add(back);
      for (const leg of [-0.38, 0.38]) for (const d of [0.66, 1.26]) s.box(gold, 0.07, 0.46, 0.07, side * 0.48 + leg, 0.44, d);
      range(4).forEach((tier) => {
        const pad = new Mesh(new CylinderGeometry(0.21, 0.21, 0.72, 20), [velvet, goldCloth, night][tier % 3]);
        pad.rotation.z = Math.PI / 2;
        pad.scale.set(0.62, 1, 1);
        pad.position.set(side * 1.5, 0.38 + tier * 0.27, 1.05);
        for (const face of [-1, 1]) {
          const cap = new Mesh(new SphereGeometry(0.2, 18, 8), goldCloth);
          cap.scale.set(1, 0.25, 1);
          cap.position.y = face * 0.36;
          pad.add(cap);
        }
        seat.add(pad);
      });
      turned(seat, brass, CARANO, side * 1.05, 0.24, 2.05, 1);
      // Gold umbrellas
      const umbrella = new Group();
      umbrella.position.set(side * 1.72, 0.22, 0.5);
      const pole = new Mesh(new CylinderGeometry(0.02, 0.02, 2.5, 10), brass);
      pole.position.y = 1.25;
      const top = new Mesh(new ConeGeometry(0.46, 0.3, 28, 1, true), goldCloth);
      top.position.y = 2.46;
      const fringe = new Mesh(new CylinderGeometry(0.46, 0.46, 0.12, 28, 1, true), velvet);
      fringe.position.y = 2.28;
      umbrella.add(pole, top, fringe);
      seat.add(umbrella);
    }
    s.into(seat);
    s.box(redwood, 7, 0.3, 4.6, 0, -0.16, 1.3);
    s.box(gold, 7.05, 0.05, 4.65, 0, 0.0, 1.3);
    for (const e of [-1, 1]) for (const d of [-0.6, 3.3]) s.box(redwood, 0.2, 4.6, 0.2, e * 3.2, 2.2, d);
    s.box(redwood, 6.9, 0.2, 0.2, 0, 4.4, 3.3);
    s.into(seat);
    roof(seat, 4.6, 3, 3, 0, 4.45, 1.4);
    roof(seat, 2.9, 2.6, 2.2, 0, 5.3, 1.4);
    beads(seat, range(5).map((i) => [v(-1.5 + i * 0.6, 3.24, 2), v(-0.9 + i * 0.6, 3.24, 2), 0.16] as const));
    return openingDrapes;
  };
  return { CLOTH, DARK, GOLD, std, wood, gold, brass, teak, redwood, shade, velvet, night, goldCloth, sameSize, carvedRed, carvedGreen, woven, sheet, turned, folds, inWind, roof, tongues, beadAt, beads, cloths, CARANO, gonjong, umbrella, house, barn, palms, marawa, pelaminan };
}

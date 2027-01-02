import { BufferGeometry, Color, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshStandardMaterial, type Object3D, PlaneGeometry, PMREMGenerator, Quaternion, RGBADepthPacking, Scene, SphereGeometry, type Texture, Vector2, Vector3, type WebGLRenderer, type IUniform } from "three";
import { paint, random, range, UP, v } from "./kit";

/** T-134, T-143: what a Javanese house is made of: gilded carving, batik, jasmine on threads and flowers. The walk (gebyok.ts) and the pop-ups (../popups/gebyok.ts) share it. */
export const BATIK = ["#0b3a2e", "#10295c", "#54101c", "#4d2a10", "#2e1550"] as const;
const LINE = "rgba(222,178,102,.36)";

/** Kawung, the old pattern of four palm fruits. */
export const batik = (ground: string, across: number, down: number) => {
  const texture = paint(512, 512, (c) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = LINE;
    c.lineWidth = 2.4;
    for (let i = -1; i < 5; i++)
      for (let j = -1; j < 5; j++)
        for (const o of [0, 0.5])
          for (let turn = 0; turn < 4; turn++) {
            c.save();
            c.translate((i + o) * 128, (j + o) * 128);
            c.rotate((turn * Math.PI) / 2 + Math.PI / 4);
            c.beginPath();
            c.ellipse(32, 0, 27, 13, 0, 0, 7);
            c.stroke();
            c.beginPath();
            c.arc(32, 0, 2.8, 0, 7);
            c.stroke();
            c.restore();
          }
  });
  texture.repeat.set(across, down);
  return texture;
};
export const tiles = () => paint(1024, 1024, (c) => {
  c.fillStyle = "#7a4a2a";
  c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 16; i++) {
    const [x, y, tone] = [(i % 4) * 256, Math.floor(i / 4) * 256, 0.75 + random() * 0.2];
    c.fillStyle = `rgb(${118 * tone},${68 * tone},${38 * tone})`;
    c.fillRect(x + 2, y + 2, 252, 252);
    c.save();
    c.translate(x + 128, y + 128);
    c.strokeStyle = "rgba(232,184,104,.55)";
    c.lineWidth = 3;
    for (let turn = 0; turn < 4; turn++) {
      c.rotate(Math.PI / 2);
      c.beginPath();
      c.ellipse(56, 0, 46, 23, 0, 0, 7);
      c.stroke();
      c.beginPath();
      c.arc(128, 128, 43, 0, 7);
      c.stroke();
    }
    c.restore();
  }
});

/** What warm metal reflects: a dark hall with a few lamps and a strip of moonlight. */
export function reflections(renderer: WebGLRenderer): Texture {
  const hall = new Scene();
  hall.background = new Color(0x0c0705);
  const lamp = (color: number, power: number, at: Vector3, w: number, h: number) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: 2 }));
    mesh.position.copy(at);
    mesh.lookAt(0, 0, 0);
    hall.add(mesh);
  };
  lamp(0xffc070, 7, v(0, 5, 3), 5, 1.5);
  lamp(0xff9a50, 4, v(-6, 2, 1), 1.5, 5);
  lamp(0x8fa5d8, 2.2, v(6, 3, 3), 1.5, 5);
  lamp(0xffd9a0, 2, v(0, 1, -6), 6, 3);
  lamp(0xffe2b8, 3, v(2, 2, 7), 2, 2);
  return new PMREMGenerator(renderer).fromScene(hall, 0.03).texture;
}

/** Under this height the relief of scripts/render-gebyok.ts is a hole. */
const HOLE = "0.14";
/** Gilded relief from one picture: red and green lean, blue is the height, and with it the gold, the shine and the holes. */
export function carved(relief: Texture, isOpen: boolean, tint = 1): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ map: relief, normalMap: relief, normalScale: new Vector2(1.5, 1.5), side: 2, metalness: 1, roughness: 1, color: new Color(tint, tint, tint) });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <map_fragment>", `vec4 relief = texture2D(map, vMapUv); float raised = relief.b; ${isOpen ? `if (raised < ${HOLE}) discard;` : ""} diffuseColor.rgb *= mix(vec3(.0103, .0037, .0018), vec3(.61, .254, .048), raised * raised);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = .75 - .4 * raised;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = .75 * raised * raised;")
      .replace("#include <normal_fragment_maps>", "vec2 lean = (relief.xy * 2. - 1.); normal = normalize(tbn * vec3(lean * normalScale, sqrt(max(.02, 1. - dot(lean, lean)))));");
  };
  material.customProgramCacheKey = () => `carved-${isOpen}`;
  return material;
}
export function shadowOf(relief: Texture): MeshDepthMaterial {
  const material = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: relief, side: 2 });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `if (texture2D(map, vMapUv).b < ${HOLE}) discard;`);
  };
  return material;
}

type Bud = { at: Vector3; hangs: number; phase: number; turn: Quaternion; size: number };
export const facing = (direction: Vector3) => new Quaternion().setFromUnitVectors(UP, direction.normalize());
/** Jasmine on threads: strands that hang and swags from hook to hook. */
export class Garland {
  readonly buds: Bud[] = [];
  readonly tips: Bud[] = [];
  strand(x: number, y: number, z: number, length: number, size = 1): void {
    const phase = random() * 6;
    const step = 0.027 * size;
    for (let i = 0; i < Math.floor(length / step); i++)
      for (let k = 0; k < 4; k++) {
        const a = k * 1.571 + i * 0.785 + random() * 0.35;
        this.buds.push({ at: v(x + Math.cos(a) * 0.016 * size, y - i * step, z + Math.sin(a) * 0.016 * size), hangs: i * step, phase, turn: facing(v(Math.cos(a), 0.75, Math.sin(a))), size });
      }
    this.tips.push({ at: v(x, y - length - 0.06 * size, z), hangs: length, phase, turn: facing(v(0, -1, 0)), size: size * 2.2 });
  }
  swag(from: Vector3, to: Vector3, dip: number, size = 1): void {
    const count = Math.floor((from.distanceTo(to) * 1.12) / (0.022 * size));
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const middle = from.clone().lerp(to, u);
      middle.y -= dip * 4 * u * (1 - u);
      for (let k = 0; k < 4; k++) {
        const t = k * 1.571 + i * 0.8;
        const out = v(0.25 * (u - 0.5), Math.cos(t), Math.sin(t)).normalize();
        this.buds.push({ at: middle.clone().addScaledVector(out, 0.022 * size), hangs: 0, phase: 0, turn: facing(out.clone()), size });
      }
    }
  }
  into(parent: Object3D, time: IUniform<number>): void {
    for (const [list, color] of [[this.buds, 0xfffaf0], [this.tips, 0xf4d58a]] as const) {
      const bud = new SphereGeometry(0.0118, 7, 6);
      bud.scale(1, 1.9, 1);
      bud.translate(0, 0.012, 0);
      const material = new MeshStandardMaterial({ color, roughness: 0.55, emissive: color, emissiveIntensity: 0.03 });
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = time;
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec2 sways; uniform float uTime;")
          .replace("#include <project_vertex>", "vec4 bud = instanceMatrix * vec4(transformed, 1.); float far = sways.x * sways.x * .012 + sways.x * .008; bud.x += sin(uTime * 1.1 + sways.y) * far; bud.z += cos(uTime * .8 + sways.y * 1.7) * far * .6; vec4 mvPosition = modelViewMatrix * bud; gl_Position = projectionMatrix * mvPosition;");
      };
      const mesh = new InstancedMesh(bud, material, list.length);
      const sways = new Float32Array(list.length * 2);
      const [matrix, tint] = [new Matrix4(), new Color()];
      list.forEach(({ at, turn, size, hangs, phase }, i) => {
        mesh.setMatrixAt(i, matrix.compose(at, turn, v(size, size, size)));
        mesh.setColorAt(i, tint.setHSL(0.13, 0.3, 0.6 + random() * 0.16));
        sways.set([hangs, phase], i * 2);
      });
      bud.setAttribute("sways", new InstancedBufferAttribute(sways, 2));
      mesh.frustumCulled = false;
      parent.add(mesh);
    }
  }
}

/** One open flower: five rings of petals that bend further out. */
export function blossom(): BufferGeometry {
  const [places, shades, faces] = [[] as number[], [] as number[], [] as number[]];
  const RINGS = [[3, 0.15, 0.5], [4, 0.4, 0.62], [6, 0.75, 0.78], [7, 1.05, 0.92], [8, 1.3, 1]] as const;
  const [LONG, WIDE] = [5, 4];
  RINGS.forEach(([petals, open, length], ring) => {
    for (let i = 0; i < petals; i++) {
      const [turn, base] = [((i + ring * 0.37) / petals) * Math.PI * 2, places.length / 3];
      for (let a = 0; a <= LONG; a++)
        for (let b = 0; b <= WIDE; b++) {
          const [u, x] = [a / LONG, (b / WIDE - 0.5) * 2];
          const bend = open * (0.35 + u * 0.85);
          const out = 0.05 + Math.sin(bend) * u * length + (1 - x * x) * 0.06;
          const across = x * Math.sin(Math.min(1, u * 1.02) * 2.6 + 0.25) * 0.42 * length;
          places.push(Math.cos(turn) * out - Math.sin(turn) * across, Math.cos(bend) * u * length + 0.081 * x * x * length, Math.sin(turn) * out + Math.cos(turn) * across);
          const shade = 0.55 + 0.45 * u;
          shades.push(shade, shade, shade);
        }
      for (let a = 0; a < LONG; a++)
        for (let b = 0; b < WIDE; b++) {
          const q = base + a * (WIDE + 1) + b;
          faces.push(q, q + 1, q + WIDE + 1, q + 1, q + WIDE + 2, q + WIDE + 1);
        }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(places, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(shades, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}
const PETALS = [0xd9c4a4, 0xd8ab86, 0xb8604a, 0x7d0e1c, 0xddd0b8] as const;
/** A heap of flowers on both sides of the way, in front of z. */
export function flowers(parent: Object3D, z: number): void {
  const spots = [-1, 1].flatMap((side) => range(95).map(() => {
    const [u, a] = [random(), random() * Math.PI];
    const reach = 0.62 * (1 - u * 0.65) * (0.75 + random() * 0.3);
    return { at: v(side * 1.35 + Math.cos(a) * reach, 0.3 + u * 1.5, z + 1.05 + Math.sin(a) * reach * 0.7), out: v(Math.cos(a), 0.35 + u * 0.7, Math.sin(a) + 0.35).normalize(), size: 0.1 + random() * 0.08 };
  }));
  const [matrix, tint] = [new Matrix4(), new Color()];
  const heads = new InstancedMesh(blossom(), new MeshStandardMaterial({ vertexColors: true, side: 2, roughness: 0.7 }), spots.length);
  spots.forEach(({ at, out, size }, i) => {
    heads.setMatrixAt(i, matrix.compose(at, facing(out.clone()), v(size, size, size)));
    heads.setColorAt(i, tint.set(PETALS[Math.floor(random() * PETALS.length)] ?? PETALS[0]));
  });
  const leaf = new SphereGeometry(1, 8, 6);
  leaf.scale(0.05, 0.24, 0.012);
  const LEAVES = 220;
  const leaves = new InstancedMesh(leaf, new MeshStandardMaterial({ color: 0x2f5a34, roughness: 0.6 }), LEAVES);
  range(LEAVES).forEach((i) => {
    const spot = spots[i % spots.length];
    if (!spot) return;
    const out = spot.out.clone().add(v(random() - 0.5, random() * 0.6 - 0.2, random() - 0.5)).normalize();
    leaves.setMatrixAt(i, matrix.compose(spot.at.clone().addScaledVector(out, 0.02), facing(out), v(1, 0.7 + random() * 0.5, 1)));
  });
  parent.add(heads, leaves);
}

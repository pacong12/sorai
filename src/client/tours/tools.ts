import { AdditiveBlending, type BufferGeometry, Color, CylinderGeometry, DoubleSide, InstancedMesh, type IUniform, LatheGeometry, type Material, Matrix4, Mesh, MeshStandardMaterial, type Object3D, PlaneGeometry, Points, Quaternion, ShaderMaterial, SphereGeometry, type Texture, Vector2, type Vector3 } from "three";
import { grain, paint, random, range, v } from "./kit";

/** T-140: what the places of every theme are made with. What they look like belongs to each theme (minang-kit.ts, bali-kit.ts). */
/** Every flame of torches, candles and lamps is a point of one cloud. `mirror` is the height of the water that they are seen in instead. */
export function flameCloud(fire: BufferGeometry, looks: { t: IUniform<number>; h: IUniform<number>; lit: IUniform<number> }, mirror?: number): Points {
  const flip = mirror !== undefined;
  const cloud = new Points(fire, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: looks,
    vertexShader: `attribute float size; uniform float t, h; varying float own; varying float fade; void main() { vec3 p = position; own = fract(sin(dot(position.xz, vec2(12.9, 78.2))) * 437.5); ${flip ? `p.y = ${((mirror ?? 0) * 2).toFixed(2)} - p.y;` : ""} vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; ${flip ? `if (position.y > 2.2) gl_Position = vec4(9.); fade = .3;` : "fade = 1.;"} gl_PointSize = clamp(size * 3.2 * h * 1.2 / -m.z, 2., 260.); }`,
    fragmentShader: `uniform float t, lit; varying float own; varying float fade; void main() { vec2 p = (gl_PointCoord - .5) * 2.; ${flip ? "p.y = -p.y; p.x += sin(p.y * 14. + t * 3.) * .08;" : ""} float f = sin(t * 9. + own * 60.) * .5 + sin(t * 17. + own * 90.) * .3; p.x += f * .05 * (1. - p.y) * .5; float body = length(vec2(p.x * 5.2 / (1.05 - p.y * -.55), p.y * 2.1 + .15)); float core = smoothstep(1., .15, body); float halo = pow(max(1. - length(p), 0.), 2.6); vec3 c = mix(vec3(1.6, .5, .08), vec3(3.4, 2.3, .95), core) * core * 1.3 + vec3(1.1, .45, .12) * halo * (.5 + f * .07); gl_FragColor = vec4(c * lit * fade, 1.); }`,
  }));
  cloud.frustumCulled = false;
  return cloud;
}

export function tools(time: IUniform<number>) {
  const std = (map: Texture | null, look: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}) => new MeshStandardMaterial({ ...(map && { map }), roughness: 0.7, ...look });
  const wood = grain();
  const brass = std(null, { color: 0xe2a94a, roughness: 0.25, metalness: 1 });
  const sameSize = (material: MeshStandardMaterial, across: number) => {
    const copy = material.clone();
    for (const which of ["map", "bumpMap"] as const) {
      const texture = material[which]?.clone();
      if (!texture) continue;
      texture.repeat.x = across;
      copy[which] = texture;
    }
    return copy;
  };
  const sheet = (parent: Object3D, material: Material, w: number, h: number, x: number, y: number, z: number, turn = 0) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const turned = (parent: Object3D, material: Material, profile: readonly (readonly [number, number])[], x: number, y: number, z: number, size = 1) => {
    const mesh = new Mesh(new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), 24), material);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  /** Cloth that falls in folds. */
  const folds = (w: number, h: number, count: number, depth: number) => {
    const shape = new PlaneGeometry(w, h, count * 10, 1);
    const points = shape.getAttribute("position");
    for (const p of range(points.count)) points.setZ(p, Math.sin(((points.getX(p) + w / 2) / w) * count * Math.PI * 2) * depth);
    shape.computeVertexNormals();
    return shape;
  };


  /** Cloth in the wind: the top is held, the rest swings. `free` is how far. */
  const inWind = (material: MeshStandardMaterial, free: string) => {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace("#include <begin_vertex>", `vec3 transformed = position; { vec3 w = (modelMatrix * vec4(position, 1.)).xyz; ${free} }`);
    };
    material.customProgramCacheKey = () => free;
    return material;
  };
  const beadAt = new Matrix4();
  /** A string of gold beads that sags between two hooks. */
  const beads = (parent: Object3D, strings: readonly (readonly [Vector3, Vector3, number])[], look: Material = brass, size = 0.022) => {
    const spots = strings.flatMap(([a, b, dip]) => {
      const count = Math.max(2, Math.floor((a.distanceTo(b) / size) * 0.42));
      return range(count + 1).map((i) => a.clone().lerp(b, i / count).add(v(0, -dip * 4 * (i / count) * (1 - i / count), 0)));
    });
    const mesh = new InstancedMesh(new SphereGeometry(size, 7, 5), look, spots.length);
    spots.forEach((at, i) => mesh.setMatrixAt(i, beadAt.makeTranslation(at.x, at.y, at.z)));
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  };
  const palms = (yard: Object3D, PALMS: readonly (readonly [number, number, number])[]) => {
    const trunk = std(wood, { color: new Color(2, 1.9, 1.7), roughness: 1 });
    const frond = new PlaneGeometry(0.62, 3, 2, 12);
    const points = frond.getAttribute("position");
    for (const p of range(points.count)) {
      const [x, u] = [points.getX(p), (points.getY(p) + 1.5) / 3];
      points.setXYZ(p, x * Math.sin(Math.min(1, u * 1.1 + 0.08) * Math.PI) ** 0.6, 0.75 * Math.sin(u * 1.9) - u * u * 1.35 - Math.abs(x) * 0.5, u * 2.7);
    }
    frond.computeVertexNormals();
    const comb = paint(128, 512, (c) => {
      c.clearRect(0, 0, 128, 512);
      for (let i = 0; i < 64; i++)
        for (const side of [-1, 1]) {
          c.strokeStyle = `hsl(${84 + random() * 20},45%,${27 + random() * 16}%)`;
          c.lineWidth = 6;
          c.beginPath();
          c.moveTo(64, 500 - i * 7.8);
          c.lineTo(64 + side * 62, 478 - i * 7.8);
          c.stroke();
        }
    });
    const green = std(comb, { side: DoubleSide, alphaTest: 0.5, roughness: 0.8 });
    const PER = 15;
    const fronds = new InstancedMesh(frond, green, PALMS.length * PER);
    const [matrix, turn] = [new Matrix4(), new Quaternion()];
    PALMS.forEach(([x, z, h], i) => {
      const stem = new Mesh(new CylinderGeometry(0.11, 0.2, h, 8), trunk);
      stem.position.set(x, h / 2, z);
      stem.castShadow = true;
      yard.add(stem);
      for (const k of range(PER)) {
        turn.setFromAxisAngle(v(0, 1, 0), (k / PER) * Math.PI * 2 + i);
        const size = 0.85 + random() * 0.4;
        fronds.setMatrixAt(i * PER + k, matrix.compose(v(x, h - 0.1, z), turn, v(size, size * (0.5 + random()), size)));
      }
    });
    fronds.castShadow = true;
    fronds.frustumCulled = false;
    yard.add(fronds);
  };
  return { std, wood, brass, sameSize, sheet, turned, folds, inWind, beadAt, beads, palms };
}

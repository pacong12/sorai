import { BoxGeometry, CanvasTexture, InstancedMesh, type Material, Matrix4, type MeshBasicMaterial, type Object3D, Quaternion, RepeatWrapping, SRGBColorSpace, type Texture, Vector3 } from "three";

export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const range = (count: number) => Array.from({ length: count }, (_, index) => index);
export const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** The same numbers every time, so that a place always looks the same. */
let seed = 7;
export const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
export const UP = v(0, 1, 0);
/** Every walk is seen through the same lens. */
export const FOV = 45;
export const HALF_VIEW = Math.tan((FOV / 2) * (Math.PI / 180));
export type Key = { at: number; eye: Vector3; look: Vector3; stops: boolean };
/** A soft line through all places: slow at every stop, walking on in between. */
export function along(keys: readonly Key[], at: number, what: "eye" | "look", out: Vector3): Vector3 {
  let i = 0;
  while (i < keys.length - 2 && at > (keys[i + 1]?.at ?? 0)) i++;
  const [a, b] = [keys[i], keys[i + 1] ?? keys[i]];
  if (!a || !b || a === b) return out.copy(a?.[what] ?? out);
  const span = b.at - a.at;
  const u = Math.min(1, Math.max(0, (at - a.at) / span));
  const slope = (n: number, axis: "x" | "y" | "z") => {
    const [before, here, next] = [keys[n - 1], keys[n], keys[n + 1]];
    if (!before || !next || here?.stops) return 0;
    return ((next[what][axis] - before[what][axis]) / (next.at - before.at)) * 1.25;
  };
  const [u2, u3] = [u * u, u * u * u];
  const on = (axis: "x" | "y" | "z") => (2 * u3 - 3 * u2 + 1) * a[what][axis] + (u3 - 2 * u2 + u) * span * slope(i, axis) + (3 * u2 - 2 * u3) * b[what][axis] + (u3 - u2) * span * slope(i + 1, axis);
  return out.set(on("x"), on("y"), on("z"));
}

export const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
};
/** How bright a photo is, so that it stands in the light of the place. */
const PHOTO_TONE = [0.6, 0.56, 0.52] as const;
/** Fills a frame with a photo, as `object-fit: cover` does. `wanted` is the frame's width by its height. */
export const hang = (texture: Texture, print: MeshBasicMaterial, wanted: number, tone: readonly [number, number, number] = PHOTO_TONE) => {
  const { width, height } = texture.image as HTMLImageElement;
  const shape = width / height;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  if (shape > wanted) {
    texture.repeat.set(wanted / shape, 1);
    texture.offset.set((1 - wanted / shape) / 2, 0);
  } else {
    // Faces are in the upper part of a tall photo.
    texture.repeat.set(1, shape / wanted);
    texture.offset.set(0, (1 - shape / wanted) * 0.65);
  }
  print.map = texture;
  print.color.setRGB(...tone);
  print.needsUpdate = true;
};
export const grain = () => paint(256, 1024, (c) => {
  c.fillStyle = "#4a2513";
  c.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 520; i++) {
    const x = random() * 256;
    c.strokeStyle = random() > 0.5 ? `rgba(20,8,3,${random() * 0.35})` : `rgba(150,85,40,${random() * 0.2})`;
    c.lineWidth = 0.5 + random() * 2;
    c.beginPath();
    c.moveTo(x, 0);
    c.bezierCurveTo(x + random() * 16 - 8, 307, x + random() * 20 - 10, 614, x + random() * 12 - 6, 1024);
    c.stroke();
  }
});
/** Straight pieces of wood are one cube many times over, so that a whole house takes a few draws. */
export class Timber {
  private readonly parts = new Map<Material, Matrix4[]>();
  box(material: Material, w: number, h: number, d: number, x: number, y: number, z: number): void {
    const list = this.parts.get(material) ?? [];
    list.push(new Matrix4().compose(v(x, y, z), new Quaternion(), v(w, h, d)));
    this.parts.set(material, list);
  }
  into(parent: Object3D): void {
    const cube = new BoxGeometry(1, 1, 1);
    for (const [material, list] of this.parts) {
      const mesh = new InstancedMesh(cube, material, list.length);
      list.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
}


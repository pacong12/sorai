import { BackSide, BufferAttribute, BufferGeometry, ExtrudeGeometry, Fog, Mesh, MeshBasicMaterial, type MeshStandardMaterial, type Object3D, Shape, SphereGeometry, type Vector3 } from "three";
import { paint, random, range, v } from "../tours/kit";
import { flameCloud, type tools } from "../tours/tools";
import type { Box, PopUp, Stage } from "./stage";

/** T-140: paper, and how the page and the picture find each other. Every theme builds its own places with it. */
export type Sky = { top: string; low: string; sun?: readonly [x: number, y: number, r: number, color: string]; stars?: number; clouds?: string };
const CREAM = 0xfff3dc;
/** The sky as somebody would paint and glue it: a wash, a disc and clouds cut from paper. `u` goes from -0.5 to 0.5. */
export const sky = (look: Sky, shape: number) => paint(1024, Math.round(1024 / shape), (c) => {
  const { width: W, height: H } = c.canvas;
  const wash = c.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0.05, look.top);
  wash.addColorStop(0.92, look.low);
  c.fillStyle = wash;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = random() > 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.03)";
    c.fillRect(random() * W, random() * H, 20 + random() * 60, 2);
  }
  for (const _ of range(look.stars ?? 0)) {
    const [x, y, r] = [random() * W, random() * H * 0.62, 1 + random() * 2.6];
    c.fillStyle = "#fff3cf";
    c.beginPath();
    for (const i of range(8)) c.lineTo(x + Math.cos((i * Math.PI) / 4) * r * (i % 2 ? 0.45 : 1.7), y + Math.sin((i * Math.PI) / 4) * r * (i % 2 ? 0.45 : 1.7));
    c.fill();
  }
  if (look.sun) {
    const [x, y, r, color] = look.sun;
    const [cx, cy] = [(x + 0.5) * W, (1 - y) * H];
    for (const [far, strength] of [[2.5, 0.1], [1.9, 0.14], [1.4, 0.2]] as const) {
      c.globalAlpha = strength;
      c.fillStyle = color;
      c.beginPath();
      c.arc(cx, cy, r * W * far, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    c.shadowColor = "rgba(60,20,0,.35)";
    c.shadowBlur = 14;
    c.fillStyle = color;
    c.beginPath();
    c.arc(cx, cy, r * W, 0, 7);
    c.fill();
  }
  c.shadowColor = "rgba(20,10,30,.3)";
  c.shadowBlur = 16;
  c.shadowOffsetY = 6;
  c.fillStyle = look.clouds ?? "#fff";
  for (const [x, y, s] of [[0.14, 0.34, 1], [0.84, 0.27, 1.15], [0.62, 0.5, 0.75], [0.3, 0.14, 0.7]] as const) {
    c.beginPath();
    for (const [dx, r] of [[-0.075, 0.022], [-0.035, 0.036], [0.012, 0.045], [0.055, 0.03], [0.088, 0.018]] as const) {
      c.moveTo((x + dx * s) * W, y * H);
      c.arc((x + dx * s) * W, y * H, r * s * W, Math.PI, 0);
    }
    c.rect((x - 0.1 * s) * W, y * H - 2, 0.2 * s * W, 0.014 * W);
    c.fill();
  }
  c.shadowColor = "transparent";
});

export const shadowed = (object: Object3D) => {
  object.traverse((part) => {
    part.castShadow = part.receiveShadow = true;
  });
  return object;
};

/** What is behind the table, out of focus: lamps in the evening, leaves in the morning. The table goes over into it. */
export function surroundings(stage: Stage, [top, low]: readonly [string, string], lights: readonly string[]): void {
  const map = paint(2048, 1024, (c) => {
    const wash = c.createLinearGradient(0, 200, 0, 560);
    wash.addColorStop(0, top);
    wash.addColorStop(1, low);
    c.fillStyle = wash;
    c.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 420; i++) {
      const [x, y, r] = [random() * 2048, 180 + random() * 320, 5 + random() * 15];
      const spot = c.createRadialGradient(x, y, r * 0.5, x, y, r);
      const tone = lights[i % lights.length] ?? "#ffffff";
      spot.addColorStop(0, `${tone}30`);
      spot.addColorStop(0.9, `${tone}3c`);
      spot.addColorStop(1, `${tone}00`);
      c.fillStyle = spot;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const room = new Mesh(new SphereGeometry(20, 32, 20), new MeshBasicMaterial({ map, side: BackSide, fog: false, depthWrite: false }));
  stage.scene.add(room);
  stage.scene.fog = new Fog(low, 3, 6);
}

/** When the guest opened it: seconds since then, and more than enough if it was open from the start. */
export function openedOn(host: HTMLElement) {
  let at = host.dataset.opens === "open" ? -99 : Infinity;
  const isLate = at < 0;
  new MutationObserver(() => {
    if (host.dataset.opens === "open" && at === Infinity) at = performance.now() / 1000;
  }).observe(host, { attributes: true, attributeFilter: ["data-opens"] });
  return (t: number) => (isLate ? 99 : Math.max(0, t - at));
}
/** Where an element of the page is on the picture. */
export function boxOf(canvas: HTMLElement, element: Element | null, other: Box): Box {
  const [all, own] = [canvas.getBoundingClientRect(), element?.getBoundingClientRect()];
  if (!own?.width || !all.width) return other;
  return { left: (own.left - all.left) / all.width, right: (own.right - all.left) / all.width, top: (own.top - all.top) / all.height, bottom: (own.bottom - all.top) / all.height };
}
export const place = (element: HTMLElement, name: string, { left, right, top, bottom }: Box) => {
  for (const [side, value] of [["left", left], ["top", top], ["width", right - left], ["height", bottom - top]] as const) element.style.setProperty(`--${name}-${side}`, `${Math.max(0, value).toFixed(1)}px`);
};
export const mixBox = (a: Box, b: Box, k: number): Box => ({ left: a.left + (b.left - a.left) * k, right: a.right + (b.right - a.right) * k, top: a.top + (b.top - a.top) * k, bottom: a.bottom + (b.bottom - a.bottom) * k });
export const flat = (w: number, near: number, far = 0, y = 0) => [v(-w / 2, y, far), v(w / 2, y, far), v(-w / 2, y, near), v(w / 2, y, near)];

export function paperTools(std: ReturnType<typeof tools>["std"], { time, height }: Pick<Stage, "time" | "height">) {
  const grain = paint(256, 256, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      c.strokeStyle = random() > 0.5 ? "rgba(120,90,60,.07)" : "rgba(255,255,255,.5)";
      const [x, y, a] = [random() * 256, random() * 256, random() * 6];
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
      c.stroke();
    }
  });
  grain.repeat.set(0.35, 0.35);
  const edge = std(null, { color: CREAM, roughness: 0.9 });
  const tones = new Map<string, MeshStandardMaterial>();
  const paper = (color: string) => {
    const known = tones.get(color) ?? std(grain, { color, roughness: 0.92 });
    tones.set(color, known);
    return known;
  };
  /** Cut from thick paper: what shows at the cut is cream. */
  const cut = (shape: Shape, color: string | MeshStandardMaterial, thick = 0.09) => {
    const mesh = new Mesh(new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 20 }), [typeof color === "string" ? paper(color) : color, edge]);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const ridge = (wide: number, tall: number, waves: number, phase: number, color: string) => {
    const shape = new Shape();
    shape.moveTo(-wide / 2, 0);
    for (const i of range(49)) {
      const u = i / 48;
      shape.lineTo((u - 0.5) * wide, tall * (0.62 + 0.26 * Math.sin(u * waves * 6.28 + phase) + 0.12 * Math.sin(u * waves * 15 + phase * 2)) * Math.min(1, 0.45 + Math.sin(u * Math.PI)));
    }
    shape.lineTo(wide / 2, 0);
    return cut(shape, color);
  };
  /** Lies on the page under everything; it spreads from the middle. */
  const ground = (pop: PopUp, color: string, wide = 11, deep = 8.6, z = -0.3, thick = 0.1) => {
    const shape = new Shape();
    for (const i of range(64)) {
      const a = (i / 64) * Math.PI * 2;
      const [x, y] = [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.55 * (wide / 2), Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.55 * (deep / 2)];
      const wave = 1 + Math.sin(a * 7) * 0.012;
      if (i) shape.lineTo(x * wave, y * wave);
      else shape.moveTo(x * wave, y * wave);
    }
    const mesh = cut(shape, color, thick);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.z = z;
    pop.group.add(mesh);
    pop.add(0, (k) => mesh.scale.set(Math.max(0.01, k), Math.max(0.01, k), 1));
    return mesh;
  };
  /** Flames that come on as the page opens. */
  const candles = (pop: PopUp, scale: number, places: readonly { at: Vector3; size: number }[], parent: Object3D = pop.group) => {
    const shape = new BufferGeometry();
    const spots = new BufferAttribute(new Float32Array(places.flatMap(({ at }) => at.toArray())), 3);
    shape.setAttribute("position", spots);
    shape.setAttribute("size", new BufferAttribute(Float32Array.from(places, ({ size }) => size * scale), 1));
    const lit = { value: 0 };
    parent.add(flameCloud(shape, { t: time, h: height, lit }));
    return { lit, spots };
  };
  /** Birds on threads in front of the sky. */
  const birds = (pop: PopUp, count: number, color: string, z: number) => {
    const shape = new Shape();
    shape.moveTo(-0.5, 0.22);
    shape.quadraticCurveTo(-0.2, 0.26, 0, 0);
    shape.quadraticCurveTo(0.2, 0.26, 0.5, 0.22);
    shape.quadraticCurveTo(0.2, 0.06, 0, -0.16);
    shape.quadraticCurveTo(-0.2, 0.06, -0.5, 0.22);
    const all = range(count).map(() => cut(shape, color, 0.03));
    pop.group.add(...all);
    let out = 0;
    pop.add(0.7, (k) => {
      out = k;
    });
    return (t: number) => all.forEach((bird, i) => {
      const a = t * 0.16 + (i / count) * 6.28;
      bird.position.set(Math.sin(a) * 3.9, 5.1 + (i % 3) * 0.5 + Math.sin(t * 0.8 + i) * 0.18, z + Math.cos(a) * 0.7);
      bird.rotation.set(0.25, Math.cos(a) * 0.5, Math.sin(t * 1.4 + i) * 0.16);
      bird.scale.setScalar(Math.max(0.001, out));
    });
  };

  return { paper, edge, grain, cut, ridge, ground, candles, birds };
}

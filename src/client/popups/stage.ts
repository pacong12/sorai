import { Color, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, type IUniform, Matrix4, Mesh, MeshBasicMaterial, NoToneMapping, type Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene, Texture, TextureLoader, Vector3, WebGLRenderer, WebGLRenderTarget } from "three";
import { type Film, finish } from "../tours/finish";
import { FOV, hang, HALF_VIEW, v } from "../tours/kit";

/**
 * T-139: what the envelopes, books, folded cards and sheets in 3D share: a picture behind the words of the page, paper that
 * stands up, and a camera that keeps things inside a part of the screen, so that words and picture never lie on each other.
 * What stands up belongs to each theme (minang.ts): no two may be alike.
 */
export type Now = {
  t: number;
  step: number;
  /** Seconds since the first picture. */
  began: number;
  /** The mouse, from -0.5 to 0.5. */
  pointer: { x: number; y: number };
  aspect: number;
};
/** `isStill`: nothing big moves, so half of the pictures are enough. */
export type Shown = { source: Vector3; rays: number; isStill?: boolean };
export type PopUpPage = { main: HTMLElement; host: HTMLElement; giveUp: () => void };
export type Stop = () => void;

const LENS = { near: 0.05, far: 60 };
/** As in src/client/tours/walk.ts. */
const [SLOW_S, HOPELESS_S, COARSER, COARSEST, FINEST] = [0.027, 0.09, 0.8, 0.5, 1.75];
const WHITE = [0.94, 0.94, 0.94] as const;

export function makeStage({ main, host, giveUp }: PopUpPage, film: Film) {
  const canvas = document.createElement("canvas");
  canvas.className = "popup-canvas";
  canvas.ariaHidden = "true";
  // As tall as what the picture belongs to; the picture itself stays in view inside it.
  const holder = document.createElement("div");
  holder.className = "popup-holder";
  holder.append(canvas);
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NoToneMapping;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, LENS.near, LENS.far);
  const time: IUniform<number> = { value: 0 };
  const height: IUniform<number> = { value: 800 };
  const picture = finish(renderer, film);
  const photos = new TextureLoader();

  const all = new HemisphereLight(0xfff4e0, 0x6a4a34, 1);
  const sun = new DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -1.9, right: 1.9, top: 1.9, bottom: -1.9, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0012;
  sun.shadow.radius = 2.5;
  sun.shadow.normalBias = 0.014;
  scene.add(all, sun, sun.target);
  const reflected = new Scene();
  reflected.background = new Color(0x8a7a5a);
  for (const [tone, at, size] of [[0xfff0d0, v(-4, 6, 6), 5], [0xffc070, v(6, 2, -4), 4], [0xffffff, v(0, 7, 0), 6]] as const) {
    const shine = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ color: new Color(tone).multiplyScalar(3), side: DoubleSide }));
    shine.position.copy(at);
    shine.lookAt(0, 0, 0);
    reflected.add(shine);
  }
  scene.environment = new PMREMGenerator(renderer).fromScene(reflected, 0.05).texture;
  scene.environmentIntensity = 0.5;

  /** In pixels of the page. */
  const size = { w: 1, h: 1 };
  let share = 1;
  const resize = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    Object.assign(size, { w, h });
    const ratio = Math.min(window.devicePixelRatio, FINEST) * share;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    const [pw, ph] = [Math.round(w * ratio), Math.round(h * ratio)];
    picture.resize(pw, ph);
    height.value = ph;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const pointer = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  const follow = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    pointer.x = event.clientX / window.innerWidth - 0.5;
    pointer.y = event.clientY / window.innerHeight - 0.5;
  };
  let [request, before, began, slow, isSkipped, isStill, isSeen, isStopped] = [0, 0, 0, 0.016, false, false, true, false];
  // A new size empties the canvas, so it waits for the next picture to be drawn.
  let isOtherSize = false;
  const sizes = new ResizeObserver(() => {
    isOtherSize = true;
  });
  const stop: Stop = () => {
    isStopped = true;
    window.cancelAnimationFrame(request);
    window.removeEventListener("pointermove", follow);
    sizes.disconnect();
    holder.remove();
    renderer.dispose();
  };
  const leave = () => {
    if (isStopped) return;
    stop();
    giveUp();
  };

  const tiny = new WebGLRenderTarget(4, 4);
  const known = new WeakSet<Texture>();
  const breath = () => new Promise<void>((done) => window.setTimeout(done, 0));
  /**
   * Sends to the graphics card what would otherwise go there at the moment that it is first seen, and make the picture stand
   * still right then: its pictures one at a time, and then its shapes and shadows, with one drawing that nobody sees.
   */
  const warm = async (object: Object3D) => {
    renderer.setRenderTarget(tiny);
    const prepared = renderer.compileAsync(object, camera, scene);
    renderer.setRenderTarget(null);
    await prepared;
    const textures = new Set<Texture>();
    object.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      for (const look of [part.material].flat()) for (const value of Object.values(look)) if (value instanceof Texture && value.image && !known.has(value)) textures.add(value);
    });
    for (const texture of textures) {
      if (isStopped) return;
      renderer.initTexture(texture);
      known.add(texture);
      await breath();
    }
    if (isStopped) return;
    const were: [Object3D, boolean, boolean][] = [];
    object.traverse((part) => {
      were.push([part, part.visible, part.frustumCulled]);
      [part.visible, part.frustumCulled] = [true, false];
    });
    renderer.setRenderTarget(tiny);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    for (const [part, isVisible, isCulled] of were) [part.visible, part.frustumCulled] = [isVisible, isCulled];
  };

  return {
    warm,
    canvas, renderer, scene, camera, time, height, size, sun, all,
    /** `shape` is width by height. */
    photo(src: string, print: MeshBasicMaterial, shape: number) {
      photos.load(src, (texture) => hang(texture, print, shape, WHITE));
    },
    /** Starts as soon as everything can be drawn. `isCovered`: the page lies over the picture, which costs nothing then. */
    async run(frame: (now: Now) => Shown, isCovered: () => boolean = () => false): Promise<Stop> {
      const draw = (now: number) => {
        if (isStopped) return;
        request = window.requestAnimationFrame(draw);
        if (!isSeen || isCovered()) {
          before = 0;
          return;
        }
        isSkipped = isStill && !isSkipped;
        if (isSkipped && !isOtherSize) return;
        if (isOtherSize) resize();
        isOtherSize = false;
        const t = now / 1000;
        began ||= t;
        const step = Math.min(0.1, t - (before || t));
        before = t;
        time.value = t;
        eased.x += (pointer.x - eased.x) * 0.06;
        eased.y += (pointer.y - eased.y) * 0.06;
        const shown = frame({ t, step, began: t - began, pointer: eased, aspect: camera.aspect });
        isStill = shown.isStill ?? false;
        if (scene.fog instanceof Fog) {
          // What the guest looks at is always clear; the table behind it goes over into the room.
          const away = camera.position.length();
          [scene.fog.near, scene.fog.far] = [away + 1.1, away + 4.6];
        }
        camera.updateMatrixWorld();
        picture.render(scene, camera, shown.source.project(camera), shown.rays);
        if (t - began < 3 || isStill || step >= 0.1) return;
        slow += (step - slow) * 0.03;
        if (slow > SLOW_S && share > COARSEST) {
          share *= COARSER;
          slow = 0.016;
          isOtherSize = true;
        } else if (slow > HOPELESS_S) leave();
      };
      canvas.addEventListener("webglcontextlost", leave);
      await warm(scene);
      // All at once: until now the page was the flat one, and the next thing on the screen is the picture.
      main.dataset.popup = "on";
      host.prepend(holder);
      resize();
      sizes.observe(canvas);
      new IntersectionObserver(([entry]) => {
        isSeen = entry?.isIntersecting ?? true;
      }).observe(canvas);
      window.addEventListener("pointermove", follow, { passive: true });
      request = window.requestAnimationFrame(draw);
      return stop;
    },
  };
}
export type Stage = ReturnType<typeof makeStage>;

export type View = { at: Vector3; turn: Quaternion };
/** The part of the screen that something has to stay in, each side from 0 to 1. */
export type Box = { left: number; right: number; top: number; bottom: number };
const [ONTO, ASIDE, OVER] = [v(0, 0, 0), v(0, 0, 0), v(0, 0, 0)];
/** Where the camera has to stand to see all points inside the box, looking down by `pitch` and from the side by `yaw`. */
export function viewOf(points: readonly Vector3[], box: Box, aspect: number, pitch: number, yaw: number, out: View): View {
  ONTO.set(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  ASIDE.set(Math.cos(yaw), 0, -Math.sin(yaw));
  OVER.crossVectors(ASIDE, ONTO);
  const [tx, ty] = [HALF_VIEW * aspect, HALF_VIEW];
  const edges = [[ASIDE, tx * (box.right * 2 - 1), tx * (1 - box.left * 2)], [OVER, ty * (1 - box.top * 2), ty * (box.bottom * 2 - 1)]] as const;
  const near = edges.map(([axis, high, low]) => {
    let [a, b] = [-Infinity, -Infinity];
    for (const point of points) {
      const [across, depth] = [point.dot(axis), point.dot(ONTO)];
      a = Math.max(a, across - high * depth);
      b = Math.max(b, -across - low * depth);
    }
    return { a, b, high, low, depth: -(a + b) / (high + low) };
  });
  const depth = Math.min(...near.map((edge) => edge.depth));
  const [x = 0, y = 0] = near.map(({ a, b, high, low }) => (a + high * depth - b - low * depth) / 2);
  out.at.set(0, 0, 0).addScaledVector(ONTO, depth).addScaledVector(ASIDE, x).addScaledVector(OVER, y);
  out.turn.setFromRotationMatrix(BASIS.makeBasis(ASIDE, OVER, ONTO.negate()));
  return out;
}
const BASIS = new Matrix4();
export const emptyView = (): View => ({ at: v(0, 0, 0), turn: new Quaternion() });

/** Goes a little too far and comes back, as stiff paper does. */
const spring = (k: number) => 1 + 2.3 * (k - 1) ** 3 + 1.3 * (k - 1) ** 2;
const LYING = -Math.PI / 2 + 0.01;
/** Everything that stands up from one page. `raise(0)` is flat between the pages, `raise(1)` is open. */
export class PopUp {
  readonly group = new Group();
  private readonly parts: { from: number; move: (k: number) => void }[] = [];
  private risen = -1;
  constructor(scale: number) {
    this.group.scale.setScalar(scale);
    this.group.visible = false;
  }
  /** Hinged at its foot; it lies towards the back while the page is shut. */
  hinge(object: Object3D, x: number, z: number, from = 0, turn = 0): Object3D {
    const foot = new Group();
    foot.position.set(x, 0, z);
    foot.rotation.y = turn;
    foot.add(object);
    this.group.add(foot);
    this.parts.push({ from, move: (k) => {
      object.rotation.x = LYING * (1 - k);
      object.position.y = (1 - k) * (0.05 + this.parts.length * 0.004);
    } });
    return object;
  }
  /** Folded together, it goes up like a paper lantern. */
  unfold(object: Object3D, from = 0, scale = 1): Object3D {
    this.group.add(object);
    this.parts.push({ from, move: (k) => object.scale.set(scale * (0.7 + 0.3 * k), scale * Math.max(0.004, k), scale * (0.7 + 0.3 * k)) });
    return object;
  }
  /** Anything else: gets 0 to 1, a little over it on the way. */
  add(from: number, move: (k: number) => void): void {
    this.parts.push({ from, move });
  }
  raise(k: number): void {
    if (k === this.risen) return;
    this.risen = k;
    this.group.visible = k > 0.002;
    for (const { from, move } of this.parts) {
      const own = Math.min(1, Math.max(0, (k - from * 0.55) / 0.45));
      move(own <= 0 ? 0 : spring(own));
    }
  }
}

const SEEN = new PerspectiveCamera(FOV, 1, LENS.near, LENS.far);
/** The largest upright rectangle inside a page that lies there, in pixels: words go in it. Corners go far left, far right, near left, near right. */
export function wordsOn(corners: readonly Vector3[], view: View, { w, h }: { w: number; h: number }) {
  SEEN.aspect = w / h;
  SEEN.updateProjectionMatrix();
  SEEN.position.copy(view.at);
  SEEN.quaternion.copy(view.turn);
  SEEN.updateMatrixWorld();
  const [a, b, c, d] = corners.map((corner) => {
    const { x, y } = corner.clone().project(SEEN);
    return { x: ((x + 1) / 2) * w, y: ((1 - y) / 2) * h };
  });
  if (!a || !b || !c || !d) return { left: 0, top: 0, right: w, bottom: h };
  return { left: Math.max(a.x, c.x), right: Math.min(b.x, d.x), top: Math.max(a.y, b.y), bottom: Math.min(c.y, d.y) };
}
/** From one place to another. */
export function between(from: View, to: View, k: number, camera: PerspectiveCamera): void {
  camera.position.copy(from.at).lerp(to.at, k);
  camera.quaternion.copy(from.turn).slerp(to.turn, k);
}

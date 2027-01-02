import { type IUniform, LoadingManager, type MeshBasicMaterial, NoToneMapping, type Object3D, PCFShadowMap, PerspectiveCamera, Raycaster, type Scene, TextureLoader, Vector2, type Vector3, WebGLRenderer } from "three";
import type { House, Walk } from "../tour";
import { type Film, finish } from "./finish";
import { FOV, hang, v } from "./kit";

/**
 * T-134, T-138: what every walk in 3D shares: following the guest from room to room, the page on top of the picture, photos that
 * come in time, and giving up on devices that are too slow. What there is to see, where the way goes and how it starts belongs to
 * each place (gebyok.ts, minang.ts, ...): no two of them may look or move alike.
 */
export type Kind = "curtain" | "wall" | "gallery" | "seat";
export type RoomPlan = { kind: Kind; photos: string[] };
export type Site = {
  main: HTMLElement;
  renderer: WebGLRenderer;
  rooms: readonly RoomPlan[];
  /** Seconds, and the height of the picture in pixels, for shaders. */
  time: IUniform<number>;
  height: IUniform<number>;
  /** What has to be there before the first picture. */
  loading: LoadingManager;
  /** Puts a photo of the page on `print`, two rooms before the guest gets to it. `shape` is width by height. */
  photo: (src: string, room: number, print: MeshBasicMaterial, shape: number) => void;
};
export type Moment = {
  t: number;
  step: number;
  /** Seconds since the first picture, and since the guest asked to come in (0 until then). */
  began: number;
  opened: number;
  /** Where the guest is: 1 is the first room, 1.5 halfway to the second. */
  walked: number;
  pace: number;
  /** The mouse, from -0.5 to 0.5. */
  pointer: { x: number; y: number };
  aspect: number;
};
export type Place = {
  scene: Scene;
  film?: Film;
  /** Seconds from the tap to the first room. */
  opensIn: number;
  /** Moves everything, the camera too. Gives back where rays of light come from, in the scene, and how strong they are. */
  frame: (now: Moment, camera: PerspectiveCamera) => { source: Vector3; rays: number };
  /** Photos of the gallery that can be tapped, by their number on the page. */
  hanging: readonly { group: Object3D; index: number }[];
  far?: number;
};
export type MakePlace = (site: Site) => Place;

export type Options = { isInside: boolean; firstRoom: number; giveUp: () => void };
const LONG_TAP_PX = 12;
/** Slower than this for a while and the picture gets coarser; still this slow at its coarsest and the page takes over. */
const [SLOW_S, HOPELESS_S, COARSER, COARSEST] = [0.027, 0.09, 0.8, 0.5];

export async function walkThrough(makePlace: MakePlace, { main, inside, rooms, nav }: House, { isInside, firstRoom, giveUp }: Options): Promise<Walk> {
  const canvas = document.createElement("canvas");
  canvas.className = "tour-canvas";
  canvas.ariaHidden = "true";
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NoToneMapping;
  const time: IUniform<number> = { value: 0 };
  const height: IUniform<number> = { value: 800 };
  const loading = new LoadingManager();
  let isAsking = false;
  const arrived = new Promise<void>((resolve, reject) => {
    loading.onStart = () => {
      isAsking = true;
    };
    loading.onLoad = resolve;
    loading.onError = reject;
  });

  const photos = new TextureLoader();
  const waiting: { room: number; load: () => void }[] = [];
  const photo: Site["photo"] = (src, room, print, wanted) => {
    waiting.push({
      room,
      load: () => void photos.load(src, (texture) => {
        hang(texture, print, wanted);
      }),
    });
  };
  const plans = rooms.map((room): RoomPlan => ({ kind: (room.dataset.room ?? "curtain") as Kind, photos: room.dataset.photos?.split(" ") ?? [] }));
  const place = makePlace({ main, renderer, rooms: plans, time, height, loading, photo });
  const { scene, hanging } = place;
  const camera = new PerspectiveCamera(FOV, 1, 0.1, place.far ?? 60);

  const picture = finish(renderer, place.film);
  let share = 1;
  let seen = { w: 0, h: 0 };
  const resize = () => {
    const [w, h] = [window.innerWidth, window.innerHeight];
    // The keyboard of a phone takes half the screen; the house stays as it is behind it.
    if (w === seen.w && h < seen.h && document.activeElement?.matches("input, textarea, select")) return;
    seen = { w, h };
    const ratio = Math.min(window.devicePixelRatio, 1.75) * share;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    const [pw, ph] = [Math.round(w * ratio), Math.round(h * ratio)];
    picture.resize(pw, ph);
    height.value = ph;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const last = rooms.length;
  const next = nav.querySelector<HTMLButtonElement>("[data-tour-next]");
  const dots = [...nav.querySelectorAll<HTMLAnchorElement>("a")];
  const wanted = () => 1 + inside.scrollTop / Math.max(1, inside.clientHeight);
  const goTo = (room: number) => {
    inside.scrollTo({ top: (room - 1) * inside.clientHeight, behavior: "instant" });
  };
  let shown = 0;
  const nextWord = next?.dataset.tourNext ?? "";
  const show = (room: number) => {
    if (room === shown) return;
    shown = room;
    dots.forEach((dot, i) => {
      if (i === room - 1) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    });
    if (next) {
      const name = rooms[room]?.dataset.name;
      const label = document.createElement("span");
      label.textContent = name ? `${nextWord}: ${name}` : nextWord;
      next.replaceChildren(label);
      next.style.visibility = room >= last ? "hidden" : "";
    }
    for (let i = waiting.length - 1; i >= 0; i--) if ((waiting[i]?.room ?? 0) <= room + 2) waiting.splice(i, 1)[0]?.load();
  };

  let [openedAt, walked, pace, before, slow, stopped] = [-1, 1, 0, 0, 0.016, false];
  /** The room to be in when the doors are left behind; somebody who was here before starts there. */
  if (isInside) [openedAt, walked] = [-99, firstRoom + 1];
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const began = performance.now() / 1000;
  let request = 0;
  let skipped = false;
  // A new size empties the canvas, so it waits for the next picture to be drawn.
  let isOtherSize = false;

  const draw = (now: number) => {
    if (stopped) return;
    request = window.requestAnimationFrame(draw);
    const t = now / 1000;
    const still = main.dataset.inside !== undefined && Math.abs(pace) < 0.004;
    // Somebody who reads or writes needs no more than half of the pictures.
    skipped = still && !skipped;
    if (skipped) return;
    if (isOtherSize) resize();
    isOtherSize = false;
    const step = Math.min(0.1, t - (before || t));
    before = t;
    time.value = t;
    const opened = openedAt === -1 ? 0 : openedAt < 0 ? 99 : t - openedAt;
    const isWalking = opened > place.opensIn;
    if (isWalking !== (main.dataset.inside !== undefined)) main.toggleAttribute("data-inside", isWalking);
    const target = isWalking ? Math.min(last, wanted()) : walked;
    const gap = target - walked;
    // Further than the next room the guest walks faster.
    const speed = Math.sign(gap) * Math.min(0.4 * Math.max(1, Math.abs(gap)), Math.abs(gap) * 1.7);
    pace += (speed - pace) * Math.min(1, step * 3.2);
    walked += pace * step;
    if (Math.abs(gap) < 0.0005 && Math.abs(pace) < 0.002) pace = 0;
    show(Math.round(Math.max(1, target)));
    rooms.forEach((room, i) => {
      const k = isWalking ? Math.min(1, Math.max(0, 1.3 - Math.abs(walked - i - 1) * 6.5)) : 0;
      room.style.opacity = k.toFixed(3);
      room.style.visibility = k > 0 ? "visible" : "hidden";
    });
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;

    const { source, rays } = place.frame({ t, step, began: t - began, opened, walked, pace, pointer: { x: pointer.sx, y: pointer.sy }, aspect: camera.aspect }, camera);
    camera.updateMatrixWorld();
    picture.render(scene, camera, source.project(camera), rays);

    if (t - began < 3 || still || step >= 0.1) return;
    slow += (step - slow) * 0.03;
    if (slow > SLOW_S && share > COARSEST) {
      share *= COARSER;
      slow = 0.016;
      isOtherSize = true;
    } else if (slow > HOPELESS_S) leave();
  };

  const stop = () => {
    stopped = true;
    window.cancelAnimationFrame(request);
    window.removeEventListener("resize", resize);
    canvas.remove();
    renderer.dispose();
  };
  /** The page goes on as a long page, at the part the guest was reading. */
  function leave(): void {
    if (stopped) return;
    stop();
    for (const room of rooms) room.removeAttribute("style");
    main.removeAttribute("data-inside");
    giveUp();
    if (openedAt !== -1) rooms[Math.max(0, shown - 1)]?.scrollIntoView();
  }

  if (isAsking) await arrived;
  resize();
  main.prepend(canvas);
  canvas.addEventListener("webglcontextlost", leave);
  // Everything once out of sight, so that nothing has to be prepared on the way.
  renderer.setRenderTarget(picture.target);
  const prepared = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  await prepared;
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    pointer.x = event.clientX / window.innerWidth - 0.5;
    pointer.y = event.clientY / window.innerHeight - 0.5;
  }, { passive: true });
  next?.addEventListener("click", () => {
    const room = Math.min(last, Math.round(wanted()) + 1);
    goTo(room);
    rooms[room - 1]?.focus({ preventScroll: true });
  });
  dots.forEach((dot, i) => dot.addEventListener("click", (event) => {
    event.preventDefault();
    goTo(i + 1);
  }));
  // A tap on a photo that hangs in the gallery opens it as it does on the page.
  const finger = new Raycaster();
  let tap = v(0, 0, 0);
  inside.addEventListener("pointerdown", ({ clientX, clientY }) => {
    tap = v(clientX, clientY, 0);
  });
  inside.addEventListener("click", (event) => {
    const room = event.target instanceof Element ? event.target.closest('[data-room="gallery"]') : null;
    if (!room || tap.distanceTo(v(event.clientX, event.clientY, 0)) > LONG_TAP_PX) return;
    finger.setFromCamera(new Vector2((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2), camera);
    const hit = hanging.filter(({ group }) => group.visible).map((photo) => ({ photo, at: finger.intersectObject(photo.group, true)[0]?.distance ?? Infinity })).sort((a, b) => a.at - b.at)[0];
    if (hit && hit.at < Infinity) document.querySelectorAll<HTMLElement>("#gallery .photo-card:not([aria-hidden])")[hit.photo.index]?.click();
  });

  show(walked);
  request = window.requestAnimationFrame(draw);
  return {
    open: () => {
      if (openedAt === -1) openedAt = performance.now() / 1000;
      goTo(1);
    },
    goTo: (room) => goTo(room + 1),
    stop,
  };
}

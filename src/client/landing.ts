import {
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
  DoubleSide,
} from "three";

/** Brand primary, secondary and accent from styles.css, converted from OKLCH because three.js cannot parse it. */
const CONFETTI_COLORS = ["#c2453b", "#e3b45c", "#2fae9f", "#f2d7c9"] as const;
const PIECE_COUNT = 140;
const FIELD = { width: 16, height: 10, depth: 6 } as const;
const MAX_PIXEL_RATIO = 2;
const FALL_SPEED = 0.35;
const POINTER_PARALLAX = 0.6;

type Piece = { x: number; y: number; z: number; spin: number; tilt: number; speed: number; phase: number };

const random = (min: number, max: number) => min + Math.random() * (max - min);

function createPieces(): Piece[] {
  return Array.from({ length: PIECE_COUNT }, () => ({
    x: random(-FIELD.width / 2, FIELD.width / 2),
    y: random(-FIELD.height / 2, FIELD.height / 2),
    z: random(-FIELD.depth, 0),
    spin: random(0, Math.PI * 2),
    tilt: random(0, Math.PI * 2),
    speed: random(0.6, 1.4),
    phase: random(0, Math.PI * 2),
  }));
}

function startConfetti(canvas: HTMLCanvasElement, animated: boolean): void {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 50);
  camera.position.z = 8;

  const mesh = new InstancedMesh(
    new PlaneGeometry(0.22, 0.12),
    new MeshBasicMaterial({ side: DoubleSide, transparent: true, opacity: 0.85 }),
    PIECE_COUNT,
  );
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  const color = new Color();
  for (let index = 0; index < PIECE_COUNT; index += 1) {
    mesh.setColorAt(index, color.set(CONFETTI_COLORS[index % CONFETTI_COLORS.length] ?? CONFETTI_COLORS[0]));
  }
  scene.add(mesh);

  const pieces = createPieces();
  const dummy = new Object3D();
  const pointer = { x: 0, y: 0 };

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
  };

  const draw = (seconds: number, delta: number) => {
    for (const [index, piece] of pieces.entries()) {
      piece.y -= delta * FALL_SPEED * piece.speed;
      if (piece.y < -FIELD.height / 2) piece.y = FIELD.height / 2;
      dummy.position.set(piece.x + Math.sin(seconds * piece.speed + piece.phase) * 0.3, piece.y, piece.z);
      dummy.rotation.set(piece.tilt + seconds * piece.speed, piece.spin + seconds * 0.8 * piece.speed, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    camera.position.x += (pointer.x * POINTER_PARALLAX - camera.position.x) * 0.05;
    camera.position.y += (pointer.y * POINTER_PARALLAX - camera.position.y) * 0.05;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };

  resize();
  new ResizeObserver(resize).observe(canvas);

  if (!animated) {
    draw(0, 0);
    return;
  }

  window.addEventListener("pointermove", (event) => {
    pointer.x = event.clientX / window.innerWidth - 0.5;
    pointer.y = 0.5 - event.clientY / window.innerHeight;
  });

  let visible = true;
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
  }).observe(canvas);

  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const delta = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (visible && !document.hidden) draw(now / 1000, delta);
  });
}

const canvas = document.querySelector<HTMLCanvasElement>("canvas[data-hero-canvas]");
// The hero is decorative: without WebGL 2 the page keeps its plain background.
if (canvas && canvas.getContext("webgl2") !== null) {
  startConfetti(canvas, !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

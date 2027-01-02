import { Camera, HalfFloatType, Mesh, type IUniform, type PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, type Texture, Vector2, type Vector3, type WebGLRenderer, WebGLRenderTarget } from "three";

/** `glowsFrom`: how bright something has to be to glow. `edge`: how dark the corners of the picture are. */
export type Film = { glowsFrom?: number; glow?: number; exposure?: number; edge?: number };
const FULL = "varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const pass = (fragment: string, uniforms: Record<string, IUniform>) => new ShaderMaterial({ vertexShader: FULL, fragmentShader: `varying vec2 u; ${fragment}`, uniforms, depthTest: false, depthWrite: false });
/** Rays from the doors, a glow around lamps, and the colors of film. */
export function finish(renderer: WebGLRenderer, { glowsFrom = 0.85, glow: glows = 0.2, exposure = 1.15, edge = 0.9 }: Film = {}) {
  const number = (value: number) => value.toFixed(3);
  const picture = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 });
  const small = () => new WebGLRenderTarget(4, 4, { type: HalfFloatType });
  const [a, b, rays, glow] = [small(), small(), small(), small()];
  const quad = new Mesh(new PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const stage = new Scene();
  stage.add(quad);
  const eye = new Camera();
  const from = { value: null as Texture | null };
  const step = { value: new Vector2() };
  const middle = { value: new Vector2() };
  const reach = { value: 0.4 };
  const strength = { value: 1 };
  const bright = pass(`uniform sampler2D a; uniform vec2 p; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i % 2) - .5, float(i / 2) - .5) * p * 2.; c += min(texture2D(a, u + o).rgb, vec3(4.)); } c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(${number(glowsFrom)}, ${number(glowsFrom + 1.05)}, l), 1.); }`, { a: from, p: step });
  const ray = pass("uniform sampler2D a; uniform vec2 c; uniform float s; void main() { vec2 d = (u - c) * s; vec3 o = vec3(0.); float w = 0.; for (int i = 0; i < 12; i++) { float f = float(i) / 12.; float k = 1. - f * .8; o += texture2D(a, u - d * f).rgb * k; w += k; } gl_FragColor = vec4(o / w, 1.); }", { a: from, c: middle, s: reach });
  const blur = pass("uniform sampler2D a; uniform vec2 p; void main() { vec3 o = vec3(0.); float w = 0.; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 14.); o += texture2D(a, u + p * float(i)).rgb * k; w += k; } gl_FragColor = vec4(o / w, 1.); }", { a: from, p: step });
  const film = pass(
    `uniform sampler2D a, b, g; uniform float r; vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); } void main() { vec3 c = texture2D(a, u).rgb + texture2D(b, u).rgb * r + texture2D(g, u).rgb * ${number(glows)}; vec2 e = u - .5; c *= 1. - dot(e, e) * ${number(edge)}; c = pow(aces(c * ${number(exposure)}), vec3(1. / 2.2)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.98, 78.2))) * 43758.5) - .5) / 160.; gl_FragColor = vec4(c, 1.); }`,
    { a: { value: picture.texture }, b: { value: rays.texture }, g: { value: glow.texture }, r: strength },
  );
  const run = (material: ShaderMaterial, source: Texture, to: WebGLRenderTarget | null) => {
    from.value = source;
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(stage, eye);
  };
  let size = { w: 4, h: 4 };
  return {
    /** What the scene is drawn on. Shaders have to be prepared for it: those for the screen itself are others. */
    target: picture,
    resize(w: number, h: number) {
      size = { w, h };
      picture.setSize(w, h);
      for (const target of [a, b, rays, glow]) target.setSize(w >> 2, h >> 2);
    },
    /** `source` is where the rays come from, on the screen. */
    render(scene: Scene, camera: PerspectiveCamera, source: Vector3, power: number) {
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      strength.value = power;
      middle.value.set(source.x / 2 + 0.5, source.y / 2 + 0.5);
      step.value.set(1 / size.w, 1 / size.h);
      run(bright, picture.texture, a);
      reach.value = 0.42;
      run(ray, a.texture, b);
      reach.value = 0.14;
      run(ray, b.texture, rays);
      step.value.set(5.6 / size.w, 0);
      run(blur, a.texture, b);
      step.value.set(0, 5.6 / size.h);
      run(blur, b.texture, glow);
      run(film, picture.texture, null);
    },
  };
}


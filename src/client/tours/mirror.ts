import { type BufferGeometry, HalfFloatType, type IUniform, Matrix4, Mesh, PerspectiveCamera, Plane, type Scene, ShaderMaterial, type Texture, Vector3, Vector4, type WebGLRenderer, WebGLRenderTarget } from "three";

/** T-142: still water that really shows what stands around it: everything is drawn once more from below, at a part of the size. */
const HALF = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
/** Two rows of slow waves, as the slope of the water. `q` is the place, `t` seconds. */
export const WAVES = "vec2 waves(vec2 q, float t) { return vec2(sin(q.x * 1.9 + t * .6 + sin(q.y * 1.3 + t * .35)) + .5 * sin(q.x * 5.3 - t * .9 + q.y * 2.3) + .25 * sin(q.x * 13. + q.y * 9. + t * 1.7), sin(q.y * 2.1 - t * .5 + sin(q.x * 1.1)) + .5 * sin(q.y * 6.1 + t * 1.1 - q.x * 1.7) + .25 * sin(q.y * 15. - q.x * 7. - t * 1.5)); }";

export type Water = { /** What the water itself adds: its depth and its light. */ deep: IUniform; glow: IUniform; /** How much the picture in it trembles. */ rough: IUniform<number>; t: IUniform<number> };
/** Water at the height 0, in any flat shape. `share` is the size of the second picture by that of the first. */
export function mirror(renderer: WebGLRenderer, looks: Water, shape: BufferGeometry, share = 0.5) {
  const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType });
  const own: IUniform<Matrix4> = { value: new Matrix4() };
  const seen: IUniform<Texture> = { value: target.texture };
  const eye: IUniform<Vector3> = { value: new Vector3() };
  const water = new Mesh(shape, new ShaderMaterial({
    uniforms: { ...looks, own, seen, eye },
    vertexShader: "uniform mat4 own; varying vec4 m; varying vec3 p; void main() { p = (modelMatrix * vec4(position, 1.)).xyz; m = own * vec4(p, 1.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }",
    fragmentShader: `uniform sampler2D seen; uniform vec3 deep, glow, eye; uniform float rough, t; varying vec4 m; varying vec3 p; ${WAVES}
      void main() { vec3 d = eye - p; float far = length(d); vec2 w = waves(p.xz, t) * rough; vec2 q = m.xy / m.w + w * vec2(.35, 1.) * (.012 + .05 / (1. + far * .35));
        vec3 c = texture2D(seen, clamp(q, .002, .998)).rgb; float steep = d.y / far; float f = mix(.94, .5, smoothstep(0., .75, steep));
        float s = pow(max(0., sin(p.x * 37. + w.x * 40.) * sin(p.z * 31. + w.y * 40. + t)), 40.) * smoothstep(9., 2., far); gl_FragColor = vec4(c * f + deep * (1. - f * .6) + glow * s * .12, 1.); }`,
  }));
  water.rotation.x = -Math.PI / 2;
  water.frustumCulled = false;
  const below = new PerspectiveCamera();
  const [ahead, surface, cut, corner] = [new Vector3(), new Plane(), new Vector4(), new Vector4()];
  return {
    water,
    /** Before the picture itself; `camera` stands above the water. */
    render(scene: Scene, camera: PerspectiveCamera, w: number, h: number) {
      const [tw, th] = [Math.max(4, Math.round(w * share)), Math.max(4, Math.round(h * share))];
      if (target.width !== tw || target.height !== th) target.setSize(tw, th);
      camera.updateMatrixWorld();
      camera.getWorldDirection(ahead);
      const { x, y, z } = eye.value.copy(camera.position);
      below.position.set(x, -y, z);
      below.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      below.up.y *= -1;
      below.lookAt(x + ahead.x, -y - ahead.y, z + ahead.z);
      below.far = camera.far;
      below.projectionMatrix.copy(camera.projectionMatrix);
      below.updateMatrixWorld();
      own.value.copy(HALF).multiply(below.projectionMatrix).multiply(below.matrixWorldInverse);
      // Nothing that is under the water may be in the picture: the near side of the view lies on its surface.
      surface.set(ahead.set(0, 1, 0), 0).applyMatrix4(below.matrixWorldInverse);
      cut.set(surface.normal.x, surface.normal.y, surface.normal.z, surface.constant);
      const e = below.projectionMatrix.elements;
      corner.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
      cut.multiplyScalar(2 / cut.dot(corner));
      [e[2], e[6], e[10], e[14]] = [cut.x, cut.y, cut.z + 1, cut.w];
      water.visible = false;
      const shadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, below);
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = shadows;
      water.visible = true;
    },
  };
}

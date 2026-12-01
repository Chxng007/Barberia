"use client";

/**
 * Espejo con reflejo real (reflector plano). Cada vez que se dibuja la sala, se renderiza también
 * desde la cámara reflejada en el plano del espejo, recortando lo que queda detrás de la pared,
 * y esa imagen se proyecta sobre el espejo. Funciona con la cámara ortográfica del diorama.
 */
import {
  Box3,
  Color,
  HalfFloatType,
  Matrix4,
  Mesh,
  Plane,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Camera,
  type Object3D,
  type OrthographicCamera,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from "three";

const vertexShader = /* glsl */ `
  uniform mat4 textureMatrix;
  varying vec4 vUv;
  void main() {
    vUv = textureMatrix * modelMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec3 tint;
  varying vec4 vUv;
  void main() {
    vec3 base = texture2DProj(tDiffuse, vUv).rgb;
    gl_FragColor = vec4(base * tint, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface MirrorHandle {
  dispose: () => void;
}

/**
 * Convierte `mirror` (malla plana) en un espejo real.
 * @param normal normal del espejo hacia el interior del cuarto (en el diorama: −X).
 */
export function makeMirror(
  mirror: Object3D,
  renderer: WebGLRenderer,
  normal = new Vector3(-1, 0, 0),
): MirrorHandle {
  const meshes: Mesh[] = [];
  mirror.traverse((o) => {
    if (o instanceof Mesh) meshes.push(o);
  });
  const first = meshes[0];
  if (!first) return { dispose: () => undefined };

  const size = renderer.getDrawingBufferSize(new Vector2());
  const target = new WebGLRenderTarget(size.x, size.y, { samples: 4, type: HalfFloatType });
  const textureMatrix = new Matrix4();
  const material = new ShaderMaterial({
    uniforms: {
      tDiffuse: { value: target.texture },
      textureMatrix: { value: textureMatrix },
      tint: { value: new Color(0.9, 0.92, 0.93) }, // vidrio de espejo: ligeramente frío y oscuro
    },
    vertexShader,
    fragmentShader,
  });
  meshes.forEach((m) => (m.material = material));

  // Un punto del plano: el centro de la caja de los espejos.
  const box = new Box3().setFromObject(mirror);
  const planePoint = box.getCenter(new Vector3());
  const clipPlane = new Plane().setFromNormalAndCoplanarPoint(normal, planePoint);

  let vcam: OrthographicCamera | PerspectiveCamera | null = null;
  const camPos = new Vector3();
  const view = new Vector3();
  const lookAt = new Vector3();
  const targetPos = new Vector3();
  const rotation = new Matrix4();
  let rendering = false;

  const onBeforeRender = (r: WebGLRenderer, scene: Scene, camera: Camera) => {
    if (rendering) return;
    const cam = camera as OrthographicCamera | PerspectiveCamera;
    if (!vcam || vcam.type !== cam.type) vcam = cam.clone();

    camPos.setFromMatrixPosition(cam.matrixWorld);
    rotation.extractRotation(cam.matrixWorld);
    // Dirección de vista (sirve también para la ortográfica): si mira el espejo por detrás, no se dibuja.
    lookAt.set(0, 0, -1).applyMatrix4(rotation);
    if (lookAt.dot(normal) > 0) return;

    view.subVectors(planePoint, camPos).reflect(normal).negate().add(planePoint);
    lookAt.add(camPos);
    targetPos.subVectors(planePoint, lookAt).reflect(normal).negate().add(planePoint);

    vcam.position.copy(view);
    vcam.up.set(0, 1, 0).applyMatrix4(rotation).reflect(normal);
    vcam.lookAt(targetPos);
    vcam.updateMatrixWorld();
    vcam.projectionMatrix.copy(cam.projectionMatrix);

    textureMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    textureMatrix.multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);

    r.getDrawingBufferSize(size);
    if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);

    rendering = true;
    meshes.forEach((m) => (m.visible = false));
    const previousTarget = r.getRenderTarget();
    const previousPlanes = r.clippingPlanes;
    r.clippingPlanes = [clipPlane];
    r.setRenderTarget(target);
    r.clear();
    r.render(scene, vcam);
    r.setRenderTarget(previousTarget);
    r.clippingPlanes = previousPlanes;
    meshes.forEach((m) => (m.visible = true));
    rendering = false;
  };
  first.onBeforeRender = onBeforeRender;

  return {
    dispose: () => {
      first.onBeforeRender = () => undefined;
      target.dispose();
      material.dispose();
    },
  };
}

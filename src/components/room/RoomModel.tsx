"use client";

import { useEffect, useMemo, useRef } from "react";
import { useGLTF, useTexture } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import {
  CanvasTexture,
  Color,
  EquirectangularReflectionMapping,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Object3D,
  type Texture,
} from "three";
import { assetVersion, lightmapScale } from "@/data/room";
import { makeMirror } from "./mirror";

export const MODEL_URL = `/modelos/barberia.glb?v=${assetVersion}`;
const LIGHTMAP_URL = `/modelos/lightmap.webp?v=${assetVersion}`;
const ENV_URL = `/modelos/env.webp?v=${assetVersion}`;

function isBaked(object: Object3D): boolean {
  for (let o: Object3D | null = object; o; o = o.parent) {
    if (o.userData.baked === 1) return true;
    if (o.userData.baked === 0) return false;
  }
  return false;
}

/** Pantalla apagada: logo de la barbería centrado sobre negro. */
function useLogoScreen(logo: Texture) {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 368;
    const ctx = canvas.getContext("2d");
    const image = logo.image as HTMLImageElement | ImageBitmap | undefined;
    if (ctx) {
      ctx.fillStyle = "#050505";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (image) ctx.drawImage(image, (640 - 290) / 2, (368 - 290) / 2, 290, 290);
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    // Las UV del GLB vienen con el origen arriba (glTF): sin esto el logo sale de cabeza.
    texture.flipY = false;
    return new MeshBasicMaterial({ map: texture, toneMapped: false });
  }, [logo]);
}

export function RoomModel({ onLoaded, screenOn }: { onLoaded: (root: Object3D) => void; screenOn: boolean }) {
  const { scene: gltfScene } = useGLTF(MODEL_URL, false, true);
  const [lightmap, env, logo] = useTexture([LIGHTMAP_URL, ENV_URL, "/marca/logo.webp"]);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const screenMaterial = useLogoScreen(logo!);
  const screenRef = useRef<Mesh | null>(null);

  useEffect(() => {
    if (!lightmap || !env) return;
    lightmap.flipY = false;
    lightmap.channel = 1;
    lightmap.colorSpace = SRGBColorSpace;
    lightmap.needsUpdate = true;
    env.mapping = EquirectangularReflectionMapping;
    env.colorSpace = SRGBColorSpace;
    scene.environment = env;
    scene.background = new Color("#0e0e0e");

    gltfScene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      if (o.name === "TV_Screen" || o.parent?.name === "TV_Screen") {
        screenRef.current = o;
        return;
      }
      const source = o.material as MeshStandardMaterial;
      const material = source.clone();
      if (isBaked(o)) {
        material.lightMap = lightmap;
        material.lightMapIntensity = Math.PI * lightmapScale * 0.82;
        material.envMapIntensity = 0.22;
      } else if (material.metalness > 0.9) {
        material.envMapIntensity = 1;
      }
      if (material.name === "vidrio_frasco") {
        // Frascos y paquete de vasos: vidrio claro que deja ver los dulces.
        material.transparent = true;
        material.opacity = 0.16;
        material.depthWrite = false;
        material.roughness = 0.04;
        material.envMapIntensity = 1.6;
        o.renderOrder = 1;
      }
      if (material.name === "logo") {
        material.alphaTest = 0.5;
        material.transparent = false;
      }
      o.material = material;
    });
    const mirrorObject = gltfScene.getObjectByName("Mirror");
    const mirror = mirrorObject ? makeMirror(mirrorObject, gl) : null;
    gl.compile(scene, camera);
    invalidate();
    onLoaded(gltfScene);
    return () => mirror?.dispose();
  }, [gltfScene, lightmap, env, scene, gl, camera, invalidate, onLoaded]);

  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    screen.material = screenMaterial;
    screen.visible = !screenOn;
    invalidate();
  }, [screenMaterial, screenOn, invalidate]);

  // La sala no reacciona al tocar los objetos: solo los botones (HotspotButton) ejecutan acciones.
  return <primitive object={gltfScene} />;
}

useGLTF.preload(MODEL_URL, false, true);

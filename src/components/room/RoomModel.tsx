"use client";

import { useEffect, useMemo, useRef } from "react";
import { useGLTF, useTexture } from "@react-three/drei";
import { useThree, type ThreeEvent } from "@react-three/fiber";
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
import { assetVersion, hotspots, lightmapScale, type HotspotId } from "@/data/room";
import { useUi } from "@/store/useUi";
import { runHotspot } from "./actions";
import { makeMirror } from "./mirror";

export const MODEL_URL = `/modelos/barberia.glb?v=${assetVersion}`;
const LIGHTMAP_URL = `/modelos/lightmap.webp?v=${assetVersion}`;
const ENV_URL = `/modelos/env.webp?v=${assetVersion}`;

const objectToHotspot = new Map<string, HotspotId>(hotspots.map((h) => [h.object, h.id]));
objectToHotspot.set("TV", "tv");

function findHotspot(object: Object3D | null): HotspotId | null {
  for (let o = object; o; o = o.parent) {
    const id = objectToHotspot.get(o.name);
    if (id) return id;
  }
  return null;
}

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
    canvas.height = 384;
    const ctx = canvas.getContext("2d");
    const image = logo.image as HTMLImageElement | ImageBitmap | undefined;
    if (ctx) {
      ctx.fillStyle = "#050505";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (image) ctx.drawImage(image, (640 - 300) / 2, (384 - 300) / 2, 300, 300);
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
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

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    const id = findHotspot(e.object);
    if (!id) return;
    e.stopPropagation();
    runHotspot(id);
  };
  const setHovered = useUi((s) => s.setHoveredHotspot);
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    const id = findHotspot(e.object);
    document.body.style.cursor = id ? "pointer" : "";
    setHovered(id);
  };
  const onOut = () => {
    document.body.style.cursor = "";
    setHovered(null);
  };

  return <primitive object={gltfScene} onClick={onClick} onPointerMove={onOver} onPointerOut={onOut} />;
}

useGLTF.preload(MODEL_URL, false, true);

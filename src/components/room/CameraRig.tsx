"use client";

import { useEffect, useRef } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { camera as cam, fitZoom, hotspots } from "@/data/room";
import { useUi } from "@/store/useUi";

interface Tween {
  fromPos: Vector3;
  toPos: Vector3;
  fromTarget: Vector3;
  toTarget: Vector3;
  fromZoom: number;
  toZoom: number;
  t: number;
  duration: number;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const DIR = new Vector3(...cam.dir).normalize();
const HOME_TARGET = new Vector3(...cam.target);
const homePosition = (target: Vector3, dir = DIR) => target.clone().addScaledVector(dir, cam.dist);
const RIGHT = new Vector3().crossVectors(DIR.clone().negate(), new Vector3(0, 1, 0)).normalize();

/**
 * Centro de la vista general. En pantallas anchas se corre de lado (igual que shift_x del póster en Blender)
 * moviendo la cámara de verdad, no con setViewOffset: así el video del televisor queda pegado a la pantalla.
 */
function homeTarget(width: number, height: number, zoom: number) {
  if (width / height < 1) return HOME_TARGET.clone();
  return HOME_TARGET.clone().addScaledVector(RIGHT, cam.shiftDesktop * (width / zoom));
}

/**
 * Cámara isométrica del diorama (ortográfica): entra girando, deja girar con límites para no ver
 * por los lados abiertos del cuarto, y al tocar un hotspot se acerca al objeto.
 */
export function CameraRig({ mobile }: { mobile: boolean }) {
  const controls = useRef<OrbitControlsImpl | null>(null);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const tween = useRef<Tween | null>(null);
  const active = useUi((s) => s.activeHotspot);
  const fit = fitZoom(size.width, size.height);
  const fitRef = useRef(fit);
  const home = homeTarget(size.width, size.height, fit);
  const homeRef = useRef(home);

  const go = (target: Vector3, zoom: number, duration: number, dir?: Vector3) => {
    const c = controls.current;
    const currentDir = c ? camera.position.clone().sub(c.target).normalize() : DIR;
    tween.current = {
      fromPos: camera.position.clone(),
      toPos: homePosition(target, dir ?? currentDir),
      fromTarget: c ? c.target.clone() : homeRef.current.clone(),
      toTarget: target.clone(),
      fromZoom: camera.zoom,
      toZoom: zoom,
      t: 0,
      duration,
    };
    invalidate();
  };

  // Entrada: el diorama gira un poco y se acerca hasta la vista inicial.
  useEffect(() => {
    const start = DIR.clone().applyAxisAngle(new Vector3(0, 1, 0), 0.45);
    camera.position.copy(homePosition(homeRef.current, start));
    camera.zoom = fitRef.current * 0.82;
    camera.updateProjectionMatrix();
    go(homeRef.current, fitRef.current, 1.6, DIR);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al montar
  }, []);

  // Al cambiar el tamaño se re-encaja (si no hay un objeto enfocado).
  useEffect(() => {
    fitRef.current = fit;
    homeRef.current = home;
    if (tween.current && tween.current.t < 1) return;
    const focused = hotspots.find((x) => x.id === useUi.getState().activeHotspot);
    if (focused) {
      // Con un objeto enfocado solo se ajusta el acercamiento al nuevo tamaño.
      camera.zoom = fit * focused.view.zoom;
      camera.updateProjectionMatrix();
      invalidate();
      return;
    }
    camera.zoom = fit;
    camera.updateProjectionMatrix();
    const c = controls.current;
    if (c) {
      const dir = camera.position.clone().sub(c.target).normalize();
      c.target.copy(home);
      camera.position.copy(homePosition(home, dir));
      c.update();
    }
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `home` se deriva de fit y del tamaño
  }, [fit, camera, invalidate]);

  useEffect(() => {
    const h = hotspots.find((x) => x.id === active);
    if (h) go(new Vector3(...h.view.target), fitRef.current * h.view.zoom, 0.75);
    else go(homeRef.current, fitRef.current, 0.8, DIR);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reacciona al hotspot
  }, [active]);

  useFrame((_, delta) => {
    const tw = tween.current;
    const c = controls.current;
    if (!tw || !c || tw.t >= 1) return;
    tw.t = Math.min(1, tw.t + delta / tw.duration);
    const k = ease(tw.t);
    camera.position.lerpVectors(tw.fromPos, tw.toPos, k);
    c.target.lerpVectors(tw.fromTarget, tw.toTarget, k);
    camera.zoom = tw.fromZoom + (tw.toZoom - tw.fromZoom) * k;
    camera.updateProjectionMatrix();
    c.update();
    invalidate();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={cam.target}
      enablePan={false}
      enableZoom={!mobile}
      enableDamping
      dampingFactor={0.12}
      rotateSpeed={mobile ? 0.5 : 0.6}
      minZoom={fit * 0.85}
      maxZoom={fit * 3.6}
      minAzimuthAngle={cam.minAzimuth}
      maxAzimuthAngle={cam.maxAzimuth}
      minPolarAngle={cam.minPolar}
      maxPolarAngle={cam.maxPolar}
      onStart={() => {
        // El usuario toma el control: se cancela el viaje en curso.
        tween.current = null;
      }}
    />
  );
}

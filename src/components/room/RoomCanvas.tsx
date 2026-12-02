"use client";

import { Suspense, useCallback, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { AgXToneMapping, type Object3D } from "three";
import { camera as cam, hotspots } from "@/data/room";
import { useUi } from "@/store/useUi";
import { RoomModel } from "./RoomModel";
import { CameraRig } from "./CameraRig";
import { TvPlayer, measureScreen, type ScreenRect } from "./TvPlayer";
import { ClockHands, measureClock } from "./Clock";
import { HotspotButton } from "./HotspotButton";

interface Props {
  /** false = la sala salió de la pantalla: se pausa el render. */
  visible: boolean;
  mobile: boolean;
  onReady: () => void;
}

export default function RoomCanvas({ visible, mobile, onReady }: Props) {
  const musicOn = useUi((s) => s.music.status !== "idle" && s.music.host === "tv");
  const active = useUi((s) => s.activeHotspot);
  const chairRef = useRef<Object3D | null>(null);
  const [screen, setScreen] = useState<ScreenRect | null>(null);
  const [clock, setClock] = useState<[number, number, number] | null>(null);
  const loaded = useCallback(
    (root: Object3D) => {
      chairRef.current = root.getObjectByName("Chair") ?? null;
      setScreen(measureScreen(root));
      setClock(measureClock(root));
      // Dos frames para que el primer render quede listo antes de mostrar el canvas.
      requestAnimationFrame(() => requestAnimationFrame(onReady));
    },
    [onReady],
  );

  return (
    <Canvas
      className="room-canvas"
      frameloop={visible ? "demand" : "never"}
      dpr={[1, 1.5]}
      orthographic
      camera={{
        near: 0.1,
        far: 100,
        zoom: 100,
        position: [cam.target[0] - 8, cam.target[1] + 8, cam.target[2] + 8],
      }}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = AgXToneMapping;
        gl.toneMappingExposure = 1;
      }}
    >
      <Suspense fallback={null}>
        <RoomModel onLoaded={loaded} screenOn={musicOn} />
        {screen && <TvPlayer on={musicOn} screen={screen} occluders={[chairRef]} />}
        {clock && <ClockHands position={clock} />}
        {/* Con la cámara acercada a un punto, las etiquetas de los demás quedarían flotando sobre el título. */}
        {!active &&
          hotspots.map((h) => (
            <Html key={h.id} position={h.position} center zIndexRange={[30, 20]}>
              <HotspotButton hotspot={h} />
            </Html>
          ))}
      </Suspense>
      <CameraRig mobile={mobile} />
    </Canvas>
  );
}

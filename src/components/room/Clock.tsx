"use client";

import { useEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import {
  Box3,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  Vector3,
  type Group,
  type Mesh,
  type Object3D,
} from "three";
import { zoned } from "@/lib/schedule";
import { TIME_ZONE } from "@/data/business";

/** Centro de la esfera del reloj (objeto Clock del GLB; la esfera mira hacia −X). */
export function measureClock(root: Object3D): [number, number, number] | null {
  const clock = root.getObjectByName("Clock");
  if (!clock) return null;
  const box = new Box3().setFromObject(clock);
  const c = box.getCenter(new Vector3());
  // El frente del bisel es box.min.x; la esfera queda 8 mm más atrás.
  return [box.min.x + 0.008, c.y, c.z];
}

/** Aguja con punta de pica (estilo vintage del reloj real), en el plano XY apuntando a +Y. */
function handShape(length: number, width: number, tail: number) {
  const s = new Shape();
  const w = width / 2;
  s.moveTo(-w * 0.6, -tail);
  s.lineTo(w * 0.6, -tail);
  s.lineTo(w * 0.45, length * 0.62);
  s.quadraticCurveTo(w * 2.2, length * 0.72, 0, length);
  s.quadraticCurveTo(-w * 2.2, length * 0.72, -w * 0.45, length * 0.62);
  s.closePath();
  return new ExtrudeGeometry(s, { depth: 0.0012, bevelEnabled: false });
}

function secondShape(length: number) {
  const s = new Shape();
  s.moveTo(-0.0009, -0.028);
  s.lineTo(0.0009, -0.028);
  s.lineTo(0.0005, length);
  s.lineTo(-0.0005, length);
  s.closePath();
  return new ExtrudeGeometry(s, { depth: 0.0008, bevelEnabled: false });
}

/**
 * Agujas doradas en 3D sobre la esfera y un vidrio con reflejo. Marcan la hora real de Cartagena
 * y avanzan cada segundo (la escena se redibuja solo mientras la sala está en pantalla).
 */
export function ClockHands({ position }: { position: [number, number, number] }) {
  const invalidate = useThree((s) => s.invalidate);
  const hour = useRef<Mesh>(null);
  const minute = useRef<Mesh>(null);
  const second = useRef<Group>(null);
  const geo = useMemo(
    () => ({
      hour: handShape(0.072, 0.009, 0.012),
      minute: handShape(0.112, 0.007, 0.016),
      second: secondShape(0.122),
      cap: new CylinderGeometry(0.0065, 0.0065, 0.004, 20),
      counter: new CircleGeometry(0.0045, 16),
      glass: new CircleGeometry(0.149, 64),
    }),
    [],
  );

  useEffect(() => {
    const tick = () => {
      const z = zoned(new Date(), TIME_ZONE);
      const s = z.getSeconds();
      const m = z.getMinutes() + s / 60;
      const h = (z.getHours() % 12) + m / 60;
      if (hour.current) hour.current.rotation.z = -(h / 12) * Math.PI * 2;
      if (minute.current) minute.current.rotation.z = -(m / 60) * Math.PI * 2;
      if (second.current) second.current.rotation.z = -(s / 60) * Math.PI * 2;
      invalidate();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [invalidate]);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
    },
    [geo],
  );

  return (
    // Plano local XY = esfera; +Z local mira hacia −X del mundo (hacia la sala).
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      <mesh ref={hour} geometry={geo.hour} position={[0, 0, 0.002]}>
        <meshStandardMaterial color="#d6aa52" metalness={1} roughness={0.28} />
      </mesh>
      <mesh ref={minute} geometry={geo.minute} position={[0, 0, 0.0036]}>
        <meshStandardMaterial color="#d6aa52" metalness={1} roughness={0.28} />
      </mesh>
      <group ref={second} position={[0, 0, 0.0052]}>
        <mesh geometry={geo.second}>
          <meshStandardMaterial color="#e9d39a" metalness={1} roughness={0.25} />
        </mesh>
        <mesh geometry={geo.counter} position={[0, -0.024, 0.0009]}>
          <meshStandardMaterial color="#e9d39a" metalness={1} roughness={0.25} />
        </mesh>
      </group>
      <mesh geometry={geo.cap} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.0055]}>
        <meshStandardMaterial color="#c99b45" metalness={1} roughness={0.3} />
      </mesh>
      {/* Vidrio: casi invisible, solo el brillo del reflejo. */}
      <mesh geometry={geo.glass} position={[0, 0, 0.0095]} renderOrder={2}>
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={0.07}
          metalness={0}
          roughness={0.04}
          envMapIntensity={2.2}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

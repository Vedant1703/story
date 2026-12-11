"use client";

// Placeholder car (T2.9): a box body and cabin, four wheels and exhaust puffs, driven by the pure
// motion model in src/lib/carMotion.ts. The modelled car (T2.10) swaps in behind the same pose.
// Per-frame: one getState() read, transforms written in place, no allocations, no React renders.
import { route as routeContent } from "#content";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  CylinderGeometry,
  type Group,
  IcosahedronGeometry,
  type InstancedMesh,
  Matrix4,
  Object3D,
  Vector3,
} from "three";
import { createCarMotion, WHEEL_RADIUS } from "@/src/lib/carMotion";
import { createRoute } from "@/src/lib/route";
import { useDriveStore } from "@/src/store/drive";
import { useTier } from "@/src/store/ui";
import { createMaterial } from "./materials";

export const road = createRoute(routeContent.points.map((p) => p.at));
/** The car's motion and pose, shared with the camera rig (which runs after the car each frame). */
export const carMotion = createCarMotion(road);

/** The road ribbon is flat on the centre line; lift the car a hair to avoid z-fighting. */
const ROAD_TOP = 0.02;
const WHEELS: readonly [number, number][] = [
  [-1.05, 1.35],
  [1.05, 1.35],
  [-1.05, -1.35],
  [1.05, -1.35],
];

const PUFFS = 14;
const PUFF_LIFE = 1.4; // s
const PUFF_EVERY = 0.12; // s
const EXHAUST_AT = new Vector3(-0.55, 0.35, -2.2); // car space: rear left

const scratch = {
  ahead: new Vector3(),
  matrix: new Matrix4(),
  dummy: new Object3D(),
  at: new Vector3(),
};

export function Car() {
  const car = useRef<Group>(null);
  const body = useRef<Group>(null);
  const wheels = useRef<(Group | null)[]>([]);
  const tier = useTier();

  const res = useMemo(
    () => ({
      body: new BoxGeometry(2, 0.9, 4.2),
      cabin: new BoxGeometry(1.7, 0.75, 2),
      wheel: new CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.3, 14).rotateZ(Math.PI / 2),
      puff: new IcosahedronGeometry(0.18, 0),
      paint: createMaterial("car"),
      trim: createMaterial("carTrim"),
      tyre: createMaterial("wheel"),
      smoke: createMaterial("exhaust"),
    }),
    [],
  );
  useEffect(() => () => Object.values(res).forEach((r) => r.dispose()), [res]);

  // Exhaust: a ring buffer of puffs in world space, born at the tailpipe, rising and fading out.
  const puffs = useRef<InstancedMesh>(null);
  const puffState = useRef({
    born: new Float64Array(PUFFS).fill(-1e9),
    pos: new Float32Array(PUFFS * 3),
    drift: new Float32Array(PUFFS * 3),
    next: 0,
    last: 0,
  });
  const showExhaust = tier !== "low";

  useFrame(({ clock }, delta) => {
    const group = car.current;
    if (!group) return;
    const time = clock.elapsedTime;
    const { t, velocity } = useDriveStore.getState();
    const pose = carMotion.step(t, velocity, delta, time);

    group.position.copy(pose.position);
    group.position.y += ROAD_TOP;
    scratch.ahead.copy(group.position).add(pose.forward);
    group.lookAt(scratch.ahead);
    if (body.current) {
      body.current.rotation.set(-pose.pitch, 0, pose.roll); // +roll leans right, +pitch lifts the nose
      body.current.position.y = WHEEL_RADIUS + pose.bob;
    }
    for (const w of wheels.current) if (w) w.rotation.x = pose.wheelAngle;

    const mesh = puffs.current;
    if (!mesh) return;
    const s = puffState.current;
    if (time - s.last >= PUFF_EVERY) {
      s.last = time;
      const i = s.next;
      s.next = (s.next + 1) % PUFFS;
      scratch.at.copy(EXHAUST_AT);
      group.localToWorld(scratch.at);
      s.born[i] = time;
      s.pos.set([scratch.at.x, scratch.at.y, scratch.at.z], i * 3);
      // Drift backwards out of the tailpipe, with a little sideways spread per puff.
      const spread = ((i * 7) % 5) / 4 - 0.5;
      s.drift.set(
        [
          -pose.forward.x * 1.6 + pose.forward.z * spread * 0.6,
          0.5,
          -pose.forward.z * 1.6 - pose.forward.x * spread * 0.6,
        ],
        i * 3,
      );
    }
    for (let i = 0; i < PUFFS; i++) {
      const age = (time - s.born[i]!) / PUFF_LIFE;
      const alive = age >= 0 && age < 1;
      const size = alive ? Math.sin(age * Math.PI) * (0.5 + age * 0.8) : 0;
      scratch.dummy.position.set(
        s.pos[i * 3]! + s.drift[i * 3]! * age,
        s.pos[i * 3 + 1]! + s.drift[i * 3 + 1]! * age,
        s.pos[i * 3 + 2]! + s.drift[i * 3 + 2]! * age,
      );
      scratch.dummy.scale.setScalar(size);
      scratch.dummy.updateMatrix();
      mesh.setMatrixAt(i, scratch.dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <group ref={car}>
        <group ref={body}>
          <mesh geometry={res.body} material={res.paint} position={[0, 0.45, 0]} />
          <mesh geometry={res.cabin} material={res.trim} position={[0, 1.25, -0.2]} />
        </group>
        {WHEELS.map(([x, z], i) => (
          <group
            key={`${x},${z}`}
            position={[x, WHEEL_RADIUS, z]}
            ref={(el) => {
              wheels.current[i] = el;
            }}
          >
            <mesh geometry={res.wheel} material={res.tyre} />
          </group>
        ))}
      </group>
      {showExhaust && (
        <instancedMesh ref={puffs} args={[res.puff, res.smoke, PUFFS]} frustumCulled={false} />
      )}
    </>
  );
}

"use client";

// Chase camera (placeholder until T2.11): behind and above the car, damped, looking just above
// it. Runs after <Car> each frame (mount order) and reads the car's shared pose.
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Vector3 } from "three";
import { damp } from "@/src/lib/smoothing";
import { carMotion } from "./Car";

const CHASE_BACK = 12;
const CHASE_UP = 6;
const LOOK_UP = 1.2 + 3; // SRS 4.6: car + 1.2 m (the road top is 3 m above the centre line)
const SMOOTH = 0.25;

const v = { target: new Vector3(), look: new Vector3(), lookAt: new Vector3() };

export function CameraRig() {
  const placed = useRef(false);
  useFrame(({ camera }, delta) => {
    const pose = carMotion.pose;
    v.look.copy(pose.position);
    v.look.y += LOOK_UP;
    v.target.copy(v.look).addScaledVector(pose.forward, -CHASE_BACK);
    v.target.y += CHASE_UP;
    if (!placed.current) {
      camera.position.copy(v.target);
      v.lookAt.copy(v.look);
      placed.current = true;
    }
    const k = 1 - Math.exp(-delta / SMOOTH);
    camera.position.lerp(v.target, k);
    v.lookAt.set(
      damp(v.lookAt.x, v.look.x, SMOOTH, delta),
      damp(v.lookAt.y, v.look.y, SMOOTH, delta),
      damp(v.lookAt.z, v.look.z, SMOOTH, delta),
    );
    camera.lookAt(v.lookAt);
  });
  return null;
}

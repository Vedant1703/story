"use client";

// The world for the drive skeleton (milestone M2): flat placeholder ground (terrain is T2.2), the
// road ribbon with lines and parapets (T2.3), the car (T2.9), the camera rig (T2.11) and the
// time-of-day sky and light (T2.4).
//
// Per-frame code reads the drive store with getState() and reuses vectors (CLAUDE.md rules 5, 9).
import { useEffect, useMemo } from "react";
import { PlaneGeometry } from "three";
import { createMaterial } from "./materials";
import { CameraRig } from "./CameraRig";
import { Car } from "./Car";
import { Road } from "./Road";
import { SkyAndLight } from "./Sky";

export function Scene() {
  return (
    <>
      <SkyAndLight />
      <Ground />
      <Road />
      <Car />
      <CameraRig />
    </>
  );
}

function Ground() {
  const { geometry, material } = useMemo(
    () => ({
      geometry: new PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2),
      material: createMaterial("ground"),
    }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh geometry={geometry} material={material} position={[0, -0.5, 0]} />;
}

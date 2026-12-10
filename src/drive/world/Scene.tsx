"use client";

// Placeholder world for the drive skeleton (milestone M2): flat ground, the real road from
// content/route.yaml as a tube, a box car that follows the drive store's t, a simple chase camera,
// and the time-of-day sky and light (T2.4). Terrain (T2.2), the road ribbon (T2.3), the car (T2.9)
// and the camera rig (T2.11) replace the placeholder pieces one by one.
//
// Per-frame code reads the drive store with getState() and reuses vectors (CLAUDE.md rules 5, 9).
import { route as routeContent } from "#content";
import { useEffect, useMemo } from "react";
import { CatmullRomCurve3, PlaneGeometry, TubeGeometry, Vector3 } from "three";
import { createMaterial } from "./materials";
import { CameraRig } from "./CameraRig";
import { Car, road } from "./Car";
import { SkyAndLight } from "./Sky";

const points = routeContent.points.map((p) => p.at);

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

function Road() {
  const { geometry, material } = useMemo(() => {
    const curve = new CatmullRomCurve3(
      points.map(([x, y, z]) => new Vector3(x, y, z)),
      false,
      "centripetal",
    );
    // About one ring per 3 m of road.
    const segments = Math.ceil(road.length / 3);
    return {
      geometry: new TubeGeometry(curve, segments, 3, 6, false),
      material: createMaterial("road"),
    };
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh geometry={geometry} material={material} />;
}

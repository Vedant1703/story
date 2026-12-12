"use client";

// Connects the pure camera rig (src/lib/cameraRig.ts) to the scene (T2.11): chase with hairpin
// swing, blending into each stop's framing from content/stops.yaml by the stop weight. Runs after
// <Car> each frame (mount order) and reads the car's shared pose. No React renders per frame.
import { stops } from "#content";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { PerspectiveCamera } from "three";
import { createCameraRig, type Framing } from "@/src/lib/cameraRig";
import { useDriveStore } from "@/src/store/drive";
import { carMotion } from "./Car";
import { terrainHeight } from "./Terrain";

/** The road ribbon is flat on the centre line; the car sits a hair above it. */
const ROAD_TOP = 0.02;
/** A frame-to-frame move bigger than this is a cut (not a drive): skip the smoothing. */
const CUT_DISTANCE = 200;

const framings = new Map<string, Framing>(stops.map((s) => [s.id, s.camera]));
const rig = createCameraRig();
const car = {
  position: carMotion.pose.position.clone(),
  forward: carMotion.pose.forward,
  curvature: 0,
};

export function CameraRig() {
  const reducedMotion = useRef(false);
  useEffect(() => {
    reducedMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rig.reset(); // a new canvas starts with a cut
  }, []);

  useFrame(({ camera, size }, delta) => {
    const pose = carMotion.pose;
    if (car.position.distanceTo(pose.position) > CUT_DISTANCE) rig.reset();
    car.position.copy(pose.position);
    car.position.y += ROAD_TOP;
    car.curvature = pose.curvature;

    const { activeStop, stopWeight } = useDriveStore.getState();
    const framing = activeStop ? (framings.get(activeStop) ?? null) : null;
    const aspect = size.width / Math.max(1, size.height);
    const shot = rig.step(
      car,
      framing,
      stopWeight,
      aspect,
      delta,
      reducedMotion.current,
      terrainHeight.at ?? undefined,
    );

    camera.position.copy(shot.position);
    camera.lookAt(shot.lookAt);
    const lens = camera as PerspectiveCamera;
    if (lens.isPerspectiveCamera && Math.abs(lens.fov - shot.fov) > 0.01) {
      lens.fov = shot.fov;
      lens.updateProjectionMatrix();
    }
  });
  return null;
}

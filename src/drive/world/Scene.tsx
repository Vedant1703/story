"use client";

// The world for the drive skeleton (milestone M2): the carved terrain (T2.2), the road ribbon
// with lines and parapets (T2.3), the car (T2.9), the camera rig (T2.11) and the time-of-day sky
// and light (T2.4).
//
// Per-frame code reads the drive store with getState() and reuses vectors (CLAUDE.md rules 5, 9).
import { CameraRig } from "./CameraRig";
import { Car } from "./Car";
import { Road } from "./Road";
import { SkyAndLight } from "./Sky";
import { Terrain } from "./Terrain";

export function Scene() {
  return (
    <>
      <SkyAndLight />
      <Terrain />
      <Road />
      <Car />
      <CameraRig />
    </>
  );
}

"use client";

// Placeholder world for the drive skeleton (T2.1, milestone M2): flat ground, the real road from
// content/route.yaml as a tube, a box car that follows the drive store's t, and a simple chase
// camera. Terrain (T2.2), the road ribbon (T2.3), sky (T2.4), the car (T2.9) and the camera rig
// (T2.11) replace these pieces one by one.
//
// Per-frame code reads the drive store with getState() and reuses vectors (CLAUDE.md rules 5, 9).
import { route as routeContent } from "#content";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  Fog,
  type Group,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { SCENE_PALETTES } from "@/src/lib/designTokens";
import { createRoute } from "@/src/lib/route";
import { damp } from "@/src/lib/smoothing";
import { useDriveStore } from "@/src/store/drive";
import { createMaterial } from "./materials";

const points = routeContent.points.map((p) => p.at);
const road = createRoute(points);

/** Chase camera: metres behind and above the car, and how quickly it follows (s). */
const CHASE_BACK = 16;
const CHASE_UP = 7;
const CHASE_SMOOTH = 0.25;

export function Scene() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { scene } = get();
    const sky = new Color(SCENE_PALETTES.noon.skyHorizon);
    scene.background = sky;
    scene.fog = new Fog(sky, 300, 1800);
    return () => {
      scene.background = null;
      scene.fog = null;
    };
  }, [get]);

  return (
    <>
      <hemisphereLight args={[SCENE_PALETTES.noon.skyTop, SCENE_PALETTES.noon.land[0], 1.2]} />
      <directionalLight position={[200, 400, 300]} intensity={1.6} />
      <Ground />
      <Road />
      <Car />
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

// Scratch vectors, reused every frame (no allocations in useFrame). There is one car.
const v = {
  pos: new Vector3(),
  tangent: new Vector3(),
  ahead: new Vector3(),
  camTarget: new Vector3(),
  lookAt: new Vector3(),
};

function Car() {
  const car = useRef<Group>(null);
  const { body, cabin, paint, trim } = useMemo(
    () => ({
      body: new BoxGeometry(2, 1, 4.2),
      cabin: new BoxGeometry(1.7, 0.8, 2),
      paint: createMaterial("car"),
      trim: createMaterial("carTrim"),
    }),
    [],
  );
  useEffect(
    () => () => {
      body.dispose();
      cabin.dispose();
      paint.dispose();
      trim.dispose();
    },
    [body, cabin, paint, trim],
  );

  const placed = useRef(false);

  useFrame(({ camera }, delta) => {
    const group = car.current;
    if (!group) return;
    const { t } = useDriveStore.getState();
    road.pointAt(t, v.pos);
    road.tangentAt(t, v.tangent);
    group.position.set(v.pos.x, v.pos.y + 3.5, v.pos.z); // sits on top of the 3 m road tube
    v.ahead.copy(group.position).add(v.tangent);
    group.lookAt(v.ahead);

    // Chase camera: behind and above, damped (frame-rate independent).
    v.camTarget.copy(group.position).addScaledVector(v.tangent, -CHASE_BACK);
    v.camTarget.y += CHASE_UP;
    if (!placed.current) {
      camera.position.copy(v.camTarget);
      v.lookAt.copy(group.position);
      placed.current = true;
    }
    const k = 1 - Math.exp(-delta / CHASE_SMOOTH);
    camera.position.lerp(v.camTarget, k);
    v.lookAt.x = damp(v.lookAt.x, group.position.x, CHASE_SMOOTH, delta);
    v.lookAt.y = damp(v.lookAt.y, group.position.y, CHASE_SMOOTH, delta);
    v.lookAt.z = damp(v.lookAt.z, group.position.z, CHASE_SMOOTH, delta);
    camera.lookAt(v.lookAt);
  });

  return (
    <group ref={car}>
      <mesh geometry={body} material={paint} position={[0, 0.5, 0]} />
      <mesh geometry={cabin} material={trim} position={[0, 1.4, -0.2]} />
    </group>
  );
}

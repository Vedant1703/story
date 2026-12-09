"use client";

// Sky, sun, light and fog that follow the road position t (FR-D5, SRS 4.7, T2.4). One useFrame
// samples the time-of-day curve and writes uniforms and light colours in place: no allocations,
// no React renders. The sky is a shader on an inverted sphere that rides with the camera.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BackSide,
  Color,
  type DirectionalLight,
  FogExp2,
  type HemisphereLight,
  type Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { useDriveStore } from "@/src/store/drive";
import { timeOfDay } from "./lighting";

const SKY_RADIUS = 3000;
const SUN_DISTANCE = 600;
const DEG = Math.PI / 180;

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = clip.xyww; // on the far plane, behind everything
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uStars;
  varying vec3 vDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  void main() {
    vec3 dir = normalize(vDir);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 col = mix(uHorizon, uTop, pow(h, 0.6));
    float d = max(dot(dir, uSunDir), 0.0);
    col += uSunColor * (smoothstep(0.9993, 0.9997, d) * 1.5 + pow(d, 48.0) * 0.3);
    float star = step(0.9986, hash(floor(dir * 420.0))) * uStars * smoothstep(0.04, 0.3, h);
    col += vec3(star);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function SkyAndLight() {
  const sky = useRef<Mesh>(null);
  const hemi = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const get = useThree((s) => s.get);

  const { geometry, material } = useMemo(
    () => ({
      geometry: new SphereGeometry(SKY_RADIUS, 32, 16),
      material: new ShaderMaterial({
        vertexShader,
        fragmentShader,
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new Color() },
          uHorizon: { value: new Color() },
          uSunColor: { value: new Color() },
          uSunDir: { value: new Vector3(0, 1, 0) },
          uStars: { value: 0 },
        },
      }),
    }),
    [],
  );

  useEffect(() => {
    const { scene } = get();
    const fog = new FogExp2(0xffffff, 0.001);
    scene.fog = fog;
    return () => {
      scene.fog = null;
      geometry.dispose();
      material.dispose();
    };
  }, [get, geometry, material]);

  useFrame(({ camera, scene }) => {
    const mesh = sky.current;
    if (!mesh) return;
    const L = timeOfDay.sample(useDriveStore.getState().t);
    const u = (mesh.material as ShaderMaterial).uniforms;
    (u.uTop!.value as Color).setRGB(...L.skyTop);
    (u.uHorizon!.value as Color).setRGB(...L.skyHorizon);
    (u.uSunColor!.value as Color).setRGB(...L.sunColor);
    u.uStars!.value = L.stars;
    const elevation = L.sunElevation * DEG;
    const azimuth = L.sunAzimuth * DEG;
    const dir = u.uSunDir!.value as Vector3;
    dir.set(
      Math.sin(azimuth) * Math.cos(elevation),
      Math.sin(elevation),
      -Math.cos(azimuth) * Math.cos(elevation),
    );

    mesh.position.copy(camera.position);
    if (scene.fog instanceof FogExp2) {
      scene.fog.color.setRGB(...L.fog);
      scene.fog.density = L.fogDensity;
    }
    if (hemi.current) {
      hemi.current.color.setRGB(...L.hemiSky);
      hemi.current.groundColor.setRGB(...L.hemiGround);
      hemi.current.intensity = L.hemiIntensity;
    }
    if (sun.current) {
      sun.current.color.setRGB(...L.sunColor);
      sun.current.intensity = L.sunIntensity;
      // The sun's light follows the camera, so shadows (High tier, later) stay near the car.
      sun.current.position.copy(camera.position).addScaledVector(dir, SUN_DISTANCE);
      sun.current.target.position.copy(camera.position);
      sun.current.target.updateMatrixWorld();
    }
  });

  return (
    <>
      <mesh
        ref={sky}
        geometry={geometry}
        material={material}
        frustumCulled={false}
        renderOrder={-1}
      />
      <hemisphereLight ref={hemi} />
      <directionalLight ref={sun} />
    </>
  );
}

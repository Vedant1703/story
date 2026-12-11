"use client";

// The road (T2.3): the ribbon from src/lib/roadRibbon.ts with the line-painted asphalt material,
// and whitewashed parapet blocks (one InstancedMesh) on the outside of every hairpin.
import { useEffect, useMemo } from "react";
import { BoxGeometry, BufferAttribute, BufferGeometry, type InstancedMesh, Object3D } from "three";
import { buildRoadMesh, parapetBlocks, sampleRoad } from "@/src/lib/roadRibbon";
import { road } from "./Car";
import { createMaterial } from "./materials";

const PARAPET = { length: 1.3, height: 0.55, thickness: 0.45 };

export function Road() {
  const res = useMemo(() => {
    const samples = sampleRoad(road);
    const mesh = buildRoadMesh(samples);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(mesh.positions, 3));
    geometry.setAttribute("normal", new BufferAttribute(mesh.normals, 3));
    geometry.setAttribute("roadUv", new BufferAttribute(mesh.uvs, 2));
    geometry.setIndex(new BufferAttribute(mesh.indices, 1));
    geometry.computeBoundingSphere();
    return {
      geometry,
      material: createMaterial("road"),
      blocks: parapetBlocks(samples),
      block: new BoxGeometry(PARAPET.length, PARAPET.height, PARAPET.thickness).translate(
        0,
        PARAPET.height / 2,
        0,
      ),
      stone: createMaterial("parapet"),
    };
  }, []);
  useEffect(
    () => () => {
      res.geometry.dispose();
      res.material.dispose();
      res.block.dispose();
      res.stone.dispose();
    },
    [res],
  );

  return (
    <>
      <mesh geometry={res.geometry} material={res.material} />
      <instancedMesh
        args={[res.block, res.stone, res.blocks.length]}
        ref={(mesh: InstancedMesh | null) => {
          if (!mesh) return;
          const dummy = new Object3D();
          res.blocks.forEach((b, i) => {
            dummy.position.set(b.x, b.y, b.z);
            dummy.rotation.set(0, b.yaw, 0);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
          });
          mesh.instanceMatrix.needsUpdate = true;
          mesh.computeBoundingSphere();
        }}
      />
    </>
  );
}

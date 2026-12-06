import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ThreeEvent } from '@react-three/fiber';

interface ImportedModelProps {
  url: string;
  selectedMeshName: string | null;
  hoveredMeshName: string | null;
  onSelectMesh: (meshName: string, worldCenter: [number, number, number]) => void;
  onHoverMesh: (meshName: string | null) => void;
  onLoaded: (meshNames: string[]) => void;
  onError: (message: string) => void;
}

export const ImportedModel: React.FC<ImportedModelProps> = ({
  url,
  selectedMeshName,
  hoveredMeshName,
  onSelectMesh,
  onHoverMesh,
  onLoaded,
  onError,
}) => {
  const [sceneGroup, setSceneGroup] = useState<THREE.Group | null>(null);
  const originalEmissivesRef = useRef<Map<string, { color: THREE.Color; intensity: number }>>(
    new Map(),
  );

  useEffect(() => {
    let disposed = false;
    const loader = new GLTFLoader();

    loader.load(
      url,
      (gltf) => {
        if (disposed) return;

        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        // Auto-center and scale neatly to fit BoneSight studio viewport (~4.0 units max span)
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const targetSize = 4.0;
        const scale = targetSize / maxDim;

        const wrapper = new THREE.Group();
        wrapper.name = 'Imported-GLB-Wrapper';
        root.position.sub(center);
        wrapper.add(root);
        wrapper.scale.setScalar(scale);

        const meshNames: string[] = [];
        const emissiveMap = new Map<string, { color: THREE.Color; intensity: number }>();
        let unnamedIdx = 1;

        wrapper.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            if (!obj.name || obj.name.trim() === '') {
              obj.name = `Bone_Mesh_${unnamedIdx++}`;
            }
            meshNames.push(obj.name);
            obj.castShadow = true;
            obj.receiveShadow = true;

            // Clone material per mesh so highlighting one mesh never tints sibling meshes
            if (Array.isArray(obj.material)) {
              obj.material = obj.material.map((m) => m.clone());
            } else if (obj.material) {
              obj.material = obj.material.clone();
            }

            const firstMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
            if (firstMat && 'emissive' in firstMat) {
              const std = firstMat as THREE.MeshStandardMaterial;
              emissiveMap.set(obj.name, {
                color: std.emissive.clone(),
                intensity: std.emissiveIntensity ?? 0,
              });
            }
          }
        });

        originalEmissivesRef.current = emissiveMap;
        setSceneGroup(wrapper);
        onLoaded(meshNames);
      },
      undefined,
      (err) => {
        if (disposed) return;
        console.error('GLTF load error:', err);
        onError('模型解析失败，请确认上传的是有效的 .glb 或 .gltf 文件。');
      },
    );

    return () => {
      disposed = true;
    };
  }, [url, onLoaded, onError]);

  // Apply emissive highlight to selected or hovered mesh
  useEffect(() => {
    if (!sceneGroup) return;
    sceneGroup.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const orig = originalEmissivesRef.current.get(obj.name);
      const isSelected = selectedMeshName === obj.name;
      const isHovered = hoveredMeshName === obj.name;

      for (const m of mats) {
        if (!m || !('emissive' in m)) continue;
        const std = m as THREE.MeshStandardMaterial;
        if (isSelected) {
          std.emissive.set('#0ea5e9');
          std.emissiveIntensity = 0.45;
        } else if (isHovered) {
          std.emissive.set('#38bdf8');
          std.emissiveIntensity = 0.22;
        } else if (orig) {
          std.emissive.copy(orig.color);
          std.emissiveIntensity = orig.intensity;
        } else {
          std.emissive.set('#000000');
          std.emissiveIntensity = 0;
        }
      }
    });
  }, [sceneGroup, selectedMeshName, hoveredMeshName]);

  if (!sceneGroup) return null;

  return (
    <primitive
      object={sceneGroup}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (e.object instanceof THREE.Mesh) {
          const box = new THREE.Box3().setFromObject(e.object);
          const center = new THREE.Vector3();
          box.getCenter(center);
          onSelectMesh(e.object.name, [center.x, center.y, center.z]);
        }
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (e.object instanceof THREE.Mesh) {
          document.body.style.cursor = 'pointer';
          onHoverMesh(e.object.name);
        }
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        document.body.style.cursor = 'auto';
        onHoverMesh(null);
      }}
    />
  );
};

import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import modelAnchors from '../data/modelAnchors.json';
import type { LayerSettings, SceneTheme } from '../types/anatomy';
import { getProceduralAnatomyTextures } from '../utils/proceduralTextures';

const MODEL_URL = '/models/bonesight-anatomy.glb';

// Preload immediately on module evaluation for instant first paint
useGLTF.preload(MODEL_URL);

export const SPINE_CHAIN = [
  { id: 'L5', discId: 'disc-L5-S1', maxFlexRad: 0.175 },
  { id: 'L4', discId: 'disc-L4-L5', maxFlexRad: 0.16 },
  { id: 'L3', discId: 'disc-L3-L4', maxFlexRad: 0.135 },
  { id: 'L2', discId: 'disc-L2-L3', maxFlexRad: 0.11 },
  { id: 'L1', discId: 'disc-L1-L2', maxFlexRad: 0.085 },
  { id: 'T12', discId: 'disc-T12-L1', maxFlexRad: 0.05 },
  { id: 'T11', discId: 'disc-T11-T12', maxFlexRad: 0.03 },
] as const;

type AnchorEntry = { center: number[]; min: number[]; max: number[] };
const ANCHORS = modelAnchors.anchors as Record<string, AnchorEntry>;
const PIVOTS = modelAnchors.kinematicPivots as Record<
  string,
  { discId: string; pivot: number[]; discCenter: number[]; vertebraCenter: number[] }
>;

/**
 * Applies the exact nested sagittal flexion chain to any neutral-pose 3D point
 * belonging to a vertebra or disc so labels, hotspots, and camera focus track
 * the real CT-scanned spine with sub-millimeter precision.
 */
export function transformPointBySpineFlexion(
  structureId: string,
  neutralPoint: [number, number, number],
  flexion: number,
): [number, number, number] {
  if (flexion <= 0.0001) return neutralPoint;

  const vertIdx = SPINE_CHAIN.findIndex((s) => s.id === structureId);
  const discIdx = SPINE_CHAIN.findIndex((s) => s.discId === structureId);
  if (vertIdx === -1 && discIdx === -1) return neutralPoint;

  const pt = new THREE.Vector3(...neutralPoint);
  const xAxis = new THREE.Vector3(1, 0, 0);

  // Apply rotations from innermost (topmost active joint) down to base L5-S1
  if (discIdx !== -1) {
    // Disc hinges by half its own joint's flexion, plus full flexion of all lower joints
    for (let i = discIdx; i >= 0; i--) {
      const seg = SPINE_CHAIN[i];
      const p = new THREE.Vector3(...PIVOTS[seg.id].pivot);
      const angle = seg.maxFlexRad * flexion * (i === discIdx ? 0.5 : 1.0);
      pt.sub(p).applyAxisAngle(xAxis, angle).add(p);
    }
  } else if (vertIdx !== -1) {
    for (let i = vertIdx; i >= 0; i--) {
      const seg = SPINE_CHAIN[i];
      const p = new THREE.Vector3(...PIVOTS[seg.id].pivot);
      const angle = seg.maxFlexRad * flexion;
      pt.sub(p).applyAxisAngle(xAxis, angle).add(p);
    }
  }

  return [pt.x, pt.y, pt.z];
}

interface TextbookSkeletonProps {
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  flexion: number;
  layers: LayerSettings;
  theme: SceneTheme;
}

export const TextbookSkeleton: React.FC<TextbookSkeletonProps> = ({
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  flexion,
  layers,
  theme,
}) => {
  const gltf = useGLTF(MODEL_URL);
  const [textures] = useState(() => getProceduralAnatomyTextures());

  // Extract geometry map by exact anatomical node name (guarantee smooth vertex normals)
  const geoms = useMemo(() => {
    const map: Record<string, THREE.BufferGeometry> = {};
    gltf.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.name) {
        if (!obj.geometry.getAttribute('normal')) {
          obj.geometry.computeVertexNormals();
        }
        map[obj.name] = obj.geometry;
      }
    });
    return map;
  }, [gltf.scene]);

  const handleClick = (id: string) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(id);
  };

  const handlePointerOver = (id: string) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHover(id);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHover(null);
  };

  // Museum-grade cortical bone physical material (multiplies baked AO & curvature vertex colors!)
  const getBoneMatProps = (
    id: string,
    opts?: { translucent?: boolean; slightWarmth?: string },
  ) => {
    const isSelected = selectedId === id;
    const isHovered = hoveredId === id;
    const translucent = opts?.translucent ?? false;

    const baseColor = isSelected
      ? '#fff9eb'
      : isHovered
        ? '#fffcf4'
        : (opts?.slightWarmth ?? '#fbf7ef');

    const emissive = isSelected
      ? '#0ea5e9'
      : isHovered
        ? '#38bdf8'
        : '#000000';

    const emissiveIntensity = isSelected
      ? theme === 'dark'
        ? 0.44
        : 0.3
      : isHovered
        ? theme === 'dark'
          ? 0.18
          : 0.11
        : 0;

    return {
      color: baseColor,
      vertexColors: true,
      bumpMap: textures.boneBumpMap,
      bumpScale: 0.0045,
      roughness: translucent ? 0.28 : 0.62,
      metalness: 0.02,
      clearcoat: translucent ? 0.35 : 0.08,
      clearcoatRoughness: translucent ? 0.25 : 0.65,
      emissive,
      emissiveIntensity,
      transparent: translucent,
      opacity: translucent ? (isSelected ? 0.72 : isHovered ? 0.48 : 0.22) : 1,
      depthWrite: !translucent || isSelected,
    };
  };

  const getDiscStyle = (discId: string) => {
    const isSelected = selectedId === discId;
    const isHovered = hoveredId === discId;
    const isHighStress = discId === 'disc-L4-L5' || discId === 'disc-L5-S1';
    const stress = isHighStress ? Math.pow(flexion, 1.15) : flexion * 0.18;

    const cool = new THREE.Color('#7dd3fc');
    const hot = new THREE.Color('#fb7185');
    const color = cool.clone().lerp(hot, stress);

    const emCool = new THREE.Color(layers.highlightDiscsAndJoints ? '#0284c7' : '#0369a1');
    const emHot = new THREE.Color('#ef4444');
    const emissive = emCool.clone().lerp(emHot, stress);

    let emissiveIntensity = layers.highlightDiscsAndJoints ? 0.32 : 0.08;
    if (isHighStress && flexion > 0.06) {
      emissiveIntensity = Math.max(emissiveIntensity, 0.28 + stress * 0.72);
    }
    if (isSelected) emissiveIntensity = 0.78;
    else if (isHovered) emissiveIntensity = Math.max(emissiveIntensity, 0.48);

    return { color, emissive, emissiveIntensity, stress, isHighStress };
  };

  const getJointMatProps = (id: string) => {
    const isSelected = selectedId === id;
    const isHovered = hoveredId === id;
    const isLeftSI = id === 'si-joint-left';
    const siAlert = isLeftSI && (layers.showPainHotspots || flexion > 0.25) ? 0.38 + flexion * 0.45 : 0;

    const base = new THREE.Color('#5eead4');
    const warm = new THREE.Color('#fb923c');
    const color = base.clone().lerp(warm, isLeftSI ? siAlert * 0.65 : 0);

    const emissive = isSelected
      ? '#0ea5e9'
      : isLeftSI && layers.showPainHotspots
        ? '#f97316'
        : '#06b6d4';

    const emissiveIntensity = isSelected
      ? 0.78
      : isHovered
        ? 0.5
        : layers.highlightDiscsAndJoints
          ? 0.42 + siAlert * 0.3
          : isLeftSI && layers.showPainHotspots
            ? 0.45
            : 0.12;

    return {
      color,
      roughness: 0.28,
      metalness: 0.04,
      emissive,
      emissiveIntensity,
      transparent: true,
      opacity: layers.highlightDiscsAndJoints || isSelected || isHovered ? 0.86 : 0.52,
      side: THREE.DoubleSide,
    };
  };

  // Recursive nested kinematic spine renderer (L5 -> L4 -> L3 -> L2 -> L1 -> T12 -> T11)
  const renderSpineSegment = (index: number, parentPivot: [number, number, number]): React.ReactNode => {
    if (index >= SPINE_CHAIN.length) return null;
    const seg = SPINE_CHAIN[index];
    const isThoracic = seg.id === 'T11' || seg.id === 'T12';
    if (isThoracic && !layers.showThoracicExtension) return null;

    const pivot = PIVOTS[seg.id].pivot as [number, number, number];
    const relPos: [number, number, number] = [
      pivot[0] - parentPivot[0],
      pivot[1] - parentPivot[1],
      pivot[2] - parentPivot[2],
    ];

    const segAngle = seg.maxFlexRad * flexion;
    const halfAngle = segAngle * 0.5;
    const discGeom = geoms[seg.discId];
    const vertGeom = geoms[seg.id];
    const discStyle = getDiscStyle(seg.discId);
    const discAnchor = ANCHORS[seg.discId];

    // Posterior rim stress indicator position relative to this disc's pivot
    const posteriorStressLocal: [number, number, number] = discAnchor
      ? [
          0,
          0,
          discAnchor.min[2] - pivot[2] + 0.03 - flexion * 0.025,
        ]
      : [0, 0, -0.18];

    return (
      <group key={seg.id} position={relPos}>
        {/* Disc rotates by half the segment's flexion */}
        <group rotation={[halfAngle, 0, 0]}>
          {discGeom && (
            <mesh
              name={seg.discId}
              geometry={discGeom}
              position={[-pivot[0], -pivot[1], -pivot[2]]}
              castShadow
              receiveShadow
              onClick={handleClick(seg.discId)}
              onPointerOver={handlePointerOver(seg.discId)}
              onPointerOut={handlePointerOut}
            >
              <meshPhysicalMaterial
                color={discStyle.color}
                vertexColors
                bumpMap={textures.discBumpMap}
                bumpScale={0.005}
                roughness={0.24}
                metalness={0.02}
                transmission={0.14}
                thickness={0.25}
                transparent
                opacity={
                  layers.highlightDiscsAndJoints || selectedId === seg.discId ? 0.86 : 0.72
                }
                emissive={discStyle.emissive}
                emissiveIntensity={discStyle.emissiveIntensity}
              />
            </mesh>
          )}

          {/* Dynamic Posterior Compression Stress Halo on L4-L5 & L5-S1 during Flexion */}
          {discStyle.isHighStress && flexion > 0.08 && (
            <mesh
              position={posteriorStressLocal}
              scale={[0.24 + flexion * 0.05, 0.075 + flexion * 0.02, 0.085 + flexion * 0.045]}
            >
              <sphereGeometry args={[1, 20, 14]} />
              <meshStandardMaterial
                color="#ff4d6d"
                emissive="#ef4444"
                emissiveIntensity={0.7 + flexion * 1.2}
                transparent
                opacity={Math.min(0.76, flexion * 0.85)}
                roughness={0.25}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>

        {/* Vertebra rotates by full segment flexion and carries all superior segments */}
        <group rotation={[segAngle, 0, 0]}>
          {vertGeom && (
            <mesh
              name={seg.id}
              geometry={vertGeom}
              position={[-pivot[0], -pivot[1], -pivot[2]]}
              castShadow
              receiveShadow
              onClick={handleClick(seg.id)}
              onPointerOver={handlePointerOver(seg.id)}
              onPointerOut={handlePointerOut}
            >
              <meshPhysicalMaterial
                {...getBoneMatProps(seg.id, {
                  slightWarmth: isThoracic ? '#f6f2ea' : '#fcf8f0',
                })}
              />
            </mesh>
          )}

          {renderSpineSegment(index + 1, pivot)}
        </group>
      </group>
    );
  };

  const sacrumIds = ['S1', 'S2', 'S3', 'S4', 'S5', 'coccyx'] as const;
  const pelvisIds = [
    'ilium-left',
    'ilium-right',
    'ischium-left',
    'ischium-right',
    'pubis-left',
    'pubis-right',
  ] as const;
  const jointIds = ['si-joint-left', 'si-joint-right', 'pubic-symphysis'] as const;

  return (
    <group name="BoneSight-Textbook-Anatomy">
      {/* 1. Kinematic Lumbar + Lower Thoracic Spine (L5 -> T11) */}
      {renderSpineSegment(0, [0, 0, 0])}

      {/* 2. Seamless Real-CT Sacrum S1–S5 & Coccyx (Each Segment Individually Selectable!) */}
      <group name="Sacrum-S1-S5-Coccyx">
        {sacrumIds.map((id) => {
          const g = geoms[id];
          if (!g) return null;
          return (
            <mesh
              key={id}
              name={id}
              geometry={g}
              castShadow
              receiveShadow
              onClick={handleClick(id)}
              onPointerOver={handlePointerOver(id)}
              onPointerOut={handlePointerOut}
            >
              <meshPhysicalMaterial
                {...getBoneMatProps(id, { slightWarmth: '#f9f3e7' })}
              />
            </mesh>
          );
        })}
      </group>

      {/* 3. Real-CT Pelvic Girdle (Left/Right Ilium, Ischium, Pubis with Translucent Ghost Mode) */}
      <group name="Pelvic-Girdle">
        {pelvisIds.map((id) => {
          const g = geoms[id];
          if (!g) return null;
          return (
            <mesh
              key={id}
              name={id}
              geometry={g}
              castShadow={!layers.pelvisTranslucent}
              receiveShadow
              onClick={handleClick(id)}
              onPointerOver={handlePointerOver(id)}
              onPointerOut={handlePointerOut}
            >
              <meshPhysicalMaterial
                {...getBoneMatProps(id, {
                  translucent: layers.pelvisTranslucent,
                  slightWarmth: '#f7f1e5',
                })}
              />
            </mesh>
          );
        })}
      </group>

      {/* 4. Anatomically Fitted Sacroiliac Joints & Pubic Symphysis */}
      <group name="Pelvic-Joints">
        {jointIds.map((id) => {
          const g = geoms[id];
          if (!g) return null;
          return (
            <mesh
              key={id}
              name={id}
              geometry={g}
              onClick={handleClick(id)}
              onPointerOver={handlePointerOver(id)}
              onPointerOut={handlePointerOut}
            >
              <meshStandardMaterial {...getJointMatProps(id)} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { VERTEBRA_CONFIGS } from '../data/anatomyData';
import type { LayerSettings, SceneTheme } from '../types/anatomy';
import { getProceduralAnatomyTextures } from '../utils/proceduralTextures';
import { buildVertebraGeometry } from './geometry/vertebraGeometry';
import { buildDiscGeometry } from './geometry/discGeometry';
import { buildCoccyxGeometry, buildSacrumSegments } from './geometry/sacrumGeometry';
import {
  buildIliumGeometry,
  buildIschiumGeometry,
  buildPubicSymphysisGeometry,
  buildPubisGeometry,
  buildSIJointGeometry,
} from './geometry/pelvisGeometry';

export interface KinematicPose {
  position: [number, number, number];
  rotationX: number;
}

/**
 * Computes exact forward-kinematic positions & sagittal rotations for L5 -> T11
 * and their underlying intervertebral discs for any flexion value in [0, 1].
 */
export function computeSpineKinematics(flexion: number): {
  vertebrae: Record<string, KinematicPose>;
  discs: Record<string, KinematicPose>;
} {
  const vertebrae: Record<string, KinematicPose> = {};
  const discs: Record<string, KinematicPose> = {};

  // Pivot starts at the top of S1 / center of L5-S1 disc
  const pivot = new THREE.Vector3(0, -0.45, 0.08);
  let cumulativeDeltaRotX = 0;

  // Segmental forward flexion angles (in radians) at 100% flexion (~46° total natural lumbar flexion)
  const maxSegmentFlex: Record<string, number> = {
    L5: 0.19,
    L4: 0.17,
    L3: 0.14,
    L2: 0.11,
    L1: 0.09,
    T12: 0.05,
    T11: 0.03,
  };

  let prevNeutral = new THREE.Vector3(0, -0.45, 0.08);
  let prevCurrent = pivot.clone();

  for (const cfg of VERTEBRA_CONFIGS) {
    const segFlex = (maxSegmentFlex[cfg.id] ?? 0.08) * flexion;

    // Disc sits halfway between previous node and this vertebra
    const neutralPos = new THREE.Vector3(...cfg.position);
    const neutralStep = neutralPos.clone().sub(prevNeutral);

    // Disc rotates by half the segment flexion increment
    const discRotDelta = cumulativeDeltaRotX + segFlex * 0.5;
    const discStep = neutralStep.clone().multiplyScalar(0.5);
    discStep.applyAxisAngle(new THREE.Vector3(1, 0, 0), discRotDelta);
    const discPos = prevCurrent.clone().add(discStep);

    if (cfg.discBelowId) {
      discs[cfg.discBelowId] = {
        position: [discPos.x, discPos.y, discPos.z],
        rotationX: cfg.rotationX + discRotDelta,
      };
    }

    // Vertebra rotates by full cumulative flexion increment
    cumulativeDeltaRotX += segFlex;
    const rotatedStep = neutralStep.clone().applyAxisAngle(
      new THREE.Vector3(1, 0, 0),
      cumulativeDeltaRotX,
    );
    const currentPos = prevCurrent.clone().add(rotatedStep);

    vertebrae[cfg.id] = {
      position: [currentPos.x, currentPos.y, currentPos.z],
      rotationX: cfg.rotationX + cumulativeDeltaRotX,
    };

    prevNeutral = neutralPos;
    prevCurrent = currentPos;
  }

  return { vertebrae, discs };
}

interface ProceduralSkeletonProps {
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  flexion: number;
  layers: LayerSettings;
  theme: SceneTheme;
}

export const ProceduralSkeleton: React.FC<ProceduralSkeletonProps> = ({
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  flexion,
  layers,
  theme,
}) => {
  const [textures] = useState(() => getProceduralAnatomyTextures());

  // Build all anatomical geometries once and dispose on unmount
  const geometries = useMemo(() => {
    const vertebraeGeoms = Object.fromEntries(
      VERTEBRA_CONFIGS.map((cfg) => [cfg.id, buildVertebraGeometry(cfg)]),
    );

    const discGeoms = Object.fromEntries(
      VERTEBRA_CONFIGS.filter((cfg) => cfg.discBelowId).map((cfg) => [
        cfg.discBelowId!,
        buildDiscGeometry({
          width: cfg.bodyWidth * 1.01,
          depth: cfg.bodyDepth * 1.01,
          height: cfg.id === 'L5' ? 0.145 : cfg.isThoracic ? 0.105 : 0.135,
          anteriorWedge: cfg.id === 'L5' ? 0.28 : cfg.id === 'L4' ? 0.16 : cfg.isThoracic ? -0.02 : 0.08,
          isThoracic: cfg.isThoracic,
        }),
      ]),
    );

    const sacrumSegments = buildSacrumSegments();
    const coccyx = buildCoccyxGeometry();

    const iliumLeft = buildIliumGeometry('left');
    const iliumRight = buildIliumGeometry('right');
    const ischiumLeft = buildIschiumGeometry('left');
    const ischiumRight = buildIschiumGeometry('right');
    const pubisLeft = buildPubisGeometry('left');
    const pubisRight = buildPubisGeometry('right');
    const siJointLeft = buildSIJointGeometry('left');
    const siJointRight = buildSIJointGeometry('right');
    const pubicSymphysis = buildPubicSymphysisGeometry();

    return {
      vertebraeGeoms,
      discGeoms,
      sacrumSegments,
      coccyx,
      iliumLeft,
      iliumRight,
      ischiumLeft,
      ischiumRight,
      pubisLeft,
      pubisRight,
      siJointLeft,
      siJointRight,
      pubicSymphysis,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries.vertebraeGeoms).forEach((g) => g.dispose());
      Object.values(geometries.discGeoms).forEach((d) => {
        d.annulus.dispose();
        d.nucleus.dispose();
        d.posteriorStressZone.dispose();
      });
      geometries.sacrumSegments.forEach((s) => {
        s.geometry.dispose();
        s.foraminaGeometry?.dispose();
      });
      geometries.coccyx.dispose();
      geometries.iliumLeft.dispose();
      geometries.iliumRight.dispose();
      geometries.ischiumLeft.dispose();
      geometries.ischiumRight.dispose();
      geometries.pubisLeft.dispose();
      geometries.pubisRight.dispose();
      geometries.siJointLeft.dispose();
      geometries.siJointRight.dispose();
      geometries.pubicSymphysis.dispose();
    };
  }, [geometries]);

  const kinematics = useMemo(() => computeSpineKinematics(flexion), [flexion]);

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

  // Warm ivory bone PBR shading helper
  const getBoneMaterialProps = (
    id: string,
    opts?: {
      variant?: 'lumbar' | 'sacrum' | 'thoracic' | 'pelvis' | 'coccyx';
      translucent?: boolean;
    },
  ) => {
    const isSelected = selectedId === id;
    const isHovered = hoveredId === id;
    const variant = opts?.variant ?? 'lumbar';
    const translucent = opts?.translucent ?? false;

    const baseColors: Record<string, string> = {
      lumbar: '#f5efe2',
      sacrum: '#f0e7d5',
      thoracic: '#ece5d8',
      pelvis: '#ede5d6',
      coccyx: '#ebe2d0',
    };

    const color = isSelected
      ? '#fff5dc'
      : isHovered
        ? '#fff9ec'
        : baseColors[variant];

    const emissive = isSelected
      ? '#0ea5e9'
      : isHovered
        ? '#38bdf8'
        : '#000000';

    const emissiveIntensity = isSelected
      ? theme === 'dark'
        ? 0.42
        : 0.28
      : isHovered
        ? theme === 'dark'
          ? 0.18
          : 0.11
        : 0;

    return {
      color,
      map: textures.boneMap,
      bumpMap: textures.boneBumpMap,
      bumpScale: 0.012,
      roughnessMap: textures.boneRoughnessMap,
      roughness: translucent ? 0.35 : 0.64,
      metalness: 0.03,
      emissive,
      emissiveIntensity,
      transparent: translucent,
      opacity: translucent ? (isSelected ? 0.72 : isHovered ? 0.5 : 0.24) : 1,
      depthWrite: !translucent || isSelected,
    };
  };

  const getDiscColorAndEmissive = (discId: string) => {
    const isSelected = selectedId === discId;
    const isHovered = hoveredId === discId;
    const isHighStressDisc = discId === 'disc-L4-L5' || discId === 'disc-L5-S1';
    const stressFactor = isHighStressDisc ? Math.pow(flexion, 1.15) : flexion * 0.22;

    const coolColor = new THREE.Color('#7dd3fc');
    const warmStressColor = new THREE.Color('#fb7185');
    const finalColor = coolColor.clone().lerp(warmStressColor, stressFactor);

    const emissiveCool = new THREE.Color(layers.highlightDiscsAndJoints ? '#0284c7' : '#0369a1');
    const emissiveHot = new THREE.Color('#f43f5e');
    const finalEmissive = emissiveCool.clone().lerp(emissiveHot, stressFactor);

    let emissiveIntensity = layers.highlightDiscsAndJoints ? 0.34 : 0.08;
    if (isHighStressDisc && flexion > 0.08) {
      emissiveIntensity = Math.max(emissiveIntensity, 0.25 + stressFactor * 0.65);
    }
    if (isSelected) emissiveIntensity = 0.75;
    else if (isHovered) emissiveIntensity = Math.max(emissiveIntensity, 0.48);

    return {
      color: finalColor,
      emissive: finalEmissive,
      emissiveIntensity,
      stressFactor,
      isHighStressDisc,
    };
  };

  const getJointMaterialProps = (id: string) => {
    const isSelected = selectedId === id;
    const isHovered = hoveredId === id;
    const isLeftSI = id === 'si-joint-left';
    const siStress = isLeftSI && (layers.showPainHotspots || flexion > 0.25) ? 0.35 + flexion * 0.45 : 0;

    const baseColor = new THREE.Color('#5eead4');
    const alertColor = new THREE.Color('#fb923c');
    const color = baseColor.clone().lerp(alertColor, isLeftSI ? siStress * 0.65 : 0);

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
          ? 0.42 + siStress * 0.3
          : isLeftSI && layers.showPainHotspots
            ? 0.45
            : 0.1;

    return {
      color,
      roughness: 0.32,
      metalness: 0.05,
      emissive,
      emissiveIntensity,
      transparent: true,
      opacity: layers.highlightDiscsAndJoints || isSelected || isHovered ? 0.88 : 0.62,
    };
  };

  return (
    <group name="BoneSight-Lumbar-Sacral-Pelvis">
      {/* ===================== 1. VERTEBRAE (L5 -> L1 + T12, T11) ===================== */}
      {VERTEBRA_CONFIGS.map((cfg) => {
        if (cfg.isThoracic && !layers.showThoracicExtension) return null;
        const pose = kinematics.vertebrae[cfg.id];
        const discPose = cfg.discBelowId ? kinematics.discs[cfg.discBelowId] : null;
        const discBundle = cfg.discBelowId ? geometries.discGeoms[cfg.discBelowId] : null;
        const discStyle = cfg.discBelowId ? getDiscColorAndEmissive(cfg.discBelowId) : null;

        return (
          <React.Fragment key={cfg.id}>
            {/* Vertebra Mesh */}
            <mesh
              name={cfg.id}
              geometry={geometries.vertebraeGeoms[cfg.id]}
              position={pose.position}
              rotation={[pose.rotationX, 0, 0]}
              castShadow
              receiveShadow
              onClick={handleClick(cfg.id)}
              onPointerOver={handlePointerOver(cfg.id)}
              onPointerOut={handlePointerOut}
            >
              <meshStandardMaterial
                {...getBoneMaterialProps(cfg.id, {
                  variant: cfg.isThoracic ? 'thoracic' : 'lumbar',
                })}
              />
            </mesh>

            {/* Intervertebral Disc below this vertebra */}
            {cfg.discBelowId && discPose && discBundle && discStyle && (
              <group
                name={cfg.discBelowId}
                position={discPose.position}
                rotation={[discPose.rotationX, 0, 0]}
              >
                {/* Annulus Fibrosus (outer translucent ring) */}
                <mesh
                  geometry={discBundle.annulus}
                  scale={[
                    1 + discStyle.stressFactor * 0.03,
                    1 - discStyle.stressFactor * 0.06,
                    1 + discStyle.stressFactor * 0.07,
                  ]}
                  castShadow
                  receiveShadow
                  onClick={handleClick(cfg.discBelowId)}
                  onPointerOver={handlePointerOver(cfg.discBelowId)}
                  onPointerOut={handlePointerOut}
                >
                  <meshPhysicalMaterial
                    color={discStyle.color}
                    map={textures.discMap}
                    bumpMap={textures.discBumpMap}
                    bumpScale={0.008}
                    roughness={0.28}
                    metalness={0.02}
                    transmission={0.18}
                    thickness={0.3}
                    transparent
                    opacity={
                      layers.highlightDiscsAndJoints || selectedId === cfg.discBelowId
                        ? 0.86
                        : 0.72
                    }
                    emissive={discStyle.emissive}
                    emissiveIntensity={discStyle.emissiveIntensity}
                  />
                </mesh>

                {/* Nucleus Pulposus (inner luminous core) */}
                <mesh
                  geometry={discBundle.nucleus}
                  position={[0, 0, -discStyle.stressFactor * 0.045]}
                >
                  <meshStandardMaterial
                    color={discStyle.stressFactor > 0.35 ? '#fda4af' : '#bae6fd'}
                    emissive={discStyle.stressFactor > 0.35 ? '#f43f5e' : '#38bdf8'}
                    emissiveIntensity={0.45 + discStyle.stressFactor * 0.6}
                    transparent
                    opacity={0.78}
                    roughness={0.2}
                  />
                </mesh>

                {/* Posterior Compression / Herniation Stress Zone on L4-L5 & L5-S1 during Flexion */}
                {discStyle.isHighStressDisc && flexion > 0.06 && (
                  <mesh
                    geometry={discBundle.posteriorStressZone}
                    position={[0, 0, -flexion * 0.038]}
                    scale={[1 + flexion * 0.14, 1 + flexion * 0.12, 1 + flexion * 0.45]}
                  >
                    <meshStandardMaterial
                      color="#ff4d6d"
                      emissive="#ef4444"
                      emissiveIntensity={0.6 + flexion * 1.15}
                      transparent
                      opacity={Math.min(0.82, flexion * 0.92)}
                      roughness={0.25}
                    />
                  </mesh>
                )}
              </group>
            )}
          </React.Fragment>
        );
      })}

      {/* ===================== 2. SACRUM S1–S5 (INDIVIDUALLY CLICKABLE) ===================== */}
      <group name="Sacrum-S1-S5">
        {geometries.sacrumSegments.map((seg) => (
          <group key={seg.id}>
            <mesh
              name={seg.id}
              geometry={seg.geometry}
              castShadow
              receiveShadow
              onClick={handleClick(seg.id)}
              onPointerOver={handlePointerOver(seg.id)}
              onPointerOut={handlePointerOut}
            >
              <meshStandardMaterial
                {...getBoneMaterialProps(seg.id, { variant: 'sacrum' })}
              />
            </mesh>
            {/* Subtle anatomical sacral foramina dark shaded apertures */}
            {seg.foraminaGeometry && (
              <mesh geometry={seg.foraminaGeometry} onClick={handleClick(seg.id)}>
                <meshStandardMaterial
                  color={theme === 'dark' ? '#241e18' : '#7a6b58'}
                  roughness={0.92}
                  metalness={0.0}
                />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* ===================== 3. COCCYX (尾骨) ===================== */}
      <mesh
        name="coccyx"
        geometry={geometries.coccyx}
        castShadow
        receiveShadow
        onClick={handleClick('coccyx')}
        onPointerOver={handlePointerOver('coccyx')}
        onPointerOut={handlePointerOut}
      >
        <meshStandardMaterial
          {...getBoneMaterialProps('coccyx', { variant: 'coccyx' })}
        />
      </mesh>

      {/* ===================== 4. PELVIC GIRDLE (左右髂骨/坐骨/耻骨) ===================== */}
      <group name="Pelvis">
        <mesh
          name="ilium-left"
          geometry={geometries.iliumLeft}
          castShadow={!layers.pelvisTranslucent}
          receiveShadow
          onClick={handleClick('ilium-left')}
          onPointerOver={handlePointerOver('ilium-left')}
          onPointerOut={handlePointerOut}
        >
          <meshStandardMaterial
            {...getBoneMaterialProps('ilium-left', {
              variant: 'pelvis',
              translucent: layers.pelvisTranslucent,
            })}
          />
        </mesh>

        <mesh
          name="ilium-right"
          geometry={geometries.iliumRight}
          castShadow={!layers.pelvisTranslucent}
          receiveShadow
          onClick={handleClick('ilium-right')}
          onPointerOver={handlePointerOver('ilium-right')}
          onPointerOut={handlePointerOut}
        >
          <meshStandardMaterial
            {...getBoneMaterialProps('ilium-right', {
              variant: 'pelvis',
              translucent: layers.pelvisTranslucent,
            })}
          />
        </mesh>

        <mesh
          name="ischium-left"
          geometry={geometries.ischiumLeft}
          castShadow={!layers.pelvisTranslucent}
          receiveShadow
          onClick={handleClick('ischium-left')}
          onPointerOver={handlePointerOver('ischium-left')}
          onPointerOut={handlePointerOut}
        >
          <meshStandardMaterial
            {...getBoneMaterialProps('ischium-left', {
              variant: 'pelvis',
              translucent: layers.pelvisTranslucent,
            })}
          />
        </mesh>

        <mesh
          name="ischium-right"
          geometry={geometries.ischiumRight}
          castShadow={!layers.pelvisTranslucent}
          receiveShadow
          onClick={handleClick('ischium-right')}
          onPointerOver={handlePointerOver('ischium-right')}
          onPointerOut={handlePointerOut}
        >
          <meshStandardMaterial
            {...getBoneMaterialProps('ischium-right', {
              variant: 'pelvis',
              translucent: layers.pelvisTranslucent,
            })}
          />
        </mesh>

        <mesh
          name="pubis-left"
          geometry={geometries.pubisLeft}
          castShadow={!layers.pelvisTranslucent}
          receiveShadow
          onClick={handleClick('pubis-left')}
          onPointerOver={handlePointerOver('pubis-left')}
          onPointerOut={handlePointerOut}
        >
          <meshStandardMaterial
            {...getBoneMaterialProps('pubis-left', {
              variant: 'pelvis',
              translucent: layers.pelvisTranslucent,
            })}
          />
        </mesh>

        <mesh
          name="pubis-right"
          geometry={geometries.pubisRight}
          castShadow={!layers.pelvisTranslucent}
          receiveShadow
          onClick={handleClick('pubis-right')}
          onPointerOver={handlePointerOver('pubis-right')}
          onPointerOut={handlePointerOut}
        >
          <meshStandardMaterial
            {...getBoneMaterialProps('pubis-right', {
              variant: 'pelvis',
              translucent: layers.pelvisTranslucent,
            })}
          />
        </mesh>
      </group>

      {/* ===================== 5. SACROILIAC JOINTS & PUBIC SYMPHYSIS ===================== */}
      <group name="Pelvic-Joints">
        <mesh
          name="si-joint-left"
          geometry={geometries.siJointLeft}
          onClick={handleClick('si-joint-left')}
          onPointerOver={handlePointerOver('si-joint-left')}
          onPointerOut={handlePointerOut}
        >
          <meshStandardMaterial {...getJointMaterialProps('si-joint-left')} />
        </mesh>

        <mesh
          name="si-joint-right"
          geometry={geometries.siJointRight}
          onClick={handleClick('si-joint-right')}
          onPointerOver={handlePointerOver('si-joint-right')}
          onPointerOut={handlePointerOut}
        >
          <meshStandardMaterial {...getJointMaterialProps('si-joint-right')} />
        </mesh>

        <mesh
          name="pubic-symphysis"
          geometry={geometries.pubicSymphysis}
          onClick={handleClick('pubic-symphysis')}
          onPointerOver={handlePointerOver('pubic-symphysis')}
          onPointerOut={handlePointerOut}
        >
          <meshStandardMaterial {...getJointMaterialProps('pubic-symphysis')} />
        </mesh>
      </group>
    </group>
  );
};

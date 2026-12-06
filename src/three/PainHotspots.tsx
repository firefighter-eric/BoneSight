import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { PAIN_HOTSPOTS } from '../data/anatomyData';
import { transformPointBySpineFlexion } from './TextbookSkeleton';

interface PainHotspotsProps {
  visible: boolean;
  flexion: number;
  onSelectBone: (boneId: string) => void;
}

const HotspotBeacon: React.FC<{
  position: [number, number, number];
  isPrimary: boolean;
  onClick: () => void;
}> = ({ position, isPrimary, onClick }) => {
  const pulseRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (pulseRef.current) {
      const s = 1 + 0.55 * ((Math.sin(t * 2.8) + 1) * 0.5);
      pulseRef.current.scale.setScalar(s);
      const mat = pulseRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.42 * (1 - (s - 1) / 0.65);
    }
    if (coreRef.current) {
      coreRef.current.scale.setScalar(1 + 0.08 * Math.sin(t * 4.2));
    }
  });

  const color = isPrimary ? '#f97316' : '#f43f5e';

  return (
    <group position={position}>
      {/* Pulsing volumetric outer aura */}
      <mesh ref={pulseRef}>
        <sphereGeometry args={[isPrimary ? 0.145 : 0.115, 24, 18]} />
        <meshBasicMaterial color={color} transparent opacity={0.32} depthWrite={false} />
      </mesh>

      {/* Glowing core hotspot sphere */}
      <mesh
        ref={coreRef}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[isPrimary ? 0.062 : 0.048, 20, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.65}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
};

export const PainHotspots: React.FC<PainHotspotsProps> = ({
  visible,
  flexion,
  onSelectBone,
}) => {
  if (!visible) return null;

  return (
    <group name="Pain-Hotspots">
      {PAIN_HOTSPOTS.map((spot) => {
        const adjustedPos = transformPointBySpineFlexion(
          spot.relatedBoneId,
          spot.position,
          flexion,
        );

        return (
          <HotspotBeacon
            key={spot.id}
            position={adjustedPos}
            isPrimary={spot.severity === 'primary'}
            onClick={() => onSelectBone(spot.relatedBoneId)}
          />
        );
      })}
    </group>
  );
};

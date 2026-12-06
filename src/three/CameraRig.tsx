import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

export interface CameraGoal {
  position: [number, number, number];
  target: [number, number, number];
  nonce: number;
}

interface CameraRigProps {
  goal: CameraGoal | null;
}

export const CameraRig: React.FC<CameraRigProps> = ({ goal }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const animatingRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(3.25, 0.45, 5.55));
  const desiredTargetRef = useRef(new THREE.Vector3(0, 0.08, 0.02));

  useEffect(() => {
    if (!goal) return;
    desiredPosRef.current.set(...goal.position);
    desiredTargetRef.current.set(...goal.target);
    animatingRef.current = true;
  }, [goal]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (animatingRef.current) {
      const alpha = 1 - Math.exp(-6.5 * Math.min(delta, 0.08));
      camera.position.lerp(desiredPosRef.current, alpha);
      controls.target.lerp(desiredTargetRef.current, alpha);
      controls.update();

      const posDist = camera.position.distanceTo(desiredPosRef.current);
      const tgtDist = controls.target.distanceTo(desiredTargetRef.current);
      if (posDist < 0.012 && tgtDist < 0.012) {
        camera.position.copy(desiredPosRef.current);
        controls.target.copy(desiredTargetRef.current);
        controls.update();
        animatingRef.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.82}
      zoomSpeed={0.9}
      panSpeed={0.75}
      minDistance={1.25}
      maxDistance={9.5}
      onStart={() => {
        // Immediately yield to user dragging/zooming
        animatingRef.current = false;
      }}
    />
  );
};

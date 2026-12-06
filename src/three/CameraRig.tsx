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

/**
 * Computes responsive portrait distance multiplier so the entire pelvis + L1–L5
 * fits cleanly inside narrow phone screens and portrait iPads without horizontal clipping.
 */
function getResponsiveDistanceScale(width: number, height: number): number {
  const aspect = width / Math.max(height, 1);
  if (aspect < 0.58) return 1.56; // iPhone portrait: full pelvis + ribs with clean side margin
  if (aspect < 0.78) return 1.28; // iPad portrait / tall mobile
  if (aspect < 1.05) return 1.12; // square / split-view iPad
  if (height < 860 && width < 1280) return 1.12; // iPad landscape (e.g. 1180x820)
  return 1.0; // desktop
}

export const CameraRig: React.FC<CameraRigProps> = ({ goal }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();

  const animatingRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(3.2, 0.35, 5.45));
  const desiredTargetRef = useRef(new THREE.Vector3(0, 0.05, 0.04));
  const initializedAspectRef = useRef(false);

  // Adapt FOV smoothly on resize / orientation change for iPhone & iPad portrait
  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const persp = camera as THREE.PerspectiveCamera;
    if (persp.isPerspectiveCamera) {
      const targetFov = aspect < 0.6 ? 44 : aspect < 0.9 ? 40 : 36;
      if (Math.abs(persp.fov - targetFov) > 0.1) {
        persp.fov = targetFov;
        persp.updateProjectionMatrix();
      }
    }

    // Apply initial portrait framing once on mount so mobile opens perfectly framed
    if (!initializedAspectRef.current) {
      initializedAspectRef.current = true;
      const distScale = getResponsiveDistanceScale(size.width, size.height);
      if (distScale !== 1.0) {
        const baseTarget = new THREE.Vector3(0, 0.02, 0.04);
        const baseOffset = new THREE.Vector3(3.2, 0.3, 5.41).multiplyScalar(distScale);
        camera.position.copy(baseTarget).add(baseOffset);
        desiredPosRef.current.copy(camera.position);
        desiredTargetRef.current.copy(baseTarget);
        if (controlsRef.current) {
          controlsRef.current.target.copy(baseTarget);
          controlsRef.current.update();
        }
      }
    }
  }, [camera, size.width, size.height]);

  useEffect(() => {
    if (!goal) return;
    const distScale = getResponsiveDistanceScale(size.width, size.height);
    const tgt = new THREE.Vector3(...goal.target);
    const rawPos = new THREE.Vector3(...goal.position);
    const offset = rawPos.sub(tgt).multiplyScalar(distScale);

    desiredTargetRef.current.copy(tgt);
    desiredPosRef.current.copy(tgt).add(offset);
    animatingRef.current = true;
  }, [goal, size.width, size.height]);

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
      maxDistance={12.5}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
};

import React, { Suspense } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import type { ImportedModelInfo, LayerSettings, SceneTheme } from '../types/anatomy';
import { TextbookSkeleton } from './TextbookSkeleton';
import { ProceduralSkeleton } from './ProceduralSkeleton';
import { PainHotspots } from './PainHotspots';
import { ImportedModel } from './ImportedModel';
import { CameraRig, type CameraGoal } from './CameraRig';
import { ScreenProjector, type ProjectedMarker } from './ScreenProjector';

interface BoneSceneProps {
  theme: SceneTheme;
  selectedId: string | null;
  hoveredId: string | null;
  onSelectBone: (id: string) => void;
  onHoverBone: (id: string | null) => void;
  onClearSelection: () => void;
  flexion: number;
  layers: LayerSettings;
  cameraGoal: CameraGoal | null;
  importedModel: ImportedModelInfo | null;
  selectedMeshName: string | null;
  hoveredMeshName: string | null;
  onSelectImportedMesh: (meshName: string, center: [number, number, number]) => void;
  onHoverImportedMesh: (meshName: string | null) => void;
  onImportedModelLoaded: (meshNames: string[]) => void;
  onImportedModelError: (err: string) => void;
  onProjectedMarkers: (markers: ProjectedMarker[]) => void;
}

export const BoneScene: React.FC<BoneSceneProps> = ({
  theme,
  selectedId,
  hoveredId,
  onSelectBone,
  onHoverBone,
  onClearSelection,
  flexion,
  layers,
  cameraGoal,
  importedModel,
  selectedMeshName,
  hoveredMeshName,
  onSelectImportedMesh,
  onHoverImportedMesh,
  onImportedModelLoaded,
  onImportedModelError,
  onProjectedMarkers,
}) => {
  const isDark = theme === 'dark';
  const bgColor = isDark ? '#0b1220' : '#edf1f7';

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [3.25, 0.45, 5.55], fov: 36, near: 0.1, far: 100 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: isDark ? 1.08 : 1.04,
      }}
      onPointerMissed={() => onClearSelection()}
      className="h-full w-full touch-none"
    >
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[bgColor, 12.5, 25]} />

      {/* Medical Atlas Studio 3-Point Lighting */}
      <hemisphereLight
        color={isDark ? '#dbeafe' : '#ffffff'}
        groundColor={isDark ? '#1e293b' : '#cbd5e1'}
        intensity={isDark ? 0.48 : 0.76}
      />

      {/* Key Light — warm soft clinical gallery key */}
      <directionalLight
        position={[4.2, 5.8, 5.2]}
        intensity={isDark ? 1.65 : 1.55}
        color="#fff8ee"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.8}
        shadow-camera-bottom={-3.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />

      {/* Fill Light — cool soft fill from opposite anterior-left */}
      <directionalLight
        position={[-4.5, 1.8, 3.2]}
        intensity={isDark ? 0.65 : 0.58}
        color="#d6e8ff"
      />

      {/* Rim / Back Light — crisp anatomical contour edge on spinous processes & crests */}
      <directionalLight
        position={[-1.8, 3.4, -5.2]}
        intensity={isDark ? 1.15 : 0.85}
        color={isDark ? '#7dd3fc' : '#e0f2fe'}
      />

      {/* Procedural Offline Studio HDR Softbox Environment */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={isDark ? 1.8 : 2.1}
          color="#fffaf0"
          position={[4, 5, 4]}
          scale={[6, 6, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={isDark ? 1.1 : 1.2}
          color="#bae6fd"
          position={[-5, 2, -4]}
          scale={5}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isDark ? 0.6 : 0.9}
          color="#e2e8f0"
          position={[0, -4, 2]}
          scale={[8, 4, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      {/* Main 3D Specimen */}
      <Suspense fallback={null}>
        {importedModel ? (
          <ImportedModel
            url={importedModel.url}
            selectedMeshName={selectedMeshName}
            hoveredMeshName={hoveredMeshName}
            onSelectMesh={onSelectImportedMesh}
            onHoverMesh={onHoverImportedMesh}
            onLoaded={onImportedModelLoaded}
            onError={onImportedModelError}
          />
        ) : (
          <Suspense
            fallback={
              <ProceduralSkeleton
                selectedId={selectedId}
                hoveredId={hoveredId}
                onSelect={onSelectBone}
                onHover={onHoverBone}
                flexion={flexion}
                layers={layers}
                theme={theme}
              />
            }
          >
            <TextbookSkeleton
              selectedId={selectedId}
              hoveredId={hoveredId}
              onSelect={onSelectBone}
              onHover={onHoverBone}
              flexion={flexion}
              layers={layers}
              theme={theme}
            />
            <PainHotspots
              visible={layers.showPainHotspots}
              flexion={flexion}
              onSelectBone={onSelectBone}
            />
            <ScreenProjector
              selectedId={selectedId}
              flexion={flexion}
              layers={layers}
              enabled={!importedModel}
              onUpdate={onProjectedMarkers}
            />
          </Suspense>
        )}
      </Suspense>

      {/* Subtle grounded gallery shadow beneath pelvis */}
      <ContactShadows
        position={[0, -2.28, 0.1]}
        opacity={isDark ? 0.45 : 0.3}
        scale={7.2}
        blur={2.4}
        far={4.2}
        color={isDark ? '#020617' : '#64748b'}
      />

      <CameraRig goal={cameraGoal} />
    </Canvas>
  );
};

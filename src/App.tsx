import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ANATOMY_MAP,
  CAMERA_PRESETS,
  matchAnatomyByMeshName,
} from './data/anatomyData';
import type {
  CameraPreset,
  ImportedModelInfo,
  LayerSettings,
  SceneTheme,
  SelectedMeshFallback,
} from './types/anatomy';
import { BoneScene } from './three/BoneScene';
import type { CameraGoal } from './three/CameraRig';
import type { ProjectedMarker } from './three/ScreenProjector';
import { transformPointBySpineFlexion } from './three/TextbookSkeleton';
import { TopBar } from './components/TopBar';
import { StructureSidebar } from './components/StructureSidebar';
import { InfoCard } from './components/InfoCard';
import { ViewCubeBar } from './components/ViewCubeBar';
import { ControlDock } from './components/ControlDock';
import { ScreenOverlay } from './components/ScreenOverlay';

export default function App() {
  const [theme, setTheme] = useState<SceneTheme>('light');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  // On mobile (< 768px), start unobstructed so the user sees the full 3D spine first
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? null : 'L4',
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPreset | null>('reset');
  const [cameraGoal, setCameraGoal] = useState<CameraGoal | null>(null);

  // Posture simulation state (0 = standing neutral, 1 = full lumbar flexion)
  const [flexion, setFlexion] = useState<number>(0);
  const [isPlayingPosture, setIsPlayingPosture] = useState<boolean>(false);

  // Visualization layers
  const [layers, setLayers] = useState<LayerSettings>({
    showLabels: true,
    highlightDiscsAndJoints: true,
    showPainHotspots: false,
    pelvisTranslucent: false,
    showThoracicExtension: true,
  });

  // External GLB / GLTF model state
  const [importedModel, setImportedModel] = useState<ImportedModelInfo | null>(null);
  const [selectedMeshName, setSelectedMeshName] = useState<string | null>(null);
  const [hoveredMeshName, setHoveredMeshName] = useState<string | null>(null);
  const [customMeshSelection, setCustomMeshSelection] =
    useState<SelectedMeshFallback | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const [projectedMarkers, setProjectedMarkers] = useState<ProjectedMarker[]>([]);

  const nonceRef = useRef(1);
  const animPhaseRef = useRef(0);

  // Smooth sinusoidal posture playback animation
  useEffect(() => {
    if (!isPlayingPosture) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      animPhaseRef.current += dt * 1.15;
      // Smooth ease 0 -> 1 -> 0
      const value = (1 - Math.cos(animPhaseRef.current)) * 0.5;
      setFlexion(value);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlayingPosture]);

  // Select built-in bone/disc/joint and smoothly fly camera to focus on it
  const handleSelectBone = useCallback(
    (id: string) => {
      const info = ANATOMY_MAP[id];
      if (!info) return;

      setSelectedId(id);
      setCustomMeshSelection(null);
      setActivePreset(null);

      // Compute dynamic target if bone moves during lumbar flexion
      const target = transformPointBySpineFlexion(id, info.focusTarget, flexion);

      const [ox, oy, oz] = info.focusOffset;
      setCameraGoal({
        target,
        position: [target[0] + ox, target[1] + oy, target[2] + oz],
        nonce: ++nonceRef.current,
      });
    },
    [flexion],
  );

  const handleSelectPreset = useCallback((preset: CameraPreset) => {
    const cfg = CAMERA_PRESETS[preset];
    if (!cfg) return;
    setActivePreset(preset);
    setCameraGoal({
      position: cfg.position,
      target: cfg.target,
      nonce: ++nonceRef.current,
    });
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedId(null);
    setSelectedMeshName(null);
    setCustomMeshSelection(null);
  }, []);

  const handleToggleLayer = useCallback((key: keyof LayerSettings) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  // Import .glb / .gltf file
  const handleImportFile = useCallback((file: File) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
      setImportError('仅支持 .glb 或 .gltf 格式的 3D 解剖模型文件。');
      return;
    }
    setImportError(null);
    setIsPlayingPosture(false);

    setImportedModel((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return {
        url: URL.createObjectURL(file),
        fileName: file.name,
        meshNames: [],
      };
    });
    setSelectedId(null);
    setSelectedMeshName(null);
    setCustomMeshSelection(null);
    setCameraGoal({
      position: [2.8, 0.7, 4.2],
      target: [0, 0, 0],
      nonce: ++nonceRef.current,
    });
  }, []);

  const handleClearImportedModel = useCallback(() => {
    setImportedModel((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setSelectedMeshName(null);
    setHoveredMeshName(null);
    setCustomMeshSelection(null);
    setImportError(null);
    setSelectedId('L4');
    handleSelectPreset('reset');
  }, [handleSelectPreset]);

  const handleImportedModelLoaded = useCallback((meshNames: string[]) => {
    setImportedModel((prev) => (prev ? { ...prev, meshNames } : null));
  }, []);

  const handleSelectImportedMesh = useCallback(
    (meshName: string, center: [number, number, number]) => {
      setSelectedMeshName(meshName);
      const matched = matchAnatomyByMeshName(meshName);
      if (matched) {
        setSelectedId(matched.id);
        setCustomMeshSelection(null);
      } else {
        setSelectedId(null);
        setCustomMeshSelection({
          id: meshName,
          meshName,
          isCustomMesh: true,
        });
      }
      setCameraGoal({
        target: center,
        position: [center[0] + 1.8, center[1] + 0.4, center[2] + 2.2],
        nonce: ++nonceRef.current,
      });
    },
    [],
  );

  // Keyboard shortcuts: Esc deselect, Space play/pause, R reset camera
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        handleClearSelection();
      } else if (e.key === ' ' && !importedModel) {
        e.preventDefault();
        setIsPlayingPosture((p) => !p);
      } else if (e.key.toLowerCase() === 'r') {
        handleSelectPreset('reset');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClearSelection, handleSelectPreset, importedModel]);

  const selectedStructure = selectedId ? ANATOMY_MAP[selectedId] ?? null : null;
  const hoveredStructure = hoveredId ? ANATOMY_MAP[hoveredId] ?? null : null;
  const isDark = theme === 'dark';

  return (
    <div
      className={`relative h-[100dvh] w-screen overflow-hidden select-none transition-colors duration-300 ${
        isDark ? 'dark bg-[#0b1220] text-slate-100' : 'bg-[#edf1f7] text-slate-800'
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDraggingFile(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleImportFile(file);
      }}
    >
      {/* Full-Viewport 3D WebGL Canvas */}
      <div className="h-full w-full">
        <BoneScene
          theme={theme}
          selectedId={selectedId}
          hoveredId={hoveredId}
          onSelectBone={handleSelectBone}
          onHoverBone={setHoveredId}
          onClearSelection={handleClearSelection}
          flexion={flexion}
          layers={layers}
          cameraGoal={cameraGoal}
          importedModel={importedModel}
          selectedMeshName={selectedMeshName}
          hoveredMeshName={hoveredMeshName}
          onSelectImportedMesh={handleSelectImportedMesh}
          onHoverImportedMesh={setHoveredMeshName}
          onImportedModelLoaded={handleImportedModelLoaded}
          onImportedModelError={(err) => setImportError(err)}
          onProjectedMarkers={setProjectedMarkers}
        />
      </div>

      {/* Collision-Free 2D Screen-Space Callout & Hotspot Overlay */}
      {!importedModel && (
        <ScreenOverlay
          markers={projectedMarkers}
          selectedId={selectedId}
          theme={theme}
          sidebarOpen={sidebarOpen}
          infoCardOpen={!!(selectedStructure || customMeshSelection)}
          onSelectBone={handleSelectBone}
        />
      )}

      {/* Top Navigation & Brand Bar */}
      <TopBar
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => {
          setSidebarOpen((open) => {
            const next = !open;
            // On mobile, close bottom sheet if opening sidebar drawer to avoid overlap
            if (next && typeof window !== 'undefined' && window.innerWidth < 768) {
              setSelectedId(null);
              setCustomMeshSelection(null);
            }
            return next;
          });
        }}
        importedModel={importedModel}
        onImportFile={handleImportFile}
        onClearImportedModel={handleClearImportedModel}
      />

      {/* Quick Camera Preset Bar */}
      <ViewCubeBar
        theme={theme}
        activePreset={activePreset}
        onSelectPreset={handleSelectPreset}
      />

      {/* Live Hover Pronunciation Pill */}
      {(hoveredStructure || hoveredMeshName) && (
        <div className="pointer-events-none fixed left-1/2 top-[112px] z-20 -translate-x-1/2 sm:top-[64px]">
          <div
            className={`flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs shadow-lg backdrop-blur-xl ${
              isDark
                ? 'border-sky-400/35 bg-slate-900/85 text-slate-100'
                : 'border-sky-300/80 bg-white/90 text-slate-800'
            }`}
          >
            {hoveredStructure ? (
              <>
                <span className="font-mono text-[11px] font-bold text-sky-500">
                  {hoveredStructure.code}
                </span>
                <span className="font-semibold">{hoveredStructure.nameZh}</span>
                <span className="font-mono text-[11px] opacity-70">
                  {hoveredStructure.pinyin}
                </span>
              </>
            ) : (
              <span className="font-mono text-[11px]">{hoveredMeshName}</span>
            )}
          </div>
        </div>
      )}

      {/* Left Collapsible Structure Navigator */}
      <StructureSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        theme={theme}
        selectedId={selectedId}
        onSelectBone={handleSelectBone}
        importedModel={importedModel}
        selectedMeshName={selectedMeshName}
        onSelectMeshName={(name) => handleSelectImportedMesh(name, [0, 0, 0])}
        showThoracicExtension={layers.showThoracicExtension}
      />

      {/* Right Floating Pronunciation & Anatomy Info Card */}
      <InfoCard
        structure={selectedStructure}
        customMesh={customMeshSelection}
        theme={theme}
        onClose={handleClearSelection}
        onSelectBone={handleSelectBone}
      />

      {/* Bottom Posture & Layer Control Dock (hides cleanly on mobile while InfoCard bottom sheet is open) */}
      <ControlDock
        theme={theme}
        flexion={flexion}
        onChangeFlexion={(val) => {
          setIsPlayingPosture(false);
          setFlexion(val);
        }}
        isPlayingPosture={isPlayingPosture}
        onTogglePlayPosture={() => setIsPlayingPosture((p) => !p)}
        layers={layers}
        onToggleLayer={handleToggleLayer}
        isImportedMode={!!importedModel}
        hideOnMobile={!!(selectedStructure || customMeshSelection)}
      />

      {/* Subtle Open-License Anatomy Attribution */}
      {!importedModel && (
        <div
          className={`pointer-events-none fixed bottom-1 right-4 z-10 hidden text-[9.5px] opacity-55 sm:block ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          解剖模型源：BodyParts3D © DBCLS (CC BY-SA 2.1 JP)
        </div>
      )}

      {/* Import Error Toast */}
      {importError && (
        <div className="fixed left-1/2 top-20 z-40 -translate-x-1/2 rounded-xl border border-rose-400/40 bg-rose-950/90 px-4 py-2.5 text-xs text-rose-100 shadow-xl backdrop-blur-xl">
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="ml-3 underline opacity-80 hover:opacity-100 cursor-pointer"
          >
            关闭
          </button>
        </div>
      )}

      {/* Drag & Drop GLB/GLTF Overlay */}
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-sky-950/55 backdrop-blur-sm">
          <div className="rounded-3xl border-2 border-dashed border-sky-400 bg-slate-900/90 px-10 py-8 text-center text-white shadow-2xl">
            <p className="text-lg font-bold">释放以导入高精度 .glb / .gltf 解剖模型</p>
            <p className="mt-1 text-xs text-sky-300">
              导入后将自动居中缩放，并支持按 Mesh 名称点击高亮查看
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export type AnatomyRegion =
  | 'thoracic'
  | 'lumbar'
  | 'disc'
  | 'sacrum'
  | 'coccyx'
  | 'pelvis'
  | 'joint';

export type SceneTheme = 'light' | 'dark';

export type CameraPreset =
  | 'reset'
  | 'front'
  | 'back'
  | 'left'
  | 'right'
  | 'focus-lumbar'
  | 'focus-sacrum';

export interface AnatomyStructure {
  id: string;
  code: string;
  nameZh: string;
  pinyin: string;
  keyPronunciation?: string;
  nameEn: string;
  latin: string;
  region: AnatomyRegion;
  shortTag: string;
  location: string;
  function: string;
  clinicalNote: string;
  keyLandmarks: string[];
  focusTarget: [number, number, number];
  focusOffset: [number, number, number];
  labelAnchor: [number, number, number];
  showInDefaultLabels?: boolean;
}

export interface PainHotspot {
  id: string;
  relatedBoneId: string;
  titleZh: string;
  pinyin: string;
  subtitle: string;
  description: string;
  position: [number, number, number];
  severity: 'primary' | 'secondary';
}

export interface LayerSettings {
  showLabels: boolean;
  highlightDiscsAndJoints: boolean;
  showPainHotspots: boolean;
  pelvisTranslucent: boolean;
  showThoracicExtension: boolean;
}

export interface ImportedModelInfo {
  url: string;
  fileName: string;
  meshNames: string[];
}

export interface SelectedMeshFallback {
  id: string;
  meshName: string;
  isCustomMesh: true;
}

export interface VertebraPoseConfig {
  id: string;
  discBelowId?: string;
  position: [number, number, number];
  rotationX: number;
  bodyWidth: number;
  bodyDepth: number;
  bodyHeight: number;
  spinousLength: number;
  spinousAngle: number;
  transverseSpan: number;
  isThoracic?: boolean;
  ribLength?: number;
  flexionWeight: number;
}

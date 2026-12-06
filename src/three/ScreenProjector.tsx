import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { ANATOMY_STRUCTURES, PAIN_HOTSPOTS } from '../data/anatomyData';
import type { LayerSettings } from '../types/anatomy';
import { transformPointBySpineFlexion } from './TextbookSkeleton';

export interface ProjectedMarker {
  id: string;
  kind: 'label' | 'hotspot';
  code: string;
  title: string;
  subtitle?: string;
  relatedBoneId: string;
  severity?: 'primary' | 'secondary';
  x: number;
  y: number;
  visible: boolean;
  side: 'left' | 'right';
}

interface ScreenProjectorProps {
  selectedId: string | null;
  flexion: number;
  layers: LayerSettings;
  enabled: boolean;
  onUpdate: (markers: ProjectedMarker[]) => void;
}

/**
 * Projects 3D anatomical anchor & pain-hotspot coordinates cleanly into 2D viewport pixels.
 * Replaces @react-three/drei <Html> portals completely (zero React 19 unmount errors,
 * constant crisp typography at any zoom level, and collision-free layout!).
 */
export const ScreenProjector: React.FC<ScreenProjectorProps> = ({
  selectedId,
  flexion,
  layers,
  enabled,
  onUpdate,
}) => {
  const { camera, size } = useThree();
  const vecRef = useRef(new THREE.Vector3());
  const lastHashRef = useRef('');

  useFrame(() => {
    if (!enabled || (!layers.showLabels && !layers.showPainHotspots)) {
      if (lastHashRef.current !== 'empty') {
        lastHashRef.current = 'empty';
        onUpdate([]);
      }
      return;
    }

    const vec = vecRef.current;
    const markers: ProjectedMarker[] = [];

    if (layers.showLabels) {
      for (const item of ANATOMY_STRUCTURES) {
        if (item.region === 'thoracic' && !layers.showThoracicExtension) continue;
        if (!item.showInDefaultLabels && item.id !== selectedId) continue;

        const anchor = transformPointBySpineFlexion(item.id, item.labelAnchor, flexion);

        vec.set(anchor[0], anchor[1], anchor[2]).project(camera);
        const visible = vec.z >= -1 && vec.z <= 1;
        const sx = (vec.x * 0.5 + 0.5) * size.width;
        const sy = (-vec.y * 0.5 + 0.5) * size.height;

        markers.push({
          id: `lbl-${item.id}`,
          kind: 'label',
          code: item.code,
          title: item.nameZh.replace(/\s*\(.*?\)/g, ''),
          relatedBoneId: item.id,
          x: sx,
          y: sy,
          visible,
          side: sx < size.width * 0.48 ? 'left' : 'right',
        });
      }
    }

    if (layers.showPainHotspots) {
      for (const spot of PAIN_HOTSPOTS) {
        const pos = transformPointBySpineFlexion(spot.relatedBoneId, spot.position, flexion);

        vec.set(pos[0], pos[1], pos[2]).project(camera);
        const visible = vec.z >= -1 && vec.z <= 1;
        const sx = (vec.x * 0.5 + 0.5) * size.width;
        const sy = (-vec.y * 0.5 + 0.5) * size.height;

        markers.push({
          id: spot.id,
          kind: 'hotspot',
          code: spot.severity === 'primary' ? '痛点' : '高压',
          title: spot.titleZh,
          subtitle: spot.subtitle,
          relatedBoneId: spot.relatedBoneId,
          severity: spot.severity,
          x: sx,
          y: sy,
          visible,
          side: spot.severity === 'primary' ? 'right' : 'left',
        });
      }
    }

    // Quantize hash to avoid unnecessary React renders when camera is stationary
    let hash = `${size.width}x${size.height}|${selectedId}|`;
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      hash += `${m.id}:${Math.round(m.x)},${Math.round(m.y)},${m.visible ? 1 : 0};`;
    }

    if (hash !== lastHashRef.current) {
      lastHashRef.current = hash;
      onUpdate(markers);
    }
  });

  return null;
};

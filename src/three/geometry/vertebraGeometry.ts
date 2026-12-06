import * as THREE from 'three';
import type { VertebraPoseConfig } from '../../types/anatomy';
import {
  createKidneyLoftGeometry,
  createVariableRadiusTube,
  safeMergeGeometries,
} from './geometryUtils';

/**
 * Generates an anatomically proportioned, silky-smooth sculpted lumbar or lower thoracic vertebra:
 * - Reniform/heart vertebral body with epiphyseal rims & concave hourglass waist
 * - Stout pedicles smoothly joining broad arched laminae (enclosing true spinal canal)
 * - Anatomically varied transverse processes (L3 longest, L1/L2 shorter, L5 stout/conical)
 * - Compact, organically tapered hatchet-shaped lumbar spinous process (or sloped thoracic spine)
 * - Interlocking superior & inferior articular facet pillars
 * - Floating rib arcs on T11 & T12
 */
export function buildVertebraGeometry(config: VertebraPoseConfig): THREE.BufferGeometry {
  const {
    id,
    bodyWidth: w,
    bodyDepth: d,
    bodyHeight: h,
    spinousLength,
    spinousAngle,
    transverseSpan,
    isThoracic = false,
    ribLength = 0,
  } = config;

  const parts: THREE.BufferGeometry[] = [];

  const wedge = id === 'L5' ? 0.14 : id === 'L4' ? 0.06 : isThoracic ? -0.04 : 0.02;

  // 1. Sculpted Vertebral Body (椎体)
  const body = createKidneyLoftGeometry({
    width: w,
    depth: d,
    height: h,
    waistConcavity: 0.13,
    rimFlare: 0.048,
    posteriorNotch: isThoracic ? 0.18 : 0.24,
    heartShape: isThoracic ? 0.45 : 0.0,
    anteriorWedge: wedge,
    radialSegments: 56,
    heightSegments: 16,
  });
  parts.push(body);

  const pedicleX = w * 0.34;
  const pedicleStartZ = -d * 0.30;
  const pedicleEndZ = -d * 0.56 - (isThoracic ? 0.09 : 0.12);
  const laminaMeetZ = pedicleEndZ - (isThoracic ? 0.14 : 0.17);

  // Realistic anatomical transverse process span (L3 longest, L1 shorter, L5 sturdy)
  const anatomicalTpScale: Record<string, number> = {
    L1: 0.58,
    L2: 0.68,
    L3: 0.78,
    L4: 0.66,
    L5: 0.68,
    T12: 0.50,
    T11: 0.48,
  };
  const tpSpan = transverseSpan * (anatomicalTpScale[id] ?? 0.65);

  // 2. Bilateral Pedicles + Laminae + Transverse Processes + Facet Pillars
  for (const side of [-1, 1] as const) {
    // Pedicle (椎弓根)
    const pedicle = createVariableRadiusTube(
      [
        new THREE.Vector3(side * pedicleX * 0.85, h * 0.14, pedicleStartZ),
        new THREE.Vector3(side * pedicleX * 1.0, h * 0.11, (pedicleStartZ + pedicleEndZ) * 0.5),
        new THREE.Vector3(side * pedicleX * 1.04, h * 0.05, pedicleEndZ),
      ],
      (t, angle) => {
        const base = (isThoracic ? 0.054 : 0.068) * (1 - 0.08 * Math.sin(t * Math.PI));
        return base * (1 + 0.24 * Math.cos(angle * 2));
      },
      14,
      16,
    );
    parts.push(pedicle);

    // Lamina (椎板) — smooth bony arch meeting at the posterior midline
    const lamina = createVariableRadiusTube(
      [
        new THREE.Vector3(side * pedicleX * 1.02, h * 0.04, pedicleEndZ),
        new THREE.Vector3(side * pedicleX * 0.58, -h * 0.04, (pedicleEndZ + laminaMeetZ) * 0.54),
        new THREE.Vector3(side * 0.015, -h * 0.08, laminaMeetZ),
      ],
      (t, angle) => {
        const base = isThoracic ? 0.058 : 0.072;
        return base * (0.9 + 0.28 * Math.abs(Math.sin(angle))) * (0.95 + 0.12 * t);
      },
      16,
      16,
    );
    parts.push(lamina);

    // Transverse Process (横突) — organically tapered, gently swept posteriorly
    const tpThick = id === 'L5' ? 0.062 : isThoracic ? 0.044 : 0.046;
    const tpUpTilt = id === 'L5' ? 0.22 : isThoracic ? 0.15 : 0.06;
    const tp = createVariableRadiusTube(
      [
        new THREE.Vector3(side * pedicleX * 0.96, h * 0.08, pedicleEndZ + 0.02),
        new THREE.Vector3(
          side * (pedicleX + tpSpan * 0.52),
          h * (0.08 + tpUpTilt * 0.5),
          pedicleEndZ - 0.05,
        ),
        new THREE.Vector3(
          side * (pedicleX + tpSpan),
          h * (0.04 + tpUpTilt),
          pedicleEndZ - (isThoracic ? 0.11 : 0.095),
        ),
      ],
      (t, angle) => {
        const taper = 1 - 0.56 * Math.pow(t, 1.25);
        const shape = 1 + 0.16 * Math.sin(angle) * Math.sin(angle);
        return tpThick * taper * shape;
      },
      16,
      14,
    );
    parts.push(tp);

    // Superior Articular Process (上关节突 + 乳突)
    const sap = createVariableRadiusTube(
      [
        new THREE.Vector3(side * pedicleX * 1.0, h * 0.10, pedicleEndZ - 0.01),
        new THREE.Vector3(side * pedicleX * 1.04, h * 0.46, pedicleEndZ - 0.035),
        new THREE.Vector3(side * pedicleX * 0.94, h * 0.72, pedicleEndZ - 0.015),
      ],
      (t) => (isThoracic ? 0.044 : 0.056) * (1 - 0.22 * t),
      12,
      14,
    );
    parts.push(sap);

    // Inferior Articular Process (下关节突)
    const iap = createVariableRadiusTube(
      [
        new THREE.Vector3(side * pedicleX * 0.76, -h * 0.06, (pedicleEndZ + laminaMeetZ) * 0.55),
        new THREE.Vector3(side * pedicleX * 0.72, -h * 0.42, (pedicleEndZ + laminaMeetZ) * 0.55 - 0.015),
        new THREE.Vector3(side * pedicleX * 0.74, -h * 0.68, (pedicleEndZ + laminaMeetZ) * 0.55),
      ],
      (t) => (isThoracic ? 0.042 : 0.052) * (1 - 0.20 * t),
      12,
      14,
    );
    parts.push(iap);

    // Floating Rib Arcs for T11 & T12
    if (isThoracic && ribLength > 0) {
      const rib = createVariableRadiusTube(
        [
          new THREE.Vector3(side * w * 0.42, h * 0.08, -d * 0.16),
          new THREE.Vector3(side * (w * 0.50 + ribLength * 0.42), -h * 0.04, -d * 0.34),
          new THREE.Vector3(side * (w * 0.54 + ribLength * 0.85), -h * 0.28, -d * 0.14),
          new THREE.Vector3(side * (w * 0.46 + ribLength * 1.04), -h * 0.54, d * 0.26),
        ],
        (t, angle) => {
          const base = 0.032 * (1 - 0.36 * t);
          return base * (1 + 0.24 * Math.abs(Math.sin(angle)));
        },
        20,
        14,
      );
      parts.push(rib);
    }
  }

  // 3. Organically Sculpted Spinous Process (棘突) — compact, natural blade tapering cleanly from laminae
  const spLen = spinousLength * (isThoracic ? 0.76 : 0.70);
  const spDrop = isThoracic ? -h * 0.52 : -h * 0.18;
  const spinousCore = createVariableRadiusTube(
    [
      new THREE.Vector3(0, -h * 0.04, laminaMeetZ + 0.04),
      new THREE.Vector3(0, spDrop * 0.42 - h * 0.02, laminaMeetZ - spLen * 0.46),
      new THREE.Vector3(0, spDrop - h * 0.04, laminaMeetZ - spLen),
    ],
    (t, angle) => {
      // Vertically tall hatchet blade (tall along Y / binormal, thin along X / normal)
      const rx = (isThoracic ? 0.034 : 0.044) * (1 - 0.22 * t);
      const ry = (isThoracic ? 0.064 : 0.095) * (0.86 + 0.28 * Math.sin(t * Math.PI * 0.85));
      return Math.sqrt(Math.pow(rx * Math.cos(angle), 2) + Math.pow(ry * Math.sin(angle), 2));
    },
    16,
    18,
  );
  spinousCore.rotateX(spinousAngle * 0.18);
  parts.push(spinousCore);

  const merged = safeMergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

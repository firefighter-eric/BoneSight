import * as THREE from 'three';
import {
  createKidneyLoftGeometry,
  createVariableRadiusTube,
  safeMergeGeometries,
} from './geometryUtils';

export interface SacralSegmentBuild {
  id: 'S1' | 'S2' | 'S3' | 'S4' | 'S5';
  geometry: THREE.BufferGeometry;
  foraminaGeometry: THREE.BufferGeometry | null;
}

/**
 * Builds individually selectable, seamlessly fused sacral segments S1–S5
 * that assemble into an authentic, continuous anteriorly-concave inverted-triangle sacrum:
 * - Generous vertical overlap & organic tapering eliminate blocky step seams
 * - Subtle anterior transverse fusion ridges & flush dark sacral foramina recesses
 * - Sculpted S1 promontory, broad sacral alae, dorsal median/intermediate crests, and S5 sacral hiatus/cornua
 */
export function buildSacrumSegments(): SacralSegmentBuild[] {
  const configs: Array<{
    id: 'S1' | 'S2' | 'S3' | 'S4' | 'S5';
    center: [number, number, number];
    rotX: number;
    bodyW: number;
    bodyD: number;
    bodyH: number;
    wingSpan: number;
    wingDepth: number;
    hasForamina: boolean;
    foramenRadius: number;
  }> = [
    {
      id: 'S1',
      center: [0, -0.68, 0.00],
      rotX: 0.44,
      bodyW: 0.58,
      bodyD: 0.37,
      bodyH: 0.34,
      wingSpan: 0.62,
      wingDepth: 0.33,
      hasForamina: true,
      foramenRadius: 0.044,
    },
    {
      id: 'S2',
      center: [0, -0.95, -0.16],
      rotX: 0.33,
      bodyW: 0.48,
      bodyD: 0.28,
      bodyH: 0.32,
      wingSpan: 0.52,
      wingDepth: 0.26,
      hasForamina: true,
      foramenRadius: 0.040,
    },
    {
      id: 'S3',
      center: [0, -1.21, -0.30],
      rotX: 0.16,
      bodyW: 0.39,
      bodyD: 0.22,
      bodyH: 0.30,
      wingSpan: 0.40,
      wingDepth: 0.20,
      hasForamina: true,
      foramenRadius: 0.036,
    },
    {
      id: 'S4',
      center: [0, -1.44, -0.36],
      rotX: -0.04,
      bodyW: 0.30,
      bodyD: 0.16,
      bodyH: 0.27,
      wingSpan: 0.29,
      wingDepth: 0.15,
      hasForamina: true,
      foramenRadius: 0.030,
    },
    {
      id: 'S5',
      center: [0, -1.65, -0.36],
      rotX: -0.22,
      bodyW: 0.22,
      bodyD: 0.12,
      bodyH: 0.23,
      wingSpan: 0.20,
      wingDepth: 0.10,
      hasForamina: false,
      foramenRadius: 0,
    },
  ];

  return configs.map((cfg) => {
    const parts: THREE.BufferGeometry[] = [];
    const foraminaParts: THREE.BufferGeometry[] = [];

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(cfg.rotX, 0, 0));
    m.compose(
      new THREE.Vector3(...cfg.center),
      q,
      new THREE.Vector3(1, 1, 1),
    );

    // 1. Central fused sacral body with smooth vertical blending overlap
    const body = createKidneyLoftGeometry({
      width: cfg.bodyW,
      depth: cfg.bodyD,
      height: cfg.bodyH * 1.18,
      waistConcavity: 0.05,
      rimFlare: cfg.id === 'S1' ? 0.065 : 0.032,
      posteriorNotch: 0.10,
      anteriorWedge: cfg.id === 'S1' ? 0.10 : -0.03,
      radialSegments: 44,
      heightSegments: 10,
    });
    parts.push(body);

    // 2. Subtle transverse fusion ridge (骶前横线)
    if (cfg.id !== 'S5') {
      const ridge = createVariableRadiusTube(
        [
          new THREE.Vector3(-cfg.bodyW * 0.42, -cfg.bodyH * 0.46, cfg.bodyD * 0.40),
          new THREE.Vector3(0, -cfg.bodyH * 0.46, cfg.bodyD * 0.47),
          new THREE.Vector3(cfg.bodyW * 0.42, -cfg.bodyH * 0.46, cfg.bodyD * 0.40),
        ],
        (t) => 0.017 * (1 - 0.25 * Math.abs(t - 0.5) * 2),
        14,
        10,
      );
      parts.push(ridge);
    }

    // 3. Bilateral Sacral Alae / Lateral Masses (骶翼与骶外侧部)
    for (const side of [-1, 1] as const) {
      const ala = createVariableRadiusTube(
        [
          new THREE.Vector3(side * cfg.bodyW * 0.34, 0.01, -cfg.bodyD * 0.04),
          new THREE.Vector3(
            side * (cfg.bodyW * 0.34 + cfg.wingSpan * 0.46),
            cfg.id === 'S1' ? 0.02 : 0,
            -cfg.bodyD * 0.12,
          ),
          new THREE.Vector3(
            side * cfg.wingSpan,
            cfg.id === 'S1' ? -0.05 : -0.02,
            -cfg.bodyD * 0.20,
          ),
        ],
        (t, angle) => {
          const hScale = cfg.bodyH * (cfg.id === 'S1' ? 0.56 : 0.54);
          const dScale = cfg.wingDepth * 0.44;
          const taper = cfg.id === 'S1' ? 1 - 0.16 * t : 1 - 0.24 * t;
          const rx = dScale * taper;
          const ry = hScale * taper;
          return Math.sqrt(
            Math.pow(rx * Math.cos(angle), 2) + Math.pow(ry * Math.sin(angle), 2),
          );
        },
        16,
        16,
      );
      parts.push(ala);

      // Continuous dorsal sacral roof & lateral crest
      if (cfg.id !== 'S5') {
        const dorsalBridge = createVariableRadiusTube(
          [
            new THREE.Vector3(side * cfg.wingSpan * 0.86, 0.0, -cfg.bodyD * 0.26),
            new THREE.Vector3(side * cfg.wingSpan * 0.46, 0.0, -cfg.bodyD * 0.56),
            new THREE.Vector3(side * 0.03, 0.0, -cfg.bodyD * 0.66),
          ],
          (t, angle) => {
            const base = cfg.id === 'S1' ? 0.082 : cfg.id === 'S2' ? 0.072 : 0.058;
            return base * (0.9 + 0.22 * Math.abs(Math.sin(angle))) * (0.95 + 0.1 * t);
          },
          14,
          14,
        );
        parts.push(dorsalBridge);
      }

      // S1 Superior Articular Processes meeting L5
      if (cfg.id === 'S1') {
        const sap = createVariableRadiusTube(
          [
            new THREE.Vector3(side * 0.22, 0.06, -cfg.bodyD * 0.54),
            new THREE.Vector3(side * 0.24, 0.19, -cfg.bodyD * 0.56),
            new THREE.Vector3(side * 0.21, 0.29, -cfg.bodyD * 0.52),
          ],
          (t) => 0.052 * (1 - 0.2 * t),
          12,
          12,
        );
        parts.push(sap);
      }

      // S5 Sacral Cornua flanking Sacral Hiatus
      if (cfg.id === 'S5') {
        const cornu = createVariableRadiusTube(
          [
            new THREE.Vector3(side * 0.095, 0.08, -cfg.bodyD * 0.58),
            new THREE.Vector3(side * 0.082, -0.04, -cfg.bodyD * 0.62),
            new THREE.Vector3(side * 0.068, -0.14, -cfg.bodyD * 0.48),
          ],
          (t) => 0.028 * (1 - 0.25 * t),
          10,
          10,
        );
        parts.push(cornu);
      }

      // Flush Anatomical Sacral Foramina (recessed thin elliptical discs nestled cleanly in bone surface)
      if (cfg.hasForamina) {
        const fx = side * (cfg.bodyW * 0.53);
        const fy = -cfg.bodyH * 0.24;

        // Anterior pelvic sacral foramen — flat flush oval with subtle bony rim
        const antRim = new THREE.TorusGeometry(cfg.foramenRadius * 1.05, 0.011, 10, 20);
        antRim.scale(1.08, 0.88, 0.55);
        antRim.translate(fx, fy, cfg.bodyD * 0.22);
        parts.push(antRim);

        const antHole = new THREE.CylinderGeometry(
          cfg.foramenRadius * 0.92,
          cfg.foramenRadius * 0.92,
          0.022,
          18,
        );
        antHole.rotateX(Math.PI / 2);
        antHole.scale(1.06, 0.86, 1.0);
        antHole.translate(fx, fy, cfg.bodyD * 0.225);
        foraminaParts.push(antHole);

        // Posterior dorsal sacral foramen — flush subtle opening
        const postRim = new THREE.TorusGeometry(cfg.foramenRadius * 0.82, 0.010, 10, 18);
        postRim.scale(1.0, 0.9, 0.55);
        postRim.translate(fx * 0.85, fy, -cfg.bodyD * 0.55);
        parts.push(postRim);

        const postHole = new THREE.CylinderGeometry(
          cfg.foramenRadius * 0.72,
          cfg.foramenRadius * 0.72,
          0.022,
          16,
        );
        postHole.rotateX(Math.PI / 2);
        postHole.scale(1.0, 0.88, 1.0);
        postHole.translate(fx * 0.85, fy, -cfg.bodyD * 0.555);
        foraminaParts.push(postHole);
      }
    }

    // 4. Median Sacral Crest (骶正中嵴)
    if (cfg.id !== 'S5') {
      const crest = createVariableRadiusTube(
        [
          new THREE.Vector3(0, cfg.bodyH * 0.44, -cfg.bodyD * 0.66),
          new THREE.Vector3(0, 0, -cfg.bodyD * 0.82),
          new THREE.Vector3(0, -cfg.bodyH * 0.44, -cfg.bodyD * 0.68),
        ],
        (t) =>
          (cfg.id === 'S1' ? 0.042 : cfg.id === 'S2' ? 0.036 : 0.028) *
          (0.85 + 0.28 * Math.sin(t * Math.PI)),
        12,
        12,
      );
      parts.push(crest);
    }

    const merged = safeMergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    merged.applyMatrix4(m);

    let foraminaGeometry: THREE.BufferGeometry | null = null;
    if (foraminaParts.length > 0) {
      foraminaGeometry = safeMergeGeometries(foraminaParts);
      foraminaParts.forEach((p) => p.dispose());
      foraminaGeometry.applyMatrix4(m);
    }

    return {
      id: cfg.id,
      geometry: merged,
      foraminaGeometry,
    };
  });
}

/**
 * Builds the 4-segment tapering curved Coccyx (尾骨 Co1–Co4) below S5.
 */
export function buildCoccyxGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const segments = [
    { y: -1.79, z: -0.34, w: 0.19, d: 0.095, h: 0.12, rotX: -0.32 },
    { y: -1.89, z: -0.30, w: 0.145, d: 0.078, h: 0.105, rotX: -0.44 },
    { y: -1.98, z: -0.24, w: 0.105, d: 0.062, h: 0.092, rotX: -0.54 },
    { y: -2.06, z: -0.18, w: 0.068, d: 0.050, h: 0.078, rotX: -0.62 },
  ];

  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const seg = createKidneyLoftGeometry({
      width: s.w,
      depth: s.d,
      height: s.h,
      waistConcavity: 0.05,
      rimFlare: 0.02,
      posteriorNotch: 0.04,
      radialSegments: 28,
      heightSegments: 6,
    });
    seg.rotateX(s.rotX);
    seg.translate(0, s.y, s.z);
    parts.push(seg);

    if (i === 0) {
      for (const side of [-1, 1] as const) {
        const horn = createVariableRadiusTube(
          [
            new THREE.Vector3(side * 0.068, -1.78, -0.35),
            new THREE.Vector3(side * 0.13, -1.77, -0.37),
          ],
          (t) => 0.022 * (1 - 0.35 * t),
          8,
          10,
        );
        parts.push(horn);
      }
    }
  }

  const merged = safeMergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

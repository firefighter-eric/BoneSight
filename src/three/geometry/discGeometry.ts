import * as THREE from 'three';
import { createKidneyLoftGeometry } from './geometryUtils';

export interface DiscGeometryBundle {
  annulus: THREE.BufferGeometry;
  nucleus: THREE.BufferGeometry;
  posteriorStressZone: THREE.BufferGeometry;
}

/**
 * Generates an anatomically proportioned intervertebral disc:
 * - Outer Annulus Fibrosus (kidney-shaped, convex outer bulge, lordotic wedge)
 * - Inner Nucleus Pulposus (translucent gel-like ovoid core)
 * - Posterior Stress Zone crescent (highlights dynamically during flexion)
 */
export function buildDiscGeometry(options: {
  width: number;
  depth: number;
  height: number;
  anteriorWedge?: number;
  isThoracic?: boolean;
}): DiscGeometryBundle {
  const { width, depth, height, anteriorWedge = 0.12, isThoracic = false } = options;

  const annulus = createKidneyLoftGeometry({
    width: width * 0.98,
    depth: depth * 0.97,
    height,
    waistConcavity: -0.07, // slightly convex outer fibrous rings
    rimFlare: 0,
    posteriorNotch: isThoracic ? 0.18 : 0.23,
    heartShape: isThoracic ? 0.35 : 0,
    anteriorWedge,
    radialSegments: 40,
    heightSegments: 8,
  });

  const nucleus = new THREE.SphereGeometry(1, 24, 16);
  nucleus.scale(width * 0.28, height * 0.34, depth * 0.26);
  // Nucleus pulposus sits slightly posterior to the geometric center of the lumbar disc
  nucleus.translate(0, 0, -depth * 0.06);

  // Posterior-lateral stress indicator zone (herniation hotspot zone)
  const posteriorStressZone = new THREE.SphereGeometry(1, 20, 14);
  posteriorStressZone.scale(width * 0.30, height * 0.44, depth * 0.18);
  posteriorStressZone.translate(0, 0, -depth * 0.31);

  return { annulus, nucleus, posteriorStressZone };
}

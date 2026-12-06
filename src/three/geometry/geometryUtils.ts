import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Safely merges multiple BufferGeometries while PRESERVING smooth vertex normals!
 * Crucial: compute smooth vertex normals BEFORE converting to non-indexed,
 * and NEVER recompute normals after toNonIndexed() (which would cause flat faceted shading).
 */
export function safeMergeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = geometries.map((raw) => {
    const src = raw.clone();

    // Ensure smooth normals exist while vertices are still indexed/shared
    if (!src.getAttribute('normal')) {
      src.computeVertexNormals();
    }

    const g = src.index ? src.toNonIndexed() : src;
    if (g !== src) src.dispose();

    const pos = g.getAttribute('position');
    if (!g.getAttribute('uv')) {
      const uvs = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        uvs[i * 2] = pos.getX(i) * 0.5 + 0.5;
        uvs[i * 2 + 1] = pos.getY(i) * 0.5 + 0.5;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }

    // Keep only position, normal, uv for clean merging
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') {
        g.deleteAttribute(key);
      }
    }

    return g;
  });

  const merged = mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  if (!merged) {
    throw new Error('Failed to merge procedural anatomy geometries');
  }
  return merged;
}

/**
 * Smoothly averages seam normals along closed radial loops (j=0 and j=radialSegments)
 * so cylindrical/lofted tubes have zero visible vertical seam line.
 */
function weldSeamNormals(geom: THREE.BufferGeometry, ringCount: number, radialSegments: number) {
  const normal = geom.getAttribute('normal');
  if (!normal) return;
  const stride = radialSegments + 1;
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();

  for (let i = 0; i < ringCount; i++) {
    const idxA = i * stride;
    const idxB = i * stride + radialSegments;
    n0.fromBufferAttribute(normal, idxA);
    n1.fromBufferAttribute(normal, idxB);
    n0.add(n1).normalize();
    normal.setXYZ(idxA, n0.x, n0.y, n0.z);
    normal.setXYZ(idxB, n0.x, n0.y, n0.z);
  }
  normal.needsUpdate = true;
}

/**
 * Creates a smooth variable-radius organic tube along a CatmullRomCurve3,
 * with smoothly rounded hemispherical endcaps and welded seam normals.
 */
export function createVariableRadiusTube(
  points: THREE.Vector3[],
  radiusFn: (t: number, angle: number) => number,
  tubularSegments = 24,
  radialSegments = 18,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const v = new THREE.Vector3();

  // Multi-ring rounded hemispherical endcaps for silky-smooth organic bone ends
  const ringSpecs: Array<{ t: number; scale: number; pushFactor: number }> = [
    { t: 0, scale: 0.001, pushFactor: -0.58 },
    { t: 0, scale: 0.55, pushFactor: -0.42 },
    { t: 0, scale: 0.88, pushFactor: -0.18 },
  ];
  for (let i = 0; i <= tubularSegments; i++) {
    ringSpecs.push({ t: i / tubularSegments, scale: 1, pushFactor: 0 });
  }
  ringSpecs.push(
    { t: 1, scale: 0.88, pushFactor: 0.18 },
    { t: 1, scale: 0.55, pushFactor: 0.42 },
    { t: 1, scale: 0.001, pushFactor: 0.58 },
  );

  const totalRings = ringSpecs.length;

  for (let i = 0; i < totalRings; i++) {
    const { t, scale, pushFactor } = ringSpecs[i];
    const frameIdx = Math.min(tubularSegments, Math.max(0, Math.round(t * tubularSegments)));

    curve.getPointAt(t, P);
    const N = frames.normals[frameIdx];
    const B = frames.binormals[frameIdx];
    const T = frames.tangents[frameIdx];

    const avgR = (radiusFn(t, 0) + radiusFn(t, Math.PI * 0.5)) * 0.5;
    const capPush = pushFactor * avgR;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const r = radiusFn(t, theta) * scale;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      v.copy(P)
        .addScaledVector(T, capPush)
        .addScaledVector(N, r * cos)
        .addScaledVector(B, r * sin);

      vertices.push(v.x, v.y, v.z);
      uvs.push(u, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < totalRings - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  weldSeamNormals(geom, totalRings, radialSegments);
  return geom;
}

/**
 * Computes a kidney-shaped (reniform) vertebral cross-section point in XZ plane.
 * +Z is Anterior, -Z is Posterior (with subtle concave spinal canal notch).
 */
export function kidneyCrossSectionPoint(
  theta: number,
  halfWidth: number,
  halfDepth: number,
  posteriorNotch = 0.24,
  heartShape = 0,
): [number, number] {
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);

  let x = halfWidth * cos;
  let z = halfDepth * sin;

  if (sin > 0) {
    z += halfDepth * 0.07 * Math.pow(sin, 2) * (1 + heartShape * 1.1);
    x *= 1 - heartShape * 0.14 * Math.pow(sin, 2);
  }

  if (sin < 0) {
    const angleFromPosterior = Math.atan2(cos, -sin);
    const notch = Math.exp(-Math.pow(angleFromPosterior / 0.62, 2));
    z += halfDepth * posteriorNotch * notch;
    const shoulder = Math.exp(-Math.pow((Math.abs(angleFromPosterior) - 0.85) / 0.35, 2));
    x *= 1 + 0.05 * shoulder;
  }

  return [x, z];
}

/**
 * Builds a silky-smooth sculpted kidney-shaped lofted mesh (vertebral bodies & discs)
 * with flared epiphyseal rims, hourglass waist, anterior-posterior wedge, and welded seam normals.
 */
export function createKidneyLoftGeometry(options: {
  width: number;
  depth: number;
  height: number;
  waistConcavity?: number;
  rimFlare?: number;
  posteriorNotch?: number;
  heartShape?: number;
  anteriorWedge?: number;
  radialSegments?: number;
  heightSegments?: number;
}): THREE.BufferGeometry {
  const {
    width,
    depth,
    height,
    waistConcavity = 0.12,
    rimFlare = 0.04,
    posteriorNotch = 0.24,
    heartShape = 0,
    anteriorWedge = 0,
    radialSegments = 56,
    heightSegments = 16,
  } = options;

  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const halfH = height * 0.5;

  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const profileV: Array<{ rScale: number; yScale: number }> = [
    { rScale: 0.001, yScale: -0.94 },
    { rScale: 0.55, yScale: -0.965 },
    { rScale: 0.86, yScale: -0.99 },
    { rScale: 0.96, yScale: -0.975 },
  ];

  for (let i = 0; i <= heightSegments; i++) {
    const t = i / heightSegments;
    const v = t * 2 - 1;
    const edgeRound = Math.pow(Math.abs(v), 10);
    const waist = 1 - waistConcavity * (1 - v * v);
    const epiphysealRim = rimFlare * Math.exp(-Math.pow((Math.abs(v) - 0.85) / 0.15, 2));
    const rScale = (waist + epiphysealRim) * (1 - 0.05 * edgeRound);
    profileV.push({ rScale, yScale: v * 0.95 });
  }

  profileV.push(
    { rScale: 0.96, yScale: 0.975 },
    { rScale: 0.86, yScale: 0.99 },
    { rScale: 0.55, yScale: 0.965 },
    { rScale: 0.001, yScale: 0.94 },
  );

  const stride = radialSegments + 1;

  for (let r = 0; r < profileV.length; r++) {
    const { rScale, yScale } = profileV[r];
    const vCoord = r / (profileV.length - 1);

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const [kx, kz] = kidneyCrossSectionPoint(theta, halfW, halfD, posteriorNotch, heartShape);
      const x = kx * rScale;
      const z = kz * rScale;

      const zNorm = halfD > 0 ? kz / halfD : 0;
      const wedgeFactor = 1 + anteriorWedge * zNorm;
      const y = yScale * halfH * wedgeFactor;

      vertices.push(x, y, z);
      uvs.push(u * 2, vCoord);
    }
  }

  for (let r = 0; r < profileV.length - 1; r++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = r * stride + j;
      const b = (r + 1) * stride + j;
      const c = (r + 1) * stride + (j + 1);
      const d = r * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  weldSeamNormals(geom, profileV.length, radialSegments);
  return geom;
}

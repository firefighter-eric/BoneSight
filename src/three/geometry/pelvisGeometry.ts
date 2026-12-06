import * as THREE from 'three';
import { createVariableRadiusTube, safeMergeGeometries } from './geometryUtils';

/**
 * Generates a high-resolution, silky-smooth thickened sculpted 3D parametric surface patch
 * for the sweeping curved human iliac wing.
 */
function createSculptedThickSurface(
  surfaceFn: (u: number, v: number) => THREE.Vector3,
  thicknessFn: (u: number, v: number) => number,
  uSegs = 36,
  vSegs = 24,
): THREE.BufferGeometry {
  const rows = vSegs + 1;
  const cols = uSegs + 1;

  const basePts: THREE.Vector3[][] = [];
  for (let j = 0; j < rows; j++) {
    const v = j / vSegs;
    const row: THREE.Vector3[] = [];
    for (let i = 0; i < cols; i++) {
      const u = i / uSegs;
      row.push(surfaceFn(u, v));
    }
    basePts.push(row);
  }

  const normals: THREE.Vector3[][] = [];
  for (let j = 0; j < rows; j++) {
    const row: THREE.Vector3[] = [];
    for (let i = 0; i < cols; i++) {
      const pL = basePts[j][Math.max(0, i - 1)];
      const pR = basePts[j][Math.min(cols - 1, i + 1)];
      const pD = basePts[Math.max(0, j - 1)][i];
      const pU = basePts[Math.min(rows - 1, j + 1)][i];
      const du = new THREE.Vector3().subVectors(pR, pL);
      const dv = new THREE.Vector3().subVectors(pU, pD);
      const n = new THREE.Vector3().crossVectors(du, dv).normalize();
      row.push(n);
    }
    normals.push(row);
  }

  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const gridCount = rows * cols;

  for (let j = 0; j < rows; j++) {
    const v = j / vSegs;
    for (let i = 0; i < cols; i++) {
      const u = i / uSegs;
      const t = thicknessFn(u, v) * 0.5;
      const p = basePts[j][i].clone().addScaledVector(normals[j][i], t);
      vertices.push(p.x, p.y, p.z);
      uvs.push(u, v);
    }
  }

  for (let j = 0; j < rows; j++) {
    const v = j / vSegs;
    for (let i = 0; i < cols; i++) {
      const u = i / uSegs;
      const t = thicknessFn(u, v) * 0.5;
      const p = basePts[j][i].clone().addScaledVector(normals[j][i], -t);
      vertices.push(p.x, p.y, p.z);
      uvs.push(u, v);
    }
  }

  for (let j = 0; j < vSegs; j++) {
    for (let i = 0; i < uSegs; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = (j + 1) * cols + i;
      const d = c + 1;

      indices.push(a, b, d);
      indices.push(a, d, c);

      const ba = gridCount + a;
      const bb = gridCount + b;
      const bc = gridCount + c;
      const bd = gridCount + d;

      indices.push(ba, bd, bb);
      indices.push(ba, bc, bd);
    }
  }

  for (let i = 0; i < uSegs; i++) {
    const f0 = i;
    const f1 = i + 1;
    const b0 = gridCount + f0;
    const b1 = gridCount + f1;
    indices.push(f0, b0, b1);
    indices.push(f0, b1, f1);
  }
  for (let i = 0; i < uSegs; i++) {
    const f0 = vSegs * cols + i;
    const f1 = f0 + 1;
    const b0 = gridCount + f0;
    const b1 = gridCount + f1;
    indices.push(f0, f1, b1);
    indices.push(f0, b1, b0);
  }
  for (let j = 0; j < vSegs; j++) {
    const f0 = j * cols;
    const f1 = (j + 1) * cols;
    const b0 = gridCount + f0;
    const b1 = gridCount + f1;
    indices.push(f0, f1, b1);
    indices.push(f0, b1, b0);
  }
  for (let j = 0; j < vSegs; j++) {
    const f0 = j * cols + uSegs;
    const f1 = (j + 1) * cols + uSegs;
    const b0 = gridCount + f0;
    const b1 = gridCount + f1;
    indices.push(f0, b0, b1);
    indices.push(f0, b1, f1);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Mirrors a BufferGeometry across the X=0 sagittal plane while preserving smooth normals.
 */
function mirrorGeometryX(geom: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geom.clone();
  const pos = g.getAttribute('position');
  const norm = g.getAttribute('normal');
  const uv = g.getAttribute('uv');

  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, -pos.getX(i));
    if (norm) {
      norm.setX(i, -norm.getX(i));
    }
  }

  // Flip winding of every triangle (whether indexed or non-indexed)
  if (g.index) {
    const idx = g.index;
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i + 1);
      const c = idx.getX(i + 2);
      idx.setX(i + 1, c);
      idx.setX(i + 2, b);
    }
    idx.needsUpdate = true;
  } else {
    for (let i = 0; i < pos.count; i += 3) {
      const swapAttr = (attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
        if (attr.itemSize === 3) {
          const x1 = attr.getX(i + 1), y1 = attr.getY(i + 1), z1 = attr.getZ(i + 1);
          const x2 = attr.getX(i + 2), y2 = attr.getY(i + 2), z2 = attr.getZ(i + 2);
          attr.setXYZ(i + 1, x2, y2, z2);
          attr.setXYZ(i + 2, x1, y1, z1);
        } else if (attr.itemSize === 2) {
          const u1 = attr.getX(i + 1), v1 = attr.getY(i + 1);
          const u2 = attr.getX(i + 2), v2 = attr.getY(i + 2);
          attr.setXY(i + 1, u2, v2);
          attr.setXY(i + 2, u1, v1);
        }
      };
      swapAttr(pos);
      if (norm) swapAttr(norm);
      if (uv) swapAttr(uv);
    }
  }

  pos.needsUpdate = true;
  if (norm) norm.needsUpdate = true;
  if (uv) uv.needsUpdate = true;
  return g;
}

/**
 * Builds sculpted Left (+X) or Right (-X) Ilium (髂骨).
 */
export function buildIliumGeometry(side: 'left' | 'right'): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const topCrestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.56, -0.62, -0.46), // PSIS
    new THREE.Vector3(0.84, -0.22, -0.42),
    new THREE.Vector3(1.26, 0.04, -0.10),  // Iliac crest apex (Tuffier's L4/L5 line)
    new THREE.Vector3(1.48, -0.14, 0.34),
    new THREE.Vector3(1.36, -0.56, 0.72),  // ASIS
  ]);

  const midFossaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.56, -0.84, -0.22),
    new THREE.Vector3(0.84, -0.64, -0.18),
    new THREE.Vector3(1.12, -0.56, 0.04),
    new THREE.Vector3(1.24, -0.68, 0.36),
    new THREE.Vector3(1.18, -0.88, 0.56),
  ]);

  const bottomEdgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.54, -1.08, -0.26),
    new THREE.Vector3(0.76, -1.04, -0.14),
    new THREE.Vector3(0.92, -1.16, 0.08),
    new THREE.Vector3(1.04, -1.28, 0.28),
    new THREE.Vector3(1.00, -1.24, 0.44),
  ]);

  const wing = createSculptedThickSurface(
    (u, v) => {
      const p0 = bottomEdgeCurve.getPoint(u);
      const p1 = midFossaCurve.getPoint(u);
      const p2 = topCrestCurve.getPoint(u);
      const omt = 1 - v;
      return new THREE.Vector3(
        omt * omt * p0.x + 2 * omt * v * p1.x + v * v * p2.x,
        omt * omt * p0.y + 2 * omt * v * p1.y + v * v * p2.y,
        omt * omt * p0.z + 2 * omt * v * p1.z + v * v * p2.z,
      );
    },
    (u, v) => {
      const fossaThin = Math.exp(-Math.pow((u - 0.55) / 0.28, 2) - Math.pow((v - 0.55) / 0.28, 2));
      const crestThick = 0.082 * Math.pow(v, 3);
      const basePillar =
        0.135 * Math.pow(1 - v, 2) * (0.5 + 0.5 * Math.exp(-Math.pow((u - 0.65) / 0.35, 2)));
      const siButtress = 0.11 * Math.pow(1 - u, 2.2);
      return Math.max(0.055, 0.092 - 0.042 * fossaThin + crestThick + basePillar + siButtress);
    },
    36,
    24,
  );
  parts.push(wing);

  // Smoothly rounded Iliac Crest rim
  const crestPts = Array.from({ length: 16 }, (_, i) => topCrestCurve.getPoint(i / 15));
  const crestLip = createVariableRadiusTube(
    crestPts,
    (t) => 0.068 + 0.022 * Math.sin(t * Math.PI),
    32,
    18,
  );
  parts.push(crestLip);

  // Smooth Acetabulum cup rim & backplate
  const acetabulum = new THREE.TorusGeometry(0.22, 0.056, 18, 36);
  acetabulum.rotateY(Math.PI * 0.42);
  acetabulum.rotateX(0.32);
  acetabulum.translate(1.06, -1.36, 0.24);
  parts.push(acetabulum);

  const socketBack = new THREE.SphereGeometry(0.21, 28, 20);
  socketBack.scale(0.65, 1.0, 1.0);
  socketBack.translate(0.98, -1.35, 0.22);
  parts.push(socketBack);

  const leftGeom = safeMergeGeometries(parts);
  parts.forEach((p) => p.dispose());

  if (side === 'right') {
    const rightGeom = mirrorGeometryX(leftGeom);
    leftGeom.dispose();
    return rightGeom;
  }
  return leftGeom;
}

/**
 * Builds sculpted Left (+X) or Right (-X) Ischium (坐骨).
 */
export function buildIschiumGeometry(side: 'left' | 'right'): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const mainArch = createVariableRadiusTube(
    [
      new THREE.Vector3(0.95, -1.36, 0.16),
      new THREE.Vector3(0.92, -1.66, 0.02),
      new THREE.Vector3(0.84, -1.98, 0.04),
      new THREE.Vector3(0.62, -2.02, 0.30),
      new THREE.Vector3(0.38, -1.86, 0.62),
    ],
    (t, angle) => {
      const tuberosity = 0.055 * Math.exp(-Math.pow((t - 0.50) / 0.18, 2));
      const base = 0.088 * (1 - 0.34 * t) + tuberosity;
      return base * (1 + 0.15 * Math.cos(angle * 2));
    },
    28,
    18,
  );
  parts.push(mainArch);

  const spine = createVariableRadiusTube(
    [
      new THREE.Vector3(0.90, -1.56, 0.00),
      new THREE.Vector3(0.76, -1.58, -0.14),
    ],
    (t) => 0.042 * (1 - 0.5 * t),
    10,
    12,
  );
  parts.push(spine);

  const leftGeom = safeMergeGeometries(parts);
  parts.forEach((p) => p.dispose());

  if (side === 'right') {
    const rightGeom = mirrorGeometryX(leftGeom);
    leftGeom.dispose();
    return rightGeom;
  }
  return leftGeom;
}

/**
 * Builds sculpted Left (+X) or Right (-X) Pubis (耻骨).
 */
export function buildPubisGeometry(side: 'left' | 'right'): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const supRamus = createVariableRadiusTube(
    [
      new THREE.Vector3(0.96, -1.34, 0.34),
      new THREE.Vector3(0.66, -1.42, 0.68),
      new THREE.Vector3(0.28, -1.52, 0.88),
      new THREE.Vector3(0.08, -1.56, 0.91),
    ],
    (t, angle) => {
      const base = 0.072 * (1 - 0.14 * Math.sin(t * Math.PI));
      return base * (1 + 0.16 * Math.sin(angle * 2));
    },
    24,
    16,
  );
  parts.push(supRamus);

  const infRamus = createVariableRadiusTube(
    [
      new THREE.Vector3(0.08, -1.66, 0.89),
      new THREE.Vector3(0.22, -1.78, 0.78),
      new THREE.Vector3(0.40, -1.87, 0.60),
    ],
    (t) => 0.056 * (1 - 0.1 * t),
    16,
    14,
  );
  parts.push(infRamus);

  const body = new THREE.SphereGeometry(0.105, 24, 18);
  body.scale(0.85, 1.25, 0.65);
  body.translate(0.135, -1.60, 0.89);
  parts.push(body);

  const leftGeom = safeMergeGeometries(parts);
  parts.forEach((p) => p.dispose());

  if (side === 'right') {
    const rightGeom = mirrorGeometryX(leftGeom);
    leftGeom.dispose();
    return rightGeom;
  }
  return leftGeom;
}

/**
 * Builds the ear-shaped (auricular) Sacroiliac Joint (骶髂关节).
 */
export function buildSIJointGeometry(side: 'left' | 'right'): THREE.BufferGeometry {
  const geom = createVariableRadiusTube(
    [
      new THREE.Vector3(0.56, -0.66, -0.06),
      new THREE.Vector3(0.54, -0.84, -0.16),
      new THREE.Vector3(0.47, -1.04, -0.24),
    ],
    (t, angle) => {
      const base = 0.074 * (1 - 0.15 * Math.abs(t - 0.45));
      return base * (1 + 0.35 * Math.cos(angle * 2));
    },
    18,
    16,
  );

  if (side === 'right') {
    const rightGeom = mirrorGeometryX(geom);
    geom.dispose();
    return rightGeom;
  }
  return geom;
}

/**
 * Builds the midline fibrocartilaginous Pubic Symphysis (耻骨联合).
 */
export function buildPubicSymphysisGeometry(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.068, 0.062, 0.24, 28);
  g.scale(0.75, 1.0, 1.15);
  g.rotateX(0.14);
  g.translate(0, -1.61, 0.90);
  return g;
}

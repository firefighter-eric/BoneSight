import * as THREE from 'three';

export interface BoneTextureSet {
  boneMap: THREE.CanvasTexture;
  boneBumpMap: THREE.CanvasTexture;
  boneRoughnessMap: THREE.CanvasTexture;
  discMap: THREE.CanvasTexture;
  discBumpMap: THREE.CanvasTexture;
}

let cachedTextures: BoneTextureSet | null = null;

function createSeededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates museum-grade cortical bone & intervertebral disc procedural PBR maps
 * (no external assets required — instantaneous, crisp, organic micro-grain)
 */
export function getProceduralAnatomyTextures(): BoneTextureSet {
  if (cachedTextures) return cachedTextures;

  const size = 512;

  // 1. Cortical bone albedo map (warm ivory with subtle periosteal variation)
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const grad = aCtx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#f4ede1');
  grad.addColorStop(0.5, '#ede4d4');
  grad.addColorStop(1, '#f1e9db');
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, size, size);

  const rand = createSeededRandom(4219);
  // Subtle organic bone mottling
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 38;
    const warm = rand() > 0.5;
    const rad = aCtx.createRadialGradient(x, y, 0, x, y, r);
    rad.addColorStop(0, warm ? 'rgba(220, 205, 180, 0.11)' : 'rgba(255, 252, 246, 0.12)');
    rad.addColorStop(1, 'rgba(240, 232, 218, 0)');
    aCtx.fillStyle = rad;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Fine longitudinal periosteal striations
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 14 + rand() * 48;
    aCtx.strokeStyle = rand() > 0.5 ? 'rgba(188, 172, 146, 0.08)' : 'rgba(255, 253, 248, 0.1)';
    aCtx.lineWidth = 0.6 + rand() * 1.1;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x + (rand() - 0.5) * 4, y + len);
    aCtx.stroke();
  }

  // Tiny nutrient foramina pores
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const pr = 0.5 + rand() * 1.2;
    aCtx.fillStyle = 'rgba(165, 148, 122, 0.12)';
    aCtx.beginPath();
    aCtx.arc(x, y, pr, 0, Math.PI * 2);
    aCtx.fill();
  }

  // 2. Cortical bone bump map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand2 = createSeededRandom(8831);
  for (let i = 0; i < 360; i++) {
    const x = rand2() * size;
    const y = rand2() * size;
    const r = 8 + rand2() * 32;
    const v = Math.floor(114 + rand2() * 28);
    const rad = bCtx.createRadialGradient(x, y, 0, x, y, r);
    rad.addColorStop(0, `rgba(${v},${v},${v},0.22)`);
    rad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = rad;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }
  for (let i = 0; i < 1200; i++) {
    const x = rand2() * size;
    const y = rand2() * size;
    const len = 10 + rand2() * 34;
    const v = rand2() > 0.5 ? 148 : 108;
    bCtx.strokeStyle = `rgba(${v},${v},${v},0.16)`;
    bCtx.lineWidth = 0.8 + rand2() * 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + (rand2() - 0.5) * 3, y + len);
    bCtx.stroke();
  }

  // 3. Cortical bone roughness map (matte satin medical ceramic/ivory finish ~0.58-0.76)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#adadad';
  rCtx.fillRect(0, 0, size, size);

  const rand3 = createSeededRandom(1297);
  for (let i = 0; i < 350; i++) {
    const x = rand3() * size;
    const y = rand3() * size;
    const r = 12 + rand3() * 44;
    const v = Math.floor(150 + rand3() * 48);
    const rad = rCtx.createRadialGradient(x, y, 0, x, y, r);
    rad.addColorStop(0, `rgba(${v},${v},${v},0.25)`);
    rad.addColorStop(1, 'rgba(173,173,173,0)');
    rCtx.fillStyle = rad;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }

  // 4. Intervertebral disc fibrous annulus texture (cross-hatched lamellar bands)
  const discCanvas = document.createElement('canvas');
  discCanvas.width = 256;
  discCanvas.height = 256;
  const dCtx = discCanvas.getContext('2d')!;
  dCtx.fillStyle = '#9bd4f5';
  dCtx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 6) {
    dCtx.strokeStyle = y % 12 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(56,145,205,0.16)';
    dCtx.lineWidth = 1.6;
    dCtx.beginPath();
    dCtx.moveTo(0, y);
    dCtx.lineTo(256, y + 8);
    dCtx.stroke();

    dCtx.beginPath();
    dCtx.moveTo(0, y + 8);
    dCtx.lineTo(256, y);
    dCtx.stroke();
  }

  const discBumpCanvas = document.createElement('canvas');
  discBumpCanvas.width = 256;
  discBumpCanvas.height = 256;
  const dbCtx = discBumpCanvas.getContext('2d')!;
  dbCtx.fillStyle = '#808080';
  dbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 5) {
    dbCtx.strokeStyle = 'rgba(165,165,165,0.35)';
    dbCtx.lineWidth = 1.4;
    dbCtx.beginPath();
    dbCtx.moveTo(0, y);
    dbCtx.lineTo(256, y + 6);
    dbCtx.stroke();
  }

  const configureTex = (canvas: HTMLCanvasElement, srgb = false, repeat = 2) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = 4;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  cachedTextures = {
    boneMap: configureTex(albedoCanvas, true, 2),
    boneBumpMap: configureTex(bumpCanvas, false, 2),
    boneRoughnessMap: configureTex(roughCanvas, false, 2),
    discMap: configureTex(discCanvas, true, 3),
    discBumpMap: configureTex(discBumpCanvas, false, 3),
  };

  return cachedTextures;
}

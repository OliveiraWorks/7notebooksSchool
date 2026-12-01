import * as THREE from 'three';

export interface SchoolTextureLibrary {
  corridorWallMap: THREE.CanvasTexture;
  corridorWallBump: THREE.CanvasTexture;
  bathroomWallMap: THREE.CanvasTexture;
  corridorFloorMap: THREE.CanvasTexture;
  classroomFloorMap: THREE.CanvasTexture;
  bathroomFloorMap: THREE.CanvasTexture;
  patioFloorMap: THREE.CanvasTexture;
  ceilingMap: THREE.CanvasTexture;
  chalkboardMap: THREE.CanvasTexture;
  windowWallMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function configureColorTex(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function configureDataTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates authentic Brazilian institutional school textures:
 * cream plaster upper walls, classic teal-green ceramic tile lower wainscoting,
 * checkerboard linoleum corridor floors, bathroom mint tiles, acoustic ceilings, and chalkboards.
 */
export function createSchoolTextures(maxAnisotropy: number): SchoolTextureLibrary {
  const allTextures: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    allTextures.push(t);
    return t;
  };

  // 1. Corridor Wall (cream plaster top + teal-green Brazilian school tile wainscoting bottom)
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 512;
  wallCanvas.height = 512;
  const wCtx = wallCanvas.getContext('2d')!;
  wCtx.fillStyle = '#e8dfc8'; // warm institutional cream
  wCtx.fillRect(0, 0, 512, 512);
  // Subtle plaster grain
  for (let i = 0; i < 1800; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 290;
    wCtx.fillStyle = Math.random() > 0.5 ? 'rgba(195,180,152,0.22)' : 'rgba(255,250,235,0.2)';
    wCtx.fillRect(gx, gy, 3, 3);
  }
  // Upper accent trim stripe
  wCtx.fillStyle = '#2d5a4c';
  wCtx.fillRect(0, 286, 512, 16);
  wCtx.fillStyle = '#1d3c32';
  wCtx.fillRect(0, 302, 512, 4);
  // Lower ceramic tile wainscoting
  wCtx.fillStyle = '#4e7c6d';
  wCtx.fillRect(0, 306, 512, 182);
  wCtx.strokeStyle = 'rgba(235, 244, 238, 0.35)';
  wCtx.lineWidth = 2;
  for (let y = 306; y <= 488; y += 36) {
    wCtx.beginPath();
    wCtx.moveTo(0, y);
    wCtx.lineTo(512, y);
    wCtx.stroke();
  }
  for (let x = 0; x <= 512; x += 64) {
    wCtx.beginPath();
    wCtx.moveTo(x, 306);
    wCtx.lineTo(x, 488);
    wCtx.stroke();
  }
  // Dark rubber baseboard
  wCtx.fillStyle = '#242926';
  wCtx.fillRect(0, 488, 512, 24);
  const corridorWallMap = track(configureColorTex(wallCanvas, maxAnisotropy, 1, 1));

  // Wall bump map
  const wallBumpCanvas = document.createElement('canvas');
  wallBumpCanvas.width = 256;
  wallBumpCanvas.height = 256;
  const wbCtx = wallBumpCanvas.getContext('2d')!;
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, 256, 256);
  wbCtx.fillStyle = '#c8c8c8';
  wbCtx.fillRect(0, 143, 256, 8);
  wbCtx.strokeStyle = '#404040';
  wbCtx.lineWidth = 2;
  for (let y = 153; y <= 244; y += 18) {
    wbCtx.beginPath();
    wbCtx.moveTo(0, y);
    wbCtx.lineTo(256, y);
    wbCtx.stroke();
  }
  for (let x = 0; x <= 256; x += 32) {
    wbCtx.beginPath();
    wbCtx.moveTo(x, 153);
    wbCtx.lineTo(x, 244);
    wbCtx.stroke();
  }
  const corridorWallBump = track(configureDataTex(wallBumpCanvas, 1, 1));

  // 2. Bathroom Safe Zone Wall (bright mint-white hospital/school ceramic tiles + green safe stripe)
  const bathWallCanvas = document.createElement('canvas');
  bathWallCanvas.width = 512;
  bathWallCanvas.height = 512;
  const bwCtx = bathWallCanvas.getContext('2d')!;
  bwCtx.fillStyle = '#dff5ec';
  bwCtx.fillRect(0, 0, 512, 512);
  bwCtx.fillStyle = '#15803d';
  bwCtx.fillRect(0, 210, 512, 18);
  bwCtx.strokeStyle = '#9ecbb9';
  bwCtx.lineWidth = 3;
  for (let y = 0; y <= 512; y += 42) {
    bwCtx.beginPath();
    bwCtx.moveTo(0, y);
    bwCtx.lineTo(512, y);
    bwCtx.stroke();
  }
  for (let x = 0; x <= 512; x += 42) {
    bwCtx.beginPath();
    bwCtx.moveTo(x, 0);
    bwCtx.lineTo(x, 512);
    bwCtx.stroke();
  }
  bwCtx.fillStyle = '#134e3a';
  bwCtx.fillRect(0, 488, 512, 24);
  const bathroomWallMap = track(configureColorTex(bathWallCanvas, maxAnisotropy, 1, 1));

  // 3. Corridor Linoleum Checkerboard Floor
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fCtx = floorCanvas.getContext('2d')!;
  const tile = 64;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const even = (row + col) % 2 === 0;
      fCtx.fillStyle = even ? '#d5ccb4' : '#8b9d8b';
      fCtx.fillRect(col * tile, row * tile, tile, tile);
      // Slight speckled terrazzo fleck
      fCtx.fillStyle = even ? 'rgba(130,120,100,0.16)' : 'rgba(240,245,235,0.14)';
      for (let k = 0; k < 10; k++) {
        fCtx.fillRect(col * tile + ((k * 17) % 58), row * tile + ((k * 29) % 58), 4, 4);
      }
    }
  }
  fCtx.strokeStyle = 'rgba(40,48,42,0.22)';
  fCtx.lineWidth = 2;
  for (let i = 0; i <= 512; i += tile) {
    fCtx.beginPath();
    fCtx.moveTo(i, 0);
    fCtx.lineTo(i, 512);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(0, i);
    fCtx.lineTo(512, i);
    fCtx.stroke();
  }
  const corridorFloorMap = track(configureColorTex(floorCanvas, maxAnisotropy, 12, 10));

  // 4. Classroom Warm Parquet / Terrazzo Floor
  const classFloorCanvas = document.createElement('canvas');
  classFloorCanvas.width = 256;
  classFloorCanvas.height = 256;
  const cfCtx = classFloorCanvas.getContext('2d')!;
  cfCtx.fillStyle = '#c4a67d';
  cfCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 64) {
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      cfCtx.fillStyle = (x + y) % 64 === 0 ? '#b79468' : '#caa97f';
      cfCtx.fillRect((x + offset) % 256, y, 62, 30);
    }
  }
  const classroomFloorMap = track(configureColorTex(classFloorCanvas, maxAnisotropy, 3, 3));

  // 5. Bathroom Floor (crisp green/white mosaic tile)
  const bathFloorCanvas = document.createElement('canvas');
  bathFloorCanvas.width = 256;
  bathFloorCanvas.height = 256;
  const bfCtx = bathFloorCanvas.getContext('2d')!;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      bfCtx.fillStyle = (r + c) % 2 === 0 ? '#e6faf0' : '#a7e3c5';
      bfCtx.fillRect(c * 32, r * 32, 32, 32);
    }
  }
  const bathroomFloorMap = track(configureColorTex(bathFloorCanvas, maxAnisotropy, 4, 6));

  // 6. Acoustic Drop Ceiling Tiles
  const ceilCanvas = document.createElement('canvas');
  ceilCanvas.width = 256;
  ceilCanvas.height = 256;
  const cCtx = ceilCanvas.getContext('2d')!;
  cCtx.fillStyle = '#d8d7cd';
  cCtx.fillRect(0, 0, 256, 256);
  cCtx.strokeStyle = '#9aa09a';
  cCtx.lineWidth = 4;
  cCtx.strokeRect(2, 2, 124, 124);
  cCtx.strokeRect(130, 2, 124, 124);
  cCtx.strokeRect(2, 130, 124, 124);
  cCtx.strokeRect(130, 130, 124, 124);
  const ceilingMap = track(configureColorTex(ceilCanvas, maxAnisotropy, 12, 10));

  // 7. Classroom Green Chalkboard with Brazilian Math Diagrams
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 512;
  boardCanvas.height = 256;
  const bCtx = boardCanvas.getContext('2d')!;
  bCtx.fillStyle = '#1b4332';
  bCtx.fillRect(0, 0, 512, 256);
  // Chalk dust smear
  bCtx.fillStyle = 'rgba(255,255,255,0.06)';
  bCtx.fillRect(24, 24, 464, 208);
  bCtx.strokeStyle = '#f1f5f0';
  bCtx.fillStyle = '#f1f5f0';
  bCtx.lineWidth = 3;
  bCtx.font = 'bold 22px monospace';
  bCtx.fillText('MATEMÁTICA — ENSINO MÉDIO', 30, 44);
  // Cube wireframe
  bCtx.strokeRect(42, 84, 66, 66);
  bCtx.strokeRect(64, 64, 66, 66);
  bCtx.beginPath();
  bCtx.moveTo(42, 84);
  bCtx.lineTo(64, 64);
  bCtx.moveTo(108, 84);
  bCtx.lineTo(130, 64);
  bCtx.moveTo(42, 150);
  bCtx.lineTo(64, 130);
  bCtx.moveTo(108, 150);
  bCtx.lineTo(130, 130);
  bCtx.stroke();
  bCtx.font = '18px monospace';
  bCtx.fillText('V = a³', 56, 185);
  // Probability formula
  bCtx.fillText('P(E) = fav / total', 180, 110);
  bCtx.fillText('V = π · r² · h', 180, 155);
  // Mini bar chart
  bCtx.fillStyle = '#a7f3d0';
  bCtx.fillRect(390, 145, 20, 40);
  bCtx.fillRect(418, 115, 20, 70);
  bCtx.fillRect(446, 130, 20, 55);
  bCtx.strokeRect(382, 95, 96, 92);
  const chalkboardMap = track(configureColorTex(boardCanvas, maxAnisotropy, 1, 1));

  // 8. Courtyard Window Wall (plaster frame with warm twilight school window panes)
  const winCanvas = document.createElement('canvas');
  winCanvas.width = 512;
  winCanvas.height = 512;
  const wiCtx = winCanvas.getContext('2d')!;
  wiCtx.drawImage(wallCanvas, 0, 0);
  // Window opening frame
  wiCtx.fillStyle = '#2d3a36';
  wiCtx.fillRect(42, 64, 428, 210);
  const skyGrad = wiCtx.createLinearGradient(0, 74, 0, 264);
  skyGrad.addColorStop(0, '#4f6d82');
  skyGrad.addColorStop(0.65, '#8fa69d');
  skyGrad.addColorStop(1, '#d8b78e');
  wiCtx.fillStyle = skyGrad;
  wiCtx.fillRect(54, 76, 404, 186);
  // Window mullions
  wiCtx.fillStyle = '#33413d';
  wiCtx.fillRect(184, 76, 10, 186);
  wiCtx.fillRect(320, 76, 10, 186);
  wiCtx.fillRect(54, 162, 404, 10);
  const windowWallMap = track(configureColorTex(winCanvas, maxAnisotropy, 1, 1));

  // 9. Soft Radial Contact Shadow Disc
  const shadCanvas = document.createElement('canvas');
  shadCanvas.width = 128;
  shadCanvas.height = 128;
  const sCtx = shadCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.65)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = track(configureColorTex(shadCanvas, 1, 1, 1));

  // 10. Brazilian School Pátio Floor (terracotta & concrete interlocking courtyard pavers)
  const patioCanvas = document.createElement('canvas');
  patioCanvas.width = 512;
  patioCanvas.height = 512;
  const pCtx = patioCanvas.getContext('2d')!;
  pCtx.fillStyle = '#8b8e84';
  pCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const alt = (r + c) % 2 === 0;
      pCtx.fillStyle = alt ? '#9aa095' : '#7f877d';
      pCtx.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
    }
  }
  pCtx.strokeStyle = 'rgba(245, 240, 220, 0.45)';
  pCtx.lineWidth = 4;
  pCtx.strokeRect(18, 18, 476, 476);
  const patioFloorMap = track(configureColorTex(patioCanvas, maxAnisotropy, 3, 6));

  return {
    corridorWallMap,
    corridorWallBump,
    bathroomWallMap,
    corridorFloorMap,
    classroomFloorMap,
    bathroomFloorMap,
    patioFloorMap,
    ceilingMap,
    chalkboardMap,
    windowWallMap,
    contactShadowMap,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}

/**
 * Generates crisp procedural sign plaques mounted above school doors & staircases.
 */
export function createSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  textColor: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = textColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 128);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 46px "Space Grotesk", sans-serif';
  ctx.fillText(title, 256, subtitle ? 56 : 74);

  if (subtitle) {
    ctx.font = 'bold 24px "Space Grotesk", sans-serif';
    ctx.fillText(subtitle, 256, 104);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Loads the user's exact uploaded teacher sprite image and flood-fills any outer white
 * background pixels to transparent while preserving internal whites (bunny eyes, belly, socks).
 */
export function loadTeacherCutoutTexture(
  imageUrl: string,
  onReady: (texture: THREE.CanvasTexture, aspect: number) => void,
): void {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const w = img.naturalWidth || 512;
    const h = img.naturalHeight || 768;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Check if corners are opaque white (if already transparent, skip flood fill!)
    const cornerAlpha = data[3];
    const isCornerWhite =
      cornerAlpha > 200 && data[0] > 235 && data[1] > 235 && data[2] > 235;

    if (isCornerWhite) {
      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      const pushIfWhite = (px: number, py: number) => {
        const idx = py * w + px;
        if (visited[idx]) return;
        const off = idx * 4;
        const r = data[off];
        const g = data[off + 1];
        const b = data[off + 2];
        const a = data[off + 3];
        if (a < 25 || (r > 236 && g > 236 && b > 236)) {
          visited[idx] = 1;
          queue[tail++] = idx;
        }
      };

      for (let x = 0; x < w; x++) {
        pushIfWhite(x, 0);
        pushIfWhite(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        pushIfWhite(0, y);
        pushIfWhite(w - 1, y);
      }

      while (head < tail) {
        const idx = queue[head++];
        const off = idx * 4;
        data[off + 3] = 0;
        const px = idx % w;
        const py = (idx - px) / w;
        if (px > 0) pushIfWhite(px - 1, py);
        if (px < w - 1) pushIfWhite(px + 1, py);
        if (py > 0) pushIfWhite(px, py - 1);
        if (py < h - 1) pushIfWhite(px, py + 1);
      }
      ctx.putImageData(imgData, 0, 0);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter; // preserves authentic crisp retro-3D Baldi aesthetic!
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    onReady(tex, w / h);
  };
  img.src = imageUrl;
}

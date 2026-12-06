import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D Canvas context unavailable');
  }
  return [canvas, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  options: { colorSpace?: THREE.ColorSpace; repeatX?: number; repeatY?: number } = {}
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = options.colorSpace ?? THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (options.repeatX || options.repeatY) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  }
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial ambient-occlusion contact shadow placed beneath each vehicle */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 122);
  grad.addColorStop(0, 'rgba(36, 28, 20, 0.42)');
  grad.addColorStop(0.55, 'rgba(36, 28, 20, 0.22)');
  grad.addColorStop(0.82, 'rgba(36, 28, 20, 0.06)');
  grad.addColorStop(1, 'rgba(36, 28, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return toTexture(canvas);
}

/** 1851 London Steam Locomotive — Riveted cast-iron boiler color & bump maps */
export function createBoilerRivetTextures(baseHex = '#3c5861'): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [cCanvas, cCtx] = makeCanvas(512, 256);
  const [bCanvas, bCtx] = makeCanvas(512, 256);

  // Color base with subtle brushed metal grain
  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 2) {
    cCtx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
    cCtx.fillRect(0, y, 512, 1);
  }

  // Bump base
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 256);

  // Vertical plate seams & rivet lines
  const seams = [64, 192, 320, 448];
  for (const sx of seams) {
    cCtx.fillStyle = 'rgba(18, 24, 27, 0.55)';
    cCtx.fillRect(sx - 1, 0, 3, 256);
    cCtx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    cCtx.fillRect(sx + 2, 0, 1, 256);

    bCtx.fillStyle = '#383838';
    bCtx.fillRect(sx - 1, 0, 3, 256);

    // Rivets flanking each seam
    for (let ry = 10; ry < 256; ry += 16) {
      for (const offset of [-9, 10]) {
        cCtx.fillStyle = 'rgba(220, 232, 236, 0.25)';
        cCtx.beginPath();
        cCtx.arc(sx + offset, ry, 2.5, 0, Math.PI * 2);
        cCtx.fill();

        const rg = bCtx.createRadialGradient(sx + offset, ry, 0.5, sx + offset, ry, 3.2);
        rg.addColorStop(0, '#ffffff');
        rg.addColorStop(1, '#808080');
        bCtx.fillStyle = rg;
        bCtx.beginPath();
        bCtx.arc(sx + offset, ry, 3.2, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  }

  return {
    map: toTexture(cCanvas),
    bumpMap: toTexture(bCanvas, { colorSpace: THREE.NoColorSpace }),
  };
}

/** 1851 Victorian brass nameplate texture ("1851 · LONDON") */
export function createLocomotivePlateTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#7e2a23';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#d4aa58';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 80);
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 224, 64);

  ctx.fillStyle = '#f3d48a';
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1851 · NO.4', 128, 50);
  return toTexture(canvas);
}

/** Rich oak wood plank texture (shared by Renaissance Caravel & Song Canal Boat decks/hulls) */
export function createWoodPlankTexture(
  baseHex = '#9e764d',
  seamHex = '#4b3320'
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [cCanvas, cCtx] = makeCanvas(256, 256);
  const [bCanvas, bCtx] = makeCanvas(256, 256);

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, 256, 256);

  const plankHeight = 32;
  for (let row = 0; row < 8; row++) {
    const y = row * plankHeight;
    // Slight per-plank tonal variation
    cCtx.fillStyle = row % 2 === 0 ? 'rgba(255,244,224,0.06)' : 'rgba(30,18,10,0.07)';
    cCtx.fillRect(0, y, 256, plankHeight);

    // Subtle wood grain fibers
    for (let g = 0; g < 6; g++) {
      cCtx.strokeStyle = g % 2 === 0 ? 'rgba(60,36,18,0.09)' : 'rgba(255,240,210,0.06)';
      cCtx.lineWidth = 1;
      cCtx.beginPath();
      cCtx.moveTo(0, y + 4 + g * 4.5);
      cCtx.bezierCurveTo(85, y + 2 + g * 4.5, 170, y + 7 + g * 4.5, 256, y + 4 + g * 4.5);
      cCtx.stroke();
    }

    // Horizontal caulked plank seam
    cCtx.fillStyle = seamHex;
    cCtx.fillRect(0, y, 256, 2);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(0, y, 256, 2);

    // Staggered vertical plank butt joints
    const jointX = ((row * 97 + 40) % 210) + 22;
    cCtx.fillRect(jointX, y, 2, plankHeight);
    bCtx.fillRect(jointX, y, 2, plankHeight);
  }

  return {
    map: toTexture(cCanvas, { repeatX: 2, repeatY: 2 }),
    bumpMap: toTexture(bCanvas, { colorSpace: THREE.NoColorSpace, repeatX: 2, repeatY: 2 }),
  };
}

/** 1500 Florence Caravel — Woven linen sail with stitch panels & Florentine crimson compass cross */
export function createRenaissanceSailTexture(accentHex = '#a8473c'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);

  // Warm weathered sailcloth gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#faf0da');
  grad.addColorStop(0.6, '#f4e6c8');
  grad.addColorStop(1, '#e6d3b0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Fine woven linen cross-hatch
  ctx.strokeStyle = 'rgba(130, 102, 68, 0.09)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Horizontal & vertical cloth panel seams
  ctx.strokeStyle = 'rgba(116, 86, 54, 0.28)';
  ctx.lineWidth = 2;
  for (const x of [128, 256, 384]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (const y of [170, 340]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Decorative Renaissance compass-cross emblem in Florentine terracotta crimson
  ctx.save();
  ctx.translate(256, 256);

  // Outer brass-ochre navigational circle
  ctx.strokeStyle = 'rgba(168, 125, 58, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 146, 0, Math.PI * 2);
  ctx.stroke();

  // Flared Renaissance maritime cross
  ctx.fillStyle = accentHex;
  for (let k = 0; k < 4; k++) {
    ctx.save();
    ctx.rotate((k * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-22, -46);
    ctx.lineTo(-42, -134);
    ctx.lineTo(0, -112);
    ctx.lineTo(42, -134);
    ctx.lineTo(22, -46);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Center gold rosette
  ctx.fillStyle = '#faf0da';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  // Top & bottom crimson trim bands
  ctx.fillStyle = 'rgba(168, 71, 60, 0.72)';
  ctx.fillRect(0, 16, 512, 12);
  ctx.fillRect(0, 484, 512, 12);

  return toTexture(canvas);
}

/** 1082 Northern Song — Woven Bamboo Canopy (乌篷) color & bump textures */
export function createBambooWeaveTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [cCanvas, cCtx] = makeCanvas(256, 256);
  const [bCanvas, bCtx] = makeCanvas(256, 256);

  cCtx.fillStyle = '#333e3a';
  cCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#555555';
  bCtx.fillRect(0, 0, 256, 256);

  const cell = 16;
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      const over = ((x / cell + y / cell) & 1) === 0;
      cCtx.fillStyle = over ? '#45544e' : '#2a332f';
      cCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      cCtx.fillStyle = over ? 'rgba(182, 206, 196, 0.14)' : 'rgba(15, 20, 18, 0.25)';
      if (over) {
        cCtx.fillRect(x + 2, y + 4, cell - 4, 3);
      } else {
        cCtx.fillRect(x + 4, y + 2, 3, cell - 4);
      }

      bCtx.fillStyle = over ? '#d0d0d0' : '#787878';
      bCtx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
    }
  }

  return {
    map: toTexture(cCanvas, { repeatX: 3, repeatY: 2 }),
    bumpMap: toTexture(bCanvas, { colorSpace: THREE.NoColorSpace, repeatX: 3, repeatY: 2 }),
  };
}

/** 1082 Northern Song — Warm glowing wooden lattice cabin window */
export function createSongWindowLatticeTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#ffe3a3');
  grad.addColorStop(0.55, '#f4b55c');
  grad.addColorStop(1, '#d87d36');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Dark timber Song window mullions (步步锦格栅)
  ctx.strokeStyle = '#4a2b1a';
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.lineWidth = 4;
  for (const x of [64, 128, 192]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (const y of [42, 86]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  // Delicate inner fret squares
  ctx.lineWidth = 2.5;
  for (let col = 0; col < 4; col++) {
    ctx.strokeRect(col * 64 + 16, 14, 32, 100);
  }
  return toTexture(canvas);
}

/** 1082 Northern Song — Warm glowing ribbed paper lantern texture */
export function createSongLanternTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#e87638');
  grad.addColorStop(0.5, '#ffcb74');
  grad.addColorStop(1, '#dc622e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Vertical fine bamboo lantern ribs
  ctx.strokeStyle = 'rgba(138, 42, 22, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }

  // Subtle classical seal character "汴" on front/back
  ctx.fillStyle = 'rgba(122, 28, 18, 0.72)';
  ctx.font = '700 42px "Noto Serif SC", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('汴', 64, 66);
  ctx.fillText('问', 192, 66);
  return toTexture(canvas);
}

/** BC 430 Athens — Classical Terracotta Chariot Frieze with Greek Key Meander */
export function createGreekMeanderTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 192);

  // Terracotta red-figure body
  ctx.fillStyle = '#b45c39';
  ctx.fillRect(0, 0, 512, 192);

  // Top & bottom dark obsidian frieze bands
  ctx.fillStyle = '#2c241e';
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillRect(0, 150, 512, 42);

  // Gold ochre Greek Key (Meander) motif along top and bottom bands
  const drawMeanderBand = (yBase: number) => {
    ctx.strokeStyle = '#e5be78';
    ctx.lineWidth = 3.5;
    const step = 32;
    for (let x = 0; x < 512; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, yBase + 24);
      ctx.lineTo(x + 22, yBase + 24);
      ctx.lineTo(x + 22, yBase + 6);
      ctx.lineTo(x + 8, yBase + 6);
      ctx.lineTo(x + 8, yBase + 16);
      ctx.lineTo(x + 15, yBase + 16);
      ctx.stroke();
    }
  };
  drawMeanderBand(6);
  drawMeanderBand(156);

  // Subtle classical laurel-wave pattern in center band
  ctx.fillStyle = 'rgba(44, 36, 30, 0.72)';
  for (let x = 24; x < 512; x += 48) {
    ctx.beginPath();
    ctx.ellipse(x, 96, 12, 6, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 16, 96, 12, 6, 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  return toTexture(canvas);
}

/** 2026 AI Era — Fine mineral-grain retro asphalt road texture */
export function createAsphaltTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [cCanvas, cCtx] = makeCanvas(256, 256);
  const [bCanvas, bCtx] = makeCanvas(256, 256);

  cCtx.fillStyle = '#575551';
  cCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  let seed = 2026;
  for (let i = 0; i < 4200; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = seed & 255;
    const y = (seed >>> 8) & 255;
    const tone = (seed >>> 16) & 63;
    const bright = tone > 34;
    cCtx.fillStyle = bright ? 'rgba(218, 212, 198, 0.14)' : 'rgba(28, 26, 24, 0.22)';
    cCtx.fillRect(x, y, 2, 2);
    bCtx.fillStyle = bright ? '#b4b4b4' : '#525252';
    bCtx.fillRect(x, y, 2, 2);
  }

  return {
    map: toTexture(cCanvas, { repeatX: 12, repeatY: 12 }),
    bumpMap: toTexture(bCanvas, { colorSpace: THREE.NoColorSpace, repeatX: 12, repeatY: 12 }),
  };
}

/** 1851 London — Crushed granite railway ballast texture */
export function createBallastTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [cCanvas, cCtx] = makeCanvas(256, 256);
  const [bCanvas, bCtx] = makeCanvas(256, 256);

  cCtx.fillStyle = '#5c5853';
  cCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, 256, 256);

  let seed = 1851;
  const stones = ['#7a746c', '#69645e', '#4c4945', '#8a8278', '#3e3c39'];
  for (let i = 0; i < 1600; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = seed & 255;
    const y = (seed >>> 8) & 255;
    const r = 1.5 + ((seed >>> 16) % 3);
    cCtx.fillStyle = stones[(seed >>> 20) % stones.length];
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = (seed >>> 22) & 1 ? '#cccccc' : '#4a4a4a';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: toTexture(cCanvas, { repeatX: 14, repeatY: 14 }),
    bumpMap: toTexture(bCanvas, { colorSpace: THREE.NoColorSpace, repeatX: 14, repeatY: 14 }),
  };
}

/** 1851 London — Damp Victorian cobblestone promenade texture */
export function createCobblestoneTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [cCanvas, cCtx] = makeCanvas(256, 256);
  const [bCanvas, bCtx] = makeCanvas(256, 256);

  cCtx.fillStyle = '#4f4c48';
  cCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, 256, 256);

  const rowH = 16;
  const colW = 24;
  let seed = 8851;
  for (let row = 0; row < 16; row++) {
    const offset = (row % 2) * (colW / 2);
    for (let col = -1; col < 12; col++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const shade = 122 + ((seed >>> 20) % 28);
      cCtx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
      cCtx.fillRect(col * colW + offset + 2, row * rowH + 2, colW - 3, rowH - 3);
      bCtx.fillStyle = '#c8c8c8';
      bCtx.fillRect(col * colW + offset + 2, row * rowH + 2, colW - 3, rowH - 3);
    }
  }

  return {
    map: toTexture(cCanvas, { repeatX: 10, repeatY: 10 }),
    bumpMap: toTexture(bCanvas, { colorSpace: THREE.NoColorSpace, repeatX: 10, repeatY: 10 }),
  };
}

/** 1500 Florence & 1082 Northern Song — Seamless toroidal stylized water surface texture */
export function createWaterSurfaceTexture(
  deepHex: string,
  midHex: string,
  highlightHex: string
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = deepHex;
  ctx.fillRect(0, 0, 512, 512);

  let seed = 1500;
  for (let i = 0; i < 240; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = seed % 512;
    const y = (seed >>> 9) % 512;
    const w = 24 + ((seed >>> 18) % 54);
    ctx.strokeStyle = i % 3 === 0 ? highlightHex : midHex;
    ctx.lineWidth = i % 3 === 0 ? 1.5 : 3;
    ctx.globalAlpha = i % 3 === 0 ? 0.22 : 0.3;
    // Draw across tile boundary so horizontal/vertical tiling is 100% seamless
    for (const ox of [0, -512, 512]) {
      if (x + ox + w < 0 || x + ox > 512) continue;
      ctx.beginPath();
      ctx.moveTo(x + ox, y);
      ctx.quadraticCurveTo(x + ox + w * 0.5, y - 4, x + ox + w, y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  return toTexture(canvas, { repeatX: 6, repeatY: 6 });
}

/** BC 430 Athens — Sun-warmed veined Pentelic marble flagstone texture */
export function createMarbleFlagstoneTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [cCanvas, cCtx] = makeCanvas(256, 256);
  const [bCanvas, bCtx] = makeCanvas(256, 256);

  cCtx.fillStyle = '#e7dec9';
  cCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#b0b0b0';
  bCtx.fillRect(0, 0, 256, 256);

  // Delicate warm marble veining
  let seed = 430;
  for (let v = 0; v < 26; v++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const sx = seed % 256;
    const sy = (seed >>> 8) % 256;
    cCtx.strokeStyle = 'rgba(170, 152, 122, 0.22)';
    cCtx.lineWidth = 1.5;
    cCtx.beginPath();
    cCtx.moveTo(sx, sy);
    cCtx.bezierCurveTo(sx + 40, sy + 18, sx + 75, sy - 20, sx + 120, sy + 12);
    cCtx.stroke();
  }

  // Flagstone coursing seams
  cCtx.strokeStyle = 'rgba(162, 144, 114, 0.45)';
  cCtx.lineWidth = 2;
  bCtx.strokeStyle = '#484848';
  bCtx.lineWidth = 2;
  for (let y = 0; y < 256; y += 64) {
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(256, y);
    cCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(256, y);
    bCtx.stroke();
    const offset = ((y / 64) % 2) * 42;
    for (let x = offset; x < 256; x += 84) {
      cCtx.beginPath();
      cCtx.moveTo(x, y);
      cCtx.lineTo(x, y + 64);
      cCtx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x, y + 64);
      bCtx.stroke();
    }
  }

  return {
    map: toTexture(cCanvas, { repeatX: 9, repeatY: 9 }),
    bumpMap: toTexture(bCanvas, { colorSpace: THREE.NoColorSpace, repeatX: 9, repeatY: 9 }),
  };
}

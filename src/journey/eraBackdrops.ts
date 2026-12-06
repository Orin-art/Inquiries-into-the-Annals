/**
 * Period-authentic procedural fine-art background illustrations for each of the 5 eras.
 * Each illustration is cached once per resize onto an offscreen canvas and clipped
 * cleanly by the rotating diagonal sweep wedge in palette.ts.
 *
 * Order matches JOURNEY_ERAS:
 *   0: 2026 AI Era (Architectural blueprint grid, neural constellation & minimalist skyline)
 *   1: 1851 London (Victorian copperplate gears, Crystal Palace arches & foggy skyline)
 *   2: 1500 Florence (Renaissance Portolan compass rose, rhumb lines & Duomo sketch)
 *   3: 1082 Northern Song (Song misty ink-wash mountains, Bianjing bridge, clouds & woodblock rules)
 *   4: BC 430 Athens (Classical Parthenon pediment elevation, Greek Key meander & olive branches)
 */

function drawAiEraBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const ink = 'rgba(42, 74, 134, 0.14)';
  const inkSoft = 'rgba(42, 74, 134, 0.075)';
  const accent = 'rgba(50, 88, 155, 0.22)';

  ctx.save();

  // 1. Subtle architectural blueprint coordinate grid on right & top expanses
  ctx.strokeStyle = inkSoft;
  ctx.lineWidth = 1;
  const step = Math.max(48, Math.round(Math.min(w, h) / 14));
  for (let x = step; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // 2. Neural constellation / latent space graph sweeping gracefully in upper-right & lower-right
  const nodes: Array<[number, number, number]> = [
    [w * 0.46, h * 0.16, 4],
    [w * 0.56, h * 0.12, 3],
    [w * 0.65, h * 0.2, 5.5],
    [w * 0.77, h * 0.14, 4],
    [w * 0.88, h * 0.22, 6],
    [w * 0.94, h * 0.12, 3.5],
    [w * 0.72, h * 0.29, 3.5],
    [w * 0.86, h * 0.36, 4.5],
    [w * 0.52, h * 0.86, 4],
    [w * 0.64, h * 0.91, 5],
    [w * 0.78, h * 0.85, 4],
    [w * 0.9, h * 0.78, 5],
  ];

  const edges: Array<[number, number]> = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5],
    [0, 2], [2, 6], [6, 3], [6, 7], [4, 7],
    [8, 9], [9, 10], [10, 11], [8, 10],
  ];

  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.1;
  for (const [a, b] of edges) {
    const [x1, y1] = nodes[a];
    const [x2, y2] = nodes[b];
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 18, x2, y2);
    ctx.stroke();
  }

  for (const [nx, ny, nr] of nodes) {
    ctx.beginPath();
    ctx.arc(nx, ny, nr * 2.4, 0, Math.PI * 2);
    ctx.strokeStyle = inkSoft;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(nx, ny, nr, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }

  // 3. Minimalist modern architectural skyline silhouette along bottom-right horizon
  ctx.strokeStyle = ink;
  ctx.fillStyle = 'rgba(42, 74, 134, 0.045)';
  ctx.lineWidth = 1.1;
  const baseY = h;
  const buildings: Array<[number, number, number]> = [
    [w * 0.48, 36, 62],
    [w * 0.52, 28, 98],
    [w * 0.56, 44, 54],
    [w * 0.63, 30, 118],
    [w * 0.67, 52, 74],
    [w * 0.75, 34, 136],
    [w * 0.79, 42, 86],
    [w * 0.85, 32, 108],
    [w * 0.91, 48, 68],
  ];
  for (const [bx, bw, bh] of buildings) {
    ctx.fillRect(bx, baseY - bh, bw, bh);
    ctx.strokeRect(bx, baseY - bh, bw, bh);
  }

  // 4. Subtle engineering corner crosshairs & coordinate caption
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  for (const [cx, cy] of [[w * 0.94, h * 0.14], [w * 0.45, h * 0.15]]) {
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy);
    ctx.lineTo(cx + 8, cy);
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx, cy + 8);
    ctx.stroke();
  }

  ctx.restore();
}

function drawGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  teeth: number
) {
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a1 = (i / teeth) * Math.PI * 2;
    const a2 = ((i + 0.32) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.5) / teeth) * Math.PI * 2;
    const a4 = ((i + 0.82) / teeth) * Math.PI * 2;
    if (i === 0) ctx.moveTo(cx + Math.cos(a1) * innerR, cy + Math.sin(a1) * innerR);
    else ctx.lineTo(cx + Math.cos(a1) * innerR, cy + Math.sin(a1) * innerR);
    ctx.lineTo(cx + Math.cos(a2) * outerR, cy + Math.sin(a2) * outerR);
    ctx.lineTo(cx + Math.cos(a3) * outerR, cy + Math.sin(a3) * outerR);
    ctx.lineTo(cx + Math.cos(a4) * innerR, cy + Math.sin(a4) * innerR);
  }
  ctx.closePath();
  ctx.stroke();

  // Inner rim & spokes
  ctx.beginPath();
  ctx.arc(cx, cy, innerR * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, innerR * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  for (let s = 0; s < 6; s++) {
    const sa = (s / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(sa) * innerR * 0.24, cy + Math.sin(sa) * innerR * 0.24);
    ctx.lineTo(cx + Math.cos(sa) * innerR * 0.72, cy + Math.sin(sa) * innerR * 0.72);
    ctx.stroke();
  }
}

function drawLondon1851Backdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const ink = 'rgba(56, 78, 86, 0.16)';
  const inkSoft = 'rgba(56, 78, 86, 0.08)';
  const fillWash = 'rgba(56, 78, 86, 0.045)';

  ctx.save();

  // 1. Soft Victorian coal-fog radial mist washes
  const fog1 = ctx.createRadialGradient(w * 0.72, h * 0.26, 20, w * 0.72, h * 0.26, w * 0.36);
  fog1.addColorStop(0, 'rgba(252, 249, 242, 0.42)');
  fog1.addColorStop(1, 'rgba(252, 249, 242, 0)');
  ctx.fillStyle = fog1;
  ctx.fillRect(0, 0, w, h);

  // 2. Interlocking Victorian clockwork escapement gears (upper-right & lower-right)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.25;
  const g1x = w * 0.87;
  const g1y = h * 0.2;
  const g1r = Math.min(w, h) * 0.135;
  drawGear(ctx, g1x, g1y, g1r, g1r * 0.86, 20);
  drawGear(ctx, g1x - g1r * 1.48, g1y + g1r * 0.65, g1r * 0.64, g1r * 0.54, 14);
  drawGear(ctx, w * 0.49, h * 0.14, g1r * 0.56, g1r * 0.47, 12);

  // 3. Crystal Palace 1851 Iron-and-Glass Vaulted Exhibition Arch Elevation along upper-middle & lower horizon
  ctx.strokeStyle = ink;
  ctx.fillStyle = fillWash;
  ctx.lineWidth = 1.1;
  const palaceBaseY = h * 0.94;
  const palaceLeft = w * 0.44;
  const palaceW = w * 0.52;
  const bayCount = 8;
  const bayW = palaceW / bayCount;

  // Baseline & central Crystal Palace transept glass barrel vault
  ctx.beginPath();
  ctx.moveTo(palaceLeft, palaceBaseY);
  ctx.lineTo(palaceLeft + palaceW, palaceBaseY);
  ctx.stroke();

  const centerX = palaceLeft + palaceW * 0.5;
  const vaultR = bayW * 1.5;
  ctx.beginPath();
  ctx.arc(centerX, palaceBaseY - 70, vaultR, Math.PI, 0);
  ctx.lineTo(centerX + vaultR, palaceBaseY);
  ctx.lineTo(centerX - vaultR, palaceBaseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Repeating iron-framed glass bays
  for (let i = 0; i < bayCount; i++) {
    const bx = palaceLeft + i * bayW;
    ctx.strokeRect(bx, palaceBaseY - 68, bayW, 68);
    ctx.beginPath();
    ctx.arc(bx + bayW / 2, palaceBaseY - 40, bayW * 0.34, Math.PI, 0);
    ctx.stroke();
  }

  // 4. Delicate Victorian copperplate diagonal engraving hatching in far right margin
  ctx.strokeStyle = inkSoft;
  ctx.lineWidth = 0.8;
  for (let y = h * 0.08; y < h * 0.34; y += 9) {
    ctx.beginPath();
    ctx.moveTo(w * 0.92, y);
    ctx.lineTo(w * 0.985, y - 16);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFlorence1500Backdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sanguine = 'rgba(164, 78, 66, 0.16)';
  const goldInk = 'rgba(166, 124, 58, 0.17)';
  const softInk = 'rgba(164, 78, 66, 0.075)';

  ctx.save();

  // 1. Grand Renaissance Portolan Compass Rose in upper-right sky
  const cx = w * 0.86;
  const cy = h * 0.21;
  const R = Math.min(w, h) * 0.16;

  // Radiating Portolan rhumb lines (航海风向线) across the entire parchment
  ctx.strokeStyle = softInk;
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * w * 0.9, cy + Math.sin(a) * w * 0.9);
    ctx.stroke();
  }

  // Concentric astrolabe degree rings
  ctx.strokeStyle = goldInk;
  ctx.lineWidth = 1.25;
  for (const r of [R, R * 0.88, R * 0.38]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * 0.88, cy + Math.sin(a) * R * 0.88);
    ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    ctx.stroke();
  }

  // 8-point compass star
  ctx.strokeStyle = sanguine;
  ctx.fillStyle = 'rgba(164, 78, 66, 0.09)';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? R * 0.86 : R * 0.56;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a - 0.14) * len * 0.28, cy + Math.sin(a - 0.14) * len * 0.28);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.lineTo(cx + Math.cos(a + 0.14) * len * 0.28, cy + Math.sin(a + 0.14) * len * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 2. Brunelleschi's Duomo (圣母百花大教堂穹顶) red-chalk architectural elevation sketch at lower-right
  const dx = w * 0.68;
  const dy = h * 0.96;
  const dw = Math.min(w, h) * 0.19;
  ctx.strokeStyle = sanguine;
  ctx.fillStyle = 'rgba(164, 78, 66, 0.045)';
  ctx.lineWidth = 1.2;

  // Octagonal drum with circular oculi windows
  ctx.strokeRect(dx - dw * 0.55, dy - 64, dw * 1.1, 64);
  for (const ox of [-dw * 0.34, 0, dw * 0.34]) {
    ctx.beginPath();
    ctx.arc(dx + ox, dy - 34, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Pointed Renaissance dome ribs & lantern cupola
  ctx.beginPath();
  ctx.moveTo(dx - dw * 0.55, dy - 64);
  ctx.quadraticCurveTo(dx - dw * 0.42, dy - 148, dx - dw * 0.1, dy - 178);
  ctx.lineTo(dx + dw * 0.1, dy - 178);
  ctx.quadraticCurveTo(dx + dw * 0.42, dy - 148, dx + dw * 0.55, dy - 64);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Rib lines
  for (const frac of [-0.24, 0, 0.24]) {
    ctx.beginPath();
    ctx.moveTo(dx + dw * frac, dy - 64);
    ctx.quadraticCurveTo(dx + dw * frac * 0.72, dy - 138, dx + dw * frac * 0.18, dy - 178);
    ctx.stroke();
  }
  // Lantern cupola spire
  ctx.strokeRect(dx - 11, dy - 208, 22, 30);
  ctx.beginPath();
  ctx.moveTo(dx - 13, dy - 208);
  ctx.lineTo(dx, dy - 230);
  ctx.lineTo(dx + 13, dy - 208);
  ctx.stroke();

  // 3. Dashed sea-voyage route curve sweeping toward lower-right
  ctx.save();
  ctx.setLineDash([6, 7]);
  ctx.strokeStyle = goldInk;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(w * 0.44, h * 0.16);
  ctx.bezierCurveTo(w * 0.58, h * 0.08, w * 0.74, h * 0.28, w * 0.96, h * 0.34);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawNorthernSongBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();

  // 1. Subtle Song Dynasty woodblock vertical ruling lines (乌丝栏) in upper-right margin
  ctx.strokeStyle = 'rgba(69, 118, 104, 0.09)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    const rx = w * 0.965 - i * 24;
    ctx.beginPath();
    ctx.moveTo(rx, h * 0.1);
    ctx.lineTo(rx, h * 0.42);
    ctx.stroke();
  }

  // 2. Layered Northern Song ink-wash misty mountains (青绿水墨远山叠翠)
  const drawMountainLayer = (
    yBase: number,
    peaks: Array<[number, number]>,
    topColor: string,
    bottomColor: string
  ) => {
    const grad = ctx.createLinearGradient(0, yBase - 180, 0, h);
    grad.addColorStop(0, topColor);
    grad.addColorStop(0.65, bottomColor);
    grad.addColorStop(1, 'rgba(69, 118, 104, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(w * 0.35, h);
    ctx.lineTo(w * 0.35, yBase);
    for (let i = 0; i < peaks.length; i++) {
      const [px, py] = peaks[i];
      if (i === 0) {
        ctx.quadraticCurveTo(w * 0.4, yBase - 20, px, py);
      } else {
        const [prevX, prevY] = peaks[i - 1];
        ctx.quadraticCurveTo((prevX + px) / 2, (prevY + py) / 2 - 14, px, py);
      }
    }
    ctx.lineTo(w, yBase + 25);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  };

  // Far pale mountain ridge
  drawMountainLayer(
    h * 0.86,
    [
      [w * 0.46, h * 0.74],
      [w * 0.58, h * 0.67],
      [w * 0.7, h * 0.73],
      [w * 0.84, h * 0.62],
      [w * 0.96, h * 0.72],
    ],
    'rgba(69, 118, 104, 0.14)',
    'rgba(69, 118, 104, 0.04)'
  );

  // Nearer celadon ridge
  drawMountainLayer(
    h * 0.92,
    [
      [w * 0.5, h * 0.84],
      [w * 0.64, h * 0.78],
      [w * 0.78, h * 0.83],
      [w * 0.92, h * 0.74],
    ],
    'rgba(58, 96, 86, 0.16)',
    'rgba(58, 96, 86, 0.05)'
  );

  // 3. Delicate Song Rainbow Bridge (汴京虹桥) & Distant Pagoda Spire in upper-right mist
  ctx.strokeStyle = 'rgba(62, 102, 91, 0.2)';
  ctx.lineWidth = 1.25;
  const px = w * 0.85;
  const py = h * 0.28;
  // Five-tier slender Song pagoda silhouette
  for (let tier = 0; tier < 5; tier++) {
    const tw = 26 - tier * 3.8;
    const ty = py - tier * 15;
    ctx.beginPath();
    ctx.moveTo(px - tw, ty);
    ctx.quadraticCurveTo(px, ty - 9, px + tw, ty);
    ctx.stroke();
    ctx.strokeRect(px - tw * 0.55, ty, tw * 1.1, 10);
  }
  ctx.beginPath();
  ctx.moveTo(px, py - 74);
  ctx.lineTo(px, py - 92);
  ctx.stroke();

  // Flowing Song ink clouds (卷云纹)
  ctx.strokeStyle = 'rgba(69, 118, 104, 0.15)';
  ctx.lineWidth = 1.3;
  for (const [cx, cy, s] of [[w * 0.56, h * 0.16, 1], [w * 0.74, h * 0.19, 0.85]]) {
    ctx.beginPath();
    ctx.moveTo(cx - 48 * s, cy);
    ctx.bezierCurveTo(cx - 28 * s, cy - 16 * s, cx - 4 * s, cy - 14 * s, cx + 12 * s, cy - 2 * s);
    ctx.bezierCurveTo(cx + 28 * s, cy - 12 * s, cx + 52 * s, cy - 8 * s, cx + 68 * s, cy + 2 * s);
    ctx.stroke();
  }

  // 4. Tiny refined vermilion seal chop (朱文闲章 "汴") in upper-right margin
  const sx = w * 0.93;
  const sy = h * 0.13;
  ctx.strokeStyle = 'rgba(168, 60, 44, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(sx, sy, 26, 26);
  ctx.fillStyle = 'rgba(168, 60, 44, 0.36)';
  ctx.font = '700 15px "Noto Serif SC", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('汴', sx + 13, sy + 14);

  ctx.restore();
}

function drawAthensBC430Backdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bronze = 'rgba(155, 104, 52, 0.16)';
  const terracotta = 'rgba(166, 92, 56, 0.14)';
  const softGold = 'rgba(176, 128, 64, 0.08)';

  ctx.save();

  // 1. Aegean Sunburst Rays radiating gently from upper-right sky
  const sunX = w * 0.84;
  const sunY = h * 0.18;
  ctx.strokeStyle = softGold;
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 34, sunY + Math.sin(a) * 34);
    ctx.lineTo(sunX + Math.cos(a) * Math.min(w, h) * 0.36, sunY + Math.sin(a) * Math.min(w, h) * 0.36);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.strokeStyle = bronze;
  ctx.stroke();

  // 2. Classical Parthenon Pediment & Octastyle Temple Elevation (帕特农神庙线稿) in upper-right
  const tx = w * 0.72;
  const ty = h * 0.28;
  const tw = Math.min(w, h) * 0.24;
  ctx.strokeStyle = bronze;
  ctx.fillStyle = 'rgba(155, 104, 52, 0.04)';
  ctx.lineWidth = 1.2;

  // Pediment triangle & entablature
  ctx.beginPath();
  ctx.moveTo(tx - tw * 0.54, ty - 68);
  ctx.lineTo(tx, ty - 104);
  ctx.lineTo(tx + tw * 0.54, ty - 68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeRect(tx - tw * 0.5, ty - 68, tw, 12);
  // 8 slender Doric temple columns
  for (let c = 0; c < 8; c++) {
    const cx = tx - tw * 0.45 + (c / 7) * (tw * 0.9);
    ctx.strokeRect(cx - 4, ty - 56, 8, 56);
  }
  // Stepped temple stylobate
  ctx.strokeRect(tx - tw * 0.53, ty, tw * 1.06, 6);
  ctx.strokeRect(tx - tw * 0.56, ty + 6, tw * 1.12, 6);

  // 3. Classical Greek Key Meander (回纹) border band along bottom-right edge
  ctx.strokeStyle = terracotta;
  ctx.lineWidth = 1.4;
  const mY = h - 34;
  const step = 28;
  ctx.beginPath();
  ctx.moveTo(w * 0.42, mY - 6);
  ctx.lineTo(w * 0.96, mY - 6);
  ctx.moveTo(w * 0.42, mY + 20);
  ctx.lineTo(w * 0.96, mY + 20);
  ctx.stroke();

  for (let x = w * 0.44; x < w * 0.93; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, mY + 14);
    ctx.lineTo(x + 18, mY + 14);
    ctx.lineTo(x + 18, mY);
    ctx.lineTo(x + 6, mY);
    ctx.lineTo(x + 6, mY + 9);
    ctx.lineTo(x + 12, mY + 9);
    ctx.stroke();
  }

  // 4. Graceful olive branch botanical ink curve near lower-right
  ctx.strokeStyle = bronze;
  ctx.fillStyle = 'rgba(120, 137, 104, 0.14)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(w * 0.48, h * 0.91);
  ctx.quadraticCurveTo(w * 0.58, h * 0.85, w * 0.68, h * 0.89);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const t = 0.14 + i * 0.14;
    const lx = w * (0.48 + t * 0.2);
    const ly = h * (0.91 - Math.sin(t * Math.PI) * 0.04);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(i % 2 === 0 ? -0.55 : 0.6);
    ctx.beginPath();
    ctx.ellipse(0, i % 2 === 0 ? -9 : 9, 4.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawEraBackdropArtwork(
  ctx: CanvasRenderingContext2D,
  eraIndex: number,
  width: number,
  height: number
) {
  switch (eraIndex) {
    case 0:
      drawAiEraBackdrop(ctx, width, height);
      break;
    case 1:
      drawLondon1851Backdrop(ctx, width, height);
      break;
    case 2:
      drawFlorence1500Backdrop(ctx, width, height);
      break;
    case 3:
      drawNorthernSongBackdrop(ctx, width, height);
      break;
    case 4:
      drawAthensBC430Backdrop(ctx, width, height);
      break;
    default:
      break;
  }
}

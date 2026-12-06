import { drawEraBackdropArtwork } from './eraBackdrops';

/**
 * Scroll-driven elliptical color wheel with straight radial boundaries,
 * period-authentic fine-art backdrop illustrations per era, and fixed fine paper grain.
 */
export const PALETTE_SWEEP_START = -Math.PI / 2 - 1.15;

export interface PaletteController {
  canvas: HTMLCanvasElement;
  resize: () => void;
  draw: (
    stageFloat: number,
    originX: number,
    originY: number,
    roadRadius: number,
    reduced?: boolean
  ) => void;
  destroy: () => void;
}

export function createPalette(
  stage: HTMLElement,
  colors: string[],
  elevation: number
): PaletteController {
  const canvas = document.createElement('canvas');
  canvas.id = 'theme-palette';
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  const ctx = canvas.getContext('2d', { alpha: false });

  // Warm archival paper base (#F7EFDA) blended with each era's accent pigment
  const tint = (hex: string, paperAmount: number) => {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    const paper = [247, 239, 218];
    const rgb = [16, 8, 0].map((shift, i) =>
      Math.round(((n >> shift) & 255) * (1 - paperAmount) + paper[i] * paperAmount)
    );
    return `rgb(${rgb.join(',')})`;
  };

  const fills = colors.map((c) => tint(c, 0.82));

  // Deterministic, fixed fine paper grain (generated once so it never flickers)
  const paper = document.createElement('canvas');
  paper.width = 256;
  paper.height = 256;
  const paperCtx = paper.getContext('2d');
  let paperPattern: CanvasPattern | null = null;
  if (paperCtx && ctx) {
    const pixels = paperCtx.createImageData(256, 256);
    let seed = 4178;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const light = (seed >>> 24) > 127;
      const shade = light ? 255 : 44;
      pixels.data[i] = shade;
      pixels.data[i + 1] = shade;
      pixels.data[i + 2] = shade;
      pixels.data[i + 3] = 2 + ((seed >>> 16) % 5);
    }
    paperCtx.putImageData(pixels, 0, 0);
    paperPattern = ctx.createPattern(paper, 'repeat');
  }

  // Offscreen cached fine-art backdrop layer per era (re-rendered only on resize)
  const eraArtLayers: HTMLCanvasElement[] = colors.map(() => document.createElement('canvas'));

  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastKey = '';

  function rebuildEraArtLayers() {
    if (width <= 0 || height <= 0) return;
    eraArtLayers.forEach((layer, idx) => {
      layer.width = Math.max(1, Math.round(width * dpr));
      layer.height = Math.max(1, Math.round(height * dpr));
      const lctx = layer.getContext('2d');
      if (!lctx) return;
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.fillStyle = fills[idx];
      lctx.fillRect(0, 0, width, height);
      // Soft radial archival vignette so edges feel like museum print stock
      const vig = lctx.createRadialGradient(
        width * 0.52,
        height * 0.48,
        Math.min(width, height) * 0.18,
        width * 0.52,
        height * 0.48,
        Math.hypot(width, height) * 0.65
      );
      vig.addColorStop(0, 'rgba(255, 252, 244, 0.14)');
      vig.addColorStop(1, 'rgba(66, 52, 36, 0.065)');
      lctx.fillStyle = vig;
      lctx.fillRect(0, 0, width, height);

      drawEraBackdropArtwork(lctx, idx, width, height);
    });
  }

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    rebuildEraArtLayers();
    lastKey = '';
  }

  resize();

  function draw(
    stageFloat: number,
    originX: number,
    originY: number,
    roadRadius: number,
    reduced = false
  ) {
    if (!ctx || fills.length === 0) return;

    const maxIdx = fills.length - 1;
    const clamped = Math.max(0, Math.min(maxIdx, stageFloat));
    const displayVal = reduced ? Math.round(clamped) : clamped;

    const key = [
      displayVal.toFixed(4),
      Math.round(originX),
      Math.round(originY),
      Math.round(roadRadius),
      width,
      height,
    ].join(':');
    if (key === lastKey) return;
    lastKey = key;

    const baseIdx = Math.min(Math.floor(displayVal), Math.max(0, maxIdx - 1));
    const nextIdx = Math.min(baseIdx + 1, maxIdx);
    const localT = displayVal - baseIdx;

    // 1. Paint base era full-canvas artwork layer
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(eraArtLayers[baseIdx], 0, 0);

    const flatten = Math.sin(elevation);
    const radius =
      Math.hypot(
        Math.max(originX, width - originX),
        Math.max(originY, height - originY) / flatten
      ) * 1.18;

    const start = PALETTE_SWEEP_START;
    const sweepAngle = Math.PI * 2 * localT;
    const end = start + sweepAngle;

    // 2. Clip & composite next era's artwork layer strictly inside the diagonal sweep wedge
    if (localT >= 0.999) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(eraArtLayers[nextIdx], 0, 0);
    } else if (localT > 0.001) {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(originX, originY);
      ctx.scale(1, flatten);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(radius * Math.cos(start), radius * Math.sin(start));
      ctx.arc(0, 0, radius, start, end);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.clip();

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(eraArtLayers[nextIdx], 0, 0);
      ctx.restore();

      // Crisp luminous diagonal separator rotating with the wheel
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(originX, originY);
      ctx.scale(1, flatten);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(radius * Math.cos(end), radius * Math.sin(end));
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.42)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Subtle concentric orbital guide rings
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(originX, originY);
    ctx.scale(1, flatten);
    for (const factor of [1.08, 1.48, 1.92, 2.45]) {
      ctx.beginPath();
      ctx.arc(0, 0, roadRadius * factor, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.restore();

    // 4. Fixed fine paper grain overlay
    if (paperPattern) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = paperPattern;
      ctx.fillRect(0, 0, width, height);
    }
  }

  function destroy() {
    canvas.remove();
  }

  return { canvas, resize, draw, destroy };
}

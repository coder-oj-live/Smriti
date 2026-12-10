// Asset-generation script for Phase 8 branding (kept for re-runs if
// icon-source.png is ever replaced with an updated version of the logo).
//
// assets/icon-source.png is a genuine PNG but has no alpha channel at all —
// verified via `file` (color type: RGB) and by sampling pixels directly:
// every border/corner/strip pixel is exactly 255,255,255, uniform, no
// gradient/noise. This script chroma-keys that flat white background out and
// produces:
//   1. assets/images/pendant-transparent.png — tight crop, transparent bg,
//      for in-app display (opening-animation logo + native splash image)
//   2. assets/adaptive-icon-foreground.png — same content, centered on a
//      1024x1024 transparent canvas, sized into Android's adaptive-icon safe
//      zone (~60% of canvas)
//   3. assets/icon.png — same content, centered on a 1024x1024 canvas filled
//      with the app's cream background token (#F4EFE6), opaque (app-icon
//      surfaces expect no alpha)
//
// Background removal method, in two steps (both verified against every real
// fill color in this artwork — cream inner circle 253/246/238, lightest
// green dot 166/204/183, navy ring, clay heart — so none are misclassified):
//   1. BFS flood-fill from the image border, 4-connected, only through
//      pixels where R>=250 && G>=250 && B>=250 ("near-white").
//   2. The medallion's outer rim carries a much wider soft blend (~7-8px at
//      this resolution — likely a deliberate soft shadow/glow, not plain
//      1px anti-aliasing) than the small trailing dots' thin, ordinary AA. A
//      single dilation radius can't clear the rim's blend without eating the
//      dots whole (verified visually — tried radius 2, 6, and 12 against a
//      saturated stress-test background before landing here), so the
//      background mask is dilated with a radius chosen per connected
//      component of the non-background region: 12px near the large
//      (medallion) component, 2px everywhere else (the dots), leaving both
//      clean. This is a deterministic reconstruction of a real cutout, not a
//      guess at unknown content.
//
// Run from the project root: node scripts/extract-pendant-icon.mjs
// Writes directly into place — no output-dir argument, unlike early
// iterations of this script (kept simple since it always targets the same
// three destinations).

import { PNG } from 'pngjs';
import fs from 'node:fs';

const SRC = 'assets/icon-source.png';

const png = PNG.sync.read(fs.readFileSync(SRC));
const { width: W, height: H, data } = png;

function idx(x, y) {
  return (W * y + x) << 2;
}

// --- 1. Flood-fill the background -----------------------------------------
const isBg = new Uint8Array(W * H); // 1 = background (to become transparent)
const nearWhite = (x, y) => {
  const i = idx(x, y);
  return data[i] >= 250 && data[i + 1] >= 250 && data[i + 2] >= 250;
};

const queue = [];
for (let x = 0; x < W; x++) {
  if (nearWhite(x, 0)) queue.push([x, 0]);
  if (nearWhite(x, H - 1)) queue.push([x, H - 1]);
}
for (let y = 0; y < H; y++) {
  if (nearWhite(0, y)) queue.push([0, y]);
  if (nearWhite(W - 1, y)) queue.push([W - 1, y]);
}
for (const [x, y] of queue) isBg[y * W + x] = 1;

let qi = 0;
while (qi < queue.length) {
  const [x, y] = queue[qi++];
  const neighbors = [
    [x - 1, y],
    [x + 1, y],
    [x, y - 1],
    [x, y + 1],
  ];
  for (const [nx, ny] of neighbors) {
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
    const flat = ny * W + nx;
    if (isBg[flat]) continue;
    if (!nearWhite(nx, ny)) continue;
    isBg[flat] = 1;
    queue.push([nx, ny]);
  }
}

let bgCount = 0;
for (let i = 0; i < isBg.length; i++) if (isBg[i]) bgCount++;
console.log(`flood-fill: ${bgCount} / ${W * H} pixels (${((bgCount / (W * H)) * 100).toFixed(1)}%) marked background`);

// The 250-threshold flood-fill leaves a 1-2px band of fully-opaque
// near-white anti-aliasing pixels along every edge (verified visually: a
// stippled white halo when composited onto a saturated background — these
// pixels individually dip just under 250 on one channel while the others
// stay high, so the strict all-three-channels test rejects them even
// though they're clearly part of the background blend, not real content).
// Dilate the background mask by a couple of pixels to swallow that band
// entirely. This shaves ~2px off the true edge, imperceptible at any real
// display size, in exchange for a clean edge instead of a speckled fringe.
// Size-aware dilation radius: the medallion's outer rim carries a much wider
// soft blend (~7-8px at this resolution — likely a deliberate soft
// shadow/glow under the shape, not plain 1px anti-aliasing) than the small
// trailing dots' thin, ordinary AA. A single fixed radius can't serve both —
// large enough to clear the rim's blend eats the small dots whole. So:
// label connected components of the non-background region first, and only
// apply the large radius near components big enough to be the medallion;
// small isolated components (the dots) get a minimal radius that leaves
// them intact.
const LARGE_RADIUS = 12;
const SMALL_RADIUS = 2;
const LARGE_COMPONENT_AREA = 2000;

const componentId = new Int32Array(W * H).fill(-1);
const componentArea = [];
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const flat = y * W + x;
    if (isBg[flat] || componentId[flat] !== -1) continue;
    const id = componentArea.length;
    let area = 0;
    const stack = [flat];
    componentId[flat] = id;
    while (stack.length) {
      const cur = stack.pop();
      area++;
      const cx = cur % W, cy = Math.floor(cur / W);
      const neighbors = [
        [cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1],
      ];
      for (const [nx, ny] of neighbors) {
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const nflat = ny * W + nx;
        if (isBg[nflat] || componentId[nflat] !== -1) continue;
        componentId[nflat] = id;
        stack.push(nflat);
      }
    }
    componentArea.push(area);
  }
}
console.log(`connected components: ${componentArea.length}, areas: ${componentArea.join(', ')}`);

const isBgDilated = new Uint8Array(W * H);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const flat = y * W + x;
    if (isBg[flat]) {
      isBgDilated[flat] = 1;
      continue;
    }
    const id = componentId[flat];
    const radius = id !== -1 && componentArea[id] >= LARGE_COMPONENT_AREA ? LARGE_RADIUS : SMALL_RADIUS;
    outer: for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        if (isBg[ny * W + nx]) {
          isBgDilated[flat] = 1;
          break outer;
        }
      }
    }
  }
}

// Apply: zero alpha (and color, doesn't matter) for background pixels.
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (isBgDilated[y * W + x]) {
      const i = idx(x, y);
      data[i + 3] = 0;
      isBg[y * W + x] = 1; // so the bounding-box pass below sees the dilated mask too
    }
  }
}

// --- 2. Content bounding box -------------------------------------------------
let minX = W, minY = H, maxX = -1, maxY = -1;
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (!isBg[y * W + x]) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
}
const contentW = maxX - minX + 1;
const contentH = maxY - minY + 1;
console.log(`content bounds: x[${minX},${maxX}] y[${minY},${maxY}] -> ${contentW}x${contentH}`);

// --- helpers -----------------------------------------------------------------
function cropRGBA(srcData, srcW, x0, y0, w, h) {
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const srcRowStart = ((y0 + y) * srcW + x0) << 2;
    const dstRowStart = (y * w) << 2;
    srcData.copy(out, dstRowStart, srcRowStart, srcRowStart + w * 4);
  }
  return out;
}

/** Bilinear resize of an RGBA buffer, straight alpha (no premultiply needed — background is fully transparent, not semi-transparent fringe). */
function resizeRGBA(srcData, srcW, srcH, dstW, dstH) {
  const out = Buffer.alloc(dstW * dstH * 4);
  const xRatio = srcW / dstW;
  const yRatio = srcH / dstH;
  for (let dy = 0; dy < dstH; dy++) {
    const sy = (dy + 0.5) * yRatio - 0.5;
    const sy0 = Math.max(0, Math.min(srcH - 1, Math.floor(sy)));
    const sy1 = Math.max(0, Math.min(srcH - 1, sy0 + 1));
    const fy = Math.max(0, Math.min(1, sy - sy0));
    for (let dx = 0; dx < dstW; dx++) {
      const sx = (dx + 0.5) * xRatio - 0.5;
      const sx0 = Math.max(0, Math.min(srcW - 1, Math.floor(sx)));
      const sx1 = Math.max(0, Math.min(srcW - 1, sx0 + 1));
      const fx = Math.max(0, Math.min(1, sx - sx0));

      const i00 = (sy0 * srcW + sx0) << 2;
      const i10 = (sy0 * srcW + sx1) << 2;
      const i01 = (sy1 * srcW + sx0) << 2;
      const i11 = (sy1 * srcW + sx1) << 2;
      const oi = (dy * dstW + dx) << 2;
      for (let c = 0; c < 4; c++) {
        const top = srcData[i00 + c] * (1 - fx) + srcData[i10 + c] * fx;
        const bot = srcData[i01 + c] * (1 - fx) + srcData[i11 + c] * fx;
        out[oi + c] = Math.round(top * (1 - fy) + bot * fy);
      }
    }
  }
  return out;
}

function writePNG(buf, w, h, filePath) {
  const out = new PNG({ width: w, height: h });
  buf.copy(out.data);
  fs.writeFileSync(filePath, PNG.sync.write(out));
  console.log('wrote', filePath, `${w}x${h}`);
}

function makeCanvas(w, h, fillRGBA) {
  const buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    buf[i * 4] = fillRGBA[0];
    buf[i * 4 + 1] = fillRGBA[1];
    buf[i * 4 + 2] = fillRGBA[2];
    buf[i * 4 + 3] = fillRGBA[3];
  }
  return buf;
}

function compositeOnto(canvasBuf, canvasW, srcBuf, srcW, srcH, x0, y0) {
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const si = (y * srcW + x) << 2;
      const a = srcBuf[si + 3] / 255;
      if (a === 0) continue;
      const dx = x0 + x;
      const dy = y0 + y;
      const di = (dy * canvasW + dx) << 2;
      for (let c = 0; c < 3; c++) {
        canvasBuf[di + c] = Math.round(srcBuf[si + c] * a + canvasBuf[di + c] * (1 - a));
      }
      canvasBuf[di + 3] = Math.round(a * 255 + canvasBuf[di + 3] * (1 - a));
    }
  }
}

// --- 3. Tight crop with small margin, for in-app display --------------------
const TIGHT_MARGIN_FRAC = 0.04;
const tightMargin = Math.round(Math.max(contentW, contentH) * TIGHT_MARGIN_FRAC);
const tightX0 = Math.max(0, minX - tightMargin);
const tightY0 = Math.max(0, minY - tightMargin);
const tightX1 = Math.min(W - 1, maxX + tightMargin);
const tightY1 = Math.min(H - 1, maxY + tightMargin);
const tightW = tightX1 - tightX0 + 1;
const tightH = tightY1 - tightY0 + 1;
const tightCrop = cropRGBA(data, W, tightX0, tightY0, tightW, tightH);
writePNG(tightCrop, tightW, tightH, 'assets/images/pendant-transparent.png');

// --- 4. Adaptive icon foreground: content at ~60% of a 1024 canvas, centered
const ADAPTIVE_CANVAS = 1024;
const ADAPTIVE_CONTENT_FRAC = 0.6;
const contentCrop = cropRGBA(data, W, minX, minY, contentW, contentH);
const adaptiveContentMaxSide = Math.round(ADAPTIVE_CANVAS * ADAPTIVE_CONTENT_FRAC);
const adaptiveScale = adaptiveContentMaxSide / Math.max(contentW, contentH);
const adaptiveW = Math.round(contentW * adaptiveScale);
const adaptiveH = Math.round(contentH * adaptiveScale);
const adaptiveResized = resizeRGBA(contentCrop, contentW, contentH, adaptiveW, adaptiveH);
const adaptiveCanvas = makeCanvas(ADAPTIVE_CANVAS, ADAPTIVE_CANVAS, [0, 0, 0, 0]);
compositeOnto(
  adaptiveCanvas,
  ADAPTIVE_CANVAS,
  adaptiveResized,
  adaptiveW,
  adaptiveH,
  Math.round((ADAPTIVE_CANVAS - adaptiveW) / 2),
  Math.round((ADAPTIVE_CANVAS - adaptiveH) / 2),
);
writePNG(adaptiveCanvas, ADAPTIVE_CANVAS, ADAPTIVE_CANVAS, 'assets/adaptive-icon-foreground.png');

// --- 5. icon.png: content at ~80% of a 1024 canvas, cream background, opaque
const ICON_CANVAS = 1024;
const ICON_CONTENT_FRAC = 0.8;
const CREAM = [244, 239, 230, 255]; // colors.background (#F4EFE6)
const iconContentMaxSide = Math.round(ICON_CANVAS * ICON_CONTENT_FRAC);
const iconScale = iconContentMaxSide / Math.max(contentW, contentH);
const iconW = Math.round(contentW * iconScale);
const iconH = Math.round(contentH * iconScale);
const iconResized = resizeRGBA(contentCrop, contentW, contentH, iconW, iconH);
const iconCanvas = makeCanvas(ICON_CANVAS, ICON_CANVAS, CREAM);
compositeOnto(
  iconCanvas,
  ICON_CANVAS,
  iconResized,
  iconW,
  iconH,
  Math.round((ICON_CANVAS - iconW) / 2),
  Math.round((ICON_CANVAS - iconH) / 2),
);
writePNG(iconCanvas, ICON_CANVAS, ICON_CANVAS, 'assets/icon.png');

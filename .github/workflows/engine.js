import {
  ASPECT_RATIOS, FILTERS, FLOW_CURVES, BG_STYLES, BORDER_STYLES, MAGNIFIER_STYLES,
} from '../data/presets.js';
import { getAudioCtx, generateBgmBuffer, generateSfxBuffer } from './audio.js';

const mediaElements = new Map(); // mediaId -> { type, el, width, height, url, thumb }
const stockCanvases = new Map();
const chromaCanvas = document.createElement('canvas');
const chromaCtx = chromaCanvas.getContext('2d', { willReadFrequently: true });
const mosaicCanvas = document.createElement('canvas');
const mosaicCtx = mosaicCanvas.getContext('2d');
const transCanvasA = document.createElement('canvas');
const transCanvasB = document.createElement('canvas');

export function getOutputDims(project, resolutionHeight = 720) {
  const ratioObj = ASPECT_RATIOS.find((r) => r.id === project.aspectRatio) || ASPECT_RATIOS[0];
  let rw = ratioObj.w;
  let rh = ratioObj.h;
  if (project.aspectRatio === 'original' && project.clips.length > 0) {
    const m = mediaElements.get(project.clips[0].mediaId);
    if (m && m.width && m.height) {
      rw = m.width;
      rh = m.height;
    }
  }
  const aspect = rw / Math.max(1, rh);
  let w, h;
  if (aspect >= 1) {
    h = resolutionHeight;
    w = Math.round(h * aspect);
  } else {
    w = resolutionHeight;
    h = Math.round(w / aspect);
  }
  // Ensure even dimensions for H.264/VP9 encoders
  w = Math.max(240, w - (w % 2));
  h = Math.max(240, h - (h % 2));
  return { w, h };
}

export function registerMediaElement(item) {
  mediaElements.set(item.id, item);
}

export function getMediaElement(id) {
  return mediaElements.get(id) || null;
}

export function ensureStockCanvas(stock) {
  if (stockCanvases.has(stock.id)) return stockCanvases.get(stock.id);
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 1280;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, c.width, c.height);
  g.addColorStop(0, stock.colors[0]);
  g.addColorStop(1, stock.colors[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  // Subtle ambient orb for visual richness
  const rg = ctx.createRadialGradient(c.width * 0.5, c.height * 0.4, 30, c.width * 0.5, c.height * 0.4, 480);
  rg.addColorStop(0, 'rgba(255,255,255,0.12)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, c.width, c.height);
  stockCanvases.set(stock.id, c);
  return c;
}

export function computeClipSpans(clips) {
  let cursor = 0;
  return clips.map((clip, index) => {
    const dur = Math.max(0.2, (clip.trimEnd - clip.trimStart) / Math.max(0.2, clip.speed || 1));
    const start = cursor;
    const end = cursor + dur;
    cursor = end;
    return { clip, index, start, end, dur };
  });
}

export function getTotalDuration(project) {
  if (!project || !project.clips || project.clips.length === 0) return 0;
  const spans = computeClipSpans(project.clips);
  return spans[spans.length - 1].end;
}

export function buildFilterString(clip) {
  const f = FILTERS.find((x) => x.id === clip.filterId) || FILTERS[0];
  const adj = clip.adjust || {};
  const parts = [];
  if (f.css && f.css !== 'none') parts.push(f.css);

  const b = 1 + ((adj.brightness || 0) + (adj.exposure || 0) * 0.7) / 100;
  const c = 1 + (adj.contrast || 0) / 100;
  const s = Math.max(0, 1 + ((adj.saturation || 0) + (adj.vibrance || 0) * 0.6) / 100);
  if (Math.abs(b - 1) > 0.01) parts.push(`brightness(${b.toFixed(2)})`);
  if (Math.abs(c - 1) > 0.01) parts.push(`contrast(${c.toFixed(2)})`);
  if (Math.abs(s - 1) > 0.01) parts.push(`saturate(${s.toFixed(2)})`);
  if ((adj.warmth || 0) > 0) parts.push(`sepia(${((adj.warmth / 100) * 0.45).toFixed(2)})`);
  if ((adj.warmth || 0) < 0) parts.push(`hue-rotate(${(adj.warmth * 0.25).toFixed(1)}deg)`);
  if (adj.tint) parts.push(`hue-rotate(${(adj.tint * 0.6).toFixed(1)}deg)`);
  if ((clip.blur || 0) > 0) parts.push(`blur(${clip.blur.toFixed(1)}px)`);
  if (adj.fade && adj.fade > 0) parts.push(`contrast(${(1 - adj.fade / 250).toFixed(2)}) brightness(${(1 + adj.fade / 400).toFixed(2)})`);

  return parts.length ? parts.join(' ') : 'none';
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawHeartPath(ctx, cx, cy, size) {
  ctx.beginPath();
  const topY = cy - size * 0.35;
  ctx.moveTo(cx, topY + size * 0.3);
  ctx.bezierCurveTo(cx, topY, cx - size * 0.55, topY, cx - size * 0.55, topY + size * 0.35);
  ctx.bezierCurveTo(cx - size * 0.55, topY + size * 0.72, cx, topY + size * 0.95, cx, topY + size * 1.15);
  ctx.bezierCurveTo(cx, topY + size * 0.95, cx + size * 0.55, topY + size * 0.72, cx + size * 0.55, topY + size * 0.35);
  ctx.bezierCurveTo(cx + size * 0.55, topY, cx, topY, cx, topY + size * 0.3);
  ctx.closePath();
}

function drawStarPath(ctx, cx, cy, outerR, innerR, spikes = 5) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function applyMaskClip(ctx, maskId, w, h) {
  if (!maskId || maskId === 'none') return;
  const cx = w / 2, cy = h / 2, minD = Math.min(w, h);
  ctx.beginPath();
  if (maskId === 'circle') {
    ctx.arc(cx, cy, minD * 0.44, 0, Math.PI * 2);
  } else if (maskId === 'rounded') {
    drawRoundedRectPath(ctx, w * 0.06, h * 0.06, w * 0.88, h * 0.88, minD * 0.14);
  } else if (maskId === 'linear_top') {
    ctx.rect(0, 0, w, h * 0.62);
  } else if (maskId === 'linear_bottom') {
    ctx.rect(0, h * 0.38, w, h * 0.62);
  } else if (maskId === 'mirror') {
    ctx.rect(0, h * 0.2, w, h * 0.6);
  } else if (maskId === 'heart') {
    drawHeartPath(ctx, cx, cy - minD * 0.08, minD * 0.72);
  } else if (maskId === 'star') {
    drawStarPath(ctx, cx, cy, minD * 0.46, minD * 0.21, 5);
  } else if (maskId === 'diamond') {
    ctx.moveTo(cx, h * 0.08);
    ctx.lineTo(w * 0.92, cy);
    ctx.lineTo(cx, h * 0.92);
    ctx.lineTo(w * 0.08, cy);
    ctx.closePath();
  } else if (maskId === 'oval') {
    ctx.ellipse(cx, cy, w * 0.42, h * 0.46, 0, 0, Math.PI * 2);
  } else {
    return;
  }
  ctx.clip();
}

function getClipSourceElement(clip) {
  const m = mediaElements.get(clip.mediaId);
  if (!m) return null;
  return m;
}

function drawBackground(ctx, bgId, sourceEl, w, h) {
  const bg = BG_STYLES.find((b) => b.id === bgId) || BG_STYLES[0];
  if (bg.type === 'blur' && sourceEl) {
    ctx.save();
    ctx.filter = 'blur(26px) brightness(0.65)';
    const sw = sourceEl.naturalWidth || sourceEl.videoWidth || sourceEl.width || w;
    const sh = sourceEl.naturalHeight || sourceEl.videoHeight || sourceEl.height || h;
    const scale = Math.max(w / Math.max(1, sw), h / Math.max(1, sh)) * 1.15;
    const dw = sw * scale, dh = sh * scale;
    ctx.drawImage(sourceEl, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.restore();
  } else if (bg.type === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, bg.value[0]);
    g.addColorStop(1, bg.value[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = bg.value || '#000000';
    ctx.fillRect(0, 0, w, h);
  }
}

export function computeKenBurns(zoomId, progress) {
  const p = Math.max(0, Math.min(1, progress));
  switch (zoomId) {
    case 'in_slow': return { s: 1 + 0.16 * p, dx: 0, dy: 0 };
    case 'out_slow': return { s: 1.16 - 0.16 * p, dx: 0, dy: 0 };
    case 'pan_left': return { s: 1.16, dx: (0.06 - 0.12 * p), dy: 0 };
    case 'pan_right': return { s: 1.16, dx: (-0.06 + 0.12 * p), dy: 0 };
    case 'pan_up': return { s: 1.16, dx: 0, dy: (0.06 - 0.12 * p) };
    case 'pan_down': return { s: 1.16, dx: 0, dy: (-0.06 + 0.12 * p) };
    case 'crash_in': return { s: 1 + 0.35 * (p * p), dx: 0, dy: 0 };
    default: return { s: 1, dx: 0, dy: 0 };
  }
}

export function computeMediaFrameTime(clip, localTime) {
  const dur = Math.max(0.2, (clip.trimEnd - clip.trimStart) / Math.max(0.2, clip.speed || 1));
  const p = Math.max(0, Math.min(1, localTime / dur));
  const curve = FLOW_CURVES.find((c) => c.id === clip.flowId);
  let effP = p;
  if (curve && curve.id !== 'normal') {
    // Smooth integrated curve warp
    let sum = 0;
    const steps = 12;
    let total = 0;
    for (let i = 0; i < steps; i++) {
      const sp = (i + 0.5) / steps;
      const val = curve.factor(sp);
      total += val;
      if (sp <= p) sum += val;
    }
    effP = total > 0 ? sum / total : p;
  }
  const srcDur = Math.max(0.1, clip.trimEnd - clip.trimStart);
  if (clip.reverse) {
    return clip.trimEnd - effP * srcDur;
  }
  return clip.trimStart + effP * srcDur;
}

function drawVignette(ctx, amount, w, h) {
  if (!amount || amount <= 0) return;
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, amount)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// Deterministic pseudo-random for silky non-flickering particle FX
function rand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function drawFxOverlay(ctx, fxId, t, w, h) {
  if (!fxId || fxId === 'none') return;
  ctx.save();
  const minD = Math.min(w, h);

  if (fxId === 'flash_white' || fxId === 'flash_gold') {
    const a = Math.max(0, Math.pow(Math.abs(Math.sin(t * 2.8)), 10)) * 0.75;
    ctx.fillStyle = fxId === 'flash_gold' ? `rgba(255,214,0,${a})` : `rgba(255,255,255,${a})`;
    ctx.fillRect(0, 0, w, h);
  } else if (fxId === 'strobe') {
    if (Math.floor(t * 14) % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, 0, w, h);
    }
  } else if (fxId === 'vhs') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
    const barY = (t * 160) % h;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, barY, w, 14);
    ctx.fillStyle = 'rgba(255,80,80,0.85)';
    ctx.font = `700 ${Math.round(minD * 0.04)}px monospace`;
    ctx.fillText('PLAY ▶ VHS', w * 0.06, h * 0.08);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`00:00:${String(Math.floor(t) % 60).padStart(2, '0')}`, w * 0.06, h * 0.94);
  } else if (fxId === 'glitch') {
    for (let i = 0; i < 6; i++) {
      if (rand(Math.floor(t * 18) + i) > 0.55) {
        const y = rand(i * 7 + Math.floor(t * 12)) * h;
        const bh = 8 + rand(i * 13) * 28;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,255,255,0.26)' : 'rgba(255,0,128,0.26)';
        ctx.fillRect((rand(i + t * 20) - 0.5) * 60, y, w, bh);
      }
    }
  } else if (fxId === 'rgb_split') {
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = 'rgba(255,0,60,0.08)';
    ctx.fillRect(6, 0, w, h);
    ctx.fillStyle = 'rgba(0,200,255,0.08)';
    ctx.fillRect(-6, 0, w, h);
  } else if (fxId === 'scanlines') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 2);
  } else if (fxId === 'film_grain' || fxId === 'tv_noise') {
    const count = fxId === 'tv_noise' ? 350 : 140;
    const seed = Math.floor(t * 24);
    for (let i = 0; i < count; i++) {
      const x = rand(seed + i * 3) * w;
      const y = rand(seed + i * 5) * h;
      ctx.fillStyle = rand(seed + i) > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.25)';
      ctx.fillRect(x, y, 2.5, 2.5);
    }
  } else if (fxId === 'old_dust') {
    const seed = Math.floor(t * 8);
    ctx.strokeStyle = 'rgba(255,245,220,0.32)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const x = rand(seed + i * 11) * w;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (rand(i) - 0.5) * 14, h); ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = 'rgba(255,240,210,0.45)';
      ctx.beginPath();
      ctx.arc(rand(seed * 2 + i) * w, rand(seed * 3 + i) * h, 1 + rand(i) * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fxId === 'flicker') {
    const a = rand(Math.floor(t * 16)) * 0.18;
    ctx.fillStyle = `rgba(255,240,200,${a})`;
    ctx.fillRect(0, 0, w, h);
  } else if (fxId === 'light_leak' || fxId === 'warm_flare' || fxId === 'rainbow_leak') {
    ctx.globalCompositeOperation = 'screen';
    const lx = w * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.9)));
    const ly = h * (0.15 + 0.35 * (0.5 + 0.5 * Math.cos(t * 0.7)));
    const g = ctx.createRadialGradient(lx, ly, 10, lx, ly, minD * 0.75);
    if (fxId === 'rainbow_leak') {
      g.addColorStop(0, 'rgba(255,0,180,0.38)');
      g.addColorStop(0.5, 'rgba(0,220,255,0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      g.addColorStop(0, fxId === 'warm_flare' ? 'rgba(255,220,100,0.5)' : 'rgba(255,110,20,0.42)');
      g.addColorStop(0.5, 'rgba(255,180,40,0.18)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (fxId === 'rain') {
    ctx.strokeStyle = 'rgba(200,225,255,0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 65; i++) {
      const rx = ((rand(i) * w) + t * 140) % (w + 60) - 30;
      const ry = ((rand(i + 99) * h) + t * 920) % (h + 60) - 30;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 6, ry + 24); ctx.stroke();
    }
  } else if (fxId === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    for (let i = 0; i < 55; i++) {
      const sx = ((rand(i) * w) + Math.sin(t + i) * 28 + w) % w;
      const sy = ((rand(i + 50) * h) + t * (90 + rand(i + 9) * 80)) % h;
      const r = 1.8 + rand(i + 3) * 3.8;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (fxId === 'sparkles' || fxId === 'yellow_dust') {
    for (let i = 0; i < 36; i++) {
      const sx = rand(i * 3) * w;
      const sy = (rand(i * 7) * h - t * (35 + rand(i) * 40) + h * 10) % h;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.5 + i));
      const sz = (3 + rand(i + 2) * 5) * tw;
      ctx.fillStyle = `rgba(255,220,70,${tw})`;
      drawStarPath(ctx, sx, sy, sz, sz * 0.35, 4);
      ctx.fill();
    }
  } else if (fxId === 'embers') {
    for (let i = 0; i < 42; i++) {
      const ex = (rand(i * 2) * w + Math.sin(t * 2 + i) * 20 + w) % w;
      const ey = (h - ((rand(i * 9) * h + t * (110 + rand(i) * 90)) % h));
      const a = Math.max(0, 1 - (h - ey) / h);
      ctx.fillStyle = `rgba(255,${100 + Math.floor(rand(i) * 120)},20,${a})`;
      ctx.beginPath(); ctx.arc(ex, ey, 2 + rand(i + 1) * 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (fxId === 'bokeh' || fxId === 'bubbles') {
    for (let i = 0; i < 16; i++) {
      const bx = (rand(i * 5) * w + Math.sin(t * 0.7 + i) * 35 + w) % w;
      const by = (rand(i * 11) * h - t * 26 + h * 10) % h;
      const r = 14 + rand(i) * (minD * 0.09);
      ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2);
      if (fxId === 'bubbles') {
        ctx.strokeStyle = 'rgba(200,240,255,0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,214,0,0.16)' : 'rgba(255,255,255,0.14)';
        ctx.fill();
      }
    }
  } else if (fxId === 'hearts' || fxId === 'petals' || fxId === 'confetti') {
    const glyph = fxId === 'hearts' ? '❤️' : fxId === 'petals' ? '🌸' : null;
    ctx.font = `${Math.round(minD * 0.06)}px sans-serif`;
    for (let i = 0; i < 20; i++) {
      const px = (rand(i * 4) * w + Math.sin(t * 1.6 + i) * 30 + w) % w;
      const py = fxId === 'hearts'
        ? (h - ((rand(i * 8) * h + t * 90) % h))
        : ((rand(i * 8) * h + t * 120) % h);
      if (glyph) {
        ctx.fillText(glyph, px, py);
      } else {
        const colors = ['#FFD600', '#FF4D4F', '#22C55E', '#3B82F6', '#EC4899'];
        ctx.fillStyle = colors[i % colors.length];
        ctx.save(); ctx.translate(px, py); ctx.rotate(t * 3 + i);
        ctx.fillRect(-5, -3, 10, 6);
        ctx.restore();
      }
    }
  } else if (fxId === 'stars') {
    ctx.fillStyle = '#FFF';
    for (let i = 0; i < 48; i++) {
      const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * 2 + i * 1.3));
      ctx.globalAlpha = tw;
      ctx.beginPath(); ctx.arc(rand(i * 3) * w, rand(i * 7) * h, 1.4 + rand(i) * 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (fxId === 'matrix') {
    ctx.fillStyle = 'rgba(0,255,95,0.65)';
    ctx.font = `700 ${Math.round(minD * 0.032)}px monospace`;
    for (let i = 0; i < 18; i++) {
      const x = (i / 18) * w;
      const y = ((rand(i) * h) + t * (160 + rand(i + 2) * 120)) % h;
      ctx.fillText(i % 2 === 0 ? '101' : '010', x, y);
    }
  } else if (fxId === 'lightning') {
    if (rand(Math.floor(t * 5)) > 0.78) {
      ctx.fillStyle = 'rgba(220,235,255,0.38)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4;
      let lx = w * rand(Math.floor(t * 5) + 1);
      ctx.beginPath(); ctx.moveTo(lx, 0);
      for (let y = 0; y < h; y += h / 8) { lx += (rand(y + t * 5) - 0.5) * 60; ctx.lineTo(lx, y); }
      ctx.stroke();
    }
  } else if (fxId === 'fog' || fxId === 'dream_glow') {
    const g = ctx.createLinearGradient(0, h * 0.35, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, fxId === 'dream_glow' ? 'rgba(255,235,215,0.32)' : 'rgba(215,220,230,0.42)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  } else if (fxId === 'neon_frame' || fxId === 'rgb_border' || fxId === 'gold_frame') {
    const pad = minD * 0.035;
    ctx.lineWidth = Math.max(4, minD * 0.012);
    if (fxId === 'rgb_border') {
      ctx.strokeStyle = `hsl(${(t * 140) % 360}, 100%, 55%)`;
    } else {
      ctx.strokeStyle = '#FFD600';
      ctx.shadowColor = '#FFD600';
      ctx.shadowBlur = 16;
    }
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  } else if (fxId === 'letterbox') {
    const bar = Math.round(h * 0.11);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, bar);
    ctx.fillRect(0, h - bar, w, bar);
  } else if (fxId === 'cinema_fade') {
    const g = ctx.createLinearGradient(0, h * 0.58, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.58, w, h * 0.42);
  } else if (fxId === 'rec_cam') {
    if (Math.floor(t * 2) % 2 === 0) {
      ctx.fillStyle = '#EF4444';
      ctx.beginPath(); ctx.arc(w * 0.09, h * 0.075, minD * 0.018, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(minD * 0.038)}px monospace`;
    ctx.fillText('REC', w * 0.13, h * 0.088);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
    const len = minD * 0.08, p = minD * 0.04;
    ctx.beginPath();
    ctx.moveTo(p, p + len); ctx.lineTo(p, p); ctx.lineTo(p + len, p);
    ctx.moveTo(w - p - len, p); ctx.lineTo(w - p, p); ctx.lineTo(w - p, p + len);
    ctx.moveTo(p, h - p - len); ctx.lineTo(p, h - p); ctx.lineTo(p + len, h - p);
    ctx.moveTo(w - p - len, h - p); ctx.lineTo(w - p, h - p); ctx.lineTo(w - p, h - p - len);
    ctx.stroke();
  } else if (fxId === 'viewfinder') {
    ctx.strokeStyle = 'rgba(255,214,0,0.85)'; ctx.lineWidth = 2.5;
    ctx.strokeRect(w * 0.15, h * 0.18, w * 0.7, h * 0.64);
    ctx.beginPath();
    ctx.moveTo(w / 2 - 14, h / 2); ctx.lineTo(w / 2 + 14, h / 2);
    ctx.moveTo(w / 2, h / 2 - 14); ctx.lineTo(w / 2, h / 2 + 14);
    ctx.stroke();
  } else if (fxId === 'spotlight') {
    const sx = w * (0.5 + 0.25 * Math.sin(t * 1.1));
    const sy = h * (0.45 + 0.2 * Math.cos(t * 0.8));
    const g = ctx.createRadialGradient(sx, sy, minD * 0.12, sx, sy, minD * 0.56);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  } else if (fxId === 'scanner') {
    const sy = ((t * 0.5) % 1) * h;
    ctx.fillStyle = 'rgba(255,214,0,0.7)';
    ctx.fillRect(0, sy, w, 4);
    const g = ctx.createLinearGradient(0, sy - 40, 0, sy);
    g.addColorStop(0, 'rgba(255,214,0,0)');
    g.addColorStop(1, 'rgba(255,214,0,0.22)');
    ctx.fillStyle = g; ctx.fillRect(0, sy - 40, w, 40);
  } else if (fxId === 'vignette_pulse') {
    drawVignette(ctx, 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(t * 3.2)), w, h);
  } else if (fxId === 'comic_dots') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    const gap = Math.max(14, Math.round(minD * 0.03));
    for (let y = 0; y < h; y += gap) {
      for (let x = 0; x < w; x += gap) {
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (fxId === 'shockwave') {
    const p = (t * 1.1) % 1;
    ctx.strokeStyle = `rgba(255,214,0,${(1 - p) * 0.8})`;
    ctx.lineWidth = 6 * (1 - p) + 1;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, p * Math.max(w, h) * 0.65, 0, Math.PI * 2); ctx.stroke();
  } else if (fxId === 'speed_lines') {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + Math.floor(t * 10) * 0.2;
      const r1 = minD * (0.28 + rand(i + Math.floor(t * 12)) * 0.14);
      const r2 = Math.max(w, h) * 0.72;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(ang) * r1, h / 2 + Math.sin(ang) * r1);
      ctx.lineTo(w / 2 + Math.cos(ang) * r2, h / 2 + Math.sin(ang) * r2);
      ctx.stroke();
    }
  } else if (fxId === 'music_bars') {
    const bars = 20;
    const bw = (w * 0.82) / bars;
    ctx.fillStyle = 'rgba(255,214,0,0.88)';
    for (let i = 0; i < bars; i++) {
      const bh = minD * (0.04 + 0.12 * Math.abs(Math.sin(t * 6 + i * 0.6)));
      ctx.fillRect(w * 0.09 + i * bw + 2, h * 0.94 - bh, Math.max(2, bw - 4), bh);
    }
  }
  ctx.restore();
}

function drawClipVisual(ctx, clip, localTime, clipDur, w, h, globalTime) {
  const media = getClipSourceElement(clip);
  if (!media) {
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, w, h);
    return;
  }
  const el = media.type === 'stock' ? ensureStockCanvas(media.stock) : media.el;
  const sw = el.videoWidth || el.naturalWidth || el.width || w;
  const sh = el.videoHeight || el.naturalHeight || el.height || h;

  // 1. Background fill
  drawBackground(ctx, clip.bgStyle || 'black', el, w, h);

  // 2. FX geometric transforms (shake, zoom pulse, sway, split mirror)
  const fx = clip.fxId || 'none';
  let fxScale = 1, fxTx = 0, fxTy = 0, fxRot = 0;
  if (fx === 'shake') {
    fxTx = Math.sin(globalTime * 42) * 8;
    fxTy = Math.cos(globalTime * 37) * 6;
  } else if (fx === 'shake_hard') {
    const beat = Math.pow(Math.abs(Math.sin(globalTime * 4.5)), 6);
    fxTx = Math.sin(globalTime * 65) * 18 * beat;
    fxTy = Math.cos(globalTime * 55) * 14 * beat;
    fxScale = 1 + 0.07 * beat;
  } else if (fx === 'zoom_pulse') {
    fxScale = 1 + 0.08 * (0.5 + 0.5 * Math.sin(globalTime * 5));
  } else if (fx === 'heartbeat') {
    const hb = Math.pow(Math.abs(Math.sin(globalTime * 3.8)), 8);
    fxScale = 1 + 0.1 * hb;
  } else if (fx === 'tilt_sway') {
    fxRot = Math.sin(globalTime * 1.4) * 0.06;
    fxScale = 1.08;
  } else if (fx === 'drift_zoom') {
    fxScale = 1 + 0.14 * Math.min(1, localTime / Math.max(0.5, clipDur));
  }

  // 3. Ken Burns & Keyframe interpolation
  const p = Math.max(0, Math.min(1, localTime / Math.max(0.1, clipDur)));
  const kb = computeKenBurns(clip.zoomPreset || 'none', p);

  let kfX = 0, kfY = 0, kfS = 1, kfO = 1;
  if (clip.keyframe && clip.keyframe.enabled) {
    const k = clip.keyframe;
    kfX = (k.startX || 0) + ((k.endX || 0) - (k.startX || 0)) * p;
    kfY = (k.startY || 0) + ((k.endY || 0) - (k.startY || 0)) * p;
    kfS = (k.startScale || 1) + ((k.endScale || 1.2) - (k.startScale || 1)) * p;
    kfO = (k.startOpacity ?? 1) + ((k.endOpacity ?? 1) - (k.startOpacity ?? 1)) * p;
  }

  ctx.save();
  applyMaskClip(ctx, clip.maskId || 'none', w, h);

  ctx.globalAlpha = Math.max(0, Math.min(1, (clip.opacity ?? 1) * kfO));
  ctx.filter = buildFilterString(clip);

  const fitMode = clip.fitMode || 'fit';
  const baseScale = fitMode === 'fill'
    ? Math.max(w / Math.max(1, sw), h / Math.max(1, sh))
    : Math.min(w / Math.max(1, sw), h / Math.max(1, sh));

  const userScale = (clip.size ?? 1) * (clip.cropZoom ?? 1) * kb.s * kfS * fxScale;
  const dw = sw * baseScale * userScale;
  const dh = sh * baseScale * userScale;
  const cx = w / 2 + ((clip.posX || 0) + kb.dx + kfX) * w + fxTx;
  const cy = h / 2 + ((clip.posY || 0) + kb.dy + kfY) * h + fxTy;

  const drawSingle = () => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((clip.rotate || 0) * Math.PI) / 180 + fxRot);
    ctx.scale(clip.mirror ? -1 : 1, clip.flip ? -1 : 1);
    ctx.drawImage(el, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  };

  if (fx === 'split_2') {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w / 2, h); ctx.clip(); drawSingle(); ctx.restore();
    ctx.save(); ctx.translate(w, 0); ctx.scale(-1, 1); ctx.beginPath(); ctx.rect(0, 0, w / 2, h); ctx.clip(); drawSingle(); ctx.restore();
  } else if (fx === 'mirror_4') {
    for (let q = 0; q < 4; q++) {
      ctx.save();
      const qx = (q % 2) * (w / 2), qy = Math.floor(q / 2) * (h / 2);
      ctx.beginPath(); ctx.rect(qx, qy, w / 2, h / 2); ctx.clip();
      ctx.translate(qx + w / 4, qy + h / 4);
      ctx.scale(q % 2 ? -0.5 : 0.5, q >= 2 ? -0.5 : 0.5);
      ctx.drawImage(el, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    }
  } else {
    drawSingle();
  }

  ctx.filter = 'none';

  // Filter color tint & vignette
  const f = FILTERS.find((x) => x.id === clip.filterId);
  if (f && f.tint) {
    ctx.fillStyle = f.tint;
    ctx.fillRect(0, 0, w, h);
  }
  const vig = Math.max(f?.vignette || 0, ((clip.adjust?.vignette || 0) / 100) * 0.75);
  if (vig > 0) drawVignette(ctx, vig, w, h);

  ctx.restore();

  // Mosaic censor region
  if (clip.mosaic && clip.mosaic.style && clip.mosaic.style !== 'none') {
    const m = clip.mosaic;
    const mx = (m.x ?? 0.5) * w, my = (m.y ?? 0.5) * h;
    const mw = (m.size ?? 0.28) * w, mh = (m.size ?? 0.28) * h * 0.6;
    const x0 = Math.max(0, Math.round(mx - mw / 2));
    const y0 = Math.max(0, Math.round(my - mh / 2));
    const rw = Math.min(w - x0, Math.round(mw));
    const rh = Math.min(h - y0, Math.round(mh));
    if (rw > 4 && rh > 4) {
      if (m.style === 'dark_bar') {
        ctx.fillStyle = '#0D0D0F';
        ctx.fillRect(x0, y0, rw, rh);
      } else if (m.style === 'blur_box') {
        ctx.save();
        ctx.beginPath(); ctx.rect(x0, y0, rw, rh); ctx.clip();
        ctx.filter = 'blur(14px)';
        ctx.drawImage(ctx.canvas, 0, 0);
        ctx.restore();
      } else {
        const block = m.style === 'pixel_lg' ? 18 : 9;
        const smallW = Math.max(2, Math.round(rw / block));
        const smallH = Math.max(2, Math.round(rh / block));
        mosaicCanvas.width = smallW; mosaicCanvas.height = smallH;
        mosaicCtx.imageSmoothingEnabled = false;
        mosaicCtx.drawImage(ctx.canvas, x0, y0, rw, rh, 0, 0, smallW, smallH);
        ctx.save(); ctx.imageSmoothingEnabled = false;
        ctx.drawImage(mosaicCanvas, 0, 0, smallW, smallH, x0, y0, rw, rh);
        ctx.restore();
      }
    }
  }

  // Magnifier lens
  if (clip.magnifier && clip.magnifier.style && clip.magnifier.style !== 'none') {
    const mg = MAGNIFIER_STYLES.find((x) => x.id === clip.magnifier.style);
    if (mg && mg.zoom) {
      const mx = (clip.magnifier.x ?? 0.5) * w;
      const my = (clip.magnifier.y ?? 0.5) * h;
      const rad = Math.min(w, h) * (clip.magnifier.size ?? 0.16);
      const srcR = rad / mg.zoom;
      ctx.save();
      ctx.beginPath();
      if (mg.shape === 'rect') {
        drawRoundedRectPath(ctx, mx - rad, my - rad * 0.75, rad * 2, rad * 1.5, 16);
      } else {
        ctx.arc(mx, my, rad, 0, Math.PI * 2);
      }
      ctx.save();
      ctx.clip();
      ctx.drawImage(ctx.canvas, mx - srcR, my - srcR, srcR * 2, srcR * 2, mx - rad, my - rad, rad * 2, rad * 2);
      ctx.restore();
      ctx.strokeStyle = mg.id === 'ring_25' ? '#FFD600' : '#FFFFFF';
      ctx.lineWidth = Math.max(3, Math.min(w, h) * 0.008);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Border frame
  const bd = BORDER_STYLES.find((b) => b.id === clip.borderStyle);
  if (bd && bd.width > 0) {
    ctx.save();
    ctx.strokeStyle = clip.borderColor || bd.color;
    const lw = (bd.width / 720) * Math.min(w, h);
    ctx.lineWidth = lw;
    ctx.strokeRect(lw / 2, lw / 2, w - lw, h - lw);
    ctx.restore();
  }

  // FX layer on top
  drawFxOverlay(ctx, fx, globalTime, w, h);
}

function drawTransitionBetween(ctx, transId, progress, drawA, drawB, w, h) {
  const p = Math.max(0, Math.min(1, progress));
  if (!transId || transId === 'none') { drawB(ctx); return; }

  transCanvasA.width = w; transCanvasA.height = h;
  transCanvasB.width = w; transCanvasB.height = h;
  const ctxA = transCanvasA.getContext('2d');
  const ctxB = transCanvasB.getContext('2d');
  ctxA.clearRect(0, 0, w, h);
  ctxB.clearRect(0, 0, w, h);
  drawA(ctxA);
  drawB(ctxB);

  ctx.clearRect(0, 0, w, h);

  if (transId === 'fade') {
    ctx.drawImage(transCanvasA, 0, 0);
    ctx.save(); ctx.globalAlpha = p; ctx.drawImage(transCanvasB, 0, 0); ctx.restore();
  } else if (transId === 'black_flash' || transId === 'white_flash' || transId === 'gold_flash') {
    const col = transId === 'white_flash' ? '#FFF' : transId === 'gold_flash' ? '#FFD600' : '#000';
    ctx.drawImage(p < 0.5 ? transCanvasA : transCanvasB, 0, 0);
    const a = p < 0.5 ? p * 2 : (1 - p) * 2;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, w, h); ctx.restore();
  } else if (transId === 'slide_left' || transId === 'push_left' || transId === 'whip_left') {
    ctx.drawImage(transCanvasA, transId === 'slide_left' ? 0 : -w * p, 0);
    ctx.drawImage(transCanvasB, w * (1 - p), 0);
  } else if (transId === 'slide_right' || transId === 'push_right' || transId === 'whip_right') {
    ctx.drawImage(transCanvasA, transId === 'slide_right' ? 0 : w * p, 0);
    ctx.drawImage(transCanvasB, -w * (1 - p), 0);
  } else if (transId === 'slide_up' || transId === 'push_up') {
    ctx.drawImage(transCanvasA, 0, transId === 'slide_up' ? 0 : -h * p);
    ctx.drawImage(transCanvasB, 0, h * (1 - p));
  } else if (transId === 'slide_down' || transId === 'push_down') {
    ctx.drawImage(transCanvasA, 0, transId === 'slide_down' ? 0 : h * p);
    ctx.drawImage(transCanvasB, 0, -h * (1 - p));
  } else if (transId === 'zoom_in') {
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(1 + 0.5 * p, 1 + 0.5 * p); ctx.globalAlpha = 1 - p; ctx.drawImage(transCanvasA, -w / 2, -h / 2); ctx.restore();
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p); ctx.globalAlpha = p; ctx.drawImage(transCanvasB, -w / 2, -h / 2); ctx.restore();
  } else if (transId === 'zoom_out') {
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(1 - 0.4 * p, 1 - 0.4 * p); ctx.globalAlpha = 1 - p; ctx.drawImage(transCanvasA, -w / 2, -h / 2); ctx.restore();
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(1.5 - 0.5 * p, 1.5 - 0.5 * p); ctx.globalAlpha = p; ctx.drawImage(transCanvasB, -w / 2, -h / 2); ctx.restore();
  } else if (transId === 'spin_cw' || transId === 'spin_ccw') {
    const dir = transId === 'spin_cw' ? 1 : -1;
    ctx.drawImage(p < 0.5 ? transCanvasA : transCanvasB, 0, 0);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(dir * (p < 0.5 ? p : p - 1) * Math.PI);
    ctx.scale(Math.abs(p - 0.5) * 0.6 + 0.7, Math.abs(p - 0.5) * 0.6 + 0.7);
    ctx.globalAlpha = Math.max(0.2, 1 - Math.abs(p - 0.5) * 0.4);
    ctx.drawImage(p < 0.5 ? transCanvasA : transCanvasB, -w / 2, -h / 2);
    ctx.restore();
  } else if (transId === 'iris_open' || transId === 'iris_close') {
    ctx.drawImage(transId === 'iris_open' ? transCanvasA : transCanvasB, 0, 0);
    ctx.save();
    const maxR = Math.hypot(w, h) * 0.55;
    const r = transId === 'iris_open' ? p * maxR : (1 - p) * maxR;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.max(1, r), 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(transId === 'iris_open' ? transCanvasB : transCanvasA, 0, 0);
    ctx.restore();
  } else if (transId === 'diamond' || transId === 'heart_iris' || transId === 'star_iris') {
    ctx.drawImage(transCanvasA, 0, 0);
    ctx.save();
    const r = p * Math.hypot(w, h) * 0.9;
    if (transId === 'diamond') {
      ctx.beginPath(); ctx.moveTo(w / 2, h / 2 - r); ctx.lineTo(w / 2 + r, h / 2); ctx.lineTo(w / 2, h / 2 + r); ctx.lineTo(w / 2 - r, h / 2); ctx.closePath();
    } else if (transId === 'heart_iris') {
      drawHeartPath(ctx, w / 2, h / 2 - r * 0.12, r * 1.4);
    } else {
      drawStarPath(ctx, w / 2, h / 2, r, r * 0.45, 5);
    }
    ctx.clip();
    ctx.drawImage(transCanvasB, 0, 0);
    ctx.restore();
  } else if (transId === 'wipe_left' || transId === 'wipe_right' || transId === 'wipe_up' || transId === 'wipe_down') {
    ctx.drawImage(transCanvasA, 0, 0);
    ctx.save(); ctx.beginPath();
    if (transId === 'wipe_left') ctx.rect(w * (1 - p), 0, w * p, h);
    if (transId === 'wipe_right') ctx.rect(0, 0, w * p, h);
    if (transId === 'wipe_up') ctx.rect(0, h * (1 - p), w, h * p);
    if (transId === 'wipe_down') ctx.rect(0, 0, w, h * p);
    ctx.clip(); ctx.drawImage(transCanvasB, 0, 0); ctx.restore();
  } else if (transId === 'split_h' || transId === 'curtain') {
    ctx.drawImage(transCanvasB, 0, 0);
    ctx.drawImage(transCanvasA, 0, 0, w / 2, h, -(w / 2) * p, 0, w / 2, h);
    ctx.drawImage(transCanvasA, w / 2, 0, w / 2, h, w / 2 + (w / 2) * p, 0, w / 2, h);
  } else if (transId === 'split_v') {
    ctx.drawImage(transCanvasB, 0, 0);
    ctx.drawImage(transCanvasA, 0, 0, w, h / 2, 0, -(h / 2) * p, w, h / 2);
    ctx.drawImage(transCanvasA, 0, h / 2, w, h / 2, 0, h / 2 + (h / 2) * p, w, h / 2);
  } else if (transId === 'blinds_h' || transId === 'blinds_v') {
    ctx.drawImage(transCanvasA, 0, 0);
    ctx.save(); ctx.beginPath();
    const n = 8;
    for (let i = 0; i < n; i++) {
      if (transId === 'blinds_h') ctx.rect(0, (i / n) * h, w, (h / n) * p);
      else ctx.rect((i / n) * w, 0, (w / n) * p, h);
    }
    ctx.clip(); ctx.drawImage(transCanvasB, 0, 0); ctx.restore();
  } else if (transId === 'clock_wipe') {
    ctx.drawImage(transCanvasA, 0, 0);
    ctx.save(); ctx.beginPath(); ctx.moveTo(w / 2, h / 2);
    ctx.arc(w / 2, h / 2, Math.hypot(w, h), -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.closePath(); ctx.clip(); ctx.drawImage(transCanvasB, 0, 0); ctx.restore();
  } else if (transId === 'glitch_cut' || transId === 'rgb_flash') {
    ctx.drawImage(p < 0.5 ? transCanvasA : transCanvasB, 0, 0);
    drawFxOverlay(ctx, transId === 'rgb_flash' ? 'rgb_split' : 'glitch', p * 2, w, h);
    ctx.save(); ctx.globalAlpha = Math.sin(p * Math.PI) * 0.65;
    ctx.fillStyle = transId === 'rgb_flash' ? '#00F0FF' : '#FFD600';
    ctx.fillRect(0, 0, w, h); ctx.restore();
  } else if (transId === 'burn_sweep') {
    ctx.drawImage(transCanvasA, 0, 0);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w * p, h); ctx.clip(); ctx.drawImage(transCanvasB, 0, 0); ctx.restore();
    const g = ctx.createLinearGradient(w * p - 60, 0, w * p + 60, 0);
    g.addColorStop(0, 'rgba(255,90,0,0)'); g.addColorStop(0.5, 'rgba(255,214,0,0.85)'); g.addColorStop(1, 'rgba(255,90,0,0)');
    ctx.fillStyle = g; ctx.fillRect(w * p - 60, 0, 120, h);
  } else if (transId === 'blur_fade') {
    ctx.save(); ctx.filter = `blur(${(p * 18).toFixed(1)}px)`; ctx.drawImage(transCanvasA, 0, 0); ctx.restore();
    ctx.save(); ctx.globalAlpha = p; ctx.filter = `blur(${((1 - p) * 18).toFixed(1)}px)`; ctx.drawImage(transCanvasB, 0, 0); ctx.restore();
  } else {
    // Diagonals
    ctx.drawImage(transCanvasA, 0, 0);
    ctx.save(); ctx.beginPath();
    if (transId === 'diag_tl') ctx.rect(0, 0, w * p, h * p);
    else if (transId === 'diag_tr') ctx.rect(w * (1 - p), 0, w * p, h * p);
    else if (transId === 'diag_bl') ctx.rect(0, h * (1 - p), w * p, h * p);
    else ctx.rect(w * (1 - p), h * (1 - p), w * p, h * p);
    ctx.clip(); ctx.drawImage(transCanvasB, 0, 0); ctx.restore();
  }
}

function drawTextOverlay(ctx, tItem, t, w, h, isSelected) {
  if (t < tItem.start || t > tItem.end) return;
  const dur = Math.max(0.1, tItem.end - tItem.start);
  const local = t - tItem.start;
  const anim = tItem.anim || 'none';
  let alpha = tItem.opacity ?? 1;
  let scale = tItem.scale ?? 1;
  let ox = 0, oy = 0;
  let text = tItem.text || '';

  if (anim === 'fade') {
    alpha *= Math.min(1, local / 0.35) * Math.min(1, (dur - local) / 0.35);
  } else if (anim === 'pop') {
    const p = Math.min(1, local / 0.32);
    scale *= p < 0.7 ? (p / 0.7) * 1.15 : 1.15 - ((p - 0.7) / 0.3) * 0.15;
  } else if (anim === 'slide_up') {
    const p = Math.min(1, local / 0.4);
    oy = (1 - p) * h * 0.1;
    alpha *= p;
  } else if (anim === 'slide_down') {
    const p = Math.min(1, local / 0.4);
    oy = -(1 - p) * h * 0.1;
    alpha *= p;
  } else if (anim === 'slide_left') {
    const p = Math.min(1, local / 0.4);
    ox = (1 - p) * w * 0.18;
    alpha *= p;
  } else if (anim === 'typewriter') {
    const chars = Math.max(1, Math.ceil(text.length * Math.min(1, local / Math.min(1.6, dur * 0.75))));
    text = text.slice(0, chars);
  } else if (anim === 'bounce') {
    oy = -Math.abs(Math.sin(local * 5.5)) * h * 0.025;
  } else if (anim === 'pulse') {
    scale *= 1 + 0.08 * Math.sin(local * 6);
  } else if (anim === 'wave') {
    oy = Math.sin(local * 4.5) * h * 0.018;
  } else if (anim === 'neon_flicker') {
    alpha *= 0.65 + 0.35 * Math.sin(local * 26);
  }

  const fontSize = Math.round(((tItem.fontSize || 42) / 720) * Math.min(w, h) * scale);
  const cx = tItem.x * w + ox;
  const cy = tItem.y * h + oy;
  const lines = String(text).split('\n');

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((tItem.rotate || 0) * Math.PI) / 180);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = `${tItem.bold ? '800' : '600'} ${fontSize}px "${tItem.font || 'Poppins'}", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif`;
  ctx.textAlign = tItem.align || 'center';
  ctx.textBaseline = 'middle';

  const lineH = fontSize * 1.24;
  let maxW = 60;
  for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l).width);
  const totalH = lines.length * lineH;

  if (tItem.bg && tItem.bg !== 'transparent') {
    const px = fontSize * 0.45, py = fontSize * 0.25;
    ctx.fillStyle = tItem.bg;
    drawRoundedRectPath(ctx, -maxW / 2 - px, -totalH / 2 - py, maxW + px * 2, totalH + py * 2, fontSize * 0.24);
    ctx.fill();
  }

  if (tItem.shadow || tItem.glow) {
    ctx.shadowColor = tItem.glow ? (tItem.color || '#FFD600') : 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = tItem.glow ? fontSize * 0.42 : fontSize * 0.16;
    ctx.shadowOffsetY = tItem.glow ? 0 : 3;
  }

  lines.forEach((line, idx) => {
    const ly = -totalH / 2 + (idx + 0.5) * lineH;
    if (tItem.strokeWidth && tItem.strokeWidth > 0) {
      ctx.lineWidth = Math.max(2, (tItem.strokeWidth / 720) * Math.min(w, h));
      ctx.strokeStyle = tItem.strokeColor || '#000000';
      ctx.lineJoin = 'round';
      ctx.strokeText(line, 0, ly);
    }
    ctx.fillStyle = tItem.color || '#FFFFFF';
    ctx.fillText(line, 0, ly);
  });

  if (isSelected) {
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#FFD600'; ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(-maxW / 2 - 14, -totalH / 2 - 12, maxW + 28, totalH + 24);
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawPipOrSticker(ctx, ov, t, w, h, isSelected) {
  if (t < ov.start || t > ov.end) return;
  const cx = ov.x * w, cy = ov.y * h;
  const minD = Math.min(w, h);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((ov.rotate || 0) * Math.PI) / 180);
  ctx.globalAlpha = Math.max(0, Math.min(1, ov.opacity ?? 1));

  if (ov.kind === 'sticker') {
    const sz = Math.round(minD * 0.16 * (ov.scale ?? 1));
    ctx.font = `${sz}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ov.emoji || '🔥', 0, 0);
    if (isSelected) {
      ctx.strokeStyle = '#FFD600'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]);
      ctx.strokeRect(-sz * 0.62, -sz * 0.62, sz * 1.24, sz * 1.24);
      ctx.setLineDash([]);
    }
  } else {
    const m = mediaElements.get(ov.mediaId);
    if (m && m.el) {
      const sw = m.el.videoWidth || m.el.naturalWidth || 100;
      const sh = m.el.videoHeight || m.el.naturalHeight || 100;
      const targetW = minD * 0.42 * (ov.scale ?? 1);
      const targetH = targetW * (sh / Math.max(1, sw));
      if (ov.chromaKey && ov.chromaKey.enabled) {
        const kw = Math.min(240, Math.round(sw));
        const kh = Math.min(240, Math.round(sh));
        chromaCanvas.width = kw; chromaCanvas.height = kh;
        chromaCtx.drawImage(m.el, 0, 0, kw, kh);
        const img = chromaCtx.getImageData(0, 0, kw, kh);
        const d = img.data;
        const thr = ov.chromaKey.threshold ?? 65;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i], g = d[i + 1], b = d[i + 2];
          if (g > 90 && g - Math.max(r, b) > thr) {
            d[i + 3] = 0;
          }
        }
        chromaCtx.putImageData(img, 0, 0);
        ctx.drawImage(chromaCanvas, -targetW / 2, -targetH / 2, targetW, targetH);
      } else {
        ctx.drawImage(m.el, -targetW / 2, -targetH / 2, targetW, targetH);
      }
      if (isSelected) {
        ctx.strokeStyle = '#FFD600'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]);
        ctx.strokeRect(-targetW / 2 - 4, -targetH / 2 - 4, targetW + 8, targetH + 8);
        ctx.setLineDash([]);
      }
    }
  }
  ctx.restore();
}

export function renderFrame(ctx, project, timeSec, w, h, opts = {}) {
  const { selectedOverlay = null, showSnapX = false, showSnapY = false } = opts;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);

  const spans = computeClipSpans(project.clips);
  if (spans.length === 0) {
    ctx.fillStyle = '#FFD600';
    ctx.font = '700 22px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tap + to add Video or Photo', w / 2, h / 2);
    ctx.restore();
    return;
  }

  let curSpan = spans.find((s) => timeSec >= s.start && timeSec < s.end) || spans[spans.length - 1];
  const localT = Math.max(0, Math.min(curSpan.dur, timeSec - curSpan.start));

  // Check transition into curSpan from previous clip
  const prevSpan = curSpan.index > 0 ? spans[curSpan.index - 1] : null;
  const trans = curSpan.clip.transitionIn;
  const tDur = Math.min(curSpan.dur * 0.48, prevSpan ? prevSpan.dur * 0.48 : 0, trans?.duration || 0.6);

  if (prevSpan && trans && trans.id && trans.id !== 'none' && localT < tDur) {
    const p = localT / Math.max(0.05, tDur);
    drawTransitionBetween(
      ctx,
      trans.id,
      p,
      (ca) => drawClipVisual(ca, prevSpan.clip, prevSpan.dur, prevSpan.dur, w, h, timeSec),
      (cb) => drawClipVisual(cb, curSpan.clip, localT, curSpan.dur, w, h, timeSec),
      w,
      h
    );
  } else {
    drawClipVisual(ctx, curSpan.clip, localT, curSpan.dur, w, h, timeSec);
  }

  // Overlays (PIP & stickers)
  for (const ov of project.overlays || []) {
    const isSel = selectedOverlay && selectedOverlay.type === 'overlay' && selectedOverlay.id === ov.id;
    drawPipOrSticker(ctx, ov, timeSec, w, h, isSel);
  }

  // Text / Subtitles
  for (const tx of project.texts || []) {
    const isSel = selectedOverlay && selectedOverlay.type === 'text' && selectedOverlay.id === tx.id;
    drawTextOverlay(ctx, tx, timeSec, w, h, isSel);
  }

  // Snap guides while dragging
  if (showSnapX) {
    ctx.strokeStyle = 'rgba(255,214,0,0.9)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke(); ctx.setLineDash([]);
  }
  if (showSnapY) {
    ctx.strokeStyle = 'rgba(255,214,0,0.9)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke(); ctx.setLineDash([]);
  }

  ctx.restore();
}

export function syncVideoElementsForTime(project, timeSec, isPlaying) {
  const spans = computeClipSpans(project.clips);
  const activeSpan = spans.find((s) => timeSec >= s.start && timeSec < s.end) || spans[spans.length - 1];
  if (!activeSpan) return;

  for (const s of spans) {
    const m = mediaElements.get(s.clip.mediaId);
    if (!m || m.type !== 'video') continue;
    const el = m.el;
    if (s.clip.id === activeSpan.clip.id) {
      const localT = Math.max(0, Math.min(s.dur, timeSec - s.start));
      const targetT = Math.max(0, Math.min(el.duration || 9999, computeMediaFrameTime(s.clip, localT)));
      el.muted = project.muteOriginal || s.clip.muted || false;
      el.volume = Math.max(0, Math.min(1, (project.mixer?.original ?? 1) * (s.clip.volume ?? 1)));
      if (isPlaying && !s.clip.reverse && (!s.clip.flowId || s.clip.flowId === 'normal')) {
        el.playbackRate = Math.max(0.25, Math.min(4, s.clip.speed || 1));
        if (Math.abs(el.currentTime - targetT) > 0.35) {
          try { el.currentTime = targetT; } catch {}
        }
        if (el.paused) el.play().catch(() => {});
      } else {
        if (!el.paused) el.pause();
        if (Math.abs(el.currentTime - targetT) > 0.04) {
          try { el.currentTime = targetT; } catch {}
        }
      }
    } else if (!el.paused) {
      el.pause();
    }
  }
}

function safeSeekVideo(el, targetSec, timeoutMs = 320) {
  return new Promise((resolve) => {
    const clamped = Math.max(0, Math.min((el.duration || targetSec), targetSec));
    if (Math.abs(el.currentTime - clamped) < 0.025) { resolve(); return; }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      el.removeEventListener('seeked', finish);
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    el.addEventListener('seeked', () => { clearTimeout(timer); finish(); }, { once: true });
    try { el.currentTime = clamped; } catch { clearTimeout(timer); finish(); }
  });
}

export function pickSupportedVideoMime() {
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  for (const c of candidates) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(c)) {
      return { mimeType: c, ext: c.startsWith('video/mp4') ? 'mp4' : 'webm' };
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

export async function exportProjectVideo(project, settings, onProgress, abortSignal) {
  const { resolution = 720, fps = 30, bitrateMbps = 13 } = settings;
  const totalDur = Math.max(0.5, getTotalDuration(project));
  const { w, h } = getOutputDims(project, resolution);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const { mimeType, ext } = pickSupportedVideoMime();
  const videoStream = canvas.captureStream(fps);

  // Mix Audio (procedural BGM, SFX, imported audio files/voiceover)
  let audioCtx = null;
  let combinedStream = videoStream;
  const activeNodes = [];
  try {
    audioCtx = getAudioCtx();
    if (audioCtx) {
      const dest = audioCtx.createMediaStreamDestination();
      const tracks = project.audioTracks || [];
      let hasAudio = false;
      for (const tr of tracks) {
        if (tr.muted) continue;
        const vol = Math.max(0, Math.min(1, (tr.volume ?? 1) * (tr.kind === 'voice' ? (project.mixer?.voice ?? 1) : tr.kind === 'sfx' ? (project.mixer?.sfx ?? 1) : (project.mixer?.music ?? 1))));
        let buf = null;
        if (tr.kind === 'sfx') {
          buf = generateSfxBuffer(audioCtx, tr.presetId);
        } else if (tr.kind === 'bgm') {
          buf = generateBgmBuffer(audioCtx, tr.presetId, tr.end - tr.start);
        } else if (tr.blob) {
          const ab = await tr.blob.arrayBuffer();
          buf = await audioCtx.decodeAudioData(ab.slice(0));
        }
        if (buf) {
          const src = audioCtx.createBufferSource();
          src.buffer = buf;
          const g = audioCtx.createGain();
          g.gain.value = vol;
          src.connect(g); g.connect(dest);
          src.start(audioCtx.currentTime + Math.max(0, tr.start));
          activeNodes.push(src);
          hasAudio = true;
        }
      }
      if (hasAudio && dest.stream.getAudioTracks().length > 0) {
        combinedStream = new MediaStream([...videoStream.getVideoTracks(), ...dest.stream.getAudioTracks()]);
      }
    }
  } catch (e) {
    console.warn('[export] audio mix skipped:', e?.message);
  }

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: Math.max(1_000_000, Math.round(bitrateMbps * 1_000_000)),
  });

  const chunks = [];
  recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
  const stoppedPromise = new Promise((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = (e) => reject(e.error || new Error('Recorder error'));
  });

  recorder.start(250);
  const frameMs = 1000 / Math.max(15, fps);
  const totalFrames = Math.max(1, Math.ceil(totalDur * fps));
  const spans = computeClipSpans(project.clips);
  let startWall = performance.now();

  try {
    for (let f = 0; f <= totalFrames; f++) {
      if (abortSignal?.aborted) {
        try { recorder.stop(); } catch {}
        throw new Error('Export cancelled');
      }
      const t = Math.min(totalDur, f / fps);
      const activeSpan = spans.find((s) => t >= s.start && t < s.end) || spans[spans.length - 1];
      if (activeSpan) {
        const m = mediaElements.get(activeSpan.clip.mediaId);
        if (m && m.type === 'video') {
          const localT = Math.max(0, Math.min(activeSpan.dur, t - activeSpan.start));
          const vt = computeMediaFrameTime(activeSpan.clip, localT);
          await safeSeekVideo(m.el, vt, 260);
        }
      }
      renderFrame(ctx, project, t, w, h, {});
      if (onProgress) onProgress(f / totalFrames, t, totalDur);

      // Pace recording in near-realtime so MediaRecorder timestamps stay accurate!
      const targetWall = startWall + (f + 1) * frameMs;
      const wait = targetWall - performance.now();
      if (wait > 2) {
        await new Promise((r) => setTimeout(r, wait));
      } else if (f % 3 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }
  } finally {
    for (const n of activeNodes) { try { n.stop(); } catch {} }
  }

  recorder.stop();
  const blob = await stoppedPromise;
  const filename = `${(project.title || 'MobileCutPro').replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}.${ext}`;
  return { blob, filename, mimeType, ext, width: w, height: h, duration: totalDur };
}

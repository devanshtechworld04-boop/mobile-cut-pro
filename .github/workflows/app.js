import './styles/theme.css';
import {
  ASPECT_RATIOS, FILTERS, FX_EFFECTS, TRANSITIONS, FONTS, TEXT_ANIMS,
  FLOW_CURVES, AI_EDIT_PRESETS, KITS, STORY_TEMPLATES, MASKS, ZOOM_PRESETS,
  BG_STYLES, STOCK_BACKGROUNDS, STICKERS, SFX_LIST, BGM_LIST, BORDER_STYLES,
  MOSAIC_STYLES, MAGNIFIER_STYLES,
} from './data/presets.js';
import {
  saveDraft, listDrafts, deleteDraft, saveMediaBlob, getMediaBlob,
} from './services/storage.js';
import { previewSfx, createVoiceRecorder, getAudioCtx, generateBgmBuffer } from './services/audio.js';
import {
  USE_TEST_ADS, initAds, suppressAppOpenOnce, showBanner, hideBanner,
  showNativeCard, updateNativeCardPosition, hideNativeCard, showInterstitial,
  showRewardedAd, showRewardedInterstitial, isItemUnlocked, markItemUnlocked,
  relockAllAfterSave, isNativeAdsAvailable,
} from './services/ads.js';
import {
  saveVideoDirectToGallery, listGalleryVideos, deleteGalleryVideo,
  shareGalleryVideo, playGalleryVideo, openDeviceGallery,
} from './services/gallery.js';
import {
  registerMediaElement, getMediaElement, ensureStockCanvas, computeClipSpans,
  getTotalDuration, getOutputDims, renderFrame, syncVideoElementsForTime,
  exportProjectVideo,
} from './services/engine.js';

// ======================== ICONS ========================
const ICO = {
  scissors: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>',
  create: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></svg>',
  drafts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  saved: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="3"/><polygon points="10,8 16,12 10,16" fill="currentColor"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 2-2.5 2-2.5 3.5"/><circle cx="12" cy="17" r=".8" fill="currentColor"/></svg>',
  export: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M12 15V4M7 9l5-5 5 5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="2.5" height="14"/><polygon points="18,5 8,12 18,19"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="16.5" y="5" width="2.5" height="14"/><polygon points="6,5 16,12 6,19"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>',
  mixer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2.5" fill="#0D0D0F"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2.5" fill="#0D0D0F"/></svg>',
  expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
  music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 6h16M12 6v14M8 20h8"/></svg>',
  sticker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.5" fill="currentColor"/><path d="M21 15l-5-5L5 21"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/></svg>',
  muted: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M20 6L9 17l-5-5"/></svg>',
  filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8.5" r="4.5"/><circle cx="8.5" cy="14.5" r="4.5"/><circle cx="15.5" cy="14.5" r="4.5"/></svg>',
  trim: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M9 9l-3 3 3 3M15 9l3 3-3 3"/></svg>',
  fx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12,2 15,9 22,9.5 16.5,14 18.2,21 12,17.2 5.8,21 7.5,14 2,9.5 9,9"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
  crop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2"/></svg>',
  rotate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
  move: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/></svg>',
  mirror: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="3" x2="12" y2="21" stroke-dasharray="2 2"/><polygon points="3,7 9,12 3,17"/><polygon points="21,7 15,12 21,17"/></svg>',
  flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12" stroke-dasharray="2 2"/><polygon points="7,3 12,9 17,3"/><polygon points="7,21 12,15 17,21"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12,3 22,9 12,15 2,9"/><polyline points="2,14 12,20 22,14"/></svg>',
  mask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="12" cy="12" r="5"/></svg>',
  zoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/><path d="M11 8v6M8 11h6"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
  flow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 16V8h6M9 12h4"/></svg>',
  opacity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>',
  bg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 16l5-5 4 4 4-4 5 5"/></svg>',
  blur: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="6" r="1.5"/><circle cx="12" cy="6" r="1.5"/><circle cx="18" cy="6" r="1.5"/><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/><circle cx="6" cy="18" r="1.5"/><circle cx="12" cy="18" r="1.5"/><circle cx="18" cy="18" r="1.5"/></svg>',
  story: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="16" height="18" rx="3"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/></svg>',
  pip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><rect x="11" y="11" width="8" height="6" rx="1" fill="currentColor"/></svg>',
  speed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>',
  freeze: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>',
  keyframe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12,3 21,12 12,21 3,12"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>',
  reverse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>',
};

// ======================== STATE ========================
const PX_PER_SEC = 56;
const uid = (p = 'id') => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

const state = {
  screen: 'dashboard', // 'dashboard' | 'picker' | 'editor' | 'export'
  dashTab: 'create',   // 'create' | 'drafts' | 'saved'
  drafts: [],
  savedVideos: [],
  loadingSaved: false,
  // Media Picker
  pickerMode: 'new',   // 'new' | 'append' | 'pip'
  pickerTopTab: 'all', // 'all' | 'stocks' | 'subtitle'
  pickerSubTab: 'all', // 'all' | 'video' | 'photo'
  pickerDefaultRatio: 'original',
  pickerMedia: [],     // session imported items { id, type, name, url, thumb, duration, width, height, stock?, blob? }
  pickerSelected: [],  // array of media ids in order
  // Editor
  project: null,
  selectedClipIdx: 0,
  selectedOverlay: null, // { type: 'text'|'overlay', id }
  toolbarCat: 'edit',    // 'edit' | 'transform' | 'frame' | 'pro'
  playhead: 0,
  isPlaying: false,
  isFullscreen: false,
  undoStack: [],
  redoStack: [],
  // Export
  exportAuto: true,
  exportRes: 1080,
  exportFps: 30,
  exportBitrate: 13.0,
  exporting: false,
  exportAbort: null,
  // Native ad
  nativeAdReady: false,
  // Voice recorder
  voiceRec: null,
  voiceRecording: false,
  // Audio preview nodes during editor play
  previewAudioNodes: [],
};

// ======================== HELPERS ========================
function fmtTime(sec) {
  const s = Math.max(0, sec || 0);
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${String(m).padStart(2, '0')}:${r.toFixed(1).padStart(4, '0')}`;
}
function fmtBytes(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
function fmtDate(ms) {
  if (!ms) return '';
  try { return new Date(ms).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return ''; }
}
function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let toastTimer = null;
function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function defaultClip(mediaItem) {
  const dur = mediaItem.type === 'video' ? Math.max(0.5, Math.min(300, mediaItem.duration || 5)) : 3.0;
  return {
    id: uid('clip'),
    mediaId: mediaItem.id,
    mediaType: mediaItem.type,
    name: mediaItem.name || 'Clip',
    thumb: mediaItem.thumb || '',
    trimStart: 0,
    trimEnd: dur,
    origDuration: dur,
    speed: 1,
    flowId: 'normal',
    reverse: false,
    filterId: 'none',
    fxId: 'none',
    adjust: { brightness: 0, contrast: 0, saturation: 0, exposure: 0, warmth: 0, tint: 0, highlights: 0, shadows: 0, vibrance: 0, sharpness: 0, vignette: 0, fade: 0 },
    cropZoom: 1,
    rotate: 0,
    posX: 0,
    posY: 0,
    size: 1,
    mirror: false,
    flip: false,
    fitMode: 'fit',
    bgStyle: 'black',
    borderStyle: 'none',
    borderColor: '#FFD600',
    blur: 0,
    opacity: 1,
    zoomPreset: 'none',
    mosaic: { style: 'none', x: 0.5, y: 0.5, size: 0.28 },
    magnifier: { style: 'none', x: 0.5, y: 0.5, size: 0.16 },
    maskId: 'none',
    keyframe: { enabled: false, startX: 0, startY: 0, startScale: 1, endX: 0, endY: 0, endScale: 1.25, startOpacity: 1, endOpacity: 1 },
    transitionIn: { id: 'none', duration: 0.6 },
    volume: 1,
    muted: false,
  };
}

function createNewProject(clips, aspectRatio = 'original', title = '') {
  return {
    id: uid('proj'),
    title: title || `Video ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`,
    aspectRatio,
    clips,
    texts: [],
    overlays: [],
    audioTracks: [],
    mixer: { original: 1, music: 0.85, voice: 1, sfx: 0.9 },
    muteOriginal: false,
    coverThumb: clips[0]?.thumb || '',
    updatedAt: Date.now(),
  };
}

function pushUndo() {
  if (!state.project) return;
  // Clone without big Blob references
  const snap = JSON.stringify(state.project, (k, v) => (k === 'blob' || k === 'url' ? undefined : v));
  state.undoStack.push(snap);
  if (state.undoStack.length > 25) state.undoStack.shift();
  state.redoStack = [];
}

function restoreSnapshot(snapStr) {
  const prevAudio = state.project?.audioTracks || [];
  const next = JSON.parse(snapStr);
  // Keep in-memory audio blobs intact
  next.audioTracks = (next.audioTracks || []).map((t) => {
    const old = prevAudio.find((o) => o.id === t.id);
    return old ? { ...t, blob: old.blob, url: old.url } : t;
  });
  state.project = next;
  state.selectedClipIdx = Math.min(state.selectedClipIdx, Math.max(0, next.clips.length - 1));
  renderEditor();
}

let draftSaveTimer = null;
function scheduleDraftSave() {
  if (!state.project) return;
  clearTimeout(draftSaveTimer);
  draftSaveTimer = setTimeout(async () => {
    try {
      const copy = {
        ...state.project,
        coverThumb: state.project.coverThumb || state.project.clips[0]?.thumb || '',
        audioTracks: (state.project.audioTracks || []).map(({ blob, url, ...rest }) => rest),
      };
      await saveDraft(copy);
    } catch (e) {
      console.warn('[draft] autosave error:', e?.message);
    }
  }, 550);
}

// ======================== AD GATING HELPER ========================
async function requireUnlocked(category, itemId, index, label) {
  if (isItemUnlocked(category, itemId, index)) return true;
  const res = await showRewardedAd(`Watch Ad to Unlock ${label}`);
  if (res.rewarded) {
    markItemUnlocked(category, itemId);
    toast(`Unlocked: ${label}`);
    return true;
  }
  showRetryAdModal(label, async () => {
    const r2 = await showRewardedAd(`Watch Ad to Unlock ${label}`);
    if (r2.rewarded) {
      markItemUnlocked(category, itemId);
      toast(`Unlocked: ${label}`);
    }
  });
  return false;
}

function showRetryAdModal(label, onRetry) {
  const bd = document.createElement('div');
  bd.className = 'modal-backdrop';
  bd.innerHTML = `
    <div class="modal-card">
      <div class="modal-title">Video Ad Required</div>
      <div class="modal-text">Complete the short video ad to unlock <strong>${esc(label)}</strong> for this video. (Check internet connection if the ad didn't load.)</div>
      <div class="modal-actions">
        <button class="btn-dark" id="mCancel">Cancel</button>
        <button class="btn-yellow" id="mRetry">Retry Ad</button>
      </div>
    </div>`;
  document.body.appendChild(bd);
  bd.querySelector('#mCancel').onclick = () => bd.remove();
  bd.querySelector('#mRetry').onclick = () => { bd.remove(); onRetry(); };
}

function confirmModal(title, text, okLabel = 'Confirm', danger = false) {
  return new Promise((resolve) => {
    const bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    bd.innerHTML = `
      <div class="modal-card">
        <div class="modal-title" style="${danger ? 'color:#FF7875;' : ''}">${esc(title)}</div>
        <div class="modal-text">${esc(text)}</div>
        <div class="modal-actions">
          <button class="btn-dark" id="cNo">Cancel</button>
          <button class="${danger ? 'pill-btn danger' : 'btn-yellow'}" style="padding:10px 16px;font-size:13px;" id="cYes">${esc(okLabel)}</button>
        </div>
      </div>`;
    document.body.appendChild(bd);
    bd.querySelector('#cNo').onclick = () => { bd.remove(); resolve(false); };
    bd.querySelector('#cYes').onclick = () => { bd.remove(); resolve(true); };
  });
}

// ======================== MEDIA IMPORT ========================
function makeCanvasThumb(el, sw, sh, isVideo = false) {
  try {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = Math.max(90, Math.round((sh / Math.max(1, sw)) * 160));
    const ctx = c.getContext('2d');
    ctx.drawImage(el, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.72);
  } catch {
    return '';
  }
}

function loadStockAsMedia(stock) {
  const existing = getMediaElement(stock.id);
  if (existing) return existing;
  const c = ensureStockCanvas(stock);
  const thumb = c.toDataURL('image/jpeg', 0.75);
  const item = {
    id: stock.id,
    type: 'stock',
    name: stock.name,
    width: c.width,
    height: c.height,
    duration: 3.0,
    thumb,
    stock,
    el: c,
  };
  registerMediaElement(item);
  return item;
}

async function importLocalFile(file) {
  const isVideo = file.type.startsWith('video/');
  const url = URL.createObjectURL(file);
  const id = uid('med');

  const meta = await new Promise((resolve, reject) => {
    if (isVideo) {
      const v = document.createElement('video');
      v.muted = true;
      v.playsInline = true;
      v.preload = 'metadata';
      v.src = url;
      const timer = setTimeout(() => resolve({ el: v, w: 720, h: 1280, dur: 5, thumb: '' }), 4000);
      v.onloadeddata = () => {
        clearTimeout(timer);
        v.currentTime = Math.min(0.1, (v.duration || 1) * 0.1);
        setTimeout(() => {
          const thumb = makeCanvasThumb(v, v.videoWidth || 720, v.videoHeight || 1280, true);
          resolve({ el: v, w: v.videoWidth || 720, h: v.videoHeight || 1280, dur: v.duration || 5, thumb });
        }, 180);
      };
      v.onerror = () => { clearTimeout(timer); reject(new Error(`Cannot read ${file.name}`)); };
    } else {
      const img = new Image();
      img.onload = () => {
        const thumb = makeCanvasThumb(img, img.naturalWidth, img.naturalHeight);
        resolve({ el: img, w: img.naturalWidth, h: img.naturalHeight, dur: 3.0, thumb });
      };
      img.onerror = () => reject(new Error(`Cannot read ${file.name}`));
      img.src = url;
    }
  });

  const mediaItem = {
    id,
    type: isVideo ? 'video' : 'photo',
    name: file.name,
    url,
    el: meta.el,
    width: meta.w,
    height: meta.h,
    duration: meta.dur,
    thumb: meta.thumb,
  };
  registerMediaElement(mediaItem);
  saveMediaBlob(id, file, { type: mediaItem.type, name: file.name, width: meta.w, height: meta.h, duration: meta.dur, thumb: meta.thumb });
  return mediaItem;
}

async function ensureDraftMediaLoaded(project) {
  for (const clip of project.clips || []) {
    if (getMediaElement(clip.mediaId)) continue;
    const stock = STOCK_BACKGROUNDS.find((s) => s.id === clip.mediaId);
    if (stock) { loadStockAsMedia(stock); continue; }
    const blob = await getMediaBlob(clip.mediaId);
    if (blob) {
      const isVideo = clip.mediaType === 'video' || blob.type.startsWith('video/');
      const url = URL.createObjectURL(blob);
      await new Promise((res) => {
        if (isVideo) {
          const v = document.createElement('video');
          v.muted = true; v.playsInline = true; v.src = url;
          v.onloadedmetadata = () => {
            registerMediaElement({ id: clip.mediaId, type: 'video', el: v, url, width: v.videoWidth || 720, height: v.videoHeight || 1280, duration: v.duration || clip.origDuration, thumb: clip.thumb });
            res();
          };
          v.onerror = res;
        } else {
          const img = new Image();
          img.onload = () => {
            registerMediaElement({ id: clip.mediaId, type: 'photo', el: img, url, width: img.naturalWidth, height: img.naturalHeight, duration: 3, thumb: clip.thumb });
            res();
          };
          img.onerror = res;
          img.src = url;
        }
      });
    }
  }
}

// ======================== RENDER ROOT ========================
const appEl = document.getElementById('app');

function syncNativeAdsForScreen() {
  if (state.screen === 'dashboard') {
    hideNativeCard();
    showBanner('bottom', 0, 62);
    if (state.dashTab === 'create') {
      requestAnimationFrame(() => updateNativeSlotPosition());
    }
  } else if (state.screen === 'editor') {
    hideNativeCard();
    // Place Banner right below the 54px Editor Top Bar (matches Screenshot 3!)
    showBanner('top', 54, 0);
  } else if (state.screen === 'picker') {
    hideNativeCard();
    hideBanner();
  } else {
    hideNativeCard();
    hideBanner();
  }
}

function updateNativeSlotPosition() {
  if (!isNativeAdsAvailable() || state.screen !== 'dashboard' || state.dashTab !== 'create') {
    hideNativeCard();
    return;
  }
  const slot = document.getElementById('nativeAdSlot');
  if (!slot) { hideNativeCard(); return; }
  const rect = slot.getBoundingClientRect();
  const visible = rect.top > 56 && rect.bottom < window.innerHeight - 118;
  if (!visible) {
    updateNativeCardPosition(0, false);
    return;
  }
  showNativeCard({ topDp: Math.round(rect.top), leftDp: Math.round(rect.left), rightDp: Math.round(window.innerWidth - rect.right), heightDp: Math.round(rect.height) });
}

function render() {
  stopPlayback();
  if (state.screen === 'dashboard') renderDashboard();
  else if (state.screen === 'picker') renderPicker();
  else if (state.screen === 'editor') renderEditor();
  else if (state.screen === 'export') renderExportScreen();
  syncNativeAdsForScreen();
}

// ======================== DASHBOARD (3 Clean Tabs Only!) ========================
async function renderDashboard() {
  if (state.dashTab === 'drafts') state.drafts = await listDrafts();
  if (state.dashTab === 'create') state.drafts = await listDrafts();
  if (state.dashTab === 'saved') {
    state.loadingSaved = true;
    drawDashboardHtml();
    state.savedVideos = await listGalleryVideos();
    state.loadingSaved = false;
  }
  drawDashboardHtml();
  if (state.dashTab === 'create') {
    const body = document.querySelector('.dash-body');
    if (body) body.addEventListener('scroll', () => updateNativeSlotPosition(), { passive: true });
    setTimeout(updateNativeSlotPosition, 120);
  }
}

function drawDashboardHtml() {
  const nativeMock = !isNativeAdsAvailable() ? `
    <div class="native-ad-slot web-mock" id="nativeAdSlot">
      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
        <div style="width:46px;height:46px;border-radius:10px;background:#FFD600;color:#0D0D0F;display:flex;align-items:center;justify-content:center;font-weight:900;flex-shrink:0;">AD</div>
        <div style="min-width:0;">
          <div style="font-size:13px;font-weight:800;color:#FFF;">Native Advanced Ad Slot</div>
          <div style="font-size:11px;color:#A1A1B0;">${USE_TEST_ADS ? 'Google Test Ad loads here on Android APK' : 'Live AdMob Native Ad'}</div>
        </div>
      </div>
      <div style="background:#FFD600;color:#0D0D0F;font-size:11px;font-weight:800;padding:7px 12px;border-radius:8px;flex-shrink:0;">OPEN</div>
    </div>` : `<div class="native-ad-slot" id="nativeAdSlot"><span>AdMob Native Ad</span></div>`;

  let bodyHtml = '';

  if (state.dashTab === 'create') {
    const recents = state.drafts.slice(0, 6);
    bodyHtml = `
      <button class="new-video-card" id="btnNewVideo">
        <div style="width:46px;height:46px;">${ICO.scissors}</div>
        <div class="nv-title">New Video</div>
        <div class="nv-sub">Unlimited Projects • Free • Direct Gallery Export</div>
      </button>

      <div class="section-label"><span>Quick Aspect Ratio</span></div>
      <div class="chip-row">
        ${['9:16', '16:9', '1:1', '4:5', '2:3', '21:9'].map((r) => `
          <button class="ratio-chip" data-quick-ratio="${r}">
            <span class="r-dot">■</span> ${r}
          </button>`).join('')}
      </div>

      <div class="quick-grid">
        <button class="quick-card" id="btnQuickSlideshow">
          <div class="qc-ico">🖼</div>
          <div><div class="qc-t">Photo Slideshow</div><div class="qc-s">Add photos & beats</div></div>
        </button>
        <button class="quick-card" id="btnQuickBlank">
          <div class="qc-ico">🎨</div>
          <div><div class="qc-t">Stock Canvas</div><div class="qc-s">Text & lyrics reel</div></div>
        </button>
      </div>

      ${nativeMock}

      <div class="section-label">
        <span>Recent Drafts</span>
        ${state.drafts.length > 0 ? `<button id="btnGoDrafts">See All (${state.drafts.length}) →</button>` : ''}
      </div>
      ${recents.length === 0 ? `
        <div style="background:#15151B;border:1px dashed #2C2C38;border-radius:14px;padding:18px;text-align:center;color:#9B9BAA;font-size:12.5px;">
          No drafts yet. Tap <strong style="color:#FFD600;">New Video</strong> to start creating!
        </div>
      ` : `
        <div class="draft-strip">
          ${recents.map((d) => `
            <button class="draft-mini" data-open-draft="${esc(d.id)}">
              ${d.coverThumb ? `<img class="thumb" src="${d.coverThumb}" />` : `<div class="thumb">🎬</div>`}
              <div class="meta">
                <div class="name">${esc(d.title)}</div>
                <div class="sub">${d.clips?.length || 0} clips • ${esc(d.aspectRatio)}</div>
              </div>
            </button>`).join('')}
        </div>
      `}
    `;
  } else if (state.dashTab === 'drafts') {
    bodyHtml = `
      <div class="section-label"><span>All Drafts (${state.drafts.length})</span><button id="btnDraftNew">+ New Video</button></div>
      ${state.drafts.length === 0 ? `
        <div class="empty-state">
          <div class="es-ico">📁</div>
          <div class="es-title">No Draft Projects</div>
          <div style="font-size:12.5px;">Every video you edit auto-saves here offline.</div>
        </div>
      ` : `
        <div class="list-stack">
          ${state.drafts.map((d) => `
            <div class="media-card">
              <div class="mc-thumb">${d.coverThumb ? `<img src="${d.coverThumb}" />` : '🎬'}</div>
              <div class="mc-info">
                <div class="mc-title">${esc(d.title)}</div>
                <div class="mc-meta">${d.clips?.length || 0} clips • ${esc(d.aspectRatio)} • ${fmtDate(d.updatedAt)}</div>
                <div class="mc-actions">
                  <button class="pill-btn primary" data-open-draft="${esc(d.id)}">Edit</button>
                  <button class="pill-btn" data-rename-draft="${esc(d.id)}">Rename</button>
                  <button class="pill-btn" data-dup-draft="${esc(d.id)}">Duplicate</button>
                  <button class="pill-btn danger" data-del-draft="${esc(d.id)}">Delete</button>
                </div>
              </div>
            </div>`).join('')}
        </div>
      `}
    `;
  } else {
    // Saved Videos Tab — direct from Phone Gallery Movies/MobileCutPro!
    bodyHtml = `
      <div class="section-label">
        <span>Gallery: Movies/MobileCutPro (${state.savedVideos.length})</span>
        <button id="btnRefreshSaved">↻ Refresh</button>
      </div>
      ${state.loadingSaved ? `
        <div class="empty-state"><div class="es-ico">⏳</div><div class="es-title">Scanning Gallery...</div></div>
      ` : state.savedVideos.length === 0 ? `
        <div class="empty-state">
          <div class="es-ico">🎥</div>
          <div class="es-title">No Exported Videos Yet</div>
          <div style="font-size:12.5px;">Exported videos save straight to Gallery → <strong>MobileCutPro</strong> and appear here so you can play, share, or delete them anytime.</div>
        </div>
      ` : `
        <div class="list-stack">
          ${state.savedVideos.map((v, idx) => `
            <div class="media-card">
              <div class="mc-thumb">${v.thumbnail ? `<img src="${v.thumbnail}" />` : '▶'}</div>
              <div class="mc-info">
                <div class="mc-title">${esc(v.name || 'Exported Video')}</div>
                <div class="mc-meta">${fmtBytes(v.size)} • ${v.duration ? fmtTime(v.duration / 1000) : ''} ${v.width ? `• ${v.width}×${v.height}` : ''}</div>
                <div class="mc-meta">${fmtDate(v.dateAdded)}</div>
                <div class="mc-actions">
                  <button class="pill-btn primary" data-play-saved="${idx}">▶ Play</button>
                  <button class="pill-btn" data-share-saved="${idx}">Share</button>
                  <button class="pill-btn" data-info-saved="${idx}">Info</button>
                  <button class="pill-btn danger" data-del-saved="${idx}">Delete</button>
                </div>
              </div>
            </div>`).join('')}
        </div>
      `}
    `;
  }

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <div class="brand">
          <div class="brand-badge">▶</div>
          <div>Mobile Cut <span class="pro">PRO</span></div>
        </div>
        <div style="display:flex;align-items:center;gap:4px;">
          <span style="font-size:10px;font-weight:800;padding:3px 7px;border-radius:6px;background:${USE_TEST_ADS ? 'rgba(34,197,94,0.18);color:#4ADE80;' : 'rgba(255,214,0,0.18);color:#FFD600;'}">${USE_TEST_ADS ? 'TEST ADS' : 'LIVE ADS'}</span>
          <button class="icon-btn" id="btnDashMenu" title="Menu">${ICO.more}</button>
        </div>
      </div>
      <div class="dash-body">${bodyHtml}</div>
      <div class="dash-banner-pad"></div>
      <div class="bottom-nav">
        <button class="nav-tab ${state.dashTab === 'create' ? 'active' : ''}" data-tab="create">${ICO.create}<span>Create</span></button>
        <button class="nav-tab ${state.dashTab === 'drafts' ? 'active' : ''}" data-tab="drafts">${ICO.drafts}<span>Drafts</span></button>
        <button class="nav-tab ${state.dashTab === 'saved' ? 'active' : ''}" data-tab="saved">${ICO.saved}<span>Saved</span></button>
      </div>
    </div>
  `;

  // Bind Dashboard Events
  document.querySelectorAll('.nav-tab').forEach((b) => {
    b.onclick = () => { state.dashTab = b.dataset.tab; renderDashboard(); syncNativeAdsForScreen(); };
  });
  const btnMenu = document.getElementById('btnDashMenu');
  if (btnMenu) btnMenu.onclick = openSettingsSheet;
  const btnNew = document.getElementById('btnNewVideo');
  if (btnNew) btnNew.onclick = () => openPicker('new', 'original', 'all');
  const btnDraftNew = document.getElementById('btnDraftNew');
  if (btnDraftNew) btnDraftNew.onclick = () => openPicker('new', 'original', 'all');
  const btnGoDrafts = document.getElementById('btnGoDrafts');
  if (btnGoDrafts) btnGoDrafts.onclick = () => { state.dashTab = 'drafts'; renderDashboard(); syncNativeAdsForScreen(); };
  const btnQuickSlide = document.getElementById('btnQuickSlideshow');
  if (btnQuickSlide) btnQuickSlide.onclick = () => openPicker('new', '9:16', 'all', 'photo');
  const btnQuickBlank = document.getElementById('btnQuickBlank');
  if (btnQuickBlank) btnQuickBlank.onclick = () => openPicker('new', '9:16', 'stocks');

  document.querySelectorAll('[data-quick-ratio]').forEach((b) => {
    b.onclick = () => openPicker('new', b.dataset.quickRatio, 'all');
  });

  document.querySelectorAll('[data-open-draft]').forEach((b) => {
    b.onclick = async () => {
      const d = state.drafts.find((x) => x.id === b.dataset.openDraft);
      if (!d) return;
      toast('Opening draft...');
      await showInterstitial(20000);
      await ensureDraftMediaLoaded(d);
      state.project = d;
      state.selectedClipIdx = 0;
      state.selectedOverlay = null;
      state.playhead = 0;
      state.undoStack = []; state.redoStack = [];
      state.screen = 'editor';
      render();
    };
  });

  document.querySelectorAll('[data-rename-draft]').forEach((b) => {
    b.onclick = () => {
      const d = state.drafts.find((x) => x.id === b.dataset.renameDraft);
      if (!d) return;
      openTextPromptModal('Rename Draft', d.title, async (val) => {
        if (!val.trim()) return;
        d.title = val.trim();
        await saveDraft(d);
        renderDashboard();
      });
    };
  });

  document.querySelectorAll('[data-dup-draft]').forEach((b) => {
    b.onclick = async () => {
      const d = state.drafts.find((x) => x.id === b.dataset.dupDraft);
      if (!d) return;
      const copy = { ...JSON.parse(JSON.stringify(d)), id: uid('proj'), title: `${d.title} Copy`, updatedAt: Date.now() };
      await saveDraft(copy);
      toast('Draft duplicated');
      renderDashboard();
    };
  });

  document.querySelectorAll('[data-del-draft]').forEach((b) => {
    b.onclick = async () => {
      const ok = await confirmModal('Delete Draft?', 'This removes the draft project from Mobile Cut Pro.', 'Delete', true);
      if (!ok) return;
      await deleteDraft(b.dataset.delDraft);
      toast('Draft deleted');
      renderDashboard();
    };
  });

  const btnRef = document.getElementById('btnRefreshSaved');
  if (btnRef) btnRef.onclick = () => renderDashboard();

  document.querySelectorAll('[data-play-saved]').forEach((b) => {
    b.onclick = async () => {
      const v = state.savedVideos[Number(b.dataset.playSaved)];
      if (!v) return;
      try {
        const res = await playGalleryVideo(v);
        if (!res.external && res.blobUrl) {
          openWebVideoPlayer(res.blobUrl, v.name);
        }
      } catch (e) { toast(e?.message || 'Cannot open video'); }
    };
  });

  document.querySelectorAll('[data-share-saved]').forEach((b) => {
    b.onclick = async () => {
      const v = state.savedVideos[Number(b.dataset.shareSaved)];
      if (!v) return;
      try {
        const ok = await shareGalleryVideo(v);
        if (!ok) toast('Share not available on browser');
      } catch (e) { toast('Share cancelled'); }
    };
  });

  document.querySelectorAll('[data-info-saved]').forEach((b) => {
    b.onclick = () => {
      const v = state.savedVideos[Number(b.dataset.infoSaved)];
      if (!v) return;
      openInfoModal(v.name || 'Video Info', [
        `Size: ${fmtBytes(v.size)}`,
        `Resolution: ${v.width || '?'} × ${v.height || '?'}`,
        `Duration: ${v.duration ? fmtTime(v.duration / 1000) : '—'}`,
        `Format: ${v.mimeType || 'video/mp4'}`,
        `Saved In: Gallery / Movies / MobileCutPro`,
        `Date: ${fmtDate(v.dateAdded)}`,
      ]);
    };
  });

  document.querySelectorAll('[data-del-saved]').forEach((b) => {
    b.onclick = async () => {
      const v = state.savedVideos[Number(b.dataset.delSaved)];
      if (!v) return;
      const ok = await confirmModal('Delete Video?', `Permanently delete "${v.name}" from your phone Gallery?`, 'Delete Forever', true);
      if (!ok) return;
      try {
        const deleted = await deleteGalleryVideo(v);
        if (deleted) {
          toast('Deleted from Gallery');
          renderDashboard();
        } else {
          toast('Delete cancelled');
        }
      } catch (e) {
        toast(e?.message || 'Delete failed');
      }
    };
  });
}

function openWebVideoPlayer(blobUrl, title) {
  const bd = document.createElement('div');
  bd.className = 'modal-backdrop';
  bd.innerHTML = `
    <div class="modal-card" style="max-width:420px;padding:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <div style="font-weight:800;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(title)}</div>
        <button class="icon-btn" id="wvClose">${ICO.close}</button>
      </div>
      <video src="${blobUrl}" controls autoplay playsinline style="width:100%;max-height:60vh;border-radius:10px;background:#000;"></video>
    </div>`;
  document.body.appendChild(bd);
  bd.querySelector('#wvClose').onclick = () => { URL.revokeObjectURL(blobUrl); bd.remove(); };
}

function openInfoModal(title, lines) {
  const bd = document.createElement('div');
  bd.className = 'modal-backdrop';
  bd.innerHTML = `
    <div class="modal-card">
      <div class="modal-title">${esc(title)}</div>
      <div class="modal-text">${lines.map((l) => `<div style="margin:4px 0;">${esc(l)}</div>`).join('')}</div>
      <div class="modal-actions"><button class="btn-yellow" id="infOk">OK</button></div>
    </div>`;
  document.body.appendChild(bd);
  bd.querySelector('#infOk').onclick = () => bd.remove();
}

function openTextPromptModal(title, initial, onSave) {
  const bd = document.createElement('div');
  bd.className = 'modal-backdrop';
  bd.innerHTML = `
    <div class="modal-card">
      <div class="modal-title">${esc(title)}</div>
      <input class="text-input" id="tpVal" value="${esc(initial)}" />
      <div class="modal-actions" style="margin-top:12px;">
        <button class="btn-dark" id="tpNo">Cancel</button>
        <button class="btn-yellow" id="tpOk">Save</button>
      </div>
    </div>`;
  document.body.appendChild(bd);
  const inp = bd.querySelector('#tpVal');
  inp.focus(); inp.select();
  bd.querySelector('#tpNo').onclick = () => bd.remove();
  bd.querySelector('#tpOk').onclick = () => { onSave(inp.value); bd.remove(); };
}

function openSettingsSheet() {
  const bd = document.createElement('div');
  bd.className = 'sheet-backdrop';
  bd.innerHTML = `
    <div class="sheet">
      <div class="sheet-header">
        <span class="sheet-title">Mobile Cut Pro — Info & Settings</span>
        <button class="icon-btn" id="stClose">${ICO.close}</button>
      </div>
      <div class="sheet-body">
        <div class="media-card" style="margin-bottom:10px;">
          <div class="mc-info">
            <div class="mc-title">Ad Mode: ${USE_TEST_ADS ? 'Google Test Ads (Safe for Testing)' : 'Live Production Ads'}</div>
            <div class="mc-meta">1 Free item per tool • Rewarded Video unlocks extras • Auto re-locks after export.</div>
          </div>
        </div>
        <div class="list-stack">
          <button class="btn-dark" style="justify-content:flex-start;" id="stGallery">📂 Open Device Gallery</button>
          <button class="btn-dark" style="justify-content:flex-start;" id="stPrivacy">📜 Privacy Policy & Permissions</button>
          <button class="btn-dark" style="justify-content:flex-start;" id="stSupport">✉ Contact: Dystofflinegamesappsstudio@gmail.com</button>
          <button class="btn-dark" style="justify-content:flex-start;" id="stRelock">🔒 Reset Unlocked Tool States</button>
        </div>
        <div style="text-align:center;color:#7C7C8C;font-size:11px;margin-top:16px;">Mobile Cut Pro v1.0.0 • 100% Zero-Server Offline</div>
      </div>
    </div>`;
  document.body.appendChild(bd);
  bd.querySelector('#stClose').onclick = () => bd.remove();
  bd.onclick = (e) => { if (e.target === bd) bd.remove(); };
  bd.querySelector('#stGallery').onclick = () => { bd.remove(); openDeviceGallery(); };
  bd.querySelector('#stRelock').onclick = () => { relockAllAfterSave(); toast('All bonus items re-locked'); bd.remove(); };
  bd.querySelector('#stPrivacy').onclick = () => {
    openInfoModal('Privacy Policy', [
      '100% Zero-Server: Videos & photos never leave your device.',
      'Storage/Media: Strictly used to pick media, save exports to Movies/MobileCutPro, and delete exports when requested.',
      'Microphone: Used only when recording Voiceover.',
      'Ads: Google AdMob (Test Mode active right now).',
      'Contact: Dystofflinegamesappsstudio@gmail.com',
    ]);
  };
  bd.querySelector('#stSupport').onclick = () => {
    window.location.href = 'mailto:Dystofflinegamesappsstudio@gmail.com?subject=Mobile%20Cut%20Pro%20Support';
  };
}

// ======================== MEDIA PICKER (Screenshot 2) ========================
function openPicker(mode = 'new', ratio = 'original', topTab = 'all', subTab = 'all') {
  state.pickerMode = mode;
  state.pickerDefaultRatio = ratio;
  state.pickerTopTab = topTab;
  state.pickerSubTab = subTab;
  state.pickerSelected = [];
  state.screen = 'picker';
  render();
}

function renderPicker() {
  let items = [];
  if (state.pickerTopTab === 'stocks') {
    items = STOCK_BACKGROUNDS.map((s, idx) => ({ ...loadStockAsMedia(s), stockIndex: idx }));
  } else {
    items = state.pickerMedia.filter((m) => {
      if (state.pickerSubTab === 'video') return m.type === 'video';
      if (state.pickerSubTab === 'photo') return m.type === 'photo';
      return true;
    });
  }

  const selItems = state.pickerSelected
    .map((id) => state.pickerMedia.find((m) => m.id === id) || getMediaElement(id))
    .filter(Boolean);

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="icon-btn" id="pkClose">${ICO.close}</button>
        <div style="font-weight:800;font-size:15px;">${state.pickerMode === 'pip' ? 'Pick Overlay' : state.pickerMode === 'append' ? 'Add Clips' : 'New Project'}</div>
        <button class="icon-btn" id="pkMore">${ICO.more}</button>
      </div>

      <div class="picker-tabs">
        <button class="picker-tab ${state.pickerTopTab === 'all' ? 'active' : ''}" data-ptab="all">
          <span>🎬</span><span>All ▾</span>
        </button>
        <button class="picker-tab ${state.pickerTopTab === 'stocks' ? 'active' : ''}" data-ptab="stocks">
          <span>★</span><span>Stocks</span>
        </button>
        <button class="picker-tab ${state.pickerTopTab === 'subtitle' ? 'active' : ''}" data-ptab="subtitle">
          <span>T=</span><span>Subtitle</span>
        </button>
      </div>

      ${state.pickerTopTab === 'all' ? `
        <div class="picker-subtabs">
          <button class="subtab ${state.pickerSubTab === 'all' ? 'active' : ''}" data-stab="all">All</button>
          <button class="subtab ${state.pickerSubTab === 'video' ? 'active' : ''}" data-stab="video">Video</button>
          <button class="subtab ${state.pickerSubTab === 'photo' ? 'active' : ''}" data-stab="photo">Photo</button>
        </div>
        <div class="picker-import-bar">
          <button class="btn-yellow" style="flex:1;" id="btnImportMedia">+ Add Videos / Photos from Gallery</button>
        </div>
      ` : state.pickerTopTab === 'subtitle' ? `
        <div style="padding:18px 16px;">
          <div class="media-card" style="flex-direction:column;align-items:stretch;gap:10px;">
            <div class="mc-title" style="color:#FFD600;">Quick Subtitle / Title Card Starter</div>
            <div class="mc-meta">Enter your Telugu, Hindi, Tamil, or English title text to start editing on a clean studio background immediately!</div>
            <input class="text-input" id="subQuickInput" placeholder="Type title or lyrics here..." value="మొబైల్ కట్ ప్రో" />
            <button class="btn-yellow" id="btnStartSubtitle">Start with Subtitle</button>
          </div>
        </div>
      ` : `
        <div style="padding:8px 12px 2px;font-size:11px;color:#A1A1B0;">Offline HD Stock Backgrounds • 1st Free, rest unlock via Video Ad</div>
      `}

      ${state.pickerTopTab !== 'subtitle' ? `
        <div class="media-grid">
          ${items.length === 0 ? `
            <div style="grid-column:1/-1;text-align:center;padding:54px 20px;color:#9B9BAA;">
              <div style="font-size:38px;margin-bottom:8px;">📲</div>
              <div style="font-weight:700;color:#FFF;margin-bottom:4px;">Pick Media from Your Phone</div>
              <div style="font-size:12px;">Tap the yellow button above to select multiple videos & photos, or switch to <strong>Stocks</strong>.</div>
            </div>
          ` : items.map((m) => {
            const selIdx = state.pickerSelected.indexOf(m.id);
            const isSel = selIdx >= 0;
            const locked = m.type === 'stock' && !isItemUnlocked('stock', m.id, m.stockIndex);
            return `
              <div class="grid-tile ${isSel ? 'selected' : ''}" data-tile="${esc(m.id)}">
                <img src="${m.thumb}" loading="lazy" />
                ${locked ? `<span class="grid-ad-lock">AD</span>` : ''}
                ${m.type === 'video' ? `<span class="grid-dur">${fmtTime(m.duration)}</span>` : ''}
                <span class="grid-badge">${isSel ? selIdx + 1 : ''}</span>
                <button class="grid-expand" data-expand="${esc(m.id)}">⤢</button>
              </div>`;
          }).join('')}
        </div>
      ` : '<div style="flex:1;"></div>'}

      <div class="picker-footer">
        <div class="picker-footer-top">
          <div style="font-size:12.5px;font-weight:700;">Selected footage: <span style="color:#FFD600;">${selItems.length}</span></div>
          <button class="btn-yellow" style="padding:8px 20px;" id="pkNext" ${selItems.length === 0 ? 'disabled' : ''}>Next</button>
        </div>
        <div class="picker-tray">
          ${selItems.map((m, idx) => `
            <div class="tray-item">
              <img src="${m.thumb}" />
              <span class="tray-num">${idx + 1}</span>
              <button class="tray-x" data-unpick="${esc(m.id)}">×</button>
            </div>`).join('')}
        </div>
      </div>
    </div>
  `;

  document.getElementById('pkClose').onclick = () => {
    state.screen = (state.pickerMode === 'new' || !state.project) ? 'dashboard' : 'editor';
    render();
  };
  document.getElementById('pkMore').onclick = () => {
    const bd = document.createElement('div');
    bd.className = 'sheet-backdrop';
    bd.innerHTML = `<div class="sheet"><div class="sheet-header"><span class="sheet-title">Media Options</span><button class="icon-btn" id="pmX">${ICO.close}</button></div>
      <div class="sheet-body list-stack">
        <button class="btn-dark" id="pmAdd">Add More from Gallery</button>
        <button class="btn-dark" id="pmClearSel">Clear Selection</button>
        <button class="btn-dark" id="pmSort">Reverse Order</button>
      </div></div>`;
    document.body.appendChild(bd);
    bd.onclick = (e) => { if (e.target === bd) bd.remove(); };
    bd.querySelector('#pmX').onclick = () => bd.remove();
    bd.querySelector('#pmAdd').onclick = () => { bd.remove(); triggerMediaInput(); };
    bd.querySelector('#pmClearSel').onclick = () => { state.pickerSelected = []; bd.remove(); renderPicker(); };
    bd.querySelector('#pmSort').onclick = () => { state.pickerSelected.reverse(); bd.remove(); renderPicker(); };
  };

  document.querySelectorAll('[data-ptab]').forEach((b) => {
    b.onclick = () => { state.pickerTopTab = b.dataset.ptab; renderPicker(); };
  });
  document.querySelectorAll('[data-stab]').forEach((b) => {
    b.onclick = () => { state.pickerSubTab = b.dataset.stab; renderPicker(); };
  });

  const btnImp = document.getElementById('btnImportMedia');
  if (btnImp) btnImp.onclick = triggerMediaInput;

  const btnSub = document.getElementById('btnStartSubtitle');
  if (btnSub) btnSub.onclick = () => {
    const txt = document.getElementById('subQuickInput').value.trim() || 'Mobile Cut Pro';
    const stk = loadStockAsMedia(STOCK_BACKGROUNDS[0]);
    const proj = createNewProject([defaultClip(stk)], state.pickerDefaultRatio || '9:16', txt.slice(0, 20));
    proj.texts.push({
      id: uid('txt'), text: txt, start: 0, end: 3.0, x: 0.5, y: 0.5,
      font: 'Noto Sans Telugu', fontSize: 56, bold: true, color: '#FFD600',
      strokeColor: '#000000', strokeWidth: 4, shadow: true, glow: false,
      bg: 'transparent', align: 'center', opacity: 1, scale: 1, rotate: 0, anim: 'pop',
    });
    state.project = proj;
    state.selectedClipIdx = 0;
    state.playhead = 0;
    state.undoStack = []; state.redoStack = [];
    state.screen = 'editor';
    render();
  };

  document.querySelectorAll('[data-tile]').forEach((tile) => {
    tile.onclick = async (e) => {
      if (e.target.closest('[data-expand]')) return;
      const id = tile.dataset.tile;
      const idx = state.pickerSelected.indexOf(id);
      if (idx >= 0) {
        state.pickerSelected.splice(idx, 1);
        renderPicker();
        return;
      }
      const stockIdx = STOCK_BACKGROUNDS.findIndex((s) => s.id === id);
      if (stockIdx >= 0) {
        const ok = await requireUnlocked('stock', id, stockIdx, STOCK_BACKGROUNDS[stockIdx].name);
        if (!ok) return;
      }
      if (state.pickerMode === 'pip') {
        state.pickerSelected = [id];
      } else {
        state.pickerSelected.push(id);
      }
      renderPicker();
    };
  });

  document.querySelectorAll('[data-expand]').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      const id = b.dataset.expand;
      const m = state.pickerMedia.find((x) => x.id === id) || getMediaElement(id);
      if (!m) return;
      const bd = document.createElement('div');
      bd.className = 'modal-backdrop';
      bd.innerHTML = `<div class="modal-card" style="padding:10px;max-width:400px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <span style="font-size:12px;font-weight:700;">${esc(m.name)}</span>
          <button class="icon-btn" id="exX">${ICO.close}</button>
        </div>
        ${m.type === 'video' ? `<video src="${m.url}" controls autoplay playsinline style="width:100%;max-height:60vh;border-radius:10px;background:#000;"></video>` : `<img src="${m.url || m.thumb}" style="width:100%;max-height:60vh;object-fit:contain;border-radius:10px;background:#000;" />`}
      </div>`;
      document.body.appendChild(bd);
      bd.querySelector('#exX').onclick = () => bd.remove();
    };
  });

  document.querySelectorAll('[data-unpick]').forEach((b) => {
    b.onclick = () => {
      state.pickerSelected = state.pickerSelected.filter((id) => id !== b.dataset.unpick);
      renderPicker();
    };
  });

  document.getElementById('pkNext').onclick = async () => {
    if (selItems.length === 0) return;
    if (state.pickerMode === 'pip' && state.project) {
      pushUndo();
      const m = selItems[0];
      state.project.overlays.push({
        id: uid('ov'), kind: 'pip', mediaId: m.id, mediaType: m.type, name: m.name,
        start: state.playhead, end: Math.min(getTotalDuration(state.project) || 5, state.playhead + Math.min(5, m.duration || 3)),
        x: 0.5, y: 0.45, scale: 0.9, rotate: 0, opacity: 1,
        chromaKey: { enabled: false, threshold: 65 },
      });
      state.selectedOverlay = { type: 'overlay', id: state.project.overlays[state.project.overlays.length - 1].id };
      scheduleDraftSave();
      state.screen = 'editor';
      render();
      return;
    }
    if (state.pickerMode === 'append' && state.project) {
      pushUndo();
      selItems.forEach((m) => state.project.clips.push(defaultClip(m)));
      scheduleDraftSave();
      state.screen = 'editor';
      render();
      return;
    }
    // New Project
    await showInterstitial(25000);
    const clips = selItems.map((m) => defaultClip(m));
    state.project = createNewProject(clips, state.pickerDefaultRatio || 'original');
    state.selectedClipIdx = 0;
    state.selectedOverlay = null;
    state.playhead = 0;
    state.undoStack = []; state.redoStack = [];
    scheduleDraftSave();
    state.screen = 'editor';
    render();
  };
}

function triggerMediaInput() {
  suppressAppOpenOnce();
  const inp = document.getElementById('mediaFileInput');
  inp.value = '';
  inp.onchange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    toast(`Loading ${files.length} file(s)...`);
    for (const f of files) {
      try {
        const m = await importLocalFile(f);
        state.pickerMedia.unshift(m);
        if (state.pickerMode === 'pip') state.pickerSelected = [m.id];
        else state.pickerSelected.push(m.id);
      } catch (err) {
        toast(err?.message || 'Could not load file');
      }
    }
    renderPicker();
  };
  inp.click();
}

// ======================== EDITOR (Screenshots 3, 4, 5, 6, 8) ========================
const TOOLBAR_GROUPS = {
  edit: [
    { id: 'filter', label: 'Filter', ico: ICO.filter },
    { id: 'trim', label: 'Trim', ico: ICO.trim },
    { id: 'fx', label: 'FX', ico: ICO.fx },
    { id: 'split', label: 'Split', ico: ICO.scissors },
    { id: 'flow', label: 'Flow', ico: ICO.flow },
    { id: 'ai_edit', label: 'AI Edit', ico: ICO.spark, badge: 'NEW' },
    { id: 'adjust', label: 'Adjust', ico: ICO.sliders },
    { id: 'speed', label: 'Speed', ico: ICO.speed },
    { id: 'duplicate', label: 'Duplicate', ico: ICO.copy },
    { id: 'delete_clip', label: 'Delete', ico: ICO.trash },
    { id: 'freeze', label: 'Freeze', ico: ICO.freeze },
  ],
  transform: [
    { id: 'crop', label: 'Crop', ico: ICO.crop },
    { id: 'rotate', label: 'Rotate', ico: ICO.rotate },
    { id: 'position', label: 'Position', ico: ICO.move },
    { id: 'size', label: 'Size', ico: ICO.expand },
    { id: 'mirror', label: 'Mirror', ico: ICO.mirror },
    { id: 'flip', label: 'Flip', ico: ICO.flip },
  ],
  frame: [
    { id: 'fill', label: 'Fill', ico: ICO.expand },
    { id: 'bg', label: 'BG', ico: ICO.bg },
    { id: 'border', label: 'Border', ico: ICO.crop },
    { id: 'blur', label: 'Blur', ico: ICO.blur },
    { id: 'opacity', label: 'Opacity', ico: ICO.opacity },
    { id: 'zoom', label: 'Zoom', ico: ICO.zoom },
  ],
  pro: [
    { id: 'mosaic', label: 'Mosaic', ico: ICO.grid },
    { id: 'magnifier', label: 'Magnifier', ico: ICO.zoom },
    { id: 'kits', label: 'Kits', ico: ICO.spark, badge: 'NEW' },
    { id: 'mask', label: 'Mask', ico: ICO.mask },
    { id: 'story', label: 'Story', ico: ICO.story },
    { id: 'overlay_track', label: 'Overlay Track', ico: ICO.pip },
    { id: 'reverse', label: 'Reverse', ico: ICO.reverse },
    { id: 'keyframe', label: 'Keyframe', ico: ICO.keyframe },
    { id: 'chroma', label: 'Chroma', ico: ICO.layers },
    { id: 'voice', label: 'Voice', ico: ICO.mic },
  ],
};

let rafId = null;
let lastFrameWall = 0;

function stopPlayback() {
  state.isPlaying = false;
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  for (const n of state.previewAudioNodes) { try { n.stop(); } catch {} }
  state.previewAudioNodes = [];
  if (state.project) syncVideoElementsForTime(state.project, state.playhead, false);
}

function startPlayback() {
  if (!state.project || state.project.clips.length === 0) return;
  const total = getTotalDuration(state.project);
  if (state.playhead >= total - 0.05) state.playhead = 0;
  state.isPlaying = true;
  lastFrameWall = performance.now();

  // Play BGM / SFX tracks in preview
  try {
    const ctx = getAudioCtx();
    if (ctx) {
      for (const tr of state.project.audioTracks || []) {
        if (tr.muted || tr.end <= state.playhead) continue;
        if (tr.kind === 'bgm') {
          const buf = generateBgmBuffer(ctx, tr.presetId, Math.min(20, tr.end - state.playhead));
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const g = ctx.createGain();
          g.gain.value = (tr.volume ?? 0.8) * (state.project.mixer?.music ?? 1);
          src.connect(g); g.connect(ctx.destination);
          src.start(ctx.currentTime + Math.max(0, tr.start - state.playhead));
          state.previewAudioNodes.push(src);
        }
      }
    }
  } catch {}

  const btn = document.getElementById('btnPlayPause');
  if (btn) btn.innerHTML = ICO.pause;

  const tick = (now) => {
    if (!state.isPlaying) return;
    const dt = Math.min(0.1, (now - lastFrameWall) / 1000);
    lastFrameWall = now;
    state.playhead += dt;
    const tot = getTotalDuration(state.project);
    if (state.playhead >= tot) {
      state.playhead = tot;
      stopPlayback();
      const b2 = document.getElementById('btnPlayPause');
      if (b2) b2.innerHTML = ICO.play;
    }
    syncVideoElementsForTime(state.project, state.playhead, state.isPlaying);
    paintPreviewCanvas();
    syncTimelineScrollFromPlayhead();
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

let dragOverlaySnap = { x: false, y: false };
function paintPreviewCanvas() {
  const canvas = document.getElementById('previewCanvas');
  if (!canvas || !state.project) return;
  const wrap = canvas.parentElement;
  if (!wrap) return;
  const { w: outW, h: outH } = getOutputDims(state.project, 540);
  if (canvas.width !== outW || canvas.height !== outH) {
    canvas.width = outW;
    canvas.height = outH;
  }
  const availW = Math.max(120, wrap.clientWidth - 16);
  const availH = Math.max(120, wrap.clientHeight - 16);
  const s = Math.min(availW / outW, availH / outH);
  canvas.style.width = `${Math.round(outW * s)}px`;
  canvas.style.height = `${Math.round(outH * s)}px`;

  const ctx = canvas.getContext('2d');
  renderFrame(ctx, state.project, state.playhead, outW, outH, {
    selectedOverlay: state.isPlaying ? null : state.selectedOverlay,
    showSnapX: dragOverlaySnap.x,
    showSnapY: dragOverlaySnap.y,
  });

  const tc = document.getElementById('timecodeText');
  if (tc) {
    tc.innerHTML = `${fmtTime(state.playhead)} <span class="tot">/ ${fmtTime(getTotalDuration(state.project))}</span>`;
  }
}

let programmaticScroll = false;
function syncTimelineScrollFromPlayhead() {
  const sc = document.getElementById('tlScroller');
  if (!sc) return;
  programmaticScroll = true;
  sc.scrollLeft = Math.max(0, state.playhead * PX_PER_SEC);
  setTimeout(() => { programmaticScroll = false; }, 16);
}

function getActiveClip() {
  if (!state.project || !state.project.clips.length) return null;
  state.selectedClipIdx = Math.max(0, Math.min(state.project.clips.length - 1, state.selectedClipIdx));
  return state.project.clips[state.selectedClipIdx];
}

function renderEditor() {
  if (!state.project) { state.screen = 'dashboard'; render(); return; }
  const proj = state.project;
  const spans = computeClipSpans(proj.clips);
  const totalDur = getTotalDuration(proj);
  const ratioObj = ASPECT_RATIOS.find((r) => r.id === proj.aspectRatio) || ASPECT_RATIOS[0];
  const padSide = Math.max(80, Math.round((window.innerWidth - 56) / 2));
  const tlContentW = Math.max(200, Math.round(totalDur * PX_PER_SEC));

  const rulerTicks = [];
  for (let s = 0; s <= Math.ceil(totalDur) + 1; s++) {
    rulerTicks.push(`<span class="tl-tick" style="left:${s * PX_PER_SEC}px;">00:${String(s).padStart(2, '0')}</span>`);
  }

  appEl.innerHTML = `
    <div class="screen">
      <!-- Top Bar (Screenshot 3) -->
      <div class="topbar">
        <button class="icon-btn" id="edBack">${ICO.back}</button>
        <button class="icon-btn" id="edHelp">${ICO.help}</button>
        <button class="ratio-pill" id="edRatio">▭ ${esc(ratioObj.label)} ▾</button>
        <div style="display:flex;align-items:center;gap:4px;">
          <button class="icon-btn" id="edMore">${ICO.more}</button>
          <button class="export-top-btn" id="edExport" title="Export">${ICO.export}</button>
        </div>
      </div>

      <!-- Top Banner Ad Slot (Screenshot 3) -->
      <div class="editor-banner-slot ${isNativeAdsAvailable() ? '' : 'web-mock'}">
        ${isNativeAdsAvailable() ? '' : `<span>${USE_TEST_ADS ? 'TEST BANNER AD (320×50) — Mobile Cut Pro' : 'AdMob Banner'}</span>`}
      </div>

      <!-- Live Preview Canvas -->
      <div class="preview-area ${state.isFullscreen ? 'fullscreen' : ''}" id="previewArea">
        <canvas id="previewCanvas"></canvas>
        ${state.selectedOverlay && !state.isFullscreen ? `
          <div style="position:absolute;top:8px;left:50%;transform:translateX(-50%);display:flex;gap:6px;background:rgba(13,13,15,0.88);border:1px solid #FFD600;border-radius:10px;padding:4px 8px;z-index:10;">
            ${state.selectedOverlay.type === 'text' ? `<button class="pill-btn primary" id="ovEditBtn">✎ Edit</button>` : `<button class="pill-btn primary" id="ovEditBtn">⚙ Style</button>`}
            <button class="pill-btn" id="ovDupBtn">Dup</button>
            <button class="pill-btn danger" id="ovDelBtn">Del</button>
          </div>` : ''}
        <button class="preview-fs-btn" id="edFs">${ICO.expand}</button>
      </div>

      <!-- Playback Bar -->
      <div class="playback-bar">
        <div class="timecode" id="timecodeText">${fmtTime(state.playhead)} <span class="tot">/ ${fmtTime(totalDur)}</span></div>
        <div class="play-controls">
          <button class="icon-btn" id="btnJumpStart">${ICO.prev}</button>
          <button class="play-main" id="btnPlayPause">${state.isPlaying ? ICO.pause : ICO.play}</button>
          <button class="icon-btn" id="btnJumpEnd">${ICO.next}</button>
        </div>
        <div class="util-controls">
          <button class="icon-btn" id="btnMixer" title="Audio Mixer">${ICO.mixer}</button>
          <button class="icon-btn" id="btnUndo" ${state.undoStack.length === 0 ? 'disabled' : ''}>${ICO.undo}</button>
          <button class="icon-btn" id="btnRedo" ${state.redoStack.length === 0 ? 'disabled' : ''}>${ICO.redo}</button>
        </div>
      </div>

      <!-- Multi-Track Timeline -->
      <div class="timeline-wrap">
        <div class="tl-headers">
          <button class="tl-h-btn" id="tlAddMusic">${ICO.music}</button>
          <button class="tl-h-btn" id="tlAddText">${ICO.text}</button>
          <button class="tl-h-btn" id="tlAddOverlay">${ICO.sticker}</button>
          <div style="display:flex;align-items:center;gap:2px;">
            <button class="tl-cover-btn" style="flex:1;margin:0 2px 0 4px;" id="tlCover">Cover</button>
          </div>
          <div style="display:flex;justify-content:space-around;">
            <button class="tl-h-btn" id="tlAddClip" style="color:#FFD600;">+</button>
            <button class="tl-h-btn" id="tlMute">${proj.muteOriginal ? ICO.muted : ICO.mute}</button>
          </div>
        </div>

        <div class="tl-scroller" id="tlScroller">
          <div class="tl-inner" style="width:${tlContentW + padSide * 2}px;padding-left:${padSide}px;padding-right:${padSide}px;">
            <div class="tl-ruler" style="left:${padSide}px;width:${tlContentW}px;">${rulerTicks.join('')}</div>

            <!-- Music Track -->
            <div class="tl-track" style="width:${tlContentW}px;">
              ${(proj.audioTracks || []).length === 0
                ? `<button class="tl-hint" id="hintMusic">Tap to add music</button>`
                : proj.audioTracks.map((tr) => `
                  <div class="tl-seg audio" data-aud-id="${esc(tr.id)}" style="left:${tr.start * PX_PER_SEC}px;width:${Math.max(40, (tr.end - tr.start) * PX_PER_SEC)}px;">
                    ♪ ${esc(tr.name)}
                  </div>`).join('')}
            </div>

            <!-- Subtitle / Text Track -->
            <div class="tl-track" style="width:${tlContentW}px;">
              ${(proj.texts || []).length === 0
                ? `<button class="tl-hint" id="hintText">Tap to add subtitle</button>`
                : proj.texts.map((tx) => `
                  <div class="tl-seg text ${state.selectedOverlay?.type === 'text' && state.selectedOverlay?.id === tx.id ? 'selected' : ''}"
                       data-tx-id="${esc(tx.id)}"
                       style="left:${tx.start * PX_PER_SEC}px;width:${Math.max(42, (tx.end - tx.start) * PX_PER_SEC)}px;">
                    T ${esc(tx.text)}
                  </div>`).join('')}
            </div>

            <!-- Sticker / Overlay Track -->
            <div class="tl-track" style="width:${tlContentW}px;">
              ${(proj.overlays || []).length === 0
                ? `<button class="tl-hint" id="hintOverlay">Tap to add sticker / Overlay</button>`
                : proj.overlays.map((ov) => `
                  <div class="tl-seg overlay ${state.selectedOverlay?.type === 'overlay' && state.selectedOverlay?.id === ov.id ? 'selected' : ''}"
                       data-ov-id="${esc(ov.id)}"
                       style="left:${ov.start * PX_PER_SEC}px;width:${Math.max(40, (ov.end - ov.start) * PX_PER_SEC)}px;">
                    ${ov.kind === 'sticker' ? ov.emoji : '▣'} ${esc(ov.name || '')}
                  </div>`).join('')}
            </div>

            <!-- Main Video/Photo Clip Track + Transition Pills -->
            <div class="tl-track main" style="width:${tlContentW}px;">
              ${spans.map((s) => {
                const wPx = Math.max(44, s.dur * PX_PER_SEC);
                const reps = Math.max(1, Math.ceil(wPx / 52));
                const thumbs = Array.from({ length: Math.min(reps, 14) }, () => `<img src="${s.clip.thumb}" />`).join('');
                return `
                  <div class="tl-clip ${s.index === state.selectedClipIdx ? 'selected' : ''}"
                       data-clip-idx="${s.index}"
                       style="left:${s.start * PX_PER_SEC}px;width:${wPx}px;">
                    <div class="clip-strip">${thumbs}</div>
                    <span class="clip-dur">${s.dur.toFixed(2)}s</span>
                    <div class="tl-trim-h l" data-trim-l="${s.index}"></div>
                    <div class="tl-trim-h r" data-trim-r="${s.index}"></div>
                  </div>
                  ${s.index > 0 ? `
                    <button class="tl-trans-pill ${s.clip.transitionIn?.id && s.clip.transitionIn.id !== 'none' ? 'active' : ''}"
                            data-trans-idx="${s.index}"
                            style="left:${s.start * PX_PER_SEC}px;" title="Transition">
                      ${s.clip.transitionIn?.id && s.clip.transitionIn.id !== 'none' ? '◫' : '–'}
                    </button>` : ''}
                `;
              }).join('')}
            </div>
          </div>
        </div>
        <!-- Fixed Center Yellow Playhead -->
        <div class="tl-playhead" style="left:calc(56px + (100% - 56px) / 2);"></div>
      </div>

      <!-- 4-Category Toolbar Selector (Screenshots 3–6) -->
      <div class="toolbar-cat-row">
        <button class="tb-cat ${state.toolbarCat === 'edit' ? 'active' : ''}" data-tcat="edit">Edit</button>
        <button class="tb-cat ${state.toolbarCat === 'transform' ? 'active' : ''}" data-tcat="transform">Transform</button>
        <button class="tb-cat ${state.toolbarCat === 'frame' ? 'active' : ''}" data-tcat="frame">Frame</button>
        <button class="tb-cat ${state.toolbarCat === 'pro' ? 'active' : ''}" data-tcat="pro">Pro</button>
      </div>

      <!-- Toolbar Action Row -->
      <div class="toolbar-dock">
        ${TOOLBAR_GROUPS[state.toolbarCat].map((b) => `
          <button class="tb-btn" data-tool="${b.id}">
            ${b.badge ? `<span class="tb-badge-new">${b.badge}</span>` : ''}
            ${b.ico}
            <span>${b.label}</span>
          </button>`).join('')}
      </div>
    </div>
  `;

  bindEditorEvents();
  paintPreviewCanvas();
  syncTimelineScrollFromPlayhead();
}

function bindEditorEvents() {
  const proj = state.project;
  document.getElementById('edBack').onclick = async () => {
    stopPlayback();
    await saveDraft({ ...proj, audioTracks: (proj.audioTracks || []).map(({ blob, url, ...rest }) => rest) });
    await showInterstitial(18000);
    state.screen = 'dashboard';
    state.dashTab = 'create';
    render();
  };
  document.getElementById('edHelp').onclick = () => openInfoModal('Quick Guide', [
    '• Tap & Drag text, stickers, or PIP overlays directly on the video preview with your finger (yellow center snap guides appear!).',
    '• Pinch with 2 fingers to resize or twist to rotate overlays.',
    '• Scroll the timeline left/right to scrub frame-by-frame.',
    '• Tap the white/yellow pill between clips to add 40+ Transitions.',
    '• Switch Edit / Transform / Frame / Pro rows to access every tool.',
    '• First item in each tool is FREE; others unlock via short video ad.',
  ]);
  document.getElementById('edRatio').onclick = openRatioSheet;
  document.getElementById('edMore').onclick = openEditorMoreSheet;
  document.getElementById('edExport').onclick = () => {
    stopPlayback();
    state.screen = 'export';
    render();
  };
  document.getElementById('edFs').onclick = () => {
    state.isFullscreen = !state.isFullscreen;
    document.getElementById('previewArea').classList.toggle('fullscreen', state.isFullscreen);
    if (state.isFullscreen) hideBanner();
    else showBanner('top', 54, 0);
    paintPreviewCanvas();
  };

  document.getElementById('btnPlayPause').onclick = () => {
    if (state.isPlaying) {
      stopPlayback();
      document.getElementById('btnPlayPause').innerHTML = ICO.play;
    } else startPlayback();
  };
  document.getElementById('btnJumpStart').onclick = () => {
    stopPlayback(); state.playhead = 0; syncVideoElementsForTime(proj, 0, false); paintPreviewCanvas(); syncTimelineScrollFromPlayhead();
  };
  document.getElementById('btnJumpEnd').onclick = () => {
    stopPlayback(); state.playhead = getTotalDuration(proj); syncVideoElementsForTime(proj, state.playhead, false); paintPreviewCanvas(); syncTimelineScrollFromPlayhead();
  };
  document.getElementById('btnMixer').onclick = openMixerSheet;
  document.getElementById('btnUndo').onclick = () => {
    if (!state.undoStack.length) return;
    state.redoStack.push(JSON.stringify(proj, (k, v) => (k === 'blob' || k === 'url' ? undefined : v)));
    restoreSnapshot(state.undoStack.pop());
    scheduleDraftSave();
  };
  document.getElementById('btnRedo').onclick = () => {
    if (!state.redoStack.length) return;
    state.undoStack.push(JSON.stringify(proj, (k, v) => (k === 'blob' || k === 'url' ? undefined : v)));
    restoreSnapshot(state.redoStack.pop());
    scheduleDraftSave();
  };

  // Timeline header buttons
  const addMusic = () => openAudioSheet();
  document.getElementById('tlAddMusic').onclick = addMusic;
  const hm = document.getElementById('hintMusic'); if (hm) hm.onclick = addMusic;
  const addText = () => openTextEditorSheet(null);
  document.getElementById('tlAddText').onclick = addText;
  const ht = document.getElementById('hintText'); if (ht) ht.onclick = addText;
  const addOv = () => openOverlayPickerSheet();
  document.getElementById('tlAddOverlay').onclick = addOv;
  const ho = document.getElementById('hintOverlay'); if (ho) ho.onclick = addOv;
  document.getElementById('tlCover').onclick = openCoverSheet;
  document.getElementById('tlAddClip').onclick = () => openPicker('append', proj.aspectRatio, 'all');
  document.getElementById('tlMute').onclick = () => {
    pushUndo();
    proj.muteOriginal = !proj.muteOriginal;
    scheduleDraftSave();
    renderEditor();
  };

  // Timeline scroll scrubs playhead smoothly
  const sc = document.getElementById('tlScroller');
  sc.addEventListener('scroll', () => {
    if (programmaticScroll || state.isPlaying) return;
    const tot = getTotalDuration(proj);
    state.playhead = Math.max(0, Math.min(tot, sc.scrollLeft / PX_PER_SEC));
    syncVideoElementsForTime(proj, state.playhead, false);
    paintPreviewCanvas();
  }, { passive: true });

  // Clip tap select
  document.querySelectorAll('[data-clip-idx]').forEach((el) => {
    el.onclick = (e) => {
      if (e.target.closest('.tl-trim-h')) return;
      state.selectedClipIdx = Number(el.dataset.clipIdx);
      state.selectedOverlay = null;
      renderEditor();
    };
  });

  // Draggable yellow timeline trim handles (left & right)
  document.querySelectorAll('[data-trim-l], [data-trim-r]').forEach((handle) => {
    const isLeft = handle.hasAttribute('data-trim-l');
    const cIdx = Number(isLeft ? handle.dataset.trimL : handle.dataset.trimR);
    let startX = 0, origStart = 0, origEnd = 0, active = false;
    handle.addEventListener('touchstart', (e) => {
      e.stopPropagation();
      const clip = proj.clips[cIdx];
      if (!clip) return;
      startX = e.touches[0].clientX;
      origStart = clip.trimStart;
      origEnd = clip.trimEnd;
      active = true;
      pushUndo();
    }, { passive: true });
    handle.addEventListener('touchmove', (e) => {
      if (!active) return;
      e.stopPropagation();
      e.preventDefault();
      const clip = proj.clips[cIdx];
      if (!clip) return;
      const dx = e.touches[0].clientX - startX;
      const dt = (dx / PX_PER_SEC) * (clip.speed || 1);
      const maxDur = clip.mediaType === 'video' ? Math.max(0.5, clip.origDuration || 30) : 30;
      if (isLeft) {
        clip.trimStart = Math.max(0, Math.min(origEnd - 0.3, origStart + dt));
      } else {
        clip.trimEnd = Math.min(maxDur, Math.max(origStart + 0.3, origEnd + dt));
      }
      paintPreviewCanvas();
    }, { passive: false });
    handle.addEventListener('touchend', () => {
      if (!active) return;
      active = false;
      scheduleDraftSave();
      renderEditor();
    });
  });

  // Transition pill tap
  document.querySelectorAll('[data-trans-idx]').forEach((el) => {
    el.onclick = (e) => {
      e.stopPropagation();
      openTransitionsSheet(Number(el.dataset.transIdx));
    };
  });

  // Segment taps
  document.querySelectorAll('[data-tx-id]').forEach((el) => {
    el.onclick = () => {
      const tx = proj.texts.find((t) => t.id === el.dataset.txId);
      if (tx) { state.selectedOverlay = { type: 'text', id: tx.id }; openTextEditorSheet(tx); }
    };
  });
  document.querySelectorAll('[data-ov-id]').forEach((el) => {
    el.onclick = () => {
      const ov = proj.overlays.find((o) => o.id === el.dataset.ovId);
      if (ov) { state.selectedOverlay = { type: 'overlay', id: ov.id }; openOverlayEditSheet(ov); }
    };
  });
  document.querySelectorAll('[data-aud-id]').forEach((el) => {
    el.onclick = () => openAudioTrackEditSheet(el.dataset.audId);
  });

  // Quick selected overlay bar buttons
  const ovEdit = document.getElementById('ovEditBtn');
  if (ovEdit) ovEdit.onclick = () => {
    if (state.selectedOverlay.type === 'text') {
      const tx = proj.texts.find((t) => t.id === state.selectedOverlay.id);
      if (tx) openTextEditorSheet(tx);
    } else {
      const ov = proj.overlays.find((o) => o.id === state.selectedOverlay.id);
      if (ov) openOverlayEditSheet(ov);
    }
  };
  const ovDup = document.getElementById('ovDupBtn');
  if (ovDup) ovDup.onclick = () => {
    pushUndo();
    if (state.selectedOverlay.type === 'text') {
      const tx = proj.texts.find((t) => t.id === state.selectedOverlay.id);
      if (tx) {
        const copy = { ...tx, id: uid('txt'), y: Math.min(0.9, tx.y + 0.08) };
        proj.texts.push(copy);
        state.selectedOverlay = { type: 'text', id: copy.id };
      }
    } else {
      const ov = proj.overlays.find((o) => o.id === state.selectedOverlay.id);
      if (ov) {
        const copy = { ...ov, id: uid('ov'), x: Math.min(0.9, ov.x + 0.08) };
        proj.overlays.push(copy);
        state.selectedOverlay = { type: 'overlay', id: copy.id };
      }
    }
    scheduleDraftSave(); renderEditor();
  };
  const ovDel = document.getElementById('ovDelBtn');
  if (ovDel) ovDel.onclick = () => {
    pushUndo();
    if (state.selectedOverlay.type === 'text') proj.texts = proj.texts.filter((t) => t.id !== state.selectedOverlay.id);
    else proj.overlays = proj.overlays.filter((o) => o.id !== state.selectedOverlay.id);
    state.selectedOverlay = null;
    scheduleDraftSave(); renderEditor();
  };

  // Toolbar category switch & buttons
  document.querySelectorAll('[data-tcat]').forEach((b) => {
    b.onclick = () => { state.toolbarCat = b.dataset.tcat; renderEditor(); };
  });
  document.querySelectorAll('[data-tool]').forEach((b) => {
    b.onclick = () => handleToolClick(b.dataset.tool);
  });

  // Direct Canvas Touch Manipulation (1-finger drag + snap guides, 2-finger pinch scale & twist rotate!)
  bindCanvasGestures();
}

function bindCanvasGestures() {
  const canvas = document.getElementById('previewCanvas');
  if (!canvas || !state.project) return;
  let mode = null; // 'drag' | 'pinch'
  let targetItem = null;
  let startPt = null;
  let initDist = 0, initAngle = 0, initScale = 1, initRot = 0;

  const getActiveOverlays = () => {
    const t = state.playhead;
    const tx = [...(state.project.texts || [])].reverse().filter((x) => t >= x.start && t <= x.end);
    const ov = [...(state.project.overlays || [])].reverse().filter((x) => t >= x.start && t <= x.end);
    return { tx, ov };
  };

  const toNorm = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    return { x: (clientX - r.left) / Math.max(1, r.width), y: (clientY - r.top) / Math.max(1, r.height) };
  };

  canvas.addEventListener('touchstart', (e) => {
    if (state.isPlaying) return;
    if (e.touches.length === 1) {
      const p = toNorm(e.touches[0].clientX, e.touches[0].clientY);
      const { tx, ov } = getActiveOverlays();
      let found = null, foundType = null;
      for (const item of tx) {
        if (Math.abs(p.x - item.x) < 0.25 && Math.abs(p.y - item.y) < 0.12) { found = item; foundType = 'text'; break; }
      }
      if (!found) {
        for (const item of ov) {
          if (Math.abs(p.x - item.x) < 0.2 && Math.abs(p.y - item.y) < 0.16) { found = item; foundType = 'overlay'; break; }
        }
      }
      if (found) {
        e.preventDefault();
        state.selectedOverlay = { type: foundType, id: found.id };
        targetItem = found;
        startPt = { px: p.x, py: p.y, ix: found.x, iy: found.y };
        mode = 'drag';
        pushUndo();
        paintPreviewCanvas();
      } else {
        state.selectedOverlay = null;
        paintPreviewCanvas();
      }
    } else if (e.touches.length === 2 && state.selectedOverlay) {
      e.preventDefault();
      const pool = state.selectedOverlay.type === 'text' ? state.project.texts : state.project.overlays;
      targetItem = pool.find((x) => x.id === state.selectedOverlay.id);
      if (!targetItem) return;
      const a = e.touches[0], b = e.touches[1];
      initDist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
      initAngle = Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX);
      initScale = targetItem.scale ?? 1;
      initRot = targetItem.rotate ?? 0;
      mode = 'pinch';
    }
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    if (!mode || !targetItem) return;
    e.preventDefault();
    if (mode === 'drag' && e.touches.length === 1) {
      const p = toNorm(e.touches[0].clientX, e.touches[0].clientY);
      let nx = Math.max(0.05, Math.min(0.95, startPt.ix + (p.x - startPt.px)));
      let ny = Math.max(0.05, Math.min(0.95, startPt.iy + (p.y - startPt.py)));
      dragOverlaySnap.x = Math.abs(nx - 0.5) < 0.03;
      dragOverlaySnap.y = Math.abs(ny - 0.5) < 0.03;
      if (dragOverlaySnap.x) nx = 0.5;
      if (dragOverlaySnap.y) ny = 0.5;
      targetItem.x = nx;
      targetItem.y = ny;
      paintPreviewCanvas();
    } else if (mode === 'pinch' && e.touches.length === 2) {
      const a = e.touches[0], b = e.touches[1];
      const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
      const ang = Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX);
      targetItem.scale = Math.max(0.3, Math.min(4, initScale * (dist / Math.max(10, initDist))));
      targetItem.rotate = Math.round(initRot + ((ang - initAngle) * 180) / Math.PI);
      paintPreviewCanvas();
    }
  }, { passive: false });

  canvas.addEventListener('touchend', () => {
    if (mode) {
      mode = null; targetItem = null;
      dragOverlaySnap = { x: false, y: false };
      scheduleDraftSave();
      paintPreviewCanvas();
    }
  });
}

// ======================== TOOL HANDLERS (100% Working!) ========================
function makeSheet(title, bodyHtml, onMount, onDone) {
  const existing = document.querySelector('.sheet-backdrop');
  if (existing) existing.remove();
  const bd = document.createElement('div');
  bd.className = 'sheet-backdrop';
  bd.innerHTML = `
    <div class="sheet">
      <div class="sheet-header">
        <span class="sheet-title">${esc(title)}</span>
        <button class="icon-btn" id="shDone" style="color:#FFD600;">${ICO.check}</button>
      </div>
      <div class="sheet-body">${bodyHtml}</div>
    </div>`;
  document.body.appendChild(bd);
  const close = () => { bd.remove(); scheduleDraftSave(); renderEditor(); if (onDone) onDone(); };
  bd.querySelector('#shDone').onclick = close;
  bd.onclick = (e) => { if (e.target === bd) close(); };
  if (onMount) onMount(bd, close);
  return bd;
}

function handleToolClick(toolId) {
  const clip = getActiveClip();
  if (!clip && !['kits', 'story', 'voice', 'overlay_track'].includes(toolId)) return;

  switch (toolId) {
    case 'filter': return openFiltersSheet();
    case 'trim': return openTrimSheet();
    case 'fx': return openFxSheet();
    case 'split': return doSplitAtPlayhead();
    case 'flow': return openFlowSheet();
    case 'ai_edit': return openAiEditSheet();
    case 'adjust': return openAdjustSheet();
    case 'speed': return openSpeedSheet();
    case 'duplicate':
      pushUndo();
      state.project.clips.splice(state.selectedClipIdx + 1, 0, { ...JSON.parse(JSON.stringify(clip)), id: uid('clip') });
      state.selectedClipIdx++;
      toast('Clip duplicated');
      scheduleDraftSave(); renderEditor();
      return;
    case 'delete_clip':
      if (state.project.clips.length <= 1) { toast('Keep at least 1 clip'); return; }
      pushUndo();
      state.project.clips.splice(state.selectedClipIdx, 1);
      state.selectedClipIdx = Math.max(0, state.selectedClipIdx - 1);
      state.playhead = Math.min(state.playhead, getTotalDuration(state.project));
      toast('Clip deleted');
      scheduleDraftSave(); renderEditor();
      return;
    case 'freeze': {
      pushUndo();
      const canvas = document.getElementById('previewCanvas');
      const snap = canvas ? canvas.toDataURL('image/jpeg', 0.9) : clip.thumb;
      const img = new Image();
      img.onload = () => {
        const mid = uid('frz');
        registerMediaElement({ id: mid, type: 'photo', el: img, width: img.naturalWidth, height: img.naturalHeight, duration: 2.0, thumb: snap });
        state.project.clips.splice(state.selectedClipIdx + 1, 0, defaultClip({ id: mid, type: 'photo', name: 'Freeze', duration: 2.0, thumb: snap }));
        state.selectedClipIdx++;
        toast('Freeze frame added (2s)');
        scheduleDraftSave(); renderEditor();
      };
      img.src = snap;
      return;
    }
    case 'crop': return openSliderToolSheet('Crop Zoom', clip, 'cropZoom', 1, 3, 0.05, 'x');
    case 'rotate': return openRotateSheet();
    case 'position': return openPositionSheet();
    case 'size': return openSliderToolSheet('Clip Size', clip, 'size', 0.3, 2.5, 0.05, 'x');
    case 'mirror':
      pushUndo(); clip.mirror = !clip.mirror; toast(clip.mirror ? 'Mirrored H' : 'Normal H'); scheduleDraftSave(); renderEditor(); return;
    case 'flip':
      pushUndo(); clip.flip = !clip.flip; toast(clip.flip ? 'Flipped V' : 'Normal V'); scheduleDraftSave(); renderEditor(); return;
    case 'fill':
      pushUndo(); clip.fitMode = clip.fitMode === 'fill' ? 'fit' : 'fill'; toast(clip.fitMode === 'fill' ? 'Fill Screen' : 'Fit Frame'); scheduleDraftSave(); renderEditor(); return;
    case 'bg': return openBgSheet();
    case 'border': return openBorderSheet();
    case 'blur': return openSliderToolSheet('Clip Blur', clip, 'blur', 0, 24, 0.5, 'px');
    case 'opacity': return openSliderToolSheet('Clip Opacity', clip, 'opacity', 0.05, 1, 0.05, '');
    case 'zoom': return openZoomSheet();
    case 'mosaic': return openMosaicSheet();
    case 'magnifier': return openMagnifierSheet();
    case 'kits': return openKitsSheet();
    case 'mask': return openMaskSheet();
    case 'story': return openStorySheet();
    case 'overlay_track': return openOverlayPickerSheet();
    case 'reverse':
      if (clip.mediaType === 'video' && (clip.trimEnd - clip.trimStart) > 12) {
        toast('Trim video under 12s for smooth reverse');
        return;
      }
      pushUndo(); clip.reverse = !clip.reverse; toast(clip.reverse ? 'Reverse ON' : 'Reverse OFF'); scheduleDraftSave(); renderEditor(); return;
    case 'keyframe': return openKeyframeSheet();
    case 'chroma': return openChromaSheet();
    case 'voice': return openVoiceoverSheet();
  }
}

function doSplitAtPlayhead() {
  const spans = computeClipSpans(state.project.clips);
  const s = spans.find((x) => state.playhead > x.start + 0.25 && state.playhead < x.end - 0.25);
  if (!s) { toast('Move playhead inside a clip to split'); return; }
  pushUndo();
  const localT = state.playhead - s.start;
  const srcSplit = s.clip.trimStart + localT * (s.clip.speed || 1);
  const right = { ...JSON.parse(JSON.stringify(s.clip)), id: uid('clip'), trimStart: srcSplit, transitionIn: { id: 'none', duration: 0.6 } };
  s.clip.trimEnd = srcSplit;
  state.project.clips.splice(s.index + 1, 0, right);
  state.selectedClipIdx = s.index + 1;
  toast('Clip split!');
  scheduleDraftSave(); renderEditor();
}

function openRatioSheet() {
  makeSheet('Video Settings', `
    <div class="ratio-grid">
      ${ASPECT_RATIOS.map((r) => `
        <button class="ratio-card ${state.project.aspectRatio === r.id ? 'active' : ''}" data-r="${r.id}">
          <div class="ratio-box" style="width:${r.bw}px;height:${r.bh}px;"></div>
          <span>${r.label}</span>
        </button>`).join('')}
    </div>
  `, (bd) => {
    bd.querySelectorAll('[data-r]').forEach((b) => {
      b.onclick = () => {
        pushUndo();
        state.project.aspectRatio = b.dataset.r;
        bd.querySelectorAll('.ratio-card').forEach((c) => c.classList.toggle('active', c.dataset.r === b.dataset.r));
        paintPreviewCanvas();
      };
    });
  });
}

function openFiltersSheet() {
  const clip = getActiveClip();
  makeSheet(`Filters (${FILTERS.length}) — 1st Free`, `
    <div class="preset-grid">
      ${FILTERS.map((f, i) => {
        const locked = !isItemUnlocked('filter', f.id, i);
        return `
          <button class="preset-item ${clip.filterId === f.id ? 'active' : ''}" data-fid="${f.id}" data-idx="${i}">
            ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
            <div class="preset-swatch" style="background:linear-gradient(135deg,#444,#FFD600);filter:${f.css};"></div>
            <span>${esc(f.name)}</span>
          </button>`;
      }).join('')}
    </div>
    <button class="btn-dark" style="width:100%;margin-top:12px;" id="fApplyAll">Apply Filter to All Clips</button>
  `, (bd) => {
    bd.querySelectorAll('[data-fid]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        const fid = b.dataset.fid;
        if (!(await requireUnlocked('filter', fid, idx, FILTERS[idx].name))) return;
        pushUndo(); clip.filterId = fid;
        paintPreviewCanvas();
        openFiltersSheet();
      };
    });
    bd.querySelector('#fApplyAll').onclick = () => {
      pushUndo();
      state.project.clips.forEach((c) => { c.filterId = clip.filterId; });
      toast('Filter applied to all clips');
    };
  });
}

function openFxSheet() {
  const clip = getActiveClip();
  makeSheet(`Effects FX (${FX_EFFECTS.length}) — 1st Free`, `
    <div class="preset-grid">
      ${FX_EFFECTS.map((f, i) => {
        const locked = !isItemUnlocked('fx', f.id, i);
        return `
          <button class="preset-item ${clip.fxId === f.id ? 'active' : ''}" data-fx="${f.id}" data-idx="${i}">
            ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
            <div style="font-size:20px;">${f.icon}</div>
            <span>${esc(f.name)}</span>
          </button>`;
      }).join('')}
    </div>
  `, (bd) => {
    bd.querySelectorAll('[data-fx]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        const id = b.dataset.fx;
        if (!(await requireUnlocked('fx', id, idx, FX_EFFECTS[idx].name))) return;
        pushUndo(); clip.fxId = id;
        paintPreviewCanvas();
        openFxSheet();
      };
    });
  });
}

function openTransitionsSheet(clipIdx) {
  const clip = state.project.clips[clipIdx];
  if (!clip) return;
  const cur = clip.transitionIn || { id: 'none', duration: 0.6 };
  makeSheet(`Transitions (${TRANSITIONS.length}) — 1st Free`, `
    <div class="slider-row">
      <div class="slider-label"><span>Duration</span><span class="val" id="trDurVal">${cur.duration.toFixed(1)}s</span></div>
      <input type="range" id="trDur" min="0.2" max="2.0" step="0.1" value="${cur.duration}" />
    </div>
    <div class="preset-grid">
      ${TRANSITIONS.map((tr, i) => {
        const locked = !isItemUnlocked('transition', tr.id, i);
        return `
          <button class="preset-item ${cur.id === tr.id ? 'active' : ''}" data-tr="${tr.id}" data-idx="${i}">
            ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
            <div style="font-size:18px;">${tr.icon}</div>
            <span>${esc(tr.name)}</span>
          </button>`;
      }).join('')}
    </div>
    <button class="btn-dark" style="width:100%;margin-top:12px;" id="trApplyAll">Apply Transition to All Cuts</button>
  `, (bd) => {
    bd.querySelector('#trDur').oninput = (e) => {
      clip.transitionIn = { ...(clip.transitionIn || { id: 'fade' }), duration: Number(e.target.value) };
      bd.querySelector('#trDurVal').textContent = `${Number(e.target.value).toFixed(1)}s`;
    };
    bd.querySelectorAll('[data-tr]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        const id = b.dataset.tr;
        if (!(await requireUnlocked('transition', id, idx, TRANSITIONS[idx].name))) return;
        pushUndo();
        clip.transitionIn = { id, duration: Number(bd.querySelector('#trDur').value) };
        toast(`Transition: ${TRANSITIONS[idx].name}`);
        openTransitionsSheet(clipIdx);
      };
    });
    bd.querySelector('#trApplyAll').onclick = () => {
      pushUndo();
      const val = { ...(clip.transitionIn || { id: 'none', duration: 0.6 }) };
      state.project.clips.forEach((c, i) => { if (i > 0) c.transitionIn = { ...val }; });
      toast('Applied to all cuts');
    };
  });
}

function openTrimSheet() {
  const clip = getActiveClip();
  const maxDur = clip.mediaType === 'video' ? Math.max(0.5, clip.origDuration || 30) : 30;
  makeSheet('Trim Clip Duration', `
    <div class="slider-row">
      <div class="slider-label"><span>Start</span><span class="val" id="tmSVal">${clip.trimStart.toFixed(1)}s</span></div>
      <input type="range" id="tmS" min="0" max="${Math.max(0, maxDur - 0.3).toFixed(1)}" step="0.1" value="${clip.trimStart}" />
    </div>
    <div class="slider-row">
      <div class="slider-label"><span>End</span><span class="val" id="tmEVal">${clip.trimEnd.toFixed(1)}s</span></div>
      <input type="range" id="tmE" min="0.3" max="${maxDur.toFixed(1)}" step="0.1" value="${Math.min(maxDur, clip.trimEnd)}" />
    </div>
    <div style="font-size:12px;color:#FFD600;text-align:center;font-weight:700;" id="tmLen">Duration: ${(clip.trimEnd - clip.trimStart).toFixed(2)}s</div>
  `, (bd) => {
    pushUndo();
    const s = bd.querySelector('#tmS'), e = bd.querySelector('#tmE');
    const upd = () => {
      let sv = Number(s.value), ev = Number(e.value);
      if (ev <= sv + 0.25) ev = Math.min(maxDur, sv + 0.25);
      clip.trimStart = sv; clip.trimEnd = ev;
      bd.querySelector('#tmSVal').textContent = `${sv.toFixed(1)}s`;
      bd.querySelector('#tmEVal').textContent = `${ev.toFixed(1)}s`;
      bd.querySelector('#tmLen').textContent = `Duration: ${(ev - sv).toFixed(2)}s`;
    };
    s.oninput = upd; e.oninput = upd;
  });
}

function openFlowSheet() {
  const clip = getActiveClip();
  makeSheet(`Flow Speed Curves (${FLOW_CURVES.length}) — 1st Free`, `
    <div class="preset-grid">
      ${FLOW_CURVES.map((c, i) => {
        const locked = !isItemUnlocked('flow', c.id, i);
        return `
          <button class="preset-item ${clip.flowId === c.id ? 'active' : ''}" data-fl="${c.id}" data-idx="${i}">
            ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
            <div style="font-size:20px;">${c.icon}</div>
            <span>${esc(c.name)}</span>
          </button>`;
      }).join('')}
    </div>
  `, (bd) => {
    bd.querySelectorAll('[data-fl]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        if (!(await requireUnlocked('flow', b.dataset.fl, idx, FLOW_CURVES[idx].name))) return;
        pushUndo(); clip.flowId = b.dataset.fl;
        toast(`Flow: ${FLOW_CURVES[idx].name}`); openFlowSheet();
      };
    });
  });
}

function openAiEditSheet() {
  const clip = getActiveClip();
  makeSheet('AI Edit (Smart Auto Enhance) — 1st Free', `
    <div class="preset-grid cols-2">
      ${AI_EDIT_PRESETS.map((p, i) => {
        const locked = !isItemUnlocked('ai_edit', p.id, i);
        return `
          <button class="preset-item" data-ai="${p.id}" data-idx="${i}">
            ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
            <div style="font-size:22px;">${p.icon}</div>
            <span>${esc(p.name)}</span>
          </button>`;
      }).join('')}
    </div>
  `, (bd) => {
    bd.querySelectorAll('[data-ai]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        if (!(await requireUnlocked('ai_edit', b.dataset.ai, idx, AI_EDIT_PRESETS[idx].name))) return;
        pushUndo();
        clip.adjust = { ...clip.adjust, ...AI_EDIT_PRESETS[idx].adj };
        paintPreviewCanvas();
        toast(`AI Edit: ${AI_EDIT_PRESETS[idx].name}`);
      };
    });
  });
}

function openAdjustSheet() {
  const clip = getActiveClip();
  const defs = [
    ['brightness', 'Brightness', -50, 50], ['contrast', 'Contrast', -50, 50],
    ['saturation', 'Saturation', -100, 100], ['exposure', 'Exposure', -50, 50],
    ['warmth', 'Warmth', -50, 50], ['tint', 'Tint', -50, 50],
    ['vibrance', 'Vibrance', -50, 50], ['vignette', 'Vignette', 0, 100],
    ['fade', 'Fade Matte', 0, 100],
  ];
  makeSheet('Color Adjust', defs.map(([k, lbl, mn, mx]) => `
    <div class="slider-row">
      <div class="slider-label"><span>${lbl}</span><span class="val" id="av_${k}">${clip.adjust[k] || 0}</span></div>
      <input type="range" data-adj="${k}" min="${mn}" max="${mx}" step="1" value="${clip.adjust[k] || 0}" />
    </div>`).join('') + `<button class="btn-dark" style="width:100%;" id="adjReset">Reset All</button>`,
  (bd) => {
    pushUndo();
    bd.querySelectorAll('[data-adj]').forEach((inp) => {
      inp.oninput = (e) => {
        const k = inp.dataset.adj;
        clip.adjust[k] = Number(e.target.value);
        bd.querySelector(`#av_${k}`).textContent = e.target.value;
        paintPreviewCanvas();
      };
    });
    bd.querySelector('#adjReset').onclick = () => {
      defs.forEach(([k]) => { clip.adjust[k] = 0; });
      paintPreviewCanvas(); openAdjustSheet();
    };
  });
}

function openSpeedSheet() {
  const clip = getActiveClip();
  makeSheet('Clip Speed', `
    <div class="slider-row">
      <div class="slider-label"><span>Speed</span><span class="val" id="spVal">${(clip.speed || 1).toFixed(2)}x</span></div>
      <input type="range" id="spR" min="0.25" max="4" step="0.05" value="${clip.speed || 1}" />
    </div>
    <div class="chip-row" style="margin-top:8px;">
      ${[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4].map((v) => `<button class="ratio-chip" data-sp="${v}">${v}x</button>`).join('')}
    </div>
  `, (bd) => {
    pushUndo();
    const r = bd.querySelector('#spR');
    r.oninput = () => { clip.speed = Number(r.value); bd.querySelector('#spVal').textContent = `${clip.speed.toFixed(2)}x`; };
    bd.querySelectorAll('[data-sp]').forEach((b) => {
      b.onclick = () => { clip.speed = Number(b.dataset.sp); r.value = clip.speed; bd.querySelector('#spVal').textContent = `${clip.speed.toFixed(2)}x`; };
    });
  });
}

function openSliderToolSheet(title, clip, key, min, max, step, unit) {
  makeSheet(title, `
    <div class="slider-row">
      <div class="slider-label"><span>${title}</span><span class="val" id="stVal">${(clip[key] ?? 1).toFixed(2)}${unit}</span></div>
      <input type="range" id="stR" min="${min}" max="${max}" step="${step}" value="${clip[key] ?? 1}" />
    </div>
  `, (bd) => {
    pushUndo();
    const r = bd.querySelector('#stR');
    r.oninput = () => {
      clip[key] = Number(r.value);
      bd.querySelector('#stVal').textContent = `${clip[key].toFixed(2)}${unit}`;
      paintPreviewCanvas();
    };
  });
}

function openRotateSheet() {
  const clip = getActiveClip();
  makeSheet('Rotate', `
    <div class="slider-row">
      <div class="slider-label"><span>Angle</span><span class="val" id="rotV">${clip.rotate || 0}°</span></div>
      <input type="range" id="rotR" min="-180" max="180" step="1" value="${clip.rotate || 0}" />
    </div>
    <div style="display:flex;gap:8px;margin-top:8px;">
      <button class="btn-dark" style="flex:1;" id="rotL">↺ -90°</button>
      <button class="btn-dark" style="flex:1;" id="rot0">Reset</button>
      <button class="btn-dark" style="flex:1;" id="rotR90">↻ +90°</button>
    </div>
  `, (bd) => {
    pushUndo();
    const r = bd.querySelector('#rotR'), v = bd.querySelector('#rotV');
    const set = (ang) => { clip.rotate = ((ang + 180) % 360 + 360) % 360 - 180; r.value = clip.rotate; v.textContent = `${clip.rotate}°`; paintPreviewCanvas(); };
    r.oninput = () => { clip.rotate = Number(r.value); v.textContent = `${clip.rotate}°`; paintPreviewCanvas(); };
    bd.querySelector('#rotL').onclick = () => set((clip.rotate || 0) - 90);
    bd.querySelector('#rot0').onclick = () => set(0);
    bd.querySelector('#rotR90').onclick = () => set((clip.rotate || 0) + 90);
  });
}

function openPositionSheet() {
  const clip = getActiveClip();
  makeSheet('Position Offset', `
    <div class="slider-row">
      <div class="slider-label"><span>Horizontal (X)</span><span class="val" id="pxV">${Math.round((clip.posX || 0) * 100)}%</span></div>
      <input type="range" id="pxR" min="-0.6" max="0.6" step="0.01" value="${clip.posX || 0}" />
    </div>
    <div class="slider-row">
      <div class="slider-label"><span>Vertical (Y)</span><span class="val" id="pyV">${Math.round((clip.posY || 0) * 100)}%</span></div>
      <input type="range" id="pyR" min="-0.6" max="0.6" step="0.01" value="${clip.posY || 0}" />
    </div>
    <button class="btn-dark" style="width:100%;" id="posReset">Center</button>
  `, (bd) => {
    pushUndo();
    const xr = bd.querySelector('#pxR'), yr = bd.querySelector('#pyR');
    xr.oninput = () => { clip.posX = Number(xr.value); bd.querySelector('#pxV').textContent = `${Math.round(clip.posX * 100)}%`; paintPreviewCanvas(); };
    yr.oninput = () => { clip.posY = Number(yr.value); bd.querySelector('#pyV').textContent = `${Math.round(clip.posY * 100)}%`; paintPreviewCanvas(); };
    bd.querySelector('#posReset').onclick = () => { clip.posX = 0; clip.posY = 0; xr.value = 0; yr.value = 0; paintPreviewCanvas(); };
  });
}

function openBgSheet() {
  const clip = getActiveClip();
  makeSheet('Background — 1st Free', `
    <div class="preset-grid">
      ${BG_STYLES.map((b, i) => {
        const locked = !isItemUnlocked('bg', b.id, i);
        const bgCss = b.type === 'gradient' ? `linear-gradient(135deg,${b.value[0]},${b.value[1]})` : b.type === 'blur' ? 'repeating-linear-gradient(45deg,#333,#333 6px,#555 6px,#555 12px)' : b.value;
        return `<button class="preset-item ${clip.bgStyle === b.id ? 'active' : ''}" data-bg="${b.id}" data-idx="${i}">
          ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
          <div class="preset-swatch" style="background:${bgCss};"></div>
          <span>${esc(b.name)}</span></button>`;
      }).join('')}
    </div>
  `, (bd) => {
    bd.querySelectorAll('[data-bg]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        if (!(await requireUnlocked('bg', b.dataset.bg, idx, BG_STYLES[idx].name))) return;
        pushUndo(); clip.bgStyle = b.dataset.bg; paintPreviewCanvas(); openBgSheet();
      };
    });
  });
}

function openBorderSheet() {
  const clip = getActiveClip();
  makeSheet('Border Frame — 1st Free', `
    <div class="preset-grid">
      ${BORDER_STYLES.map((b, i) => {
        const locked = !isItemUnlocked('border', b.id, i);
        return `<button class="preset-item ${clip.borderStyle === b.id ? 'active' : ''}" data-bd="${b.id}" data-idx="${i}">
          ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
          <div class="preset-swatch" style="background:#111;border:4px solid ${b.width ? b.color : '#444'};"></div>
          <span>${esc(b.name)}</span></button>`;
      }).join('')}
    </div>
  `, (bd) => {
    bd.querySelectorAll('[data-bd]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        if (!(await requireUnlocked('border', b.dataset.bd, idx, BORDER_STYLES[idx].name))) return;
        pushUndo(); clip.borderStyle = b.dataset.bd; clip.borderColor = BORDER_STYLES[idx].color; paintPreviewCanvas(); openBorderSheet();
      };
    });
  });
}

function openZoomSheet() {
  const clip = getActiveClip();
  makeSheet('Ken Burns Zoom — 1st Free', `
    <div class="preset-grid">
      ${ZOOM_PRESETS.map((z, i) => {
        const locked = !isItemUnlocked('zoom', z.id, i);
        return `<button class="preset-item ${clip.zoomPreset === z.id ? 'active' : ''}" data-zm="${z.id}" data-idx="${i}">
          ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
          <div style="font-size:20px;">${z.icon}</div><span>${esc(z.name)}</span></button>`;
      }).join('')}
    </div>
  `, (bd) => {
    bd.querySelectorAll('[data-zm]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        if (!(await requireUnlocked('zoom', b.dataset.zm, idx, ZOOM_PRESETS[idx].name))) return;
        pushUndo(); clip.zoomPreset = b.dataset.zm; paintPreviewCanvas(); openZoomSheet();
      };
    });
  });
}

function openMosaicSheet() {
  const clip = getActiveClip();
  const m = clip.mosaic || (clip.mosaic = { style: 'none', x: 0.5, y: 0.5, size: 0.28 });
  makeSheet('Mosaic / Censor — 1st Free', `
    <div class="preset-grid cols-3">
      ${MOSAIC_STYLES.map((s, i) => {
        const locked = !isItemUnlocked('mosaic', s.id, i);
        return `<button class="preset-item ${m.style === s.id ? 'active' : ''}" data-ms="${s.id}" data-idx="${i}">
          ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
          <span>${esc(s.name)}</span></button>`;
      }).join('')}
    </div>
    <div class="slider-row"><div class="slider-label"><span>X</span></div><input type="range" id="mx" min="0.1" max="0.9" step="0.02" value="${m.x}" /></div>
    <div class="slider-row"><div class="slider-label"><span>Y</span></div><input type="range" id="my" min="0.1" max="0.9" step="0.02" value="${m.y}" /></div>
    <div class="slider-row"><div class="slider-label"><span>Size</span></div><input type="range" id="msz" min="0.12" max="0.7" step="0.02" value="${m.size}" /></div>
  `, (bd) => {
    bd.querySelectorAll('[data-ms]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        if (!(await requireUnlocked('mosaic', b.dataset.ms, idx, MOSAIC_STYLES[idx].name))) return;
        pushUndo(); m.style = b.dataset.ms; paintPreviewCanvas(); openMosaicSheet();
      };
    });
    bd.querySelector('#mx').oninput = (e) => { m.x = Number(e.target.value); paintPreviewCanvas(); };
    bd.querySelector('#my').oninput = (e) => { m.y = Number(e.target.value); paintPreviewCanvas(); };
    bd.querySelector('#msz').oninput = (e) => { m.size = Number(e.target.value); paintPreviewCanvas(); };
  });
}

function openMagnifierSheet() {
  const clip = getActiveClip();
  const mg = clip.magnifier || (clip.magnifier = { style: 'none', x: 0.5, y: 0.5, size: 0.16 });
  makeSheet('Magnifier Lens — 1st Free', `
    <div class="preset-grid cols-3">
      ${MAGNIFIER_STYLES.map((s, i) => {
        const locked = !isItemUnlocked('magnifier', s.id, i);
        return `<button class="preset-item ${mg.style === s.id ? 'active' : ''}" data-mg="${s.id}" data-idx="${i}">
          ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
          <span>${esc(s.name)}</span></button>`;
      }).join('')}
    </div>
    <div class="slider-row"><div class="slider-label"><span>X</span></div><input type="range" id="mgx" min="0.1" max="0.9" step="0.02" value="${mg.x}" /></div>
    <div class="slider-row"><div class="slider-label"><span>Y</span></div><input type="range" id="mgy" min="0.1" max="0.9" step="0.02" value="${mg.y}" /></div>
    <div class="slider-row"><div class="slider-label"><span>Lens Size</span></div><input type="range" id="mgsz" min="0.08" max="0.32" step="0.01" value="${mg.size}" /></div>
  `, (bd) => {
    bd.querySelectorAll('[data-mg]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        if (!(await requireUnlocked('magnifier', b.dataset.mg, idx, MAGNIFIER_STYLES[idx].name))) return;
        pushUndo(); mg.style = b.dataset.mg; paintPreviewCanvas(); openMagnifierSheet();
      };
    });
    bd.querySelector('#mgx').oninput = (e) => { mg.x = Number(e.target.value); paintPreviewCanvas(); };
    bd.querySelector('#mgy').oninput = (e) => { mg.y = Number(e.target.value); paintPreviewCanvas(); };
    bd.querySelector('#mgsz').oninput = (e) => { mg.size = Number(e.target.value); paintPreviewCanvas(); };
  });
}

function openMaskSheet() {
  const clip = getActiveClip();
  makeSheet('Mask Shapes — 1st Free', `
    <div class="preset-grid">
      ${MASKS.map((m, i) => {
        const locked = !isItemUnlocked('mask', m.id, i);
        return `<button class="preset-item ${clip.maskId === m.id ? 'active' : ''}" data-mk="${m.id}" data-idx="${i}">
          ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
          <div style="font-size:20px;">${m.icon}</div><span>${esc(m.name)}</span></button>`;
      }).join('')}
    </div>
  `, (bd) => {
    bd.querySelectorAll('[data-mk]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        if (!(await requireUnlocked('mask', b.dataset.mk, idx, MASKS[idx].name))) return;
        pushUndo(); clip.maskId = b.dataset.mk; paintPreviewCanvas(); openMaskSheet();
      };
    });
  });
}

function openKitsSheet() {
  makeSheet('1-Click Kits — 1st Free', `
    <div class="preset-grid cols-2">
      ${KITS.map((k, i) => {
        const locked = !isItemUnlocked('kit', k.id, i);
        return `<button class="preset-item" data-kit="${k.id}" data-idx="${i}">
          ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
          <div style="font-size:22px;">${k.icon}</div><span>${esc(k.name)}</span></button>`;
      }).join('')}
    </div>
  `, (bd) => {
    bd.querySelectorAll('[data-kit]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        const k = KITS[idx];
        if (!(await requireUnlocked('kit', k.id, idx, k.name))) return;
        pushUndo();
        if (k.id === 'none') {
          state.project.clips.forEach((c) => { c.filterId = 'none'; c.fxId = 'none'; c.transitionIn = { id: 'none', duration: 0.6 }; });
        } else {
          state.project.clips.forEach((c, ci) => {
            c.filterId = k.filter || 'none';
            c.fxId = k.fx || 'none';
            if (ci > 0) c.transitionIn = { id: k.trans || 'fade', duration: 0.6 };
          });
          state.project.texts.push({
            id: uid('txt'), text: k.text, start: 0, end: Math.min(3, getTotalDuration(state.project) || 3),
            x: 0.5, y: 0.5, font: k.font, fontSize: 50, bold: true, color: k.color,
            strokeColor: '#000', strokeWidth: 4, shadow: true, bg: 'transparent', align: 'center', opacity: 1, scale: 1, rotate: 0, anim: 'pop',
          });
        }
        toast(`Kit applied: ${k.name}`);
        paintPreviewCanvas();
      };
    });
  });
}

function openStorySheet() {
  makeSheet('Story Templates — 1st Free', `
    <div class="preset-grid cols-2">
      ${STORY_TEMPLATES.map((s, i) => {
        const locked = !isItemUnlocked('story', s.id, i);
        return `<button class="preset-item" data-st="${s.id}" data-idx="${i}">
          ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
          <div style="font-size:20px;">${s.icon}</div><span>${esc(s.name)}</span></button>`;
      }).join('')}
    </div>
  `, (bd) => {
    bd.querySelectorAll('[data-st]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        const s = STORY_TEMPLATES[idx];
        if (!(await requireUnlocked('story', s.id, idx, s.name))) return;
        pushUndo();
        if (s.id === 'none') {
          openTextEditorSheet(null);
          return;
        }
        const tot = Math.max(2, getTotalDuration(state.project));
        state.project.texts.push({
          id: uid('txt'), text: s.sub ? `${s.text}\n${s.sub}` : s.text,
          start: state.playhead, end: Math.min(tot, state.playhead + 3),
          x: 0.5, y: s.y || 0.5, font: s.font, fontSize: 44, bold: true,
          color: s.color, strokeColor: '#000', strokeWidth: 3, shadow: true,
          bg: s.bg || 'transparent', align: 'center', opacity: 1, scale: 1, rotate: 0, anim: 'slide_up',
        });
        toast(`Added ${s.name}`);
        paintPreviewCanvas();
      };
    });
  });
}

function openKeyframeSheet() {
  const clip = getActiveClip();
  const k = clip.keyframe || (clip.keyframe = { enabled: false, startX: 0, startY: 0, startScale: 1, endX: 0, endY: 0, endScale: 1.25, startOpacity: 1, endOpacity: 1 });
  makeSheet('Keyframes (Start → End)', `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
      <strong>Enable Keyframe Motion</strong>
      <button class="${k.enabled ? 'btn-yellow' : 'btn-dark'}" style="padding:6px 14px;" id="kfTog">${k.enabled ? 'ON' : 'OFF'}</button>
    </div>
    <div class="slider-row"><div class="slider-label"><span>Start Zoom</span><span class="val">${k.startScale}x</span></div><input type="range" id="kfSs" min="0.5" max="2.5" step="0.05" value="${k.startScale}" /></div>
    <div class="slider-row"><div class="slider-label"><span>End Zoom</span><span class="val">${k.endScale}x</span></div><input type="range" id="kfEs" min="0.5" max="2.5" step="0.05" value="${k.endScale}" /></div>
    <div class="slider-row"><div class="slider-label"><span>End Pan X</span></div><input type="range" id="kfEx" min="-0.4" max="0.4" step="0.02" value="${k.endX}" /></div>
    <div class="slider-row"><div class="slider-label"><span>End Pan Y</span></div><input type="range" id="kfEy" min="-0.4" max="0.4" step="0.02" value="${k.endY}" /></div>
  `, (bd) => {
    pushUndo();
    bd.querySelector('#kfTog').onclick = () => { k.enabled = !k.enabled; paintPreviewCanvas(); openKeyframeSheet(); };
    bd.querySelector('#kfSs').oninput = (e) => { k.startScale = Number(e.target.value); paintPreviewCanvas(); };
    bd.querySelector('#kfEs').oninput = (e) => { k.endScale = Number(e.target.value); paintPreviewCanvas(); };
    bd.querySelector('#kfEx').oninput = (e) => { k.endX = Number(e.target.value); paintPreviewCanvas(); };
    bd.querySelector('#kfEy').oninput = (e) => { k.endY = Number(e.target.value); paintPreviewCanvas(); };
  });
}

function openChromaSheet() {
  const pip = state.project.overlays.find((o) => o.kind === 'pip' && (!state.selectedOverlay || o.id === state.selectedOverlay.id))
    || state.project.overlays.find((o) => o.kind === 'pip');
  if (!pip) {
    toast('Add a PIP video/photo overlay first!');
    openOverlayPickerSheet();
    return;
  }
  const ck = pip.chromaKey || (pip.chromaKey = { enabled: false, threshold: 65 });
  makeSheet('Chroma Key (Green Screen)', `
    <div style="font-size:12px;color:#A1A1B0;margin-bottom:8px;">Active Overlay: <strong>${esc(pip.name)}</strong></div>
    <button class="${ck.enabled ? 'btn-yellow' : 'btn-dark'}" style="width:100%;margin-bottom:10px;" id="ckTog">${ck.enabled ? 'Green Screen Removal: ON' : 'Turn ON Green Screen Removal'}</button>
    <div class="slider-row"><div class="slider-label"><span>Threshold</span><span class="val" id="ckVal">${ck.threshold}</span></div><input type="range" id="ckThr" min="20" max="140" value="${ck.threshold}" /></div>
  `, (bd) => {
    pushUndo();
    bd.querySelector('#ckTog').onclick = () => { ck.enabled = !ck.enabled; paintPreviewCanvas(); openChromaSheet(); };
    bd.querySelector('#ckThr').oninput = (e) => { ck.threshold = Number(e.target.value); bd.querySelector('#ckVal').textContent = e.target.value; paintPreviewCanvas(); };
  });
}

// Text / Subtitle + 66 Indian & English Fonts Editor!
function openTextEditorSheet(existing) {
  const tot = Math.max(2, getTotalDuration(state.project));
  let item = existing;
  if (!item) {
    pushUndo();
    item = {
      id: uid('txt'), text: 'Your Text', start: state.playhead, end: Math.min(tot, state.playhead + 3),
      x: 0.5, y: 0.5, font: 'Poppins', fontSize: 48, bold: true, color: '#FFD600',
      strokeColor: '#000000', strokeWidth: 3, shadow: true, glow: false,
      bg: 'transparent', align: 'center', opacity: 1, scale: 1, rotate: 0, anim: 'none',
    };
    state.project.texts.push(item);
    state.selectedOverlay = { type: 'text', id: item.id };
  }
  const palette = ['#FFFFFF', '#FFD600', '#0D0D0F', '#FF4D4F', '#22C55E', '#38BDF8', '#A855F7', '#EC4899', '#F97316', '#FFE566'];
  const bgPalette = ['transparent', '#0D0D0FCC', '#FFD600EE', '#DC2626DD', '#FFFFFFDD', '#1E3A8ADD'];
  const langs = ['All', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'Bengali', 'Gujarati', 'Punjabi', 'Odia', 'Urdu', 'English'];
  let activeLang = 'All';

  const drawSheet = () => {
    const filteredFonts = activeLang === 'All' ? FONTS : FONTS.filter((f) => f.lang === activeLang);
    makeSheet('Text & Indian Fonts (66+) — 1st Free', `
      <textarea class="text-input" id="txInp" rows="2" placeholder="Enter Telugu, Hindi, Tamil, English...">${esc(item.text)}</textarea>

      <div class="section-label"><span>Language Fonts</span></div>
      <div class="chip-row" style="margin-bottom:8px;">
        ${langs.map((l) => `<button class="ratio-chip" style="${activeLang === l ? 'background:#FFD600;color:#0D0D0F;border-color:#FFD600;' : ''}" data-flang="${l}">${l}</button>`).join('')}
      </div>
      <div class="preset-grid cols-2" style="max-height:175px;overflow-y:auto;">
        ${filteredFonts.map((f) => {
          const origIdx = FONTS.indexOf(f);
          const locked = !isItemUnlocked('font', f.id, origIdx);
          return `
            <button class="preset-item ${item.font === f.id ? 'active' : ''}" data-font="${esc(f.id)}" data-fidx="${origIdx}">
              ${origIdx === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
              <span style="font-family:'${f.id}',sans-serif;font-size:15px;">${esc(f.sample)}</span>
              <span style="font-size:9px;opacity:0.75;">${esc(f.name)} • ${esc(f.lang)}</span>
            </button>`;
        }).join('')}
      </div>

      <div class="section-label"><span>Text Color</span></div>
      <div class="color-row">${palette.map((c) => `<button class="color-dot ${item.color === c ? 'active' : ''}" data-tc="${c}" style="background:${c};"></button>`).join('')}</div>

      <div class="section-label"><span>Background Box</span></div>
      <div class="color-row">${bgPalette.map((c) => `<button class="color-dot ${item.bg === c ? 'active' : ''}" data-tbg="${c}" style="background:${c === 'transparent' ? 'repeating-conic-gradient(#555 0 25%,#222 0 50%) 0/12px 12px' : c};"></button>`).join('')}</div>

      <div class="section-label"><span>Animation</span></div>
      <div class="chip-row">
        ${TEXT_ANIMS.map((a, i) => `<button class="ratio-chip" data-tanim="${a.id}" style="${item.anim === a.id ? 'border-color:#FFD600;color:#FFD600;' : ''}">${esc(a.name)}</button>`).join('')}
      </div>

      <div class="slider-row"><div class="slider-label"><span>Size</span><span class="val">${item.fontSize}</span></div><input type="range" id="txSz" min="18" max="110" value="${item.fontSize}" /></div>
      <div class="slider-row"><div class="slider-label"><span>Outline Stroke</span><span class="val">${item.strokeWidth || 0}</span></div><input type="range" id="txStr" min="0" max="12" value="${item.strokeWidth || 0}" /></div>
      <div class="slider-row"><div class="slider-label"><span>Start Time</span><span class="val">${item.start.toFixed(1)}s</span></div><input type="range" id="txSt" min="0" max="${Math.max(0.5, tot - 0.3).toFixed(1)}" step="0.1" value="${item.start}" /></div>
      <div class="slider-row"><div class="slider-label"><span>End Time</span><span class="val">${item.end.toFixed(1)}s</span></div><input type="range" id="txEn" min="0.4" max="${tot.toFixed(1)}" step="0.1" value="${Math.min(tot, item.end)}" /></div>
      <div style="display:flex;gap:8px;margin-top:8px;">
        <button class="btn-dark" style="flex:1;" id="txGlow">${item.glow ? 'Glow: ON' : 'Glow: OFF'}</button>
        <button class="pill-btn danger" style="padding:10px 14px;" id="txDel">Delete Text</button>
      </div>
    `, (bd, close) => {
      bd.querySelector('#txInp').oninput = (e) => { item.text = e.target.value; paintPreviewCanvas(); };
      bd.querySelectorAll('[data-flang]').forEach((b) => { b.onclick = () => { activeLang = b.dataset.flang; drawSheet(); }; });
      bd.querySelectorAll('[data-font]').forEach((b) => {
        b.onclick = async () => {
          const idx = Number(b.dataset.fidx);
          const f = FONTS[idx];
          if (!(await requireUnlocked('font', f.id, idx, f.name))) return;
          item.font = f.id; paintPreviewCanvas(); drawSheet();
        };
      });
      bd.querySelectorAll('[data-tc]').forEach((b) => { b.onclick = () => { item.color = b.dataset.tc; paintPreviewCanvas(); drawSheet(); }; });
      bd.querySelectorAll('[data-tbg]').forEach((b) => { b.onclick = () => { item.bg = b.dataset.tbg; paintPreviewCanvas(); drawSheet(); }; });
      bd.querySelectorAll('[data-tanim]').forEach((b) => { b.onclick = () => { item.anim = b.dataset.tanim; paintPreviewCanvas(); drawSheet(); }; });
      bd.querySelector('#txSz').oninput = (e) => { item.fontSize = Number(e.target.value); paintPreviewCanvas(); };
      bd.querySelector('#txStr').oninput = (e) => { item.strokeWidth = Number(e.target.value); paintPreviewCanvas(); };
      bd.querySelector('#txSt').oninput = (e) => { item.start = Number(e.target.value); if (item.end < item.start + 0.3) item.end = Math.min(tot, item.start + 0.3); paintPreviewCanvas(); };
      bd.querySelector('#txEn').oninput = (e) => { item.end = Math.max(item.start + 0.3, Number(e.target.value)); paintPreviewCanvas(); };
      bd.querySelector('#txGlow').onclick = () => { item.glow = !item.glow; paintPreviewCanvas(); drawSheet(); };
      bd.querySelector('#txDel').onclick = () => {
        state.project.texts = state.project.texts.filter((t) => t.id !== item.id);
        state.selectedOverlay = null;
        close();
      };
    });
  };
  drawSheet();
}

function openOverlayPickerSheet() {
  makeSheet('Add Sticker or PIP Overlay', `
    <button class="btn-yellow" style="width:100%;margin-bottom:12px;" id="ovAddPip">+ Add Photo / Video Overlay (PIP)</button>
    <div class="section-label"><span>Stickers (${STICKERS.length}) — 1st Free</span></div>
    <div class="preset-grid">
      ${STICKERS.map((em, i) => {
        const locked = !isItemUnlocked('sticker', `stk_${i}`, i);
        return `<button class="preset-item" data-stk="${i}">
          ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
          <span style="font-size:26px;">${em}</span></button>`;
      }).join('')}
    </div>
  `, (bd, close) => {
    bd.querySelector('#ovAddPip').onclick = () => { close(); openPicker('pip', state.project.aspectRatio, 'all'); };
    bd.querySelectorAll('[data-stk]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.stk);
        if (!(await requireUnlocked('sticker', `stk_${idx}`, idx, `Sticker ${STICKERS[idx]}`))) return;
        pushUndo();
        const tot = Math.max(2, getTotalDuration(state.project));
        const ov = {
          id: uid('ov'), kind: 'sticker', emoji: STICKERS[idx], name: STICKERS[idx],
          start: state.playhead, end: Math.min(tot, state.playhead + 3),
          x: 0.5, y: 0.45, scale: 1, rotate: 0, opacity: 1,
        };
        state.project.overlays.push(ov);
        state.selectedOverlay = { type: 'overlay', id: ov.id };
        toast('Sticker added — drag on video!');
        close();
      };
    });
  });
}

function openOverlayEditSheet(ov) {
  const tot = Math.max(2, getTotalDuration(state.project));
  makeSheet(`Overlay: ${ov.name || 'Item'}`, `
    <div class="slider-row"><div class="slider-label"><span>Scale</span></div><input type="range" id="ovSc" min="0.3" max="3.5" step="0.05" value="${ov.scale ?? 1}" /></div>
    <div class="slider-row"><div class="slider-label"><span>Opacity</span></div><input type="range" id="ovOp" min="0.1" max="1" step="0.05" value="${ov.opacity ?? 1}" /></div>
    <div class="slider-row"><div class="slider-label"><span>Start</span><span class="val">${ov.start.toFixed(1)}s</span></div><input type="range" id="ovSt" min="0" max="${Math.max(0.5, tot - 0.3).toFixed(1)}" step="0.1" value="${ov.start}" /></div>
    <div class="slider-row"><div class="slider-label"><span>End</span><span class="val">${ov.end.toFixed(1)}s</span></div><input type="range" id="ovEn" min="0.4" max="${tot.toFixed(1)}" step="0.1" value="${Math.min(tot, ov.end)}" /></div>
    ${ov.kind === 'pip' ? `<button class="btn-dark" style="width:100%;margin:8px 0;" id="ovChroma">Green Screen / Chroma Key</button>` : ''}
    <button class="pill-btn danger" style="width:100%;justify-content:center;padding:10px;" id="ovDel">Delete Overlay</button>
  `, (bd, close) => {
    pushUndo();
    bd.querySelector('#ovSc').oninput = (e) => { ov.scale = Number(e.target.value); paintPreviewCanvas(); };
    bd.querySelector('#ovOp').oninput = (e) => { ov.opacity = Number(e.target.value); paintPreviewCanvas(); };
    bd.querySelector('#ovSt').oninput = (e) => { ov.start = Number(e.target.value); paintPreviewCanvas(); };
    bd.querySelector('#ovEn').oninput = (e) => { ov.end = Number(e.target.value); paintPreviewCanvas(); };
    const ch = bd.querySelector('#ovChroma');
    if (ch) ch.onclick = () => { state.selectedOverlay = { type: 'overlay', id: ov.id }; openChromaSheet(); };
    bd.querySelector('#ovDel').onclick = () => {
      state.project.overlays = state.project.overlays.filter((o) => o.id !== ov.id);
      state.selectedOverlay = null; close();
    };
  });
}

function openAudioSheet() {
  makeSheet('Music, SFX & Voiceover', `
    <div style="display:flex;gap:8px;margin-bottom:12px;">
      <button class="btn-yellow" style="flex:1;" id="auFile">+ Import Audio</button>
      <button class="btn-dark" style="flex:1;" id="auVoice">🎙 Record Voice</button>
    </div>
    <div class="section-label"><span>Copyright-Free Beats (Offline) — 1st Free</span></div>
    <div class="preset-grid cols-2">
      ${BGM_LIST.map((b, i) => {
        const locked = !isItemUnlocked('bgm', b.id, i);
        return `<button class="preset-item" data-bgm="${b.id}" data-idx="${i}">
          ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
          <span>🎵 ${esc(b.name)}</span><span style="font-size:9px;opacity:0.7;">${b.bpm} BPM</span></button>`;
      }).join('')}
    </div>
    <div class="section-label"><span>Sound Effects (SFX) — 1st Free</span></div>
    <div class="preset-grid cols-3">
      ${SFX_LIST.map((s, i) => {
        const locked = !isItemUnlocked('sfx', s.id, i);
        return `<button class="preset-item" data-sfx="${s.id}" data-idx="${i}">
          ${i === 0 ? '<span class="free-tag">FREE</span>' : locked ? '<span class="lock-tag">AD</span>' : ''}
          <span>🔊 ${esc(s.name)}</span></button>`;
      }).join('')}
    </div>
  `, (bd, close) => {
    bd.querySelector('#auFile').onclick = () => {
      suppressAppOpenOnce();
      const inp = document.getElementById('audioFileInput');
      inp.value = '';
      inp.onchange = (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const url = URL.createObjectURL(f);
        const a = new Audio(url);
        a.onloadedmetadata = () => {
          pushUndo();
          const tot = getTotalDuration(state.project) || 10;
          state.project.audioTracks.push({
            id: uid('aud'), kind: 'file', name: f.name, start: state.playhead,
            end: Math.min(tot, state.playhead + (a.duration || 10)), volume: 0.9, blob: f, url, muted: false,
          });
          toast('Audio added!'); close();
        };
      };
      inp.click();
    };
    bd.querySelector('#auVoice').onclick = () => { close(); openVoiceoverSheet(); };
    bd.querySelectorAll('[data-bgm]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        const bgm = BGM_LIST[idx];
        if (!(await requireUnlocked('bgm', bgm.id, idx, bgm.name))) return;
        pushUndo();
        const tot = Math.max(4, getTotalDuration(state.project));
        state.project.audioTracks.push({
          id: uid('bgm'), kind: 'bgm', presetId: bgm.id, name: bgm.name,
          start: 0, end: tot, volume: 0.75, muted: false,
        });
        toast(`Added ${bgm.name}`); close();
      };
    });
    bd.querySelectorAll('[data-sfx]').forEach((b) => {
      b.onclick = async () => {
        const idx = Number(b.dataset.idx);
        const sfx = SFX_LIST[idx];
        if (!(await requireUnlocked('sfx', sfx.id, idx, sfx.name))) return;
        previewSfx(sfx.id);
        pushUndo();
        state.project.audioTracks.push({
          id: uid('sfx'), kind: 'sfx', presetId: sfx.id, name: sfx.name,
          start: state.playhead, end: state.playhead + sfx.dur, volume: 1.0, muted: false,
        });
        toast(`SFX added: ${sfx.name}`); close();
      };
    });
  });
}

function openAudioTrackEditSheet(id) {
  const tr = state.project.audioTracks.find((t) => t.id === id);
  if (!tr) return;
  makeSheet(`Audio: ${tr.name}`, `
    <div class="slider-row"><div class="slider-label"><span>Volume</span><span class="val">${Math.round((tr.volume ?? 1) * 100)}%</span></div><input type="range" id="auV" min="0" max="1" step="0.05" value="${tr.volume ?? 1}" /></div>
    <button class="pill-btn danger" style="width:100%;justify-content:center;padding:10px;" id="auDel">Remove Track</button>
  `, (bd, close) => {
    pushUndo();
    bd.querySelector('#auV').oninput = (e) => { tr.volume = Number(e.target.value); };
    bd.querySelector('#auDel').onclick = () => {
      state.project.audioTracks = state.project.audioTracks.filter((x) => x.id !== id);
      close();
    };
  });
}

function openVoiceoverSheet() {
  const rec = createVoiceRecorder();
  let recording = false;
  makeSheet('Voiceover Recorder', `
    <div style="text-align:center;padding:12px 0;">
      <div id="voStatus" style="font-size:14px;font-weight:700;margin-bottom:14px;color:#FFD600;">Ready to record at ${fmtTime(state.playhead)}</div>
      <button class="btn-yellow" style="padding:14px 28px;border-radius:99px;" id="voBtn">🎙 Start Recording</button>
    </div>
  `, (bd, close) => {
    const btn = bd.querySelector('#voBtn');
    const st = bd.querySelector('#voStatus');
    btn.onclick = async () => {
      if (!recording) {
        try {
          suppressAppOpenOnce();
          await rec.start();
          recording = true;
          btn.textContent = '⏹ Stop & Save';
          btn.style.background = '#FF4D4F';
          btn.style.color = '#FFF';
          st.textContent = '● Recording Voiceover...';
        } catch (e) {
          st.textContent = e?.message || 'Microphone permission denied';
        }
      } else {
        const res = await rec.stop();
        recording = false;
        pushUndo();
        state.project.audioTracks.push({
          id: uid('vo'), kind: 'voice', name: 'Voiceover',
          start: state.playhead, end: state.playhead + res.duration,
          volume: 1.0, blob: res.blob, url: res.url, muted: false,
        });
        toast('Voiceover saved!'); close();
      }
    };
  }, () => { if (recording) rec.cancel(); });
}

function openMixerSheet() {
  const mx = state.project.mixer || (state.project.mixer = { original: 1, music: 0.85, voice: 1, sfx: 0.9 });
  makeSheet('Audio Mixer', ['original', 'music', 'voice', 'sfx'].map((k) => `
    <div class="slider-row">
      <div class="slider-label"><span style="text-transform:capitalize;">${k} Volume</span><span class="val" id="mx_${k}">${Math.round(mx[k] * 100)}%</span></div>
      <input type="range" data-mx="${k}" min="0" max="1" step="0.05" value="${mx[k]}" />
    </div>`).join(''),
  (bd) => {
    bd.querySelectorAll('[data-mx]').forEach((inp) => {
      inp.oninput = (e) => {
        const k = inp.dataset.mx;
        mx[k] = Number(e.target.value);
        bd.querySelector(`#mx_${k}`).textContent = `${Math.round(mx[k] * 100)}%`;
      };
    });
  });
}

function openCoverSheet() {
  makeSheet('Video Cover Thumbnail', `
    <button class="btn-yellow" style="width:100%;margin-bottom:10px;" id="cvFrame">Use Current Frame as Cover</button>
    <button class="btn-dark" style="width:100%;" id="cvPick">Pick Custom Image from Gallery</button>
  `, (bd, close) => {
    bd.querySelector('#cvFrame').onclick = () => {
      const c = document.getElementById('previewCanvas');
      if (c) state.project.coverThumb = c.toDataURL('image/jpeg', 0.8);
      toast('Cover updated!'); close();
    };
    bd.querySelector('#cvPick').onclick = () => {
      suppressAppOpenOnce();
      const inp = document.getElementById('coverFileInput');
      inp.value = '';
      inp.onchange = (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => { state.project.coverThumb = r.result; toast('Cover updated!'); close(); };
        r.readAsDataURL(f);
      };
      inp.click();
    };
  });
}

function openEditorMoreSheet() {
  makeSheet('Project Options', `
    <div class="list-stack">
      <button class="btn-dark" id="emRename">Rename Project</button>
      <button class="btn-dark" id="emSave">Save Draft Now</button>
      <button class="btn-dark" id="emReset">Reset Filters & FX on All Clips</button>
      <button class="btn-dark" id="emInfo">Project Duration & Details</button>
    </div>
  `, (bd, close) => {
    bd.querySelector('#emRename').onclick = () => {
      close();
      openTextPromptModal('Rename Project', state.project.title, (val) => {
        if (val.trim()) state.project.title = val.trim();
        scheduleDraftSave();
      });
    };
    bd.querySelector('#emSave').onclick = async () => {
      await saveDraft({ ...state.project, audioTracks: (state.project.audioTracks || []).map(({ blob, url, ...rest }) => rest) });
      toast('Draft saved offline!'); close();
    };
    bd.querySelector('#emReset').onclick = () => {
      pushUndo();
      state.project.clips.forEach((c) => { c.filterId = 'none'; c.fxId = 'none'; c.blur = 0; c.maskId = 'none'; });
      toast('Reset complete'); close();
    };
    bd.querySelector('#emInfo').onclick = () => {
      close();
      openInfoModal(state.project.title, [
        `Clips: ${state.project.clips.length}`,
        `Total Duration: ${fmtTime(getTotalDuration(state.project))}`,
        `Aspect Ratio: ${state.project.aspectRatio}`,
        `Texts: ${state.project.texts.length} • Overlays: ${state.project.overlays.length}`,
      ]);
    };
  });
}

// ======================== EXPORT SCREEN (Screenshot 7) ========================
function renderExportScreen() {
  const proj = state.project;
  if (!proj) { state.screen = 'dashboard'; render(); return; }
  const totalDur = Math.max(0.5, getTotalDuration(proj));
  const estMb = Math.max(0.2, ((totalDur * state.exportBitrate) / 8) + totalDur * 0.02);
  const resSteps = [480, 540, 720, 1080];
  const fpsSteps = [24, 25, 30, 50, 60];
  const resIdx = Math.max(0, resSteps.indexOf(state.exportRes));
  const fpsIdx = Math.max(0, fpsSteps.indexOf(state.exportFps));

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="icon-btn" id="exClose">${ICO.close}</button>
        <div style="font-weight:800;font-size:15px;">Export Video</div>
        <div style="width:38px;"></div>
      </div>

      <div class="export-body">
        <div class="export-thumb-wrap">
          ${proj.coverThumb || proj.clips[0]?.thumb
            ? `<img class="export-thumb" src="${proj.coverThumb || proj.clips[0].thumb}" />`
            : `<div class="export-thumb" style="width:140px;height:200px;display:flex;align-items:center;justify-content:center;">🎬</div>`}
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
          <div>
            <div style="font-size:15px;font-weight:800;">Export Setting</div>
            <div style="font-size:12px;color:#FFD600;font-weight:700;" id="exSum">${state.exportRes}p / ${state.exportFps}fps • No Watermark</div>
          </div>
          <div class="seg-toggle">
            <button id="exAuto" class="${state.exportAuto ? 'active' : ''}">Auto</button>
            <button id="exManual" class="${!state.exportAuto ? 'active' : ''}">Manual</button>
          </div>
        </div>

        <div style="${state.exportAuto ? 'opacity:0.5;pointer-events:none;' : ''}">
          <div class="slider-row">
            <div class="slider-label"><span>Resolution</span><span class="val">${state.exportRes}p</span></div>
            <input type="range" id="exRes" min="0" max="3" step="1" value="${resIdx}" />
            <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#8D8D9E;margin-top:4px;">
              <span>480p</span><span>540p</span><span>720p</span><span>1080p</span>
            </div>
          </div>

          <div class="slider-row">
            <div class="slider-label"><span>FPS</span><span class="val">${state.exportFps}</span></div>
            <input type="range" id="exFps" min="0" max="4" step="1" value="${fpsIdx}" />
            <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#8D8D9E;margin-top:4px;">
              <span>24</span><span>25</span><span>30</span><span>50</span><span>60</span>
            </div>
          </div>

          <div class="slider-row">
            <div class="slider-label"><span>Average Bitrate (Mbps)</span><span class="val" id="exBitVal">${state.exportBitrate.toFixed(1)}</span></div>
            <input type="range" id="exBit" min="1" max="100" step="0.5" value="${state.exportBitrate}" />
            <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#8D8D9E;margin-top:4px;">
              <span>1.0 Mbps</span><span>100 Mbps</span>
            </div>
          </div>
        </div>

        <div class="est-box">
          <span>Estimated File Size</span>
          <span class="est-val" id="exEst">${estMb.toFixed(2)} MB</span>
        </div>

        <div style="font-size:11px;color:#9B9BAA;text-align:center;margin-bottom:12px;">
          Saves directly to <strong>Gallery → Albums → MobileCutPro</strong>
        </div>

        <button class="btn-yellow" style="width:100%;padding:15px;font-size:16px;border-radius:14px;" id="exStartBtn">
          Export
        </button>
      </div>
    </div>
  `;

  document.getElementById('exClose').onclick = async () => {
    await showInterstitial(15000);
    state.screen = 'editor';
    render();
  };
  document.getElementById('exAuto').onclick = () => {
    state.exportAuto = true; state.exportRes = 1080; state.exportFps = 30; state.exportBitrate = 13.0;
    renderExportScreen();
  };
  document.getElementById('exManual').onclick = () => { state.exportAuto = false; renderExportScreen(); };
  document.getElementById('exRes').oninput = (e) => { state.exportRes = resSteps[Number(e.target.value)]; renderExportScreen(); };
  document.getElementById('exFps').oninput = (e) => { state.exportFps = fpsSteps[Number(e.target.value)]; renderExportScreen(); };
  document.getElementById('exBit').oninput = (e) => {
    state.exportBitrate = Number(e.target.value);
    document.getElementById('exBitVal').textContent = state.exportBitrate.toFixed(1);
    const mb = Math.max(0.2, ((totalDur * state.exportBitrate) / 8) + totalDur * 0.02);
    document.getElementById('exEst').textContent = `${mb.toFixed(2)} MB`;
  };
  document.getElementById('exStartBtn').onclick = runExportPipeline;
}

async function runExportPipeline() {
  // Rewarded Interstitial Ad before starting export (uses Google Test ID right now!)
  const adRes = await showRewardedInterstitial('Export HD Video (No Watermark)');
  if (!adRes.rewarded) {
    showRetryAdModal('Export to Gallery', () => runExportPipeline());
    return;
  }

  const abortCtrl = new AbortController();
  state.exportAbort = abortCtrl;
  state.exporting = true;

  const bd = document.createElement('div');
  bd.className = 'modal-backdrop';
  bd.innerHTML = `
    <div class="modal-card" style="text-align:center;">
      <div class="modal-title">Exporting Video...</div>
      <div class="modal-text" id="expStage">Rendering frames (${state.exportRes}p / ${state.exportFps}fps)...</div>
      <div class="progress-bar-outer"><div class="progress-bar-inner" id="expBar"></div></div>
      <div style="font-size:20px;font-weight:800;color:#FFD600;margin-bottom:10px;" id="expPct">0%</div>
      <button class="btn-dark" id="expCancel">Cancel</button>
    </div>`;
  document.body.appendChild(bd);
  bd.querySelector('#expCancel').onclick = () => abortCtrl.abort();

  try {
    const res = await exportProjectVideo(
      state.project,
      { resolution: state.exportRes, fps: state.exportFps, bitrateMbps: state.exportBitrate },
      (p) => {
        const pct = Math.min(88, Math.round(p * 88));
        bd.querySelector('#expBar').style.width = `${pct}%`;
        bd.querySelector('#expPct').textContent = `${pct}%`;
      },
      abortCtrl.signal
    );

    bd.querySelector('#expStage').textContent = 'Saving directly to Gallery (MobileCutPro)...';
    const saved = await saveVideoDirectToGallery(
      res.blob,
      res.filename,
      { duration: res.duration, width: res.width, height: res.height, thumbnail: state.project.coverThumb || state.project.clips[0]?.thumb || '' },
      (sp) => {
        const pct = 88 + Math.round(sp * 12);
        bd.querySelector('#expBar').style.width = `${pct}%`;
        bd.querySelector('#expPct').textContent = `${pct}%`;
      }
    );

    // Re-lock rewarded tool items after successful export/save!
    relockAllAfterSave();
    bd.remove();
    showExportSuccessModal(saved, res);
  } catch (err) {
    bd.remove();
    toast(err?.message === 'Export cancelled' ? 'Export cancelled' : `Export error: ${err?.message || err}`);
  } finally {
    state.exporting = false;
    state.exportAbort = null;
  }
}

function showExportSuccessModal(saved, res) {
  const bd = document.createElement('div');
  bd.className = 'modal-backdrop';
  bd.innerHTML = `
    <div class="modal-card" style="text-align:center;">
      <div style="font-size:44px;margin-bottom:6px;">✅</div>
      <div class="modal-title">Saved to Gallery!</div>
      <div class="modal-text">
        <strong>${esc(saved.name)}</strong><br/>
        ${fmtBytes(saved.size)} • ${res.width}×${res.height} • ${esc(saved.album)}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <button class="btn-yellow" id="okPlay">▶ Play Video</button>
        <button class="btn-dark" id="okShare">Share Video</button>
        <button class="btn-dark" id="okSaved">Go to Saved Videos</button>
        <button class="pill-btn danger" style="justify-content:center;padding:10px;" id="okDel">Delete This Video</button>
        <button class="btn-dark" id="okEdit">Back to Editor</button>
      </div>
    </div>`;
  document.body.appendChild(bd);
  bd.querySelector('#okPlay').onclick = async () => {
    try {
      const p = await playGalleryVideo(saved);
      if (!p.external && p.blobUrl) openWebVideoPlayer(p.blobUrl, saved.name);
    } catch (e) { toast(e?.message || 'Cannot play'); }
  };
  bd.querySelector('#okShare').onclick = async () => {
    try { await shareGalleryVideo(saved); } catch {}
  };
  bd.querySelector('#okSaved').onclick = () => {
    bd.remove(); state.screen = 'dashboard'; state.dashTab = 'saved'; render();
  };
  bd.querySelector('#okDel').onclick = async () => {
    const ok = await confirmModal('Delete Video?', 'Delete this exported video from Gallery?', 'Delete', true);
    if (!ok) return;
    await deleteGalleryVideo(saved);
    toast('Deleted from Gallery');
    bd.remove(); state.screen = 'dashboard'; state.dashTab = 'saved'; render();
  };
  bd.querySelector('#okEdit').onclick = () => {
    bd.remove(); state.screen = 'editor'; render();
  };
}

// ======================== BOOTSTRAP ========================
async function boot() {
  render();
  await initAds(() => {
    state.nativeAdReady = true;
    if (state.screen === 'dashboard' && state.dashTab === 'create') updateNativeSlotPosition();
  });
  syncNativeAdsForScreen();
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const sh = document.querySelector('.sheet-backdrop');
    if (sh) { sh.remove(); return; }
    if (state.isFullscreen) {
      state.isFullscreen = false;
      document.getElementById('previewArea')?.classList.remove('fullscreen');
      showBanner('top', 54, 0);
      paintPreviewCanvas();
    }
  }
});

boot();

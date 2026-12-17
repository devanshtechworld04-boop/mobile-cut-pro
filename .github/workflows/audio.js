// Zero-server procedural audio synthesizer (copyright-free SFX & BGM) + Mic Voiceover Recorder.
// Also renders AudioBuffers so exported videos genuinely include SFX & BGM!

let sharedCtx = null;

export function getAudioCtx() {
  if (!sharedCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) sharedCtx = new AC();
  }
  if (sharedCtx && sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function generateSfxBuffer(ctx, id) {
  const sr = ctx.sampleRate;
  const durMap = { whoosh: 0.6, pop: 0.25, boom: 1.0, click: 0.12, ding: 0.8, swoosh_hi: 0.7, glitch_sfx: 0.4, camera: 0.25, sparkle: 0.9, clap: 0.3 };
  const dur = durMap[id] || 0.5;
  const len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const p = t / dur;
    if (id === 'whoosh') {
      const noise = (Math.random() * 2 - 1);
      d[i] = noise * Math.sin(p * Math.PI) * 0.55 * (0.4 + 0.6 * Math.sin(p * 12));
    } else if (id === 'pop') {
      const f = 180 + 480 * (1 - p);
      d[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-p * 14) * 0.75;
    } else if (id === 'boom') {
      const f = 120 * Math.exp(-p * 3.5) + 32;
      d[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-p * 3.8) * 0.9;
    } else if (id === 'click') {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-p * 28) * 0.7;
    } else if (id === 'ding') {
      d[i] = (Math.sin(2 * Math.PI * 1320 * t) * 0.5 + Math.sin(2 * Math.PI * 1980 * t) * 0.25) * Math.exp(-p * 4.5);
    } else if (id === 'swoosh_hi') {
      const f = 220 + 1800 * p * p;
      d[i] = Math.sin(2 * Math.PI * f * t) * Math.sin(p * Math.PI) * 0.45;
    } else if (id === 'glitch_sfx') {
      d[i] = ((i % 45 < 20) ? 1 : -1) * Math.sin(t * 900) * (1 - p) * 0.35;
    } else if (id === 'camera') {
      const env = p < 0.2 ? (1 - p / 0.2) : (p > 0.35 && p < 0.55 ? 0.6 : 0);
      d[i] = (Math.random() * 2 - 1) * env * 0.65;
    } else if (id === 'sparkle') {
      const notes = [1046, 1318, 1568, 2093];
      const f = notes[Math.min(3, Math.floor(p * 4))];
      d[i] = Math.sin(2 * Math.PI * f * t) * Math.sin((p * 4 % 1) * Math.PI) * 0.4;
    } else {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-p * 12) * 0.65;
    }
  }
  return buf;
}

export function generateBgmBuffer(ctx, id, durationSec = 12) {
  const sr = ctx.sampleRate;
  const dur = Math.min(60, Math.max(2, durationSec));
  const len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(2, len, sr);
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);

  const cfg = {
    bgm_chill: { bpm: 84, root: 130.8, kick: 0.42, pad: 0.16, hat: 0.08 },
    bgm_energy: { bpm: 122, root: 110, kick: 0.62, pad: 0.18, hat: 0.14 },
    bgm_cinema: { bpm: 76, root: 98, kick: 0.34, pad: 0.26, hat: 0.04 },
    bgm_happy: { bpm: 112, root: 146.8, kick: 0.45, pad: 0.16, hat: 0.10 },
    bgm_trap: { bpm: 136, root: 82.4, kick: 0.68, pad: 0.14, hat: 0.16 },
    bgm_ambient: { bpm: 64, root: 130.8, kick: 0.1, pad: 0.30, hat: 0.0 },
  }[id] || { bpm: 100, root: 110, kick: 0.4, pad: 0.16, hat: 0.08 };

  const beatSec = 60 / cfg.bpm;
  const chordRatios = [
    [1, 1.2, 1.5],
    [0.89, 1.12, 1.33],
    [0.75, 1.0, 1.25],
    [0.8, 1.0, 1.2],
  ];

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const beatIdx = Math.floor(t / beatSec);
    const bt = t % beatSec;
    const barIdx = Math.floor(beatIdx / 4) % 4;
    const chord = chordRatios[barIdx];

    // Kick on beats 0 & 2
    let kick = 0;
    if (beatIdx % 2 === 0 && bt < 0.28) {
      const env = Math.exp(-bt * 16);
      kick = Math.sin(2 * Math.PI * (55 + 90 * Math.exp(-bt * 24)) * bt) * env * cfg.kick;
    }

    // Soft hi-hat offbeat
    let hat = 0;
    const ht = (t + beatSec * 0.5) % beatSec;
    if (ht < 0.045 && cfg.hat > 0) {
      hat = (Math.random() * 2 - 1) * Math.exp(-ht * 90) * cfg.hat;
    }

    // Warm synth pad
    let padL = 0, padR = 0;
    for (let c = 0; c < chord.length; c++) {
      const f = cfg.root * chord[c];
      const w1 = Math.sin(2 * Math.PI * f * t);
      const w2 = Math.sin(2 * Math.PI * (f * 1.003) * t);
      padL += w1;
      padR += w2;
    }
    const padEnv = 0.75 + 0.25 * Math.sin(2 * Math.PI * (t / (beatSec * 4)));
    padL = (padL / 3) * cfg.pad * padEnv;
    padR = (padR / 3) * cfg.pad * padEnv;

    // Gentle fade-in / fade-out
    const fadeIn = Math.min(1, t / 0.25);
    const fadeOut = Math.min(1, (dur - t) / 0.35);
    const env = fadeIn * fadeOut;

    L[i] = Math.max(-0.95, Math.min(0.95, (kick + hat + padL) * env));
    R[i] = Math.max(-0.95, Math.min(0.95, (kick + hat + padR) * env));
  }
  return buf;
}

export function previewSfx(id) {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const buf = generateSfxBuffer(ctx, id);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start();
  } catch (e) {
    console.warn('[audio] previewSfx:', e?.message);
  }
}

export function createVoiceRecorder() {
  let mediaRecorder = null;
  let stream = null;
  let chunks = [];
  let startTime = 0;

  return {
    async start() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone not supported on this device/browser.');
      }
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      mediaRecorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunks = [];
      startTime = performance.now();
      mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
      mediaRecorder.start();
    },
    stop() {
      return new Promise((resolve, reject) => {
        if (!mediaRecorder) { reject(new Error('Recorder not active')); return; }
        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' });
          const dur = Math.max(0.5, (performance.now() - startTime) / 1000);
          if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
          resolve({ blob, url: URL.createObjectURL(blob), duration: dur });
        };
        try { mediaRecorder.stop(); } catch (e) { reject(e); }
      });
    },
    cancel() {
      try { if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop(); } catch {}
      if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    }
  };
}

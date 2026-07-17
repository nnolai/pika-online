/**
 * Game SFX bus — Web Audio synths (from test/battle_sfx_preview.html) + master volume.
 * window.playSfx(id) | window.setSfxVolume(0..10) | window.setBgmVolume(0..10)
 */
(function () {
  'use strict';

  let ctx = null;
  let master = null;
  let sfxLevel = 5;
  let bgmLevel = 5;
  let _noiseBuf = null;

  function clampLevel(n) {
    const v = parseInt(n, 10);
    if (Number.isNaN(v)) return 5;
    return Math.max(0, Math.min(10, v));
  }

  let _resumePromise = null;
  let _keepaliveOsc = null;
  let _keepaliveGain = null;
  /** SFX louder than raw 0–1 mapping so effects cut through BGM. */
  const SFX_MASTER_BOOST = 4;
  /** HTML Audio fallback cache (mobile Chrome: Web Audio often stays suspended while BGM plays). */
  const htmlSfxCache = Object.create(null);
  let htmlBakeChain = Promise.resolve();
  let htmlUnlocked = false;
  let htmlUnlocking = false;
  let unlockEl = null;
  let bakeCtx = null;
  let bakeMaster = null;
  const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

  function applyMasterGain() {
    if (master) master.gain.value = (sfxLevel / 10) * SFX_MASTER_BOOST;
  }

  function bindCtxState(c) {
    if (!c || c.__pikaStateBound) return;
    c.__pikaStateBound = true;
  }

  function ensureAudio() {
    // During OfflineAudioContext bake, keep synths on the offline graph
    if (bakeCtx) return bakeCtx;
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      applyMasterGain();
      master.connect(ctx.destination);
      bindCtxState(ctx);
    }
    return ctx;
  }

  function stopKeepalive() {
    try { _keepaliveOsc?.stop?.(); } catch (_) {}
    try { _keepaliveOsc?.disconnect?.(); } catch (_) {}
    try { _keepaliveGain?.disconnect?.(); } catch (_) {}
    _keepaliveOsc = null;
    _keepaliveGain = null;
  }

  function startKeepalive() {
    if (!ctx || ctx.state !== 'running' || _keepaliveOsc) return;
    try {
      _keepaliveGain = ctx.createGain();
      _keepaliveGain.gain.value = 0.00001;
      _keepaliveOsc = ctx.createOscillator();
      _keepaliveOsc.frequency.value = 20;
      _keepaliveOsc.connect(_keepaliveGain);
      _keepaliveGain.connect(ctx.destination);
      _keepaliveOsc.start();
    } catch (_) {
      stopKeepalive();
    }
  }

  function kickSilent(c) {
    try {
      const buf = c.createBuffer(1, 1, c.sampleRate || 22050);
      const src = c.createBufferSource();
      src.buffer = buf;
      src.connect(master || c.destination);
      src.start(0);
    } catch (_) {}
  }

  function resumeAudioFromGesture() {
    const c = ensureAudio();
    if (c.state === 'running') {
      startKeepalive();
      return Promise.resolve(c);
    }
    try { c.resume(); } catch (_) {}
    if (_resumePromise) return _resumePromise;
    _resumePromise = Promise.resolve()
      .then(() => (c.state === 'running' ? c : c.resume()))
      .then(() => {
        if (c.state === 'running') {
          kickSilent(c);
          startKeepalive();
        }
        return c;
      })
      .catch(() => c)
      .finally(() => {
        _resumePromise = null;
      });
    return _resumePromise;
  }

  function audioBufferToWavArrayBuffer(ab) {
    const numChan = ab.numberOfChannels;
    const sr = ab.sampleRate;
    const len = ab.length;
    const bytesPerSample = 2;
    const blockAlign = numChan * bytesPerSample;
    const buffer = new ArrayBuffer(44 + len * blockAlign);
    const view = new DataView(buffer);
    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + len * blockAlign, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChan, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 8 * bytesPerSample, true);
    writeStr(36, 'data');
    view.setUint32(40, len * blockAlign, true);
    const channels = [];
    for (let c = 0; c < numChan; c++) channels.push(ab.getChannelData(c));
    let offset = 44;
    for (let i = 0; i < len; i++) {
      for (let c = 0; c < numChan; c++) {
        const sample = Math.max(-1, Math.min(1, channels[c][i]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
      }
    }
    return buffer;
  }

  function arrayBufferToBase64(buf) {
    const bytes = new Uint8Array(buf);
    const chunk = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + chunk, bytes.length)));
    }
    return btoa(binary);
  }

  /** Dedicated unlock element — never reused for SFX (avoids src/load races). */
  function unlockHtmlAudio() {
    if (htmlUnlocked || htmlUnlocking) return;
    htmlUnlocking = true;
    try {
      if (!unlockEl) {
        unlockEl = new Audio(SILENT_WAV);
        try { unlockEl.setAttribute('playsinline', 'true'); unlockEl.playsInline = true; } catch (_) {}
      } else {
        unlockEl.src = SILENT_WAV;
      }
      unlockEl.muted = false;
      unlockEl.volume = 0.01;
      const p = unlockEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          htmlUnlocked = true;
          htmlUnlocking = false;
          try { unlockEl.pause(); unlockEl.currentTime = 0; } catch (_) {}
        }).catch(() => { htmlUnlocking = false; });
      } else {
        htmlUnlocking = false;
      }
    } catch (_) {
      htmlUnlocking = false;
    }
  }

  /** Per-id reusable HTML players — avoid new Audio() every step (steals Android media focus from BGM). */
  const htmlPlayerPools = Object.create(null);

  function ensureBgmStillPlaying() {
    const bgm = document.getElementById('bgm');
    if (!bgm || bgmLevel <= 0) return;
    if (bgm.paused && bgm.readyState >= 2) {
      const p = bgm.play();
      if (p && typeof p.then === 'function') p.catch(() => {});
    }
  }

  function playHtmlUrl(url, id) {
    const vol = Math.min(0.75, (sfxLevel / 10) * Math.min(SFX_MASTER_BOOST, 1.5));
    let pool = htmlPlayerPools[id];
    if (!pool) {
      pool = [];
      pool._rr = 0;
      htmlPlayerPools[id] = pool;
    }
    let a = pool.find((x) => x.paused);
    if (!a) {
      if (pool.length < 3) {
        a = new Audio();
        try { a.setAttribute('playsinline', 'true'); a.playsInline = true; } catch (_) {}
        a.preload = 'auto';
        pool.push(a);
      } else {
        a = pool[pool._rr % pool.length];
        pool._rr += 1;
        try { a.pause(); } catch (_) {}
      }
    }
    if (a.__pikaUrl !== url) {
      a.__pikaUrl = url;
      a.src = url;
    }
    a.muted = false;
    a.volume = vol;
    try { a.currentTime = 0; } catch (_) {}
    a.addEventListener('ended', () => ensureBgmStillPlaying(), { once: true });
    try {
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => ensureBgmStillPlaying()).catch(() => {
          try {
            const oneshot = new Audio(url);
            try { oneshot.setAttribute('playsinline', 'true'); oneshot.playsInline = true; } catch (_) {}
            oneshot.volume = vol;
            oneshot.muted = false;
            oneshot.play().then(() => ensureBgmStillPlaying()).catch(() => {});
          } catch (_) {}
        });
      }
    } catch (_) {}
  }

  function bakeSfxHtml(id) {
    if (htmlSfxCache[id]) return Promise.resolve(htmlSfxCache[id]);
    htmlBakeChain = htmlBakeChain.then(async () => {
      if (htmlSfxCache[id]) return htmlSfxCache[id];
      const dur = (id === 'chant' || id === 'victory' || id === 'defeat') ? 2.2
        : (id === 'chin' || id === 'chin_red') ? 1.0
        : 0.45;
      const sr = 22050;
      const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!OfflineCtx) throw new Error('no offline context');
      const offline = new OfflineCtx(1, Math.ceil(sr * dur), sr);
      const savedCtx = ctx;
      const savedMaster = master;
      const savedNoise = _noiseBuf;
      bakeCtx = offline;
      ctx = offline;
      bakeMaster = offline.createGain();
      master = bakeMaster;
      bakeMaster.gain.value = 1;
      bakeMaster.connect(offline.destination);
      _noiseBuf = null;
      try {
        const fn = REGISTRY[id];
        if (typeof fn !== 'function') throw new Error('missing sfx ' + id);
        fn();
        const rendered = await offline.startRendering();
        const ch = rendered.getChannelData(0);
        let peak = 0;
        for (let i = 0; i < ch.length; i++) {
          const v = Math.abs(ch[i]);
          if (v > peak) peak = v;
        }
        if (peak > 0.0001) {
          const boost = Math.min(12, 0.9 / peak);
          for (let i = 0; i < ch.length; i++) ch[i] *= boost;
          peak *= boost;
        }
        const wavBuf = audioBufferToWavArrayBuffer(rendered);
        const url = 'data:audio/wav;base64,' + arrayBufferToBase64(wavBuf);
        htmlSfxCache[id] = url;
        return url;
      } finally {
        bakeCtx = null;
        bakeMaster = null;
        ctx = savedCtx;
        master = savedMaster;
        _noiseBuf = savedNoise;
      }
    }).catch((e) => {
      return null;
    });
    return htmlBakeChain;
  }

  function playSfxHtmlFallback(id) {
    if (Array.isArray(id)) {
      id.forEach((x) => playSfxHtmlFallback(x));
      return;
    }
    if (!htmlUnlocked) unlockHtmlAudio();
    if (htmlSfxCache[id]) {
      playHtmlUrl(htmlSfxCache[id], id);
      return;
    }
    bakeSfxHtml(id).then((url) => {
      if (url) playHtmlUrl(url, id);
    });
  }

  function now() {
    if (bakeCtx) return bakeCtx.currentTime;
    return ensureAudio().currentTime;
  }

  function out() {
    if (bakeMaster) return bakeMaster;
    ensureAudio();
    return master;
  }

  function noiseBuffer(seconds = 1) {
    ensureAudio();
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    if (_noiseBuf && _noiseBuf.length >= len) return _noiseBuf;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    _noiseBuf = buf;
    return buf;
  }

  function noiseSrc(when, duration) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(Math.max(duration + 0.05, 0.5));
    src.start(when);
    src.stop(when + duration);
    return src;
  }

  function envGain(peak, a, d, when = now()) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + a);
    g.gain.exponentialRampToValueAtTime(0.0001, when + a + d);
    return g;
  }

  function connectChain(...nodes) {
    for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
  }

  function osc(type, freq, when, dur, peak, a = 0.01, dest = out()) {
    const o = ctx.createOscillator();
    o.type = type;
    if (typeof freq === 'number') o.frequency.setValueAtTime(freq, when);
    const g = envGain(peak, a, dur - a, when);
    o.connect(g);
    g.connect(dest);
    o.start(when);
    o.stop(when + dur + 0.02);
    return o;
  }

  function bpNoise(when, dur, freq, q, peak, dest = out()) {
    const src = noiseSrc(when, dur);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(freq, when);
    filt.Q.value = q;
    const g = envGain(peak, 0.004, dur - 0.004, when);
    connectChain(src, filt, g, dest);
  }

  function lpNoise(when, dur, freq, peak, dest = out()) {
    const src = noiseSrc(when, dur);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(freq, when);
    const g = envGain(peak, 0.003, dur - 0.003, when);
    connectChain(src, filt, g, dest);
  }

  function formantPulse(when, { f0, f1, f2, dur, peak = 0.22, glide = 0, friction = true }) {
    const car = ctx.createOscillator();
    car.type = 'sawtooth';
    car.frequency.setValueAtTime(f0, when);
    if (glide) car.frequency.exponentialRampToValueAtTime(Math.max(40, f0 * glide), when + dur);
    const f1o = ctx.createOscillator();
    f1o.type = 'sine';
    f1o.frequency.setValueAtTime(f1, when);
    const f2o = ctx.createOscillator();
    f2o.type = 'sine';
    f2o.frequency.setValueAtTime(f2, when);
    const mix = ctx.createGain();
    mix.gain.value = 1;
    const g = envGain(peak, 0.012, dur - 0.012, when);
    const am = ctx.createOscillator();
    am.type = 'sine';
    am.frequency.value = 55;
    const amg = ctx.createGain();
    amg.gain.value = 0.35;
    const carGain = ctx.createGain();
    carGain.gain.value = 0.55;
    am.connect(amg);
    amg.connect(carGain.gain);
    car.connect(carGain);
    carGain.connect(mix);
    f1o.connect(mix);
    f2o.connect(mix);
    mix.connect(g);
    g.connect(out());
    car.start(when); f1o.start(when); f2o.start(when); am.start(when);
    const stopT = when + dur + 0.03;
    car.stop(stopT); f1o.stop(stopT); f2o.stop(stopT); am.stop(stopT);
    if (friction) {
      bpNoise(when, 0.045, 3200, 4.5, peak * 0.55);
      bpNoise(when, 0.03, 1800, 2.2, peak * 0.25);
    }
  }

  // --- Synths ---
  function sfxEncounterGlass() {
    const t = now();
    lpNoise(t, 0.12, 900, 0.38);
    bpNoise(t, 0.1, 2800, 1.2, 0.35);
    bpNoise(t, 0.08, 5200, 3.5, 0.28);
    const boom = ctx.createOscillator();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(220, t);
    boom.frequency.exponentialRampToValueAtTime(55, t + 0.16);
    const bg = envGain(0.28, 0.004, 0.16, t);
    boom.connect(bg); bg.connect(out());
    boom.start(t); boom.stop(t + 0.2);
    osc('sine', 3200, t, 0.06, 0.18, 0.001);
    osc('triangle', 4800, t, 0.05, 0.12, 0.001);
    [0.1, 0.14, 0.19, 0.24, 0.3, 0.36, 0.43, 0.52].forEach((d, i) => {
      const w = t + d;
      const f = 3600 - i * 280 + (i % 3) * 120;
      bpNoise(w, 0.055, f, 6 + (i % 3), 0.11 - i * 0.008);
      osc('sine', f * 0.55, w, 0.09, 0.07 - i * 0.005, 0.002);
      if (i % 2 === 0) osc('sine', f * 1.1, w, 0.06, 0.04, 0.002);
    });
    lpNoise(t + 0.18, 0.28, 1400, 0.08);
  }

  function sfxMenuOpen() {
    const t = now();
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(660, t + 0.09);
    const g = envGain(0.12, 0.01, 0.14, t);
    o.connect(g); g.connect(out());
    o.start(t); o.stop(t + 0.16);
    bpNoise(t + 0.02, 0.05, 2400, 3, 0.04);
  }

  function sfxMenuClick() {
    const t = now();
    osc('triangle', 520, t, 0.04, 0.07, 0.002);
    bpNoise(t, 0.028, 1600, 2, 0.05);
  }

  function sfxDefend() {
    const t = now();
    lpNoise(t, 0.09, 400, 0.22);
    osc('triangle', 180, t, 0.12, 0.18, 0.004);
    const ring = ctx.createOscillator();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(980, t + 0.02);
    ring.frequency.exponentialRampToValueAtTime(420, t + 0.22);
    const g = envGain(0.08, 0.01, 0.22, t + 0.02);
    ring.connect(g); g.connect(out());
    ring.start(t + 0.02); ring.stop(t + 0.28);
  }

  function chinDing(when, freq, peak = 0.22) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, when);
    o.frequency.exponentialRampToValueAtTime(freq * 0.97, when + 0.1);
    const g = envGain(peak, 0.001, 0.12, when);
    o.connect(g); g.connect(out());
    o.start(when); o.stop(when + 0.14);
    const h = ctx.createOscillator();
    h.type = 'sine';
    h.frequency.setValueAtTime(freq * 2.02, when);
    const hg = envGain(peak * 0.55, 0.001, 0.06, when);
    h.connect(hg); hg.connect(out());
    h.start(when); h.stop(when + 0.08);
    const h2 = ctx.createOscillator();
    h2.type = 'triangle';
    h2.frequency.setValueAtTime(freq * 3.01, when);
    const h2g = envGain(peak * 0.22, 0.001, 0.04, when);
    h2.connect(h2g); h2g.connect(out());
    h2.start(when); h2.stop(when + 0.05);
    bpNoise(when, 0.018, freq * 1.5, 8, peak * 0.55);
  }

  function sfxChinCharge() {
    const t = now();
    chinDing(t, 4200, 0.26);
    chinDing(t + 0.1, 5100, 0.24);
  }

  function sfxChinChargeRed() {
    const t = now();
    chinDing(t, 3800, 0.28);
    chinDing(t + 0.1, 4600, 0.26);
    bpNoise(t, 0.035, 2200, 2.5, 0.07);
  }

  function chantBedEarth(when, bias = 0, peak = 0.09) {
    const src = noiseSrc(when, 0.1);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(240 + bias * 40, when);
    filt.frequency.exponentialRampToValueAtTime(480 + bias * 60, when + 0.09);
    const g = envGain(peak, 0.02, 0.08, when);
    connectChain(src, filt, g, out());
    osc('sine', 42 + bias * 6, when, 0.1, peak * 0.55, 0.02);
  }
  function chantBedWater(when, bias = 0, peak = 0.08) {
    bpNoise(when, 0.07, 720 + bias * 90, 3.2, peak * 0.7);
    bpNoise(when + 0.02, 0.06, 980 + bias * 70, 2.8, peak * 0.45);
    osc('sine', 260 + bias * 28, when, 0.08, peak * 0.5, 0.012);
  }
  function chantBedFire(when, bias = 0, peak = 0.085) {
    const src = noiseSrc(when, 0.1);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 0.9;
    filt.frequency.setValueAtTime(1000 + bias * 120, when);
    filt.frequency.linearRampToValueAtTime(1600 + bias * 80, when + 0.08);
    const g = envGain(peak, 0.015, 0.08, when);
    connectChain(src, filt, g, out());
    bpNoise(when + 0.02, 0.03, 2400 + bias * 200, 4, peak * 0.5);
  }
  function chantBedWind(when, bias = 0, peak = 0.09) {
    const src = noiseSrc(when, 0.1);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 2;
    filt.frequency.setValueAtTime(800 + bias * 100, when);
    filt.frequency.exponentialRampToValueAtTime(2200 + bias * 150, when + 0.09);
    const g = envGain(peak, 0.015, 0.08, when);
    connectChain(src, filt, g, out());
  }

  function sfxChantZhan() {
    const t = now();
    const beds = [chantBedEarth, chantBedWater, chantBedFire, chantBedWind];
    for (let i = 0; i < 16; i++) {
      const w = t + i * 0.062;
      beds[i % 4](w, Math.floor(i / 4), 0.09 + (i % 2) * 0.02);
    }
    const src = noiseSrc(t, 1.05);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 1.0;
    filt.frequency.setValueAtTime(350, t);
    filt.frequency.exponentialRampToValueAtTime(2600, t + 0.95);
    const wg = envGain(0.035, 0.1, 0.9, t);
    connectChain(src, filt, wg, out());
  }

  function sfxMagicEarth() {
    const t = now();
    {
      const src = noiseSrc(t, 0.42);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(280, t);
      filt.frequency.exponentialRampToValueAtTime(520, t + 0.4);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2, t + 0.06);
      g.gain.setValueAtTime(0.18, t + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      connectChain(src, filt, g, out());
      osc('sine', 48, t, 0.42, 0.1, 0.04);
    }
    const hit = t + 0.4;
    lpNoise(hit, 0.12, 500, 0.32);
    bpNoise(hit, 0.08, 280, 1.2, 0.22);
    bpNoise(hit + 0.03, 0.14, 700, 0.8, 0.12);
    osc('triangle', 70, hit, 0.22, 0.26, 0.004);
    osc('square', 45, hit, 0.15, 0.07, 0.01);
  }

  function sfxMagicWater() {
    const t = now();
    for (let i = 0; i < 8; i++) {
      const w = t + i * 0.045;
      bpNoise(w, 0.08, 700 + (i % 4) * 180, 3.2, 0.07);
      osc('sine', 280 + i * 35, w, 0.09, 0.04, 0.015);
    }
    {
      const src = noiseSrc(t, 0.4);
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 1.4;
      filt.frequency.setValueAtTime(600, t);
      filt.frequency.linearRampToValueAtTime(1100, t + 0.38);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.1, t + 0.05);
      g.gain.setValueAtTime(0.09, t + 0.32);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      connectChain(src, filt, g, out());
    }
    const hit = t + 0.38;
    for (let i = 0; i < 5; i++) bpNoise(hit + i * 0.02, 0.07, 900 + i * 220, 3.5, 0.12);
    const splash = ctx.createOscillator();
    splash.type = 'sine';
    splash.frequency.setValueAtTime(520, hit);
    splash.frequency.exponentialRampToValueAtTime(140, hit + 0.2);
    const g = envGain(0.16, 0.01, 0.22, hit);
    splash.connect(g); g.connect(out());
    splash.start(hit); splash.stop(hit + 0.25);
    lpNoise(hit, 0.2, 1200, 0.12);
  }

  function sfxMagicFire() {
    const t = now();
    {
      const src = noiseSrc(t, 0.55);
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 0.85;
      filt.frequency.setValueAtTime(900, t);
      filt.frequency.linearRampToValueAtTime(1800, t + 0.25);
      filt.frequency.linearRampToValueAtTime(1100, t + 0.5);
      const crackle = ctx.createGain();
      crackle.gain.value = 0.14;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 14;
      const lfoG = ctx.createGain();
      lfoG.gain.value = 0.05;
      lfo.connect(lfoG);
      lfoG.connect(crackle.gain);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(1, t + 0.05);
      env.gain.setValueAtTime(1, t + 0.4);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      connectChain(src, filt, crackle, env, out());
      lfo.start(t); lfo.stop(t + 0.55);
      [0.08, 0.18, 0.28, 0.38].forEach((d) => bpNoise(t + d, 0.035, 2200 + Math.random() * 800, 4, 0.06));
    }
    const boomAt = t + 0.48;
    bpNoise(boomAt, 0.18, 1400, 0.7, 0.24);
    lpNoise(boomAt, 0.28, 700, 0.22);
    const boom = ctx.createOscillator();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(180, boomAt);
    boom.frequency.exponentialRampToValueAtTime(36, boomAt + 0.3);
    const bg = envGain(0.24, 0.006, 0.3, boomAt);
    boom.connect(bg); bg.connect(out());
    boom.start(boomAt); boom.stop(boomAt + 0.34);
    osc('sine', 55, boomAt, 0.32, 0.22, 0.01);
  }

  function sfxMagicWind() {
    const t = now();
    {
      const src = noiseSrc(t, 0.45);
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 1.8;
      filt.frequency.setValueAtTime(700, t);
      filt.frequency.exponentialRampToValueAtTime(2200, t + 0.42);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.14, t + 0.06);
      g.gain.setValueAtTime(0.12, t + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      connectChain(src, filt, g, out());
      osc('sine', 880, t + 0.1, 0.2, 0.03, 0.04);
    }
    const hit = t + 0.42;
    const src2 = noiseSrc(hit, 0.22);
    const filt2 = ctx.createBiquadFilter();
    filt2.type = 'bandpass';
    filt2.Q.value = 3.2;
    filt2.frequency.setValueAtTime(1600, hit);
    filt2.frequency.exponentialRampToValueAtTime(4200, hit + 0.08);
    filt2.frequency.exponentialRampToValueAtTime(500, hit + 0.22);
    const g2 = envGain(0.24, 0.01, 0.2, hit);
    connectChain(src2, filt2, g2, out());
    osc('sine', 1400, hit + 0.02, 0.08, 0.06, 0.008);
  }

  function sfxMagicHeal() {
    const t = now();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const w = t + i * 0.06;
      osc('sine', f, w, 0.45, 0.09, 0.02);
      osc('triangle', f * 2, w, 0.3, 0.03, 0.03);
    });
  }

  function sfxElementAdvantage() {
    const t = now();
    osc('triangle', 740, t, 0.08, 0.1, 0.005);
    osc('sine', 1110, t + 0.04, 0.14, 0.08, 0.01);
    bpNoise(t, 0.05, 2800, 4, 0.04);
  }

  function sfxSword() {
    const t = now();
    bpNoise(t, 0.09, 3800, 5, 0.18);
    const slash = ctx.createOscillator();
    slash.type = 'sawtooth';
    slash.frequency.setValueAtTime(980, t);
    slash.frequency.exponentialRampToValueAtTime(180, t + 0.1);
    const g = envGain(0.12, 0.004, 0.1, t);
    slash.connect(g); g.connect(out());
    slash.start(t); slash.stop(t + 0.12);
    osc('sine', 2400, t, 0.05, 0.06, 0.001);
    lpNoise(t + 0.02, 0.06, 600, 0.08);
  }

  function sfxAxe() {
    const t = now();
    lpNoise(t, 0.12, 350, 0.35);
    osc('triangle', 95, t, 0.16, 0.32, 0.004);
    osc('sine', 55, t, 0.2, 0.2, 0.008);
    bpNoise(t + 0.01, 0.05, 1400, 2, 0.1);
    const wood = ctx.createOscillator();
    wood.type = 'square';
    wood.frequency.setValueAtTime(210, t);
    wood.frequency.exponentialRampToValueAtTime(70, t + 0.12);
    const wg = envGain(0.06, 0.005, 0.12, t);
    wood.connect(wg); wg.connect(out());
    wood.start(t); wood.stop(t + 0.14);
  }

  function sfxSpear() {
    const t = now();
    bpNoise(t, 0.04, 4500, 8, 0.2);
    osc('sine', 1600, t, 0.05, 0.1, 0.001);
    const thrust = ctx.createOscillator();
    thrust.type = 'triangle';
    thrust.frequency.setValueAtTime(420, t + 0.02);
    thrust.frequency.exponentialRampToValueAtTime(90, t + 0.14);
    const g = envGain(0.16, 0.006, 0.13, t + 0.02);
    thrust.connect(g); g.connect(out());
    thrust.start(t + 0.02); thrust.stop(t + 0.18);
    lpNoise(t + 0.03, 0.08, 500, 0.1);
  }

  function sfxBow() {
    const t = now();
    bpNoise(t, 0.03, 2200, 6, 0.16);
    osc('triangle', 680, t, 0.04, 0.1, 0.002);
    const src = noiseSrc(t + 0.04, 0.14);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 4;
    filt.frequency.setValueAtTime(1800, t + 0.04);
    filt.frequency.exponentialRampToValueAtTime(900, t + 0.16);
    const g = envGain(0.08, 0.02, 0.12, t + 0.04);
    connectChain(src, filt, g, out());
    lpNoise(t + 0.18, 0.07, 450, 0.18);
    osc('triangle', 140, t + 0.18, 0.09, 0.14, 0.004);
  }

  function sfxUnarmed() {
    const t = now();
    lpNoise(t, 0.09, 280, 0.28);
    osc('sine', 120, t, 0.1, 0.25, 0.004);
    osc('triangle', 70, t, 0.12, 0.12, 0.008);
  }

  /** 寵物普通攻擊：爪擊／咬合感（比 unarmed 更易聽） */
  function sfxPetAttack() {
    const t = now();
    bpNoise(t, 0.06, 2200, 3.5, 0.28);
    bpNoise(t + 0.02, 0.05, 1400, 2.5, 0.18);
    lpNoise(t, 0.1, 320, 0.32);
    osc('sawtooth', 380, t, 0.07, 0.16, 0.002);
    osc('triangle', 90, t, 0.12, 0.22, 0.004);
    osc('sine', 55, t + 0.01, 0.1, 0.14, 0.006);
  }

  function sfxMiss() {
    const t = now();
    const src = noiseSrc(t, 0.12);
    const filt = ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.setValueAtTime(1200, t);
    const g = envGain(0.1, 0.01, 0.11, t);
    connectChain(src, filt, g, out());
    osc('sine', 900, t, 0.08, 0.04, 0.01);
  }

  function sfxCrit() {
    const t = now();
    lpNoise(t, 0.1, 500, 0.3);
    osc('sawtooth', 200, t, 0.12, 0.2, 0.004);
    [1320, 1760, 2200].forEach((f, i) => osc('sine', f, t + 0.02 + i * 0.02, 0.12, 0.07, 0.005));
  }

  function sfxComboMetalSlash() {
    const t = now();
    bpNoise(t, 0.07, 3200, 4.5, 0.2);
    const slash = ctx.createOscillator();
    slash.type = 'sawtooth';
    slash.frequency.setValueAtTime(720, t);
    slash.frequency.exponentialRampToValueAtTime(140, t + 0.09);
    const sg = envGain(0.14, 0.003, 0.09, t);
    slash.connect(sg); sg.connect(out());
    slash.start(t); slash.stop(t + 0.11);
    osc('sine', 1850, t + 0.01, 0.08, 0.12, 0.001);
    osc('triangle', 980, t + 0.015, 0.1, 0.1, 0.002);
    bpNoise(t + 0.01, 0.05, 2400, 6, 0.1);
    lpNoise(t + 0.02, 0.08, 380, 0.14);
  }

  /** 強力斬：更重、更長前段氣刃 */
  function sfxPowerSlash() {
    const t = now();
    // Rising charge whoosh
    const src = noiseSrc(t, 0.18);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 1.4;
    filt.frequency.setValueAtTime(400, t);
    filt.frequency.exponentialRampToValueAtTime(2400, t + 0.16);
    const wg = envGain(0.14, 0.02, 0.16, t);
    connectChain(src, filt, wg, out());
    osc('sawtooth', 180, t, 0.16, 0.1, 0.02);
    // Heavy blade impact
    const hit = t + 0.14;
    bpNoise(hit, 0.1, 2800, 3.5, 0.22);
    const slash = ctx.createOscillator();
    slash.type = 'sawtooth';
    slash.frequency.setValueAtTime(520, hit);
    slash.frequency.exponentialRampToValueAtTime(70, hit + 0.18);
    const sg = envGain(0.22, 0.004, 0.18, hit);
    slash.connect(sg); sg.connect(out());
    slash.start(hit); slash.stop(hit + 0.22);
    osc('sine', 120, hit, 0.2, 0.2, 0.006);
    osc('triangle', 60, hit, 0.22, 0.16, 0.01);
    lpNoise(hit + 0.02, 0.12, 350, 0.18);
  }

  function sfxFleeStart() {
    const t = now();
    lpNoise(t, 0.06, 600, 0.15);
    bpNoise(t, 0.04, 900, 1.5, 0.08);
    osc('triangle', 160, t + 0.03, 0.08, 0.1, 0.005);
  }

  function sfxFleeSuccess() {
    const t = now();
    for (let i = 0; i < 5; i++) {
      const w = t + i * 0.085;
      lpNoise(w, 0.045, 500 + i * 40, 0.12 - i * 0.015);
      osc('triangle', 140 + i * 8, w, 0.05, 0.08 - i * 0.01, 0.004);
    }
    osc('sine', 400, t + 0.35, 0.12, 0.04, 0.02);
  }

  function sfxFleeFail() {
    const t = now();
    lpNoise(t, 0.05, 500, 0.18);
    osc('triangle', 180, t, 0.06, 0.12, 0.004);
    lpNoise(t + 0.08, 0.1, 350, 0.14);
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(90, t + 0.08);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.22);
    const g = envGain(0.12, 0.01, 0.16, t + 0.08);
    o.connect(g); g.connect(out());
    o.start(t + 0.08); o.stop(t + 0.28);
  }

  function sfxDeathFall() {
    const t = now();
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.4);
    const g = envGain(0.14, 0.02, 0.4, t);
    o.connect(g); g.connect(out());
    o.start(t); o.stop(t + 0.45);
    lpNoise(t + 0.25, 0.12, 300, 0.15);
  }

  function sfxKnockFly() {
    const t = now();
    bpNoise(t, 0.08, 800, 1.2, 0.2);
    osc('sawtooth', 300, t, 0.15, 0.16, 0.005);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(500, t + 0.05);
    o.frequency.exponentialRampToValueAtTime(80, t + 0.35);
    const g = envGain(0.1, 0.02, 0.32, t + 0.05);
    o.connect(g); g.connect(out());
    o.start(t + 0.05); o.stop(t + 0.42);
  }

  function sfxVictory() {
    const t = now();
    const notes = [392, 440, 523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.7, 1318.5];
    notes.forEach((f, i) => {
      const w = t + i * 0.075;
      const hold = i === 11 ? 0.55 : 0.28;
      osc('triangle', f, w, hold, 0.1, 0.01);
      osc('sine', f * 2, w, hold * 0.7, 0.03, 0.015);
    });
  }

  function sfxDefeat() {
    const t = now();
    [392, 349.23, 293.66, 220].forEach((f, i) => {
      osc('sine', f, t + i * 0.14, 0.4, 0.1 - i * 0.015, 0.03);
    });
    lpNoise(t + 0.4, 0.2, 200, 0.08);
  }

  function sfxLootDrop() {
    const t = now();
    osc('sine', 980, t, 0.08, 0.08, 0.004);
    osc('sine', 1470, t + 0.07, 0.2, 0.09, 0.01);
    bpNoise(t + 0.05, 0.04, 3000, 5, 0.04);
  }

  function sfxFootstep() {
    const t = now();
    const f = 160 + Math.random() * 40;
    lpNoise(t, 0.05, f * 2, 0.12);
    osc('triangle', f, t, 0.06, 0.1, 0.004);
  }

  function sfxCoin() {
    const t = now();
    osc('sine', 880, t, 0.08, 0.08, 0.005);
    osc('sine', 1320, t + 0.09, 0.18, 0.09, 0.01);
  }

  function sfxDecline() {
    const t = now();
    osc('triangle', 220, t, 0.08, 0.1, 0.005);
    osc('triangle', 165, t + 0.08, 0.14, 0.09, 0.01);
  }

  const REGISTRY = {
    encounter_glass: sfxEncounterGlass,
    menu_open: sfxMenuOpen,
    menu_click: sfxMenuClick,
    ui_click: sfxMenuClick,
    defend: sfxDefend,
    chin: sfxChinCharge,
    chin_red: sfxChinChargeRed,
    chant: sfxChantZhan,
    magic_earth: sfxMagicEarth,
    magic_water: sfxMagicWater,
    magic_fire: sfxMagicFire,
    magic_wind: sfxMagicWind,
    magic_heal: sfxMagicHeal,
    element_advantage: sfxElementAdvantage,
    sword: sfxSword,
    axe: sfxAxe,
    spear: sfxSpear,
    bow: sfxBow,
    unarmed: sfxUnarmed,
    pet_attack: sfxPetAttack,
    miss: sfxMiss,
    crit: sfxCrit,
    combo_slash: sfxComboMetalSlash,
    power_slash: sfxPowerSlash,
    flee_start: sfxFleeStart,
    flee_success: sfxFleeSuccess,
    flee_fail: sfxFleeFail,
    death: sfxDeathFall,
    knock_fly: sfxKnockFly,
    victory: sfxVictory,
    defeat: sfxDefeat,
    loot: sfxLootDrop,
    footstep: sfxFootstep,
    coin: sfxCoin,
    decline: sfxDecline,
  };

  function weaponSfxId(weaponClass) {
    if (weaponClass === 'sword' || weaponClass === 'axe' || weaponClass === 'spear' || weaponClass === 'bow') {
      return weaponClass;
    }
    return 'unarmed';
  }

  /** Resolve melee hit SFX id for a battle unit (pet vs hero unarmed vs weapon). */
  function meleeHitSfxId(attacker) {
    const weaponClass = attacker?.weaponClass;
    if (weaponClass === 'sword' || weaponClass === 'axe' || weaponClass === 'spear' || weaponClass === 'bow') {
      return weaponClass;
    }
    if (attacker?.isHero) return 'unarmed';
    return 'pet_attack';
  }

  function playSfxNow(id, opts) {
    ensureAudio();
    applyMasterGain();
    if (Array.isArray(id)) {
      id.forEach((x) => playSfxNow(x, opts));
      return;
    }
    const fn = REGISTRY[id];
    if (typeof fn === 'function') fn(opts);
  }

  function isTouchClient() {
    return typeof navigator !== 'undefined'
      && (navigator.maxTouchPoints > 0 || /Android|iPhone|iPad/i.test(navigator.userAgent || ''));
  }

  function playSfx(id, opts) {
    if (sfxLevel <= 0) return;
    try {
      // Touch / mobile: Web Audio routinely suspends while HTML BGM plays — use HTML Audio
      if (isTouchClient()) {
        playSfxHtmlFallback(id);
        return;
      }
      ensureAudio();
      if (ctx.state === 'running') {
        playSfxNow(id, opts);
        return;
      }
      try { ctx.resume(); } catch (_) {}
      if (ctx.state === 'running') {
        playSfxNow(id, opts);
        return;
      }
      playSfxHtmlFallback(id);
    } catch (e) {
      try { playSfxHtmlFallback(id); } catch (_) {}
      console.warn('[sfx]', id, e);
    }
  }

  function setSfxVolume(level) {
    sfxLevel = clampLevel(level);
    applyMasterGain();
    if (window.PlayerSettings) window.PlayerSettings.sfx_volume = sfxLevel;
  }

  function setBgmVolume(level) {
    bgmLevel = clampLevel(level);
    const bgm = document.getElementById('bgm');
    if (bgm) bgm.volume = bgmLevel / 10;
    if (window.PlayerSettings) window.PlayerSettings.bgm_volume = bgmLevel;
    if (bgmLevel > 0 && bgm && bgm.paused && !window.isBattling && typeof window.playBGM === 'function' && window.currentMapConfig?.mapId) {
      window.playBGM(window.currentMapConfig.mapId);
    }
  }

  function setBgmLevelOnly(level) {
    bgmLevel = clampLevel(level);
    const bgm = document.getElementById('bgm');
    if (bgm) bgm.volume = bgmLevel / 10;
  }

  function getSfxVolume() { return sfxLevel; }
  function getBgmVolume() { return bgmLevel; }

  function applyVolumesFromSettings(settings) {
    if (!settings) return;
    if (settings.sfx_volume != null) setSfxVolume(settings.sfx_volume);
    if (settings.bgm_volume != null) setBgmVolume(settings.bgm_volume);
  }

  window.playSfx = playSfx;
  window.setSfxVolume = setSfxVolume;
  window.setBgmVolume = setBgmVolume;
  window.getSfxVolume = getSfxVolume;
  window.getBgmVolume = getBgmVolume;
  window.weaponSfxId = weaponSfxId;
  window.meleeHitSfxId = meleeHitSfxId;
  window.applyAudioVolumesFromSettings = applyVolumesFromSettings;
  window.unlockSfxAudio = function () {
    unlockHtmlAudio();
    const p = resumeAudioFromGesture();
    // Pre-bake only (do not play/warm on shared pool — that interrupts unlock/play)
    ['footstep', 'ui_click', 'menu_open', 'pet_attack', 'unarmed', 'miss', 'crit', 'coin', 'axe', 'sword'].forEach((id) => {
      try { bakeSfxHtml(id); } catch (_) {}
    });
    return p;
  };
  window.playUiClick = function () { playSfx('ui_click'); };
  window.__pikaSetBgmLevelOnly = setBgmLevelOnly;

  // Book / parchment / action UI clicks
  document.addEventListener('pointerdown', (e) => {
    const t = e.target;
    if (!t || typeof t.closest !== 'function') return;
    if (t.closest('input, textarea, select, [type="range"]')) return;
    const hit = t.closest(
      '.menu-item, .item-detail-btn, .tab-btn, .mora-shop-cell, .pet-card, .add-btn, ' +
      '.action-menu-item, .trade-btn, .trade-slot, .trade-pet-check, .trade-pet-info, ' +
      '.trade-opp-item-row, .trade-opp-pet-row, #shortcut-action-btn, #shortcut-book-btn'
    );
    if (!hit) return;
    if (!htmlUnlocked) unlockHtmlAudio();
    playSfx('ui_click');
  }, true);

  // Permanent gesture hook — unlock HTML SFX once + try Web Audio resume
  function onUserGesture() {
    if (!htmlUnlocked) unlockHtmlAudio();
    if (!ctx || ctx.state !== 'running') {
      resumeAudioFromGesture();
    } else {
      startKeepalive();
    }
  }
  window.addEventListener('pointerdown', onUserGesture, true);
  window.addEventListener('touchstart', onUserGesture, { capture: true, passive: true });
  window.addEventListener('keydown', onUserGesture, true);
})();

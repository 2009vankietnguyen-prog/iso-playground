(() => {
  'use strict';

  const STORAGE_KEY = 'iso_audio_sfx_v1';

  let ctx = null;
  let noiseBuf = null;
  let unlocked = false;
  let lastPlayTime = {};

  const state = {
    enabled: true,
    volume: 0.70
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (typeof d.enabled === 'boolean') state.enabled = d.enabled;
        if (typeof d.volume === 'number' && !isNaN(d.volume)) {
          state.volume = Math.max(0, Math.min(1, d.volume));
        }
      }
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        enabled: state.enabled,
        volume: state.volume
      }));
    } catch (_) {}
  }

  function syncFromSettings() {
    const gs = window.GAME_SETTINGS;
    if (!gs) return;
    if (typeof gs.sfxVolume === 'number') state.volume = Math.max(0, Math.min(1, gs.sfxVolume));
    if (typeof gs.sfxEnabled === 'boolean') state.enabled = gs.sfxEnabled;
    save();
  }

  function getEffectiveGain() {
    const gs = window.GAME_SETTINGS;
    if (gs) {
      if (gs.muted || gs.sfxEnabled === false) return 0;
      const master = typeof gs.masterVolume === 'number' ? gs.masterVolume : 0.8;
      const sfx = typeof gs.sfxVolume === 'number' ? gs.sfxVolume : state.volume;
      return Math.max(0, Math.min(1, master * sfx));
    }
    return state.enabled ? state.volume : 0;
  }

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (_) {}
      }
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      // Pre-generate 1 second reusable white noise buffer (zero GC during gameplay)
      const len = ctx.sampleRate;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      unlocked = true;
    } catch (_) {
      return null;
    }
    return ctx;
  }

  function unlock() {
    if (unlocked && ctx && ctx.state === 'running') return;
    ensureContext();
  }

  // Auto-unlock on first user gesture (never triggers autoplay warnings)
  if (typeof window !== 'undefined') {
    const onFirstGesture = () => {
      unlock();
      if (ctx && ctx.state === 'running') {
        window.removeEventListener('pointerdown', onFirstGesture, true);
        window.removeEventListener('keydown', onFirstGesture, true);
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
  }

  // Helper: smooth envelope oscillator tone
  function tone(c, t, freq0, freq1, dur, type, vol, lpFreq) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, freq0), t);
    if (freq1 && freq1 !== freq0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq1), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.012, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    if (lpFreq) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(lpFreq, t);
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // Helper: filtered noise burst
  function noise(c, t, dur, filterType, freq0, freq1, q, vol) {
    if (!noiseBuf) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = filterType || 'bandpass';
    f.frequency.setValueAtTime(Math.max(40, freq0), t);
    if (freq1 && freq1 !== freq0) {
      f.frequency.exponentialRampToValueAtTime(Math.max(40, freq1), t + dur);
    }
    f.Q.value = q || 1.2;

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.01, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(f);
    f.connect(g);
    g.connect(c.destination);
    src.start(t, Math.random() * 0.5, dur + 0.02);
  }

  function play(name, opts) {
    const vol = getEffectiveGain();
    if (vol <= 0.002) return false;
    if (!ctx) return false; // Wait until user gesture unlocks AudioContext
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (_) { return false; }
    }

    const nowMs = performance.now();
    const minGap = (name === 'step') ? 210 : (name === 'minecart' ? 190 : 35);
    if (lastPlayTime[name] && (nowMs - lastPlayTime[name]) < minGap) return false;
    lastPlayTime[name] = nowMs;

    const t = ctx.currentTime + 0.004;
    const o = opts || {};
    const pitchJitter = 0.94 + Math.random() * 0.12;

    try {
      switch (name) {
        case 'step': {
          const surf = o.surface || 'grass';
          if (surf === 'stone') {
            noise(ctx, t, 0.032, 'bandpass', 1250 * pitchJitter, 900, 2.2, 0.065 * vol);
            tone(ctx, t, 340 * pitchJitter, 170, 0.035, 'triangle', 0.055 * vol);
          } else if (surf === 'sand') {
            noise(ctx, t, 0.068, 'bandpass', 1750 * pitchJitter, 1100, 1.4, 0.065 * vol);
          } else if (surf === 'snow') {
            noise(ctx, t, 0.062, 'bandpass', 2450 * pitchJitter, 1400, 1.8, 0.06 * vol);
            noise(ctx, t + 0.012, 0.045, 'lowpass', 620, 320, 1.0, 0.045 * vol);
          } else if (surf === 'metal') {
            tone(ctx, t, 640 * pitchJitter, 580, 0.055, 'sine', 0.042 * vol);
            tone(ctx, t, 1020 * pitchJitter, 960, 0.04, 'triangle', 0.025 * vol);
            noise(ctx, t, 0.025, 'highpass', 1800, 1800, 1.0, 0.035 * vol);
          } else {
            // grass / dirt (soft)
            noise(ctx, t, 0.05, 'lowpass', 420 * pitchJitter, 220, 1.0, 0.065 * vol);
            tone(ctx, t, 120 * pitchJitter, 72, 0.042, 'sine', 0.05 * vol);
          }
          break;
        }
        case 'chop': {
          tone(ctx, t, 175 * pitchJitter, 68, 0.095, 'triangle', 0.17 * vol);
          noise(ctx, t, 0.075, 'bandpass', 680 * pitchJitter, 280, 1.5, 0.14 * vol);
          break;
        }
        case 'break': {
          noise(ctx, t, 0.11, 'bandpass', 1050 * pitchJitter, 420, 1.3, 0.13 * vol);
          tone(ctx, t + 0.02, 270 * pitchJitter, 110, 0.09, 'triangle', 0.11 * vol);
          break;
        }
        case 'mine': {
          tone(ctx, t, 1460 * pitchJitter, 1120, 0.09, 'sine', 0.11 * vol);
          tone(ctx, t, 2180 * pitchJitter, 1940, 0.065, 'triangle', 0.07 * vol);
          noise(ctx, t + 0.01, 0.085, 'bandpass', 1200, 500, 1.5, 0.11 * vol);
          break;
        }
        case 'pickup': {
          tone(ctx, t, 659.25, 659.25, 0.07, 'sine', 0.11 * vol);
          tone(ctx, t + 0.055, 987.77, 987.77, 0.11, 'sine', 0.12 * vol);
          break;
        }
        case 'gold': {
          tone(ctx, t, 987.77, 987.77, 0.065, 'sine', 0.12 * vol);
          tone(ctx, t + 0.055, 1318.5, 1318.5, 0.15, 'sine', 0.13 * vol);
          tone(ctx, t + 0.055, 2637.0, 2637.0, 0.10, 'sine', 0.035 * vol);
          break;
        }
        case 'door': {
          tone(ctx, t, 210, 145, 0.11, 'triangle', 0.12 * vol, 650);
          noise(ctx, t + 0.03, 0.06, 'bandpass', 500, 320, 1.5, 0.07 * vol);
          break;
        }
        case 'ui_open': {
          tone(ctx, t, 480, 640, 0.065, 'sine', 0.085 * vol);
          break;
        }
        case 'ui_close': {
          tone(ctx, t, 560, 390, 0.06, 'sine', 0.075 * vol);
          break;
        }
        case 'buy': {
          tone(ctx, t, 783.99, 783.99, 0.07, 'sine', 0.11 * vol);
          tone(ctx, t + 0.06, 987.77, 987.77, 0.07, 'sine', 0.11 * vol);
          tone(ctx, t + 0.12, 1174.66, 1174.66, 0.16, 'sine', 0.13 * vol);
          break;
        }
        case 'craft': {
          const notes = [523.25, 659.25, 783.99, 1046.5];
          notes.forEach((f, idx) => {
            tone(ctx, t + idx * 0.065, f, f, 0.16, 'triangle', 0.11 * vol, 2600);
          });
          break;
        }
        case 'q_wind': {
          noise(ctx, t, 0.36, 'bandpass', 360, 1250, 2.0, 0.14 * vol);
          noise(ctx, t + 0.14, 0.28, 'bandpass', 1100, 420, 1.8, 0.11 * vol);
          tone(ctx, t, 320, 560, 0.24, 'sine', 0.065 * vol);
          break;
        }
        case 'q_sonar': {
          tone(ctx, t, 660, 640, 0.26, 'sine', 0.14 * vol);
          tone(ctx, t, 1320, 1300, 0.16, 'sine', 0.045 * vol);
          // Soft echo
          tone(ctx, t + 0.24, 660, 640, 0.22, 'sine', 0.06 * vol);
          break;
        }
        case 'q_cyber': {
          const seq = [440, 622, 330, 880];
          seq.forEach((f, i) => {
            tone(ctx, t + i * 0.042, f, f * 1.04, 0.055, 'sawtooth', 0.075 * vol, 1450);
          });
          noise(ctx, t, 0.08, 'highpass', 2600, 1600, 1.2, 0.045 * vol);
          break;
        }
        case 'q_mirage': {
          tone(ctx, t, 587.33, 587.33, 0.38, 'sine', 0.11 * vol);
          tone(ctx, t + 0.05, 880.0, 880.0, 0.34, 'sine', 0.085 * vol);
          tone(ctx, t + 0.10, 1174.66, 1174.66, 0.30, 'sine', 0.06 * vol);
          break;
        }
        case 'q_torch': {
          noise(ctx, t, 0.05, 'highpass', 2400, 1400, 1.5, 0.09 * vol);
          noise(ctx, t + 0.03, 0.26, 'lowpass', 950, 280, 1.1, 0.14 * vol);
          tone(ctx, t + 0.02, 180, 110, 0.16, 'triangle', 0.08 * vol);
          break;
        }
        case 'q_steam': {
          tone(ctx, t, 140, 95, 0.09, 'triangle', 0.12 * vol);
          noise(ctx, t + 0.03, 0.34, 'bandpass', 1950, 880, 1.4, 0.15 * vol);
          break;
        }
        case 'minecart': {
          tone(ctx, t, 460 * pitchJitter, 320, 0.04, 'triangle', 0.07 * vol);
          tone(ctx, t + 0.08, 520 * pitchJitter, 360, 0.04, 'triangle', 0.065 * vol);
          noise(ctx, t, 0.11, 'bandpass', 900, 700, 2.0, 0.05 * vol);
          break;
        }
        case 'shard_fanfare': {
          const melody = [
            { f: 523.25, t: 0.00, d: 0.16 },
            { f: 659.25, t: 0.11, d: 0.16 },
            { f: 783.99, t: 0.22, d: 0.18 },
            { f: 987.77, t: 0.34, d: 0.20 },
            { f: 1046.5, t: 0.48, d: 0.52 }
          ];
          melody.forEach((n) => {
            tone(ctx, t + n.t, n.f, n.f, n.d, 'triangle', 0.13 * vol, 3200);
            tone(ctx, t + n.t, n.f * 0.5, n.f * 0.5, n.d, 'sine', 0.07 * vol);
          });
          // Final shimmering chord
          tone(ctx, t + 0.48, 1318.5, 1318.5, 0.48, 'sine', 0.065 * vol);
          tone(ctx, t + 0.48, 1567.98, 1567.98, 0.46, 'sine', 0.055 * vol);
          break;
        }
        case 'skill_gale': {
          noise(ctx, t, 0.22, 'bandpass', 2200, 900, 1.4, 0.16 * vol);
          tone(ctx, t, 760, 240, 0.18, 'sawtooth', 0.11 * vol);
          tone(ctx, t + 0.05, 980, 380, 0.22, 'triangle', 0.10 * vol);
          break;
        }
        case 'skill_volt': {
          noise(ctx, t, 0.28, 'bandpass', 3200, 1100, 1.5, 0.20 * vol);
          tone(ctx, t, 1100, 90, 0.25, 'sawtooth', 0.15 * vol);
          tone(ctx, t + 0.03, 160, 42, 0.34, 'square', 0.14 * vol);
          break;
        }
        case 'skill_black_hole_open': {
          tone(ctx, t, 110, 32, 0.75, 'sine', 0.22 * vol);
          tone(ctx, t + 0.03, 165, 58, 0.65, 'triangle', 0.11 * vol);
          noise(ctx, t, 0.55, 'lowpass', 340, 120, 1.2, 0.14 * vol);
          break;
        }
        case 'skill_black_hole_collapse': {
          tone(ctx, t, 60, 340, 0.14, 'sine', 0.16 * vol);
          noise(ctx, t + 0.12, 0.48, 'lowpass', 480, 140, 1.1, 0.26 * vol);
          tone(ctx, t + 0.12, 180, 26, 0.56, 'sawtooth', 0.22 * vol);
          tone(ctx, t + 0.12, 90, 22, 0.65, 'sine', 0.24 * vol);
          break;
        }
        case 'skill_omni_slash': {
          noise(ctx, t, 0.09, 'highpass', 2900, 1800, 1.3, 0.14 * vol);
          tone(ctx, t, 920, 280, 0.09, 'sawtooth', 0.11 * vol);
          break;
        }
        case 'skill_omni_detonate': {
          noise(ctx, t, 0.30, 'bandpass', 1800, 620, 1.3, 0.20 * vol);
          tone(ctx, t, 1200, 110, 0.32, 'sawtooth', 0.16 * vol);
          tone(ctx, t, 220, 48, 0.38, 'square', 0.14 * vol);
          break;
        }
        case 'skill_meteor_cast': {
          tone(ctx, t, 140, 420, 0.48, 'triangle', 0.14 * vol);
          tone(ctx, t + 0.08, 280, 660, 0.48, 'sine', 0.10 * vol);
          break;
        }
        case 'skill_meteor_impact': {
          noise(ctx, t, 0.30, 'lowpass', 850, 260, 1.1, 0.18 * vol);
          tone(ctx, t, 200, 34, 0.32, 'sawtooth', 0.15 * vol);
          break;
        }
        case 'skill_meteor_impact_big': {
          noise(ctx, t, 0.55, 'lowpass', 560, 160, 1.0, 0.28 * vol);
          tone(ctx, t, 140, 28, 0.58, 'sawtooth', 0.22 * vol);
          tone(ctx, t + 0.03, 680, 120, 0.40, 'triangle', 0.12 * vol);
          break;
        }
        case 'skill_frost_nova': {
          noise(ctx, t, 0.28, 'highpass', 3600, 1900, 1.5, 0.16 * vol);
          tone(ctx, t, 1480, 520, 0.28, 'triangle', 0.13 * vol);
          tone(ctx, t + 0.04, 1980, 880, 0.24, 'sine', 0.10 * vol);
          break;
        }
        case 'skill_magma_fissure': {
          noise(ctx, t, 0.44, 'lowpass', 520, 180, 1.1, 0.22 * vol);
          tone(ctx, t, 165, 36, 0.46, 'sawtooth', 0.18 * vol);
          tone(ctx, t + 0.08, 240, 55, 0.36, 'square', 0.12 * vol);
          break;
        }
        case 'skill_solar_chakram': {
          noise(ctx, t, 0.20, 'bandpass', 2600, 1200, 1.4, 0.13 * vol);
          tone(ctx, t, 520, 1180, 0.22, 'triangle', 0.12 * vol);
          tone(ctx, t + 0.06, 880, 440, 0.18, 'sine', 0.09 * vol);
          break;
        }
        case 'skill_verdant': {
          tone(ctx, t, 440, 660, 0.35, 'sine', 0.12 * vol);
          tone(ctx, t + 0.08, 554, 880, 0.38, 'triangle', 0.11 * vol);
          tone(ctx, t + 0.16, 659, 1108, 0.40, 'sine', 0.09 * vol);
          break;
        }
        case 'skill_railgun_charge': {
          tone(ctx, t, 260, 1680, 0.24, 'sawtooth', 0.12 * vol);
          tone(ctx, t, 520, 2100, 0.24, 'sine', 0.08 * vol);
          break;
        }
        case 'skill_railgun_fire': {
          noise(ctx, t, 0.42, 'bandpass', 1400, 420, 1.2, 0.26 * vol);
          tone(ctx, t, 1450, 95, 0.44, 'sawtooth', 0.20 * vol);
          tone(ctx, t, 240, 32, 0.50, 'square', 0.18 * vol);
          break;
        }
        case 'skill_no_mana': {
          tone(ctx, t, 240, 170, 0.10, 'triangle', 0.09 * vol);
          tone(ctx, t + 0.08, 170, 120, 0.12, 'triangle', 0.08 * vol);
          break;
        }
        default: {
          tone(ctx, t, 520, 520, 0.06, 'sine', 0.07 * vol);
        }
      }
    } catch (_) {
      return false;
    }
    return true;
  }

  function surfaceFromTile(tile, regionKey, T) {
    if (!T) return 'grass';
    if (tile === T.STONE_PLAZA || tile === T.BRIDGE || tile === T.SAND_BRICK || tile === T.DIRT_PATH) {
      return 'stone';
    }
    if (tile === T.ROAD_CYBER || tile === T.IRON_BRIDGE || tile === T.CYBER_FLOOR || tile === T.FOUNDRY_FLOOR) {
      return 'metal';
    }
    if (tile === T.SAND) return 'sand';
    if (tile === T.SNOW || tile === T.ICE_SLIP) return 'snow';
    if (regionKey === 'CYBER' || regionKey === 'FOUNDRY') return 'metal';
    if (regionKey === 'PYRAMID') return 'sand';
    if (regionKey === 'FROST') return 'snow';
    return 'grass';
  }

  load();

  const api = {
    state,
    unlock,
    load,
    save,
    syncFromSettings,
    getEffectiveGain,
    setEnabled(val) {
      state.enabled = !!val;
      if (window.GAME_SETTINGS) window.GAME_SETTINGS.sfxEnabled = state.enabled;
      save();
    },
    setVolume(v) {
      state.volume = Math.max(0, Math.min(1, Number(v) || 0));
      if (window.GAME_SETTINGS) window.GAME_SETTINGS.sfxVolume = state.volume;
      save();
    },
    play,
    surfaceFromTile
  };

  window.AudioSFX = api;
  window.AUDIO_SFX = api;
})();

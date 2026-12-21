(() => {
  'use strict';

  /**
   * DYNAMIC PROCEDURAL AMBIENT BGM ENGINE (bgm_engine.js — window.BGM_ENGINE)
   * Pure WebAudio synthesizer (0 KB external audio assets!) with 7 distinct Biome moods
   * plus Boss Phase 1 & Boss Phase 2 intense battle themes.
   * Respects GAME_SETTINGS.masterVolume, bgmVolume, bgmEnabled, muted.
   */

  const SCALES = {
    TITLE:   { tempo: 112, wave: 'triangle', padWave: 'sine',     bassWave: 'sine',     notes: [261.6, 293.7, 329.6, 392.0, 440.0, 523.3], bass: [130.8, 110.0, 87.3, 98.0],  filter: 1400 },
    MEADOW:  { tempo: 108, wave: 'triangle', padWave: 'sine',     bassWave: 'sine',     notes: [293.7, 329.6, 370.0, 440.0, 493.9, 587.3], bass: [146.8, 110.0, 123.5, 98.0], filter: 1650 },
    WOODS:   { tempo: 92,  wave: 'sine',     padWave: 'triangle', bassWave: 'sine',     notes: [220.0, 261.6, 293.7, 329.6, 392.0, 440.0], bass: [110.0, 87.3, 98.0, 82.4],   filter: 1150 },
    PYRAMID: { tempo: 102, wave: 'triangle', padWave: 'sawtooth', bassWave: 'triangle', notes: [220.0, 233.1, 277.2, 293.7, 329.6, 349.2], bass: [110.0, 116.5, 98.0, 110.0], filter: 1050 },
    FROST:   { tempo: 86,  wave: 'sine',     padWave: 'sine',     bassWave: 'triangle', notes: [329.6, 392.0, 440.0, 493.9, 587.3, 659.3], bass: [164.8, 130.8, 146.8, 123.5],filter: 1950 },
    FOUNDRY: { tempo: 118, wave: 'sawtooth', padWave: 'triangle', bassWave: 'sawtooth', notes: [146.8, 174.6, 196.0, 220.0, 261.6, 293.7], bass: [73.4, 87.3, 65.4, 73.4],    filter: 820  },
    CYBER:   { tempo: 126, wave: 'sawtooth', padWave: 'sawtooth', bassWave: 'square',   notes: [261.6, 311.1, 349.2, 392.0, 466.2, 523.3], bass: [65.4, 77.8, 87.3, 98.0],    filter: 1300 },
    BOSS_P1: { tempo: 144, wave: 'sawtooth', padWave: 'triangle', bassWave: 'sawtooth', notes: [196.0, 207.7, 246.9, 293.7, 311.1, 392.0], bass: [98.0, 103.8, 87.3, 92.5],   filter: 1450 },
    BOSS_P2: { tempo: 164, wave: 'square',   padWave: 'sawtooth', bassWave: 'sawtooth', notes: [220.0, 233.1, 261.6, 311.1, 329.6, 440.0], bass: [110.0, 116.5, 98.0, 103.8], filter: 1800 }
  };

  const MELODY_PATTERNS = [
    [0, 2, 4, 2, 3, 5, 4, 1],
    [0, 1, 2, 4, 5, 4, 2, 3],
    [0, -1, 2, 3, 4, -1, 5, 2],
    [0, 3, 1, 4, 2, 5, 3, 4]
  ];

  const state = {
    mode: 'TITLE',
    started: false,
    step: 0,
    timer: null,
    ac: null,
    masterGain: null,
    filterNode: null
  };

  function getVolume() {
    const s = window.GAME_SETTINGS || { masterVolume: 0.8, bgmVolume: 0.35, bgmEnabled: true, muted: false };
    if (s.muted || s.bgmEnabled === false || window.GAME_SOUND_ENABLED === false) return 0;
    const mv = s.masterVolume != null ? s.masterVolume : 0.8;
    const bv = s.bgmVolume != null ? s.bgmVolume : 0.35;
    return Math.max(0, Math.min(0.32, mv * bv * 0.28));
  }

  function ensureAudio() {
    if (state.ac) {
      if (state.ac.state === 'suspended') state.ac.resume().catch(() => {});
      return state.ac;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      const ac = new AC();
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      const master = ac.createGain();
      master.gain.value = getVolume();
      filter.connect(master);
      master.connect(ac.destination);
      state.ac = ac;
      state.filterNode = filter;
      state.masterGain = master;
      return ac;
    } catch (_) {
      return null;
    }
  }

  function syncFromSettings() {
    if (!state.masterGain || !state.ac) return;
    const vol = getVolume();
    try {
      state.masterGain.gain.setTargetAtTime(vol, state.ac.currentTime, 0.08);
    } catch (_) {
      state.masterGain.gain.value = vol;
    }
  }

  function playNote(freq, dur, wave, gainPeak, detune = 0) {
    if (!state.ac || !state.filterNode || !freq || getVolume() <= 0.001) return;
    const now = state.ac.currentTime;
    const osc = state.ac.createOscillator();
    const g = state.ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    if (detune) osc.detune.setValueAtTime(detune, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(state.filterNode);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  function tickStep() {
    if (!state.started) return;
    const vol = getVolume();
    syncFromSettings();
    const cfg = SCALES[state.mode] || SCALES.MEADOW;
    const stepMs = Math.max(155, Math.round((60000 / cfg.tempo) / 2)); // eighth-note pulse

    if (vol > 0.001 && state.ac && state.ac.state === 'running') {
      if (state.filterNode) {
        state.filterNode.frequency.setTargetAtTime(cfg.filter, state.ac.currentTime, 0.25);
      }
      const s = state.step;
      const bar = (s >> 3) % 4;
      const beat = s % 8;
      const isBoss = state.mode === 'BOSS_P1' || state.mode === 'BOSS_P2';

      // 1) Warm Bass Foundation on beat 0 & 4 (and driving 8ths in Boss / Cyber!)
      if (beat === 0 || beat === 4 || (isBoss && beat % 2 === 0)) {
        const bFreq = cfg.bass[bar % cfg.bass.length];
        playNote(bFreq, isBoss ? 0.26 : 0.72, cfg.bassWave, isBoss ? 0.36 : 0.28);
      }

      // 2) Ethereal Chord Pad at start of every bar
      if (beat === 0) {
        const root = cfg.notes[0];
        const fifth = cfg.notes[Math.min(cfg.notes.length - 1, 3)];
        playNote(root * 0.5, 2.2, cfg.padWave, 0.14, -4);
        playNote(fifth * 0.5, 2.2, cfg.padWave, 0.11, 5);
      }

      // 3) Melodic Arpeggio / Motif
      const pat = MELODY_PATTERNS[(bar + (isBoss ? 2 : 0)) % MELODY_PATTERNS.length];
      const noteIdx = pat[beat];
      if (noteIdx >= 0 && (isBoss || beat % 2 === 0 || (bar % 2 === 1 && beat === 5))) {
        const f = cfg.notes[noteIdx % cfg.notes.length] * (state.mode === 'BOSS_P2' && beat === 7 ? 1.5 : 1);
        playNote(f, isBoss ? 0.22 : 0.44, cfg.wave, isBoss ? 0.20 : 0.15);
      }

      // 4) Soft Percussion Pulse in Boss / Cyber / Foundry
      if ((isBoss || state.mode === 'CYBER' || state.mode === 'FOUNDRY') && (beat === 0 || beat === 4 || (state.mode === 'BOSS_P2' && beat % 2 === 0))) {
        playNote(58, 0.10, 'triangle', isBoss ? 0.34 : 0.18);
      }
      state.step = (state.step + 1) % 64;
    }

    state.timer = setTimeout(tickStep, stepMs);
  }

  function start() {
    ensureAudio();
    if (state.started) {
      syncFromSettings();
      return;
    }
    state.started = true;
    tickStep();
  }

  function setMood(scene, zone) {
    let next = 'TITLE';
    if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.isActive && window.BOSS_SYSTEM.isActive()) {
      const b = window.BOSS_SYSTEM.getActiveBoss ? window.BOSS_SYSTEM.getActiveBoss() : null;
      next = (b && b.form === 2) ? 'BOSS_P2' : 'BOSS_P1';
    } else if (scene === 'ZONE' && zone) {
      const rk = zone.regionKey || zone.key || 'MEADOW';
      next = SCALES[rk] ? rk : 'MEADOW';
    } else {
      next = 'TITLE';
    }
    if (next !== state.mode) {
      state.mode = next;
    }
  }

  // Unlock smoothly on first player gesture
  const unlockOnce = () => {
    start();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });

  window.BGM_ENGINE = {
    state,
    start,
    setMood,
    syncFromSettings
  };
})();

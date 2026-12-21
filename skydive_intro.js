(() => {
  'use strict';

  const TOTAL_MS = 2200;
  const REDUCED_MS = 400;

  function clamp01(t) { return t < 0 ? 0 : (t > 1 ? 1 : t); }
  function easeInOutCubic(t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp01(t), 3); }

  /**
   * Procedurally bake a chunky 16-bit pixel-art cloud sprite onto an offscreen canvas
   * (warm ivory highlights, soft sky-blue midtones, cool lavender-blue undersides).
   */
  function bakePixelCloud(w, h, seed) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const puffs = [
      { cx: w * 0.28, cy: h * 0.58, rx: w * 0.22, ry: h * 0.28 },
      { cx: w * 0.50, cy: h * 0.44, rx: w * 0.28, ry: h * 0.36 },
      { cx: w * 0.72, cy: h * 0.56, rx: w * 0.22, ry: h * 0.28 },
      { cx: w * 0.38, cy: h * 0.66, rx: w * 0.24, ry: h * 0.22 },
      { cx: w * 0.62, cy: h * 0.66, rx: w * 0.24, ry: h * 0.22 }
    ];

    const step = 2; // crisp 2px pixel blocks
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        let inside = false;
        let minDy = 999;
        for (let i = 0; i < puffs.length; i++) {
          const p = puffs[i];
          const nx = (x - p.cx) / p.rx;
          const ny = (y - p.cy) / p.ry;
          const wob = Math.sin((x + seed * 17) * 0.12) * 0.08;
          if (nx * nx + ny * ny <= 1.0 + wob) {
            inside = true;
            if (ny < minDy) minDy = ny;
          }
        }
        if (!inside) continue;

        const normY = y / h;
        let col = '#fffdf7'; // bright ivory top
        if (normY > 0.74) col = '#8ea2cc';       // cool lavender-blue deep underside
        else if (normY > 0.60) col = '#b9cceb';  // soft blue-lavender shadow
        else if (normY > 0.44) col = '#e6f3ff';  // soft sky highlight
        ctx.fillStyle = col;
        ctx.fillRect(x, y, step, step);
      }
    }
    return c;
  }

  let cloudSprites = null;
  function getCloudSprites() {
    if (cloudSprites) return cloudSprites;
    cloudSprites = [
      bakePixelCloud(96, 52, 1),
      bakePixelCloud(120, 62, 2),
      bakePixelCloud(84, 46, 3),
      bakePixelCloud(136, 68, 4),
      bakePixelCloud(108, 56, 5)
    ];
    return cloudSprites;
  }

  /**
   * Optional WebAudio filtered white-noise wind whoosh during the cloud plunge.
   * Silently skipped if AudioContext is unavailable or blocked.
   */
  function playWindWhoosh(durationSec) {
    if (window.GAME_SOUND_ENABLED === false) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ac = new AC();
      const len = Math.floor(ac.sampleRate * durationSec);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.65;

      const src = ac.createBufferSource();
      src.buffer = buf;

      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(280, ac.currentTime);
      filter.frequency.exponentialRampToValueAtTime(980, ac.currentTime + durationSec * 0.45);
      filter.frequency.exponentialRampToValueAtTime(220, ac.currentTime + durationSec);
      filter.Q.value = 1.4;

      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.001, ac.currentTime);
      gain.gain.linearRampToValueAtTime(0.16, ac.currentTime + durationSec * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + durationSec);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start();
      src.stop(ac.currentTime + durationSec);

      return {
        stop() {
          try {
            gain.gain.cancelScheduledValues(ac.currentTime);
            gain.gain.setValueAtTime(0.0001, ac.currentTime);
            src.stop();
            ac.close();
          } catch (_) {}
        }
      };
    } catch (_) {
      return null;
    }
  }

  function buildCloudParticles() {
    const sprites = getCloudSprites();
    const list = [];
    // 3 parallax layers: 0 = far/slow, 1 = mid, 2 = near/fast parting to 4 edges
    const counts = [7, 9, 8];
    for (let layer = 0; layer < 3; layer++) {
      const n = counts[layer];
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + layer * 0.55 + (i % 2) * 0.18;
        const startDist = 0.04 + (i % 3) * 0.07 + layer * 0.03;
        const speed = layer === 0 ? 0.58 : (layer === 1 ? 0.92 : 1.38);
        const baseScale = layer === 0 ? 2.4 : (layer === 1 ? 3.4 : 4.8);
        list.push({
          layer,
          sprite: sprites[(i + layer * 2) % sprites.length],
          ang,
          startDist,
          speed,
          baseScale,
          alpha: layer === 0 ? 0.78 : (layer === 1 ? 0.92 : 0.98)
        });
      }
    }
    return list;
  }

  function triggerHudStagger() {
    const targets = [
      document.querySelector('.hud-panel'),
      document.querySelector('.minimap-wrap'),
      document.querySelector('.controls-bar'),
      document.getElementById('overworld-banner')
    ].filter(Boolean);

    targets.forEach((el) => {
      el.classList.remove('hud-stagger-in');
      el.classList.add('hud-stagger-prep');
    });
    // Force layout flush
    void document.body.offsetWidth;
    targets.forEach((el, idx) => {
      setTimeout(() => {
        el.classList.remove('hud-stagger-prep');
        el.classList.add('hud-stagger-in');
      }, idx * 80);
    });
  }

  function ensureOverlayCanvas() {
    let cv = document.getElementById('skydive-canvas');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.id = 'skydive-canvas';
      cv.style.cssText = [
        'position:fixed', 'inset:0', 'width:100vw', 'height:100vh',
        'z-index:65', 'display:none', 'pointer-events:none',
        'image-rendering:pixelated'
      ].join(';');
      document.body.appendChild(cv);
    }
    cv.width = window.innerWidth;
    cv.height = window.innerHeight;
    return cv;
  }

  let activeRun = null;

  /**
   * Play the 2.2s Sky-Dive sequence:
   * - onLockChange(locked)
   * - onRevealWorld(): switches from TITLE to gameplay world right as clouds blanket the screen
   * - onCameraDive(zoomMul, yOffset): drives smooth camera plunge & damped landing bounce
   * - onComplete(): final cleanup
   */
  function play(opts = {}) {
    if (activeRun) activeRun.finish();

    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const titleEl = document.getElementById('title-overlay');
    const cv = ensureOverlayCanvas();
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const clouds = buildCloudParticles();
    const startTime = performance.now();
    const totalDur = reduced ? REDUCED_MS : TOTAL_MS;
    let revealed = false;
    let finished = false;
    let rafId = 0;

    if (opts.onLockChange) opts.onLockChange(true);
    if (titleEl) titleEl.classList.add('diving');
    cv.style.display = 'block';
    cv.style.pointerEvents = 'auto';

    const wind = reduced ? null : playWindWhoosh(1.75);

    function finish() {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      if (wind) wind.stop();
      window.removeEventListener('keydown', onSkipKey, true);
      cv.removeEventListener('mousedown', onSkipClick);

      if (!revealed) {
        revealed = true;
        if (opts.onRevealWorld) opts.onRevealWorld();
      }
      if (titleEl) {
        titleEl.classList.remove('diving');
        titleEl.classList.add('hidden');
      }
      if (opts.onCameraDive) opts.onCameraDive(1.0, 0);
      cv.style.display = 'none';
      cv.style.pointerEvents = 'none';
      ctx.clearRect(0, 0, cv.width, cv.height);

      if (opts.onLockChange) opts.onLockChange(false);
      triggerHudStagger();
      if (opts.onComplete) opts.onComplete();
      activeRun = null;
    }

    function onSkipKey(e) {
      if (e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        finish();
      }
    }
    function onSkipClick(e) {
      e.preventDefault();
      e.stopPropagation();
      finish();
    }

    window.addEventListener('keydown', onSkipKey, true);
    cv.addEventListener('mousedown', onSkipClick);

    function frame(now) {
      if (finished) return;
      const elapsed = now - startTime;
      const tSec = elapsed / 1000;
      const W = cv.width, H = cv.height;
      const cx = W / 2, cy = H / 2;
      const diag = Math.hypot(cx, cy);

      ctx.clearRect(0, 0, W, H);

      if (reduced) {
        // Gentle 0.4s fade for prefers-reduced-motion
        const p = clamp01(elapsed / REDUCED_MS);
        if (p >= 0.45 && !revealed) {
          revealed = true;
          if (titleEl) titleEl.classList.add('hidden');
          if (opts.onRevealWorld) opts.onRevealWorld();
        }
        const alpha = p < 0.5 ? (p * 2) * 0.75 : (1 - (p - 0.5) * 2) * 0.75;
        ctx.fillStyle = `rgba(235, 246, 255, ${alpha.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        if (elapsed >= REDUCED_MS) { finish(); return; }
        rafId = requestAnimationFrame(frame);
        return;
      }

      // --- PHASE 1 (0.00s -> 0.45s): Logo shrinks/fades, sunlit sky brightens ---
      if (tSec >= 0.38 && !revealed) {
        revealed = true;
        if (titleEl) titleEl.classList.add('hidden');
        if (opts.onRevealWorld) opts.onRevealWorld();
      }

      // --- PHASE 2 (0.35s -> 1.65s) & PHASE 3 (1.50s -> 2.20s): Camera Dive + Cloud Parting ---
      if (opts.onCameraDive) {
        if (tSec < 0.35) {
          opts.onCameraDive(0.45, -140);
        } else if (tSec < 1.55) {
          // Plunge smoothly from high altitude (0.45x -> surge 1.48x -> settle toward 1.0x)
          const p2 = easeInOutCubic((tSec - 0.35) / 1.20);
          const surge = Math.sin(p2 * Math.PI) * 0.42;
          const zoomMul = 0.48 + p2 * 0.52 + surge;
          const yOff = (1 - p2) * -120;
          opts.onCameraDive(zoomMul, yOff);
        } else {
          // Phase 3: subtle damped landing bounce (1.55s -> 2.20s)
          const p3 = clamp01((tSec - 1.55) / 0.65);
          const bounce = Math.sin(p3 * Math.PI * 2.2) * Math.exp(-p3 * 4.5) * 0.055;
          opts.onCameraDive(1.0 + bounce, bounce * -80);
        }
      }

      // Sunlit sky-mist wash (peaks around 0.45s, clears smoothly by 1.65s)
      const mistIn = clamp01(tSec / 0.42);
      const mistOut = 1 - easeOutCubic(clamp01((tSec - 0.55) / 1.15));
      const mistAlpha = Math.min(mistIn, mistOut) * 0.82;
      if (mistAlpha > 0.01) {
        const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, diag * 1.1);
        grad.addColorStop(0, `rgba(255, 253, 245, ${mistAlpha.toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(210, 238, 255, ${(mistAlpha * 0.88).toFixed(3)})`);
        grad.addColorStop(1, `rgba(170, 205, 245, ${(mistAlpha * 0.72).toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      // 3-layer parallax pixel clouds rushing in & parting wide to all 4 edges
      const partP = easeInOutCubic(clamp01((tSec - 0.32) / 1.38));
      const fadeIn = clamp01(tSec / 0.35);
      const fadeOut = 1 - clamp01((tSec - 1.50) / 0.65);

      ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < clouds.length; i++) {
        const cl = clouds[i];
        const dist = (cl.startDist + partP * 1.25 * cl.speed) * diag;
        const px = cx + Math.cos(cl.ang) * dist;
        const py = cy + Math.sin(cl.ang) * dist * 0.82;
        const sc = cl.baseScale * (0.85 + partP * (0.55 + cl.layer * 0.45));
        const dw = Math.round(cl.sprite.width * sc);
        const dh = Math.round(cl.sprite.height * sc);

        const alpha = cl.alpha * fadeIn * fadeOut;
        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.drawImage(cl.sprite, Math.round(px - dw / 2), Math.round(py - dh / 2), dw, dh);
      }
      ctx.globalAlpha = 1;

      // Subtle skip hint pill
      if (tSec > 0.25 && tSec < 1.95) {
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(20, 18, 32, 0.72)';
        ctx.fillRect(Math.round(cx - 88), H - 36, 176, 22);
        ctx.fillStyle = '#ffe39e';
        ctx.fillText('[Space / Click] Skip', Math.round(cx), H - 21);
      }

      if (elapsed >= totalDur) {
        finish();
        return;
      }
      rafId = requestAnimationFrame(frame);
    }

    activeRun = { finish };
    rafId = requestAnimationFrame(frame);
  }

  window.SKYDIVE_INTRO = { play };
})();

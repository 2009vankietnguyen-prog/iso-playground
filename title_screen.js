(() => {
  'use strict';

  window.GAME_SOUND_ENABLED = true;

  const ASSET_FILES = {
    title_bg:        'assets/title/title_bg.png',
    title_logo:      'assets/title/title_logo.png',
    sky_airship:     'assets/title/sky_airship.png',
    hot_air_balloon: 'assets/title/hot_air_balloon.png',
    cloud_bank:      'assets/title/cloud_bank.png',
    cloud_wisp:      'assets/title/cloud_wisp.png',
    distant_islet:   'assets/title/distant_islet.png',
    sail_boat:       'assets/title/sail_boat.png'
  };

  const imgs = {};
  for (const [k, src] of Object.entries(ASSET_FILES)) {
    const im = new Image();
    im.onload = () => { imgs[k] = im; };
    im.src = src;
  }

  // Smooth mouse parallax in [-1..1]
  let targetMx = 0, targetMy = 0;
  let curMx = 0, curMy = 0;
  window.addEventListener('mousemove', (e) => {
    const W = window.innerWidth || 1, H = window.innerHeight || 1;
    targetMx = ((e.clientX / W) - 0.5) * 2;
    targetMy = ((e.clientY / H) - 0.5) * 2;
  });

  // Animated living props state
  const farClouds = [
    { kind: 'cloud_wisp', x: 0.12, y: 0.17, spd: 0.0045, scale: 0.36, alpha: 0.48 },
    { kind: 'cloud_bank', x: 0.58, y: 0.21, spd: 0.0032, scale: 0.42, alpha: 0.52 },
    { kind: 'cloud_wisp', x: 0.88, y: 0.14, spd: 0.0052, scale: 0.30, alpha: 0.42 }
  ];
  const nearClouds = [
    { kind: 'cloud_bank', x: 0.06, y: 0.90, spd: 0.0085, scale: 0.62, alpha: 0.72 },
    { kind: 'cloud_wisp', x: 0.72, y: 0.87, spd: 0.0105, scale: 0.54, alpha: 0.65 }
  ];

  const airshipState = { x: 0.18, dir: 1 };
  const boatState = { x: 0.76, dir: -1 };
  let lastTick = performance.now();

  function tickActors(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTick) / 1000));
    lastTick = now;
    curMx += (targetMx - curMx) * Math.min(1, dt * 4.5);
    curMy += (targetMy - curMy) * Math.min(1, dt * 4.5);

    for (const c of farClouds) { c.x += c.spd * dt; if (c.x > 1.22) c.x = -0.22; }
    for (const c of nearClouds) { c.x += c.spd * dt; if (c.x > 1.25) c.x = -0.25; }

    airshipState.x += airshipState.dir * 0.015 * dt;
    if (airshipState.x > 0.92) { airshipState.x = 0.92; airshipState.dir = -1; }
    if (airshipState.x < 0.08) { airshipState.x = 0.08; airshipState.dir = 1; }

    boatState.x += boatState.dir * 0.011 * dt;
    if (boatState.x > 0.88) { boatState.x = 0.88; boatState.dir = -1; }
    if (boatState.x < 0.12) { boatState.x = 0.12; boatState.dir = 1; }
  }

  /**
   * Draw full-screen title_bg.png (cover + 1.07x scale + mouse parallax),
   * warm horizon haze, radial corner vignette, distant islets, far clouds, and sea sailboat.
   * Returns true if drawn with title_bg.png, false to allow procedural fallback while loading.
   */
  function drawBackdrop(ctx, canvas, now) {
    tickActors(now);
    const bg = imgs.title_bg;
    if (!bg) return false;

    const W = canvas.width, H = canvas.height;
    const coverScale = Math.max(W / bg.width, H / bg.height) * 1.07;
    const dw = bg.width * coverScale;
    const dh = bg.height * coverScale;
    const px = -curMx * 14;
    const py = -curMy * 9;
    // Slight upward-left bias (-8px) cleanly trims any bottom-right corner mark
    const dx = Math.round((W - dw) / 2 + px - 8);
    const dy = Math.round((H - dh) / 2 + py - 6);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(bg, dx, dy, Math.round(dw), Math.round(dh));

    // Warm sunlit horizon haze to blend 6 central islands harmoniously with the sea
    const haze = ctx.createLinearGradient(0, H * 0.16, 0, H * 0.62);
    haze.addColorStop(0.0, 'rgba(255, 240, 200, 0.00)');
    haze.addColorStop(0.45, 'rgba(255, 242, 210, 0.16)');
    haze.addColorStop(1.0, 'rgba(22, 68, 128, 0.08)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, W, H);

    // Subtle 4-corner radial vignette so the 6 central islands pop in 3D relief
    const vig = ctx.createRadialGradient(W / 2, H * 0.54, Math.min(W, H) * 0.28, W / 2, H * 0.52, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0.0)');
    vig.addColorStop(1, 'rgba(6, 12, 30, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Distant floating islets in far upper-left & upper-right corners (opacity ~0.78)
    if (imgs.distant_islet) {
      const isl = imgs.distant_islet;
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.78;
      const s1 = Math.min(W, H) * 0.00024;
      const w1 = Math.round(isl.width * s1), h1 = Math.round(isl.height * s1);
      const bob1 = Math.sin(now * 0.0012) * 3;
      ctx.drawImage(isl, Math.round(W * 0.07 + px * 0.35), Math.round(H * 0.23 + bob1 + py * 0.35), w1, h1);

      const s2 = s1 * 0.78;
      const w2 = Math.round(isl.width * s2), h2 = Math.round(isl.height * s2);
      const bob2 = Math.sin(now * 0.0011 + 2.2) * 2.5;
      ctx.save();
      ctx.translate(Math.round(W * 0.89 + px * 0.35), Math.round(H * 0.25 + bob2 + py * 0.35));
      ctx.scale(-1, 1);
      ctx.drawImage(isl, -Math.round(w2 / 2), 0, w2, h2);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // Far-horizon slow parallax clouds
    ctx.imageSmoothingEnabled = false;
    for (const c of farClouds) {
      const sp = imgs[c.kind];
      if (!sp) continue;
      const cw = Math.round(sp.width * c.scale);
      const ch = Math.round(sp.height * c.scale);
      ctx.globalAlpha = c.alpha;
      ctx.drawImage(sp, Math.round(c.x * W - cw / 2 + px * 0.5), Math.round(c.y * H - ch / 2 + py * 0.4), cw, ch);
    }
    ctx.globalAlpha = 1;

    // Sailboat cruising gently along the lower sea rim
    if (imgs.sail_boat) {
      const sb = imgs.sail_boat;
      const sc = Math.max(0.11, Math.min(0.18, W / 9600));
      const bw = Math.round(sb.width * sc), bh = Math.round(sb.height * sc);
      const bx = Math.round(boatState.x * W + px * 0.7);
      const by = Math.round(H * 0.84 + Math.sin(now * 0.0024) * 2.5 + py * 0.6);
      // Soft sea reflection under hull
      ctx.fillStyle = 'rgba(8, 28, 68, 0.38)';
      ctx.beginPath(); ctx.ellipse(bx, by + Math.round(bh * 0.38), Math.round(bw * 0.44), 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.translate(bx, by);
      if (boatState.dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(sb, -Math.round(bw / 2), -Math.round(bh / 2), bw, bh);
      ctx.restore();
    }

    ctx.restore();
    return true;
  }

  /**
   * Ground the 6 Overworld islands directly into the sea with dark-blue reflection shadows
   * and animated white pixel sea-foam rings around rocky shorelines.
   */
  function drawIslandSeaGrounding(ctx, owMap, OW_GRID, gridToWorld, T, hoverLift, hoveredRegionKey, now) {
    const wave = Math.sin(now * 0.0032);
    const wave2 = Math.cos(now * 0.0026);
    for (let gx = 0; gx < OW_GRID; gx++) {
      for (let gy = 0; gy < OW_GRID; gy++) {
        const cell = owMap[gx][gy];
        if (cell.tile === T.VOID || cell.tile === T.BRIDGE) continue;
        const edge = (owMap[gx + 1]?.[gy]?.tile === T.VOID || owMap[gx]?.[gy + 1]?.tile === T.VOID);
        if (!edge) continue;

        const { wx, wy } = gridToWorld(gx, gy);
        const isH = hoveredRegionKey === cell.regionKey;

        // Deep-blue sea contact shadow & reflection hugging island cliff base
        ctx.fillStyle = 'rgba(5, 22, 58, 0.46)';
        ctx.beginPath();
        ctx.ellipse(wx, wy + 15, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Animated translucent white pixel sea-foam lapping the shoreline
        const foamW = 28 + wave * 3.5;
        ctx.fillStyle = isH ? 'rgba(130, 248, 255, 0.78)' : `rgba(225, 248, 255, ${(0.36 + 0.14 * wave2).toFixed(2)})`;
        ctx.fillRect(Math.round(wx - foamW / 2), Math.round(wy + 12 + wave * 0.8), Math.round(foamW), 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.24 + 0.10 * wave).toFixed(2)})`;
        ctx.fillRect(Math.round(wx - foamW * 0.36), Math.round(wy + 15 - wave2 * 0.7), Math.round(foamW * 0.72), 2);
      }
    }
  }

  /**
   * Draw foreground living sky props (sky_airship, 2 hot_air_balloons, near parallax clouds).
   */
  function drawForegroundProps(ctx, canvas, now) {
    const W = canvas.width, H = canvas.height;
    const px = -curMx * 18;
    const py = -curMy * 11;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Sky Airship gliding slowly across upper sky
    if (imgs.sky_airship) {
      const as = imgs.sky_airship;
      const sc = Math.max(0.16, Math.min(0.24, W / 6400));
      const aw = Math.round(as.width * sc), ah = Math.round(as.height * sc);
      const ax = Math.round(airshipState.x * W + px * 0.85);
      const ay = Math.round(H * 0.18 + Math.sin(now * 0.002) * 5 + py * 0.65);
      ctx.save();
      ctx.translate(ax, ay);
      if (airshipState.dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(as, -Math.round(aw / 2), -Math.round(ah / 2), aw, ah);
      ctx.restore();
    }

    // 2 Hot Air Balloons floating gently beside the island cluster
    if (imgs.hot_air_balloon) {
      const bl = imgs.hot_air_balloon;
      const sc = Math.max(0.13, Math.min(0.20, W / 7400));
      const spots = [
        { x: 0.14, y: 0.56, phase: 0.4, mul: 1.0 },
        { x: 0.86, y: 0.48, phase: 2.6, mul: 0.84 }
      ];
      for (const s of spots) {
        const bw = Math.round(bl.width * sc * s.mul), bh = Math.round(bl.height * sc * s.mul);
        const bx = Math.round(s.x * W + Math.cos(now * 0.0007 + s.phase) * 12 + px * 0.9);
        const by = Math.round(s.y * H + Math.sin(now * 0.0018 + s.phase) * 8 + py * 0.7);
        ctx.drawImage(bl, Math.round(bx - bw / 2), Math.round(by - bh / 2), bw, bh);
      }
    }

    // Near-layer soft parallax clouds drifting across bottom corners
    for (const c of nearClouds) {
      const sp = imgs[c.kind];
      if (!sp) continue;
      const cw = Math.round(sp.width * c.scale);
      const ch = Math.round(sp.height * c.scale);
      ctx.globalAlpha = c.alpha;
      ctx.drawImage(sp, Math.round(c.x * W - cw / 2 + px * 1.2), Math.round(c.y * H - ch / 2 + py * 1.0), cw, ch);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function setupTitleControls() {
    const soundBtn = document.getElementById('btn-title-sound');
    if (soundBtn) {
      const sync = () => {
        soundBtn.textContent = window.GAME_SOUND_ENABLED ? '🔊' : '🔇';
        soundBtn.title = window.GAME_SOUND_ENABLED ? 'Tắt âm thanh' : 'Bật âm thanh';
      };
      sync();
      soundBtn.onclick = (e) => {
        e.stopPropagation();
        window.GAME_SOUND_ENABLED = !window.GAME_SOUND_ENABLED;
        sync();
      };
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', setupTitleControls);
  } else {
    setupTitleControls();
  }

  window.TITLE_SCREEN = {
    drawBackdrop,
    drawIslandSeaGrounding,
    drawForegroundProps
  };
})();

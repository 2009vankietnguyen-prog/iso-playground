(() => {
  'use strict';

  const TIME_SAVE_KEY = 'iso_world_time_v1';
  const BASE_MINS_PER_SEC = 2.5; // 1x speed: 1 real sec = 2.5 game mins (~9.6 min full day)

  window.GAME_SETTINGS = Object.assign({
    dayNightEnabled: true,
    timeSpeed: 1,
    weatherQuality: 'medium', // 'off' | 'low' | 'medium' | 'high'
    weatherMode: 'auto',      // 'auto' or specific weather id
    ambienceVolume: 0.35
  }, window.GAME_SETTINGS || {});

  const BIOME_WEATHERS = {
    MEADOW:  ['clear', 'clouds', 'rain', 'mist'],
    WOODS:   ['clear', 'fireflies', 'rain', 'mist'],
    PYRAMID: ['clear', 'sand_wind', 'sandstorm'],
    FROST:   ['clear', 'snow', 'blizzard'],
    FOUNDRY: ['ash', 'steam', 'cinder_rain'],
    CYBER:   ['clear', 'cyber_rain', 'neon_fog']
  };

  const WEATHER_LABELS_VI = {
    clear:       'Quang đãng',
    clouds:      'Mây trôi',
    rain:        'Mưa rào nhẹ',
    mist:        'Sương sớm',
    fireflies:   'Đom đóm',
    sand_wind:   'Gió cát',
    sandstorm:   'Bão cát nhẹ',
    snow:        'Tuyết rơi',
    blizzard:    'Bão tuyết',
    ash:         'Tro bụi ấm',
    steam:       'Khói hơi nước',
    cinder_rain: 'Mưa tro tàn',
    cyber_rain:  'Mưa đêm Neon',
    neon_fog:    'Sương điện tử'
  };
  const WEATHER_LABELS_EN = {
    clear:       'Clear Sky',
    clouds:      'Drifting Clouds',
    rain:        'Light Rain',
    mist:        'Morning Mist',
    fireflies:   'Fireflies',
    sand_wind:   'Desert Breeze',
    sandstorm:   'Sandstorm',
    snow:        'Snowfall',
    blizzard:    'Blizzard',
    ash:         'Warm Ash',
    steam:       'Steam Vent',
    cinder_rain: 'Cinder Rain',
    cyber_rain:  'Neon Rain',
    neon_fog:    'Cyber Fog'
  };
  const WEATHER_LABELS = WEATHER_LABELS_VI;
  function getWeatherLabel(wId) {
    const isEn = window.I18N && window.I18N.getLang && window.I18N.getLang() === 'en';
    return (isEn ? WEATHER_LABELS_EN[wId] : WEATHER_LABELS_VI[wId]) || (isEn ? 'Clear Sky' : 'Quang đãng');
  }

  // Load persisted worldTime
  const worldTime = { day: 1, minutes: 510, paused: false, speedMultiplier: 1 }; // 08:30 AM Day 1
  try {
    const raw = localStorage.getItem(TIME_SAVE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p.minutes === 'number') {
        worldTime.day = Math.max(1, p.day | 0);
        worldTime.minutes = ((p.minutes % 1440) + 1440) % 1440;
      }
    }
  } catch (_) {}

  let saveTimer = 0;
  function saveTime() {
    try {
      localStorage.setItem(TIME_SAVE_KEY, JSON.stringify({
        day: worldTime.day,
        minutes: Math.round(worldTime.minutes)
      }));
    } catch (_) {}
  }
  window.addEventListener('beforeunload', saveTime);

  // Weather state per biome
  const biomeWeather = {};
  let weatherChangeTimer = 0;
  let weatherAlpha = 1.0;

  function getActiveWeather(regionKey) {
    if (window.GAME_SETTINGS.weatherMode && window.GAME_SETTINGS.weatherMode !== 'auto') {
      return window.GAME_SETTINGS.weatherMode;
    }
    const pool = BIOME_WEATHERS[regionKey] || BIOME_WEATHERS.MEADOW;
    if (!biomeWeather[regionKey]) biomeWeather[regionKey] = pool[0];
    // In Woods at night, favor fireflies!
    if (regionKey === 'WOODS' && biomeWeather[regionKey] === 'clear' && getNightStrength() > 0.45) {
      return 'fireflies';
    }
    return biomeWeather[regionKey];
  }

  function setWeather(weatherId, regionKey) {
    if (!weatherId || weatherId === 'auto') {
      window.GAME_SETTINGS.weatherMode = 'auto';
    } else {
      window.GAME_SETTINGS.weatherMode = weatherId;
      if (regionKey) biomeWeather[regionKey] = weatherId;
    }
  }

  // Smooth RGB keyframe table across 24 hours (0..1440 mins)
  const SKY_KEYS = [
    { m: 0,    r: 12,  g: 16,  b: 46,  a: 0.62, night: 1.00 }, // 00:00 Midnight
    { m: 300,  r: 14,  g: 18,  b: 50,  a: 0.60, night: 0.96 }, // 05:00 Pre-dawn
    { m: 375,  r: 255, g: 186, b: 128, a: 0.22, night: 0.30 }, // 06:15 Dawn peak
    { m: 450,  r: 255, g: 245, b: 225, a: 0.00, night: 0.00 }, // 07:30 Clear morning
    { m: 990,  r: 255, g: 245, b: 225, a: 0.00, night: 0.00 }, // 16:30 Late afternoon
    { m: 1065, r: 238, g: 122, b: 56,  a: 0.26, night: 0.35 }, // 17:45 Golden sunset
    { m: 1140, r: 24,  g: 22,  b: 58,  a: 0.56, night: 0.88 }, // 19:00 Dusk -> Night
    { m: 1440, r: 12,  g: 16,  b: 46,  a: 0.62, night: 1.00 }  // 24:00 Wrap
  ];

  function sampleSkyTint() {
    if (window.GAME_SETTINGS.dayNightEnabled === false) {
      return { r: 0, g: 0, b: 0, a: 0, night: 0 };
    }
    const m = ((worldTime.minutes % 1440) + 1440) % 1440;
    for (let i = 0; i < SKY_KEYS.length - 1; i++) {
      const k0 = SKY_KEYS[i], k1 = SKY_KEYS[i + 1];
      if (m >= k0.m && m <= k1.m) {
        const t = (m - k0.m) / Math.max(1, k1.m - k0.m);
        return {
          r: Math.round(k0.r + (k1.r - k0.r) * t),
          g: Math.round(k0.g + (k1.g - k0.g) * t),
          b: Math.round(k0.b + (k1.b - k0.b) * t),
          a: k0.a + (k1.a - k0.a) * t,
          night: k0.night + (k1.night - k0.night) * t
        };
      }
    }
    return { r: 0, g: 0, b: 0, a: 0, night: 0 };
  }

  function getNightStrength() { return sampleSkyTint().night; }

  function getPhaseName() {
    const isEn = window.I18N && window.I18N.getLang && window.I18N.getLang() === 'en';
    const m = ((worldTime.minutes % 1440) + 1440) % 1440;
    if (m >= 300 && m < 450) return isEn ? 'Dawn' : 'Bình minh';
    if (m >= 450 && m < 990) return isEn ? 'Day' : 'Ban ngày';
    if (m >= 990 && m < 1140) return isEn ? 'Dusk' : 'Hoàng hôn';
    return isEn ? 'Night' : 'Ban đêm';
  }

  function getTimeString() {
    const m = Math.floor(((worldTime.minutes % 1440) + 1440) % 1440);
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  // Offscreen 0.5x Night Lighting canvas (reused across frames, never re-allocated)
  const lightCanvas = document.createElement('canvas');
  const lightCtx = lightCanvas.getContext('2d');

  // Pre-bake 4 reusable 64x64 soft radial glow sprites ONCE at startup (ZERO per-frame createRadialGradient/shadowBlur!)
  function bakeGlowSprite(stops) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    for (const [off, col] of stops) g.addColorStop(off, col);
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return c;
  }
  const GLOW_SPRITES = {
    cutout: bakeGlowSprite([[0, 'rgba(0,0,0,0.92)'], [0.6, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]),
    warm:   bakeGlowSprite([[0, 'rgba(255,212,126,0.34)'], [0.5, 'rgba(240,168,72,0.14)'], [1, 'rgba(214,140,50,0)']]),
    cyan:   bakeGlowSprite([[0, 'rgba(100,242,255,0.34)'], [0.5, 'rgba(64,196,255,0.14)'], [1, 'rgba(40,140,255,0)']]),
    purple: bakeGlowSprite([[0, 'rgba(205,130,255,0.34)'], [0.5, 'rgba(155,86,240,0.14)'], [1, 'rgba(110,48,200,0)']])
  };
  window._ATM_CUTOUT_SPR = GLOW_SPRITES.cutout;
  window._ATM_AMBER_SPR = GLOW_SPRITES.warm;

  // Weather particle pool (strictly capped <= 60 reusable particles -> zero GC stutter!)
  const MAX_PARTS = 60;
  const parts = Array.from({ length: MAX_PARTS }, () => ({
    x: Math.random(), y: Math.random(),
    vx: 0, vy: 0, sz: 2 + Math.random() * 2,
    phase: Math.random() * 6.28
  }));
  const ripples = [];

  // Optional WebAudio ambience (gentle filtered rain/wind noise)
  let ambAudio = null;
  function ensureAmbAudio() {
    if (ambAudio) return ambAudio;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ac = new AC();
      const len = ac.sampleRate * 2;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource();
      src.buffer = buf; src.loop = true;
      const flt = ac.createBiquadFilter();
      flt.type = 'bandpass'; flt.frequency.value = 620; flt.Q.value = 0.8;
      const gain = ac.createGain();
      gain.gain.value = 0.0001;
      src.connect(flt); flt.connect(gain); gain.connect(ac.destination);
      src.start();
      ambAudio = { ac, flt, gain };
      return ambAudio;
    } catch (_) {
      return null;
    }
  }

  function updateAmbience(weather, dt) {
    const muted = window.GAME_SOUND_ENABLED === false || (window.GAME_SETTINGS.ambienceVolume || 0) <= 0.01;
    const isAudibleWeather = (weather === 'rain' || weather === 'cyber_rain' || weather === 'blizzard' || weather === 'sandstorm' || weather === 'sand_wind');
    if (muted || !isAudibleWeather) {
      if (ambAudio && ambAudio.ac.state === 'running') {
        ambAudio.gain.gain.setTargetAtTime(0.0001, ambAudio.ac.currentTime, 0.25);
      }
      return;
    }
    const a = ensureAmbAudio();
    if (!a) return;
    if (a.ac.state === 'suspended') a.ac.resume().catch(() => {});
    const isRain = (weather === 'rain' || weather === 'cyber_rain');
    a.flt.frequency.setTargetAtTime(isRain ? 1150 : 380, a.ac.currentTime, 0.3);
    const targetGain = Math.min(0.12, (window.GAME_SETTINGS.ambienceVolume || 0.35) * (isRain ? 0.14 : 0.10));
    a.gain.gain.setTargetAtTime(targetGain, a.ac.currentTime, 0.35);
  }

  function update(dt, activeZone) {
    // 1) Advance World Clock
    if (!worldTime.paused && window.GAME_SETTINGS.dayNightEnabled !== false) {
      const spd = (window.GAME_SETTINGS.timeSpeed ?? worldTime.speedMultiplier ?? 1);
      worldTime.minutes += dt * BASE_MINS_PER_SEC * spd;
      if (worldTime.minutes >= 1440) {
        worldTime.minutes -= 1440;
        worldTime.day += 1;
      }
      saveTimer += dt;
      if (saveTimer >= 5.0) { saveTimer = 0; saveTime(); }
    }

    if (!activeZone || activeZone.isCave) {
      updateAmbience('clear', dt);
      return;
    }

    const rk = activeZone.regionKey || activeZone.key || 'MEADOW';
    // 2) Auto-cycle biome weather every ~95 real seconds
    if (window.GAME_SETTINGS.weatherMode === 'auto') {
      weatherChangeTimer += dt;
      if (weatherChangeTimer >= 95) {
        weatherChangeTimer = 0;
        const pool = BIOME_WEATHERS[rk] || BIOME_WEATHERS.MEADOW;
        const curIdx = pool.indexOf(biomeWeather[rk] || pool[0]);
        biomeWeather[rk] = pool[(curIdx + 1) % pool.length];
      }
    }

    const wId = getActiveWeather(rk);
    updateAmbience(wId, dt);

    // 3) Advance weather particles (strictly <= 60 on screen)
    const qMap = { off: 0, low: 20, medium: 40, high: 60 };
    const count = qMap[window.GAME_SETTINGS.weatherQuality] ?? 40;
    for (let i = 0; i < count; i++) {
      const p = parts[i];
      if (wId === 'rain' || wId === 'cyber_rain') {
        p.x -= dt * 0.22; p.y += dt * 1.15;
        if (p.y > 1.02) {
          p.y = -0.04; p.x = Math.random() * 1.2;
          if (ripples.length < 22 && Math.random() < 0.25) {
            ripples.push({ x: Math.random(), y: 0.15 + Math.random() * 0.8, life: 0.45 });
          }
        }
      } else if (wId === 'snow' || wId === 'blizzard') {
        const wind = wId === 'blizzard' ? 0.42 : 0.08;
        p.x -= dt * (wind + Math.sin(p.phase + worldTime.minutes) * 0.03);
        p.y += dt * (wId === 'blizzard' ? 0.42 : 0.16);
      } else if (wId === 'sand_wind' || wId === 'sandstorm') {
        p.x += dt * (wId === 'sandstorm' ? 0.65 : 0.28);
        p.y += dt * 0.06;
      } else if (wId === 'ash' || wId === 'steam' || wId === 'cinder_rain') {
        p.x += Math.sin(p.phase + worldTime.minutes * 0.6) * dt * 0.04;
        p.y += dt * (wId === 'cinder_rain' ? 0.22 : -0.14);
      } else if (wId === 'fireflies') {
        p.x += Math.cos(p.phase + worldTime.minutes * 0.5) * dt * 0.025;
        p.y += Math.sin(p.phase * 1.3 + worldTime.minutes * 0.5) * dt * 0.02;
      }
      if (p.x < -0.05) p.x += 1.1;
      if (p.x > 1.05) p.x -= 1.1;
      if (p.y < -0.05) p.y += 1.1;
      if (p.y > 1.05) p.y -= 1.1;
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].life -= dt;
      if (ripples[i].life <= 0) ripples.splice(i, 1);
    }
  }

  /**
   * Render Offscreen 0.5x Night Lighting Layer + Additive Warm Glow + Dynamic Biome Weather!
   */
  function render(ctx, canvas, zone, hero, cam, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || zone.isCave) return; // Caves use their own subterranean lantern vignette!
    const W = canvas.width, H = canvas.height;
    const rk = zone.regionKey || zone.key || 'MEADOW';
    const sky = sampleSkyTint();

    const toScreen = (gx, gy, elevOverride = null) => {
      const w = gridToWorld(gx, gy);
      const tElev = elevOverride != null ? elevOverride : (window.WORLD_EXT ? window.WORLD_EXT.getElev(zone, Math.round(gx), Math.round(gy)) : 0);
      const wy = getGroundScreenY(gx, gy, LAND_ELEV, tElev);
      return {
        sx: W / 2 + (w.wx - cam.x) * cam.zoom,
        sy: H / 2 + (wy - cam.y) * cam.zoom
      };
    };

    // -----------------------------------------------------------------------
    // 1) NIGHT / DAWN / SUNSET LIGHTING LAYER (0.5x offscreen canvas -> 60 FPS)
    // -----------------------------------------------------------------------
    if (window.V24_SYSTEMS && window.V24_SYSTEMS.renderSkyOverlay) window.V24_SYSTEMS.renderSkyOverlay(ctx, canvas);
    if (sky.a > 0.015) {
      const lw = Math.max(1, Math.round(W * 0.5));
      const lh = Math.max(1, Math.round(H * 0.5));
      if (lightCanvas.width !== lw || lightCanvas.height !== lh) {
        lightCanvas.width = lw;
        lightCanvas.height = lh;
      }

      lightCtx.globalCompositeOperation = 'source-over';
      lightCtx.clearRect(0, 0, lw, lh);
      lightCtx.fillStyle = `rgba(${sky.r}, ${sky.g}, ${sky.b}, ${sky.a.toFixed(3)})`;
      lightCtx.fillRect(0, 0, lw, lh);

      // Collect active light sources on screen when dusk/night falls
      const lights = [];
      if (sky.night > 0.12) {
        const hs = toScreen(hero.gx, hero.gy, hero.smoothElev || 0);
        // Hero automatic night lantern (expanded +55% when Torch is crafted!)
        const torchMul = (window.GAME_HAS_TORCH ? 1.55 : 1.0);
        lights.push({ sx: hs.sx, sy: hs.sy - 18 * cam.zoom, r: 105 * torchMul * cam.zoom, col: window.GAME_HAS_TORCH ? 'rgba(255, 195, 95, 0.32)' : 'rgba(255, 215, 130, 0.24)' });

        // World Portal glow
        if (zone.portal) {
          const ps = toScreen(zone.portal.gx, zone.portal.gy);
          if (ps.sx > -120 && ps.sx < W + 120 && ps.sy > -120 && ps.sy < H + 120) {
            lights.push({ sx: ps.sx, sy: ps.sy - 30 * cam.zoom, r: 95 * cam.zoom, col: 'rgba(94, 242, 255, 0.26)' });
          }
        }

        // Enterable doorways & caves
        if (zone.enterables) {
          for (const e of zone.enterables) {
            if (e.poiType === 'portal') continue;
            const es = toScreen(e.gx, e.gy);
            if (es.sx < -140 || es.sx > W + 140 || es.sy < -140 || es.sy > H + 140) continue;
            const col = e.poiType === 'cave' ? 'rgba(110, 235, 255, 0.22)' :
                        e.poiType === 'forge' ? 'rgba(255, 130, 60, 0.28)' : 'rgba(255, 218, 125, 0.24)';
            lights.push({ sx: es.sx, sy: es.sy - 18 * cam.zoom, r: (e.poiType === 'landmark' ? 140 : 88) * cam.zoom, col });
          }
        }

        // Punch soft radial light cutouts using pre-baked startup GLOW_SPRITES.cutout (fast!)
        lightCtx.globalCompositeOperation = 'destination-out';
        lightCtx.globalAlpha = Math.min(1, sky.night + 0.15);
        const cutSpr = GLOW_SPRITES.cutout;
        for (const l of lights) {
          const lx = l.sx * 0.5, ly = l.sy * 0.5, lr = Math.max(18, l.r * 0.5);
          lightCtx.drawImage(cutSpr, lx - lr, ly - lr, lr * 2, lr * 2);
        }
        lightCtx.globalAlpha = 1;
      }

      // Composite lighting layer onto main viewport
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(lightCanvas, 0, 0, W, H);

      // Soft warm amber bloom around doorways & lanterns at night (pre-baked sprite, zero shadowBlur!)
      if (sky.night > 0.18 && lights.length) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(0.68, sky.night * 0.8);
        const ambSpr = GLOW_SPRITES.warm;
        for (const l of lights) {
          const br = l.r * 0.68;
          ctx.drawImage(ambSpr, l.sx - br, l.sy - br, br * 2, br * 2);
        }
      }
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 2) DYNAMIC BIOME WEATHER LAYER
    // -----------------------------------------------------------------------
    const q = window.GAME_SETTINGS.weatherQuality;
    if (q === 'off') return;
    const wId = getActiveWeather(rk);
    if (wId === 'clear') return;

    const qMap = { low: 20, medium: 40, high: 60 };
    const count = qMap[q] ?? 40;

    ctx.save();
    if (wId === 'clouds') {
      // Feathered radial-gradient cloud shadows (zero sharp oval edges!)
      if (!window._atmSoftCloudTex) {
        window._atmSoftCloudTex = bakeGlowSprite([
          [0.0, 'rgba(14, 24, 48, 0.11)'],
          [0.35, 'rgba(14, 24, 48, 0.065)'],
          [0.68, 'rgba(14, 24, 48, 0.022)'],
          [1.0, 'rgba(14, 24, 48, 0.0)']
        ]);
      }
      for (let i = 0; i < 4; i++) {
        const rw = 420 + i * 55;
        const rh = 210 + i * 24;
        const cx = ((now * 0.014 * (0.7 + i * 0.14) + i * 380) % (W + rw * 2)) - rw;
        const cy = ((i * 215 + 95) % Math.max(240, H)) - rh * 0.3;
        ctx.drawImage(window._atmSoftCloudTex, cx - rw * 0.5, cy - rh * 0.5, rw, rh);
      }
    } else if (wId === 'mist' || wId === 'neon_fog' || wId === 'steam') {
      // Smooth atmospheric horizon haze + drifting micro-motes (no hard white ovals!)
      const rgb = wId === 'neon_fog' ? '94, 215, 255' :
                  wId === 'steam'    ? '235, 205, 185' : '218, 236, 255';
      const gKey = `${wId}_${H}`;
      const gCache = render._mistGrads || (render._mistGrads = Object.create(null));
      let pair = gCache[gKey];
      if (!pair) {
        const bg = ctx.createLinearGradient(0, H * 0.52, 0, H);
        bg.addColorStop(0.0, `rgba(${rgb}, 0.0)`);
        bg.addColorStop(0.65, `rgba(${rgb}, 0.055)`);
        bg.addColorStop(1.0, `rgba(${rgb}, 0.115)`);
        const tg = ctx.createLinearGradient(0, 0, 0, H * 0.28);
        tg.addColorStop(0.0, `rgba(${rgb}, 0.065)`);
        tg.addColorStop(1.0, `rgba(${rgb}, 0.0)`);
        pair = gCache[gKey] = { bg, tg };
      }
      ctx.fillStyle = pair.bg;
      ctx.fillRect(0, H * 0.52, W, H * 0.48);
      ctx.fillStyle = pair.tg;
      ctx.fillRect(0, 0, W, H * 0.28);

      // Gentle floating mist motes
      const moteCount = Math.min(count, 28);
      for (let i = 0; i < moteCount; i++) {
        const p = parts[i];
        const mx = ((p.x * W + now * 0.012 * (0.4 + p.sp * 0.3)) % (W + 40)) - 20;
        const my = (p.y * H + Math.sin(now * 0.0012 + p.ph) * 14 + H) % H;
        const a = 0.09 + 0.08 * Math.sin(now * 0.002 + p.ph);
        const r = 1.6 + (p.sz % 2.2);
        ctx.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (wId === 'rain' || wId === 'cyber_rain') {
      ctx.lineWidth = 1.2;
      for (let i = 0; i < count; i++) {
        const p = parts[i];
        ctx.strokeStyle = wId === 'cyber_rain'
          ? (i % 3 === 0 ? 'rgba(255, 94, 226, 0.42)' : 'rgba(94, 242, 255, 0.44)')
          : 'rgba(195, 228, 255, 0.42)';
        const sx = p.x * W, sy = p.y * H;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 5, sy + 16); ctx.stroke();
      }
      ctx.strokeStyle = wId === 'cyber_rain' ? 'rgba(94, 242, 255, 0.35)' : 'rgba(210, 238, 255, 0.35)';
      for (const rp of ripples) {
        const r = (0.45 - rp.life) * 20;
        ctx.beginPath(); ctx.ellipse(rp.x * W, rp.y * H, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (wId === 'snow' || wId === 'blizzard') {
      if (wId === 'blizzard') {
        ctx.fillStyle = 'rgba(210, 238, 255, 0.12)';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = 'rgba(245, 252, 255, 0.85)';
      for (let i = 0; i < count; i++) {
        const p = parts[i];
        ctx.fillRect(Math.round(p.x * W), Math.round(p.y * H), Math.round(p.sz), Math.round(p.sz));
      }
    } else if (wId === 'sand_wind' || wId === 'sandstorm') {
      if (wId === 'sandstorm') {
        ctx.fillStyle = 'rgba(224, 172, 92, 0.16)';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = 'rgba(245, 212, 138, 0.58)';
      for (let i = 0; i < count; i++) {
        const p = parts[i];
        ctx.fillRect(Math.round(p.x * W), Math.round(p.y * H), wId === 'sandstorm' ? 9 : 4, 2);
      }
    } else if (wId === 'ash' || wId === 'cinder_rain') {
      for (let i = 0; i < count; i++) {
        const p = parts[i];
        ctx.fillStyle = (i % 3 === 0) ? 'rgba(255, 145, 58, 0.78)' : 'rgba(215, 200, 195, 0.48)';
        ctx.fillRect(Math.round(p.x * W), Math.round(p.y * H), 3, 3);
      }
    } else if (wId === 'fireflies') {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < Math.min(48, count); i++) {
        const p = parts[i];
        const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.004 + p.phase));
        ctx.fillStyle = `rgba(210, 255, 120, ${glow.toFixed(2)})`;
        ctx.fillRect(Math.round(p.x * W), Math.round(p.y * H), 3, 3);
      }
    }
    ctx.restore();
  }

  window.ATMOSPHERE = {
    worldTime,
    GLOW_SPRITES,
    BIOME_WEATHERS,
    WEATHER_LABELS,
    WEATHER_LABELS_EN,
    getWeatherLabel,
    update,
    render,
    saveTime,
    getTimeString,
    getPhaseName,
    getNightStrength,
    getActiveWeather,
    setWeather,
    setTime(hours, mins = 0) {
      worldTime.minutes = (((hours * 60 + mins) % 1440) + 1440) % 1440;
      saveTime();
    },
    setPaused(paused) { worldTime.paused = !!paused; },
    setSpeed(mul) {
      worldTime.speedMultiplier = mul;
      window.GAME_SETTINGS.timeSpeed = mul;
    }
  };
})();

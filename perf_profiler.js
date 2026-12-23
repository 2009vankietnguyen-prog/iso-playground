(() => {
  'use strict';

  const toggles = {
    fog: false,        // v31: heavy drifting cloud mist OFF by default (minimap fog still ON!)
    scatter: false,    // v31: tiny 2px procedural grass/pebble scatter removed
    doors: true,       // v31: nearest active door only (1 draw max)
    lamps: true,       // v31: night/cave only, single batched 'lighter' pass
    shadows: false,    // v31: prop ellipse shadows removed (Hero/NPC/Mob shadows kept)
    occlusion: true,
    atmo: true,
    worldFx: true,
    radar: true,
    noCssBlur: true,   // v31: global backdrop-filter:none enforced in HTML
    resScale: 1.0
  };

  const keys = [
    'update', 'ground', 'border', 'doors',
    'propsPrep', 'propsDraw', 'glow', 'worldFx',
    'fog', 'atmo', 'radar', 'ui'
  ];

  const accum = Object.create(null);
  const avg = Object.create(null);
  const tStart = Object.create(null);
  for (const k of keys) { accum[k] = 0; avg[k] = 0; tStart[k] = 0; }

  let frames = 0;
  let totalJsAccum = 0, totalJsAvg = 0;
  let rafDeltaAccum = 0, rafDeltaAvg = 16.6, lastRafMs = 0;
  let drawCount = 0;
  let panelEl = null, bodyEl = null, btnEl = null;
  let enabled = false;
  let gpuInfo = null;
  let cssBlurReport = null;

  function detectGpu() {
    if (gpuInfo !== null) return gpuInfo;
    try {
      const c = document.createElement('canvas');
      c.width = 1; c.height = 1;
      const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) { gpuInfo = 'NO WEBGL'; return gpuInfo; }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const raw = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      gpuInfo = raw.replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 72);
    } catch (_) {
      gpuInfo = 'Unknown';
    }
    return gpuInfo;
  }

  function scanCssBlurs() {
    if (cssBlurReport !== null) return cssBlurReport;
    const found = [];
    try {
      for (const sheet of document.styleSheets) {
        const name = sheet.href ? sheet.href.split('/').pop().split('?')[0] : 'inline';
        let rules;
        try { rules = sheet.cssRules; } catch (_) { continue; }
        let blurs = 0, filters = 0;
        for (const r of rules) {
          const css = r.cssText || '';
          if (css.includes('backdrop-filter') && !css.includes('none')) blurs++;
          if (/[^-]filter\s*:\s*(?!none)/i.test(css)) filters++;
        }
        if (blurs || filters) found.push(`${name}(b:${blurs},f:${filters})`);
      }
    } catch (_) {}
    cssBlurReport = found.length ? found.join(', ') : 'None';
    return cssBlurReport;
  }

  function applyNoCssBlur(on) {
    toggles.noCssBlur = !!on;
    let st = document.getElementById('perf-no-blur-style');
    if (on) {
      if (!st) {
        st = document.createElement('style');
        st.id = 'perf-no-blur-style';
        st.textContent = '*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;}';
        document.head.appendChild(st);
      }
    } else if (st) {
      st.remove();
    }
  }

  function markStart(k) {
    if (!enabled) return;
    tStart[k] = performance.now();
  }

  function markEnd(k) {
    if (!enabled) return;
    accum[k] += (performance.now() - tStart[k]);
  }

  function endFrame(now, totalJsMs, dCount) {
    if (lastRafMs > 0) rafDeltaAccum += (now - lastRafMs);
    lastRafMs = now;
    if (!enabled) return;
    totalJsAccum += totalJsMs;
    drawCount = dCount || 0;
    frames++;
    if (frames >= 16) {
      for (const k of keys) {
        avg[k] = accum[k] / frames;
        accum[k] = 0;
      }
      totalJsAvg = totalJsAccum / frames;
      rafDeltaAvg = rafDeltaAccum / frames;
      totalJsAccum = 0;
      rafDeltaAccum = 0;
      frames = 0;
      renderPanel();
    }
  }

  function ensureUi() {
    if (panelEl) return;
    btnEl = document.createElement('button');
    btnEl.id = 'perf-toggle-btn';
    btnEl.type = 'button';
    btnEl.textContent = '⚡ F9';
    btnEl.title = 'Mở bộ đo FPS từng hệ thống [F9]';
    btnEl.style.cssText = [
      'position:fixed;top:248px;right:16px;z-index:9650;',
      'background:rgba(16,13,28,0.88);border:1px solid #d6a25e;color:#ffe49c;',
      'font:800 10px Consolas,monospace;padding:3px 7px;border-radius:6px;cursor:pointer;'
    ].join('');
    btnEl.onclick = (e) => { e.stopPropagation(); toggle(); };
    document.body.appendChild(btnEl);

    panelEl = document.createElement('div');
    panelEl.id = 'perf-profiler-panel';
    panelEl.style.cssText = [
      'position:fixed;top:276px;right:16px;width:278px;z-index:9650;display:none;',
      'background:rgba(12,10,22,0.95);border:1.5px solid #d6a25e;border-radius:9px;',
      'padding:9px 10px;color:#f5ebd4;font:700 10.5px/1.38 Consolas,monospace;',
      'box-shadow:0 8px 26px rgba(0,0,0,0.75);'
    ].join('');
    panelEl.addEventListener('mousedown', (e) => e.stopPropagation());
    panelEl.addEventListener('click', (e) => e.stopPropagation());
    panelEl.addEventListener('wheel', (e) => e.stopPropagation());

    panelEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(214,162,94,0.35);padding-bottom:4px;margin-bottom:5px;">
        <span style="color:#ffe49c;font-weight:900;">⚡ FPS PROFILER [F9]</span>
        <div style="display:flex;gap:4px;">
          <button id="pp-copy" style="background:#2d2445;border:1px solid #7d6aa8;color:#d6f5ff;font:700 9.5px Consolas;padding:1px 5px;border-radius:4px;cursor:pointer;">Copy</button>
          <button id="pp-close" style="background:#3a1d28;border:1px solid #ff6b81;color:#ffd0d8;font:700 9.5px Consolas;padding:1px 5px;border-radius:4px;cursor:pointer;">✕</button>
        </div>
      </div>
      <div id="pp-body"></div>
      <div id="pp-toggles" style="margin-top:6px;padding-top:5px;border-top:1px solid rgba(255,255,255,0.12);display:grid;grid-template-columns:1fr 1fr;gap:3px;"></div>
    `;
    document.body.appendChild(panelEl);
    bodyEl = panelEl.querySelector('#pp-body');
    panelEl.querySelector('#pp-close').onclick = () => setEnabled(false);
    panelEl.querySelector('#pp-copy').onclick = () => {
      const txt = buildReportText();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(() => {});
      }
      const b = panelEl.querySelector('#pp-copy');
      b.textContent = 'OK!';
      setTimeout(() => { b.textContent = 'Copy'; }, 1000);
    };
    renderToggles();
  }

  function renderToggles() {
    if (!panelEl) return;
    const host = panelEl.querySelector('#pp-toggles');
    const items = [
      ['fog', 'CloudFog'], ['doors', 'DoorCue'],
      ['lamps', 'NightLamp'], ['shadows', 'PropShad'],
      ['occlusion', 'Occlusion'], ['atmo', 'Atmo'],
      ['worldFx', 'WorldFX'], ['radar', 'Radar'],
      ['noCssBlur', 'KillBlur']
    ];
    host.innerHTML = items.map(([k, lbl]) => {
      const isOff = (k === 'noCssBlur');
      const bg = isOff
        ? (toggles[k] ? '#4a2e16' : '#1b172b')
        : (toggles[k] ? '#1c3b2e' : '#3a1c24');
      const bc = isOff
        ? (toggles[k] ? '#ffd166' : '#524970')
        : (toggles[k] ? '#58e89e' : '#ff6b81');
      return `<button data-pp-t="${k}" style="background:${bg};border:1px solid ${bc};color:#f5ebd4;font:700 9.5px Consolas;padding:2px 4px;border-radius:4px;cursor:pointer;">${lbl}: ${toggles[k] ? 'ON' : 'OFF'}</button>`;
    }).join('') + `
      <button data-pp-res="1" style="grid-column:span 2;background:#1a2b42;border:1px solid #5ef2ff;color:#b8f8ff;font:700 9.5px Consolas;padding:3px 4px;border-radius:4px;cursor:pointer;">Res Scale: ${toggles.resScale}× (1× / 0.75× / 0.65×)</button>
    `;
    host.querySelectorAll('[data-pp-t]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.ppT;
        if (k === 'noCssBlur') applyNoCssBlur(!toggles.noCssBlur);
        else toggles[k] = !toggles[k];
        if (k === 'fog' && window.GAME_SETTINGS) window.GAME_SETTINGS.worldFog = toggles.fog;
        renderToggles();
      };
    });
    const rBtn = host.querySelector('[data-pp-res]');
    if (rBtn) {
      rBtn.onclick = () => {
        const next = toggles.resScale === 1.0 ? 0.75 : (toggles.resScale === 0.75 ? 0.65 : 1.0);
        toggles.resScale = next;
        if (window.__PERF_SET_RES_SCALE) window.__PERF_SET_RES_SCALE(next);
        renderToggles();
      };
    }
  }

  function buildReportText() {
    const cv = document.getElementById('game');
    const fps = rafDeltaAvg > 0 ? Math.round(1000 / rafDeltaAvg) : 0;
    const waitMs = Math.max(0, rafDeltaAvg - totalJsAvg);
    const lines = [
      `ISO v31 PERF REPORT`,
      `GPU: ${detectGpu()}`,
      `Canvas: ${cv ? cv.width + 'x' + cv.height : '?'} | DPR: ${window.devicePixelRatio || 1} | Res: ${toggles.resScale}x | Draws: ${drawCount}`,
      `FPS: ${fps} | rAF: ${rafDeltaAvg.toFixed(1)}ms | JS: ${totalJsAvg.toFixed(2)}ms | GPU/Wait: ${waitMs.toFixed(1)}ms`,
      `CSS: ${scanCssBlurs()}`
    ];
    const sorted = keys.slice().sort((a, b) => avg[b] - avg[a]);
    for (const k of sorted) lines.push(`  ${k.padEnd(10)}: ${avg[k].toFixed(2)} ms`);
    return lines.join('\n');
  }

  function renderPanel() {
    if (!enabled || !bodyEl) return;
    const cv = document.getElementById('game');
    const fps = rafDeltaAvg > 0 ? Math.round(1000 / rafDeltaAvg) : 0;
    const waitMs = Math.max(0, rafDeltaAvg - totalJsAvg);
    const gpu = detectGpu();
    const isSw = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
    const gpuCol = isSw ? '#ff5964' : '#7cf7a8';

    const rows = keys.slice().sort((a, b) => avg[b] - avg[a]).map((k) => {
      const v = avg[k];
      const col = v >= 4 ? '#ff5964' : (v >= 1.5 ? '#ffd166' : '#a9d0f5');
      return `<div style="display:flex;justify-content:space-between;"><span>${k}</span><span style="color:${col}">${v.toFixed(2)} ms</span></div>`;
    }).join('');

    bodyEl.innerHTML = `
      <div style="color:${gpuCol};font-size:9.5px;margin-bottom:3px;word-break:break-all;">${isSw ? '⚠️ SW-GPU: ' : 'GPU: '}${gpu}</div>
      <div style="color:#b8d0eb;font-size:9.5px;margin-bottom:3px;">${cv ? cv.width + '×' + cv.height : '?'} • DPR ${window.devicePixelRatio || 1} • Items ${drawCount}</div>
      <div style="display:flex;justify-content:space-between;color:#ffe49c;border-bottom:1px solid rgba(255,255,255,0.1);padding-bottom:2px;margin-bottom:3px;">
        <span>FPS ${fps} (${rafDeltaAvg.toFixed(1)}ms)</span>
        <span>JS ${totalJsAvg.toFixed(1)} | Wait ${waitMs.toFixed(1)}</span>
      </div>
      ${rows}
      <div style="color:#9ea8c9;font-size:9px;margin-top:3px;word-break:break-all;">CSS: ${scanCssBlurs()}</div>
    `;
  }

  function setEnabled(flag) {
    ensureUi();
    enabled = !!flag;
    panelEl.style.display = enabled ? 'block' : 'none';
    if (enabled) renderPanel();
  }

  function toggle() { setEnabled(!enabled); }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'F9') {
      e.preventDefault();
      toggle();
    }
  });

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', ensureUi);
  } else {
    ensureUi();
  }

  window.PERF_PROFILER = {
    toggles,
    get enabled() { return enabled; },
    markStart,
    markEnd,
    endFrame,
    toggle,
    setEnabled,
    buildReportText
  };
})();

(() => {
  'use strict';

  // Shared runtime settings (ready to bind directly into Settings modal!)
  window.GAME_SETTINGS = Object.assign({
    occlusionFade: true,
    occlusionFadeAlpha: 0.36
  }, window.GAME_SETTINGS || {});

  const MIN_ALPHA = 0.25;
  const MASK_SIZE = 32;

  /**
   * Build a tiny 32x32 opaque-pixel mask ONCE per large sprite for O(1) alpha hit-testing
   * (zero runtime getImageData stalls, 60 FPS even with 820px Mega Landmarks!).
   */
  function getAlphaMask(spr) {
    if (!spr || !spr.width || !spr.height) return null;
    if (spr._occMask !== undefined) return spr._occMask;
    try {
      const c = document.createElement('canvas');
      c.width = MASK_SIZE;
      c.height = MASK_SIZE;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.imageSmoothingEnabled = false;
      g.drawImage(spr, 0, 0, MASK_SIZE, MASK_SIZE);
      const data = g.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
      const mask = new Uint8Array(MASK_SIZE * MASK_SIZE);
      for (let i = 0; i < MASK_SIZE * MASK_SIZE; i++) {
        mask[i] = data[i * 4 + 3] > 30 ? 1 : 0;
      }
      spr._occMask = mask;
      return mask;
    } catch (_) {
      spr._occMask = null;
      return null;
    }
  }

  /**
   * Filter eligible occluders:
   * - Includes: trees, secondary buildings, Mega Landmarks, portals, caves, towers, arches, cliffs.
   * - Excludes: felled stumps and low ground clutter shorter than Hero's head (~46px).
   */
  function isEligibleOccluder(p, drawSpr, sc) {
    if (!p || !drawSpr || p.chopped) return false;
    const h = drawSpr.height * sc;
    return h >= 46;
  }

  /**
   * Check whether `p` is visually covering Hero in world/screen-projected space (post-elevation):
   * - For Mega Landmarks: requires BOTH:
   *   (a) Hero is strictly inside the landmark's rear occlusion zone (NEVER on the front stone terrace or doorway!)
   *   (b) Hero's screen body overlaps the upper masonry/roof opaque pixels (ignoring bottom base v > spriteBodyMaxV)
   * - For normal props/trees/secondary buildings:
   *   1) Object foot is strictly in front of Hero: footDepth > heroFootDepth + 2
   *   2) Drawn sprite bbox overlaps Hero's padded body box
   *   3) Large sprites (>160px) verify opaque pixel overlap via cached 32x32 alpha mask
   */
  function isOccludingHero(p, footDepth, heroFootDepth, drawWx, groundY, drawSpr, sc, heroBox, hero, regionKey) {
    if (!isEligibleOccluder(p, drawSpr, sc)) return false;

    let maxV = 1.0;
    if (p.isMegaLandmark && window.LANDMARK_FOOTPRINTS && hero) {
      // Condition (a): Hero MUST be genuinely behind the landmark's base midline / rear wall (NEVER on front terrace or doorway!)
      const behindFn = window.LANDMARK_FOOTPRINTS.isHeroBehindForSort || window.LANDMARK_FOOTPRINTS.isHeroBehindLandmark;
      if (!behindFn(p, hero, regionKey)) {
        return false;
      }
      const spec = window.LANDMARK_FOOTPRINTS.getSpec(p, regionKey);
      if (spec && spec.spriteBodyMaxV) maxV = spec.spriteBodyMaxV;
    } else if (!p.organic && hero && window.BUILDINGS_GEOMETRY && window.BUILDINGS_GEOMETRY.isHeroBehindBuilding) {
      const behindBldg = window.BUILDINGS_GEOMETRY.isHeroBehindBuilding(p, hero);
      if (behindBldg === false) return false; // NEVER fade building when Hero is in front of SW/SE walls or on DOOR!
      if (behindBldg === null && footDepth <= heroFootDepth + 2) return false;
      if (behindBldg === true) maxV = 0.88;
    } else {
      if (footDepth <= heroFootDepth + 2) return false;
    }

    const bDraw = (!p.organic && !p.isMegaLandmark && window.BUILDINGS_GEOMETRY && window.BUILDINGS_GEOMETRY.computeBuildingDrawPos)
      ? window.BUILDINGS_GEOMETRY.computeBuildingDrawPos(p, drawSpr, drawWx, groundY)
      : null;

    const w = bDraw ? bDraw.drawW : (drawSpr.width * sc);
    const h = bDraw ? bDraw.drawH : (drawSpr.height * sc);
    const ox = p.ox * sc;
    const oy = p.oy * sc;

    const left = bDraw ? bDraw.drawX : (drawWx - (p.flipX ? (w - ox) : ox));
    const right = left + w;
    const top = bDraw ? bDraw.drawY : (groundY - oy);
    const bottom = top + h * maxV;

    // Fast AABB rejection (using body/roof height, excluding ground base skirt)
    if (right < heroBox.left || left > heroBox.right || bottom < heroBox.top || top > heroBox.bottom) {
      return false;
    }

    // Condition (b): For large structures / Mega Landmarks, verify opaque pixel overlap on upper body/roof
    if (w > 160 || h > 160) {
      const mask = getAlphaMask(drawSpr);
      if (mask) {
        const samplePts = [
          [heroBox.cx, heroBox.cy],         // torso center
          [heroBox.cx, heroBox.top + 10],   // head
          [heroBox.cx - 8, heroBox.cy],     // left shoulder
          [heroBox.cx + 8, heroBox.cy]      // right shoulder
        ];
        for (let i = 0; i < samplePts.length; i++) {
          const sx = samplePts[i][0], sy = samplePts[i][1];
          let u = (sx - left) / w;
          const v = (sy - top) / h;
          if (u < 0 || u >= 1 || v < 0 || v >= maxV) continue;
          if (p.flipX) u = 1 - u;
          const mx = Math.min(MASK_SIZE - 1, Math.max(0, (u * MASK_SIZE) | 0));
          const my = Math.min(MASK_SIZE - 1, Math.max(0, (v * MASK_SIZE) | 0));
          if (mask[my * MASK_SIZE + mx] === 1) return true;
        }
        return false;
      }
    }

    return true;
  }

  /**
   * Smoothly lerp p.curAlpha between 1.0 and settings.occlusionFadeAlpha (clamped >= 0.25).
   */
  function updatePropAlpha(p, occluded, dt) {
    if (p.curAlpha == null) p.curAlpha = 1.0;
    const enabled = window.GAME_SETTINGS && window.GAME_SETTINGS.occlusionFade !== false;
    const cfgAlpha = window.GAME_SETTINGS && typeof window.GAME_SETTINGS.occlusionFadeAlpha === 'number'
      ? window.GAME_SETTINGS.occlusionFadeAlpha
      : 0.36;
    const target = (enabled && occluded) ? Math.max(MIN_ALPHA, Math.min(0.95, cfgAlpha)) : 1.0;
    const speed = occluded ? 12 : 9;
    p.curAlpha += (target - p.curAlpha) * Math.min(1, dt * speed);
    if (Math.abs(p.curAlpha - target) < 0.008) p.curAlpha = target;
    return p.curAlpha;
  }

  /**
   * Draw a subtle translucent hero beacon + ghost silhouette on top of faded occluders
   * so the player never loses track of Hero behind dense forest canopies or castle walls.
   */
  function drawHeroOccludedOverlay(ctx, hero, hWx, hGroundY, heroSpr, isCustomHero, now) {
    if (!heroSpr) return;
    const pulse = 0.24 + 0.08 * Math.sin(now * 0.006);

    ctx.save();
    // Subtle glowing foot ring under Hero
    ctx.strokeStyle = `rgba(140, 245, 255, ${(pulse + 0.16).toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(hWx, hGroundY + 1, 10, 5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Soft translucent ghost silhouette of Hero (~0.28 alpha)
    ctx.globalAlpha = 0.28;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(hWx), Math.round(hGroundY));
    if (hero.facingLeft) ctx.scale(-1, 1);
    if (isCustomHero) {
      ctx.drawImage(heroSpr, -Math.round(heroSpr.width / 2), -heroSpr.height);
    } else {
      ctx.drawImage(heroSpr, -10, -25);
    }
    ctx.restore();
  }

  window.OCCLUSION_FADE = {
    MIN_ALPHA,
    isEligibleOccluder,
    isOccludingHero,
    updatePropAlpha,
    drawHeroOccludedOverlay
  };
})();

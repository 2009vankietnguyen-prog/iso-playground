(() => {
  'use strict';

  /**
   * HERO 15-SKILL CHOREOGRAPHED COMBAT & MANA ENGINE v17 (hero_skills_system.js — window.HERO_SKILLS)
   * - Every single one of the 15 skills is a multi-stage (3-beat) cinematic action sequence:
   *   Buildup/Cast -> Dynamic Escalation Chain -> Explosive Finisher!
   * - Zero-lag 60+ FPS architecture:
   *   * Pre-baked 128x128 radial glow sprite cache (ZERO per-frame createRadialGradient / createLinearGradient)
   *   * ZERO ctx.shadowBlur or ctx.filter anywhere in renderWorld
   *   * Lightweight timeline sequencer (`state.sequences`) + strict bounded VFX object caps
   * - Full unified damage wiring: Wild Monsters (ADVENTURE_WORLD), 6 2-Form Bosses (BOSS_SYSTEM),
   *   and Immortal Training Dummies + Live DPS Meter (TRAINING_DUMMY).
   */

  const STORAGE_KEY = 'iso_hero_skills_v1';
  const SLOT_KEYS_DEFAULT = ['Z', 'X', 'C', 'V', 'R'];
  const SLOT_ACTIONS = ['skill1', 'skill2', 'skill3', 'skill4', 'skill5'];

  const SKILLS = [
    {
      id: 'gale_crescent',
      iconKey: 'skill_gale_crescent',
      vi: 'Phong Trảm Tam Nguyệt',
      en: 'Gale Crescent',
      tagVi: 'CHUỖI 3 NHỊP • ĐỘT KÍCH',
      tagEn: '3-STAGE DASH / WIND CHAIN',
      element: 'wind',
      color: '#5cd6c8',
      cd: 4.0,
      mana: 18,
      unlockLv: 1,
      unlockVi: 'Mở sẵn từ đầu',
      unlockEn: 'Starter Skill',
      dmgTextVi: '3 Trăng Khuyết → Bão Xoáy → Đại Nguyệt Trảm',
      dmgTextEn: '3 Crescents → Gale Vortex → Mega Moon Slash',
      descVi: 'Chuỗi 3 nhịp: Lướt gió bất tử phóng 3 lưỡi trăng khuyết → Giật bão xoáy chữ X kéo nhẹ mục tiêu → Chém kết liễu 1 Lưỡi Đại Nguyệt khổng lồ xuyên phá cả hàng quái!',
      descEn: '3-beat chain: Invulnerable wind dash firing 3 crescents → X-vortex rip → Giant piercing Moon Crescent finisher!',
      comboVi: 'Đẩy tốc độ giao tranh cực sướng tay, nối mượt vào Lôi Động hoặc Ảnh Kiếm.',
      comboEn: 'Ultra-fluid opener that chains smoothly into Volt Storm or Omnislash.'
    },
    {
      id: 'volt_chain',
      iconKey: 'skill_volt_chain',
      vi: 'Lôi Động Cửu Thiên',
      en: 'Volt Storm Chain',
      tagVi: 'CHUỖI 6 THIÊN LÔI • MẠNG SÉT',
      tagEn: '6-STRIKE THUNDER CHAIN',
      element: 'lightning',
      color: '#52b8ff',
      cd: 6.0,
      mana: 28,
      unlockLv: 3,
      unlockVi: 'Đạt Cấp 3',
      unlockEn: 'Reach Level 3',
      dmgTextVi: '5 Trụ Sét Truy Đuổi → Mạng Sét → Cửu Thiên Phán Quyết',
      dmgTextEn: '5 Chasing Bolts → Web Arc → Mega Sky Pillar',
      descVi: 'Ấn 1 lần kích hoạt Chuỗi Thiên Lôi 3 giai đoạn: Giáng liên tiếp 5 cột sét truy đuổi dệt thành mạng nhện điện giật lan mục tiêu → Hội tụ giáng 1 Cột Sét Siêu Khổng Lồ kèm Điện Trường 3.2s!',
      descEn: 'Single press unleashes a 3-stage Thunder Chain: 5 sequential chasing sky bolts weaving a lightning web across foes → converges into a colossal Judgment Pillar + 3.2s shock field!',
      comboVi: 'Thả vào tâm Hố Đen Kỳ Dị để cả đàn quái dính trọn chuỗi 6 sét liên hoàn!',
      comboEn: 'Drop onto a Black Hole cluster to fry every enemy with all 6 strikes!'
    },
    {
      id: 'black_hole',
      iconKey: 'skill_black_hole',
      vi: 'Hố Đen Kỳ Dị',
      en: 'Gargantua Singularity',
      tagVi: 'HỐ ĐEN + TIA CHUẨN TINH',
      tagEn: 'SINGULARITY + QUASAR JETS',
      element: 'gravity',
      color: '#ff9d42',
      cd: 8.5,
      mana: 36,
      unlockLv: 10,
      unlockVi: 'Đạt Cấp 10 hoặc hạ 2 Boss',
      unlockEn: 'Reach Level 10 or defeat 2 Bosses',
      dmgTextVi: '3 Vết Nứt → Hút & Quét Chuẩn Tinh → Nổ Sụp Đổ Kép',
      dmgTextEn: '3 Rifts → Pull & Quasar Jets → Twin Hawking Collapse',
      descVi: 'Xé toạc không gian mở Hố Đen Gargantua có đĩa bồi tụ & vành Einstein. Xoáy hút mọi kẻ địch, quét 2 Tia Phản Lực Chuẩn Tinh xuyên quỹ đạo rồi bùng nổ Sụp Đổ Hawking 2 tầng!',
      descEn: 'Tear open a Gargantua Black Hole with rotating relativistic quasar jets pulling enemies inward before detonating in a double Hawking collapse!',
      comboVi: 'Kẻ địch gần lõi nhận +40% sát thương sụp đổ — gom quái cực đỉnh cho mọi Ultimate!',
      comboEn: 'Enemies near the core take +40% collapse damage — ultimate combo setup!'
    },
    {
      id: 'phantom_omnislash',
      iconKey: 'skill_phantom_omnislash',
      vi: 'Ảnh Kiếm Liên Hoàn',
      en: 'Phantom Omnislash',
      tagVi: '8 NHÁT TỐC BIẾN • ĐOẠN KHÔNG',
      tagEn: '8-BLINK STAR SLASH / RUPTURE',
      element: 'shadow',
      color: '#ff5e7e',
      cd: 9.5,
      mana: 40,
      unlockLv: 8,
      unlockVi: 'Đạt Cấp 8 hoặc hạ Boss Rừng Ngọc',
      unlockEn: 'Reach Level 8 or defeat Woods Boss',
      descVi: 'Hóa tia chớp đỏ bất tử tốc biến chém liên hoàn 8 nhát nối tia huyết kiếm → Dừng nhịp tụ khí làm tối màn hình → Kích nổ đồng loạt toàn bộ vết cắt kèm 1 nhát Đoạn Không ngang màn!',
      descEn: 'Become an invulnerable crimson flash for 8 connected blink slashes → dramatic freeze beat → detonate every rift with a screen-wide Horizon Cleave!',
      dmgTextVi: '8 Nhát Tốc Biến → Đồng Loạt Nổ → Đoạn Không Trảm',
      dmgTextEn: '8 Blink Strikes → Rift Detonation → Horizon Cleave',
      comboVi: 'Dồn sát thương đơn mục tiêu & né chiêu Boss cực ngầu như phim anime!',
      comboEn: 'Anime-grade invulnerable burst that shreds Bosses and packs alike!'
    },
    {
      id: 'astral_meteor',
      iconKey: 'skill_astral_meteor',
      vi: 'Thiên Thạch Pha Lê',
      en: 'Astral Meteor Cataclysm',
      tagVi: 'CHIÊU CUỐI • MƯA SAO BĂNG',
      tagEn: 'ULTIMATE / METEOR SHOWER',
      element: 'astral',
      color: '#c88aff',
      cd: 13.5,
      mana: 55,
      unlockLv: 15,
      unlockVi: 'Đạt Cấp 15 hoặc hạ 3 Boss',
      unlockEn: 'Reach Level 15 or defeat 3 Bosses',
      dmgTextVi: 'Đồ Trận → 4 Sao Băng → Đại Thiên Thạch + Hố Cháy',
      dmgTextEn: 'Astral Seal → 4 Meteors → Mega Cataclysm + Crater',
      descVi: 'Khai mở Đồ Trận Tinh Tú 2 tầng xoay ngược làm tối bầu trời → Trút 4 mảnh Sao Băng dọn vòng ngoài → Giáng Đại Thiên Thạch Pha Lê khổng lồ kèm cột ánh sáng và hố dung tinh thiêu đốt 4.5s!',
      descEn: 'Open a twin counter-rotating astral seal → rain 4 crystal meteors → drop a colossal Cataclysm Meteor with a sky pillar and 4.5s burning crater!',
      comboVi: 'Chiêu cuối hủy diệt màn hình — thả ngay sau Hố Đen Kỳ Dị là sạch bóng!',
      comboEn: 'Apocalyptic ultimate — pair with Black Hole for total annihilation!'
    },
    {
      id: 'frost_nova',
      iconKey: 'skill_frost_nova',
      vi: 'Băng Phong Bạo Khởi',
      en: 'Glacial Shatter Chain',
      tagVi: 'ĐÓNG BĂNG → 6 TRỤ BĂNG → VỠ VỤN',
      tagEn: 'FREEZE → 6 SPIKES → SHATTER',
      element: 'frost',
      color: '#7ce8ff',
      cd: 6.5,
      mana: 26,
      unlockLv: 1,
      unlockVi: 'Mở sẵn từ đầu',
      unlockEn: 'Starter Skill',
      dmgTextVi: 'Sóng Đóng Băng → 6 Trụ Băng → Băng Toái (+35% ST)',
      dmgTextEn: 'Frost Wave → 6 Ice Pillars → Shatter (+35% DMG)',
      descVi: 'Chuỗi 3 nhịp: Kích nổ sóng băng đóng băng 3s + 10 mảnh băng → Trồi lên 6 Trụ Băng Gai theo vòng lục giác → Toàn bộ 6 trụ vỡ tung gây sát thương Băng Toái (+35% lên quái đóng băng)!',
      descEn: '3-stage ice chain: Freezing nova + 10 shards → 6 hexagonal Ice Pillars erupt → all pillars simultaneously Shatter for +35% bonus damage against frozen foes!',
      comboVi: 'Vừa cứu nguy khi bị quái vây, vừa tự kích hoạt combo Băng Toái cực thấm!',
      comboEn: 'Self-combos Freeze into Shatter while locking down entire enemy packs!'
    },
    {
      id: 'magma_fissure',
      iconKey: 'skill_magma_fissure',
      vi: 'Địa Liệt Dung Nham',
      en: 'Volcanic Y-Fissure',
      tagVi: '7 CỘT NHAM → TÁCH NHÁNH → PHUN TRÀO',
      tagEn: 'Y-FISSURE → CHAIN ERUPTION',
      element: 'fire',
      color: '#ff6b35',
      cd: 7.5,
      mana: 30,
      unlockLv: 6,
      unlockVi: 'Đạt Cấp 6 hoặc hạ Boss Lò Cao',
      unlockEn: 'Reach Level 6 or defeat Foundry Boss',
      dmgTextVi: 'Rãnh Nham 7 Cột → Tách Chữ Y → Nổ Ngược Hỏa Sơn',
      dmgTextEn: '7-Vent Line → Y-Fork → Reverse Volcano Chain',
      descVi: 'Đập đất xé rãnh dung nham 7 cột dài 11 ô → Tách nhánh chữ Y ở cuối đường bao vây mục tiêu → Toàn bộ rãnh lửa bùng nổ ngược về tâm tạo chuỗi cột lửa thiêu đốt cực mạnh!',
      descEn: 'Shatter an 11-tile magma fissure → split into a Y-fork at the tip → reverse-detonate every magma column in a roaring volcanic chain!',
      comboVi: 'Phủ diện tích cực rộng, đốt máu Boss & chặn đứng đám quái lao vào!',
      comboEn: 'Massive lane denial with double volcanic eruption passes!'
    },
    {
      id: 'solar_chakram',
      iconKey: 'skill_solar_chakram',
      vi: 'Nhật Luân Hồi Toàn',
      en: 'Twin Solar Chakrams',
      tagVi: 'SONG LUÂN → HỢP THỂ → HỒI TOÀN',
      tagEn: 'TWIN ARCS → FUSE → BOOMERANG',
      element: 'solar',
      color: '#ffd166',
      cd: 5.5,
      mana: 24,
      unlockLv: 5,
      unlockVi: 'Đạt Cấp 5 hoặc hạ Boss Kim Tự Tháp',
      unlockEn: 'Reach Level 5 or defeat Pyramid Boss',
      dmgTextVi: '2 Cánh Bướm → Đại Nhật Luân 5 Nhịp → Tách Đôi Bay Về',
      dmgTextEn: 'Twin Arcs → Fused 5-Hit Disc → Split Return',
      descVi: 'Phóng 2 Nhật Luân bay vòng cung cánh bướm trái–phải → Hợp thể thành Đại Nhật Luân xoáy lửa 5 nhịp tại điểm ngắm kèm 6 tia nắng → Tách đôi bay ngược về tay Hero nổ sáng!',
      descEn: 'Hurl twin Solar Chakrams in curved butterfly arcs → fuse into a Giant Solar Disc spinning 5 times with fire flares → split and boomerang back!',
      comboVi: 'Di chuyển ngang khi Song Luân bay về để quét chéo sạch cả bầy quái!',
      comboEn: 'Strafe sideways during return to sweep an even wider arc!'
    },
    {
      id: 'verdant_sanctuary',
      iconKey: 'skill_verdant_sanctuary',
      vi: 'Thánh Vực Trường Sinh',
      en: 'Verdant Lotus Sanctuary',
      tagVi: 'HỒI MÁU + GAI DẪN ĐƯỜNG + NỞ RỘ',
      tagEn: 'HEAL + HOMING THORNS + BLOOM',
      element: 'nature',
      color: '#63e696',
      cd: 11.0,
      mana: 32,
      unlockLv: 2,
      unlockVi: 'Đạt Cấp 2',
      unlockEn: 'Reach Level 2',
      dmgTextVi: 'Hồi HP/MP/STA + 3 Gai Tự Tìm/nhịp + Nổ Phấn Hoa',
      dmgTextEn: 'Burst Heal + 3 Homing Thorns/tick + Blossom Blast',
      descVi: 'Nở Hoa Sen Thánh Vực hồi ngay 15% HP/MP → Duy trì 5 giây vừa hồi liên tục vừa phóng 3 gai dây leo lục bảo tự tìm kẻ địch → Kết thúc bằng vụ nổ Phấn Hoa hồi máu & hất văng quái!',
      descEn: 'Bloom an emerald lotus for an instant heal → 5s sanctuary firing 3 homing thorn darts per tick → finishes with a healing Blossom Burst knockback!',
      comboVi: 'Vừa bất tử trụ Boss vừa rỉa máu tự động cực nhàn!',
      comboEn: 'Sustain through lethal Boss phases while homing vines shred adds!'
    },
    {
      id: 'cyber_railgun',
      iconKey: 'skill_cyber_railgun',
      vi: 'Siêu Pháo Quang Tử',
      en: 'Omega Accelerator Railgun',
      tagVi: '3 VÒNG GIA TỐC → 2 TIA → ĐẠI PHÁO',
      tagEn: '3 ACCEL RINGS → TWIN → OMEGA BEAM',
      element: 'cyber',
      color: '#38f8ff',
      cd: 9.5,
      mana: 42,
      unlockLv: 12,
      unlockVi: 'Đạt Cấp 12 hoặc hạ Boss Đô Thị Neon',
      unlockEn: 'Reach Level 12 or defeat Cyber Boss',
      dmgTextVi: '2 Tia Dẫn Đường → Đại Pháo Omega + Sét Dọc Tuyến',
      dmgTextEn: '2 Pilot Beams → Omega Hyperbeam + Line Arcs',
      descVi: 'Dựng 3 Vòng Gia Tốc Điện Từ dọc đường ngắm → Bắn 2 tia dẫn đường làm tê liệt toàn tuyến 17 ô → Nạp quá tải khai hỏa Đại Pháo Omega khổng lồ kèm sét nổ dọc suốt đường tia!',
      descEn: 'Deploy 3 electromagnetic accelerator rings → fire twin shock pilot beams → overcharge into a colossal Omega Hyperbeam with crackling line bolts!',
      comboVi: 'Đứng xa căn thẳng hàng quái hoặc bắn xuyên tâm Hố Đen cực phê!',
      comboEn: 'Line up whole corridors or fire straight through a Black Hole!'
    },
    {
      id: 'sword_rain',
      iconKey: 'skill_sword_rain',
      vi: 'Vạn Kiếm Quy Tông',
      en: 'Heavenly Sword Rain',
      tagVi: '18 THÁNH KIẾM → CỰ KIẾM KÍCH NỔ',
      tagEn: '18 SWORDS → GIANT SWORD DETONATE',
      element: 'holy',
      color: '#ffe066',
      cd: 8.0,
      mana: 36,
      unlockLv: 6,
      unlockVi: 'Đạt Cấp 6',
      unlockEn: 'Reach Level 6',
      dmgTextVi: '18 Kiếm Vàng Ghim Đất → Cự Kiếm Thiên Phạt Kích Nổ',
      dmgTextEn: '18 Golden Swords → Giant Skyblade Detonation',
      descVi: 'Mở vòng cổng ánh sáng trút liên hoàn 18 thanh Thánh Kiếm vàng ghim rợp mặt đất → Giáng 1 Cự Kiếm Thiên Phạt khổng lồ xuống chính giữa kích nổ đồng loạt toàn bộ kiếm đã cắm!',
      descEn: 'Open golden sky portals raining 18 swords into the earth → drop a Colossal Skyblade in the center that detonates every pinned sword at once!',
      comboVi: 'Combo cực mãn nhãn sau khi dùng Hố Đen gom cả bầy vào 1 điểm!',
      comboEn: 'Pure visual spectacle right after Black Hole groups a whole pack!'
    },
    {
      id: 'fire_dragon',
      iconKey: 'skill_fire_dragon',
      vi: 'Song Long Hỏa Diễm',
      en: 'Twin Helix Fire Dragons',
      tagVi: 'SONG LONG XOẮN KÉP → PHƯỢNG HOÀNG NỔ',
      tagEn: 'TWIN HELIX DRAGONS → NOVA',
      element: 'fire',
      color: '#ff5a2b',
      cd: 8.5,
      mana: 38,
      unlockLv: 8,
      unlockVi: 'Đạt Cấp 8 hoặc hạ Boss Lò Cao',
      unlockEn: 'Reach Level 8 or defeat Foundry Boss',
      dmgTextVi: 'Song Long Xoắn Kép 15 Ô → Hội Tụ Nổ + 8 Tia Lửa',
      dmgTextEn: 'Twin Helix Charge 15T → Convergence Nova + 8 Flares',
      descVi: 'Triệu hồi 2 con Hỏa Long quấn xoắn kép lao xé gió 15 ô theo hướng ngắm, để lại rãnh lửa thiêu đốt → Cuối đường 2 đầu rồng va chạm bùng nổ Long Hồn tỏa 8 cầu lửa xung quanh!',
      descEn: 'Summon twin fire dragons weaving in a double helix for 15 tiles → collide at the climax into a massive Dragon Soul Nova spraying 8 fire flares!',
      comboVi: 'Đẩy lùi sạch đám quái áp sát và đốt cháy diện rộng cực đẹp mắt!',
      comboEn: 'Sweeps charging packs away and blankets the battlefield in fire!'
    },
    {
      id: 'chrono_dome',
      iconKey: 'skill_chrono_dome',
      vi: 'Thời Gian Ngưng Đọng',
      en: 'Chrono Stasis Judgment',
      tagVi: 'ĐÓNG BĂNG → 4 NHỊP CHÉM → VỠ KÍNH',
      tagEn: 'TIME FREEZE → 4 TICK CUTS → SHATTER',
      element: 'chrono',
      color: '#5ef2ff',
      cd: 12.0,
      mana: 44,
      unlockLv: 10,
      unlockVi: 'Đạt Cấp 10 hoặc hạ Boss Thành Băng',
      unlockEn: 'Reach Level 10 or defeat Frost Boss',
      dmgTextVi: 'Khóa Cứng 3.2s → 4 Nhịp Cắt Thời Không → Nổ 12 Giờ',
      dmgTextEn: '3.2s Stasis → 4 Chrono Slashes → Midnight Shatter',
      descVi: 'Mở Lồng Đồng Hồ Ma Pháp khóa cứng mọi kẻ địch 3.2s → Mỗi nhịp kim đồng hồ tự động chém vết cắt thời không lên từng mục tiêu bên trong → Điểm 12 giờ vỡ kính nổ chí mạng toàn vùng!',
      descEn: 'Lock foes in a clockwork dome for 3.2s → every clock tick automatically slashes every frozen enemy inside → shatters at midnight for massive critical damage!',
      comboVi: 'Khóa cứng cả đàn Elite, vừa tự chém theo nhịp đồng hồ vừa thoải mái xả skill!',
      comboEn: 'Locks Elites solid while stacking automatic temporal slashes!'
    },
    {
      id: 'void_cross',
      iconKey: 'skill_void_cross',
      vi: 'Hư Không Bát Giác Trảm',
      en: 'Void Octagram Rend',
      tagVi: 'CHÉM X → CHÉM + → NỔ 4 TIA HƯ KHÔNG',
      tagEn: 'X-RIFT → PLUS-RIFT → 4 VOID BEAMS',
      element: 'void',
      color: '#c77dff',
      cd: 6.5,
      mana: 28,
      unlockLv: 7,
      unlockVi: 'Đạt Cấp 7',
      unlockEn: 'Reach Level 7',
      dmgTextVi: 'Thập Tự X → Thập Tự + (8 Cánh) → 4 Tia Hư Không',
      dmgTextEn: 'X-Slash → Cross-Slash (8-Star) → 4 Void Beams',
      descVi: 'Chuỗi 3 nhịp chớp nhoáng: Rạch Thập Tự X hút quái vào tâm → Rạch chồng Thập Tự + tạo Ngôi Sao Hư Không 8 cánh → Co rút bùng nổ 4 tia hư không chéo xuyên phá vùng mục tiêu!',
      descEn: 'Rapid 3-beat void sequence: Carve an X-rift pulling foes inward → overlay a + rift forming an 8-point Void Star → detonate 4 piercing void beams!',
      comboVi: 'Hồi chiêu nhanh, dọn quái liên hoàn cực sướng tay!',
      comboEn: 'Fast-cooldown multi-stage AoE finisher that chains effortlessly!'
    },
    {
      id: 'supernova',
      iconKey: 'skill_supernova',
      vi: 'Siêu Tân Tinh Hủy Diệt',
      en: 'Prismatic Supernova',
      tagVi: 'TỐI THƯỢNG • 3 QUỸ ĐẠO → 16 TIA → 6 CỘT SAO',
      tagEn: 'ULTIMATE / ORBITS → 16 BEAMS → STARFALL',
      element: 'cosmic',
      color: '#ff99ff',
      cd: 15.0,
      mana: 60,
      unlockLv: 15,
      unlockVi: 'Đạt Cấp 15 hoặc hạ 4 Boss',
      unlockEn: 'Reach Level 15 or defeat 4 Bosses',
      dmgTextVi: 'Tụ Quỹ Đạo → 16 Tia Cầu Vồng → 6 Cột Tinh Tú Hậu Chấn',
      dmgTextEn: 'Orbital Charge → 16 Rainbow Beams → 6 Star Pillars',
      descVi: 'Tụ lõi ánh sao xoay 3 vòng quỹ đạo hút nhẹ quái quanh 10 ô → Kích nổ 16 tia lăng kính cầu vồng quét toàn màn → Giáng tiếp 6 Cột Tinh Tú cầu vồng nổ bồi dọn sạch chiến trường!',
      descEn: 'Condense a 3-ring orbital star core pulling foes → detonate 16 sweeping rainbow beams → finish with 6 cascading prismatic Star Pillars across the arena!',
      comboVi: 'Chiêu cuối rực rỡ đỉnh cao nhất game — nổ sát thương cầu vồng 60+ FPS mượt ru!',
      comboEn: 'The most dazzling ultimate in the game — pure 60+ FPS prismatic chaos!'
    }
  ];

  const SKILL_MAP = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

  const DEFAULT_LOADOUT = [
    'gale_crescent',
    'volt_chain',
    'black_hole',
    'phantom_omnislash',
    'astral_meteor'
  ];

  const state = {
    mana: 100,
    maxMana: 100,
    loadout: DEFAULT_LOADOUT.slice(),
    cooldowns: Object.create(null),
    devUnlockAll: true,
    noCdInfMana: false,
    // Active world effects (strictly capped for 60+ FPS!)
    sequences: [],
    vfxAnims: [],
    projectiles: [],
    zones: [],
    meteors: [],
    swords: [],
    dragons: [],
    pillars: [],
    rings: [],
    lightnings: [],
    beams: [],
    slashes: [],
    shockwaves: [],
    afterimages: [],
    particles: [],
    // Hero temporary combat states
    omni: null,
    invulnT: 0,
    // Screen FX
    shakeT: 0,
    shakeMag: 0,
    flashAlpha: 0,
    flashColor: '#ffffff',
    vignetteDark: 0,
    // Pointer world/grid tracking
    aimGx: 0,
    aimGy: 0,
    hasAim: false,
    // Hooks from ISO_playground.html
    hooks: {}
  };

  let barEl = null;
  let _monUidSeq = 1;
  let tooltipEl = null;
  let lastBarRender = 0;

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function tr(vi, en) { return lang() === 'en' ? en : vi; }

  function playSfx(name) {
    if (window.AudioSFX && window.AudioSFX.play) window.AudioSFX.play(name);
  }

  function getSlotKeyLabel(slotIdx) {
    const act = SLOT_ACTIONS[slotIdx];
    if (window.KEYBINDS && window.KEYBINDS.getLabel && act) {
      return window.KEYBINDS.getLabel(act);
    }
    return SLOT_KEYS_DEFAULT[slotIdx] || String(slotIdx + 1);
  }

  function getSkillIconSrc(skill) {
    if (!skill) return '';
    const ga = window.GAME_ASSETS && window.GAME_ASSETS.skills && window.GAME_ASSETS.skills[skill.iconKey];
    if (ga && ga.file) return ga.file;
    return `assets/skills/${skill.iconKey}.png`;
  }

  function getHeroLevel() {
    if (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.state) {
      return Math.max(1, window.LEVEL_SYSTEM.state.level || 1);
    }
    return 1;
  }

  function getDefeatedBossMap() {
    return (window.BOSS_SYSTEM && window.BOSS_SYSTEM.state && window.BOSS_SYSTEM.state.defeated) || {};
  }

  function getDefeatedBossCount() {
    const d = getDefeatedBossMap();
    return Object.keys(d).filter((k) => d[k]).length;
  }

  function isSkillUnlocked(skillId) {
    if (state.devUnlockAll) return true;
    const sk = SKILL_MAP[skillId];
    if (!sk) return false;
    const lv = getHeroLevel();
    if (lv >= (sk.unlockLv || 1)) return true;
    const bosses = getDefeatedBossMap();
    const bCnt = getDefeatedBossCount();
    if (skillId === 'solar_chakram' && bosses.PYRAMID) return true;
    if (skillId === 'magma_fissure' && bosses.FOUNDRY) return true;
    if (skillId === 'phantom_omnislash' && bosses.WOODS) return true;
    if (skillId === 'cyber_railgun' && bosses.CYBER) return true;
    if (skillId === 'black_hole' && bCnt >= 2) return true;
    if (skillId === 'astral_meteor' && bCnt >= 3) return true;
    return false;
  }

  function getMaxMana() {
    const lv = getHeroLevel();
    let maxM = 100 + (lv - 1) * 8;
    if (window.RELICS_SYSTEM && window.RELICS_SYSTEM.getStats) {
      const st = window.RELICS_SYSTEM.getStats();
      if (st && st.manaBonus) maxM += st.manaBonus;
    }
    if (window.TALENT_TREE && window.TALENT_TREE.getStats) {
      maxM += window.TALENT_TREE.getStats().maxManaBonus || 0;
    }
    return Math.round(maxM);
  }

  function getAtkScale() {
    const heroAtk = (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.getAttackDamage)
      ? window.SURVIVAL_REBUILD.getAttackDamage()
      : 14;
    const relicMul = (window.RELICS_SYSTEM && window.RELICS_SYSTEM.getDamageMultiplier)
      ? window.RELICS_SYSTEM.getDamageMultiplier() : 1.0;
    // Balanced Unified Skill Ratio (v10):
    // baseDmg=70 -> 1.55x HeroATK, baseDmg=125 -> 2.77x HeroATK, baseDmg=245 BlackHole -> 5.44x HeroATK, baseDmg=375 Ult -> 8.33x HeroATK!
    const ttSkMul = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? (window.TALENT_TREE.getStats().skillDmgMul || 1.0) : 1.0;
    return (heroAtk / 45) * relicMul * ttSkMul * (state._arcaneEmpowerMul || 1.0);
  }

  function calcBossSkillDmg(baseDmg, crit) {
    // True Unified Damage (v9): Hero deals the EXACT SAME real damage to Bosses as to Monsters & Dummies!
    const scaled = Math.max(1, Math.round(baseDmg * getAtkScale()));
    return crit ? Math.round(scaled * 1.6) : scaled;
  }

  function rollCrit(bonusChance = 0) {
    let chance = 0.14 + bonusChance;
    if (window.RELICS_SYSTEM && window.RELICS_SYSTEM.getCritChanceBonus) {
      chance += window.RELICS_SYSTEM.getCritChanceBonus();
    }
    if (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.getBonusCrit) {
      chance += window.LEVEL_SYSTEM.getBonusCrit();
    }
    return Math.random() < Math.min(0.85, chance);
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.loadout) && d.loadout.length === 5) {
          state.loadout = d.loadout.map((id, i) => (SKILL_MAP[id] ? id : DEFAULT_LOADOUT[i]));
        }
        if (typeof d.devUnlockAll === 'boolean') state.devUnlockAll = d.devUnlockAll;
        if (typeof d.noCdInfMana === 'boolean') state.noCdInfMana = d.noCdInfMana;
        if (typeof d.mana === 'number' && !isNaN(d.mana)) state.mana = Math.max(0, d.mana);
      }
    } catch (_) {}
    state.maxMana = getMaxMana();
    state.mana = Math.min(state.maxMana, state.mana);
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        loadout: state.loadout,
        devUnlockAll: state.devUnlockAll,
        noCdInfMana: state.noCdInfMana,
        mana: Math.round(state.mana)
      }));
    } catch (_) {}
  }

  function equipSkill(slotIdx, skillId) {
    if (slotIdx < 0 || slotIdx > 4 || !SKILL_MAP[skillId]) return false;
    if (!isSkillUnlocked(skillId)) {
      if (state.hooks.showToast) {
        const sk = SKILL_MAP[skillId];
        state.hooks.showToast(
          tr('🔒 Kỹ năng chưa mở khóa', '🔒 Skill Locked'),
          tr(`Điều kiện: ${sk.unlockVi} (hoặc bật DEV_UNLOCK_ALL trong F4)`, `Requirement: ${sk.unlockEn} (or toggle DEV_UNLOCK_ALL in F4)`)
        );
      }
      return false;
    }
    // If already equipped in another slot, swap cleanly!
    const existingIdx = state.loadout.indexOf(skillId);
    if (existingIdx >= 0 && existingIdx !== slotIdx) {
      state.loadout[existingIdx] = state.loadout[slotIdx];
    }
    state.loadout[slotIdx] = skillId;
    save();
    playSfx('ui_open');
    renderSkillBar(true);
    if (window.INVENTORY_RELICS_UI && window.INVENTORY_RELICS_UI.isOpen) {
      window.INVENTORY_RELICS_UI.render();
    }
    return true;
  }

  function toggleDevUnlockAll() {
    state.devUnlockAll = !state.devUnlockAll;
    save();
    playSfx('ui_open');
    renderSkillBar(true);
    if (window.INVENTORY_RELICS_UI && window.INVENTORY_RELICS_UI.isOpen) {
      window.INVENTORY_RELICS_UI.render();
    }
    if (state.hooks.showToast) {
      state.hooks.showToast(
        state.devUnlockAll ? '🔓 DEV_UNLOCK_ALL: ON' : '🔒 DEV_UNLOCK_ALL: OFF',
        state.devUnlockAll
          ? tr('Đã mở khóa toàn bộ 10 Kỹ năng trong Kho đồ [E] → SKILLS!', 'All 10 Skills unlocked in Inventory [E] → SKILLS!')
          : tr('Đã quay về chế độ mở khóa theo Cấp độ & Boss.', 'Switched back to Level & Boss unlock progression.')
      );
    }
    return state.devUnlockAll;
  }

  function toggleNoCdInfMana() {
    state.noCdInfMana = !state.noCdInfMana;
    if (state.noCdInfMana) {
      for (const k of Object.keys(state.cooldowns)) state.cooldowns[k] = 0;
      state.maxMana = getMaxMana();
      state.mana = state.maxMana;
    }
    save();
    playSfx('skill_gale');
    renderSkillBar(true);
    if (state.hooks.showToast) {
      state.hooks.showToast(
        state.noCdInfMana ? '⚡ 0s CD & ∞ MANA: ON' : '⏱ 0s CD & ∞ MANA: OFF',
        state.noCdInfMana
          ? tr('Xả 10 Skill & Hố Đen liên thanh không tốn Mana!', 'Spam all 10 Skills & Black Hole with zero cooldown!')
          : tr('Đã khôi phục hồi chiêu và tiêu hao Mana chuẩn.', 'Restored normal cooldowns and Mana costs.')
      );
    }
    return state.noCdInfMana;
  }

  function setAimGrid(gx, gy) {
    if (Number.isFinite(gx) && Number.isFinite(gy)) {
      state.aimGx = gx;
      state.aimGy = gy;
      state.hasAim = true;
    }
  }

  function getTargetPoint(zone, hero, maxRange = 11.5) {
    let tx = state.hasAim ? state.aimGx : (hero.gx + Math.cos(hero.facingAngle || 0) * 5);
    let ty = state.hasAim ? state.aimGy : (hero.gy + Math.sin(hero.facingAngle || 0) * 5);
    const dx = tx - hero.gx;
    const dy = ty - hero.gy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRange) {
      tx = hero.gx + (dx / dist) * maxRange;
      ty = hero.gy + (dy / dist) * maxRange;
    }
    const N = (zone && zone.size) ? zone.size : 640;
    const margin = zone && zone.isInterior ? 2 : 16;
    tx = Math.max(margin, Math.min(N - margin, tx));
    ty = Math.max(margin, Math.min(N - margin, ty));
    return { gx: tx, gy: ty, dx: tx - hero.gx, dy: ty - hero.gy };
  }

  function addShake(mag, dur = 0.25) {
    state.shakeMag = Math.max(state.shakeMag, mag);
    state.shakeT = Math.max(state.shakeT, dur);
  }

  function addShockwave(gx, gy, maxR, color, dur = 0.36, lw = 3.5, inward = false) {
    state.shockwaves.push({ gx, gy, maxR, color, t: 0, dur, lw, inward });
  }


  // Zero-lag pre-baked radial glow sprite cache (eliminates per-frame createRadialGradient stalls!)
  const _glowTexCache = Object.create(null);
  function getGlowTex(key, stops) {
    if (_glowTexCache[key]) return _glowTexCache[key];
    const sz = 128;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(sz / 2, sz / 2, 2, sz / 2, sz / 2, sz / 2);
    for (const [pos, col] of stops) gr.addColorStop(pos, col);
    g.fillStyle = gr;
    g.fillRect(0, 0, sz, sz);
    _glowTexCache[key] = c;
    return c;
  }

  function scheduleSequence(steps) {
    if (!Array.isArray(steps) || !steps.length) return;
    if (state.sequences.length >= 16) state.sequences.shift();
    state.sequences.push({
      t: 0,
      steps: steps.map((s) => ({ at: s.at || 0, fn: s.fn, done: false }))
    });
  }

  function addPillar(gx, gy, opts = {}) {
    state.pillars.push({
      kind: opts.kind || 'star_pillar',
      gx, gy,
      color: opts.color || '#ffe066',
      color2: opts.color2 || '#ffffff',
      width: opts.width || 24,
      height: opts.height || 260,
      t: 0,
      dur: opts.dur || 0.45
    });
  }

  function addRing(gx, gy, opts = {}) {
    state.rings.push({
      kind: opts.kind || 'railgun_ring',
      gx, gy,
      z: opts.z != null ? opts.z : 18,
      r: opts.r || 26,
      ang: opts.ang || 0,
      color: opts.color || '#38f8ff',
      t: 0,
      dur: opts.dur || 0.72
    });
  }

  function getSkillVfx(skillId) {
    const map = window.GAME_ASSETS && window.GAME_ASSETS.skillVfx;
    const e = map && map[skillId];
    return (e && e.img && e.fw > 0 && e.fh > 0) ? e : null;
  }

  function drawVfxFrame(ctx, skillId, frameFloat, wx, sy, size, opts) {
    const e = getSkillVfx(skillId);
    if (!e) return false;
    const maxF = e.frames - 1;
    // Allow callers to pass either keyframe-space float (0..8 with keyframeSpace:true) or raw atlas frame (0..48)
    const rawF = (opts && opts.keyframeSpace) ? (frameFloat * (e.subSteps || 1)) : frameFloat;
    const clamped = Math.max(0, Math.min(maxF, rawF));
    const f0 = Math.floor(clamped);
    const f1 = Math.min(maxF, f0 + 1);
    const frac = clamped - f0;

    const anchorY = (opts && opts.anchorY != null) ? opts.anchorY : 0.5;
    const rot = (opts && opts.rot) ? opts.rot : 0;
    const alpha = (opts && opts.alpha != null) ? opts.alpha : 1;
    const scaleX = (opts && opts.scaleX != null) ? opts.scaleX : 1;
    const scaleY = (opts && opts.scaleY != null) ? opts.scaleY : 1;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (opts && opts.additive) ctx.globalCompositeOperation = 'lighter';
    ctx.translate(Math.round(wx), Math.round(sy));
    if (rot) ctx.rotate(rot);
    if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
    const dw = Math.round(size);
    const dh = Math.round(size);
    const dx = -Math.round(dw / 2);
    const dy = -Math.round(dh * anchorY);

    // 60 FPS GPU sub-frame blend between adjacent 49-frame atlas cells when between frames!
    const doBlend = (!opts || opts.smooth !== false) && f1 !== f0 && frac > 0.16 && frac < 0.84;
    if (doBlend) {
      const sx0 = (f0 % e.cols) * e.fw, sy0 = ((f0 / e.cols) | 0) * e.fh;
      const sx1 = (f1 % e.cols) * e.fw, sy1 = ((f1 / e.cols) | 0) * e.fh;
      ctx.globalAlpha = Math.max(0, alpha * (1 - frac * 0.5));
      ctx.drawImage(e.img, sx0, sy0, e.fw, e.fh, dx, dy, dw, dh);
      ctx.globalAlpha = Math.max(0, alpha * frac);
      ctx.drawImage(e.img, sx1, sy1, e.fw, e.fh, dx, dy, dw, dh);
    } else {
      const f = (frac >= 0.84) ? f1 : f0;
      const sx = (f % e.cols) * e.fw;
      const sySrc = ((f / e.cols) | 0) * e.fh;
      if (alpha < 0.999) ctx.globalAlpha = Math.max(0, alpha);
      ctx.drawImage(e.img, sx, sySrc, e.fw, e.fh, dx, dy, dw, dh);
    }
    ctx.restore();
    return true;
  }

  function spawnVfxAnim(skillId, gx, gy, opts = {}) {
    if (!getSkillVfx(skillId)) return false;
    if (state.vfxAnims.length >= 20) state.vfxAnims.shift();
    state.vfxAnims.push({
      skillId,
      gx, gy,
      z: opts.z != null ? opts.z : 14,
      size: opts.size || 210,
      dur: opts.dur || 0.72,
      t: -(opts.delay || 0),
      startFrame: opts.startFrame != null ? opts.startFrame : 0,
      endFrame: opts.endFrame != null ? opts.endFrame : 8,
      anchorY: opts.anchorY != null ? opts.anchorY : 0.5,
      rot: opts.rot || 0,
      scaleX: opts.scaleX != null ? opts.scaleX : 1,
      scaleY: opts.scaleY != null ? opts.scaleY : 1,
      alpha: opts.alpha != null ? opts.alpha : 1,
      additive: !!opts.additive,
      followHero: !!opts.followHero
    });
    return true;
  }

  function enforceVfxCaps() {
    while (state.sequences.length > 16) state.sequences.shift();
    while (state.vfxAnims.length > 20) state.vfxAnims.shift();
    while (state.zones.length > 18) state.zones.shift();
    let bhCnt = 0;
    for (let i = state.zones.length - 1; i >= 0; i--) {
      if (state.zones[i].kind === 'black_hole') {
        bhCnt++;
        if (bhCnt > 3) state.zones.splice(i, 1);
      }
    }
    while (state.meteors.length > 22) state.meteors.shift();
    while (state.swords.length > 44) state.swords.shift();
    while (state.dragons.length > 8) state.dragons.shift();
    while (state.pillars.length > 28) state.pillars.shift();
    while (state.rings.length > 24) state.rings.shift();
    while (state.beams.length > 20) state.beams.shift();
    while (state.shockwaves.length > 28) state.shockwaves.shift();
    while (state.slashes.length > 36) state.slashes.shift();
    while (state.lightnings.length > 38) state.lightnings.shift();
    while (state.projectiles.length > 34) state.projectiles.shift();
    while (state.afterimages.length > 22) state.afterimages.shift();
  }

  function spawnParticles(gx, gy, z, count, color, speed = 120, life = 0.42, size = 3) {
    const cap = 140;
    for (let i = 0; i < count; i++) {
      if (state.particles.length >= cap) state.particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      state.particles.push({
        gx, gy,
        ox: (Math.random() - 0.5) * 6,
        oy: -z + (Math.random() - 0.5) * 6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.65 - (25 + Math.random() * 55),
        gravity: 220,
        color,
        size: size * (0.7 + Math.random() * 0.6),
        life: life * (0.75 + Math.random() * 0.45),
        maxLife: life
      });
    }
  }

  // =========================================================================
  // UNIFIED DAMAGE PIPELINE: MONSTERS + BOSSES + TRAINING DUMMIES
  // =========================================================================
  function dealAreaDamage(zone, hero, cx, cy, radius, baseDmg, opts = {}) {
    const scaled = Math.max(1, Math.round(baseDmg * getAtkScale()));
    const crit = opts.forceCrit ? true : rollCrit(opts.critBonus || 0);
    const dmg = crit ? Math.round(scaled * 1.6) : scaled;
    let hits = 0;

    // 1) Wild Monsters (ADVENTURE_WORLD)
    if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.damageMonstersInRadius) {
      hits += window.ADVENTURE_WORLD.damageMonstersInRadius(zone, hero, cx, cy, radius, dmg, {
        crit,
        color: opts.color,
        status: opts.status,
        statusDur: opts.statusDur,
        knockback: opts.knockback,
        sourceGx: opts.sourceGx != null ? opts.sourceGx : cx,
        sourceGy: opts.sourceGy != null ? opts.sourceGy : cy
      });
    }

    // 2) Castle / Field Boss (BOSS_SYSTEM — True Unified Damage, zero boss multiplier!)
    if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.damageBossAt) {
      if (window.BOSS_SYSTEM.damageBossAt(zone, cx, cy, radius + 1.8, dmg, crit)) {
        hits++;
      }
    }

    // 3) Training Dummy & Live DPS Meter (TRAINING_DUMMY)
    if (window.TRAINING_DUMMY && window.TRAINING_DUMMY.damageInRadius) {
      const dummyHits = window.TRAINING_DUMMY.damageInRadius(zone, cx, cy, radius, dmg, {
        crit,
        color: opts.color,
        fromGx: opts.sourceGx != null ? opts.sourceGx : cx,
        fromGy: opts.sourceGy != null ? opts.sourceGy : cy,
        status: opts.status,
        statusDur: opts.statusDur || 2.2
      });
      hits += dummyHits;
    }

    return { hits, dmg, crit };
  }

  function gatherEnemiesInRadius(zone, cx, cy, radius) {
    const list = [];
    // Wild monsters
    if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.getZoneData && zone && !zone.isInterior) {
      const data = window.ADVENTURE_WORLD.getZoneData(zone);
      if (data && data.monsters) {
        for (const m of data.monsters) {
          if (m.hp > 0 && Math.hypot(m.gx - cx, m.gy - cy) <= radius) {
            if (!m._uid) m._uid = _monUidSeq++;
            list.push({ type: 'monster', ref: m, gx: m.gx, gy: m.gy, id: 'm_' + m._uid });
          }
        }
      }
    }
    // Active Boss
    if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.getActiveBoss) {
      const b = window.BOSS_SYSTEM.getActiveBoss();
      if (b && b.hp > 0 && Math.hypot(b.gx - cx, b.gy - cy) <= radius + 1.6) {
        list.push({ type: 'boss', ref: b, gx: b.gx, gy: b.gy, id: 'boss_' + b.rk });
      }
    }
    // Training Dummies
    if (window.TRAINING_DUMMY && window.TRAINING_DUMMY.getDummies) {
      const dummies = window.TRAINING_DUMMY.getDummies(zone);
      for (let i = 0; i < dummies.length; i++) {
        const d = dummies[i];
        if (Math.hypot(d.gx - cx, d.gy - cy) <= radius) {
          list.push({ type: 'dummy', ref: d, gx: d.gx, gy: d.gy, id: 'dummy_' + i });
        }
      }
    }
    return list;
  }

  function dealDirectTargetDamage(zone, hero, target, baseDmg, opts = {}) {
    if (!target) return;
    const scaled = Math.max(1, Math.round(baseDmg * getAtkScale()));
    const crit = opts.forceCrit ? true : rollCrit(opts.critBonus || 0);
    const dmg = crit ? Math.round(scaled * 1.6) : scaled;

    if (target.type === 'monster' && target.ref && target.ref.hp > 0) {
      let finalDmg = dmg;
      // Elemental Combo Synergies: Shatter Frozen (+35%) or Overload Shocked (+25%)
      if (target.ref.freezeT > 0 && (opts.status === 'burn' || opts.shatter)) finalDmg = Math.round(finalDmg * 1.35);
      else if (target.ref.shockT > 0 && opts.status !== 'shock') finalDmg = Math.round(finalDmg * 1.25);
      if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.damageMonstersInRadius) {
        window.ADVENTURE_WORLD.damageMonstersInRadius(zone, hero, target.ref.gx, target.ref.gy, 1.0, finalDmg, {
          crit,
          color: opts.color,
          status: opts.status,
          statusDur: opts.statusDur,
          knockback: opts.knockback || 3,
          singleTarget: target.ref
        });
      }
    } else if (target.type === 'boss' && target.ref && target.ref.hp > 0) {
      if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.damageBoss) {
        window.BOSS_SYSTEM.damageBoss(dmg, crit, zone);
      }
    } else if (target.type === 'dummy' && target.ref) {
      if (window.TRAINING_DUMMY && window.TRAINING_DUMMY.applyDamage) {
        window.TRAINING_DUMMY.applyDamage(target.ref, dmg, {
          crit,
          color: opts.color,
          fromGx: hero.gx,
          fromGy: hero.gy,
          status: opts.status,
          statusDur: opts.statusDur || 2.2
        });
      }
    }
  }

  // =========================================================================
  // CAST SKILL BY SLOT INDEX (0..4 -> Z, X, C, V, R)
  // =========================================================================
  function castSlot(slotIdx, zone, hero) {
    if (slotIdx < 0 || slotIdx > 4 || !zone || !hero) return false;
    const skillId = state.loadout[slotIdx];
    if (!skillId) return false;
    return castSkillById(skillId, zone, hero, slotIdx);
  }


  function castSkillById(skillId, zone, hero, slotIdx = -1) {
    if (state.omni) return false;
    const sk = SKILL_MAP[skillId];
    if (!sk || !zone || !hero) return false;

    if (!isSkillUnlocked(skillId)) {
      if (state.hooks.showToast) {
        state.hooks.showToast(
          `🔒 ${tr(sk.vi, sk.en)}`,
          tr(`Chưa mở khóa (${sk.unlockVi})`, `Locked (${sk.unlockEn})`)
        );
      }
      return false;
    }

    const remCd = state.cooldowns[skillId] || 0;
    if (!state.noCdInfMana && remCd > 0.02) return false;

    const ttSt = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? window.TALENT_TREE.getStats() : null;
    const flow = (window.TALENT_TREE && window.TALENT_TREE.consumeArcaneFlow) ? window.TALENT_TREE.consumeArcaneFlow() : { empowered: false, manaMul: 1, dmgMul: 1 };
    const finalManaCost = Math.max(1, Math.round(sk.mana * flow.manaMul));
    if (!state.noCdInfMana && state.mana < finalManaCost) {
      playSfx('skill_no_mana');
      if (state.hooks.showToast) {
        state.hooks.showToast(
          tr('💧 Không đủ Mana!', '💧 Not enough Mana!'),
          `${tr(sk.vi, sk.en)}: ${finalManaCost} MP`
        );
      }
      return false;
    }
    state._arcaneEmpowerMul = flow.dmgMul;
    if (!state.noCdInfMana) {
      const cdMul = ttSt ? (ttSt.cooldownMul || 1.0) : 1.0;
      state.cooldowns[skillId] = Number((sk.cd * cdMul).toFixed(2));
      state.mana = Math.max(0, state.mana - finalManaCost);
    }

    // Pulse visual on Skill Bar slot
    const sIdx = slotIdx >= 0 ? slotIdx : state.loadout.indexOf(skillId);
    if (barEl && sIdx >= 0) {
      const btn = barEl.querySelector(`[data-hs-slot="${sIdx}"]`);
      if (btn) {
        btn.classList.remove('firing');
        void btn.offsetWidth;
        btn.classList.add('firing');
        setTimeout(() => btn.classList.remove('firing'), 220);
      }
    }

    const target = getTargetPoint(zone, hero, skillId === 'cyber_railgun' ? 17 : 11.5);
    const dist = Math.hypot(target.dx, target.dy) || 1;
    const nx = target.dx / dist;
    const ny = target.dy / dist;
    const baseAng = Math.atan2(ny, nx);
    hero.facingAngle = baseAng;
    hero.facingLeft = (nx - ny) < 0;
    const scrDx = nx - ny, scrDy = nx + ny;
    hero.isoDir = (scrDy < 0) ? (scrDx < 0 ? 'nw' : 'ne') : (scrDx < 0 ? 'sw' : 'se');

    const moveFn = state.hooks.moveHeroWithCollision;
    const walkFn = state.hooks.zoneWalkable;

    // -----------------------------------------------------------------------
    // 1) GALE CRESCENT — 3-Stage Chain: Wind Dash + 3 Crescents -> Vortex X-Cut -> Giant Moon Crescent!
    // -----------------------------------------------------------------------
    if (skillId === 'gale_crescent') {
      playSfx('skill_gale');
      for (let i = 0; i < 4; i++) {
        state.afterimages.push({
          gx: hero.gx + nx * i * 0.6,
          gy: hero.gy + ny * i * 0.6,
          dir: hero.dir,
          color: '#5cd6c8',
          t: 0, dur: 0.36
        });
      }
      const steps = 6;
      const stepDist = 2.8 / steps;
      for (let s = 0; s < steps; s++) {
        if (moveFn && walkFn) {
          moveFn(zone, hero, nx, ny, stepDist, walkFn);
        } else {
          const ngx = hero.gx + nx * stepDist;
          const ngy = hero.gy + ny * stepDist;
          if (!walkFn || walkFn(zone, Math.round(ngx), Math.round(ngy))) {
            hero.gx = ngx; hero.gy = ngy;
          }
        }
      }
      state.invulnT = Math.max(state.invulnT, 0.28);
      const dashGx = hero.gx, dashGy = hero.gy;
      addShockwave(dashGx, dashGy, 84, '#5cd6c8', 0.28, 3.2);
      spawnVfxAnim('gale_crescent', dashGx, dashGy, { size: 175, dur: 0.42, startFrame: 0, endFrame: 3, z: 16, rot: Math.atan2((nx + ny) * 0.5, nx - ny) });
      spawnParticles(dashGx, dashGy, 14, 14, '#7cf7e4', 155, 0.38, 3);
      addShake(4.5, 0.16);

      // Beat 1: 3 Fan Wind Crescents
      [-0.26, 0, 0.26].forEach((spread, i) => {
        const a = baseAng + spread;
        state.projectiles.push({
          kind: 'gale',
          gx: dashGx + Math.cos(a) * 0.7,
          gy: dashGy + Math.sin(a) * 0.7,
          vx: Math.cos(a) * 19.0,
          vy: Math.sin(a) * 19.0,
          ang: a,
          life: 0.62, maxLife: 0.62,
          radius: 1.45,
          dmg: i === 1 ? 66 : 54,
          hitIds: new Set()
        });
      });

      // Beat 2 (0.26s): Gale Vortex X-Rip pulling enemies slightly toward the blade line
      // Beat 3 (0.50s): Colossal Golden-Jade Mega Moon Crescent finisher!
      const vGx = dashGx + nx * 3.2, vGy = dashGy + ny * 3.2;
      scheduleSequence([
        {
          at: 0.26,
          fn: (z, h) => {
            playSfx('skill_omni_slash');
            addShockwave(vGx, vGy, 108, '#9effef', 0.26, 3.5, true);
            spawnVfxAnim('gale_crescent', vGx, vGy, { size: 220, dur: 0.48, startFrame: 4, endFrame: 8, z: 16 });
            state.slashes.push({ gx: vGx, gy: vGy, angle: Math.PI / 4, len: 76, color: '#5cd6c8', t: 0, dur: 0.34 });
            state.slashes.push({ gx: vGx, gy: vGy, angle: -Math.PI / 4, len: 76, color: '#b6fff6', t: 0, dur: 0.34 });
            if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.applyBlackHolePull) {
              window.ADVENTURE_WORLD.applyBlackHolePull(z, vGx, vGy, 4.6, 0.22, 1.35);
            }
            dealAreaDamage(z, h, vGx, vGy, 3.6, 72, { color: '#7cf7e4', knockback: 1.5 });
            spawnParticles(vGx, vGy, 16, 12, '#b6fff6', 160, 0.34, 3);
            addShake(5.0, 0.14);
          }
        },
        {
          at: 0.50,
          fn: (z, h) => {
            playSfx('skill_gale');
            addShockwave(h.gx, h.gy, 95, '#b6fff6', 0.28, 3.8);
            addShake(6.5, 0.20);
            state.projectiles.push({
              kind: 'gale_mega',
              gx: h.gx + nx * 0.9,
              gy: h.gy + ny * 0.9,
              vx: nx * 21.5,
              vy: ny * 21.5,
              ang: baseAng,
              life: 0.72, maxLife: 0.72,
              radius: 2.35,
              dmg: 128,
              hitIds: new Set()
            });
            spawnParticles(h.gx + nx, h.gy + ny, 16, 14, '#e6fffb', 180, 0.38, 3.4);
          }
        }
      ]);
    }

    // -----------------------------------------------------------------------
    // 2) VOLT STORM CHAIN — 6-Strike Chasing Thunder Chain + Lightning Web + Mega Sky Pillar!
    // -----------------------------------------------------------------------
    else if (skillId === 'volt_chain') {
      const tx = target.gx, ty = target.gy;
      const strikeNodes = [{ gx: tx, gy: ty }];

      const fireSkyStrike = (z, h, sx, sy, dmg, isMega) => {
        playSfx('skill_volt');
        state.lightnings.push({
          kind: 'pillar',
          x1: sx, y1: sy, z1: isMega ? 460 : 370,
          x2: sx, y2: sy, z2: 8,
          color: isMega ? '#ffe680' : '#52b8ff',
          widthMul: isMega ? 2.4 : 1.0,
          t: 0, dur: isMega ? 0.52 : 0.34
        });
        addShockwave(sx, sy, isMega ? 175 : 96, isMega ? '#ffe066' : '#52b8ff', isMega ? 0.44 : 0.30, isMega ? 5.8 : 3.4);
        spawnVfxAnim('volt_chain', sx, sy, { size: isMega ? 300 : 185, dur: isMega ? 0.82 : 0.58, anchorY: 0.80, z: 0 });
        spawnParticles(sx, sy, 12, isMega ? 26 : 12, isMega ? '#fff2a6' : '#8ce0ff', isMega ? 225 : 165, 0.42, isMega ? 3.8 : 2.8);
        addShake(isMega ? 11.0 : 5.2, isMega ? 0.28 : 0.14);
        if (isMega) {
          state.flashAlpha = 0.26;
          state.flashColor = '#b8ebff';
          addPillar(sx, sy, { kind: 'holy_beam', color: '#52b8ff', color2: '#ffffff', width: 42, height: 320, dur: 0.45 });
        }
        dealAreaDamage(z, h, sx, sy, isMega ? 4.4 : 2.8, dmg, {
          color: isMega ? '#ffe680' : '#7ad7ff',
          forceCrit: isMega,
          status: 'shock',
          statusDur: isMega ? 3.0 : 2.0,
          knockback: isMega ? 6.5 : 2.5
        });

        // Bounce quick chain arcs to up to 3 nearby enemies on each bolt
        const near = gatherEnemiesInRadius(z, sx, sy, 7.5);
        let prev = { gx: sx, gy: sy };
        for (let k = 0; k < Math.min(3, near.length); k++) {
          const e = near[k];
          state.lightnings.push({
            kind: 'chain',
            x1: prev.gx, y1: prev.gy, z1: 18,
            x2: e.gx, y2: e.gy, z2: 18,
            color: '#7ee0ff', t: 0, dur: 0.28
          });
          dealDirectTargetDamage(z, h, e, Math.round(dmg * 0.45), { color: '#7ee0ff', status: 'shock', statusDur: 1.8, knockback: 1.5 });
          prev = { gx: e.gx, gy: e.gy };
        }
      };

      // Beat 1 (0.00s): Initial Thunder Seal + First Pillar
      state.zones.push({ kind: 'volt_field', gx: tx, gy: ty, radius: 4.2, t: 0, dur: 3.6, tick: 0.45 });
      fireSkyStrike(zone, hero, tx, ty, 88, false);

      // Beat 2 (4 Sequential Chasing Strikes every 0.18s weaving a glowing Lightning Web!)
      const seqSteps = [];
      for (let s = 1; s <= 4; s++) {
        seqSteps.push({
          at: s * 0.18,
          fn: (z, h) => {
            const pool = gatherEnemiesInRadius(z, tx, ty, 9.5);
            let sx, sy;
            if (pool.length > 0) {
              const pick = pool[s % pool.length];
              sx = pick.gx + (Math.random() - 0.5) * 0.8;
              sy = pick.gy + (Math.random() - 0.5) * 0.8;
            } else {
              const ang = baseAng + (s / 4) * Math.PI * 2;
              sx = tx + Math.cos(ang) * 3.1;
              sy = ty + Math.sin(ang) * 3.1;
            }
            const prevNode = strikeNodes[strikeNodes.length - 1];
            strikeNodes.push({ gx: sx, gy: sy });
            // Connect previous bolt to this bolt to weave a persistent electric web!
            state.lightnings.push({
              kind: 'chain',
              x1: prevNode.gx, y1: prevNode.gy, z1: 22,
              x2: sx, y2: sy, z2: 22,
              color: '#5ef2ff', widthMul: 1.35, t: 0, dur: 0.55
            });
            fireSkyStrike(z, h, sx, sy, 74, false);
          }
        });
      }

      // Beat 3 (0.98s): All 5 points arc back to center -> Colossal Cửu Thiên Judgment Pillar!
      seqSteps.push({
        at: 0.98,
        fn: (z, h) => {
          for (let k = 1; k < strikeNodes.length; k++) {
            state.lightnings.push({
              kind: 'chain',
              x1: strikeNodes[k].gx, y1: strikeNodes[k].gy, z1: 20,
              x2: tx, y2: ty, z2: 26,
              color: '#ffe680', widthMul: 1.4, t: 0, dur: 0.36
            });
          }
          fireSkyStrike(z, h, tx, ty, 195, true);
        }
      });
      scheduleSequence(seqSteps);
    }

    // -----------------------------------------------------------------------
    // 3) GARGANTUA BLACK HOLE — 3 Rifts -> Event Horizon + Quasar Jets -> Double Collapse
    // -----------------------------------------------------------------------
    else if (skillId === 'black_hole') {
      playSfx('skill_black_hole_open');
      const tx = target.gx, ty = target.gy;
      // 3 spatial rift tears opening the singularity
      for (let r = 0; r < 3; r++) {
        state.slashes.push({ gx: tx, gy: ty, angle: (r * Math.PI) / 3, len: 92, color: r === 1 ? '#ff9d42' : '#c084fc', t: 0, dur: 0.42 });
      }
      const motes = [];
      for (let i = 0; i < 36; i++) {
        motes.push({
          ang: Math.random() * Math.PI * 2,
          rad: 32 + Math.random() * 68,
          spd: (2.8 + Math.random() * 3.8) * (Math.random() < 0.85 ? 1 : -1),
          size: 1.8 + Math.random() * 2.2,
          col: i % 4 === 0 ? '#fff2d6' : (i % 3 === 0 ? '#ff9d42' : (i % 2 === 0 ? '#ff6a2b' : '#a855f7'))
        });
      }
      state.zones.push({
        kind: 'black_hole',
        gx: tx, gy: ty,
        z: 28,
        radius: 7.4,
        t: 0, dur: 2.85,
        tick: 0.28,
        pulseTimer: 0.35,
        jetTimer: 0.72,
        jetAng: baseAng,
        collapsePlayed: false,
        motes
      });
      state.vignetteDark = Math.max(state.vignetteDark, 0.48);
      addShake(6.5, 0.28);
      addShockwave(tx, ty, 185, '#a855f7', 0.32, 3.8, true);
      addShockwave(tx, ty, 125, '#ff9d42', 0.28, 2.8, true);
    }

    // -----------------------------------------------------------------------
    // 4) PHANTOM OMNISLASH — 8 Connected Blink Slashes -> Freeze Beat -> Detonate + Horizon Cleave!
    // -----------------------------------------------------------------------
    else if (skillId === 'phantom_omnislash') {
      const tx = target.gx, ty = target.gy;
      let pool = gatherEnemiesInRadius(zone, tx, ty, 8.2);
      if (pool.length === 0) pool = gatherEnemiesInRadius(zone, hero.gx, hero.gy, 9.5);
      const targets = [];
      for (let i = 0; i < 8; i++) {
        if (pool.length > 0) {
          targets.push(pool[i % pool.length]);
        } else {
          // Star pattern when slashing empty air
          const starIdx = (i * 3) % 8;
          const a = (starIdx * Math.PI * 2) / 8;
          targets.push({ fake: true, gx: tx + Math.cos(a) * 2.4, gy: ty + Math.sin(a) * 2.4 });
        }
      }
      state.omni = {
        targets,
        step: 0,
        timer: 0,
        cuts: [],
        centerGx: tx,
        centerGy: ty,
        returnGx: hero.gx,
        returnGy: hero.gy,
        phase: 'slash'
      };
      state.invulnT = Math.max(state.invulnT, 1.35);
      state.vignetteDark = Math.max(state.vignetteDark, 0.46);
      spawnVfxAnim('phantom_omnislash', tx, ty, { size: 265, dur: 0.78, startFrame: 0, endFrame: 4, z: 20 });
    }

    // -----------------------------------------------------------------------
    // 5) ASTRAL METEOR CATACLYSM — Twin Seal -> 4 Outer Meteors -> Colossal Sky Meteor + Pillar!
    // -----------------------------------------------------------------------
    else if (skillId === 'astral_meteor') {
      playSfx('skill_meteor_cast');
      const tx = target.gx, ty = target.gy;
      state.vignetteDark = Math.max(state.vignetteDark, 0.64);
      state.zones.push({
        kind: 'meteor_seal',
        gx: tx, gy: ty, radius: 5.8,
        t: 0, dur: 2.05
      });
      const drops = [
        { ox: -2.6, oy: -1.6, delay: 0.25, size: 0.95, dmg: 110, radius: 2.9, big: false },
        { ox:  2.7, oy: -1.3, delay: 0.48, size: 1.00, dmg: 115, radius: 2.9, big: false },
        { ox: -2.2, oy:  2.1, delay: 0.70, size: 1.05, dmg: 120, radius: 3.0, big: false },
        { ox:  2.3, oy:  1.9, delay: 0.92, size: 1.10, dmg: 125, radius: 3.1, big: false },
        { ox:  0.0, oy:  0.0, delay: 1.32, size: 2.05, dmg: 410, radius: 5.8, big: true }
      ];
      drops.forEach((d) => {
        state.meteors.push({
          landGx: tx + d.ox,
          landGy: ty + d.oy,
          t: -d.delay,
          fallDur: d.big ? 0.50 : 0.34,
          size: d.size,
          dmg: d.dmg,
          radius: d.radius,
          big: d.big
        });
      });
    }

    // -----------------------------------------------------------------------
    // 6) FROST NOVA — 3-Stage Chain: Freeze Wave -> 6 Hex Ice Pillars -> Shatter Burst!
    // -----------------------------------------------------------------------
    else if (skillId === 'frost_nova') {
      playSfx('skill_frost_nova');
      const hx = hero.gx, hy = hero.gy;
      addShockwave(hx, hy, 155, '#7ce8ff', 0.42, 5.0);
      addShockwave(hx, hy, 98, '#e0fbff', 0.30, 3.0);
      spawnParticles(hx, hy, 14, 22, '#9bf0ff', 175, 0.46, 3.2);
      addShake(5.5, 0.18);
      state.flashAlpha = 0.14;
      state.flashColor = '#aef3ff';

      dealAreaDamage(zone, hero, hx, hy, 5.6, 95, {
        color: '#88f0ff', status: 'freeze', statusDur: 3.2, knockback: 4.0,
        sourceGx: hx, sourceGy: hy
      });
      state.zones.push({ kind: 'frost_ring', gx: hx, gy: hy, radius: 5.5, t: 0, dur: 1.8 });
      spawnVfxAnim('frost_nova', hx, hy, { size: 285, dur: 1.15, anchorY: 0.64, z: 0 });

      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        state.projectiles.push({
          kind: 'frost_shard',
          gx: hx + Math.cos(a) * 0.8,
          gy: hy + Math.sin(a) * 0.8,
          vx: Math.cos(a) * 14.5,
          vy: Math.sin(a) * 14.5,
          ang: a,
          life: 0.42, maxLife: 0.42,
          radius: 1.15,
          dmg: 42,
          hitIds: new Set()
        });
      }

      // Beat 2 (0.34s): 6 Hexagonal Ice Pillars erupt around cast center
      // Beat 3 (0.78s): Simultaneous Glacial Shatter (+35% Shatter bonus vs frozen targets + 12 shards)!
      const spikePts = [];
      for (let k = 0; k < 6; k++) {
        const a = baseAng + (k * Math.PI * 2) / 6;
        spikePts.push({ gx: hx + Math.cos(a) * 3.6, gy: hy + Math.sin(a) * 3.6, ang: a });
      }
      scheduleSequence([
        {
          at: 0.34,
          fn: (z, h) => {
            playSfx('skill_frost_nova');
            addShake(6.0, 0.16);
            for (const sp of spikePts) {
              addPillar(sp.gx, sp.gy, { kind: 'ice_spike', color: '#7ce8ff', color2: '#e8fcff', width: 22, height: 84, dur: 0.50 });
              addShockwave(sp.gx, sp.gy, 58, '#c8f8ff', 0.28, 2.8);
              dealAreaDamage(z, h, sp.gx, sp.gy, 2.2, 68, { color: '#9ef5ff', status: 'freeze', statusDur: 2.0, knockback: 1.5 });
            }
          }
        },
        {
          at: 0.78,
          fn: (z, h) => {
            playSfx('skill_omni_detonate');
            addShake(8.5, 0.24);
            state.flashAlpha = 0.18;
            state.flashColor = '#d6fbff';
            addShockwave(hx, hy, 185, '#e0fbff', 0.38, 5.5);
            const frozenTargets = gatherEnemiesInRadius(z, hx, hy, 6.4);
            for (const t of frozenTargets) {
              dealDirectTargetDamage(z, h, t, 145, { color: '#c8f8ff', forceCrit: true, shatter: true, knockback: 7.0 });
            }
            for (const sp of spikePts) {
              spawnParticles(sp.gx, sp.gy, 22, 6, '#c8f8ff', 190, 0.42, 3.2);
              for (const off of [-0.25, 0.25]) {
                const a = sp.ang + off;
                state.projectiles.push({
                  kind: 'frost_shard',
                  gx: sp.gx, gy: sp.gy,
                  vx: Math.cos(a) * 16, vy: Math.sin(a) * 16,
                  ang: a, life: 0.34, maxLife: 0.34, radius: 1.1, dmg: 38, hitIds: new Set()
                });
              }
            }
          }
        }
      ]);
    }

    // -----------------------------------------------------------------------
    // 7) MAGMA FISSURE — 7-Vent Line -> Y-Fork Split -> Reverse Volcanic Chain Detonation!
    // -----------------------------------------------------------------------
    else if (skillId === 'magma_fissure') {
      playSfx('skill_magma_fissure');
      addShake(6.5, 0.24);
      const sx = hero.gx, sy = hero.gy;
      const lineVents = [];
      for (let i = 0; i < 7; i++) {
        const distStep = 1.5 + i * 1.55;
        const fx = sx + nx * distStep;
        const fy = sy + ny * distStep;
        lineVents.push({ gx: fx, gy: fy });
        state.zones.push({
          kind: 'magma_vent',
          gx: fx, gy: fy,
          radius: 2.3,
          delay: i * 0.065,
          erupted: false,
          t: 0, dur: 3.8,
          tick: 0.48
        });
      }
      const tip = lineVents[lineVents.length - 1];
      const leftA = baseAng - 0.62, rightA = baseAng + 0.62;
      scheduleSequence([
        {
          at: 0.54,
          fn: (z, h) => {
            playSfx('skill_magma_fissure');
            addShake(6.0, 0.20);
            for (const a of [leftA, rightA]) {
              for (let k = 1; k <= 2; k++) {
                const fx = tip.gx + Math.cos(a) * (k * 1.9);
                const fy = tip.gy + Math.sin(a) * (k * 1.9);
                lineVents.push({ gx: fx, gy: fy });
                state.zones.push({
                  kind: 'magma_vent',
                  gx: fx, gy: fy,
                  radius: 2.4,
                  delay: (k - 1) * 0.08,
                  erupted: false,
                  t: 0, dur: 3.4,
                  tick: 0.48
                });
              }
            }
          }
        },
        {
          at: 0.96,
          fn: (z, h) => {
            playSfx('skill_meteor_impact_big');
            addShake(10.0, 0.30);
            state.flashAlpha = 0.20;
            state.flashColor = '#ff9248';
            // Reverse volcanic chain blast from tip back to hero!
            for (let k = lineVents.length - 1; k >= 0; k -= 2) {
              const v = lineVents[k];
              if (!spawnVfxAnim('magma_fissure', v.gx, v.gy, { size: 230, dur: 0.78, startFrame: 2, endFrame: 8, anchorY: 0.68, z: 0 })) addPillar(v.gx, v.gy, { kind: 'magma_column', color: '#ff591c', color2: '#ffe066', width: 28, height: 155, dur: 0.44 });
              addShockwave(v.gx, v.gy, 92, '#ff6b35', 0.32, 4.0);
              spawnParticles(v.gx, v.gy, 14, 8, '#ffe066', 180, 0.42, 3.2);
              dealAreaDamage(z, h, v.gx, v.gy, 2.8, 118, { color: '#ff9248', forceCrit: k === lineVents.length - 1, status: 'burn', statusDur: 3.8, knockback: 5.5 });
            }
          }
        }
      ]);
    }

    // -----------------------------------------------------------------------
    // 8) SOLAR CHAKRAM — Twin Butterfly Arcs -> Fused Giant Solar Disc -> Split Return!
    // -----------------------------------------------------------------------
    else if (skillId === 'solar_chakram') {
      playSfx('skill_solar_chakram');
      addShake(4.0, 0.16);
      const reach = Math.max(4.8, Math.min(9.5, dist));
      const apexGx = hero.gx + nx * reach;
      const apexGy = hero.gy + ny * reach;
      const startGx = hero.gx + nx * 0.6;
      const startGy = hero.gy + ny * 0.6;
      const perpX = -ny, perpY = nx;

      // Launch twin curved chakrams (left & right butterfly wings)
      [-1, 1].forEach((side) => {
        state.projectiles.push({
          kind: 'solar_chakram',
          gx: startGx, gy: startGy,
          startGx, startGy,
          apexGx, apexGy,
          perpX, perpY,
          curveSide: side,
          prog: 0,
          isLeader: side === 1,
          fusedBig: false,
          phase: 'out',
          spinT: 0, spinTick: 0,
          rot: 0,
          speed: 18.0,
          life: 3.8, maxLife: 3.8,
          radius: 1.7,
          dmgOut: 76,
          dmgBack: 108,
          hitIdsOut: new Set(),
          hitIdsBack: new Set()
        });
      });
    }

    // -----------------------------------------------------------------------
    // 9) VERDANT SANCTUARY — Instant Lotus Heal + 5s Homing Thorn Darts + Blossom Finisher!
    // -----------------------------------------------------------------------
    else if (skillId === 'verdant_sanctuary') {
      playSfx('skill_verdant');
      const hx = hero.gx, hy = hero.gy;
      addShockwave(hx, hy, 145, '#63e696', 0.45, 4.2);
      addShockwave(hx, hy, 85, '#c8ffd4', 0.32, 2.8);
      spawnParticles(hx, hy, 14, 22, '#8effb5', 145, 0.60, 3.2);

      // Beat 1: Immediate 15% HP & MP burst heal on cast
      if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
        const sr = window.SURVIVAL_REBUILD;
        sr.state.hp = Math.min(sr.getMaxHp(), sr.state.hp + Math.round(sr.getMaxHp() * 0.15));
        sr.state.stamina = Math.min(sr.getMaxStamina(), sr.state.stamina + 25);
      }
      state.mana = Math.min(state.maxMana, state.mana + Math.round(state.maxMana * 0.15));

      state.zones.push({
        kind: 'verdant_sanctuary',
        gx: hx, gy: hy,
        radius: 4.8,
        t: 0, dur: 5.0,
        tick: 0.45,
        blossomDone: false
      });
    }

    // -----------------------------------------------------------------------
    // 10) CYBER RAILGUN — 3 Accelerator Rings -> 2 Pilot Beams -> OMEGA Hyperbeam + Line Bolts!
    // -----------------------------------------------------------------------
    else if (skillId === 'cyber_railgun') {
      playSfx('skill_railgun_charge');
      const hx = hero.gx, hy = hero.gy;
      const beamLen = 17.5;
      // Beat 1: 3 Electromagnetic Accelerator Rings lining up along the firing rail
      for (let r = 1; r <= 3; r++) {
        addRing(hx + nx * (r * 2.2), hy + ny * (r * 2.2), {
          kind: 'railgun_ring', z: 18, r: 22 + r * 3, ang: baseAng, color: '#38f8ff', dur: 1.05
        });
      }
      spawnVfxAnim('cyber_railgun', hx + nx * 1.4, hy + ny * 1.4, { size: 165, dur: 0.72, startFrame: 0, endFrame: 5, z: 18 });
      // First rapid twin pilot beam
      state.beams.push({
        gx: hx, gy: hy, nx, ny,
        length: beamLen, width: 1.35,
        chargeDur: 0.22, fireDur: 0.30,
        dmg: 120, isOmega: false,
        t: 0, fired: false
      });

      // Beat 2 (0.34s) & Beat 3 (0.56s): Second pilot pulse -> OMEGA OVERCHARGE Hyperbeam + Line Lightning!
      scheduleSequence([
        {
          at: 0.34,
          fn: () => {
            playSfx('skill_railgun_charge');
            addShockwave(hx + nx * 1.2, hy + ny * 1.2, 115, '#ff5ee2', 0.26, 3.6, true);
            state.beams.push({
              gx: hx, gy: hy, nx, ny,
              length: beamLen + 1.5, width: 2.35,
              chargeDur: 0.22, fireDur: 0.56,
              dmg: 310, isOmega: true,
              t: 0, fired: false
            });
          }
        }
      ]);
    }

    // -----------------------------------------------------------------------
    // 11) HEAVENLY SWORD RAIN — 5 Portals -> 18 Golden Swords -> Colossal Skyblade Detonation!
    // -----------------------------------------------------------------------
    else if (skillId === 'sword_rain') {
      playSfx('skill_meteor_cast');
      addShake(5.5, 0.22);
      const tx = hero.gx + nx * Math.min(8.0, Math.max(2.5, dist));
      const ty = hero.gy + ny * Math.min(8.0, Math.max(2.5, dist));
      state.zones.push({ kind: 'sword_portal', gx: tx, gy: ty, radius: 5.2, t: 0, dur: 1.95 });
      spawnVfxAnim('sword_rain', tx, ty, { size: 300, dur: 1.25, startFrame: 0, endFrame: 4, anchorY: 0.72, z: 0 });

      const pinnedCoords = [];
      for (let i = 0; i < 18; i++) {
        const a = (i * 2.39996) + Math.random() * 0.35;
        const rr = 0.9 + Math.sqrt((i + 1) / 18) * 4.2;
        const sx = tx + Math.cos(a) * rr;
        const sy = ty + Math.sin(a) * rr;
        pinnedCoords.push({ gx: sx, gy: sy });
        state.swords.push({
          gx: sx, gy: sy,
          t: -i * 0.055,
          fallDur: 0.22,
          stickDur: 0.95,
          hit: false,
          giant: false,
          dmg: 54,
          radius: 2.0
        });
      }

      // Beat 3 (1.28s): Giant Sky-Splitting Sword drops dead-center & detonates all pinned swords!
      state.swords.push({
        gx: tx, gy: ty,
        t: -1.15,
        fallDur: 0.28,
        stickDur: 0.85,
        hit: false,
        giant: true,
        dmg: 265,
        radius: 5.4,
        pinnedCoords
      });
    }

    // -----------------------------------------------------------------------
    // 12) TWIN HELIX FIRE DRAGONS — 2 Intertwining Dragons -> Convergence Phoenix Nova + 8 Flares!
    // -----------------------------------------------------------------------
    else if (skillId === 'fire_dragon') {
      playSfx('skill_magma_fissure');
      addShake(8.0, 0.28);
      state.flashAlpha = 0.16;
      state.flashColor = '#ff7b3b';
      const perpX = -ny, perpY = nx;
      const sx = hero.gx + nx * 0.9, sy = hero.gy + ny * 0.9;
      spawnVfxAnim('fire_dragon', sx + nx * 1.2, sy + ny * 1.2, { size: 225, dur: 0.65, startFrame: 0, endFrame: 4, anchorY: 0.66, z: 0 });
      [0, Math.PI].forEach((phase, idx) => {
        state.dragons.push({
          baseGx: sx, baseGy: sy,
          gx: sx, gy: sy,
          nx, ny, perpX, perpY,
          helixPhase: phase,
          helixAmp: 1.55,
          traveled: 0,
          totalDist: 15.0,
          speed: 17.8,
          radius: 2.5,
          dmg: 165,
          isLeader: idx === 0,
          trail: [],
          emberTick: 0.08,
          hitIds: new Set()
        });
      });
    }

    // -----------------------------------------------------------------------
    // 13) CHRONO STASIS JUDGMENT — Freeze Dome -> 4 Automatic Chrono Slash Ticks -> Midnight Shatter!
    // -----------------------------------------------------------------------
    else if (skillId === 'chrono_dome') {
      playSfx('skill_frost_nova');
      addShake(5.5, 0.22);
      const tx = hero.gx + nx * Math.min(6.8, Math.max(1.0, dist));
      const ty = hero.gy + ny * Math.min(6.8, Math.max(1.0, dist));
      addShockwave(tx, ty, 162, '#5ef2ff', 0.42, 4.5);
      addShockwave(tx, ty, 115, '#ffd166', 0.34, 3.0);
      dealAreaDamage(zone, hero, tx, ty, 5.5, 65, {
        color: '#7ef4ff', status: 'freeze', statusDur: 3.4, knockback: 0
      });
      state.zones.push({
        kind: 'chrono_dome',
        gx: tx, gy: ty,
        radius: 5.5,
        t: 0, dur: 3.1,
        tick: 0.62,
        storedHits: 0
      });
    }

    // -----------------------------------------------------------------------
    // 14) VOID OCTAGRAM REND — X-Slash -> + Cross Slash (8-Star) -> 4 Piercing Void Beams!
    // -----------------------------------------------------------------------
    else if (skillId === 'void_cross') {
      playSfx('skill_omni_slash');
      addShake(7.0, 0.20);
      const tx = hero.gx + nx * Math.min(7.4, Math.max(2.0, dist));
      const ty = hero.gy + ny * Math.min(7.4, Math.max(2.0, dist));
      spawnVfxAnim('void_cross', tx, ty, { size: 285, dur: 0.96, startFrame: 0, endFrame: 8, z: 16 });
      // Beat 1: Colossal X-Rift + Pull
      state.slashes.push({ gx: tx, gy: ty, angle: Math.PI / 4,  len: 112, color: '#c77dff', t: 0, dur: 0.68 });
      state.slashes.push({ gx: tx, gy: ty, angle: -Math.PI / 4, len: 112, color: '#ff5ee2', t: 0, dur: 0.68 });
      addShockwave(tx, ty, 124, '#c77dff', 0.34, 4.2, true);
      spawnParticles(tx, ty, 18, 18, '#d99bff', 180, 0.42, 3.4);
      if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.applyBlackHolePull) {
        window.ADVENTURE_WORLD.applyBlackHolePull(zone, tx, ty, 6.0, 0.26, 2.0);
      }
      dealAreaDamage(zone, hero, tx, ty, 4.8, 115, { color: '#d59bff', knockback: 0 });

      // Beat 2 (0.28s): Overlay + Cross Rift -> 8-Point Void Star
      // Beat 3 (0.60s): Star Implodes -> Fires 4 Diagonal Void Beams!
      scheduleSequence([
        {
          at: 0.28,
          fn: (z, h) => {
            playSfx('skill_omni_slash');
            addShake(8.0, 0.22);
            state.slashes.push({ gx: tx, gy: ty, angle: 0,           len: 120, color: '#ff5ee2', t: 0, dur: 0.56 });
            state.slashes.push({ gx: tx, gy: ty, angle: Math.PI / 2, len: 120, color: '#9d4edd', t: 0, dur: 0.56 });
            addShockwave(tx, ty, 140, '#ff5ee2', 0.30, 4.5);
            dealAreaDamage(z, h, tx, ty, 5.0, 125, { color: '#ff85f2', critBonus: 0.25, knockback: 0 });
          }
        },
        {
          at: 0.60,
          fn: (z, h) => {
            playSfx('skill_omni_detonate');
            addShake(11.0, 0.30);
            state.flashAlpha = 0.22;
            state.flashColor = '#e2a8ff';
            addShockwave(tx, ty, 175, '#c77dff', 0.40, 6.0);
            spawnParticles(tx, ty, 18, 26, '#e2a8ff', 235, 0.48, 3.8);
            // 4 Diagonal Void Beams shooting out from the star center
            for (let b = 0; b < 4; b++) {
              const ba = Math.PI / 4 + b * (Math.PI / 2);
              state.beams.push({
                gx: tx, gy: ty,
                nx: Math.cos(ba), ny: Math.sin(ba),
                length: 7.5, width: 1.25,
                chargeDur: 0.02, fireDur: 0.34,
                dmg: 145, isVoid: true,
                t: 0, fired: false
              });
            }
            dealAreaDamage(z, h, tx, ty, 5.2, 165, { color: '#ff85f2', forceCrit: true, knockback: 7.5 });
          }
        }
      ]);
    }

    // -----------------------------------------------------------------------
    // 15) PRISMATIC SUPERNOVA — 3-Ring Orbital Charge -> 16 Rainbow Beams -> 6 Star Pillars!
    // -----------------------------------------------------------------------
    else if (skillId === 'supernova') {
      playSfx('skill_black_hole_open');
      const hx = hero.gx, hy = hero.gy;
      addShake(9.5, 0.40);
      state.vignetteDark = Math.max(state.vignetteDark, 0.62);
      addShockwave(hx, hy, 210, '#ffe066', 0.42, 4.8, true);
      addShockwave(hx, hy, 150, '#ff5ee2', 0.36, 3.6, true);
      // 3 Tilted Orbital Rings condensing around Hero
      addRing(hx, hy, { kind: 'supernova_orbit', z: 22, r: 78, ang: 0.2,  color: '#ffe066', dur: 0.95 });
      addRing(hx, hy, { kind: 'supernova_orbit', z: 22, r: 62, ang: -0.5, color: '#5ef2ff', dur: 0.95 });
      addRing(hx, hy, { kind: 'supernova_orbit', z: 22, r: 46, ang: 0.9,  color: '#ff5ee2', dur: 0.95 });

      state.zones.push({
        kind: 'supernova_core',
        gx: hx, gy: hy,
        radius: 10.0,
        t: 0, dur: 1.35,
        burstAt: 0.44,
        burstDone: false
      });

      // Beat 3 (0.82s -> 1.24s): 6 Cascading Prismatic Star Pillars erupt around the arena!
      const starCols = ['#ff5e7e', '#ffae42', '#ffe066', '#63e696', '#5ef2ff', '#c77dff'];
      const starSteps = [];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + 0.3;
        const px = hx + Math.cos(a) * 5.8;
        const py = hy + Math.sin(a) * 5.8;
        starSteps.push({
          at: 0.78 + k * 0.08,
          fn: (z, h) => {
            playSfx(k === 5 ? 'skill_meteor_impact_big' : 'skill_meteor_impact');
            spawnVfxAnim('supernova', px, py, { size: 190, dur: 0.52, startFrame: 3, endFrame: 8, z: 16 });
            addPillar(px, py, { kind: 'star_pillar', color: starCols[k], color2: '#ffffff', width: 32, height: 290, dur: 0.48 });
            addShockwave(px, py, 105, starCols[k], 0.34, 4.0);
            spawnParticles(px, py, 18, 12, starCols[k], 200, 0.44, 3.4);
            addShake(6.5, 0.16);
            dealAreaDamage(z, h, px, py, 3.4, 155, { color: starCols[k], forceCrit: true, rainbow: true, status: 'burn', statusDur: 2.5, knockback: 5.5 });
          }
        });
      }
      scheduleSequence(starSteps);
    }

    enforceVfxCaps();
    if (window.TUTORIAL_SYSTEM && window.TUTORIAL_SYSTEM.onSkillCast) window.TUTORIAL_SYSTEM.onSkillCast();
    renderSkillBar(true);
    return true;
  }

  // =========================================================================
  // UPDATE LOOP (Timeline Sequencer + Multi-Stage VFX Physics)
  // =========================================================================
  function update(dt, zone, hero) {
    if (!zone || !hero) {
      if (barEl) barEl.style.display = 'none';
      state.sequences.length = 0;
      return;
    }

    // Mana max & passive regen
    state.maxMana = getMaxMana();
    if (state.noCdInfMana) {
      state.mana = state.maxMana;
    } else if (state.mana < state.maxMana) {
      const ttMpReg = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? (window.TALENT_TREE.getStats().manaRegenBonus || 0) : 0;
      state.mana = Math.min(state.maxMana, state.mana + (7.5 + ttMpReg) * dt);
    }

    // Cooldowns
    for (const id of Object.keys(state.cooldowns)) {
      if (state.cooldowns[id] > 0) {
        state.cooldowns[id] = state.noCdInfMana ? 0 : Math.max(0, state.cooldowns[id] - dt);
      }
    }

    // Screen FX decay
    if (state.invulnT > 0) state.invulnT = Math.max(0, state.invulnT - dt);
    if (state.shakeT > 0) {
      state.shakeT = Math.max(0, state.shakeT - dt);
      if (state.shakeT <= 0) state.shakeMag = 0;
    }
    if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.4);
    if (state.vignetteDark > 0) state.vignetteDark = Math.max(0, state.vignetteDark - dt * 0.52);

    // 0) TIMELINE SEQUENCES (Drives all 3-stage action combos at 60+ FPS!)
    for (let i = state.sequences.length - 1; i >= 0; i--) {
      const seq = state.sequences[i];
      seq.t += dt;
      let allDone = true;
      for (let s = 0; s < seq.steps.length; s++) {
        const st = seq.steps[s];
        if (!st.done) {
          if (seq.t >= st.at) {
            st.done = true;
            try { st.fn(zone, hero); } catch (_) {}
          } else {
            allDone = false;
          }
        }
      }
      if (allDone) state.sequences.splice(i, 1);
    }

    // 1) PHANTOM OMNISLASH SEQUENCE (8 connected blinks -> pause -> rupture + Horizon Cleave!)
    if (state.omni) {
      const om = state.omni;
      om.timer -= dt;
      if (om.phase === 'slash' && om.timer <= 0) {
        if (om.step < om.targets.length) {
          const t = om.targets[om.step];
          const tx = t.ref ? t.ref.gx : t.gx;
          const ty = t.ref ? t.ref.gy : t.gy;
          const prevX = hero.gx, prevY = hero.gy;

          state.afterimages.push({ gx: prevX, gy: prevY, dir: hero.dir, color: '#ff5e7e', t: 0, dur: 0.45 });

          const offA = (om.step * 2.35) + 0.4;
          const destX = tx + Math.cos(offA) * 1.0;
          const destY = ty + Math.sin(offA) * 1.0;
          if (!state.hooks.zoneWalkable || state.hooks.zoneWalkable(zone, Math.round(destX), Math.round(destY))) {
            hero.gx = destX;
            hero.gy = destY;
          }

          // Crimson blink-tether line connecting jump from prev -> new position!
          state.lightnings.push({
            kind: 'slash_tether',
            x1: prevX, y1: prevY, z1: 18,
            x2: hero.gx, y2: hero.gy, z2: 18,
            color: '#ff4d79', widthMul: 1.1, t: 0, dur: 0.42
          });

          playSfx('skill_omni_slash');
          const slashAng = (om.step * 0.72) + Math.random() * 0.3;
          state.slashes.push({
            kind: 'omni_line',
            gx: tx, gy: ty,
            angle: slashAng, len: 78,
            color: om.step % 2 === 0 ? '#ff4d79' : '#ff99b6', t: 0, dur: 0.65
          });
          om.cuts.push({ gx: tx, gy: ty, target: t });
          if (!t.fake) {
            dealDirectTargetDamage(zone, hero, t, 64, { color: '#ff6e91', critBonus: 0.30, knockback: 1.2 });
          } else {
            dealAreaDamage(zone, hero, tx, ty, 2.3, 64, { color: '#ff6e91', critBonus: 0.30 });
          }
          spawnParticles(tx, ty, 16, 10, '#ff6e91', 165, 0.36, 3);
          addShake(4.8, 0.14);

          om.step++;
          om.timer = 0.072;
        } else {
          om.phase = 'detonate';
          om.timer = 0.24;
          state.vignetteDark = Math.max(state.vignetteDark, 0.56);
        }
      } else if (om.phase === 'detonate' && om.timer <= 0) {
        playSfx('skill_omni_detonate');
        addShake(12, 0.32);
        state.flashAlpha = 0.28;
        state.flashColor = '#ff5e7e';

        spawnVfxAnim('phantom_omnislash', om.centerGx, om.centerGy, { size: 320, dur: 0.58, startFrame: 5, endFrame: 8, z: 20 });
        // Screen-wide Horizon Cleave finisher slash across the battlefield center!
        state.slashes.push({
          kind: 'omni_line',
          gx: om.centerGx, gy: om.centerGy,
          angle: 0, len: 210,
          color: '#ff2a62', t: 0, dur: 0.52
        });

        const detonatedCoords = [];
        for (const c of om.cuts) {
          const cx = c.target && c.target.ref ? c.target.ref.gx : c.gx;
          const cy = c.target && c.target.ref ? c.target.ref.gy : c.gy;
          if (detonatedCoords.some((p) => Math.hypot(p.x - cx, p.y - cy) < 1.2)) continue;
          detonatedCoords.push({ x: cx, y: cy });
          addShockwave(cx, cy, 118, '#ff4d79', 0.36, 4.5);
          spawnParticles(cx, cy, 18, 18, '#ff85a2', 225, 0.46, 3.5);
          dealAreaDamage(zone, hero, cx, cy, 3.2, 155, { color: '#ff5e7e', forceCrit: true, knockback: 6.5 });
        }
        if (!state.hooks.zoneWalkable || state.hooks.zoneWalkable(zone, Math.round(om.returnGx), Math.round(om.returnGy))) {
          hero.gx = om.returnGx;
          hero.gy = om.returnGy;
        }
        state.omni = null;
      }
    }

    // 2) PROJECTILES (Gale, Gale Mega, Frost Shards, Twin/Fused Solar Chakrams, Homing Vine Darts)
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.life -= dt;

      if (pr.kind === 'solar_chakram') {
        pr.rot += dt * (pr.fusedBig ? 26 : 18);
        if (pr.phase === 'out') {
          pr.prog = Math.min(1, pr.prog + dt * 2.1);
          const arc = Math.sin(pr.prog * Math.PI) * 2.1 * (pr.curveSide || 1);
          pr.gx = pr.startGx + (pr.apexGx - pr.startGx) * pr.prog + pr.perpX * arc;
          pr.gy = pr.startGy + (pr.apexGy - pr.startGy) * pr.prog + pr.perpY * arc;
          if (pr.prog >= 1) {
            if (!pr.isLeader) {
              // Secondary disc merges into the leader to form Giant Solar Disc!
              state.projectiles.splice(i, 1);
              continue;
            }
            pr.gx = pr.apexGx; pr.gy = pr.apexGy;
            pr.phase = 'spin';
            pr.fusedBig = true;
            pr.radius = 2.6;
            pr.spinT = 0.72;
            pr.spinTick = 0;
            playSfx('skill_solar_chakram');
            addShockwave(pr.gx, pr.gy, 105, '#ffd166', 0.30, 4.2);
            addShake(5.5, 0.16);
          }
          const near = gatherEnemiesInRadius(zone, pr.gx, pr.gy, pr.radius);
          for (const e of near) {
            if (!pr.hitIdsOut.has(e.id)) {
              pr.hitIdsOut.add(e.id);
              dealDirectTargetDamage(zone, hero, e, pr.dmgOut, { color: '#ffd166', status: 'burn', statusDur: 2.5 });
              spawnParticles(e.gx, e.gy, 14, 6, '#ffe082', 135, 0.30, 2.6);
            }
          }
        } else if (pr.phase === 'spin') {
          pr.spinT -= dt;
          pr.spinTick -= dt;
          if (pr.spinTick <= 0) {
            pr.spinTick = 0.14;
            dealAreaDamage(zone, hero, pr.gx, pr.gy, 2.7, 52, { color: '#ffb74d', status: 'burn', statusDur: 2.5 });
            spawnParticles(pr.gx, pr.gy, 14, 6, '#ffd166', 145, 0.26, 2.8);
          }
          if (pr.spinT <= 0) {
            // Split back into 2 twin returning boomerangs + 6 solar flares!
            pr.phase = 'return';
            pr.fusedBig = false;
            pr.radius = 1.8;
            addShockwave(pr.gx, pr.gy, 120, '#fff0a6', 0.30, 3.8);
            spawnVfxAnim('solar_chakram', pr.gx, pr.gy, { size: 225, dur: 0.55, startFrame: 5, endFrame: 8, z: 16 });
            state.projectiles.push({
              kind: 'solar_chakram',
              gx: pr.gx, gy: pr.gy,
              startGx: pr.gx, startGy: pr.gy,
              apexGx: pr.gx, apexGy: pr.gy,
              perpX: pr.perpX, perpY: pr.perpY,
              curveSide: -1, prog: 1,
              isLeader: false, fusedBig: false,
              phase: 'return', spinT: 0, spinTick: 0, rot: pr.rot,
              speed: pr.speed, life: 2.0, maxLife: 2.0,
              radius: 1.8, dmgOut: pr.dmgOut, dmgBack: pr.dmgBack,
              hitIdsOut: new Set(), hitIdsBack: new Set()
            });
          }
        } else {
          const dx = hero.gx - pr.gx, dy = hero.gy - pr.gy;
          const d = Math.hypot(dx, dy);
          if (d <= 1.2 || pr.life <= 0) {
            addShockwave(hero.gx, hero.gy, 62, '#ffd166', 0.22, 2.4);
            spawnParticles(hero.gx, hero.gy, 14, 8, '#ffd166', 110, 0.25, 2.5);
            state.projectiles.splice(i, 1);
            continue;
          }
          const nxR = dx / d, nyR = dy / d;
          const curveBias = Math.min(1, d / 4.5) * 0.42 * (pr.curveSide || 1);
          pr.gx += (nxR - nyR * curveBias) * (pr.speed * 1.18) * dt;
          pr.gy += (nyR + nxR * curveBias) * (pr.speed * 1.18) * dt;
          const near = gatherEnemiesInRadius(zone, pr.gx, pr.gy, pr.radius + 0.2);
          for (const e of near) {
            if (!pr.hitIdsBack.has(e.id)) {
              pr.hitIdsBack.add(e.id);
              dealDirectTargetDamage(zone, hero, e, pr.dmgBack, { color: '#ffca3a', critBonus: 0.25, status: 'burn', statusDur: 3.0 });
              spawnParticles(e.gx, e.gy, 14, 8, '#fff0a6', 150, 0.32, 2.8);
            }
          }
        }
        if (Math.random() < 0.45) spawnParticles(pr.gx, pr.gy, 15, 1, '#ffd166', 50, 0.20, 2.4);
      } else if (pr.kind === 'vine_dart') {
        // Homing emerald dart steering toward its locked enemy!
        if (pr.target && pr.target.ref && (pr.target.ref.hp == null || pr.target.ref.hp > 0)) {
          const tgx = pr.target.ref.gx != null ? pr.target.ref.gx : pr.target.gx;
          const tgy = pr.target.ref.gy != null ? pr.target.ref.gy : pr.target.gy;
          const dx = tgx - pr.gx, dy = tgy - pr.gy;
          const d = Math.hypot(dx, dy) || 1;
          pr.vx += ((dx / d) * 18 - pr.vx) * Math.min(1, dt * 11);
          pr.vy += ((dy / d) * 18 - pr.vy) * Math.min(1, dt * 11);
        }
        pr.gx += pr.vx * dt;
        pr.gy += pr.vy * dt;
        const near = gatherEnemiesInRadius(zone, pr.gx, pr.gy, 1.35);
        if (near.length > 0) {
          dealDirectTargetDamage(zone, hero, near[0], pr.dmg, { color: '#7cffaa', knockback: 1.5 });
          spawnParticles(pr.gx, pr.gy, 14, 6, '#7cffaa', 110, 0.26, 2.4);
          state.projectiles.splice(i, 1);
          continue;
        }
      } else {
        pr.gx += pr.vx * dt;
        pr.gy += pr.vy * dt;
        if (Math.random() < 0.42) {
          const pCol = pr.kind === 'frost_shard' ? '#9ef5ff' : (pr.kind === 'fire_flare' ? '#ff9d2e' : (pr.kind === 'gale_mega' ? '#ffe680' : '#7cf7e4'));
          spawnParticles(pr.gx, pr.gy, 14, 1, pCol, 55, 0.22, pr.kind === 'gale_mega' ? 3.2 : 2.2);
        }
        const near = gatherEnemiesInRadius(zone, pr.gx, pr.gy, pr.radius);
        for (const e of near) {
          if (!pr.hitIds.has(e.id)) {
            pr.hitIds.add(e.id);
            const isMega = pr.kind === 'gale_mega';
            dealDirectTargetDamage(zone, hero, e, pr.dmg, {
              color: pr.kind === 'frost_shard' ? '#88f0ff' : (pr.kind === 'fire_flare' ? '#ff8a3d' : (isMega ? '#ffe680' : '#7cf7e4')),
              forceCrit: isMega,
              status: pr.kind === 'frost_shard' ? 'freeze' : (pr.kind === 'fire_flare' ? 'burn' : null),
              statusDur: 2.0,
              knockback: isMega ? 8.0 : (pr.kind === 'gale' ? 5.0 : 2.0)
            });
            spawnParticles(e.gx, e.gy, 14, isMega ? 12 : 6, pr.kind === 'frost_shard' ? '#b0f6ff' : '#9effef', 145, 0.30, 2.8);
          }
        }
      }

      if (pr.life <= 0) state.projectiles.splice(i, 1);
    }

    // 3) ZONES
    for (let i = state.zones.length - 1; i >= 0; i--) {
      const z = state.zones[i];
      z.t += dt;

      if (z.kind === 'volt_field') {
        z.tick -= dt;
        if (z.tick <= 0) {
          z.tick = 0.42;
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 36, { color: '#7ee0ff', status: 'shock', statusDur: 1.4 });
          spawnParticles(z.gx + (Math.random() - 0.5) * 2.5, z.gy + (Math.random() - 0.5) * 2.5, 10, 4, '#8ce0ff', 100, 0.26, 2.5);
        }
      } else if (z.kind === 'black_hole') {
        const lifeFrac = z.t / z.dur;
        state.vignetteDark = Math.max(state.vignetteDark, 0.34 * (1 - Math.abs(lifeFrac - 0.5) * 1.2));

        if (z.motes) {
          for (const m of z.motes) {
            m.ang += m.spd * dt * (1.2 + lifeFrac * 1.5);
            m.rad -= dt * (14 + lifeFrac * 26);
            if (m.rad < 16) m.rad = 56 + Math.random() * 44;
          }
        }

        z.pulseTimer -= dt;
        if (z.pulseTimer <= 0 && lifeFrac < 0.85) {
          z.pulseTimer = 0.40;
          addShockwave(z.gx, z.gy, 145, '#ff9d42', 0.34, 2.6, true);
        }

        // Periodic sweeping Relativistic Quasar Jets shooting out from opposite poles!
        z.jetTimer -= dt;
        if (z.jetTimer <= 0 && lifeFrac < 0.82) {
          z.jetTimer = 0.78;
          z.jetAng += 1.05;
          for (const dir of [0, Math.PI]) {
            const a = z.jetAng + dir;
            state.beams.push({
              gx: z.gx, gy: z.gy,
              nx: Math.cos(a), ny: Math.sin(a),
              length: 6.2, width: 1.05,
              chargeDur: 0.02, fireDur: 0.26,
              dmg: 58, isQuasar: true,
              t: 0, fired: false
            });
          }
        }

        if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.applyBlackHolePull) {
          window.ADVENTURE_WORLD.applyBlackHolePull(zone, z.gx, z.gy, z.radius, dt, 1.05);
        }
        if (window.TRAINING_DUMMY && window.TRAINING_DUMMY.applyBlackHolePull) {
          window.TRAINING_DUMMY.applyBlackHolePull(zone, z.gx, z.gy, z.radius, 1.05);
        }

        z.tick -= dt;
        if (z.tick <= 0 && lifeFrac < 0.90) {
          z.tick = 0.30;
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius * 0.88, 38, { color: '#ffae52', knockback: 0 });
        }

        // Twin Hawking Collapse Implosion!
        if (z.t >= z.dur && !z.collapsePlayed) {
          z.collapsePlayed = true;
          playSfx('skill_black_hole_collapse');
          addShake(14, 0.38);
          state.flashAlpha = 0.34;
          state.flashColor = '#ffd08a';
          addShockwave(z.gx, z.gy, 205, '#ff9d42', 0.44, 6.8);
          addShockwave(z.gx, z.gy, 155, '#a855f7', 0.36, 4.6);
          addShockwave(z.gx, z.gy, 100, '#ffffff', 0.24, 3.5);
          spawnParticles(z.gx, z.gy, 22, 34, '#ffae52', 260, 0.56, 4);
          spawnParticles(z.gx, z.gy, 22, 18, '#c084fc', 210, 0.48, 3.5);

          const targets = gatherEnemiesInRadius(zone, z.gx, z.gy, z.radius);
          for (const t of targets) {
            const d = Math.hypot(t.gx - z.gx, t.gy - z.gy);
            const bonusMul = d <= 3.4 ? 1.4 : 1.0;
            dealDirectTargetDamage(zone, hero, t, Math.round(255 * bonusMul), {
              color: d <= 3.4 ? '#ffe082' : '#ff9d42',
              forceCrit: d <= 3.4,
              knockback: 9.5
            });
          }
          // Aftershock Horizon Ripple 0.22s later!
          const bGx = z.gx, bGy = z.gy, bRad = z.radius;
          scheduleSequence([{
            at: 0.22,
            fn: (zn, hr) => {
              addShockwave(bGx, bGy, 230, '#c084fc', 0.38, 5.2);
              dealAreaDamage(zn, hr, bGx, bGy, bRad * 0.92, 95, { color: '#c084fc', knockback: 7.0 });
            }
          }]);
        }
      } else if (z.kind === 'crater') {
        z.tick -= dt;
        if (z.tick <= 0) {
          z.tick = 0.55;
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 45, { color: '#c88aff', status: 'burn', statusDur: 1.5 });
          spawnParticles(z.gx + (Math.random() - 0.5) * 3.0, z.gy + (Math.random() - 0.5) * 3.0, 6, 4, '#d9a7ff', 85, 0.36, 2.8);
        }
      } else if (z.kind === 'magma_vent') {
        if (!z.erupted && z.t >= z.delay) {
          z.erupted = true;
          addShockwave(z.gx, z.gy, 78, '#ff6b35', 0.30, 3.8);
          spawnVfxAnim('magma_fissure', z.gx, z.gy, { size: 155, dur: 0.72, anchorY: 0.68, z: 0 });
          spawnParticles(z.gx, z.gy, 10, 12, '#ff7b3a', 185, 0.44, 3.4);
          spawnParticles(z.gx, z.gy, 14, 6, '#ffd166', 145, 0.36, 2.6);
          addShake(4.2, 0.14);
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 86, {
            color: '#ff8a47', status: 'burn', statusDur: 3.5, knockback: 4.0
          });
        } else if (z.erupted) {
          z.tick -= dt;
          if (z.tick <= 0) {
            z.tick = 0.55;
            dealAreaDamage(zone, hero, z.gx, z.gy, z.radius * 0.85, 28, { color: '#ff7038', status: 'burn', statusDur: 1.8 });
            if (Math.random() < 0.55) spawnParticles(z.gx, z.gy, 6, 2, '#ff9248', 75, 0.30, 2.4);
          }
        }
      } else if (z.kind === 'verdant_sanctuary') {
        z.tick -= dt;
        if (z.tick <= 0) {
          z.tick = 0.50;
          const dHero = Math.hypot(hero.gx - z.gx, hero.gy - z.gy);
          if (dHero <= z.radius + 0.6) {
            if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
              const sr = window.SURVIVAL_REBUILD;
              sr.state.hp = Math.min(sr.getMaxHp(), sr.state.hp + 9);
              sr.state.stamina = Math.min(sr.getMaxStamina(), sr.state.stamina + 12);
            }
            state.mana = Math.min(state.maxMana, state.mana + 7);
            spawnParticles(hero.gx, hero.gy, 14, 5, '#7cffaa', 70, 0.40, 2.6);
          }
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 26, { color: '#63e696', knockback: 1.8 });

          // Fire up to 3 Homing Emerald Thorn Darts toward enemies within 9 tiles!
          const near = gatherEnemiesInRadius(zone, z.gx, z.gy, 9.5);
          for (let k = 0; k < Math.min(3, near.length); k++) {
            const tgt = near[k];
            const a = Math.atan2(tgt.gy - z.gy, tgt.gx - z.gx) + (k - 1) * 0.4;
            state.projectiles.push({
              kind: 'vine_dart',
              gx: z.gx + Math.cos(a) * 1.2,
              gy: z.gy + Math.sin(a) * 1.2,
              vx: Math.cos(a) * 14,
              vy: Math.sin(a) * 14,
              target: tgt,
              dmg: 42,
              life: 0.95, maxLife: 0.95,
              radius: 1.2,
              hitIds: new Set()
            });
          }
        }
        // Blossom Burst Finale right as the Sanctuary expires!
        if (z.t >= z.dur && !z.blossomDone) {
          z.blossomDone = true;
          playSfx('skill_verdant');
          addShockwave(z.gx, z.gy, 170, '#8effb5', 0.42, 4.8);
          spawnParticles(z.gx, z.gy, 16, 22, '#a8ffc4', 185, 0.50, 3.4);
          if (Math.hypot(hero.gx - z.gx, hero.gy - z.gy) <= z.radius + 1.5 && window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
            const sr = window.SURVIVAL_REBUILD;
            sr.state.hp = Math.min(sr.getMaxHp(), sr.state.hp + Math.round(sr.getMaxHp() * 0.12));
          }
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius + 1.2, 110, { color: '#8effb5', knockback: 7.5 });
        }
      } else if (z.kind === 'chrono_dome') {
        z.tick -= dt;
        if (z.tick <= 0 && z.t < z.dur - 0.15) {
          z.tick = 0.62;
          // Automatic temporal clock-tick slash on every frozen foe inside the dome!
          const inside = gatherEnemiesInRadius(zone, z.gx, z.gy, z.radius);
          if (inside.length > 0) playSfx('skill_omni_slash');
          addShockwave(z.gx, z.gy, z.radius * 18, '#ffd166', 0.24, 2.2);
          for (const e of inside) {
            z.storedHits = (z.storedHits || 0) + 1;
            state.slashes.push({ gx: e.gx, gy: e.gy, angle: Math.random() * Math.PI, len: 56, color: '#5ef2ff', t: 0, dur: 0.36 });
            dealDirectTargetDamage(zone, hero, e, 48, { color: '#7ef4ff', status: 'freeze', statusDur: 1.5, knockback: 0 });
          }
        }
        if (z.t >= z.dur) {
          playSfx('skill_black_hole_collapse');
          addShake(11.0, 0.34);
          state.flashAlpha = 0.26;
          state.flashColor = '#aef8ff';
          addShockwave(z.gx, z.gy, 195, '#5ef2ff', 0.44, 6.2);
          addShockwave(z.gx, z.gy, 140, '#ffd166', 0.34, 4.0);
          spawnParticles(z.gx, z.gy, 16, 28, '#8ef7ff', 220, 0.48, 3.6);
          const bonus = Math.min(180, (z.storedHits || 0) * 18);
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius + 0.9, 275 + bonus, { color: '#7ef4ff', forceCrit: true, shatter: true, knockback: 8.0 });
        }
      } else if (z.kind === 'supernova_core') {
        // Gentle orbital pull during 0.44s charge-up!
        if (!z.burstDone && window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.applyBlackHolePull) {
          window.ADVENTURE_WORLD.applyBlackHolePull(zone, z.gx, z.gy, z.radius, dt, 0.65);
        }
        if (!z.burstDone && z.t >= z.burstAt) {
          z.burstDone = true;
          playSfx('skill_meteor_impact_big');
          addShake(15.0, 0.45);
          state.flashAlpha = 0.40;
          state.flashColor = '#fff7d6';
          addShockwave(z.gx, z.gy, 285, '#ffe066', 0.56, 7.8);
          addShockwave(z.gx, z.gy, 220, '#ff5ee2', 0.46, 5.2);
          addShockwave(z.gx, z.gy, 160, '#5ef2ff', 0.36, 4.2);
          spawnParticles(z.gx, z.gy, 18, 32, '#ffe066', 280, 0.56, 4.0);
          spawnParticles(z.gx, z.gy, 18, 22, '#5ef2ff', 240, 0.50, 3.6);
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 430, { color: '#ffe066', forceCrit: true, rainbow: true, status: 'burn', statusDur: 3.0, knockback: 9.5 });
        }
      }

      if (z.t >= z.dur) state.zones.splice(i, 1);
    }

    // 3b) FALLING HEAVENLY SWORDS (18 Swords + Colossal Detonating Skyblade!)
    for (let i = state.swords.length - 1; i >= 0; i--) {
      const sw = state.swords[i];
      sw.t += dt;
      if (!sw.hit && sw.t >= sw.fallDur) {
        sw.hit = true;
        if (sw.giant) {
          playSfx('skill_meteor_impact_big');
          addShake(12.5, 0.36);
          state.flashAlpha = 0.28;
          state.flashColor = '#fff2a6';
          spawnVfxAnim('sword_rain', sw.gx, sw.gy, { size: 340, dur: 0.85, startFrame: 5, endFrame: 8, anchorY: 0.76, z: 0 });
          addPillar(sw.gx, sw.gy, { kind: 'holy_beam', color: '#ffe066', color2: '#ffffff', width: 48, height: 340, dur: 0.48 });
          addShockwave(sw.gx, sw.gy, 195, '#ffe066', 0.44, 6.5);
          addShockwave(sw.gx, sw.gy, 130, '#ffffff', 0.32, 4.0);
          spawnParticles(sw.gx, sw.gy, 16, 28, '#fff2b2', 240, 0.52, 4.0);
          dealAreaDamage(zone, hero, sw.gx, sw.gy, sw.radius, sw.dmg, { color: '#ffe066', forceCrit: true, knockback: 7.5 });
          // Detonate pinned swords in rings!
          if (sw.pinnedCoords) {
            for (let k = 0; k < sw.pinnedCoords.length; k += 3) {
              const pc = sw.pinnedCoords[k];
              addShockwave(pc.gx, pc.gy, 66, '#fff099', 0.28, 3.0);
              spawnParticles(pc.gx, pc.gy, 10, 4, '#ffe066', 140, 0.30, 2.6);
            }
          }
        } else {
          playSfx('chop');
          addShockwave(sw.gx, sw.gy, 48, '#ffe066', 0.22, 2.6);
          spawnParticles(sw.gx, sw.gy, 10, 5, '#fff099', 125, 0.30, 2.6);
          dealAreaDamage(zone, hero, sw.gx, sw.gy, sw.radius, sw.dmg, { color: '#ffe066', knockback: 1.5 });
        }
      }
      if (sw.t >= sw.fallDur + sw.stickDur) state.swords.splice(i, 1);
    }

    // 3c) TWIN HELIX BLAZING FIRE DRAGONS
    for (let i = state.dragons.length - 1; i >= 0; i--) {
      const dr = state.dragons[i];
      const step = dr.speed * dt;
      dr.traveled += step;
      const frac = Math.min(1, dr.traveled / dr.totalDist);
      // Taper helix down to 0 at start & end so both dragons converge cleanly into a Phoenix Nova!
      const env = Math.sin(frac * Math.PI);
      const offset = Math.sin(dr.traveled * 0.95 + (dr.helixPhase || 0)) * (dr.helixAmp || 1.4) * env;
      dr.gx = dr.baseGx + dr.nx * dr.traveled + dr.perpX * offset;
      dr.gy = dr.baseGy + dr.ny * dr.traveled + dr.perpY * offset;

      dr.trail.push({ gx: dr.gx, gy: dr.gy });
      if (dr.trail.length > 10) dr.trail.shift();
      dr.emberTick -= dt;
      if (dr.emberTick <= 0) {
        dr.emberTick = 0.095;
        spawnParticles(dr.gx, dr.gy, 16, 3, '#ff7b2b', 110, 0.32, 3.2);
        dealAreaDamage(zone, hero, dr.gx, dr.gy, dr.radius, Math.round(dr.dmg * 0.36), {
          color: '#ff6b35', status: 'burn', statusDur: 3.5, knockback: 5.5
        });
      }
      if (dr.traveled >= dr.totalDist) {
        if (dr.isLeader) {
          playSfx('skill_meteor_impact_big');
          addShake(11.0, 0.32);
          state.flashAlpha = 0.22;
          state.flashColor = '#ffae42';
          addShockwave(dr.gx, dr.gy, 165, '#ff5a2b', 0.40, 6.0);
          spawnVfxAnim('fire_dragon', dr.gx, dr.gy, { size: 310, dur: 0.75, startFrame: 4, endFrame: 8, anchorY: 0.56, z: 12 });
          addShockwave(dr.gx, dr.gy, 110, '#ffe066', 0.30, 3.8);
          spawnParticles(dr.gx, dr.gy, 18, 24, '#ffe066', 230, 0.48, 4.0);
          dealAreaDamage(zone, hero, dr.gx, dr.gy, 4.5, 240, {
            color: '#ff8533', forceCrit: true, status: 'burn', statusDur: 4.0, knockback: 8.5
          });
          // Spray 8 fiery dragon flares radially!
          for (let f = 0; f < 8; f++) {
            const fa = (f / 8) * Math.PI * 2;
            state.projectiles.push({
              kind: 'fire_flare',
              gx: dr.gx, gy: dr.gy,
              vx: Math.cos(fa) * 14.5, vy: Math.sin(fa) * 14.5,
              ang: fa, life: 0.42, maxLife: 0.42, radius: 1.35, dmg: 68, hitIds: new Set()
            });
          }
        }
        state.dragons.splice(i, 1);
      }
    }

    // 4) FALLING ASTRAL METEORS
    for (let i = state.meteors.length - 1; i >= 0; i--) {
      const m = state.meteors[i];
      m.t += dt;
      if (m.t >= m.fallDur) {
        playSfx(m.big ? 'skill_meteor_impact_big' : 'skill_meteor_impact');
        addShake(m.big ? 14 : 7.5, m.big ? 0.38 : 0.20);
        state.flashAlpha = m.big ? 0.36 : 0.14;
        state.flashColor = '#e2c2ff';
        addShockwave(m.landGx, m.landGy, m.big ? 210 : 112, '#c88aff', 0.46, m.big ? 6.8 : 3.8);
        spawnVfxAnim('astral_meteor', m.landGx, m.landGy, { size: m.big ? 330 : 195, dur: m.big ? 0.95 : 0.65, startFrame: 3, endFrame: 8, anchorY: 0.74, z: 0 });
        addShockwave(m.landGx, m.landGy, m.big ? 138 : 72, '#ff7ab6', 0.34, 3.6);
        if (m.big) {
          addPillar(m.landGx, m.landGy, { kind: 'star_pillar', color: '#c88aff', color2: '#ffffff', width: 54, height: 360, dur: 0.55 });
        }
        spawnParticles(m.landGx, m.landGy, 14, m.big ? 36 : 16, '#d59bff', m.big ? 255 : 170, 0.54, m.big ? 4.2 : 3.0);
        spawnParticles(m.landGx, m.landGy, 16, m.big ? 16 : 8, '#fff2b2', 190, 0.44, 3);

        dealAreaDamage(zone, hero, m.landGx, m.landGy, m.radius, m.dmg, {
          color: '#e0b3ff', forceCrit: m.big, status: 'burn', statusDur: 3.0, knockback: m.big ? 8.5 : 4.5
        });

        if (m.big) {
          state.zones.push({
            kind: 'crater',
            gx: m.landGx, gy: m.landGy,
            radius: 5.0, t: 0, dur: 4.5, tick: 0.45
          });
        }
        state.meteors.splice(i, 1);
      }
    }

    // 5) BEAMS (Cyber Railgun, Omega Hyperbeam, Void Star Beams, Quasar Jets)
    for (let i = state.beams.length - 1; i >= 0; i--) {
      const b = state.beams[i];
      b.t += dt;
      if (!b.fired && b.t >= b.chargeDur) {
        b.fired = true;
        if (!b.isQuasar && !b.isVoid) {
          playSfx('skill_railgun_fire');
          addShake(b.isOmega ? 13.5 : 8.0, b.isOmega ? 0.34 : 0.22);
          state.flashAlpha = b.isOmega ? 0.30 : 0.16;
          state.flashColor = b.isOmega ? '#ff99ff' : '#66f7ff';
          addShockwave(b.gx + b.nx * 0.8, b.gy + b.ny * 0.8, b.isOmega ? 130 : 88, b.isOmega ? '#ff5ee2' : '#38f8ff', 0.30, 4.5);
        }

        const midGx = b.gx + b.nx * (b.length * 0.5);
        const midGy = b.gy + b.ny * (b.length * 0.5);
        const candidates = gatherEnemiesInRadius(zone, midGx, midGy, b.length * 0.55 + 2.0);
        const beamCol = b.isVoid ? '#e2a8ff' : (b.isQuasar ? '#ffae52' : (b.isOmega ? '#ff85f2' : '#5ef8ff'));
        for (const e of candidates) {
          const rx = e.gx - b.gx;
          const ry = e.gy - b.gy;
          const proj = rx * b.nx + ry * b.ny;
          if (proj < -0.5 || proj > b.length + 0.8) continue;
          const perp = Math.abs(rx * (-b.ny) + ry * b.nx);
          if (perp <= b.width + 0.7) {
            dealDirectTargetDamage(zone, hero, e, b.dmg || 260, {
              color: beamCol, forceCrit: !!b.isOmega || !!b.isVoid, status: b.isVoid ? null : 'shock', statusDur: 2.5, knockback: b.isQuasar ? 1.5 : 7.5
            });
            spawnParticles(e.gx, e.gy, 18, 10, beamCol, 200, 0.40, 3.0);
          }
        }
        if (b.isOmega) {
          spawnVfxAnim('cyber_railgun', b.gx + b.nx * 5.5, b.gy + b.ny * 5.5, { size: 245, dur: 0.62, startFrame: 3, endFrame: 8, z: 18 });
          spawnVfxAnim('cyber_railgun', b.gx + b.nx * 11.5, b.gy + b.ny * 11.5, { size: 265, dur: 0.68, startFrame: 3, endFrame: 8, z: 18 });
        }
        // Crackling lightning arcs along the Omega Hyperbeam corridor!
        if (b.isOmega) {
          for (let s = 1; s <= 5; s++) {
            const p1x = b.gx + b.nx * (s * 3.1);
            const p1y = b.gy + b.ny * (s * 3.1);
            state.lightnings.push({
              kind: 'chain',
              x1: p1x, y1: p1y, z1: 18,
              x2: p1x + (Math.random() - 0.5) * 3.2, y2: p1y + (Math.random() - 0.5) * 3.2, z2: 8,
              color: s % 2 === 0 ? '#ff5ee2' : '#5ef2ff', t: 0, dur: 0.36
            });
            spawnParticles(p1x, p1y, 16, 4, '#66f7ff', 145, 0.32, 2.8);
          }
        }
      }
      if (b.t >= b.chargeDur + b.fireDur) state.beams.splice(i, 1);
    }

    // 6) VFX DECAY
    for (let i = state.vfxAnims.length - 1; i >= 0; i--) {
      const va = state.vfxAnims[i];
      va.t += dt;
      if (va.followHero && hero) { va.gx = hero.gx; va.gy = hero.gy; }
      if (va.t >= va.dur) state.vfxAnims.splice(i, 1);
    }
    for (let i = state.pillars.length - 1; i >= 0; i--) {
      state.pillars[i].t += dt;
      if (state.pillars[i].t >= state.pillars[i].dur) state.pillars.splice(i, 1);
    }
    for (let i = state.rings.length - 1; i >= 0; i--) {
      state.rings[i].t += dt;
      if (state.rings[i].t >= state.rings[i].dur) state.rings.splice(i, 1);
    }
    for (let i = state.lightnings.length - 1; i >= 0; i--) {
      state.lightnings[i].t += dt;
      if (state.lightnings[i].t >= state.lightnings[i].dur) state.lightnings.splice(i, 1);
    }
    for (let i = state.slashes.length - 1; i >= 0; i--) {
      state.slashes[i].t += dt;
      if (state.slashes[i].t >= state.slashes[i].dur) state.slashes.splice(i, 1);
    }
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      state.shockwaves[i].t += dt;
      if (state.shockwaves[i].t >= state.shockwaves[i].dur) state.shockwaves.splice(i, 1);
    }
    for (let i = state.afterimages.length - 1; i >= 0; i--) {
      state.afterimages[i].t += dt;
      if (state.afterimages[i].t >= state.afterimages[i].dur) state.afterimages.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.ox += p.vx * dt;
      p.oy += p.vy * dt;
      p.vy += p.gravity * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    const nowMs = performance.now();
    if (nowMs - lastBarRender >= 50) {
      lastBarRender = nowMs;
      renderSkillBar(false);
    }
  }


  // =========================================================================
  // WORLD-SPACE RENDERING (ZERO shadowBlur / ZERO per-frame gradients -> 60+ FPS!)
  // =========================================================================
  function drawLightningBolt(ctx, x1, y1, x2, y2, color, width, alpha, straight = false) {
    const segs = straight ? 2 : 6;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const jit = straight ? 2 : 16;
      pts.push({
        x: x1 + (x2 - x1) * f + (Math.random() - 0.5) * jit,
        y: y1 + (y2 - y1) * f + (Math.random() - 0.5) * (jit * 0.7)
      });
    }
    pts.push({ x: x2, y: y2 });

    ctx.strokeStyle = color;
    ctx.lineWidth = width * 2.4;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.5, width * 0.85);
    ctx.stroke();
    ctx.restore();
  }

  function drawBlackHoleSingularity(ctx, z, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    const p = gridToWorld(z.gx, z.gy);
    const groundY = getGroundScreenY(z.gx, z.gy, LAND_ELEV, 0);
    const cy = groundY - z.z;
    const lifeFrac = z.t / z.dur;

    // 49-frame 60 FPS Gargantua Singularity playback (0..2 open -> ping-pong 3..5 spin -> 6..8 Hawking collapse)!
    if (getSkillVfx('black_hole')) {
      let kfFloat;
      let sz = 270;
      if (lifeFrac < 0.16) {
        const of = lifeFrac / 0.16;
        kfFloat = of * 3.0;
        sz = 190 + of * 80;
      } else if (lifeFrac < 0.84) {
        // Smooth continuous ping-pong across keyframes 3..5 (12+ optical-flow frames!)
        const ping = 0.5 - 0.5 * Math.cos(now * 0.0065);
        kfFloat = 3.0 + ping * 2.0;
        sz = 265 + Math.sin(now * 0.012) * 14;
      } else {
        const cf = (lifeFrac - 0.84) / 0.16;
        kfFloat = 6.0 + cf * 2.0;
        sz = 290 + cf * 115;
      }
      drawVfxFrame(ctx, 'black_hole', kfFloat, p.wx, cy, sz, { anchorY: 0.52, keyframeSpace: true });
      return;
    }
    const grow = Math.min(1, z.t / 0.24);
    const collapse = lifeFrac > 0.85 ? Math.max(0.08, 1 - (lifeFrac - 0.85) / 0.15) : 1;
    const sc = grow * collapse;
    const coreR = 25 * sc;

    ctx.save();

    // 1) Ground shadow & gravitational suction vortex ellipse
    ctx.save();
    ctx.translate(p.wx, groundY);
    ctx.scale(1, 0.5);
    const bhGroundTex = getGlowTex('bh_ground', [
      [0, 'rgba(6, 2, 16, 0.88)'], [0.45, 'rgba(92, 32, 145, 0.42)'],
      [0.75, 'rgba(255, 130, 50, 0.16)'], [1, 'rgba(0, 0, 0, 0)']
    ]);
    const grR = 132 * sc;
    ctx.drawImage(bhGroundTex, -grR, -grR, grR * 2, grR * 2);

    ctx.rotate(now * 0.0045);
    ctx.strokeStyle = 'rgba(255, 162, 72, 0.48)';
    ctx.lineWidth = 2.2;
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      for (let step = 0; step < 16; step++) {
        const a = arm * (Math.PI * 2 / 3) + step * 0.30;
        const r = (116 - step * 5.8) * sc;
        const gx = Math.cos(a) * r, gy = Math.sin(a) * r;
        if (step === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 2) Back half of relativistic accretion disk
    ctx.save();
    ctx.translate(p.wx, cy);
    ctx.rotate(-0.22);
    ctx.scale(1, 0.36);
    const bhDiskTex = getGlowTex('bh_disk', [
      [0.25, 'rgba(255, 250, 232, 0.96)'], [0.46, 'rgba(255, 158, 66, 0.92)'],
      [0.72, 'rgba(218, 68, 42, 0.65)'], [0.90, 'rgba(138, 43, 226, 0.28)'], [1, 'rgba(0, 0, 0, 0)']
    ]);
    const dkR = 90 * sc;
    ctx.drawImage(bhDiskTex, 0, 0, 128, 64, -dkR, -dkR, dkR * 2, dkR);
    ctx.restore();

    // 3) Gravitational lensing Einstein ring (cached glow blit)
    ctx.save();
    ctx.translate(p.wx, cy);
    const bhLensTex = getGlowTex('bh_lens', [
      [0.45, 'rgba(255, 240, 200, 0.95)'], [0.64, 'rgba(255, 150, 56, 0.62)'],
      [0.85, 'rgba(168, 85, 247, 0.28)'], [1, 'rgba(0, 0, 0, 0)']
    ]);
    const lnR = coreR * 2.0;
    ctx.drawImage(bhLensTex, -lnR, -lnR, lnR * 2, lnR * 2);

    ctx.fillStyle = '#04020a';
    ctx.beginPath(); ctx.arc(0, 0, coreR, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#fff5dc';
    ctx.lineWidth = Math.max(1.5, 2.6 * sc);
    ctx.beginPath(); ctx.arc(0, 0, coreR + 1, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // 4) Front half of accretion disk
    ctx.save();
    ctx.translate(p.wx, cy);
    ctx.rotate(-0.22);
    ctx.scale(1, 0.36);
    ctx.drawImage(bhDiskTex, 0, 64, 128, 64, -dkR, 0, dkR * 2, dkR);
    ctx.strokeStyle = 'rgba(255, 245, 214, 0.85)';
    ctx.lineWidth = 3.0 * sc;
    ctx.beginPath(); ctx.arc(0, 0, coreR * 1.55, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.restore();

    // 5) Orbiting plasma motes
    if (z.motes) {
      for (const m of z.motes) {
        const mx = p.wx + Math.cos(m.ang) * m.rad * sc;
        const my = cy + Math.sin(m.ang) * m.rad * 0.38 * sc;
        ctx.fillStyle = m.col;
        ctx.fillRect(Math.round(mx), Math.round(my), m.size, m.size);
      }
    }

    ctx.restore();
  }

  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || !hero) return;
    const isNear = (gx, gy, pad = 42) => Math.abs(gx - hero.gx) <= pad && Math.abs(gy - hero.gy) <= pad;

    // 1) Ground Zones
    for (const z of state.zones) {
      if (z.kind === 'black_hole') continue;
      const p = gridToWorld(z.gx, z.gy);
      const sy = getGroundScreenY(z.gx, z.gy, LAND_ELEV, 0);
      const frac = Math.min(1, z.t / z.dur);

      ctx.save();
      ctx.translate(p.wx, sy);
      ctx.scale(1, 0.5);

      if (z.kind === 'volt_field') {
        const r = z.radius * 18;
        ctx.globalAlpha = (1 - frac) * 0.78;
        ctx.fillStyle = 'rgba(82, 184, 255, 0.22)';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#7ee0ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r, now * 0.0045, now * 0.0045 + Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.58, -now * 0.005, -now * 0.005 + Math.PI * 1.4); ctx.stroke();
      } else if (z.kind === 'meteor_seal') {
        const r = z.radius * 19;
        const alpha = Math.sin(Math.min(1, frac * 1.05) * Math.PI) * 0.92;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = 'rgba(130, 50, 210, 0.22)';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#d59bff'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        // Counter-rotating outer hexagram & inner star
        ctx.save();
        ctx.rotate(now * 0.0024);
        ctx.strokeStyle = '#ff85b3'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const x = Math.cos(a) * r * 0.86, y = Math.sin(a) * r * 0.86;
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath(); ctx.stroke();
        ctx.restore();
        ctx.rotate(-now * 0.0032);
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 + Math.PI / 6;
          const x = Math.cos(a) * r * 0.58, y = Math.sin(a) * r * 0.58;
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath(); ctx.stroke();
      } else if (z.kind === 'crater') {
        const r = z.radius * 17;
        ctx.globalAlpha = (1 - frac) * 0.85;
        const cTex = getGlowTex('crater', [[0, 'rgba(220, 140, 255, 0.65)'], [0.55, 'rgba(110, 32, 165, 0.45)'], [1, 'rgba(20, 10, 35, 0)']]);
        ctx.drawImage(cTex, -r, -r, r * 2, r * 2);
      } else if (z.kind === 'frost_ring') {
        const r = z.radius * 18;
        ctx.globalAlpha = (1 - frac) * 0.72;
        ctx.fillStyle = 'rgba(124, 232, 255, 0.24)';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c8f8ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      } else if (z.kind === 'magma_vent') {
        const r = z.radius * 17;
        if (!z.erupted) {
          ctx.globalAlpha = 0.78;
          ctx.strokeStyle = '#ff9248'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.globalAlpha = (1 - frac) * 0.85;
          const lTex = getGlowTex('magma', [[0, 'rgba(255, 224, 102, 0.85)'], [0.45, 'rgba(255, 92, 34, 0.62)'], [1, 'rgba(40, 10, 6, 0)']]);
          ctx.drawImage(lTex, -r, -r, r * 2, r * 2);
        }
      } else if (z.kind === 'verdant_sanctuary') {
        if (getSkillVfx('verdant_sanctuary')) {
          ctx.restore();
          let vf;
          if (frac < 0.14) vf = (frac / 0.14) * 3.0;
          else if (frac < 0.84) vf = 3.0 + (0.5 - 0.5 * Math.cos(now * 0.0042)) * 2.0;
          else vf = 6.0 + ((frac - 0.84) / 0.16) * 2.0;
          drawVfxFrame(ctx, 'verdant_sanctuary', vf, p.wx, sy, 260, { anchorY: 0.62, alpha: Math.min(1, (1 - frac) * 3.5), keyframeSpace: true });
          continue;
        }
        const r = z.radius * 18;
        ctx.globalAlpha = Math.min(1, (1 - frac) * 2.5) * 0.84;
        const vTex = getGlowTex('verdant', [[0, 'rgba(99, 230, 150, 0.36)'], [0.7, 'rgba(56, 200, 120, 0.16)'], [1, 'rgba(56, 200, 120, 0)']]);
        ctx.drawImage(vTex, -r, -r, r * 2, r * 2);
        ctx.strokeStyle = '#7cffaa'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        // Rotating 6-petal Emerald Lotus motif
        ctx.rotate(-now * 0.0018);
        ctx.strokeStyle = 'rgba(180, 255, 205, 0.82)'; ctx.lineWidth = 2.2;
        for (let pet = 0; pet < 6; pet++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.ellipse(r * 0.44, 0, r * 0.28, r * 0.12, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (z.kind === 'chrono_dome') {
        if (getSkillVfx('chrono_dome')) {
          ctx.restore();
          let cf;
          if (frac < 0.16) cf = (frac / 0.16) * 3.0;
          else if (frac < 0.82) cf = 3.0 + (0.5 - 0.5 * Math.cos(now * 0.0055)) * 1.4;
          else cf = 5.0 + ((frac - 0.82) / 0.18) * 3.0;
          drawVfxFrame(ctx, 'chrono_dome', cf, p.wx, sy, 290, { anchorY: 0.64, keyframeSpace: true });
          continue;
        }
        const r = z.radius * 18;
        ctx.globalAlpha = Math.min(1, (1 - frac) * 3.5) * 0.9;
        const cTex = getGlowTex('chrono', [[0, 'rgba(94, 242, 255, 0.30)'], [0.75, 'rgba(30, 110, 180, 0.18)'], [1, 'rgba(0,0,0,0)']]);
        ctx.drawImage(cTex, -r, -r, r * 2, r * 2);
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#7ef4ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.stroke();
        for (let t = 0; t < 12; t++) {
          const a = (t / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
          ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
          ctx.stroke();
        }
        ctx.strokeStyle = '#ffe699'; ctx.lineWidth = 3.2;
        const handA = frac * Math.PI * 6 - Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(handA) * r * 0.74, Math.sin(handA) * r * 0.74); ctx.stroke();
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(handA * 0.25) * r * 0.48, Math.sin(handA * 0.25) * r * 0.48); ctx.stroke();
      } else if (z.kind === 'sword_portal') {
        const r = z.radius * 18;
        ctx.globalAlpha = Math.sin(Math.min(1, frac) * Math.PI) * 0.78;
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, 0, r, now * 0.0035, now * 0.0035 + Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.42, -now * 0.004, -now * 0.004 + Math.PI * 1.5); ctx.stroke();
      } else if (z.kind === 'supernova_core') {
        if (getSkillVfx('supernova')) {
          ctx.restore();
          let sf;
          let sSz;
          if (!z.burstDone) {
            const ck = Math.min(1, z.t / Math.max(0.01, z.burstAt));
            sf = ck * 2.8;
            sSz = 220 + ck * 80;
          } else {
            const bk = Math.min(1, (z.t - z.burstAt) / Math.max(0.1, z.dur - z.burstAt));
            sf = 3.0 + bk * 5.0;
            sSz = 360 + bk * 110;
          }
          drawVfxFrame(ctx, 'supernova', sf, p.wx, sy - 16, sSz, { anchorY: 0.5, keyframeSpace: true });
          continue;
        }
        const r = z.radius * 18;
        if (!z.burstDone) {
          const k = z.t / z.burstAt;
          const cr = 38 * (1 - k * 0.52);
          ctx.globalAlpha = 0.92;
          const sTex = getGlowTex('snova_ch', [[0, 'rgba(255,255,255,0.95)'], [0.5, 'rgba(255,214,102,0.55)'], [1, 'rgba(0,0,0,0)']]);
          ctx.drawImage(sTex, -cr * 2.6, -cr * 2.6, cr * 5.2, cr * 5.2);
        } else {
          const k = (z.t - z.burstAt) / Math.max(0.1, z.dur - z.burstAt);
          ctx.globalAlpha = Math.max(0, 1 - k);
          const sTex = getGlowTex('snova_b', [[0, 'rgba(255,255,255,0.92)'], [0.35, 'rgba(255,214,102,0.55)'], [0.7, 'rgba(255,94,226,0.30)'], [1, 'rgba(0,0,0,0)']]);
          const br = r * (0.35 + k * 0.88);
          ctx.drawImage(sTex, -br, -br, br * 2, br * 2);
          // 16 Rotating Prismatic Rainbow Star Beams!
          for (let b = 0; b < 16; b++) {
            const a = (b / 16) * Math.PI * 2 + k * 1.15;
            ctx.strokeStyle = `hsl(${(b * 22.5 + now * 0.35) % 360}, 100%, 72%)`;
            ctx.lineWidth = (1 - k) * 9.5 + 1.5;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // 2) Afterimages
    for (const af of state.afterimages) {
      const p = gridToWorld(af.gx, af.gy);
      const sy = getGroundScreenY(af.gx, af.gy, LAND_ELEV, 0);
      ctx.save();
      ctx.globalAlpha = (1 - af.t / af.dur) * 0.55;
      ctx.fillStyle = af.color;
      ctx.beginPath();
      ctx.ellipse(p.wx, sy - 16, 10, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3) Shockwaves
    for (const sw of state.shockwaves) {
      const p = gridToWorld(sw.gx, sw.gy);
      const sy = getGroundScreenY(sw.gx, sw.gy, LAND_ELEV, 0);
      const k = sw.t / sw.dur;
      const rad = sw.inward ? sw.maxR * (1 - k * 0.88) : sw.maxR * (0.15 + k * 0.85);
      ctx.save();
      ctx.translate(p.wx, sy);
      ctx.scale(1, 0.5);
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lw * (1 - k * 0.45);
      ctx.beginPath(); ctx.arc(0, 0, Math.max(2, rad), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // 3b) 3D Accelerator & Orbital Rings
    for (const rg of state.rings) {
      const p = gridToWorld(rg.gx, rg.gy);
      const sy = getGroundScreenY(rg.gx, rg.gy, LAND_ELEV, 0) - rg.z;
      const k = rg.t / rg.dur;
      ctx.save();
      ctx.translate(p.wx, sy);
      if (rg.kind === 'supernova_orbit') {
        ctx.rotate(rg.ang + k * 3.8);
        const rad = rg.r * (1 - k * 0.65);
        ctx.globalAlpha = Math.sin(Math.min(1, k) * Math.PI) * 0.92;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 3.0;
        ctx.beginPath(); ctx.ellipse(0, 0, Math.max(4, rad), Math.max(2, rad * 0.36), 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.rotate(rg.ang);
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.9;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.ellipse(0, 0, rg.r * 0.38, rg.r, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4) Black Hole Singularities
    for (const z of state.zones) {
      if (z.kind === 'black_hole') {
        drawBlackHoleSingularity(ctx, z, gridToWorld, getGroundScreenY, LAND_ELEV, now);
      }
    }

    // 4b) Rising / Falling Elemental Pillars (Ice Spikes, Magma Columns, Star/Holy Beams)
    for (const pl of state.pillars) {
      const p = gridToWorld(pl.gx, pl.gy);
      const sy = getGroundScreenY(pl.gx, pl.gy, LAND_ELEV, 0);
      const k = pl.t / pl.dur;
      ctx.save();
      if (pl.kind === 'ice_spike') {
        const rise = Math.min(1, k * 4.5);
        const fade = k > 0.72 ? Math.max(0, 1 - (k - 0.72) / 0.28) : 1;
        const h = pl.height * rise;
        const hw = pl.width * 0.5;
        ctx.globalAlpha = fade * 0.94;
        ctx.fillStyle = pl.color;
        ctx.beginPath();
        ctx.moveTo(p.wx - hw, sy);
        ctx.lineTo(p.wx, sy - h);
        ctx.lineTo(p.wx + hw, sy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pl.color2;
        ctx.beginPath();
        ctx.moveTo(p.wx - hw * 0.38, sy);
        ctx.lineTo(p.wx, sy - h * 0.92);
        ctx.lineTo(p.wx + hw * 0.15, sy);
        ctx.closePath();
        ctx.fill();
      } else {
        const fade = Math.max(0, 1 - k);
        const w = pl.width * (1 - k * 0.45);
        ctx.globalAlpha = fade * 0.88;
        ctx.fillStyle = pl.color;
        ctx.fillRect(Math.round(p.wx - w / 2), Math.round(sy - pl.height), Math.round(w), pl.height);
        ctx.fillStyle = pl.color2;
        ctx.fillRect(Math.round(p.wx - w * 0.24), Math.round(sy - pl.height), Math.round(w * 0.48), pl.height);
        // Base cached glow
        const gTex = getGlowTex('pl_base', [[0, 'rgba(255,255,255,0.85)'], [0.5, 'rgba(255,230,140,0.4)'], [1, 'rgba(0,0,0,0)']]);
        ctx.drawImage(gTex, Math.round(p.wx - w * 1.4), Math.round(sy - w * 0.7), Math.round(w * 2.8), Math.round(w * 1.4));
      }
      ctx.restore();
    }

    // 5) Projectiles (Gale, Gale Mega, Frost Shards, Twin/Fused Solar Chakrams, Vine Darts, Fire Flares)
    for (const pr of state.projectiles) {
      const p = gridToWorld(pr.gx, pr.gy);
      const sy = getGroundScreenY(pr.gx, pr.gy, LAND_ELEV, 0) - 16;
      ctx.save();
      ctx.translate(p.wx, sy);

      if (pr.kind === 'gale' || pr.kind === 'gale_mega') {
        const isMega = pr.kind === 'gale_mega';
        const v1 = gridToWorld(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1);
        const v1y = getGroundScreenY(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1, LAND_ELEV, 0) - 16;
        const sa = Math.atan2(v1y - sy, v1.wx - p.wx);
        if (getSkillVfx('gale_crescent')) {
          ctx.restore();
          const gf = isMega
            ? (5.0 + (0.5 - 0.5 * Math.cos(now * 0.016)) * 1.4)
            : (1.0 + (0.5 - 0.5 * Math.cos(now * 0.018)) * 2.0);
          drawVfxFrame(ctx, 'gale_crescent', gf, p.wx, sy, isMega ? 155 : 92, { rot: sa, alpha: Math.min(1, pr.life * 3), keyframeSpace: true });
          continue;
        }
        ctx.rotate(sa);
        if (isMega) ctx.scale(1.85, 1.85);
        ctx.globalAlpha = Math.min(1, pr.life * 3);
        ctx.strokeStyle = isMega ? '#ffe066' : '#2dc4b6'; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(-9, 0, 24, -0.92, 0.92); ctx.stroke();
        ctx.strokeStyle = isMega ? '#9effef' : '#b6fff6'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(-7, 0, 24, -0.82, 0.82); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(-5, 0, 24, -0.65, 0.65); ctx.stroke();
      } else if (pr.kind === 'frost_shard') {
        const v1 = gridToWorld(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1);
        const v1y = getGroundScreenY(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1, LAND_ELEV, 0) - 16;
        ctx.rotate(Math.atan2(v1y - sy, v1.wx - p.wx));
        ctx.fillStyle = '#7ce8ff';
        ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -5); ctx.lineTo(-4, 0); ctx.lineTo(-8, 5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-2, -1.5, 11, 3);
      } else if (pr.kind === 'vine_dart') {
        const v1 = gridToWorld(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1);
        const v1y = getGroundScreenY(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1, LAND_ELEV, 0) - 16;
        ctx.rotate(Math.atan2(v1y - sy, v1.wx - p.wx));
        ctx.fillStyle = '#38d97c';
        ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-7, -4); ctx.lineTo(-3, 0); ctx.lineTo(-7, 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#d4ffe4'; ctx.fillRect(-2, -1, 9, 2);
      } else if (pr.kind === 'fire_flare') {
        ctx.fillStyle = '#ff5a2b';
        ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      } else if (pr.kind === 'solar_chakram') {
        if (getSkillVfx('solar_chakram')) {
          ctx.restore();
          const sf = pr.fusedBig
            ? (4.0 + (0.5 - 0.5 * Math.cos(now * 0.018)) * 1.3)
            : (1.0 + (0.5 - 0.5 * Math.cos(now * 0.020)) * 2.0);
          drawVfxFrame(ctx, 'solar_chakram', sf, p.wx, sy, pr.fusedBig ? 148 : 88, { rot: pr.rot, keyframeSpace: true });
          continue;
        }
        if (pr.fusedBig) ctx.scale(1.65, 1.65);
        ctx.rotate(pr.rot);
        ctx.strokeStyle = pr.fusedBig ? '#ff6b2b' : '#ff9f1c'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fff0a6'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffd166';
        const blades = pr.fusedBig ? 6 : 4;
        for (let b = 0; b < blades; b++) {
          ctx.rotate((Math.PI * 2) / blades);
          ctx.beginPath(); ctx.moveTo(16, -4); ctx.lineTo(28, 0); ctx.lineTo(16, 4); ctx.closePath(); ctx.fill();
        }
      }
      ctx.restore();
    }

    // 6) Rifts & Slashes
    for (const sl of state.slashes) {
      const p = gridToWorld(sl.gx, sl.gy);
      const sy = getGroundScreenY(sl.gx, sl.gy, LAND_ELEV, 0) - 18;
      const k = sl.t / sl.dur;
      ctx.save();
      ctx.translate(p.wx, sy);
      ctx.rotate(sl.angle);
      ctx.globalAlpha = Math.max(0, 1 - k * 0.85);
      const w = (1 - k * 0.5) * 9;
      ctx.fillStyle = sl.color;
      ctx.beginPath();
      ctx.moveTo(-sl.len, 0); ctx.lineTo(0, -w); ctx.lineTo(sl.len, 0); ctx.lineTo(0, w);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-sl.len * 0.82, 0); ctx.lineTo(0, -w * 0.35); ctx.lineTo(sl.len * 0.82, 0); ctx.lineTo(0, w * 0.35);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // 7) Falling Astral Meteors (Zero per-frame createLinearGradient -> crisp cached glow + tapered tail!)
    const metGlow = getGlowTex('meteor_glow', [[0, 'rgba(255,245,255,0.95)'], [0.42, 'rgba(200,138,255,0.68)'], [1, 'rgba(120,40,210,0)']]);
    for (const m of state.meteors) {
      const lp = gridToWorld(m.landGx, m.landGy);
      const ly = getGroundScreenY(m.landGx, m.landGy, LAND_ELEV, 0);
      if (m.t > -0.35) {
        const prog = Math.max(0, Math.min(1, m.t / m.fallDur));
        ctx.save();
        ctx.translate(lp.wx, ly);
        ctx.scale(1, 0.5);
        ctx.fillStyle = `rgba(22, 12, 36, ${0.25 + prog * 0.5})`;
        ctx.beginPath(); ctx.arc(0, 0, (22 + prog * 40) * m.size, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 94, 126, 0.82)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, m.radius * 16, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (m.t >= 0) {
        const prog = Math.min(1, m.t / m.fallDur);
        const zH = (1 - prog) * (m.big ? 440 : 320);
        const mx = lp.wx + (1 - prog) * 105;
        const my = ly - zH;
        const rad = 18 * m.size;
        ctx.save();
        // Fast 2-layer tapered comet tail (zero gradient allocation!)
        ctx.strokeStyle = 'rgba(175, 92, 255, 0.58)';
        ctx.lineWidth = rad * 1.45;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 62, my - 138); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 224, 255, 0.86)';
        ctx.lineWidth = rad * 0.65;
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 34, my - 76); ctx.stroke();

        ctx.drawImage(metGlow, mx - rad * 2.2, my - rad * 2.2, rad * 4.4, rad * 4.4);
        ctx.fillStyle = '#c88aff';
        ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(mx - rad * 0.2, my - rad * 0.2, rad * 0.45, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // 8) Lightning Bolts & Omnislash Blink Tethers
    for (const l of state.lightnings) {
      const p1 = gridToWorld(l.x1, l.y1);
      const y1 = getGroundScreenY(l.x1, l.y1, LAND_ELEV, 0) - l.z1;
      const p2 = gridToWorld(l.x2, l.y2);
      const y2 = getGroundScreenY(l.x2, l.y2, LAND_ELEV, 0) - l.z2;
      const alpha = Math.max(0, 1 - l.t / l.dur);
      const baseW = (l.kind === 'pillar' ? 6.2 : 3.5) * (l.widthMul || 1.0);
      drawLightningBolt(ctx, p1.wx, y1, p2.wx, y2, l.color, baseW, alpha, l.kind === 'slash_tether');
    }

    // 9) Beams (Railgun, Omega Hyperbeam, Void Star Beams, Quasar Jets)
    for (const b of state.beams) {
      const p1 = gridToWorld(b.gx, b.gy);
      const y1 = getGroundScreenY(b.gx, b.gy, LAND_ELEV, 0) - 18;
      const p2 = gridToWorld(b.gx + b.nx * b.length, b.gy + b.ny * b.length);
      const y2 = getGroundScreenY(b.gx + b.nx * b.length, b.gy + b.ny * b.length, LAND_ELEV, 0) - 18;
      ctx.save();
      ctx.lineCap = 'round';
      if (!b.fired) {
        const k = b.t / b.chargeDur;
        ctx.strokeStyle = b.isOmega ? `rgba(255, 94, 226, ${0.4 + k * 0.6})` : `rgba(56, 248, 255, ${0.35 + k * 0.65})`;
        ctx.lineWidth = (b.isOmega ? 3 : 2) + k * 5;
        ctx.beginPath(); ctx.moveTo(p1.wx, y1); ctx.lineTo(p2.wx, y2); ctx.stroke();
              } else {
        const k = (b.t - b.chargeDur) / b.fireDur;
        const alpha = Math.max(0, 1 - k);
        const wMul = b.isOmega ? 1.55 : (b.isQuasar ? 0.65 : (b.isVoid ? 0.85 : 1.0));
        const cOuter = b.isVoid ? '#9d4edd' : (b.isQuasar ? '#ff6a2b' : (b.isOmega ? '#ff2a85' : '#00b4d8'));
        const cMid = b.isVoid ? '#e2a8ff' : (b.isQuasar ? '#ffe082' : (b.isOmega ? '#5ef2ff' : '#66f7ff'));
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = cOuter;
        ctx.lineWidth = (1 - k * 0.45) * 34 * wMul;
        ctx.beginPath(); ctx.moveTo(p1.wx, y1); ctx.lineTo(p2.wx, y2); ctx.stroke();
        ctx.strokeStyle = cMid;
        ctx.lineWidth = (1 - k * 0.45) * 18 * wMul;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = (1 - k * 0.45) * 7 * wMul;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 9b) Falling Heavenly Swords (18 Regular + Giant Skyblade!)
    for (const sw of state.swords) {
      if (sw.t < 0) continue;
      const p = gridToWorld(sw.gx, sw.gy);
      const gy = getGroundScreenY(sw.gx, sw.gy, LAND_ELEV, 0);
      const fallP = Math.min(1, sw.t / sw.fallDur);
      const zH = (1 - fallP) * (sw.giant ? 380 : 260);
      const fade = sw.hit ? Math.max(0, 1 - (sw.t - sw.fallDur) / sw.stickDur) : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.wx, gy - zH);
      if (sw.giant) ctx.scale(2.4, 2.4);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(-3, -34, 6, 28);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -32, 3, 24);
      ctx.fillStyle = '#d6a25e';
      ctx.fillRect(-9, -36, 18, 4);
      ctx.fillRect(-2, -43, 4, 8);
      ctx.beginPath(); ctx.moveTo(-3, -6); ctx.lineTo(3, -6); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // 9c) Twin Helix Blazing Fire Dragons
    for (const dr of state.dragons) {
      ctx.save();
      for (let t = 0; t < dr.trail.length; t++) {
        const pt = dr.trail[t];
        const tp = gridToWorld(pt.gx, pt.gy);
        const ty = getGroundScreenY(pt.gx, pt.gy, LAND_ELEV, 0) - 22;
        const frac = (t + 1) / dr.trail.length;
        const rad = 8 + frac * 14;
        ctx.globalAlpha = frac * 0.72;
        ctx.fillStyle = t % 2 === 0 ? '#ff4518' : '#ff9d2e';
        ctx.beginPath(); ctx.arc(tp.wx, ty, rad, 0, Math.PI * 2); ctx.fill();
      }
      const hp = gridToWorld(dr.gx, dr.gy);
      const hy = getGroundScreenY(dr.gx, dr.gy, LAND_ELEV, 0) - 24;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ff2a00';
      ctx.beginPath(); ctx.arc(hp.wx, hy, 21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffae2b';
      ctx.beginPath(); ctx.arc(hp.wx, hy, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff5be';
      ctx.beginPath(); ctx.arc(hp.wx - 4, hy - 3, 3.5, 0, Math.PI * 2); ctx.arc(hp.wx + 4, hy - 3, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 9d) 49-Frame (60 FPS Sub-Frame Interpolated) Pixel-Art Skill VFX Animations!
    for (let i = 0; i < state.vfxAnims.length; i++) {
      const va = state.vfxAnims[i];
      if (va.t < 0 || !isNear(va.gx, va.gy, 44)) continue;
      const p = gridToWorld(va.gx, va.gy);
      const sy = getGroundScreenY(va.gx, va.gy, LAND_ELEV, 0) - va.z;
      const k = Math.max(0, Math.min(1, va.t / Math.max(0.01, va.dur)));
      const kfFloat = va.startFrame + k * Math.max(0.01, va.endFrame - va.startFrame);
      drawVfxFrame(ctx, va.skillId, kfFloat, p.wx, sy, va.size, {
        anchorY: va.anchorY,
        rot: va.rot,
        scaleX: va.scaleX,
        scaleY: va.scaleY,
        alpha: va.alpha,
        additive: va.additive,
        keyframeSpace: true
      });
    }

    // 10) Particles (Batched tiny fillRect -> ultra fast 60+ FPS!)
    for (const pt of state.particles) {
      if (!isNear(pt.gx, pt.gy, 34)) continue;
      const p = gridToWorld(pt.gx, pt.gy);
      const sy = getGroundScreenY(pt.gx, pt.gy, LAND_ELEV, 0);
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(p.wx + pt.ox), Math.round(sy + pt.oy), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  function renderScreen(ctx, canvas) {
    if (state.vignetteDark > 0.01) {
      ctx.save();
      const vTex = getGlowTex('scr_vig', [[0.35, 'rgba(6, 2, 16, 0)'], [1, 'rgba(6, 2, 18, 0.85)']]);
      ctx.globalAlpha = Math.min(0.85, state.vignetteDark);
      ctx.drawImage(vTex, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    if (state.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillStyle = state.flashColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  }

  function getShakeOffset() {
    if (state.shakeT <= 0 || state.shakeMag <= 0) return { x: 0, y: 0 };
    const m = state.shakeMag * Math.min(1, state.shakeT * 5);
    return { x: (Math.random() - 0.5) * m * 2, y: (Math.random() - 0.5) * m * 1.4 };
  }

  // =========================================================================
  // 5-SLOT SKILL BAR DOM (Z / X / C / V / R)
  // =========================================================================
  function ensureSkillBar() {
    if (barEl) return barEl;
    barEl = document.createElement('div');
    barEl.id = 'hero-skill-bar';
    barEl.innerHTML = `
      <div class="hs-bar-inner" id="hs-bar-inner"></div>
      <div class="hs-dev-pill" id="hs-dev-pill" style="display:none;">⚡ 0s CD • ∞ MP</div>
    `;
    document.body.appendChild(barEl);

    tooltipEl = document.createElement('div');
    tooltipEl.id = 'hero-skill-tooltip';
    document.body.appendChild(tooltipEl);

    barEl.addEventListener('mousedown', (e) => e.stopPropagation());
    barEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = e.target.closest('[data-hs-slot]');
      if (!btn) return;
      const idx = Number(btn.dataset.hsSlot);
      const zone = state.hooks.getZone ? state.hooks.getZone() : null;
      const hero = state.hooks.getHero ? state.hooks.getHero() : null;
      if (zone && hero) castSlot(idx, zone, hero);
    });

    barEl.addEventListener('mouseover', (e) => {
      const btn = e.target.closest('[data-hs-slot]');
      if (!btn) return;
      const idx = Number(btn.dataset.hsSlot);
      const sk = SKILL_MAP[state.loadout[idx]];
      if (!sk || !tooltipEl) return;
      const keyLbl = getSlotKeyLabel(idx);
      const rect = btn.getBoundingClientRect();
      tooltipEl.innerHTML = `
        <div class="hst-head">
          <span class="hst-name" style="color:${sk.color}">[${keyLbl}] ${tr(sk.vi, sk.en)}</span>
          <span class="hst-tag">${tr(sk.tagVi, sk.tagEn)}</span>
        </div>
        <div class="hst-stats">💧 ${sk.mana} MP &nbsp;•&nbsp; ⏱ ${sk.cd.toFixed(1)}s &nbsp;•&nbsp; ⚔ ${tr(sk.dmgTextVi, sk.dmgTextEn)}</div>
        <div class="hst-desc">${tr(sk.descVi, sk.descEn)}</div>
        <div class="hst-combo">💡 ${tr(sk.comboVi, sk.comboEn)}</div>
      `;
      tooltipEl.style.display = 'block';
      const tw = tooltipEl.offsetWidth || 270;
      const left = Math.max(12, Math.min(window.innerWidth - tw - 12, rect.left + rect.width / 2 - tw / 2));
      tooltipEl.style.left = left + 'px';
      tooltipEl.style.bottom = (window.innerHeight - rect.top + 10) + 'px';
    });

    barEl.addEventListener('mouseout', (e) => {
      const to = e.relatedTarget;
      if (!to || !barEl.contains(to)) {
        if (tooltipEl) tooltipEl.style.display = 'none';
      }
    });

    buildSkillBarSlots();
    return barEl;
  }

  function buildSkillBarSlots() {
    if (!barEl) return;
    const host = barEl.querySelector('#hs-bar-inner');
    if (!host) return;
    host.innerHTML = state.loadout.map((id, idx) => {
      const sk = SKILL_MAP[id] || SKILLS[idx];
      const keyLbl = getSlotKeyLabel(idx);
      const src = getSkillIconSrc(sk);
      return `
        <button type="button" class="hs-slot" data-hs-slot="${idx}" style="--hs-col:${sk.color}">
          <span class="hs-key">${keyLbl}</span>
          <img class="hs-icon" src="${src}" alt="${sk.en}" draggable="false" />
          <span class="hs-mana">${sk.mana}</span>
          <div class="hs-cd-mask" id="hs-cd-mask-${idx}"></div>
          <span class="hs-cd-txt" id="hs-cd-txt-${idx}"></span>
        </button>
      `;
    }).join('');
  }

  function renderSkillBar(rebuild = false) {
    const el = ensureSkillBar();
    const inZone = document.body.classList.contains('in-zone')
      && !document.body.classList.contains('on-title')
      && !document.body.classList.contains('ui-hidden');
    el.style.display = inZone ? 'flex' : 'none';
    if (!inZone) {
      if (tooltipEl) tooltipEl.style.display = 'none';
      return;
    }

    if (rebuild) buildSkillBarSlots();

    const devPill = el.querySelector('#hs-dev-pill');
    if (devPill) devPill.style.display = state.noCdInfMana ? 'inline-flex' : 'none';

    for (let idx = 0; idx < 5; idx++) {
      const id = state.loadout[idx];
      const sk = SKILL_MAP[id];
      const btn = el.querySelector(`[data-hs-slot="${idx}"]`);
      if (!btn || !sk) continue;

      const keyEl = btn.querySelector('.hs-key');
      if (keyEl) keyEl.textContent = getSlotKeyLabel(idx);

      const cd = state.noCdInfMana ? 0 : (state.cooldowns[id] || 0);
      const unlocked = isSkillUnlocked(id);
      const lowMana = !state.noCdInfMana && state.mana < sk.mana;
      btn.classList.toggle('is-cd', cd > 0.02);
      btn.classList.toggle('low-mana', lowMana);
      btn.classList.toggle('is-locked', !unlocked);

      const mask = btn.querySelector(`#hs-cd-mask-${idx}`);
      const txt = btn.querySelector(`#hs-cd-txt-${idx}`);
      if (mask) {
        const pct = cd > 0.02 ? Math.min(100, (cd / sk.cd) * 100) : 0;
        mask.style.height = pct.toFixed(1) + '%';
      }
      if (txt) {
        txt.textContent = !unlocked ? '🔒' : (cd > 0.05 ? cd.toFixed(1) : '');
      }
    }
  }

  load();

  if (window.KEYBINDS && window.KEYBINDS.onChange) {
    window.KEYBINDS.onChange(() => renderSkillBar(true));
  }
  if (window.I18N && window.I18N.onChange) {
    window.I18N.onChange(() => renderSkillBar(true));
  }

  window.HERO_SKILLS = {
    SKILLS,
    SKILL_MAP,
    SLOT_ACTIONS,
    DEFAULT_LOADOUT,
    state,
    load,
    save,
    getMaxMana,
    getSkillIconSrc,
    getSlotKeyLabel,
    isSkillUnlocked,
    equipSkill,
    toggleDevUnlockAll,
    toggleNoCdInfMana,
    setAimGrid,
    castSlot,
    castSkillById,
    update,
    renderWorld,
    renderScreen,
    getShakeOffset,
    renderSkillBar,
    isInvulnerable: () => state.invulnT > 0,
    registerHooks(h) { Object.assign(state.hooks, h || {}); }
  };
})();

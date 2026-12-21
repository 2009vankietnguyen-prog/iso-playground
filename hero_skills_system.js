(() => {
  'use strict';

  /**
   * HERO 10-SKILL COMBAT & MANA SYSTEM (hero_skills_system.js — window.HERO_SKILLS)
   * - 10 distinct active skills with icons from assets/skills/skill_*.png (via GAME_ASSETS.skills)
   *   including Gargantua Singularity Black Hole with relativistic accretion disk, gravitational
   *   lensing halo, orbital spaghettification pull, DoT crush & Hawking collapse implosion.
   * - Unified 5-slot Skill Bar (Z / X / C / V / R — rebindable via KEYBINDS) + Mana Pool & Regen.
   * - Full combat wiring: Wild Monsters (ADVENTURE_WORLD), 6 Castle Bosses (BOSS_SYSTEM),
   *   and Immortal Training Dummies + Live DPS Meter (TRAINING_DUMMY).
   * - Unlock progression + DEV_UNLOCK_ALL toggle + 0s CD & Infinite Mana test mode.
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
      tagVi: 'ĐỘT KÍCH / XUYÊN THẤU',
      tagEn: 'DASH / PIERCING',
      element: 'wind',
      color: '#5cd6c8',
      cd: 3.5,
      mana: 18,
      unlockLv: 1,
      unlockVi: 'Mở sẵn từ đầu',
      unlockEn: 'Starter Skill',
      dmgTextVi: '3 × 62–78 Dame + Đẩy lùi',
      dmgTextEn: '3 × 62–78 DMG + Knockback',
      descVi: 'Lướt nhanh về hướng con trỏ và chém ra 3 lưỡi kiếm gió trăng khuyết xuyên toàn bộ kẻ địch, để lại tàn ảnh và đẩy lùi mục tiêu.',
      descEn: 'Dash toward the cursor and unleash 3 piercing wind crescents that slice through all enemies with knockback.',
      comboVi: 'Mở giao tranh hoặc né chiêu Boss cực nhanh, xuyên sạch cả hàng quái.',
      comboEn: 'Great opener or gap closer; slices through entire monster lines.'
    },
    {
      id: 'volt_chain',
      iconKey: 'skill_volt_chain',
      vi: 'Lôi Động Cửu Thiên',
      en: 'Volt Chain Judgment',
      tagVi: 'SÉT LAN / KHỐNG CHẾ',
      tagEn: 'CHAIN LIGHTNING / SHOCK',
      element: 'lightning',
      color: '#52b8ff',
      cd: 5.5,
      mana: 26,
      unlockLv: 3,
      unlockVi: 'Đạt Cấp 3',
      unlockEn: 'Reach Level 3',
      dmgTextVi: '125 + 5×74 Sét Lan + Tê Liệt',
      dmgTextEn: '125 + 5×74 Chain + Shock',
      descVi: 'Triệu hồi trụ thiên lôi giáng xuống điểm ngắm, phóng tia sét nảy liên hoàn tối đa 5 mục tiêu và tạo vùng điện trường giật tê 3 giây.',
      descEn: 'Strike the cursor with a thunder pillar that chains across up to 5 targets and leaves a 3s shock field.',
      comboVi: 'Thả thẳng vào tâm Hố Đen Kỳ Dị khi quái bị kéo dồn lại để giật toàn bộ!',
      comboEn: 'Drop straight into a Black Hole vortex to electrocute the entire cluster!'
    },
    {
      id: 'black_hole',
      iconKey: 'skill_black_hole',
      vi: 'Hố Đen Kỳ Dị',
      en: 'Gargantua Singularity',
      tagVi: 'HỐ ĐEN / HÚT & SỤP ĐỔ',
      tagEn: 'SINGULARITY / PULL & IMPLODE',
      element: 'gravity',
      color: '#ff9d42',
      cd: 8.0,
      mana: 36,
      unlockLv: 10,
      unlockVi: 'Đạt Cấp 10 hoặc hạ 2 Boss',
      unlockEn: 'Reach Level 10 or defeat 2 Bosses',
      dmgTextVi: 'Nghiền DoT + 245 Nổ Sụp Đổ',
      dmgTextEn: 'Crush DoT + 245 Hawking Collapse',
      descVi: 'Xé toạc không gian tạo Hố Đen kèm đĩa bồi tụ rực lửa và thấu kính hấp dẫn. Xoáy hút mọi kẻ địch & bù nhìn, kéo giãn spaghettification, nghiền nát rồi sụp đổ nổ bức xạ Hawking!',
      descEn: 'Tear open a Gargantua Black Hole with accretion disk and lensing halo. Spirals enemies inward with spaghettification stretch before collapsing in a Hawking blast.',
      comboVi: 'Kẻ địch bị kéo sát lõi nhận thêm +40% sát thương sụp đổ — nối cùng Lôi Động hoặc Thiên Thạch cực cháy!',
      comboEn: 'Enemies near the core take +40% collapse damage — chain into Volt Chain or Meteor!'
    },
    {
      id: 'phantom_omnislash',
      iconKey: 'skill_phantom_omnislash',
      vi: 'Ảnh Kiếm Liên Hoàn',
      en: 'Phantom Omnislash',
      tagVi: 'TỐC BIẾN / KẾT LIỄU',
      tagEn: 'BLINK / FINISHER',
      element: 'shadow',
      color: '#ff5e7e',
      cd: 9.0,
      mana: 40,
      unlockLv: 8,
      unlockVi: 'Đạt Cấp 8 hoặc hạ Boss Rừng Ngọc',
      unlockEn: 'Reach Level 8 or defeat Woods Boss',
      dmgTextVi: '6 Nhát Chí Mạng + Nổ Xé Không Gian',
      dmgTextEn: '6 Blink Strikes + Delayed Rupture',
      descVi: 'Hóa tia chớp đỏ tốc biến chém liên hoàn 6 nhát qua các kẻ địch quanh vùng ngắm (bất tử khi chém), sau đó toàn bộ vết cắt đồng loạt phát nổ lần 2!',
      descEn: 'Become a crimson flash, blinking 6 times across targets near the cursor (invulnerable) before every rift detonates simultaneously.',
      comboVi: 'Dồn sát thương đơn mục tiêu cực gắt lên Boss hoặc dọn gọn đàn quái.',
      comboEn: 'Massive single-target burst on Bosses or rapid multi-target cleanup.'
    },
    {
      id: 'astral_meteor',
      iconKey: 'skill_astral_meteor',
      vi: 'Thiên Thạch Pha Lê',
      en: 'Astral Meteor Ruin',
      tagVi: 'CHIÊU CUỐI (ULTIMATE)',
      tagEn: 'ULTIMATE / CATACLYSM',
      element: 'astral',
      color: '#c88aff',
      cd: 13.0,
      mana: 55,
      unlockLv: 15,
      unlockVi: 'Đạt Cấp 15 hoặc hạ 3 Boss',
      unlockEn: 'Reach Level 15 or defeat 3 Bosses',
      dmgTextVi: '140 + 145 + 375 AoE + Hố Cháy',
      dmgTextEn: '140 + 145 + 375 AoE + Burning Crater',
      descVi: 'Khai mở Đồ Trận 2 tầng làm tối bầu trời, gọi 3 khối Thiên Thạch Pha Lê lao xuống địa chấn và để lại hố nứt thiêu đốt 4 giây.',
      descEn: 'Open a twin astral seal that darkens the sky and calls down 3 crystal meteors, leaving a scorching crater for 4 seconds.',
      comboVi: 'Chiêu cuối hủy diệt toàn màn hình — combo sau Hố Đen Kỳ Dị là sạch bãi!',
      comboEn: 'Screen-shaking ultimate — follow up a Black Hole pull for total annihilation.'
    },
    {
      id: 'frost_nova',
      iconKey: 'skill_frost_nova',
      vi: 'Băng Phong Bạo Khởi',
      en: 'Frost Nova',
      tagVi: 'ĐÓNG BĂNG / PHÒNG THỦ',
      tagEn: 'FREEZE / CROWD CONTROL',
      element: 'frost',
      color: '#7ce8ff',
      cd: 6.0,
      mana: 24,
      unlockLv: 1,
      unlockVi: 'Mở sẵn từ đầu',
      unlockEn: 'Starter Skill',
      dmgTextVi: '115 AoE + Đóng Băng 2.8s',
      dmgTextEn: '115 AoE + Freeze 2.8s',
      descVi: 'Kích nổ vòng sóng băng quanh Hero, đóng băng toàn bộ kẻ địch trong bán kính 5.5 ô và bắn tỏa 10 mảnh tinh thể băng sắc lẹm.',
      descEn: 'Detonate an icy shockwave around Hero, freezing nearby foes for 2.8s and spraying 10 piercing crystal shards.',
      comboVi: 'Cứu nguy cực tốt khi bị quái vây kín, đóng băng rồi xả combo thoải mái.',
      comboEn: 'Lifesaver when surrounded; locks enemies solid for free follow-ups.'
    },
    {
      id: 'magma_fissure',
      iconKey: 'skill_magma_fissure',
      vi: 'Địa Liệt Dung Nham',
      en: 'Magma Fissure',
      tagVi: 'THIÊU ĐỐT / ĐƯỜNG THẲNG',
      tagEn: 'LINE ERUPTION / BURN',
      element: 'fire',
      color: '#ff6b35',
      cd: 7.0,
      mana: 30,
      unlockLv: 6,
      unlockVi: 'Đạt Cấp 6 hoặc hạ Boss Lò Cao',
      unlockEn: 'Reach Level 6 or defeat Foundry Boss',
      dmgTextVi: '5 Cột Nham 95 + Cháy 3.5s',
      dmgTextEn: '5 Eruptions × 95 + Burn 3.5s',
      descVi: 'Đập mạnh mặt đất xé toạc khe dung nham dài 9 ô về hướng trỏ chuột, phun 5 cột nham thạch liên tiếp và để lại rãnh lửa thiêu đốt.',
      descEn: 'Shatter the earth into a 9-tile volcanic fissure toward the cursor with 5 sequential magma eruptions and a burning trail.',
      comboVi: 'Chặn đường lao vào của quái và rỉa máu Boss cực thấm.',
      comboEn: 'Punishes charging enemies and stacks heavy burn DoT on Bosses.'
    },
    {
      id: 'solar_chakram',
      iconKey: 'skill_solar_chakram',
      vi: 'Nhật Luân Hồi Toàn',
      en: 'Solar Chakram',
      tagVi: 'BOOMERANG / 2 LƯỢT CẮT',
      tagEn: 'BOOMERANG / MULTI-HIT',
      element: 'solar',
      color: '#ffd166',
      cd: 5.0,
      mana: 22,
      unlockLv: 5,
      unlockVi: 'Đạt Cấp 5 hoặc hạ Boss Kim Tự Tháp',
      unlockEn: 'Reach Level 5 or defeat Pyramid Boss',
      dmgTextVi: '90 Đi + 115 Về + Thiêu Đốt',
      dmgTextEn: '90 Out + 115 Return + Burn',
      descVi: 'Phóng Nhật Luân rực cháy xoay tít xuyên qua kẻ địch đến điểm ngắm, xoáy chém 3 nhịp tại chỗ rồi bay vòng ngược lại về tay Hero.',
      descEn: 'Hurl a blazing golden chakram that pierces outward, spins fiercely at the apex, then boomerangs back to Hero.',
      comboVi: 'Di chuyển ngang khi Nhật Luân bay về để quét chéo thêm cả nhóm quái mới!',
      comboEn: 'Strafe sideways on the return arc to curve the blade through extra foes!'
    },
    {
      id: 'verdant_sanctuary',
      iconKey: 'skill_verdant_sanctuary',
      vi: 'Thánh Vực Trường Sinh',
      en: 'Verdant Sanctuary',
      tagVi: 'HỒI MÁU / HỖ TRỢ',
      tagEn: 'HEAL / SANCTUARY ZONE',
      element: 'nature',
      color: '#63e696',
      cd: 11.0,
      mana: 32,
      unlockLv: 2,
      unlockVi: 'Đạt Cấp 2',
      unlockEn: 'Reach Level 2',
      dmgTextVi: '+16 HP/s & +12 MP/s • 45 Dame/s',
      dmgTextEn: '+16 HP/s & +12 MP/s • 45 DMG/s',
      descVi: 'Triệu hồi trận đồ sinh mệnh lục bảo dưới chân Hero trong 5 giây: hồi máu & thể lực liên tục cho bản thân đồng thời đốt rễ gai lên kẻ địch đứng trong vòng.',
      descEn: 'Conjure an emerald life sanctuary for 5s, regenerating HP & Stamina while punishing enemies inside with radiant thorns.',
      comboVi: 'Bật ngay giữa trận Boss để trụ đường và xả thêm nhiều kỹ năng hơn.',
      comboEn: 'Drop mid-Boss fight to sustain HP and refuel Mana for extended combos.'
    },
    {
      id: 'cyber_railgun',
      iconKey: 'skill_cyber_railgun',
      vi: 'Siêu Pháo Quang Tử',
      en: 'Cyber Railgun',
      tagVi: 'TIA LASER / XUYÊN BẢN ĐỒ',
      tagEn: 'HYPERBEAM / LONG RANGE',
      element: 'cyber',
      color: '#38f8ff',
      cd: 9.5,
      mana: 42,
      unlockLv: 12,
      unlockVi: 'Đạt Cấp 12 hoặc hạ Boss Đô Thị Neon',
      unlockEn: 'Reach Level 12 or defeat Cyber Boss',
      dmgTextVi: '290 Sát Thương Xuyên Thẳng + Tê Liệt',
      dmgTextEn: '290 Piercing Hyperbeam + Shock',
      descVi: 'Khóa tọa độ quang tử trong 0.24 giây rồi khai hỏa chùm tia siêu pháo neon xuyên thẳng 16 ô theo hướng trỏ chuột, giật tê và thổi bay mọi mục tiêu.',
      descEn: 'Lock photon coordinates for 0.24s, then fire a 16-tile piercing neon hyperbeam that shocks and obliterates everything in line.',
      comboVi: 'Đứng xa căn thẳng hàng quái hoặc bắn xuyên tâm Hố Đen cực đã tay!',
      comboEn: 'Snipe entire lanes from afar or pierce straight through a Black Hole!'
    },
    {
      id: 'sword_rain',
      iconKey: 'skill_sword_rain',
      vi: 'Vạn Kiếm Quy Tông',
      en: 'Heavenly Sword Rain',
      tagVi: 'MƯA KIẾM / XUYÊN GIÁP',
      tagEn: 'SWORD RAIN / AOE BARRAGE',
      element: 'holy',
      color: '#ffe066',
      cd: 7.5,
      mana: 34,
      unlockLv: 6,
      unlockVi: 'Đạt Cấp 6',
      unlockEn: 'Reach Level 6',
      dmgTextVi: '12 Kiếm Vàng × 65 Dame + Ghim Đất',
      dmgTextEn: '12 Golden Swords × 65 DMG + Pin',
      descVi: 'Mở 3 cổng ánh sáng trên không tại điểm ngắm, trút xuống 12 thanh thánh kiếm vàng liên hoàn xuyên giáp và ghim chặt xuống mặt đất.',
      descEn: 'Open 3 golden sky portals over the target area, raining 12 piercing golden swords down in rapid succession.',
      comboVi: 'Combo cực mạnh sau khi dùng Hố Đen Kỳ Dị gom quái vào một điểm!',
      comboEn: 'Devastating follow-up right after Gargantua Singularity groups enemies!'
    },
    {
      id: 'fire_dragon',
      iconKey: 'skill_fire_dragon',
      vi: 'Hỏa Long Bạo Xung',
      en: 'Blazing Dragon Charge',
      tagVi: 'TRIỆU HỒI / XUNG KÍCH',
      tagEn: 'SUMMON / FLAME CHARGE',
      element: 'fire',
      color: '#ff5a2b',
      cd: 8.5,
      mana: 38,
      unlockLv: 8,
      unlockVi: 'Đạt Cấp 8 hoặc hạ Boss Lò Cao',
      unlockEn: 'Reach Level 8 or defeat Foundry Boss',
      dmgTextVi: '240 Xung Kích + Đẩy Lùi + Thiêu Đốt',
      dmgTextEn: '240 Dragon Impact + Knockback + Burn',
      descVi: 'Triệu hồi Hỏa Long đỏ rực lao xé gió 14 ô theo hướng trỏ chuột, hất tung toàn bộ quái trên đường đi và để lại vệt lửa thiêu đốt.',
      descEn: 'Summon a fierce crimson fire dragon surging 14 tiles along your aim, knocking enemies back and scorching the ground.',
      comboVi: 'Đẩy lùi đám quái đông đang áp sát cực kỳ an toàn!',
      comboEn: 'Clears entire charging packs while scorching everything in its path!'
    },
    {
      id: 'chrono_dome',
      iconKey: 'skill_chrono_dome',
      vi: 'Thời Gian Ngưng Đọng',
      en: 'Chrono Stasis Dome',
      tagVi: 'KHỐNG CHẾ / NỔ TÍCH DỒN',
      tagEn: 'TIME FREEZE / DELAYED BURST',
      element: 'chrono',
      color: '#5ef2ff',
      cd: 12.0,
      mana: 44,
      unlockLv: 10,
      unlockVi: 'Đạt Cấp 10 hoặc hạ Boss Thành Băng',
      unlockEn: 'Reach Level 10 or defeat Frost Boss',
      dmgTextVi: 'Đóng Băng 3.2s + 260 Nổ Thời Không',
      dmgTextEn: '3.2s Time Freeze + 260 Chrono Burst',
      descVi: 'Mở lồng đồng hồ ma pháp rộng 5.2 ô đóng băng hoàn toàn quái trong vùng 3.2 giây, sau đó vỡ tung gây sát thương chí mạng cực lớn.',
      descEn: 'Deploy a 5.2-tile arcane clockwork dome that freezes foes inside for 3.2s before shattering in a critical temporal blast.',
      comboVi: 'Bật lồng khóa cứng cả đàn Elite rồi xả thoải mái mọi kỹ năng!',
      comboEn: 'Lock down Elite packs and unload your entire skill bar safely!'
    },
    {
      id: 'void_cross',
      iconKey: 'skill_void_cross',
      vi: 'Hư Không Thập Tự Trảm',
      en: 'Void Cross Rend',
      tagVi: 'XÉ HƯ KHÔNG / CHÍ MẠNG',
      tagEn: 'VOID X-SLASH / CRIT',
      element: 'void',
      color: '#c77dff',
      cd: 6.5,
      mana: 28,
      unlockLv: 7,
      unlockVi: 'Đạt Cấp 7',
      unlockEn: 'Reach Level 7',
      dmgTextVi: '2 Nhát X × 135 Dame + Hút Vào Tâm',
      dmgTextEn: 'Twin X-Rifts × 135 DMG + Pull',
      descVi: 'Rạch hai vết chém Hư Không tím khổng lồ hình chữ X tại điểm trỏ chuột, hút kẻ địch vào giao điểm rồi kích nổ vết nứt không gian.',
      descEn: 'Carve two colossal glowing violet X-shaped rifts at the cursor, pulling enemies to the center before detonating.',
      comboVi: 'Hồi chiêu nhanh, rất sướng tay để dọn quái liên tục!',
      comboEn: 'Fast cooldown AoE burst that chains effortlessly between packs!'
    },
    {
      id: 'supernova',
      iconKey: 'skill_supernova',
      vi: 'Siêu Tân Tinh Hủy Diệt',
      en: 'Prismatic Supernova',
      tagVi: 'TỐI THƯỢNG / QUÉT TOÀN MÀN',
      tagEn: 'ULTIMATE / PRISMATIC BURST',
      element: 'cosmic',
      color: '#ff99ff',
      cd: 15.0,
      mana: 60,
      unlockLv: 15,
      unlockVi: 'Đạt Cấp 15 hoặc hạ 4 Boss',
      unlockEn: 'Reach Level 15 or defeat 4 Bosses',
      dmgTextVi: '420 Bùng Nổ Cầu Vồng + 12 Tia Sao',
      dmgTextEn: '420 Rainbow Nova + 12 Star Beams',
      descVi: 'Tụ năng lượng ánh sao trong 0.4s rồi kích nổ Siêu Tân Tinh cầu vồng phóng ra 12 tia lăng kính quét sạch kẻ địch trong bán kính 9.5 ô!',
      descEn: 'Condense a radiant star core for 0.4s, then detonate a prismatic supernova firing 12 rainbow beams across a 9.5-tile radius!',
      comboVi: 'Chiêu cuối dọn màn rực rỡ nhất game — nổ chữ sát thương cầu vồng!',
      comboEn: 'Ultimate screen-clearing spectacle with rainbow damage popups!'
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
    cooldowns: Object.create(null), // skillId -> remaining sec
    devUnlockAll: true,             // DEV_UNLOCK_ALL (default true for instant testing; toggleable in F4)
    noCdInfMana: false,             // 0s CD & Infinite Mana Dev Mode (toggleable in F4)
    // Active world effects
    projectiles: [],
    zones: [],
    meteors: [],
    swords: [],
    dragons: [],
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

  // Zero-lag pre-baked radial glow sprite cache (eliminates per-frame createRadialGradient zoom stalls!)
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

  function enforceVfxCaps() {
    while (state.zones.length > 14) state.zones.shift();
    let bhCnt = 0;
    for (let i = state.zones.length - 1; i >= 0; i--) {
      if (state.zones[i].kind === 'black_hole') {
        bhCnt++;
        if (bhCnt > 3) state.zones.splice(i, 1);
      }
    }
    while (state.meteors.length > 18) state.meteors.shift();
    while (state.swords.length > 36) state.swords.shift();
    while (state.dragons.length > 5) state.dragons.shift();
    while (state.beams.length > 16) state.beams.shift();
    while (state.shockwaves.length > 24) state.shockwaves.shift();
    while (state.slashes.length > 32) state.slashes.shift();
    while (state.lightnings.length > 28) state.lightnings.shift();
    while (state.projectiles.length > 24) state.projectiles.shift();
    while (state.afterimages.length > 18) state.afterimages.shift();
  }

  function spawnParticles(gx, gy, z, count, color, speed = 120, life = 0.42, size = 3) {
    const cap = 120;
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
    if (state.omni) return false; // busy in Omnislash blink animation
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
    if (!state.noCdInfMana && remCd > 0.02) {
      return false;
    }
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

    const target = getTargetPoint(zone, hero, skillId === 'cyber_railgun' ? 16 : 11.5);
    const dist = Math.hypot(target.dx, target.dy) || 1;
    const nx = target.dx / dist;
    const ny = target.dy / dist;
    hero.facingAngle = Math.atan2(ny, nx);
    hero.facingLeft = (nx - ny) < 0;
    const scrDx = nx - ny, scrDy = nx + ny;
    hero.isoDir = (scrDy < 0) ? (scrDx < 0 ? 'nw' : 'ne') : (scrDx < 0 ? 'sw' : 'se');

    const moveFn = state.hooks.moveHeroWithCollision;
    const walkFn = state.hooks.zoneWalkable;

    // -----------------------------------------------------------------------
    // 1) GALE CRESCENT — Dash + 3 piercing wind crescents
    // -----------------------------------------------------------------------
    if (skillId === 'gale_crescent') {
      playSfx('skill_gale');
      for (let i = 0; i < 4; i++) {
        state.afterimages.push({
          gx: hero.gx + nx * i * 0.55,
          gy: hero.gy + ny * i * 0.55,
          dir: hero.dir,
          color: '#5cd6c8',
          t: 0, dur: 0.34
        });
      }
      // Safe collision-checked dash forward (~2.6 tiles)
      const steps = 6;
      const stepDist = 2.6 / steps;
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
      state.invulnT = Math.max(state.invulnT, 0.25);
      addShockwave(hero.gx, hero.gy, 78, '#5cd6c8', 0.28, 3);
      spawnParticles(hero.gx, hero.gy, 14, 16, '#7cf7e4', 150, 0.38, 3);
      addShake(4.5, 0.16);

      const baseAng = Math.atan2(ny, nx);
      [-0.24, 0, 0.24].forEach((spread, i) => {
        const a = baseAng + spread;
        state.projectiles.push({
          kind: 'gale',
          gx: hero.gx + Math.cos(a) * 0.7,
          gy: hero.gy + Math.sin(a) * 0.7,
          vx: Math.cos(a) * 18.5,
          vy: Math.sin(a) * 18.5,
          ang: a,
          life: 0.65, maxLife: 0.65,
          radius: 1.45,
          dmg: i === 1 ? 78 : 62,
          hitIds: new Set()
        });
      });
    }

    // -----------------------------------------------------------------------
    // 2) VOLT CHAIN JUDGMENT — Sky pillar + 5-hop chain lightning + shock field
    // -----------------------------------------------------------------------
    else if (skillId === 'volt_chain') {
      playSfx('skill_volt');
      const tx = target.gx, ty = target.gy;
      state.lightnings.push({
        kind: 'pillar',
        x1: tx, y1: ty, z1: 380,
        x2: tx, y2: ty, z2: 8,
        color: '#6ecbff', t: 0, dur: 0.40
      });
      addShockwave(tx, ty, 118, '#52b8ff', 0.38, 4.2);
      spawnParticles(tx, ty, 12, 24, '#8ce0ff', 190, 0.45, 3.2);
      addShake(7.5, 0.22);
      state.flashAlpha = 0.20;
      state.flashColor = '#8ad8ff';

      // Initial strike AoE
      dealAreaDamage(zone, hero, tx, ty, 3.2, 125, {
        color: '#7ad7ff', status: 'shock', statusDur: 2.4, knockback: 4
      });

      // Chain lightning hops up to 5 nearby enemies/dummies
      const pool = gatherEnemiesInRadius(zone, tx, ty, 10.5);
      const hitIds = new Set();
      let origin = { gx: tx, gy: ty };
      pool.sort((a, b) => Math.hypot(a.gx - tx, a.gy - ty) - Math.hypot(b.gx - tx, b.gy - ty));
      if (pool.length > 0 && Math.hypot(pool[0].gx - tx, pool[0].gy - ty) <= 3.4) {
        hitIds.add(pool[0].id);
        origin = { gx: pool[0].gx, gy: pool[0].gy };
      }

      for (let hop = 0; hop < 5; hop++) {
        let best = null, bestD = 7.8;
        for (const e of pool) {
          if (hitIds.has(e.id)) continue;
          const d = Math.hypot(e.gx - origin.gx, e.gy - origin.gy);
          if (d < bestD) { bestD = d; best = e; }
        }
        if (!best) break;
        hitIds.add(best.id);
        state.lightnings.push({
          kind: 'chain',
          x1: origin.gx, y1: origin.gy, z1: 20,
          x2: best.gx, y2: best.gy, z2: 20,
          color: '#7ee0ff', t: 0, dur: 0.34 + hop * 0.04
        });
        dealDirectTargetDamage(zone, hero, best, 74 - hop * 4, {
          color: '#7ee0ff', status: 'shock', statusDur: 2.0, knockback: 2.5
        });
        spawnParticles(best.gx, best.gy, 16, 10, '#7ee0ff', 140, 0.34, 2.8);
        origin = { gx: best.gx, gy: best.gy };
      }

      state.zones.push({
        kind: 'volt_field',
        gx: tx, gy: ty, radius: 3.1,
        t: 0, dur: 3.0, tick: 0.38
      });
    }

    // -----------------------------------------------------------------------
    // 3) GARGANTUA BLACK HOLE — Event Horizon + Accretion Disk + Hawking Implosion
    // -----------------------------------------------------------------------
    else if (skillId === 'black_hole') {
      playSfx('skill_black_hole_open');
      const tx = target.gx, ty = target.gy;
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
        radius: 7.0,
        t: 0, dur: 2.75,
        tick: 0.28,
        pulseTimer: 0.35,
        collapsePlayed: false,
        motes
      });
      state.vignetteDark = Math.max(state.vignetteDark, 0.45);
      addShake(6, 0.28);
      addShockwave(tx, ty, 175, '#a855f7', 0.32, 3.5, true);
      addShockwave(tx, ty, 120, '#ff9d42', 0.28, 2.5, true);
    }

    // -----------------------------------------------------------------------
    // 4) PHANTOM OMNISLASH — 6 invulnerable crimson blinks + simultaneous rupture
    // -----------------------------------------------------------------------
    else if (skillId === 'phantom_omnislash') {
      const tx = target.gx, ty = target.gy;
      let pool = gatherEnemiesInRadius(zone, tx, ty, 7.5);
      if (pool.length === 0) pool = gatherEnemiesInRadius(zone, hero.gx, hero.gy, 9.0);
      const targets = [];
      for (let i = 0; i < 6; i++) {
        if (pool.length > 0) {
          targets.push(pool[i % pool.length]);
        } else {
          const a = (i * Math.PI * 2) / 6;
          targets.push({ fake: true, gx: tx + Math.cos(a) * 1.6, gy: ty + Math.sin(a) * 1.6 });
        }
      }
      state.omni = {
        targets,
        step: 0,
        timer: 0,
        cuts: [],
        returnGx: hero.gx,
        returnGy: hero.gy,
        phase: 'slash'
      };
      state.invulnT = Math.max(state.invulnT, 1.15);
      state.vignetteDark = Math.max(state.vignetteDark, 0.38);
    }

    // -----------------------------------------------------------------------
    // 5) ASTRAL METEOR RUIN (ULTIMATE) — Twin astral seal + 3 crystal meteors
    // -----------------------------------------------------------------------
    else if (skillId === 'astral_meteor') {
      playSfx('skill_meteor_cast');
      const tx = target.gx, ty = target.gy;
      state.vignetteDark = Math.max(state.vignetteDark, 0.62);
      state.zones.push({
        kind: 'meteor_seal',
        gx: tx, gy: ty, radius: 5.0,
        t: 0, dur: 1.75
      });
      const drops = [
        { ox: -1.8, oy: -1.0, delay: 0.40, size: 1.0, dmg: 140, radius: 3.1, big: false },
        { ox:  1.9, oy:  0.9, delay: 0.66, size: 1.05, dmg: 145, radius: 3.1, big: false },
        { ox:  0.0, oy:  0.0, delay: 1.08, size: 1.85, dmg: 375, radius: 5.2, big: true }
      ];
      drops.forEach((d) => {
        state.meteors.push({
          landGx: tx + d.ox,
          landGy: ty + d.oy,
          t: -d.delay,
          fallDur: d.big ? 0.52 : 0.38,
          size: d.size,
          dmg: d.dmg,
          radius: d.radius,
          big: d.big
        });
      });
    }

    // -----------------------------------------------------------------------
    // 6) FROST NOVA — Ice ring around hero + freeze 2.8s + 10 ice shards
    // -----------------------------------------------------------------------
    else if (skillId === 'frost_nova') {
      playSfx('skill_frost_nova');
      addShockwave(hero.gx, hero.gy, 150, '#7ce8ff', 0.42, 5.0);
      addShockwave(hero.gx, hero.gy, 95, '#e0fbff', 0.30, 3.0);
      spawnParticles(hero.gx, hero.gy, 14, 28, '#9bf0ff', 175, 0.50, 3.4);
      addShake(6, 0.20);
      state.flashAlpha = 0.16;
      state.flashColor = '#aef3ff';

      dealAreaDamage(zone, hero, hero.gx, hero.gy, 5.5, 115, {
        color: '#88f0ff', status: 'freeze', statusDur: 2.8, knockback: 5.5,
        sourceGx: hero.gx, sourceGy: hero.gy
      });

      state.zones.push({
        kind: 'frost_ring',
        gx: hero.gx, gy: hero.gy, radius: 5.2,
        t: 0, dur: 1.6
      });

      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        state.projectiles.push({
          kind: 'frost_shard',
          gx: hero.gx + Math.cos(a) * 0.8,
          gy: hero.gy + Math.sin(a) * 0.8,
          vx: Math.cos(a) * 14.5,
          vy: Math.sin(a) * 14.5,
          ang: a,
          life: 0.42, maxLife: 0.42,
          radius: 1.15,
          dmg: 48,
          hitIds: new Set()
        });
      }
    }

    // -----------------------------------------------------------------------
    // 7) MAGMA FISSURE — 5 sequential volcanic eruptions in a line + lava burn
    // -----------------------------------------------------------------------
    else if (skillId === 'magma_fissure') {
      playSfx('skill_magma_fissure');
      addShake(6.5, 0.26);
      const count = 5;
      for (let i = 0; i < count; i++) {
        const distStep = 1.6 + i * 1.65;
        const fx = hero.gx + nx * distStep;
        const fy = hero.gy + ny * distStep;
        state.zones.push({
          kind: 'magma_vent',
          gx: fx, gy: fy,
          radius: 2.2,
          delay: i * 0.085,
          erupted: false,
          t: 0, dur: 3.5,
          tick: 0.45
        });
      }
    }

    // -----------------------------------------------------------------------
    // 8) SOLAR CHAKRAM — Boomerang blazing sun disc (pierce out, spin, return)
    // -----------------------------------------------------------------------
    else if (skillId === 'solar_chakram') {
      playSfx('skill_solar_chakram');
      addShake(3.5, 0.14);
      const reach = Math.max(4.5, Math.min(9.5, dist));
      state.projectiles.push({
        kind: 'solar_chakram',
        gx: hero.gx + nx * 0.7,
        gy: hero.gy + ny * 0.7,
        apexGx: hero.gx + nx * reach,
        apexGy: hero.gy + ny * reach,
        phase: 'out', // 'out' -> 'spin' -> 'return'
        spinT: 0,
        spinTick: 0,
        rot: 0,
        speed: 17.5,
        life: 3.2, maxLife: 3.2,
        radius: 1.7,
        dmgOut: 90,
        dmgBack: 115,
        hitIdsOut: new Set(),
        hitIdsBack: new Set()
      });
    }

    // -----------------------------------------------------------------------
    // 9) VERDANT SANCTUARY — 5s emerald healing & thorn sanctuary around Hero
    // -----------------------------------------------------------------------
    else if (skillId === 'verdant_sanctuary') {
      playSfx('skill_verdant');
      addShockwave(hero.gx, hero.gy, 130, '#63e696', 0.45, 4.0);
      spawnParticles(hero.gx, hero.gy, 12, 24, '#8effb5', 130, 0.65, 3.2);
      state.zones.push({
        kind: 'verdant_sanctuary',
        gx: hero.gx, gy: hero.gy,
        radius: 4.4,
        t: 0, dur: 5.0,
        tick: 0.5
      });
    }

    // -----------------------------------------------------------------------
    // 10) CYBER RAILGUN — 0.24s lock-on telegraph -> 16-tile piercing hyperbeam
    // -----------------------------------------------------------------------
    else if (skillId === 'cyber_railgun') {
      playSfx('skill_railgun_charge');
      state.beams.push({
        gx: hero.gx, gy: hero.gy,
        nx, ny,
        length: 16.5,
        width: 1.6,
        chargeDur: 0.24,
        fireDur: 0.48,
        t: 0,
        fired: false
      });
    }

    // -----------------------------------------------------------------------
    // 11) HEAVENLY SWORD RAIN — 3 golden portals raining 12 piercing swords
    // -----------------------------------------------------------------------
    else if (skillId === 'sword_rain') {
      playSfx('skill_meteor_cast');
      addShake(5.5, 0.22);
      const tx = hero.gx + nx * Math.min(7.5, Math.max(2.5, dist));
      const ty = hero.gy + ny * Math.min(7.5, Math.max(2.5, dist));
      state.zones.push({ kind: 'sword_portal', gx: tx, gy: ty, radius: 4.8, t: 0, dur: 1.55 });
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        const rr = Math.sqrt(Math.random()) * 4.4;
        state.swords.push({
          gx: tx + Math.cos(a) * rr,
          gy: ty + Math.sin(a) * rr,
          t: -i * 0.075,
          fallDur: 0.24,
          stickDur: 0.65,
          hit: false,
          dmg: 65,
          radius: 2.1
        });
      }
    }

    // -----------------------------------------------------------------------
    // 12) BLAZING DRAGON CHARGE — Surging fire dragon piercing 14 tiles
    // -----------------------------------------------------------------------
    else if (skillId === 'fire_dragon') {
      playSfx('skill_magma_fissure');
      addShake(8.0, 0.28);
      state.flashAlpha = 0.16;
      state.flashColor = '#ff7b3b';
      state.dragons.push({
        gx: hero.gx + nx * 1.0,
        gy: hero.gy + ny * 1.0,
        nx, ny,
        speed: 17.5,
        distLeft: 14.5,
        radius: 2.7,
        dmg: 240,
        trail: [],
        emberTick: 0.08,
        hitIds: new Set()
      });
    }

    // -----------------------------------------------------------------------
    // 13) CHRONO STASIS DOME — 3.2s clockwork time freeze + critical shatter
    // -----------------------------------------------------------------------
    else if (skillId === 'chrono_dome') {
      playSfx('skill_frost_nova');
      addShake(5.0, 0.22);
      const tx = hero.gx + nx * Math.min(6.5, Math.max(1.0, dist));
      const ty = hero.gy + ny * Math.min(6.5, Math.max(1.0, dist));
      addShockwave(tx, ty, 155, '#5ef2ff', 0.42, 4.5);
      addShockwave(tx, ty, 110, '#ffd166', 0.34, 3.0);
      dealAreaDamage(zone, hero, tx, ty, 5.2, 65, {
        color: '#7ef4ff', status: 'freeze', statusDur: 3.4, knockback: 0
      });
      state.zones.push({
        kind: 'chrono_dome',
        gx: tx, gy: ty,
        radius: 5.2,
        t: 0, dur: 3.2,
        tick: 0.55
      });
    }

    // -----------------------------------------------------------------------
    // 14) VOID CROSS REND — Twin colossal violet X-slashes + center pull burst
    // -----------------------------------------------------------------------
    else if (skillId === 'void_cross') {
      playSfx('skill_omnislash_hit');
      addShake(7.5, 0.24);
      const tx = hero.gx + nx * Math.min(7.0, Math.max(2.0, dist));
      const ty = hero.gy + ny * Math.min(7.0, Math.max(2.0, dist));
      state.slashes.push({ gx: tx, gy: ty, angle: Math.PI / 4,  len: 105, color: '#c77dff', t: 0, dur: 0.46 });
      state.slashes.push({ gx: tx, gy: ty, angle: -Math.PI / 4, len: 105, color: '#ff5ee2', t: 0, dur: 0.46 });
      addShockwave(tx, ty, 118, '#c77dff', 0.36, 4.5);
      spawnParticles(tx, ty, 18, 24, '#d99bff', 190, 0.45, 3.6);
      if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.applyBlackHolePull) {
        window.ADVENTURE_WORLD.applyBlackHolePull(zone, tx, ty, 5.5, 0.25, 1.8);
      }
      dealAreaDamage(zone, hero, tx, ty, 4.5, 135, { color: '#d59bff', forceCrit: false, knockback: 0 });
      state.zones.push({ kind: 'void_cross_burst', gx: tx, gy: ty, radius: 4.8, t: 0, dur: 0.26, detonated: false });
    }

    // -----------------------------------------------------------------------
    // 15) PRISMATIC SUPERNOVA — Ultimate 0.4s star core -> 12 rainbow beams!
    // -----------------------------------------------------------------------
    else if (skillId === 'supernova') {
      playSfx('skill_black_hole_open');
      addShake(11.0, 0.42);
      state.vignetteDark = Math.max(state.vignetteDark, 0.55);
      addShockwave(hero.gx, hero.gy, 180, '#ffe066', 0.38, 4.5, true);
      state.zones.push({
        kind: 'supernova_core',
        gx: hero.gx, gy: hero.gy,
        radius: 9.5,
        t: 0, dur: 1.05,
        burstAt: 0.38,
        burstDone: false
      });
    }

    enforceVfxCaps();
    if (window.TUTORIAL_SYSTEM && window.TUTORIAL_SYSTEM.onSkillCast) window.TUTORIAL_SYSTEM.onSkillCast();
    renderSkillBar(true);
    return true;
  }

  // =========================================================================
  // UPDATE LOOP
  // =========================================================================
  function update(dt, zone, hero) {
    if (!zone || !hero) {
      if (barEl) barEl.style.display = 'none';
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
    if (state.vignetteDark > 0) state.vignetteDark = Math.max(0, state.vignetteDark - dt * 0.55);

    // 1) PHANTOM OMNISLASH SEQUENCE
    if (state.omni) {
      const om = state.omni;
      om.timer -= dt;
      if (om.phase === 'slash' && om.timer <= 0) {
        if (om.step < om.targets.length) {
          const t = om.targets[om.step];
          const tx = t.ref ? t.ref.gx : t.gx;
          const ty = t.ref ? t.ref.gy : t.gy;
          const prevX = hero.gx, prevY = hero.gy;

          state.afterimages.push({ gx: prevX, gy: prevY, dir: hero.dir, color: '#ff5e7e', t: 0, dur: 0.42 });

          const offA = Math.random() * Math.PI * 2;
          const destX = tx + Math.cos(offA) * 0.9;
          const destY = ty + Math.sin(offA) * 0.9;
          if (!state.hooks.zoneWalkable || state.hooks.zoneWalkable(zone, Math.round(destX), Math.round(destY))) {
            hero.gx = destX;
            hero.gy = destY;
          }

          playSfx('skill_omni_slash');
          const slashAng = Math.random() * Math.PI;
          state.slashes.push({
            kind: 'omni_line',
            gx: tx, gy: ty,
            angle: slashAng, len: 68,
            color: '#ff4d79', t: 0, dur: 0.56
          });
          om.cuts.push({ gx: tx, gy: ty, target: t });
          if (!t.fake) {
            dealDirectTargetDamage(zone, hero, t, 68, { color: '#ff6e91', critBonus: 0.25, knockback: 1.5 });
          } else {
            dealAreaDamage(zone, hero, tx, ty, 2.2, 68, { color: '#ff6e91', critBonus: 0.25 });
          }
          spawnParticles(tx, ty, 16, 12, '#ff6e91', 165, 0.36, 3);
          addShake(4.5, 0.14);

          om.step++;
          om.timer = 0.085;
        } else {
          om.phase = 'detonate';
          om.timer = 0.20;
        }
      } else if (om.phase === 'detonate' && om.timer <= 0) {
        playSfx('skill_omni_detonate');
        addShake(10, 0.28);
        state.flashAlpha = 0.22;
        state.flashColor = '#ff5e7e';

        const detonatedCoords = [];
        for (const c of om.cuts) {
          const cx = c.target && c.target.ref ? c.target.ref.gx : c.gx;
          const cy = c.target && c.target.ref ? c.target.ref.gy : c.gy;
          if (detonatedCoords.some((p) => Math.hypot(p.x - cx, p.y - cy) < 1.2)) continue;
          detonatedCoords.push({ x: cx, y: cy });
          addShockwave(cx, cy, 105, '#ff4d79', 0.35, 4.2);
          spawnParticles(cx, cy, 18, 22, '#ff85a2', 220, 0.48, 3.5);
          dealAreaDamage(zone, hero, cx, cy, 2.9, 135, { color: '#ff5e7e', forceCrit: true, knockback: 6 });
        }
        // Return hero safely near return point
        if (!state.hooks.zoneWalkable || state.hooks.zoneWalkable(zone, Math.round(om.returnGx), Math.round(om.returnGy))) {
          hero.gx = om.returnGx;
          hero.gy = om.returnGy;
        }
        state.omni = null;
      }
    }

    // 2) PROJECTILES (Gale Crescent, Frost Shards, Solar Chakram)
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.life -= dt;

      if (pr.kind === 'solar_chakram') {
        pr.rot += dt * 18;
        if (pr.phase === 'out') {
          const dx = pr.apexGx - pr.gx, dy = pr.apexGy - pr.gy;
          const d = Math.hypot(dx, dy);
          if (d <= pr.speed * dt + 0.35) {
            pr.gx = pr.apexGx; pr.gy = pr.apexGy;
            pr.phase = 'spin';
            pr.spinT = 0.55;
            pr.spinTick = 0;
            addShockwave(pr.gx, pr.gy, 72, '#ffd166', 0.28, 3);
          } else {
            pr.gx += (dx / d) * pr.speed * dt;
            pr.gy += (dy / d) * pr.speed * dt;
          }
          const near = gatherEnemiesInRadius(zone, pr.gx, pr.gy, pr.radius);
          for (const e of near) {
            if (!pr.hitIdsOut.has(e.id)) {
              pr.hitIdsOut.add(e.id);
              dealDirectTargetDamage(zone, hero, e, pr.dmgOut, { color: '#ffd166', status: 'burn', statusDur: 2.5 });
              spawnParticles(e.gx, e.gy, 14, 8, '#ffe082', 140, 0.32, 2.8);
            }
          }
        } else if (pr.phase === 'spin') {
          pr.spinT -= dt;
          pr.spinTick -= dt;
          if (pr.spinTick <= 0) {
            pr.spinTick = 0.18;
            dealAreaDamage(zone, hero, pr.gx, pr.gy, 2.1, 46, { color: '#ffb74d', status: 'burn', statusDur: 2.2 });
            spawnParticles(pr.gx, pr.gy, 14, 6, '#ffd166', 120, 0.26, 2.5);
          }
          if (pr.spinT <= 0) pr.phase = 'return';
        } else {
          const dx = hero.gx - pr.gx, dy = hero.gy - pr.gy;
          const d = Math.hypot(dx, dy);
          if (d <= 1.1 || pr.life <= 0) {
            spawnParticles(hero.gx, hero.gy, 14, 8, '#ffd166', 110, 0.25, 2.5);
            state.projectiles.splice(i, 1);
            continue;
          }
          pr.gx += (dx / d) * (pr.speed * 1.18) * dt;
          pr.gy += (dy / d) * (pr.speed * 1.18) * dt;
          const near = gatherEnemiesInRadius(zone, pr.gx, pr.gy, pr.radius + 0.2);
          for (const e of near) {
            if (!pr.hitIdsBack.has(e.id)) {
              pr.hitIdsBack.add(e.id);
              dealDirectTargetDamage(zone, hero, e, pr.dmgBack, { color: '#ffca3a', critBonus: 0.2, status: 'burn', statusDur: 3.0 });
              spawnParticles(e.gx, e.gy, 14, 10, '#fff0a6', 155, 0.35, 3);
            }
          }
        }
        if (Math.random() < 0.55) spawnParticles(pr.gx, pr.gy, 15, 1, '#ffd166', 50, 0.22, 2.4);
      } else {
        pr.gx += pr.vx * dt;
        pr.gy += pr.vy * dt;
        if (Math.random() < 0.45) {
          spawnParticles(pr.gx, pr.gy, 14, 1, pr.kind === 'frost_shard' ? '#9ef5ff' : '#7cf7e4', 55, 0.22, 2.2);
        }
        const near = gatherEnemiesInRadius(zone, pr.gx, pr.gy, pr.radius);
        for (const e of near) {
          if (!pr.hitIds.has(e.id)) {
            pr.hitIds.add(e.id);
            dealDirectTargetDamage(zone, hero, e, pr.dmg, {
              color: pr.kind === 'frost_shard' ? '#88f0ff' : '#7cf7e4',
              status: pr.kind === 'frost_shard' ? 'freeze' : null,
              statusDur: 1.8,
              knockback: pr.kind === 'gale' ? 5.5 : 2.0
            });
            spawnParticles(e.gx, e.gy, 14, 8, pr.kind === 'frost_shard' ? '#b0f6ff' : '#9effef', 135, 0.30, 2.8);
          }
        }
      }

      if (pr.life <= 0) state.projectiles.splice(i, 1);
    }

    // 3) ZONES (Black Hole, Volt Field, Meteor Seal, Crater, Magma Vent, Verdant Sanctuary, Frost Ring)
    for (let i = state.zones.length - 1; i >= 0; i--) {
      const z = state.zones[i];
      z.t += dt;

      if (z.kind === 'volt_field') {
        z.tick -= dt;
        if (z.tick <= 0) {
          z.tick = 0.42;
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 34, { color: '#7ee0ff', status: 'shock', statusDur: 1.4 });
          spawnParticles(z.gx + (Math.random() - 0.5) * 2.2, z.gy + (Math.random() - 0.5) * 2.2, 10, 4, '#8ce0ff', 100, 0.28, 2.5);
        }
      } else if (z.kind === 'black_hole') {
        const lifeFrac = z.t / z.dur;
        state.vignetteDark = Math.max(state.vignetteDark, 0.32 * (1 - Math.abs(lifeFrac - 0.5) * 1.2));

        // Update orbiting accretion motes
        if (z.motes) {
          for (const m of z.motes) {
            m.ang += m.spd * dt * (1.2 + lifeFrac * 1.4);
            m.rad -= dt * (14 + lifeFrac * 24);
            if (m.rad < 16) m.rad = 56 + Math.random() * 44;
          }
        }

        // Inward gravitational pulse rings
        z.pulseTimer -= dt;
        if (z.pulseTimer <= 0 && lifeFrac < 0.85) {
          z.pulseTimer = 0.42;
          addShockwave(z.gx, z.gy, 138, '#ff9d42', 0.34, 2.4, true);
        }

        // Pull Wild Monsters + Training Dummies into orbital spaghettification spiral!
        if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.applyBlackHolePull) {
          window.ADVENTURE_WORLD.applyBlackHolePull(zone, z.gx, z.gy, z.radius, dt, 1.0);
        }
        if (window.TRAINING_DUMMY && window.TRAINING_DUMMY.applyBlackHolePull) {
          window.TRAINING_DUMMY.applyBlackHolePull(zone, z.gx, z.gy, z.radius, 1.0);
        }

        // Gentle gravitational crush DoT
        z.tick -= dt;
        if (z.tick <= 0 && lifeFrac < 0.90) {
          z.tick = 0.30;
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius * 0.88, 36, { color: '#ffae52', knockback: 0 });
        }

        // Hawking Collapse Implosion right before expiration!
        if (z.t >= z.dur && !z.collapsePlayed) {
          z.collapsePlayed = true;
          playSfx('skill_black_hole_collapse');
          addShake(14, 0.38);
          state.flashAlpha = 0.34;
          state.flashColor = '#ffd08a';
          addShockwave(z.gx, z.gy, 195, '#ff9d42', 0.42, 6.5);
          addShockwave(z.gx, z.gy, 150, '#a855f7', 0.36, 4.5);
          addShockwave(z.gx, z.gy, 95, '#ffffff', 0.24, 3.5);
          spawnParticles(z.gx, z.gy, 22, 42, '#ffae52', 260, 0.56, 4);
          spawnParticles(z.gx, z.gy, 22, 24, '#c084fc', 210, 0.48, 3.5);

          // Core targets (<3.2 tiles) take +40% bonus Hawking collapse damage!
          const targets = gatherEnemiesInRadius(zone, z.gx, z.gy, z.radius);
          for (const t of targets) {
            const d = Math.hypot(t.gx - z.gx, t.gy - z.gy);
            const bonusMul = d <= 3.2 ? 1.4 : 1.0;
            dealDirectTargetDamage(zone, hero, t, Math.round(245 * bonusMul), {
              color: d <= 3.2 ? '#ffe082' : '#ff9d42',
              forceCrit: d <= 3.2,
              knockback: 9.5
            });
          }
        }
      } else if (z.kind === 'crater') {
        z.tick -= dt;
        if (z.tick <= 0) {
          z.tick = 0.55;
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 42, { color: '#c88aff', status: 'burn', statusDur: 1.5 });
          spawnParticles(z.gx + (Math.random() - 0.5) * 3.0, z.gy + (Math.random() - 0.5) * 3.0, 6, 4, '#d9a7ff', 85, 0.36, 2.8);
        }
      } else if (z.kind === 'magma_vent') {
        if (!z.erupted && z.t >= z.delay) {
          z.erupted = true;
          addShockwave(z.gx, z.gy, 78, '#ff6b35', 0.30, 3.8);
          spawnParticles(z.gx, z.gy, 10, 18, '#ff7b3a', 195, 0.46, 3.5);
          spawnParticles(z.gx, z.gy, 14, 10, '#ffd166', 150, 0.38, 2.8);
          addShake(4.5, 0.14);
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 95, {
            color: '#ff8a47', status: 'burn', statusDur: 3.5, knockback: 4.5
          });
        } else if (z.erupted) {
          z.tick -= dt;
          if (z.tick <= 0) {
            z.tick = 0.55;
            dealAreaDamage(zone, hero, z.gx, z.gy, z.radius * 0.85, 28, { color: '#ff7038', status: 'burn', statusDur: 1.8 });
            if (Math.random() < 0.65) spawnParticles(z.gx, z.gy, 6, 3, '#ff9248', 75, 0.32, 2.4);
          }
        }
      } else if (z.kind === 'verdant_sanctuary') {
        z.tick -= dt;
        if (z.tick <= 0) {
          z.tick = 0.5;
          const dHero = Math.hypot(hero.gx - z.gx, hero.gy - z.gy);
          if (dHero <= z.radius + 0.5) {
            if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
              const sr = window.SURVIVAL_REBUILD;
              sr.state.hp = Math.min(sr.getMaxHp(), sr.state.hp + 8);
              sr.state.stamina = Math.min(sr.getMaxStamina(), sr.state.stamina + 10);
            }
            state.mana = Math.min(state.maxMana, state.mana + 6);
            spawnParticles(hero.gx, hero.gy, 14, 5, '#7cffaa', 70, 0.42, 2.6);
          }
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 24, { color: '#63e696', knockback: 2.0 });
        }
      } else if (z.kind === 'chrono_dome') {
        z.tick -= dt;
        if (z.tick <= 0) {
          z.tick = 0.55;
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 22, { color: '#7ef4ff', status: 'freeze', statusDur: 1.4, knockback: 0 });
        }
        if (z.t >= z.dur) {
          playSfx('skill_black_hole_collapse');
          addShake(9.5, 0.32);
          state.flashAlpha = 0.24;
          state.flashColor = '#aef8ff';
          addShockwave(z.gx, z.gy, 175, '#5ef2ff', 0.42, 6.0);
          addShockwave(z.gx, z.gy, 130, '#ffd166', 0.32, 3.8);
          spawnParticles(z.gx, z.gy, 16, 26, '#8ef7ff', 210, 0.48, 3.5);
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius + 0.8, 260, { color: '#7ef4ff', forceCrit: true, knockback: 7.5 });
        }
      } else if (z.kind === 'void_cross_burst') {
        if (!z.detonated && z.t >= z.dur) {
          z.detonated = true;
          playSfx('skill_omnislash_finisher');
          addShake(9.0, 0.28);
          addShockwave(z.gx, z.gy, 145, '#ff5ee2', 0.35, 5.2);
          spawnParticles(z.gx, z.gy, 16, 24, '#e2a8ff', 220, 0.46, 3.8);
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 155, { color: '#ff85f2', forceCrit: true, knockback: 6.5 });
        }
      } else if (z.kind === 'supernova_core') {
        if (!z.burstDone && z.t >= z.burstAt) {
          z.burstDone = true;
          playSfx('skill_meteor_impact_big');
          addShake(15.0, 0.45);
          state.flashAlpha = 0.40;
          state.flashColor = '#fff7d6';
          addShockwave(z.gx, z.gy, 270, '#ffe066', 0.55, 7.5);
          addShockwave(z.gx, z.gy, 210, '#ff5ee2', 0.45, 5.0);
          addShockwave(z.gx, z.gy, 150, '#5ef2ff', 0.35, 4.0);
          spawnParticles(z.gx, z.gy, 18, 36, '#ffe066', 280, 0.58, 4.2);
          spawnParticles(z.gx, z.gy, 18, 24, '#5ef2ff', 240, 0.52, 3.6);
          dealAreaDamage(zone, hero, z.gx, z.gy, z.radius, 420, { color: '#ffe066', forceCrit: true, rainbow: true, status: 'burn', statusDur: 3.0, knockback: 9.5 });
        }
      }

      if (z.t >= z.dur) state.zones.splice(i, 1);
    }

    // 3b) FALLING HEAVENLY SWORDS (Vạn Kiếm Quy Tông)
    for (let i = state.swords.length - 1; i >= 0; i--) {
      const sw = state.swords[i];
      sw.t += dt;
      if (!sw.hit && sw.t >= sw.fallDur) {
        sw.hit = true;
        playSfx('chop');
        addShockwave(sw.gx, sw.gy, 48, '#ffe066', 0.24, 2.8);
        spawnParticles(sw.gx, sw.gy, 10, 8, '#fff099', 135, 0.34, 2.8);
        dealAreaDamage(zone, hero, sw.gx, sw.gy, sw.radius, sw.dmg, { color: '#ffe066', knockback: 2.0 });
      }
      if (sw.t >= sw.fallDur + sw.stickDur) state.swords.splice(i, 1);
    }

    // 3c) BLAZING FIRE DRAGONS (Hỏa Long Bạo Xung)
    for (let i = state.dragons.length - 1; i >= 0; i--) {
      const dr = state.dragons[i];
      const step = dr.speed * dt;
      dr.gx += dr.nx * step;
      dr.gy += dr.ny * step;
      dr.distLeft -= step;
      dr.trail.push({ gx: dr.gx, gy: dr.gy });
      if (dr.trail.length > 10) dr.trail.shift();
      dr.emberTick -= dt;
      if (dr.emberTick <= 0) {
        dr.emberTick = 0.09;
        spawnParticles(dr.gx, dr.gy, 16, 4, '#ff7b2b', 110, 0.34, 3.4);
        dealAreaDamage(zone, hero, dr.gx, dr.gy, dr.radius, Math.round(dr.dmg * 0.42), {
          color: '#ff6b35', status: 'burn', statusDur: 3.5, knockback: 7.0
        });
      }
      if (dr.distLeft <= 0) {
        addShockwave(dr.gx, dr.gy, 115, '#ff5a2b', 0.35, 5.0);
        spawnParticles(dr.gx, dr.gy, 18, 22, '#ffe066', 210, 0.45, 4.0);
        dealAreaDamage(zone, hero, dr.gx, dr.gy, 3.6, dr.dmg, {
          color: '#ff8533', forceCrit: true, status: 'burn', statusDur: 4.0, knockback: 8.0
        });
        state.dragons.splice(i, 1);
      }
    }

    // 4) FALLING ASTRAL METEORS
    for (let i = state.meteors.length - 1; i >= 0; i--) {
      const m = state.meteors[i];
      m.t += dt;
      if (m.t >= m.fallDur) {
        playSfx(m.big ? 'skill_meteor_impact_big' : 'skill_meteor_impact');
        addShake(m.big ? 14 : 8, m.big ? 0.38 : 0.22);
        state.flashAlpha = m.big ? 0.34 : 0.16;
        state.flashColor = '#e2c2ff';
        addShockwave(m.landGx, m.landGy, m.big ? 190 : 115, '#c88aff', 0.46, m.big ? 6.5 : 4.0);
        addShockwave(m.landGx, m.landGy, m.big ? 125 : 74, '#ff7ab6', 0.34, 3.5);
        spawnParticles(m.landGx, m.landGy, 14, m.big ? 44 : 20, '#d59bff', m.big ? 255 : 175, 0.56, m.big ? 4.2 : 3.2);
        spawnParticles(m.landGx, m.landGy, 16, m.big ? 20 : 10, '#fff2b2', 190, 0.45, 3);

        dealAreaDamage(zone, hero, m.landGx, m.landGy, m.radius, m.dmg, {
          color: '#e0b3ff', forceCrit: m.big, status: 'burn', statusDur: 3.0, knockback: m.big ? 8.5 : 5.0
        });

        if (m.big) {
          state.zones.push({
            kind: 'crater',
            gx: m.landGx, gy: m.landGy,
            radius: 4.5, t: 0, dur: 4.0, tick: 0.45
          });
        }
        state.meteors.splice(i, 1);
      }
    }

    // 5) CYBER RAILGUN BEAMS
    for (let i = state.beams.length - 1; i >= 0; i--) {
      const b = state.beams[i];
      b.t += dt;
      if (!b.fired && b.t >= b.chargeDur) {
        b.fired = true;
        playSfx('skill_railgun_fire');
        addShake(11, 0.30);
        state.flashAlpha = 0.26;
        state.flashColor = '#66f7ff';
        addShockwave(b.gx + b.nx * 0.8, b.gy + b.ny * 0.8, 90, '#38f8ff', 0.30, 4.0);

        // Hit every monster / boss / dummy along the 16.5-tile beam corridor
        const midGx = b.gx + b.nx * (b.length * 0.5);
        const midGy = b.gy + b.ny * (b.length * 0.5);
        const candidates = gatherEnemiesInRadius(zone, midGx, midGy, b.length * 0.55 + 2.0);
        for (const e of candidates) {
          const rx = e.gx - b.gx;
          const ry = e.gy - b.gy;
          const proj = rx * b.nx + ry * b.ny;
          if (proj < -0.5 || proj > b.length + 0.8) continue;
          const perp = Math.abs(rx * (-b.ny) + ry * b.nx);
          if (perp <= b.width + 0.7) {
            dealDirectTargetDamage(zone, hero, e, 290, {
              color: '#5ef8ff', forceCrit: true, status: 'shock', statusDur: 2.8, knockback: 8.5
            });
            spawnParticles(e.gx, e.gy, 18, 16, '#66f7ff', 210, 0.44, 3.2);
          }
        }
        for (let s = 1; s <= 8; s++) {
          spawnParticles(b.gx + b.nx * s * 1.9, b.gy + b.ny * s * 1.9, 16, 4, '#38f8ff', 135, 0.34, 2.8);
        }
      }
      if (b.t >= b.chargeDur + b.fireDur) state.beams.splice(i, 1);
    }

    // 6) VFX DECAY (Lightnings, Slashes, Shockwaves, Afterimages, Particles)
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

    // Refresh Skill Bar UI (~20Hz smooth cooldown readout)
    const nowMs = performance.now();
    if (nowMs - lastBarRender >= 50) {
      lastBarRender = nowMs;
      renderSkillBar(false);
    }
  }

  // =========================================================================
  // WORLD-SPACE RENDERING (ALL 10 SKILLS + GARGANTUA BLACK HOLE)
  // =========================================================================
  function drawLightningBolt(ctx, x1, y1, x2, y2, color, width, alpha) {
    const segs = 7;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      pts.push({
        x: x1 + (x2 - x1) * f + (Math.random() - 0.5) * 18,
        y: y1 + (y2 - y1) * f + (Math.random() - 0.5) * 12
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
    const grow = Math.min(1, z.t / 0.24);
    const collapse = lifeFrac > 0.85 ? Math.max(0.08, 1 - (lifeFrac - 0.85) / 0.15) : 1;
    const sc = grow * collapse;
    const coreR = 24 * sc;

    ctx.save();

    // 1) Ground shadow & gravitational suction vortex ellipse
    ctx.save();
    ctx.translate(p.wx, groundY);
    ctx.scale(1, 0.5);
    const bhGroundTex = getGlowTex('bh_ground', [
      [0, 'rgba(6, 2, 16, 0.88)'], [0.45, 'rgba(92, 32, 145, 0.42)'],
      [0.75, 'rgba(255, 130, 50, 0.16)'], [1, 'rgba(0, 0, 0, 0)']
    ]);
    const grR = 125 * sc;
    ctx.drawImage(bhGroundTex, -grR, -grR, grR * 2, grR * 2);

    // Rotating spiral accretion arms on ground
    ctx.rotate(now * 0.0045);
    ctx.strokeStyle = 'rgba(255, 162, 72, 0.45)';
    ctx.lineWidth = 2.2;
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      for (let step = 0; step < 18; step++) {
        const a = arm * (Math.PI * 2 / 3) + step * 0.28;
        const r = (112 - step * 5.2) * sc;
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
    const dkR = 86 * sc;
    ctx.drawImage(bhDiskTex, 0, 0, 128, 64, -dkR, -dkR, dkR * 2, dkR);
    ctx.restore();

    // 3) Gravitational lensing upper/lower Einstein ring (cached glow blit!)
    ctx.save();
    ctx.translate(p.wx, cy);
    const bhLensTex = getGlowTex('bh_lens', [
      [0.45, 'rgba(255, 240, 200, 0.95)'], [0.64, 'rgba(255, 150, 56, 0.62)'],
      [0.85, 'rgba(168, 85, 247, 0.28)'], [1, 'rgba(0, 0, 0, 0)']
    ]);
    const lnR = coreR * 1.95;
    ctx.drawImage(bhLensTex, -lnR, -lnR, lnR * 2, lnR * 2);

    // 4) Pure pitch-black Event Horizon sphere + razor-thin photon ring
    ctx.fillStyle = '#04020a';
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fff5dc';
    ctx.lineWidth = Math.max(1.5, 2.6 * sc);
    ctx.beginPath();
    ctx.arc(0, 0, coreR + 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 5) Front half of relativistic accretion disk crossing in front of event horizon
    ctx.save();
    ctx.translate(p.wx, cy);
    ctx.rotate(-0.22);
    ctx.scale(1, 0.36);
    ctx.drawImage(bhDiskTex, 0, 64, 128, 64, -dkR, 0, dkR * 2, dkR);

    ctx.strokeStyle = 'rgba(255, 245, 214, 0.85)';
    ctx.lineWidth = 3.0 * sc;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 1.55, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.restore();

    // 6) Orbiting plasma motes sucked inward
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

    // 1) Ground Zones (Volt Field, Meteor Seal, Crater, Frost Ring, Magma Vent, Verdant Sanctuary)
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
        ctx.globalAlpha = (1 - frac) * 0.72;
        ctx.fillStyle = 'rgba(82, 184, 255, 0.22)';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#7ee0ff'; ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(0, 0, r, now * 0.004, now * 0.004 + Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      } else if (z.kind === 'meteor_seal') {
        const r = z.radius * 19;
        const alpha = Math.sin(Math.min(1, frac * 1.1) * Math.PI) * 0.9;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = 'rgba(130, 50, 210, 0.22)';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#d59bff'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.rotate(now * 0.0022);
        ctx.strokeStyle = '#ff85b3'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const x = Math.cos(a) * r * 0.84, y = Math.sin(a) * r * 0.84;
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
          ctx.globalAlpha = 0.75;
          ctx.strokeStyle = '#ff9248'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.globalAlpha = (1 - frac) * 0.85;
          const lTex = getGlowTex('magma', [[0, 'rgba(255, 224, 102, 0.85)'], [0.45, 'rgba(255, 92, 34, 0.62)'], [1, 'rgba(40, 10, 6, 0)']]);
          ctx.drawImage(lTex, -r, -r, r * 2, r * 2);
        }
      } else if (z.kind === 'verdant_sanctuary') {
        const r = z.radius * 18;
        ctx.globalAlpha = Math.min(1, (1 - frac) * 2.5) * 0.8;
        const vTex = getGlowTex('verdant', [[0, 'rgba(99, 230, 150, 0.34)'], [0.7, 'rgba(56, 200, 120, 0.16)'], [1, 'rgba(56, 200, 120, 0)']]);
        ctx.drawImage(vTex, -r, -r, r * 2, r * 2);
        ctx.strokeStyle = '#7cffaa'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.rotate(-now * 0.0018);
        ctx.strokeStyle = 'rgba(180, 255, 205, 0.75)'; ctx.lineWidth = 2;
        ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      } else if (z.kind === 'chrono_dome') {
        const r = z.radius * 18;
        ctx.globalAlpha = Math.min(1, (1 - frac) * 3.5) * 0.88;
        const cTex = getGlowTex('chrono', [[0, 'rgba(94, 242, 255, 0.30)'], [0.75, 'rgba(30, 110, 180, 0.18)'], [1, 'rgba(0,0,0,0)']]);
        ctx.drawImage(cTex, -r, -r, r * 2, r * 2);
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#7ef4ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.stroke();
        // 12 clock ticks + rotating clock hands!
        for (let t = 0; t < 12; t++) {
          const a = (t / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
          ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
          ctx.stroke();
        }
        ctx.strokeStyle = '#ffe699'; ctx.lineWidth = 3.2;
        const handA = frac * Math.PI * 4 - Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(handA) * r * 0.72, Math.sin(handA) * r * 0.72); ctx.stroke();
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(handA * 0.25) * r * 0.48, Math.sin(handA * 0.25) * r * 0.48); ctx.stroke();
      } else if (z.kind === 'sword_portal') {
        const r = z.radius * 18;
        ctx.globalAlpha = Math.sin(Math.min(1, frac) * Math.PI) * 0.72;
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2.6;
        ctx.setLineDash([10, 6]);
        ctx.beginPath(); ctx.arc(0, 0, r, now * 0.003, now * 0.003 + Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      } else if (z.kind === 'supernova_core') {
        const r = z.radius * 18;
        if (!z.burstDone) {
          const k = z.t / z.burstAt;
          const cr = 34 * (1 - k * 0.5);
          ctx.globalAlpha = 0.9;
          const sTex = getGlowTex('snova_ch', [[0, 'rgba(255,255,255,0.95)'], [0.5, 'rgba(255,214,102,0.55)'], [1, 'rgba(0,0,0,0)']]);
          ctx.drawImage(sTex, -cr * 2.5, -cr * 2.5, cr * 5, cr * 5);
        } else {
          const k = (z.t - z.burstAt) / Math.max(0.1, z.dur - z.burstAt);
          ctx.globalAlpha = Math.max(0, 1 - k);
          const sTex = getGlowTex('snova_b', [[0, 'rgba(255,255,255,0.92)'], [0.35, 'rgba(255,214,102,0.55)'], [0.7, 'rgba(255,94,226,0.30)'], [1, 'rgba(0,0,0,0)']]);
          const br = r * (0.35 + k * 0.85);
          ctx.drawImage(sTex, -br, -br, br * 2, br * 2);
          // 12 Rotating Prismatic Rainbow Star Beams!
          for (let b = 0; b < 12; b++) {
            const a = (b / 12) * Math.PI * 2 + k * 0.9;
            ctx.strokeStyle = `hsl(${(b * 30 + now * 0.3) % 360}, 100%, 72%)`;
            ctx.lineWidth = (1 - k) * 9 + 1.5;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // 2) Afterimages (Gale Crescent & Omnislash)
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

    // 3) Shockwaves (Inward & Outward)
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
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, rad), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4) Black Hole Singularities
    for (const z of state.zones) {
      if (z.kind === 'black_hole') {
        drawBlackHoleSingularity(ctx, z, gridToWorld, getGroundScreenY, LAND_ELEV, now);
      }
    }

    // 5) Projectiles (Gale Crescent, Frost Shards, Solar Chakram)
    for (const pr of state.projectiles) {
      const p = gridToWorld(pr.gx, pr.gy);
      const sy = getGroundScreenY(pr.gx, pr.gy, LAND_ELEV, 0) - 16;
      ctx.save();
      ctx.translate(p.wx, sy);

      if (pr.kind === 'gale') {
        const v1 = gridToWorld(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1);
        const v1y = getGroundScreenY(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1, LAND_ELEV, 0) - 16;
        const sa = Math.atan2(v1y - sy, v1.wx - p.wx);
        ctx.rotate(sa);
        ctx.globalAlpha = Math.min(1, pr.life * 3);
        ctx.strokeStyle = '#2dc4b6'; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(-9, 0, 24, -0.9, 0.9); ctx.stroke();
        ctx.strokeStyle = '#b6fff6'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(-7, 0, 24, -0.82, 0.82); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(-5, 0, 24, -0.65, 0.65); ctx.stroke();
      } else if (pr.kind === 'frost_shard') {
        const v1 = gridToWorld(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1);
        const v1y = getGroundScreenY(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1, LAND_ELEV, 0) - 16;
        ctx.rotate(Math.atan2(v1y - sy, v1.wx - p.wx));
        ctx.fillStyle = '#7ce8ff';
        ctx.beginPath();
        ctx.moveTo(14, 0); ctx.lineTo(-8, -5); ctx.lineTo(-4, 0); ctx.lineTo(-8, 5);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-2, -1.5, 11, 3);
      } else if (pr.kind === 'solar_chakram') {
        ctx.rotate(pr.rot);
        ctx.strokeStyle = '#ff9f1c'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fff0a6'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffd166';
        for (let b = 0; b < 4; b++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(16, -4); ctx.lineTo(27, 0); ctx.lineTo(16, 4);
          ctx.closePath(); ctx.fill();
        }
      }
      ctx.restore();
    }

    // 6) Omnislash Rifts
    for (const sl of state.slashes) {
      const p = gridToWorld(sl.gx, sl.gy);
      const sy = getGroundScreenY(sl.gx, sl.gy, LAND_ELEV, 0) - 18;
      const k = sl.t / sl.dur;
      ctx.save();
      ctx.translate(p.wx, sy);
      ctx.rotate(sl.angle);
      ctx.globalAlpha = Math.max(0, 1 - k * 0.85);
      const w = (1 - k * 0.5) * 8;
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

    // 7) Falling Astral Meteors
    for (const m of state.meteors) {
      const lp = gridToWorld(m.landGx, m.landGy);
      const ly = getGroundScreenY(m.landGx, m.landGy, LAND_ELEV, 0);
      if (m.t > -0.35) {
        const prog = Math.max(0, Math.min(1, m.t / m.fallDur));
        // Telegraph ground shadow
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
        const zH = (1 - prog) * (m.big ? 430 : 320);
        const mx = lp.wx + (1 - prog) * 105;
        const my = ly - zH;
        const rad = 18 * m.size;
        ctx.save();
        // Fiery astral tail
        const tg = ctx.createLinearGradient(mx, my, mx + 60, my - 135);
        tg.addColorStop(0, 'rgba(255, 224, 255, 0.95)');
        tg.addColorStop(0.4, 'rgba(180, 96, 255, 0.72)');
        tg.addColorStop(1, 'rgba(120, 40, 210, 0)');
        ctx.strokeStyle = tg;
        ctx.lineWidth = rad * 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 60, my - 135); ctx.stroke();

        // Crystal meteor core
        ctx.fillStyle = '#c88aff';
        ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(mx - rad * 0.2, my - rad * 0.2, rad * 0.45, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // 8) Lightning Bolts (Volt Chain)
    for (const l of state.lightnings) {
      const p1 = gridToWorld(l.x1, l.y1);
      const y1 = getGroundScreenY(l.x1, l.y1, LAND_ELEV, 0) - l.z1;
      const p2 = gridToWorld(l.x2, l.y2);
      const y2 = getGroundScreenY(l.x2, l.y2, LAND_ELEV, 0) - l.z2;
      const alpha = Math.max(0, 1 - l.t / l.dur);
      drawLightningBolt(ctx, p1.wx, y1, p2.wx, y2, l.color, l.kind === 'pillar' ? 6 : 3.5, alpha);
    }

    // 9) Cyber Railgun Beams
    for (const b of state.beams) {
      const p1 = gridToWorld(b.gx, b.gy);
      const y1 = getGroundScreenY(b.gx, b.gy, LAND_ELEV, 0) - 18;
      const p2 = gridToWorld(b.gx + b.nx * b.length, b.gy + b.ny * b.length);
      const y2 = getGroundScreenY(b.gx + b.nx * b.length, b.gy + b.ny * b.length, LAND_ELEV, 0) - 18;
      ctx.save();
      ctx.lineCap = 'round';
      if (!b.fired) {
        const k = b.t / b.chargeDur;
        ctx.strokeStyle = `rgba(56, 248, 255, ${0.35 + k * 0.65})`;
        ctx.lineWidth = 2 + k * 4;
        ctx.setLineDash([10, 6]);
        ctx.beginPath(); ctx.moveTo(p1.wx, y1); ctx.lineTo(p2.wx, y2); ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const k = (b.t - b.chargeDur) / b.fireDur;
        const alpha = Math.max(0, 1 - k);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#00b4d8';
        ctx.lineWidth = (1 - k * 0.45) * 34;
        ctx.beginPath(); ctx.moveTo(p1.wx, y1); ctx.lineTo(p2.wx, y2); ctx.stroke();
        ctx.strokeStyle = '#66f7ff';
        ctx.lineWidth = (1 - k * 0.45) * 18;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = (1 - k * 0.45) * 7;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 9b) Falling Heavenly Swords (Vạn Kiếm Quy Tông)
    for (const sw of state.swords) {
      if (sw.t < 0) continue;
      const p = gridToWorld(sw.gx, sw.gy);
      const gy = getGroundScreenY(sw.gx, sw.gy, LAND_ELEV, 0);
      const fallP = Math.min(1, sw.t / sw.fallDur);
      const zH = (1 - fallP) * 260;
      const fade = sw.hit ? Math.max(0, 1 - (sw.t - sw.fallDur) / sw.stickDur) : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.wx, gy - zH);
      // Golden blade + glowing crossguard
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

    // 9c) Blazing Fire Dragons (Hỏa Long Bạo Xung)
    for (const dr of state.dragons) {
      ctx.save();
      for (let t = 0; t < dr.trail.length; t++) {
        const pt = dr.trail[t];
        const tp = gridToWorld(pt.gx, pt.gy);
        const ty = getGroundScreenY(pt.gx, pt.gy, LAND_ELEV, 0) - 22;
        const frac = (t + 1) / dr.trail.length;
        const rad = 10 + frac * 16;
        ctx.globalAlpha = frac * 0.72;
        ctx.fillStyle = t % 2 === 0 ? '#ff4518' : '#ff9d2e';
        ctx.beginPath(); ctx.arc(tp.wx, ty, rad, 0, Math.PI * 2); ctx.fill();
      }
      const hp = gridToWorld(dr.gx, dr.gy);
      const hy = getGroundScreenY(dr.gx, dr.gy, LAND_ELEV, 0) - 24;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ff2a00';
      ctx.beginPath(); ctx.arc(hp.wx, hy, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffae2b';
      ctx.beginPath(); ctx.arc(hp.wx, hy, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff5be';
      ctx.beginPath(); ctx.arc(hp.wx - 5, hy - 4, 4, 0, Math.PI * 2); ctx.arc(hp.wx + 5, hy - 4, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 10) Particles
    for (const pt of state.particles) {
      if (!isNear(pt.gx, pt.gy, 34)) continue;
      const p = gridToWorld(pt.gx, pt.gy);
      const sy = getGroundScreenY(pt.gx, pt.gy, LAND_ELEV, 0);
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(p.wx + pt.ox), Math.round(sy + pt.oy), pt.size, pt.size);
      ctx.restore();
    }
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

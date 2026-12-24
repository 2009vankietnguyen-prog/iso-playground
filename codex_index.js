(() => {
  'use strict';

  /**
   * GRAND ENCYCLOPEDIA / INDEX SYSTEM (codex_index.js — window.CODEX_INDEX)
   * Hotkey [B] or click the Tome button on the bottom dock.
   * Covers EVERYTHING in ISO PLAYGROUND across 7 interactive searchable tabs:
   *   1) 6 Biomes (Worlds)
   *   2) 24 Monsters (Bestiary w/ live personal Kill Counter & real PNG sprites!)
   *   3) 6 Bosses × 2 Forms (Form 1 + Awakened Form 2 portraits & stats!)
   *   4) Weapons, Armor & Tools (full T1-T6 weapon passives & crafting ladder)
   *   5) 15 Hero Skills (icons, mana, cooldown, damage & unlock rules)
   *   6) Relics & Rare Items (12 Relics + materials/potions)
   *   7) Buildings, Services & NPCs
   */

  const BIOME_GUIDE = [
    { key: 'MEADOW',  vi: 'Central Meadow (Thảo Nguyên)', tier: 'T1 • LV. 1–10',  q: '[Q] Wind Dash — Lướt gió tạo vệt lá',       boss: 'Galewind Golem → Stormbreaker Colossus', mobRange: '150 – 1.2K HP',  desc: 'Thế giới khởi đầu đầy nắng với Thành Đá Cổ, cối xay gió và Tòa Thị Chính. Nơi đặt Bệ Lõi Thiên Cầu để cắm đủ 6 Mảnh Lõi.' },
    { key: 'WOODS',   vi: 'Emerald Woods (Rừng Ngọc)',    tier: 'T2 • LV. 18–25', q: '[Q] Firefly Sonar — Quét đền & rễ phát sáng', boss: 'Elder Bramblehorn → Blightcrown Sovereign', mobRange: '30K – 240K HP', desc: 'Đại ngàn cổ thụ rậm rạp, thung lũng nấm phát quang và Đại Thụ Thế Giới. Ban đêm rễ phát sáng mở lối tắt bí mật.' },
    { key: 'PYRAMID', vi: 'Sunken Pyramid (Kim Tự Tháp)', tier: 'T3 • LV. 36–45', q: '[Q] Sand Shift — Lướt cát tránh bão',        boss: 'Solar Pharaoh → Eclipse Sun-God Ra',       mobRange: '8M – 65M HP',   desc: 'Đế chế sa mạc với Kim Tự Tháp 10 bậc, ốc đảo xanh và 4 trụ gương Obelisk. Rương ảo ảnh hiện rõ nhất lúc Hoàng Hôn.' },
    { key: 'FROST',   vi: 'Frost Citadel (Thành Băng)',   tier: 'T4 • LV. 56–65', q: '[Q] Frost Skate — Trượt siêu tốc 1.55×',     boss: 'Glacial Dreadknight → Absolute Zero',      mobRange: '2.5B – 20B HP', desc: 'Lục địa băng cực Bắc với hồ băng gương và Lâu Đài Pha Lê. Thắp 4 Đài Lửa Cổ để giữ ấm tuyến đại lộ băng.' },
    { key: 'FOUNDRY', vi: 'Iron Foundry (Lò Cao Sắt)',    tier: 'T5 • LV. 76–85', q: '[Q] Steam Boost — Xả hơi tăng tốc & phá đá', boss: 'Molten Furnace Titan → Supernova Titan',   mobRange: '1T – 8T HP',    desc: 'Tổ hợp công nghiệp hơi nước 4 ống khói, sông dung nham và đường ray xe goòng. Mở 3 van hơi đúng thứ tự 1 → 2 → 3.' },
    { key: 'CYBER',   vi: 'Neon Metropolis (Đô Thị Neon)',tier: 'T6 • LV. 105–120',q: '[Q] Cyber-Vision — Soi mạch cáp ngầm',       boss: 'Cyber Seraph MK-IX → Omega Overdrive',     mobRange: '500T – 4Qa HP', desc: 'Siêu đô thị ánh sáng đỉnh cao mạnh nhất 6 thế giới. Khai phá 3 trạm biến áp mở cổng laser và săn Thần Kiếm Hố Đen.' }
  ];

  const WEAPON_PASSIVE_INFO = {
    emerald_glaive:    'Tầm chém +1.0 ô • +4% Chí mạng • Vệt chém Ngọc Lục Bảo',
    verdant_reaper:    'Hút 4.5% Max HP mỗi đòn trúng • +6% Chí mạng',
    solar_blade:       'Sát thương +15% • Combo 3 gây Thiêu Đốt quanh Hero',
    eclipse_scimitar:  'Sát thương +22% • +8% Chí mạng • Combo 3 đốt lửa diện rộng',
    crystal_sword:     'Combo 3 gây Đóng Băng làm chậm kẻ địch',
    frost_battleaxe:   'Tầm chém +0.9 ô • +8% Chí mạng • Combo 3 Đóng Băng',
    magma_hammer:      'Combo 3 xoay 1.25× sát thương + nổ lửa Thiêu Đốt',
    supernova_cleaver: 'Tầm chém +1.1 ô • +10% Chí mạng • Combo 3 nổ 1.35× AoE',
    neon_katana:       '+15% Chí mạng • Combo 3 giật Sét Tê Liệt',
    singularity_edge:  'Tầm +1.4 ô • +16% Crit • Hút 4% HP • Combo 3 hút quái mini như Hố Đen!'
  };

  const FACILITIES_INFO = [
    { id: 'fac_craft', ico: '⚒', name: 'Bàn Chế Tạo (30 Công Thức)', tag: 'NHÀ CHÍNH', desc: 'Chế tạo đầy đủ Vũ khí T1→T6, Giáp Trụ, Công cụ và Chế hàng loạt ×1 / ×5 / Max đối với Đồ Ăn & Thuốc.' },
    { id: 'fac_forge', ico: '🔥', name: 'Đe Rèn Cường Hóa (+1 → +10)', tag: 'LÒ RÈN', desc: 'Cường hóa Vũ Khí (+15% Tổng ATK/cấp, tối đa +150%) và Giáp Trụ (+45 HP & +2% DEF/cấp) bằng Gold, Quặng Sắt & Đá Cường Hóa.' },
    { id: 'fac_stash', ico: '📦', name: 'Rương Kho Cất Đồ (24 Ô)', tag: 'NHÀ CHÍNH / TÚI [E]', desc: 'Lưu trữ vũ khí sưu tầm & nguyên liệu quý xuyên suốt cả 6 thế giới. Mở trực tiếp tại Nhà Chính hoặc bấm nút Kho Đồ trong Túi [E].' },
    { id: 'fac_shop',  ico: '🛒', name: 'Cửa Hàng Thương Nhân', tag: 'CHỢ / CỬA HÀNG', desc: 'Mua nâng cấp vĩnh viễn (Giày Tốc, Đèn Lồng, Bùa Hút Đồ, Bản Đồ, Mở Rộng Túi +8 Ô), Bình Thuốc, Sợi Cỏ, Đá Cường Hóa và bán mọi đồ thừa.' },
    { id: 'fac_board', ico: '📋', name: 'Bảng Tin Quán Trọ & Hợp Đồng', tag: 'QUÁN TRỌ', desc: 'Đọc 4 tin đồn kho báu bí mật của 6 đảo và nhận/giao nộp Hợp Đồng săn nguyên liệu lấy Gold & EXP.' },
    { id: 'fac_sleep', ico: '🛏', name: 'Giường Ngủ (06:00 / 20:00)', tag: 'NHÀ CHÍNH / NHÀ DÂN', desc: 'Hồi đầy 100% HP & Stamina tức thì, chuyển nhanh sang 06:00 Sáng an toàn hoặc 20:00 Đêm Săn Kho Báu (rớt Mảnh Ánh Sao & ×1.8 Gold).' },
    { id: 'fac_dummy', ico: '🎯', name: 'Bù Nhìn Tập Luyện & Đo DPS', tag: 'QUẢNG TRƯỜNG', desc: 'Đo sát thương thực tế, DPS và Max Crit của mọi combo vũ khí & 15 kỹ năng. Bấm [F] để gọi 3 Dummy cùng lúc test AoE!' },
    { id: 'fac_waystone', ico: '❖', name: 'Cột Dịch Chuyển Waystone', tag: '24 CỘT / 6 ĐẢO', desc: 'Mỗi đảo có 4 Waystone ở 4 hướng. Kích hoạt bằng [F] để mở bản đồ & dịch chuyển tức thì qua Full Map [Tab].' }
  ];

  const TABS = [
    { id: 'biomes',   label: '🌍 Thế Giới (6)' },
    { id: 'mobs',     label: '👹 Quái Vật (42)' },
    { id: 'bosses',   label: '👑 Boss 2 Dạng (6)' },
    { id: 'gear',     label: '⚔ Vũ Khí & Giáp' },
    { id: 'skills',   label: '⚡ 15 Kỹ Năng' },
    { id: 'items',    label: '✦ Di Vật & Đồ' },
    { id: 'world',    label: '🏛 Công Trình' }
  ];

  const state = {
    open: false,
    tab: 'mobs',
    search: '',
    selectedId: null,
    hooks: {}
  };

  let modalEl = null;

  function fmt(n) {
    if (window.COMBAT_VFX && window.COMBAT_VFX.formatCompact) return window.COMBAT_VFX.formatCompact(n);
    return String(Math.round(n || 0));
  }

  function getItemSprite(id) {
    if (window.GAME_ASSETS && window.GAME_ASSETS.getItemSprite) {
      const sp = window.GAME_ASSETS.getItemSprite(id);
      if (sp && sp.file) return sp.file;
    }
    return null;
  }

  function getMobSprite(def) {
    if (def && def.spriteKey) {
      const m = window.GAME_ASSETS && window.GAME_ASSETS.monsters && window.GAME_ASSETS.monsters[def.spriteKey];
      if (m && m.file) return m.file;
      return `assets/monsters/${def.spriteKey}.png`;
    }
    return null;
  }

  function getBossSprite(key) {
    if (!key) return null;
    const b = window.GAME_ASSETS && window.GAME_ASSETS.bosses && window.GAME_ASSETS.bosses[key];
    if (b && b.file) return b.file;
    return `assets/bosses/${key}.png`;
  }

  function buildEntriesForTab(tab) {
    const out = [];
    const kills = (window.COMBAT_VFX && window.COMBAT_VFX.state && window.COMBAT_VFX.state.kills) || {};
    const bossDefeated = (window.BOSS_SYSTEM && window.BOSS_SYSTEM.state && window.BOSS_SYSTEM.state.defeated) || {};
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    const ownedMap = {};
    if (inv && Array.isArray(inv.slots)) {
      for (const s of inv.slots) if (s && s.qty > 0) ownedMap[s.id] = (ownedMap[s.id] || 0) + s.qty;
    }
    if (window.HERO_EQUIP && window.HERO_EQUIP.slots) {
      for (const v of Object.values(window.HERO_EQUIP.slots)) if (v) ownedMap[v] = (ownedMap[v] || 0) + 1;
    }

    if (tab === 'biomes') {
      const bDefs = (window.BOSS_SYSTEM && window.BOSS_SYSTEM.BOSS_DEFS) || {};
      for (const b of BIOME_GUIDE) {
        const bd = bDefs[b.key];
        const done = !!bossDefeated[b.key];
        out.push({
          id: `bio_${b.key}`,
          name: b.vi,
          sub: b.tier,
          tag: done ? '✓ Chinh phục' : b.key,
          tagDone: done,
          img: bd ? getBossSprite(bd.assetKey) : null,
          emo: '🌍',
          badge: `${b.tier} • Quái ${b.mobRange}`,
          stats: [
            ['Boss Chính', b.boss.split('→')[0].trim()],
            ['Dạng 2', b.boss.split('→')[1].trim()],
            ['Máu Quái', b.mobRange],
            ['Kỹ Năng [Q]', b.q.split('—')[0].trim()]
          ],
          desc: b.desc,
          extra: `⚡ Cơ chế riêng: ${b.q}`
        });
      }
    } else if (tab === 'mobs') {
      const mDefs = (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.MONSTER_DEFS) || {};
      for (const [rk, list] of Object.entries(mDefs)) {
        for (const m of list) {
          const kc = kills[m.id] || 0;
          out.push({
            id: `mob_${m.id}`,
            name: m.vi,
            sub: `LV.${m.lv} • ${rk}`,
            tag: kc > 0 ? `×${kc}` : (m.isElite ? '👑 Elite' : `LV.${m.lv}`),
            tagDone: kc > 0,
            elite: !!m.isElite,
            img: getMobSprite(m),
            emo: '👹',
            badge: `${m.isElite ? '👑 ELITE • ' : ''}${rk} • LV.${m.lv} • Kiểu: ${String(m.kind || 'melee').toUpperCase()}`,
            stats: [
              ['❤ Máu (HP)', fmt(m.hp)],
              ['⚔ Sát Thương', `${m.dmg} DMG`],
              ['✨ Kinh Nghiệm', `+${fmt(m.exp)} EXP`],
              ['🪙 Vàng Rớt', `+${fmt(m.gold)} G`],
              ['🎁 Rớt Đồ', m.drop || '—'],
              ['☠ Đã Tiêu Diệt', `${kc} con`]
            ],
            desc: `${m.vi} (${m.en}) sinh sống tại ${rk}. ${m.isElite ? 'Đây là Quái Tinh Anh (Elite) có hào quang vàng, máu cực trâu nhưng rớt nguyên liệu quý gần như 100%!' : 'Thường xuất hiện theo đàn ở Vòng 2–3 ngoài thành phố.'}`,
            extra: `💡 Mẹo: ${m.hover ? 'Quái bay lơ lửng — dùng kỹ năng tầm xa hoặc Hố Đen kéo gom cực hiệu quả.' : 'Lướt né [Space] khi thấy vòng cảnh báo đỏ dưới đất rồi phản công Combo 3!'}`
          });
        }
      }
    } else if (tab === 'bosses') {
      const bDefs = (window.BOSS_SYSTEM && window.BOSS_SYSTEM.BOSS_DEFS) || {};
      for (const [rk, b] of Object.entries(bDefs)) {
        const done = !!bossDefeated[rk];
        out.push({
          id: `boss_${rk}`,
          name: b.vi,
          sub: `${rk} • ${fmt(b.maxHp)} → ${fmt(b.p2MaxHp)}`,
          tag: done ? '✓ Đã hạ' : `LV.${b.lv}`,
          tagDone: done,
          elite: true,
          img: getBossSprite(b.assetKey),
          img2: getBossSprite(b.assetKeyP2),
          imgCap1: 'DẠNG 1',
          imgCap2: 'DẠNG 2 THỨC TỈNH',
          emo: '👑',
          badge: `BOSS 2 DẠNG • ${rk} • LV.${b.lv}`,
          stats: [
            ['❤ HP Dạng 1', fmt(b.maxHp)],
            ['🔥 HP Dạng 2', fmt(b.p2MaxHp)],
            ['🛡 Giáp P2', `-${Math.round((b.p2DR || 0.2) * 100)}% DMG`],
            ['✨ Thưởng EXP', `+${fmt(b.bossExp || 2200)}`],
            ['🪙 Thưởng Gold', `+${fmt(b.gold)} G`],
            ['🎁 Chiến Lợi Phẩm', `${b.lootQty}× ${b.lootId}`]
          ],
          desc: `Dạng 1: ${b.titleVi}.\nKhi máu Dạng 1 về 0, Boss sẽ kích hoạt 2 giây bất tử biến hình thành ${b.p2Vi} (${b.p2TitleVi}) với chiêu thức cuồng bạo hơn!`,
          extra: `🏆 Trạng thái: ${done ? 'Đã chinh phục thành công! Có thể gọi lại trong F4 để farm thêm chiến lợi phẩm.' : 'Chưa bị đánh bại — Hãy rèn đủ vũ khí bậc tương ứng & cường hóa tại Đe Rèn!'}`
        });
      }
    } else if (tab === 'gear') {
      const recs = (window.CRAFTING && window.CRAFTING.RECIPES) || [];
      const defs = state.hooks.getItemDefs ? state.hooks.getItemDefs() : {};
      for (const r of recs) {
        if (r.cat !== 'weapon' && r.cat !== 'armor' && r.cat !== 'tool') continue;
        const own = ownedMap[r.id] || 0;
        const passive = WEAPON_PASSIVE_INFO[r.id];
        const ingStr = (r.ingredients || []).map((x) => `${x.qty}× ${x.label}`).join(', ');
        out.push({
          id: `gear_${r.id}`,
          name: r.name,
          sub: `${r.tier || ''} • ${r.stat || ''}`,
          tag: own > 0 ? `Có ×${own}` : (r.tier || r.cat.toUpperCase()),
          tagDone: own > 0,
          elite: r.tierCls === 't-leg',
          img: getItemSprite(r.id),
          emo: r.cat === 'weapon' ? '⚔' : (r.cat === 'armor' ? '🛡' : '⚒'),
          badge: r.tag || r.cat.toUpperCase(),
          stats: [
            ['Chỉ Số', r.stat || '—'],
            ['Phân Bậc', r.tier || 'T1'],
            ['Đang Sở Hữu', own > 0 ? `×${own}` : 'Chưa có'],
            ['Nơi Chế Tạo', 'Bàn Chế Tạo (Nhà Chính)']
          ],
          desc: r.desc || (defs[r.id] && defs[r.id].desc) || '',
          extra: `${passive ? `✨ Nội tại đặc biệt: ${passive}\n` : ''}🧱 Nguyên liệu: ${ingStr}`
        });
      }
    } else if (tab === 'skills') {
      const hs = window.HERO_SKILLS;
      const list = (hs && hs.SKILLS) || [];
      for (const sk of list) {
        const unlocked = hs ? hs.isSkillUnlocked(sk.id) : true;
        out.push({
          id: `sk_${sk.id}`,
          name: sk.vi,
          sub: `💧${sk.mana} MP • ⏱${sk.cd}s`,
          tag: unlocked ? '✓ Mở' : '🔒 Khóa',
          tagDone: unlocked,
          elite: sk.cd >= 10,
          img: hs ? hs.getSkillIconSrc(sk) : null,
          emo: '⚡',
          badge: `${sk.tagVi || ''} • Hệ: ${String(sk.element || '').toUpperCase()}`,
          stats: [
            ['💧 Hao Mana', `${sk.mana} MP`],
            ['⏱ Hồi Chiêu', `${sk.cd.toFixed(1)} giây`],
            ['⚔ Hiệu Quả', sk.dmgTextVi || '—'],
            ['🔓 Mở Khóa', sk.unlockVi || 'Sẵn có']
          ],
          desc: sk.descVi || '',
          extra: `🔥 Mẹo Combo: ${sk.comboVi || 'Gắn vào thanh 5 ô phím [Z–R] trong Túi Đồ [E] -> Tab Kỹ Năng!'}`
        });
      }
    } else if (tab === 'items') {
      const rel = window.RELICS_SYSTEM;
      if (rel && Array.isArray(rel.RELICS)) {
        for (const r of rel.RELICS) {
          const own = !!(rel.state && rel.state.owned && rel.state.owned[r.id]);
          const sp = window.GAME_ASSETS && window.GAME_ASSETS.getRelicSprite && window.GAME_ASSETS.getRelicSprite(r.id);
          out.push({
            id: `rel_${r.id}`,
            name: r.vi,
            sub: 'Di Vật (Relic)',
            tag: own ? '✓ Có' : '🔒',
            tagDone: own,
            elite: r.src === 'boss',
            img: sp ? sp.file : null,
            emo: r.ico || '✦',
            badge: r.src === 'boss' ? '👑 DI VẬT BOSS' : '✦ DI VẬT KHO BÁU',
            stats: [
              ['Phân Loại', 'Trang bị ô Di Vật (3 ô)'],
              ['Nguồn Rớt', r.src === 'boss' ? 'Hạ gục Boss' : 'Rương Ổ Quái / Thử Thách'],
              ['Trạng Thái', own ? 'Đã sở hữu ✓' : 'Chưa nhặt được']
            ],
            desc: r.dVi || '',
            extra: '💡 Mở Túi Đồ [E] → Tab Di Vật để đeo tối đa 3 Di Vật cộng dồn sức mạnh!'
          });
        }
      }
      const defs = state.hooks.getItemDefs ? state.hooks.getItemDefs() : {};
      const sellMap = (window.RPG_SYSTEMS && window.RPG_SYSTEMS.SELL_PRICES) || {};
      for (const [id, def] of Object.entries(defs)) {
        if (def.category === 'Weapon' || def.category === 'Armor' || def.category === 'Tool') continue;
        const own = ownedMap[id] || 0;
        out.push({
          id: `it_${id}`,
          name: def.name || id,
          sub: def.category || 'Material',
          tag: own > 0 ? `×${own}` : (sellMap[id] ? `${sellMap[id]}G` : 'Item'),
          tagDone: own > 0,
          elite: def.category === 'Rare',
          img: getItemSprite(id),
          emo: def.category === 'Food' ? '🧪' : '📦',
          badge: `VẬT PHẨM • ${String(def.category || 'Material').toUpperCase()}`,
          stats: [
            ['Đang Trong Túi', `${own}`],
            ['Giá Bán Shop', sellMap[id] ? `${sellMap[id]} Gold` : 'Không bán'],
            ['Mã Vật Phẩm', id]
          ],
          desc: def.desc || 'Tài nguyên thu thập trong thế giới mở ISO Playground.',
          extra: '💡 Có thể cất gọn vào Rương Kho 24 Ô trong Nhà Chính hoặc bán lấy Gold tại Cửa Hàng.'
        });
      }
    } else if (tab === 'world') {
      for (const f of FACILITIES_INFO) {
        out.push({
          id: f.id,
          name: f.name,
          sub: f.tag,
          tag: '✓ Sẵn có',
          tagDone: true,
          img: null,
          emo: f.ico,
          badge: `CÔNG TRÌNH & HỆ THỐNG • ${f.tag}`,
          stats: [
            ['Vị Trí', f.tag],
            ['Phím Tương Tác', '[F] Tương tác']
          ],
          desc: f.desc,
          extra: '💡 Dùng La Bàn 360° phía trên màn hình hoặc bấm [Tab] mở Bản Đồ Lớn để định vị nhanh!'
        });
      }
    }
    return out;
  }

  function computeCompletionPct() {
    let done = 0, total = 0;
    const kills = (window.COMBAT_VFX && window.COMBAT_VFX.state && window.COMBAT_VFX.state.kills) || {};
    const mDefs = (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.MONSTER_DEFS) || {};
    for (const list of Object.values(mDefs)) {
      for (const m of list) { total++; if ((kills[m.id] || 0) > 0) done++; }
    }
    const bossDef = (window.BOSS_SYSTEM && window.BOSS_SYSTEM.state && window.BOSS_SYSTEM.state.defeated) || {};
    for (const b of BIOME_GUIDE) { total++; if (bossDef[b.key]) done++; }
    const rel = window.RELICS_SYSTEM;
    if (rel && Array.isArray(rel.RELICS)) {
      for (const r of rel.RELICS) { total++; if (rel.state && rel.state.owned && rel.state.owned[r.id]) done++; }
    }
    return total > 0 ? Math.round((done / total) * 100) : 0;
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'codex-modal';
    modalEl.innerHTML = `
      <div class="cdx-window" role="dialog" aria-modal="true">
        <div class="cdx-header">
          <div class="cdx-brand">
            <img src="assets/skills/codex_tome.png" alt="Index" />
            <div>
              <div class="cdx-title">📖 BÁCH KHOA TOÀN THƯ — GAME INDEX [B]</div>
              <div class="cdx-sub">Toàn bộ Thế Giới, 24 Quái Vật, 6 Boss 2 Dạng, Vũ Khí, 15 Kỹ Năng &amp; Công Trình</div>
            </div>
          </div>
          <div class="cdx-head-right">
            <input type="text" class="cdx-search" id="cdx-search" placeholder="🔍 Tìm tên, biome, hệ..." />
            <div class="cdx-prog-wrap" title="Tiến độ sưu tầm Bestiary + Boss + Di Vật">
              <span id="cdx-pct-txt">0%</span>
              <div class="cdx-prog-bar"><div class="cdx-prog-fill" id="cdx-pct-fill" style="width:0%"></div></div>
            </div>
            <button class="rpg-m-x" id="cdx-close">✕ [Esc]</button>
          </div>
        </div>
        <div class="cdx-tabs" id="cdx-tabs">
          ${TABS.map((t) => `<button class="cdx-tab ${t.id === state.tab ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}
        </div>
        <div class="cdx-body">
          <div class="cdx-grid-pane" id="cdx-grid"></div>
          <div class="cdx-detail-pane" id="cdx-detail"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener('mousedown', (e) => { if (e.target === modalEl) close(); });
    modalEl.addEventListener('wheel', (e) => e.stopPropagation());
    modalEl.querySelector('#cdx-close').onclick = close;
    modalEl.querySelector('#cdx-search').oninput = (e) => {
      state.search = String(e.target.value || '').trim().toLowerCase();
      render();
    };
    modalEl.querySelector('#cdx-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.cdx-tab');
      if (!btn) return;
      state.tab = btn.dataset.tab;
      state.selectedId = null;
      modalEl.querySelectorAll('.cdx-tab').forEach((b) => b.classList.toggle('active', b === btn));
      if (window.AudioSFX) window.AudioSFX.play('ui_open');
      render();
    });
    return modalEl;
  }

  function render() {
    const el = ensureModal();
    const pct = computeCompletionPct();
    el.querySelector('#cdx-pct-txt').textContent = `${pct}%`;
    el.querySelector('#cdx-pct-fill').style.width = `${pct}%`;

    const all = buildEntriesForTab(state.tab);
    const q = state.search;
    const filtered = q
      ? all.filter((it) => (`${it.name} ${it.sub} ${it.badge} ${it.desc}`).toLowerCase().includes(q))
      : all;

    if (filtered.length > 0 && !filtered.some((x) => x.id === state.selectedId)) {
      state.selectedId = filtered[0].id;
    }

    const grid = el.querySelector('#cdx-grid');
    if (filtered.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;padding:30px;text-align:center;color:#9b90b5;">Không tìm thấy mục nào khớp với "${q}".</div>`;
    } else {
      grid.innerHTML = filtered.map((it) => `
        <button type="button" class="cdx-card ${it.id === state.selectedId ? 'active' : ''} ${it.elite ? 'elite' : ''}" data-cid="${it.id}">
          ${it.tag ? `<span class="cdx-tag-top ${it.tagDone ? 'done' : ''}">${it.tag}</span>` : ''}
          <div class="cdx-card-thumb">
            ${it.img ? `<img src="${it.img}" alt="${it.name}" onerror="this.style.display='none'" />` : `<span class="cdx-emo">${it.emo || '✦'}</span>`}
          </div>
          <div class="cdx-card-name">${it.name}</div>
          <div class="cdx-card-sub">${it.sub || ''}</div>
        </button>
      `).join('');
      grid.querySelectorAll('[data-cid]').forEach((btn) => {
        btn.onclick = () => { state.selectedId = btn.dataset.cid; render(); };
      });
    }

    const sel = filtered.find((x) => x.id === state.selectedId) || filtered[0];
    const det = el.querySelector('#cdx-detail');
    if (!sel) {
      det.innerHTML = `<div style="color:#9b90b5;margin-top:40px;">Chọn 1 mục bên trái để xem thông tin chi tiết.</div>`;
      return;
    }

    const stageHtml = sel.img2
      ? `
        <div class="cdx-det-img-box"><img src="${sel.img}" alt="" /><span class="cdx-det-img-cap">${sel.imgCap1 || 'FORM 1'}</span></div>
        <div class="cdx-det-img-box" style="border-color:#ff5e7e;"><img src="${sel.img2}" alt="" /><span class="cdx-det-img-cap" style="color:#ff9ab0;">${sel.imgCap2 || 'FORM 2'}</span></div>
      `
      : `<div class="cdx-det-img-box">${sel.img ? `<img src="${sel.img}" alt="" />` : `<span style="font-size:48px;">${sel.emo || '✦'}</span>`}</div>`;

    const statsHtml = (sel.stats || []).map(([k, v]) => `<div class="cdx-stat-box"><span>${k}</span><strong>${v}</strong></div>`).join('');

    det.innerHTML = `
      <div class="cdx-det-stage">${stageHtml}</div>
      <div class="cdx-det-name">${sel.name}</div>
      <div class="cdx-det-badge">${sel.badge || ''}</div>
      <div class="cdx-stats-grid">${statsHtml}</div>
      <div class="cdx-det-desc">${String(sel.desc || '').replace(/\n/g, '<br/>')}</div>
      ${sel.extra ? `<div class="cdx-det-extra">${String(sel.extra).replace(/\n/g, '<br/>')}</div>` : ''}
    `;
  }

  function open(tab) {
    if (state.hooks.onBeforeOpen) state.hooks.onBeforeOpen();
    if (tab && TABS.some((t) => t.id === tab)) state.tab = tab;
    state.open = true;
    ensureModal();
    modalEl.querySelectorAll('.cdx-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
    render();
    modalEl.classList.add('show');
    if (window.AudioSFX) window.AudioSFX.play('ui_open');
  }

  function close() {
    if (state.open && window.AudioSFX) window.AudioSFX.play('ui_close');
    state.open = false;
    if (modalEl) modalEl.classList.remove('show');
  }

  function toggle() {
    if (state.open) close();
    else open();
  }

  // Auto-inject Codex Tome button into bottom #rpg-action-dock!
  function injectDockButton() {
    const dock = document.getElementById('rpg-action-dock');
    if (!dock || document.getElementById('dock-codex')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dock-slot';
    btn.id = 'dock-codex';
    btn.title = 'Bách Khoa Toàn Thư / Index [B]';
    btn.innerHTML = `<span class="dock-key">B</span><span class="dock-ico"><img class="rpg-ui-ico" src="assets/ui/ui_codex.png?v=34" alt="Index" /></span>`;
    btn.onclick = (e) => { e.stopPropagation(); toggle(); };
    const beforeEl = document.getElementById('dock-journal') || document.getElementById('dock-map');
    if (beforeEl && beforeEl.parentNode === dock) dock.insertBefore(btn, beforeEl);
    else dock.appendChild(btn);
  }

  const _cdxDockTimer = setInterval(() => {
    injectDockButton();
    if (document.getElementById('dock-codex')) clearInterval(_cdxDockTimer);
  }, 900);
  window.addEventListener('DOMContentLoaded', () => setTimeout(injectDockButton, 400));

  window.CODEX_INDEX = {
    get isOpen() { return state.open; },
    open,
    close,
    toggle,
    render,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();

(() => {
  'use strict';

  const INV_STORAGE_KEY = 'iso_playground_inventory_v1';

  const RECIPES = [
    // --- TOOLS ---
    {
      id: 'wooden_axe', cat: 'tool', tier: 'T1', tierCls: '', stat: '🪓 Chặt Cây',
      name: 'Rìu gỗ', tag: 'CÔNG CỤ KHỞI ĐẦU',
      desc: 'Chế tạo từ 3 Que gỗ. Cho phép chặt cây gỗ khắp 6 thế giới.',
      ingredients: [{ id: 'stick', label: 'Que gỗ', qty: 3 }]
    },
    {
      id: 'stone_axe', cat: 'tool', tier: 'T1', tierCls: '', stat: '🪓 Chặt ×2',
      name: 'Rìu đá', tag: 'NÂNG CẤP CÔNG CỤ',
      desc: 'Sắc bén hơn, chặt đổ cây chỉ trong 2 nhát bổ gọn gàng.',
      ingredients: [
        { id: 'stick', label: 'Que gỗ', qty: 2 },
        { id: 'stone', label: 'Đá cuội / Quặng', qty: 2, anyStone: true }
      ]
    },
    {
      id: 'iron_axe', cat: 'tool', tier: 'T2', tierCls: '', stat: '🪓 Chặt ×3',
      name: 'Rìu sắt rèn', tag: 'CÔNG CỤ CAO CẤP',
      desc: 'Rìu thép nặng tay, chặt cây & đập thùng công nghiệp cực nhanh.',
      ingredients: [
        { id: 'iron_ore', label: 'Quặng sắt', qty: 3 },
        { id: 'oak_wood', label: 'Gỗ bất kỳ', qty: 3, anyWood: true }
      ]
    },
    {
      id: 'torch', cat: 'tool', tier: 'T1', tierCls: '', stat: '🔥 Sáng Hang + Đêm',
      name: 'Bó đuốc', tag: 'CHIẾU SÁNG HANG ĐỘNG',
      desc: 'Bắt buộc để soi đường trong Hang Động tối đen và thắp sáng Chậu Lửa dẫn đường.',
      ingredients: [
        { id: 'stick', label: 'Que gỗ', qty: 2 },
        { id: 'oak_wood', label: 'Gỗ bất kỳ', qty: 1, anyWood: true }
      ]
    },
    {
      id: 'brass_lantern', cat: 'tool', tier: 'T2', tierCls: 't-rare', stat: '🏮 Siêu Sáng Hang',
      name: 'Đèn Lồng Đồng', tag: 'ĐÈN THÁM HIỂM CAO CẤP',
      desc: 'Chiếu sáng cực rộng trong Hang Động 160×160 (gấp 1.5× Bó Đuốc) và giúp phát hiện mạch quặng từ xa!',
      ingredients: [
        { id: 'torch', label: 'Bó đuốc', qty: 1 },
        { id: 'iron_ore', label: 'Quặng sắt', qty: 2 },
        { id: 'oak_wood', label: 'Gỗ bất kỳ', qty: 2, anyWood: true }
      ]
    },

    // --- 6-BIOME WEAPON LADDER (T1 Meadow -> T6 Neon!) ---
    {
      id: 'wooden_sword', cat: 'weapon', tier: 'T1 Meadow', tierCls: '', stat: '⚔ +22 ATK',
      name: 'Kiếm gỗ', tag: 'VŨ KHÍ T1 • MEADOW',
      desc: 'Kiếm gỗ cơ bản cho người mới tập chém Slime & Yêu Tinh ở Meadow.',
      ingredients: [
        { id: 'oak_wood', label: 'Gỗ bất kỳ', qty: 2, anyWood: true },
        { id: 'stick', label: 'Que gỗ', qty: 2 }
      ]
    },
    {
      id: 'stone_sword', cat: 'weapon', tier: 'T1 Meadow', tierCls: '', stat: '⚔ +55 ATK',
      name: 'Kiếm đá', tag: 'VŨ KHÍ T1 • MEADOW',
      desc: 'Lưỡi đá mài sắc, đủ sức hạ Heo Rừng Giáp Gai và Vệ Binh Đá.',
      ingredients: [
        { id: 'stone', label: 'Đá cuội / Quặng', qty: 3, anyStone: true },
        { id: 'stick', label: 'Que gỗ', qty: 2 }
      ]
    },
    {
      id: 'iron_sword', cat: 'weapon', tier: 'T1 Boss', tierCls: '', stat: '⚔ +140 ATK',
      name: 'Kiếm sắt', tag: 'VŨ KHÍ T1 ĐỈNH • HẠ BOSS MEADOW',
      desc: 'Thanh thép rèn sắc lẹm, chuyên trị Galewind Golem & Stormbreaker Colossus!',
      ingredients: [
        { id: 'iron_ore', label: 'Quặng sắt', qty: 3 },
        { id: 'oak_wood', label: 'Gỗ bất kỳ', qty: 2, anyWood: true }
      ]
    },
    {
      id: 'emerald_glaive', cat: 'weapon', tier: 'T2 Woods', tierCls: 't-epic', stat: '⚔ +4.2K ATK',
      name: 'Trường Đao Rừng Ngọc', tag: 'VŨ KHÍ T2 • EMERALD WOODS',
      desc: 'Trường đao bọc dây leo lục bảo, phá giáp quái 30K–65K HP của Rừng Ngọc.',
      ingredients: [
        { id: 'oak_wood', label: 'Gỗ bất kỳ', qty: 4, anyWood: true },
        { id: 'glow_shroom', label: 'Nấm phát quang', qty: 3 },
        { id: 'resin', label: 'Nhựa vàng', qty: 2 }
      ]
    },
    {
      id: 'verdant_reaper', cat: 'weapon', tier: 'T2 Boss', tierCls: 't-epic', stat: '⚔ +14.5K ATK',
      name: 'Lưỡi Hái Cổ Thụ', tag: 'VŨ KHÍ T2 ĐỈNH • HẠ BOSS WOODS',
      desc: 'Đại lưỡi hái linh hồn rực sáng, đủ sức chém gục Elder Bramblehorn 2 Dạng!',
      ingredients: [
        { id: 'ancient_leaf', label: 'Lá Cổ Thụ', qty: 1 },
        { id: 'glow_shroom', label: 'Nấm phát quang', qty: 4 },
        { id: 'resin', label: 'Nhựa vàng', qty: 3 }
      ]
    },
    {
      id: 'solar_blade', cat: 'weapon', tier: 'T3 Pyramid', tierCls: 't-epic', stat: '⚔ +1.2M ATK',
      name: 'Nhật Quang Kiếm', tag: 'VŨ KHÍ T3 • SUNKEN PYRAMID',
      desc: 'Thần kiếm sa mạc nung nắng vàng, quét sạch Bọ Cạp & Xác Ướp 8M–18M HP.',
      ingredients: [
        { id: 'palm_wood', label: 'Gỗ cọ sa mạc', qty: 5 },
        { id: 'desert_amber', label: 'Hổ phách sa mạc', qty: 4 },
        { id: 'ancient_relic', label: 'Di vật cổ đại', qty: 1 }
      ]
    },
    {
      id: 'eclipse_scimitar', cat: 'weapon', tier: 'T3 Boss', tierCls: 't-leg', stat: '⚔ +3.8M ATK',
      name: 'Loan Đao Nhật Thực', tag: 'VŨ KHÍ T3 ĐỈNH • HẠ BOSS PYRAMID',
      desc: 'Loan đao hắc diện thạch gắn đĩa nhật thực, khắc tinh của Solar Pharaoh & Ra!',
      ingredients: [
        { id: 'solar_blade', label: 'Nhật Quang Kiếm', qty: 1 },
        { id: 'desert_amber', label: 'Hổ phách sa mạc', qty: 6 },
        { id: 'ancient_relic', label: 'Di vật cổ đại', qty: 2 }
      ]
    },
    {
      id: 'crystal_sword', cat: 'weapon', tier: 'T4 Frost', tierCls: 't-epic', stat: '⚔ +380M ATK',
      name: 'Kiếm Pha Lê Băng', tag: 'VŨ KHÍ T4 • FROST CITADEL',
      desc: 'Kiếm kết tinh từ băng vĩnh cửu, phá nát giáp Sói Tuyết & Valkyrie hàng tỉ máu.',
      ingredients: [
        { id: 'frost_pine', label: 'Gỗ thông băng', qty: 6 },
        { id: 'ice_shard', label: 'Pha lê băng', qty: 5 },
        { id: 'iron_ore', label: 'Quặng sắt', qty: 4 }
      ]
    },
    {
      id: 'frost_battleaxe', cat: 'weapon', tier: 'T4 Boss', tierCls: 't-leg', stat: '⚔ +1.15B ATK',
      name: 'Chiến Rìu Băng Cực', tag: 'VŨ KHÍ T4 ĐỈNH • HẠ BOSS FROST',
      desc: 'Cự rìu độ không tuyệt đối, đối trọng xứng tầm với Glacial Dreadknight 2 Dạng!',
      ingredients: [
        { id: 'crystal_sword', label: 'Kiếm Pha Lê Băng', qty: 1 },
        { id: 'ice_shard', label: 'Pha lê băng', qty: 8 },
        { id: 'frost_pine', label: 'Gỗ thông băng', qty: 6 }
      ]
    },
    {
      id: 'magma_hammer', cat: 'weapon', tier: 'T5 Foundry', tierCls: 't-epic', stat: '⚔ +160B ATK',
      name: 'Búa Chiến Dung Nham', tag: 'VŨ KHÍ T5 • IRON FOUNDRY',
      desc: 'Búa sắt đúc từ lõi lò cao, nghiền nát Bọ Sắt & Rồng Xỉ hàng nghìn tỉ máu.',
      ingredients: [
        { id: 'charred_wood', label: 'Gỗ cháy Foundry', qty: 6 },
        { id: 'iron_ore', label: 'Quặng sắt', qty: 8 },
        { id: 'starlight_dust', label: 'Mảnh Ánh Sao', qty: 2 }
      ]
    },
    {
      id: 'supernova_cleaver', cat: 'weapon', tier: 'T5 Boss', tierCls: 't-leg', stat: '⚔ +480B ATK',
      name: 'Đại Đao Siêu Tân Tinh', tag: 'VŨ KHÍ T5 ĐỈNH • HẠ BOSS FOUNDRY',
      desc: 'Cự đao nứt mạch dung nham & bánh răng đồng, chém xuyên Molten Furnace Titan!',
      ingredients: [
        { id: 'magma_hammer', label: 'Búa Chiến Dung Nham', qty: 1 },
        { id: 'iron_ore', label: 'Quặng sắt', qty: 12 },
        { id: 'charred_wood', label: 'Gỗ cháy Foundry', qty: 8 }
      ]
    },
    {
      id: 'neon_katana', cat: 'weapon', tier: 'T6 Neon', tierCls: 't-leg', stat: '⚔ +85T ATK',
      name: 'Quang Kiếm Cyber', tag: 'VŨ KHÍ T6 • NEON METROPOLIS',
      desc: 'Thanh Katana plasma cao tần cắt xuyên giáp Drone & Sát Thủ Quang Kiếm.',
      ingredients: [
        { id: 'holo_timber', label: 'Gỗ sợi quang Holo', qty: 8 },
        { id: 'neon_core', label: 'Lõi Neon', qty: 6 },
        { id: 'starlight_dust', label: 'Mảnh Ánh Sao', qty: 2 }
      ]
    },
    {
      id: 'singularity_edge', cat: 'weapon', tier: 'T6 MYTHIC', tierCls: 't-leg', stat: '⚔ +260T ATK',
      name: 'Thần Kiếm Hố Đen', tag: 'THẦN BINH TỐI THƯỢNG • T6 NEON',
      desc: 'Đỉnh cao rèn đúc gắn lõi Hố Đen Kỳ Dị ngay chuôi kiếm — dành riêng chinh phục Omega Seraph 50Qa HP!',
      ingredients: [
        { id: 'neon_katana', label: 'Quang Kiếm Cyber', qty: 1 },
        { id: 'neon_core', label: 'Lõi Neon', qty: 10 },
        { id: 'holo_timber', label: 'Gỗ sợi quang Holo', qty: 8 },
        { id: 'boss_crown', label: 'Vương Miện Boss', qty: 1 }
      ]
    },
    // --- v24 EXPANSION: 6 BIOME WEAPONS + 3 BOSS F3 + 5 COSMIC WEAPONS (UP TO 950Sx!) ---
    { id: 'wind_twinblades', cat: 'weapon', tier: 'T1 Meadow+', tierCls: 't-rare', stat: '⚔ +210 ATK', name: 'Song Đao Gió', tag: 'VŨ KHÍ MỞ RỘNG • MEADOW', desc: 'Song đao nhẹ như gió, đánh cực nhanh +12% Crit.', ingredients: [{ id: 'iron_ore', label: 'Quặng sắt', qty: 3 }, { id: 'oak_wood', label: 'Gỗ bất kỳ', qty: 3, anyWood: true }] },
    { id: 'moss_greatmaul', cat: 'weapon', tier: 'T1 Meadow+', tierCls: 't-rare', stat: '⚔ +340 ATK', name: 'Đại Chùy Đá Rêu', tag: 'VŨ KHÍ MỞ RỘNG • MEADOW', desc: 'Chùy đá khắc rune cổ, đập choáng diện rộng.', ingredients: [{ id: 'stone', label: 'Đá cuội', qty: 6 }, { id: 'iron_ore', label: 'Quặng sắt', qty: 3 }] },
    { id: 'elder_vinebow', cat: 'weapon', tier: 'T2 Woods+', tierCls: 't-epic', stat: '⚔ +9.5K ATK', name: 'Cung Dây Leo Cổ Thụ', tag: 'VŨ KHÍ MỞ RỘNG • WOODS', desc: 'Bắn tên năng lượng xanh xuyên mục tiêu tầm xa.', ingredients: [{ id: 'oak_wood', label: 'Gỗ bất kỳ', qty: 5, anyWood: true }, { id: 'resin', label: 'Nhựa vàng', qty: 4 }] },
    { id: 'spore_staff', cat: 'weapon', tier: 'T2 Woods+', tierCls: 't-epic', stat: '⚔ +18K ATK', name: 'Trượng Nấm Bào Tử', tag: 'VŨ KHÍ MỞ RỘNG • WOODS', desc: 'Cầu độc bào tử nổ lan đồng thời hồi MP mỗi đòn trúng.', ingredients: [{ id: 'glow_shroom', label: 'Nấm phát quang', qty: 6 }, { id: 'ancient_leaf', label: 'Lá Cổ Thụ', qty: 1 }] },
    { id: 'anubis_spear', cat: 'weapon', tier: 'T3 Pyramid+', tierCls: 't-leg', stat: '⚔ +2.6M ATK', name: 'Thương Hoàng Kim Anubis', tag: 'VŨ KHÍ MỞ RỘNG • PYRAMID', desc: 'Chọc tầm siêu xa xuyên giáp quái sa mạc.', ingredients: [{ id: 'desert_amber', label: 'Hổ phách sa mạc', qty: 6 }, { id: 'ancient_relic', label: 'Di vật cổ đại', qty: 2 }] },
    { id: 'desert_chakram', cat: 'weapon', tier: 'T3 Pyramid+', tierCls: 't-leg', stat: '⚔ +5.2M ATK', name: 'Song Luân Sa Mạc', tag: 'VŨ KHÍ MỞ RỘNG • PYRAMID', desc: 'Đĩa lửa mặt trời xoay boomerang thiêu đốt mọi quái chạm phải.', ingredients: [{ id: 'desert_amber', label: 'Hổ phách sa mạc', qty: 8 }, { id: 'starlight_dust', label: 'Mảnh Ánh Sao', qty: 2 }] },
    { id: 'aetherion_blades', cat: 'weapon', tier: 'BOSS F3', tierCls: 't-leg', stat: '⚔ +880 ATK', name: 'Song Kiếm Aetherion', tag: 'VŨ KHÍ BOSS TẦNG 3 • MEADOW', desc: 'Kiếm sấm sét hoàng kim rèn từ lõi Boss Tầng 3 Meadow.', ingredients: [{ id: 'wind_twinblades', label: 'Song Đao Gió', qty: 1 }, { id: 'starlight_dust', label: 'Mảnh Ánh Sao', qty: 3 }] },
    { id: 'yggdrathor_scepter', cat: 'weapon', tier: 'BOSS F3', tierCls: 't-leg', stat: '⚔ +48K ATK', name: 'Quyền Trượng Yggdrathor', tag: 'VŨ KHÍ BOSS TẦNG 3 • WOODS', desc: 'Quyền trượng Đại Thụ hồi máu & MP liên tục.', ingredients: [{ id: 'spore_staff', label: 'Trượng Nấm Bào Tử', qty: 1 }, { id: 'ancient_leaf', label: 'Lá Cổ Thụ', qty: 3 }] },
    { id: 'ra_amon_scythe', cat: 'weapon', tier: 'BOSS F3', tierCls: 't-leg', stat: '⚔ +12M ATK', name: 'Tử Đao Ra-Amon', tag: 'VŨ KHÍ BOSS TẦNG 3 • PYRAMID', desc: 'Lưỡi hái hỏa diễm mặt trời chém nổ nhật thực.', ingredients: [{ id: 'desert_chakram', label: 'Song Luân Sa Mạc', qty: 1 }, { id: 'ancient_relic', label: 'Di vật cổ đại', qty: 4 }] },
    { id: 'starlight_greatsword', cat: 'weapon', tier: 'COSMIC I', tierCls: 't-leg', stat: '⚔ +15Qa ATK', name: 'Đại Đao Tinh Quang', tag: 'THẦN BINH VŨ TRỤ • 15Qa', desc: 'Lưỡi đao chứa dải ngân hà, chém sóng tinh quang.', ingredients: [{ id: 'singularity_edge', label: 'Thần Kiếm Hố Đen', qty: 1 }, { id: 'starlight_dust', label: 'Mảnh Ánh Sao', qty: 10 }] },
    { id: 'nebula_scythe', cat: 'weapon', tier: 'COSMIC II', tierCls: 't-leg', stat: '⚔ +600Qi ATK', name: 'Lưỡi Hái Tinh Vân', tag: 'THẦN BINH VŨ TRỤ • 600Qi', desc: 'Gặt linh hồn tinh vân, hút máu & chí mạng cực đại.', ingredients: [{ id: 'starlight_greatsword', label: 'Đại Đao Tinh Quang', qty: 1 }, { id: 'starlight_dust', label: 'Mảnh Ánh Sao', qty: 15 }] },
    { id: 'blackhole_lance', cat: 'weapon', tier: 'COSMIC III', tierCls: 't-leg', stat: '⚔ +28Sx ATK', name: 'Thương Hố Đen', tag: 'THẦN BINH VŨ TRỤ • 28Sx', desc: 'Đâm xuyên không gian tạo hố đen mini hút toàn bộ quái.', ingredients: [{ id: 'nebula_scythe', label: 'Lưỡi Hái Tinh Vân', qty: 1 }, { id: 'neon_core', label: 'Lõi Neon', qty: 15 }] },
    { id: 'celestial_claymore', cat: 'weapon', tier: 'COSMIC IV', tierCls: 't-leg', stat: '⚔ +190Sx ATK', name: 'Cự Kiếm Thiên Thể', tag: 'THẦN BINH VŨ TRỤ • 190Sx', desc: 'Mảnh thiên thạch hắc diện thạch kết nối bởi năng lượng sao.', ingredients: [{ id: 'blackhole_lance', label: 'Thương Hố Đen', qty: 1 }, { id: 'boss_crown', label: 'Vương Miện Boss', qty: 2 }] },
    { id: 'aeternus_eclipse', cat: 'weapon', tier: 'APEX 950Sx', tierCls: 't-leg', stat: '⚔ +950Sx ATK', name: 'Thần Khí AETERNUS ECLIPSE', tag: 'THẦN KHÍ TỐI THƯỢNG • 950Sx', desc: 'Vũ khí tối thượng mạnh nhất vũ trụ ISO PLAYGROUND (950Sx ATK)!', ingredients: [{ id: 'celestial_claymore', label: 'Cự Kiếm Thiên Thể', qty: 1 }, { id: 'boss_crown', label: 'Vương Miện Boss', qty: 3 }, { id: 'starlight_dust', label: 'Mảnh Ánh Sao', qty: 25 }] },

    // --- ARMOR & OFFHAND ---
    {
      id: 'leather_helmet', cat: 'armor', tier: 'T1', tierCls: '', stat: '🛡 +18 HP • -6%',
      name: 'Mũ Da Thám Hiểm', tag: 'GIÁP ĐẦU (HELMET)',
      desc: 'Tăng +18 Max HP và giảm 6% sát thương nhận vào.',
      ingredients: [{ id: 'fiber', label: 'Sợi cỏ', qty: 3 }, { id: 'stick', label: 'Que gỗ', qty: 1 }]
    },
    {
      id: 'leather_armor', cat: 'armor', tier: 'T1', tierCls: '', stat: '🛡 +25 HP • -18%',
      name: 'Giáp Da Thám Hiểm', tag: 'GIÁP NGỰC (CHEST)',
      desc: 'Tăng +25 Max HP và giảm 18% sát thương nhận vào.',
      ingredients: [{ id: 'fiber', label: 'Sợi cỏ', qty: 4 }, { id: 'oak_wood', label: 'Gỗ bất kỳ', qty: 2, anyWood: true }]
    },
    {
      id: 'leather_leggings', cat: 'armor', tier: 'T1', tierCls: '', stat: '🛡 +20 HP • -7%',
      name: 'Quần Giáp Da', tag: 'GIÁP CHÂN (LEGS)',
      desc: 'Tăng +20 Max HP và giảm 7% sát thương.',
      ingredients: [{ id: 'fiber', label: 'Sợi cỏ', qty: 4 }, { id: 'stick', label: 'Que gỗ', qty: 2 }]
    },
    {
      id: 'iron_helmet', cat: 'armor', tier: 'T2', tierCls: 't-epic', stat: '🛡 +40 HP • -12%',
      name: 'Mũ Sắt Hiệp Sĩ', tag: 'GIÁP ĐẦU CAO CẤP',
      desc: 'Mũ thép đúc chắc chắn: +40 Max HP và giảm 12% sát thương.',
      ingredients: [{ id: 'iron_ore', label: 'Quặng sắt', qty: 3 }, { id: 'fiber', label: 'Sợi cỏ', qty: 2 }]
    },
    {
      id: 'iron_armor', cat: 'armor', tier: 'T2', tierCls: 't-epic', stat: '🛡 +55 HP • -28%',
      name: 'Giáp Sắt Hiệp Sĩ', tag: 'GIÁP NGỰC CAO CẤP',
      desc: 'Tăng +55 Max HP và giảm tới 28% sát thương từ Quái & Boss.',
      ingredients: [{ id: 'iron_ore', label: 'Quặng sắt', qty: 5 }, { id: 'fiber', label: 'Sợi cỏ', qty: 3 }]
    },
    {
      id: 'iron_leggings', cat: 'armor', tier: 'T2', tierCls: 't-epic', stat: '🛡 +45 HP • -14%',
      name: 'Quần Giáp Sắt', tag: 'GIÁP CHÂN CAO CẤP',
      desc: 'Giáp đùi thép hiệp sĩ: +45 Max HP và giảm 14% sát thương.',
      ingredients: [{ id: 'iron_ore', label: 'Quặng sắt', qty: 4 }, { id: 'fiber', label: 'Sợi cỏ', qty: 2 }]
    },
    {
      id: 'swift_boots', cat: 'armor', tier: 'T2', tierCls: 't-epic', stat: '🥾 +14% Tốc Độ',
      name: 'Giày Gió Thám Hiểm', tag: 'GIÀY (BOOTS)',
      desc: 'Tăng +14% tốc độ di chuyển và +15 Max HP khi trang bị.',
      ingredients: [{ id: 'fiber', label: 'Sợi cỏ', qty: 4 }, { id: 'starlight_dust', label: 'Mảnh Ánh Sao', qty: 1 }]
    },
    {
      id: 'crystal_shield', cat: 'armor', tier: 'T3', tierCls: 't-leg', stat: '🛡 +60 HP • -18%',
      name: 'Khiên Pha Lê', tag: 'TAY PHỤ (OFFHAND)',
      desc: 'Trang bị ô Khiên/Tay phụ: +60 Max HP và giảm thêm 18% sát thương Boss.',
      ingredients: [{ id: 'iron_ore', label: 'Quặng sắt', qty: 4 }, { id: 'ice_shard', label: 'Pha lê băng', qty: 2 }]
    },

    // --- FOOD & POTIONS ---
    {
      id: 'bread', cat: 'food', tier: 'T1', tierCls: '', stat: '🍞 +30 HP • +48 EN',
      name: 'Bánh mì nướng', tag: 'THỰC PHẨM',
      desc: 'Thơm giòn, hồi +48% Năng lượng & +30 HP khi ăn trên Hotbar.',
      ingredients: [{ id: 'forest_berry', label: 'Quả mọng', qty: 2 }, { id: 'stick', label: 'Que gỗ', qty: 1 }]
    },
    {
      id: 'herb_soup', cat: 'food', tier: 'T2', tierCls: '', stat: '🍲 +60 HP • +78 EN',
      name: 'Súp thảo dược', tag: 'MÓN HỒI PHỤC MẠNH',
      desc: 'Hồi +78% Năng lượng, +60 HP & +35 Stamina tức thì.',
      ingredients: [{ id: 'forest_berry', label: 'Quả mọng', qty: 2 }, { id: 'glow_shroom', label: 'Nấm phát quang', qty: 1 }]
    },
    {
      id: 'hp_potion', cat: 'food', tier: 'T2', tierCls: 't-epic', stat: '🧪 +65 HP Tức Thì',
      name: 'Bình Máu Đỏ', tag: 'DƯỢC PHẨM CHIẾN ĐẤU',
      desc: 'Cứu nguy tức thì giữa trận Boss, hồi +65 HP ngay lập tức.',
      ingredients: [{ id: 'forest_berry', label: 'Quả mọng', qty: 3 }, { id: 'resin', label: 'Nhựa vàng', qty: 1 }]
    },
    {
      id: 'mana_potion', cat: 'food', tier: 'T2', tierCls: 't-epic', stat: '💧 +60 MP • +45 EN',
      name: 'Bình Mana Xanh', tag: 'DƯỢC PHẨM KỸ NĂNG',
      desc: 'Nạp đầy Mana & Thể lực để xả liên tiếp Hố Đen + Thiên Thạch!',
      ingredients: [{ id: 'glow_shroom', label: 'Nấm phát quang', qty: 2 }, { id: 'starlight_dust', label: 'Mảnh Ánh Sao', qty: 1 }]
    },
    {
      id: 'stamina_potion', cat: 'food', tier: 'T2', tierCls: '', stat: '⚡ +85 STA',
      name: 'Bình Thể Lực', tag: 'DƯỢC PHẨM NÉ ĐÒN',
      desc: 'Hồi +85 Stamina để chạy nước rút và lướt né [Space] liên tục.',
      ingredients: [{ id: 'forest_berry', label: 'Quả mọng', qty: 2 }, { id: 'fiber', label: 'Sợi cỏ', qty: 2 }]
    }
  ];

  const state = {
    open: false,
    selectedIdx: 0,
    activeCat: 'all',
    onlyCraftable: false,
    hooks: {},
    questDoneAt: 0,
    questDismissed: false
  };

  let modalEl, toolBadgeEl, questHintEl, bushStumpSpr = null;

  // =========================================================================
  // 1. PIXEL-ART ITEM ICONS & ITEM_DEFS REGISTRATION
  // =========================================================================
  function makeIcon(drawFn) {
    const c = document.createElement('canvas');
    c.width = 16; c.height = 16;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    drawFn(x);
    return c;
  }

  function registerItems(ITEM_DEFS, ITEM_ICONS) {
    ITEM_DEFS.stick = {
      id: 'stick', name: 'Que gỗ', category: 'Material', wood: false,
      desc: 'Cành cây khô nhặt từ các bụi cây ven đường. Dùng 3 Que gỗ để chế tạo Rìu gỗ.'
    };
    ITEM_DEFS.stone = {
      id: 'stone', name: 'Đá cuội', category: 'Material', wood: false,
      desc: 'Đá cứng dùng để chế tạo công cụ bền hơn như Rìu đá.'
    };
    ITEM_DEFS.wooden_axe = {
      id: 'wooden_axe', name: 'Rìu gỗ', category: 'Tool', wood: false,
      desc: 'Rìu gỗ cơ bản giúp chặt cây lớn ở Vòng 2 mở đường khám phá thế giới.'
    };
    ITEM_DEFS.torch = {
      id: 'torch', name: 'Bó đuốc', category: 'Tool', wood: false,
      desc: 'Bó đuốc rực sáng tăng mạnh tầm nhìn vào ban đêm và bên trong hang động.'
    };
    ITEM_DEFS.stone_axe = {
      id: 'stone_axe', name: 'Rìu đá', category: 'Tool', wood: false,
      desc: 'Rìu lưỡi đá chắc chắn chặt cây nhanh gấp đôi Rìu gỗ.'
    };
    ITEM_DEFS.fiber = {
      id: 'fiber', name: 'Sợi cỏ', category: 'Material', wood: false,
      desc: 'Sợi thực vật dẻo dai thu được khi phá bụi cây (hoặc mua ở Cửa Hàng), dùng chế tạo Giáp & Bình Thể Lực.'
    };
    ITEM_DEFS.woods_log = {
      id: 'woods_log', name: 'Gỗ Rừng Ngọc', category: 'Material', wood: true,
      desc: 'Thân gỗ cổ thụ xanh ngọc khai thác tại Emerald Woods, dùng chế tạo vũ khí T2 & công cụ.'
    };
    ITEM_DEFS.upgrade_stone = {
      id: 'upgrade_stone', name: 'Đá Cường Hóa', category: 'Rare', wood: false,
      desc: 'Tinh thể rèn cao cấp dùng tại Đe Rèn để cường hóa Vũ Khí & Giáp lên +1 → +10!'
    };

    ITEM_ICONS.stick = makeIcon(x => {
      // Crisp bundle of 2 wooden sticks
      x.fillStyle = '#18100c';
      x.fillRect(2, 11, 3, 3); x.fillRect(4, 9, 3, 3); x.fillRect(6, 7, 3, 3);
      x.fillRect(8, 5, 3, 3); x.fillRect(10, 3, 3, 3); x.fillRect(11, 2, 3, 3);
      x.fillStyle = '#9c6838';
      x.fillRect(3, 11, 2, 2); x.fillRect(5, 9, 2, 2); x.fillRect(7, 7, 2, 2);
      x.fillRect(9, 5, 2, 2); x.fillRect(11, 3, 2, 2);
      x.fillStyle = '#d49d62';
      x.fillRect(5, 9, 1, 1); x.fillRect(7, 7, 1, 1); x.fillRect(9, 5, 1, 1); x.fillRect(11, 3, 1, 1);
      // Small side twig
      x.fillStyle = '#6b4222';
      x.fillRect(8, 9, 2, 2); x.fillRect(10, 10, 2, 2);
    });

    ITEM_ICONS.stone = makeIcon(x => {
      x.fillStyle = '#161420';
      x.fillRect(3, 6, 10, 7); x.fillRect(5, 4, 6, 10);
      x.fillStyle = '#7e8699';
      x.fillRect(4, 6, 8, 6); x.fillRect(5, 5, 6, 8);
      x.fillStyle = '#adb6c9';
      x.fillRect(5, 5, 5, 3);
      x.fillStyle = '#535a6b';
      x.fillRect(5, 10, 6, 2);
    });

    ITEM_ICONS.wooden_axe = makeIcon(x => {
      // Handle
      x.fillStyle = '#18100c';
      for (let i = 0; i < 9; i++) x.fillRect(2 + i, 12 - i, 3, 3);
      x.fillStyle = '#9c6234';
      for (let i = 0; i < 8; i++) x.fillRect(3 + i, 12 - i, 2, 2);
      // Wooden axe head
      x.fillStyle = '#18100c';
      x.fillRect(7, 2, 6, 6); x.fillRect(10, 5, 4, 4);
      x.fillStyle = '#c98e4c';
      x.fillRect(8, 3, 4, 4); x.fillRect(10, 5, 3, 3);
      x.fillStyle = '#f0c482';
      x.fillRect(9, 3, 3, 2);
    });

    ITEM_ICONS.stone_axe = makeIcon(x => {
      // Handle
      x.fillStyle = '#18100c';
      for (let i = 0; i < 9; i++) x.fillRect(2 + i, 12 - i, 3, 3);
      x.fillStyle = '#7d4c27';
      for (let i = 0; i < 8; i++) x.fillRect(3 + i, 12 - i, 2, 2);
      // Faceted stone blade
      x.fillStyle = '#141622';
      x.fillRect(7, 1, 7, 7); x.fillRect(10, 5, 5, 5);
      x.fillStyle = '#8b96ab';
      x.fillRect(8, 2, 5, 5); x.fillRect(10, 5, 4, 4);
      x.fillStyle = '#d8e3f5';
      x.fillRect(11, 3, 2, 4); x.fillRect(12, 6, 2, 2);
    });

    ITEM_ICONS.torch = makeIcon(x => {
      // Wooden handle
      x.fillStyle = '#18100c';
      x.fillRect(6, 7, 4, 8);
      x.fillStyle = '#8c552b';
      x.fillRect(7, 8, 2, 6);
      // Flame
      x.fillStyle = '#ff6a1a';
      x.fillRect(5, 3, 6, 5); x.fillRect(6, 1, 4, 3);
      x.fillStyle = '#ffd84a';
      x.fillRect(6, 3, 4, 4); x.fillRect(7, 2, 2, 2);
      x.fillStyle = '#fff9d6';
      x.fillRect(7, 4, 2, 2);
    });

    // Survival Food, Weapons & Armor Definitions + Crisp 16x16 Pixel Icons
    ITEM_DEFS.bread = { id: 'bread', name: 'Bánh mì nướng', category: 'Food', wood: false, desc: 'Hồi +48% Năng lượng & +28 HP (phím [2]).' };
    ITEM_DEFS.herb_soup = { id: 'herb_soup', name: 'Súp thảo dược', category: 'Food', wood: false, desc: 'Hồi +78% Năng lượng & +60 HP (phím [3]).' };
    ITEM_DEFS.wooden_sword = { id: 'wooden_sword', name: 'Kiếm gỗ', category: 'Weapon', wood: false, desc: 'Tăng +6 sát thương cận chiến.' };
    ITEM_DEFS.stone_sword = { id: 'stone_sword', name: 'Kiếm đá', category: 'Weapon', wood: false, desc: 'Tăng +11 sát thương cận chiến.' };
    ITEM_DEFS.iron_sword = { id: 'iron_sword', name: 'Kiếm sắt', category: 'Weapon', wood: false, desc: 'Tăng +18 sát thương cận chiến.' };
    ITEM_DEFS.crystal_sword = { id: 'crystal_sword', name: 'Kiếm Pha Lê Băng', category: 'Weapon', wood: false, desc: 'Vũ khí T4 Frost (+380M ATK) kết tinh từ băng vĩnh cửu.' };
    ITEM_DEFS.emerald_glaive = { id: 'emerald_glaive', name: 'Trường Đao Rừng Ngọc', category: 'Weapon', wood: false, desc: 'Vũ khí T2 Woods (+4.2K ATK) bọc dây leo lục bảo.' };
    ITEM_DEFS.verdant_reaper = { id: 'verdant_reaper', name: 'Lưỡi Hái Cổ Thụ', category: 'Weapon', wood: false, desc: 'Vũ khí T2 Đỉnh (+14.5K ATK) khắc tinh Boss Rừng Ngọc.' };
    ITEM_DEFS.solar_blade = { id: 'solar_blade', name: 'Nhật Quang Kiếm', category: 'Weapon', wood: false, desc: 'Vũ khí T3 Pyramid (+1.2M ATK) rực cháy nắng sa mạc.' };
    ITEM_DEFS.eclipse_scimitar = { id: 'eclipse_scimitar', name: 'Loan Đao Nhật Thực', category: 'Weapon', wood: false, desc: 'Vũ khí T3 Đỉnh (+3.8M ATK) khắc tinh Solar Pharaoh.' };
    ITEM_DEFS.frost_battleaxe = { id: 'frost_battleaxe', name: 'Chiến Rìu Băng Cực', category: 'Weapon', wood: false, desc: 'Vũ khí T4 Đỉnh (+1.15B ATK) khắc tinh Glacial Dreadknight.' };
    ITEM_DEFS.magma_hammer = { id: 'magma_hammer', name: 'Búa Chiến Dung Nham', category: 'Weapon', wood: false, desc: 'Vũ khí T5 Foundry (+160B ATK) đúc từ lõi lò cao.' };
    ITEM_DEFS.supernova_cleaver = { id: 'supernova_cleaver', name: 'Đại Đao Siêu Tân Tinh', category: 'Weapon', wood: false, desc: 'Vũ khí T5 Đỉnh (+480B ATK) khắc tinh Furnace Titan.' };
    ITEM_DEFS.neon_katana = { id: 'neon_katana', name: 'Quang Kiếm Cyber', category: 'Weapon', wood: false, desc: 'Vũ khí T6 Neon (+85T ATK) plasma điện tử cực bén.' };
    ITEM_DEFS.singularity_edge = { id: 'singularity_edge', name: 'Thần Kiếm Hố Đen', category: 'Weapon', wood: false, desc: 'Thần binh T6 Tối Thượng (+260T ATK) gắn lõi Hố Đen Kỳ Dị!' };
    ITEM_DEFS.hp_potion = { id: 'hp_potion', name: 'Bình Máu Đỏ', category: 'Food', wood: false, desc: 'Hồi +65 HP ngay lập tức.' };
    ITEM_DEFS.mana_potion = { id: 'mana_potion', name: 'Bình Mana Xanh', category: 'Food', wood: false, desc: 'Hồi +60 Mana & +45 Năng lượng.' };
    ITEM_DEFS.stamina_potion = { id: 'stamina_potion', name: 'Bình Thể Lực', category: 'Food', wood: false, desc: 'Hồi +85 Stamina tức thì.' };
    ITEM_DEFS.leather_armor = { id: 'leather_armor', name: 'Giáp Da Thám Hiểm', category: 'Armor', wood: false, desc: '+25 Max HP & giảm 18% sát thương nhận vào.' };
    ITEM_DEFS.iron_armor = { id: 'iron_armor', name: 'Giáp Sắt Hiệp Sĩ', category: 'Armor', wood: false, desc: '+50 Max HP & giảm 35% sát thương nhận vào.' };
    ITEM_DEFS.starlight_dust = { id: 'starlight_dust', name: 'Mảnh Ánh Sao', category: 'Rare', wood: false, desc: 'Tinh chất ánh sao quý hiếm rơi ra từ quái vật trong Đêm Săn Đêm (20:00–05:00).' };
    ITEM_DEFS.ancient_relic = { id: 'ancient_relic', name: 'Di Vật Cổ Đại', category: 'Rare', wood: false, desc: 'Cổ vật quý hiếm tìm thấy trong Rương Ổ Quái & Tượng Thử Thách.' };
    ITEM_ICONS.starlight_dust = makeIcon(x => {
      x.fillStyle = '#18100c'; x.fillRect(5, 3, 6, 10); x.fillRect(3, 5, 10, 6);
      x.fillStyle = '#c792ff'; x.fillRect(6, 4, 4, 8); x.fillRect(4, 6, 8, 4);
      x.fillStyle = '#fff5ff'; x.fillRect(7, 7, 2, 2);
    });
    ITEM_ICONS.ancient_relic = makeIcon(x => {
      x.fillStyle = '#18100c'; x.fillRect(4, 3, 8, 11);
      x.fillStyle = '#d6a25e'; x.fillRect(5, 4, 6, 9);
      x.fillStyle = '#38f8ff'; x.fillRect(7, 6, 2, 3);
    });

    const makeSwordIcon = (bladeCol, hiCol) => makeIcon(x => {
      x.fillStyle = '#18100c';
      x.fillRect(10, 2, 4, 4); x.fillRect(8, 4, 4, 4); x.fillRect(6, 6, 4, 4);
      x.fillStyle = bladeCol;
      x.fillRect(11, 3, 2, 2); x.fillRect(9, 5, 2, 2); x.fillRect(7, 7, 2, 2);
      x.fillStyle = hiCol;
      x.fillRect(11, 3, 1, 1); x.fillRect(9, 5, 1, 1);
      x.fillStyle = '#d6a25e'; x.fillRect(4, 8, 5, 2); x.fillRect(6, 10, 2, 2);
      x.fillStyle = '#6b4226'; x.fillRect(3, 11, 3, 3);
    });
    ITEM_ICONS.wooden_sword = makeSwordIcon('#a86e3b', '#d9a46c');
    ITEM_ICONS.stone_sword = makeSwordIcon('#8f99a8', '#d2dbe6');
    ITEM_ICONS.iron_sword = makeSwordIcon('#c4d4e0', '#ffffff');
    ITEM_ICONS.crystal_sword = makeSwordIcon('#38f8ff', '#e0ffff');
    ITEM_ICONS.emerald_glaive = makeSwordIcon('#2ec486', '#9effc8');
    ITEM_ICONS.verdant_reaper = makeSwordIcon('#39ff14', '#c7ff8c');
    ITEM_ICONS.solar_blade = makeSwordIcon('#ff9e00', '#fff3b0');
    ITEM_ICONS.eclipse_scimitar = makeSwordIcon('#2a2240', '#ffd166');
    ITEM_ICONS.frost_battleaxe = makeSwordIcon('#3ea8e8', '#d6fbff');
    ITEM_ICONS.magma_hammer = makeSwordIcon('#ff591c', '#ffe066');
    ITEM_ICONS.supernova_cleaver = makeSwordIcon('#383036', '#ff8a3d');
    ITEM_ICONS.neon_katana = makeSwordIcon('#38f8ff', '#ff4fd8');
    ITEM_ICONS.singularity_edge = makeSwordIcon('#5a2d9c', '#ff9d42');
    ITEM_ICONS.hp_potion = makeIcon(x => { x.fillStyle='#c9c9d9'; x.fillRect(6,2,4,3); x.fillStyle='#ff3864'; x.fillRect(4,5,8,9); x.fillStyle='#ff99ad'; x.fillRect(5,6,2,5); });
    ITEM_ICONS.mana_potion = makeIcon(x => { x.fillStyle='#c9c9d9'; x.fillRect(6,2,4,3); x.fillStyle='#38b6ff'; x.fillRect(4,5,8,9); x.fillStyle='#a8e8ff'; x.fillRect(5,6,2,5); });
    ITEM_ICONS.stamina_potion = makeIcon(x => { x.fillStyle='#c9c9d9'; x.fillRect(6,2,4,3); x.fillStyle='#ffd166'; x.fillRect(4,5,8,9); x.fillStyle='#fff6b8'; x.fillRect(5,6,2,5); });
    ITEM_ICONS.bread = makeIcon(x => {
      x.fillStyle = '#18100c'; x.fillRect(2, 5, 12, 7);
      x.fillStyle = '#d48a3b'; x.fillRect(3, 6, 10, 5);
      x.fillStyle = '#f5c478'; x.fillRect(4, 7, 8, 2);
    });
    ITEM_ICONS.herb_soup = makeIcon(x => {
      x.fillStyle = '#18100c'; x.fillRect(2, 7, 12, 6);
      x.fillStyle = '#7d4c2a'; x.fillRect(3, 8, 10, 4);
      x.fillStyle = '#6ef28a'; x.fillRect(4, 7, 8, 2);
    });
    const makeArmorIcon = (c1, c2) => makeIcon(x => {
      x.fillStyle = '#18100c'; x.fillRect(3, 3, 10, 10);
      x.fillStyle = c1; x.fillRect(4, 4, 8, 8);
      x.fillStyle = c2; x.fillRect(5, 5, 6, 3);
    });
    ITEM_ICONS.leather_armor = makeArmorIcon('#8a522d', '#c48352');
    ITEM_ICONS.iron_armor = makeArmorIcon('#7f92a8', '#d8e6f2');
    ITEM_DEFS.leather_helmet = { id: 'leather_helmet', name: 'Mũ Da Thám Hiểm', category: 'Armor', equipSlot: 'helmet', wood: false, desc: 'Mũ đội đầu (+18 Max HP, +6% Giảm sát thương).' };
    ITEM_DEFS.iron_helmet = { id: 'iron_helmet', name: 'Mũ Sắt Hiệp Sĩ', category: 'Armor', equipSlot: 'helmet', wood: false, desc: 'Mũ thép hiệp sĩ (+40 Max HP, +12% Giảm sát thương).' };
    ITEM_DEFS.boss_crown = { id: 'boss_crown', name: 'Vương Miện Boss', category: 'Rare', equipSlot: 'helmet', wood: false, desc: 'Vương miện huyền thoại (+85 Max HP, +15% DEF, +12 ATK, +8% CRIT).' };
    ITEM_DEFS.leather_leggings = { id: 'leather_leggings', name: 'Quần Giáp Da', category: 'Armor', equipSlot: 'legs', wood: false, desc: 'Quần giáp da (+20 Max HP, +7% Giảm sát thương).' };
    ITEM_DEFS.iron_leggings = { id: 'iron_leggings', name: 'Quần Giáp Sắt', category: 'Armor', equipSlot: 'legs', wood: false, desc: 'Quần giáp sắt (+45 Max HP, +14% Giảm sát thương).' };
    ITEM_DEFS.swift_boots = { id: 'swift_boots', name: 'Giày Gió Thám Hiểm', category: 'Armor', equipSlot: 'boots', wood: false, desc: 'Giày tăng tốc (+15 Max HP, +14% Tốc độ, +6% DEF).' };
    ITEM_DEFS.hunter_boots = { id: 'hunter_boots', name: 'Giày Thợ Săn', category: 'Armor', equipSlot: 'boots', wood: false, desc: 'Giày thợ săn cao cấp (+30 Max HP, +20% Tốc độ, +10% DEF).' };
    ITEM_DEFS.crystal_shield = { id: 'crystal_shield', name: 'Khiên Pha Lê', category: 'Armor', equipSlot: 'offhand', wood: false, desc: 'Khiên tay phụ (+60 Max HP, +18% Giảm sát thương, +5% CRIT).' };
    ITEM_DEFS.brass_lantern = { id: 'brass_lantern', name: 'Đèn Lồng Đồng', category: 'Tool', equipSlot: 'offhand', wood: false, desc: 'Đèn tay phụ soi sáng đêm tối (+10 Max HP, +5% CRIT).' };

    const makeHelmetIcon = (c1, c2, trim) => makeIcon(x => {
      x.fillStyle = '#18100c'; x.fillRect(3, 3, 10, 9);
      x.fillStyle = c1; x.fillRect(4, 4, 8, 7);
      x.fillStyle = c2; x.fillRect(5, 4, 6, 3);
      x.fillStyle = '#18100c'; x.fillRect(5, 8, 6, 3);
      x.fillStyle = trim; x.fillRect(4, 7, 8, 1);
    });
    const makeLegsIcon = (c1, c2) => makeIcon(x => {
      x.fillStyle = '#18100c'; x.fillRect(3, 2, 10, 12);
      x.fillStyle = c1; x.fillRect(4, 3, 8, 4); x.fillRect(4, 7, 3, 6); x.fillRect(9, 7, 3, 6);
      x.fillStyle = c2; x.fillRect(5, 3, 6, 2); x.fillRect(5, 7, 1, 5); x.fillRect(10, 7, 1, 5);
    });
    const makeBootsIcon = (c1, c2) => makeIcon(x => {
      x.fillStyle = '#18100c'; x.fillRect(2, 6, 5, 8); x.fillRect(9, 6, 5, 8);
      x.fillStyle = c1; x.fillRect(3, 7, 3, 6); x.fillRect(10, 7, 3, 6);
      x.fillStyle = c2; x.fillRect(2, 11, 5, 2); x.fillRect(9, 11, 5, 2);
    });
    const makeShieldIcon = (c1, c2) => makeIcon(x => {
      x.fillStyle = '#18100c'; x.fillRect(3, 2, 10, 10); x.fillRect(5, 12, 6, 2);
      x.fillStyle = c1; x.fillRect(4, 3, 8, 8); x.fillRect(6, 11, 4, 2);
      x.fillStyle = c2; x.fillRect(6, 4, 4, 6);
    });
    ITEM_ICONS.leather_helmet = makeHelmetIcon('#8a522d', '#c48352', '#d6a25e');
    ITEM_ICONS.iron_helmet = makeHelmetIcon('#7f92a8', '#d8e6f2', '#38f8ff');
    ITEM_ICONS.boss_crown = makeHelmetIcon('#e6a825', '#fff29c', '#ff4d6d');
    ITEM_ICONS.leather_leggings = makeLegsIcon('#7d4926', '#bd7d4d');
    ITEM_ICONS.iron_leggings = makeLegsIcon('#708299', '#cbd9e8');
    ITEM_ICONS.swift_boots = makeBootsIcon('#3e9c8f', '#8ef7e8');
    ITEM_ICONS.hunter_boots = makeBootsIcon('#784b2a', '#d6a25e');
    ITEM_ICONS.crystal_shield = makeShieldIcon('#3298c4', '#9ff8ff');
    ITEM_ICONS.brass_lantern = makeShieldIcon('#c98d32', '#ffe885');
    ITEM_ICONS.woods_log = makeIcon(x => {
      x.fillStyle = '#18100c'; x.fillRect(3, 5, 10, 7);
      x.fillStyle = '#4e7a3b'; x.fillRect(4, 6, 8, 5);
      x.fillStyle = '#9ef587'; x.fillRect(4, 6, 3, 5);
    });
    ITEM_ICONS.upgrade_stone = makeIcon(x => {
      x.fillStyle = '#141024'; x.fillRect(5, 2, 6, 12); x.fillRect(3, 5, 10, 6);
      x.fillStyle = '#ff9d42'; x.fillRect(6, 3, 4, 10); x.fillRect(4, 6, 8, 4);
      x.fillStyle = '#fff5c0'; x.fillRect(7, 5, 2, 4);
    });

    // v29 FIX: Explicitly register ALL 14 Expansion / Boss F3 / Cosmic Weapons so Crafting NEVER drops items!
    const v29Weapons = [
      ['wind_twinblades',      'Song Đao Gió',             '#7ce8ff', '#e8fbff', 'Song đao nhẹ như gió (+210 ATK, +12% Crit).'],
      ['moss_greatmaul',       'Đại Chùy Đá Rêu',          '#80ed99', '#e9ffe8', 'Chùy đá khắc rune cổ (+340 ATK), đập choáng diện rộng.'],
      ['elder_vinebow',        'Cung Dây Leo Cổ Thụ',      '#52d669', '#d8ffe0', 'Bắn tên năng lượng xanh (+9.5K ATK) tầm xa.'],
      ['spore_staff',          'Trượng Nấm Bào Tử',        '#c77dff', '#fae8ff', 'Bắn cầu độc bào tử (+18K ATK) & hút máu nhẹ.'],
      ['anubis_spear',         'Thương Hoàng Kim Anubis',  '#ffd166', '#fff9d6', 'Thương sa mạc đâm xuyên tầm xa (+2.6M ATK).'],
      ['desert_chakram',       'Song Luân Sa Mạc',         '#ff8533', '#fff5d1', 'Đĩa lửa mặt trời boomerang (+5.2M ATK).'],
      ['aetherion_blades',     'Song Kiếm Aetherion',      '#5ef2ff', '#ffe066', 'Song kiếm sấm sét Boss Tầng 3 Meadow (+880 ATK).'],
      ['yggdrathor_scepter',   'Quyền Trượng Yggdrathor',  '#6eff5e', '#f5cb5c', 'Quyền trượng Đại Thụ hồi máu liên tục (+48K ATK).'],
      ['ra_amon_scythe',       'Tử Đao Ra-Amon',           '#ffae38', '#fff8cc', 'Lưỡi hái hỏa diễm Boss Tầng 3 Pyramid (+12M ATK).'],
      ['starlight_greatsword', 'Đại Đao Tinh Quang',       '#8ecae6', '#ffffff', 'Thần binh Vũ Trụ I (+15Qa ATK) chém sóng tinh quang.'],
      ['nebula_scythe',        'Lưỡi Hái Tinh Vân',        '#c77dff', '#48bfe3', 'Thần binh Vũ Trụ II (+600Qi ATK) gặt linh hồn tinh vân.'],
      ['blackhole_lance',      'Thương Hố Đen',            '#9d4edd', '#ff8a3d', 'Thần binh Vũ Trụ III (+28Sx ATK) tạo hố đen mini.'],
      ['celestial_claymore',   'Cự Kiếm Thiên Thể',        '#ffd166', '#6c2bd9', 'Thần binh Vũ Trụ IV (+190Sx ATK) thiên thạch hắc diện thạch.'],
      ['aeternus_eclipse',     'Thần Khí AETERNUS ECLIPSE','#ff3b7f', '#ffd166', 'Thần khí tối thượng mạnh nhất vũ trụ (+950Sx ATK)!']
    ];
    for (const [id, name, c1, c2, desc] of v29Weapons) {
      ITEM_DEFS[id] = { id, name, category: 'Weapon', wood: false, desc };
      if (!ITEM_ICONS[id]) ITEM_ICONS[id] = makeSwordIcon(c1, c2);
    }

    // Safety net: GUARANTEE every single recipe in RECIPES exists in ITEM_DEFS & ITEM_ICONS!
    for (const rec of RECIPES) {
      if (!ITEM_DEFS[rec.id]) {
        const catMap = { weapon: 'Weapon', tool: 'Tool', armor: 'Armor', food: 'Food' };
        ITEM_DEFS[rec.id] = { id: rec.id, name: rec.name, category: catMap[rec.cat] || 'Item', wood: false, desc: rec.desc || rec.tag || '' };
      }
      if (!ITEM_ICONS[rec.id]) {
        ITEM_ICONS[rec.id] = makeSwordIcon('#d6a25e', '#fff2c2');
      }
    }
  }

  function applyItemSprites(assets, ITEM_ICONS) {
    if (!assets || !assets.items || !ITEM_ICONS) return;
    const map = {
      // items_pack_1 (4x4)
      stick:               'stick',
      wood_axe:            'wooden_axe',
      stone:               'stone',
      stone_axe:           'stone_axe',
      wood_log:            'oak_wood',
      woods_log:           'woods_log',
      prismatic_core:      'upgrade_stone',
      iron_axe:            'iron_axe',
      iron_pickaxe:        'pickaxe',
      iron_sword:          'iron_sword',
      starlight_dust:      'starlight_dust',
      hp_potion:           'hp_potion',
      herbal_soup:         'herb_soup',
      mana_potion:         'mana_potion',
      stamina_potion:      'stamina_potion',
      bread:               'bread',
      berries:             'forest_berry',
      hunter_boots:        'swift_boots',
      brass_lantern:       'torch',
      ancient_key:         'dungeon_key',
      // items_pack_2 (4x4)
      relic_wind_claw:       'relic_wind_claw',
      relic_lightning_stone: 'relic_lightning_stone',
      relic_soul_ring:       'relic_soul_ring',
      relic_firefly_lantern: 'relic_firefly_lantern',
      relic_hunter_boots:    'relic_hunter_boots',
      relic_fire_amulet:     'relic_fire_amulet',
      relic_thief_ring:      'relic_thief_ring',
      frost_crystal:         'ice_shard',
      coal_ore:              'charred_wood',
      iron_ingot:            'iron_ore',
      rope:                  'fiber',
      gold_pouch:            'gold_pouch',
      astrolabe_shard:       'ancient_relic',
      crafting_bench_icon:   'workbench_icon',
      anvil_icon:            'anvil_icon',
      chest_icon:            'treasure_chest_icon',
      // Weapons, Armor & 6 New v10 Tier Weapons (direct 1-to-1 crisp PNG icons!)
      wood_sword:          'wooden_sword',
      stone_sword:         'stone_sword',
      crystal_sword:       'crystal_sword',
      emerald_glaive:      'emerald_glaive',
      verdant_reaper:      'verdant_reaper',
      solar_blade:         'solar_blade',
      eclipse_scimitar:    'eclipse_scimitar',
      frost_battleaxe:     'frost_battleaxe',
      magma_hammer:        'magma_hammer',
      supernova_cleaver:   'supernova_cleaver',
      neon_katana:         'neon_katana',
      singularity_edge:    'singularity_edge',
      wind_twinblades:     'wind_twinblades',
      moss_greatmaul:      'moss_greatmaul',
      elder_vinebow:       'elder_vinebow',
      spore_staff:         'spore_staff',
      anubis_spear:        'anubis_spear',
      desert_chakram:      'desert_chakram',
      aetherion_blades:    'aetherion_blades',
      yggdrathor_scepter:  'yggdrathor_scepter',
      ra_amon_scythe:      'ra_amon_scythe',
      starlight_greatsword:'starlight_greatsword',
      nebula_scythe:       'nebula_scythe',
      blackhole_lance:     'blackhole_lance',
      celestial_claymore:  'celestial_claymore',
      aeternus_eclipse:    'aeternus_eclipse',
      leather_armor:       'leather_armor',
      iron_armor:          'iron_armor',
      crystal_shield:      'crystal_shield',
      boss_crown:          'boss_crown',
      // legacy fallback keys
      fiber:                 'fiber'
    };
    // Also alias frost/palm/holo wood & starlight dust to crisp pack sprites if available
    const extraAliases = {
      wood_log: ['frost_pine', 'palm_wood', 'holo_timber', 'scrap_wood'],
      starlight_dust: ['neon_core', 'desert_amber', 'glow_shroom']
    };
    const renderIcon48 = (entry) => {
      const c = document.createElement('canvas');
      c.width = 48; c.height = 48;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      const sc = Math.min(44 / entry.w, 44 / entry.h);
      const dw = Math.max(1, Math.round(entry.w * sc));
      const dh = Math.max(1, Math.round(entry.h * sc));
      g.drawImage(entry.img, Math.round((48 - dw) / 2), Math.round((48 - dh) / 2), dw, dh);
      return c;
    };
    for (const [assetKey, itemId] of Object.entries(map)) {
      const entry = assets.items[assetKey];
      if (!entry || !entry.img) continue;
      ITEM_ICONS[itemId] = renderIcon48(entry);
      if (extraAliases[assetKey]) {
        for (const aliasId of extraAliases[assetKey]) {
          ITEM_ICONS[aliasId] = ITEM_ICONS[itemId];
        }
      }
    }
  }

  function getBushStumpSprite() {
    if (window.GAME_ASSETS && window.GAME_ASSETS.forageProps && window.GAME_ASSETS.forageProps.stick_pile) {
      const entry = window.GAME_ASSETS.forageProps.stick_pile;
      if (entry.img) {
        if (bushStumpSpr && bushStumpSpr._isRealAsset) return bushStumpSpr;
        const dw = 36;
        const dh = Math.max(1, Math.round((entry.h / entry.w) * dw));
        const c = window.GAME_ASSETS.scalePixelArt(entry.img, dw, dh);
        c._isRealAsset = true;
        c._anchorOx = Math.round(dw / 2);
        c._anchorOy = Math.round(dh * 0.84);
        bushStumpSpr = c;
        return c;
      }
    }
    if (bushStumpSpr) return bushStumpSpr;
    const c = document.createElement('canvas');
    c.width = 18; c.height = 12;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.fillStyle = 'rgba(12,14,22,0.28)';
    x.fillRect(3, 6, 12, 4);
    x.fillStyle = '#5a3a1e';
    x.fillRect(5, 6, 6, 2); x.fillRect(8, 5, 5, 2);
    x.fillStyle = '#4e8a3c';
    x.fillRect(4, 7, 2, 2); x.fillRect(12, 6, 2, 2);
    bushStumpSpr = c;
    return c;
  }

  // =========================================================================
  // 2. INVENTORY HELPERS & LOCALSTORAGE PERSISTENCE
  // =========================================================================
  function countItem(inv, id) {
    let n = 0;
    for (const s of inv.slots) if (s && s.id === id) n += s.qty;
    return n;
  }

  function countAnyWood(inv, ITEM_DEFS) {
    let n = 0;
    for (const s of inv.slots) if (s && ITEM_DEFS[s.id] && ITEM_DEFS[s.id].wood) n += s.qty;
    return n;
  }

  function countAnyStone(inv) {
    let n = 0;
    for (const s of inv.slots) if (s && (s.id === 'stone' || s.id === 'iron_ore')) n += s.qty;
    return n;
  }

  function consumeItems(inv, predicate, qty) {
    let rem = qty;
    for (let i = 0; i < inv.slots.length && rem > 0; i++) {
      const s = inv.slots[i];
      if (!s || !predicate(s)) continue;
      const take = Math.min(s.qty, rem);
      s.qty -= take;
      rem -= take;
      if (s.qty <= 0) inv.slots[i] = null;
    }
    return rem === 0;
  }

  function hasAxe(inv) {
    if (!inv) return false;
    return countItem(inv, 'wooden_axe') > 0 || countItem(inv, 'stone_axe') > 0 || countItem(inv, 'iron_axe') > 0;
  }

  function getCaveLightTier(inv) {
    // 0 = Pitch Black (no light source), 1 = Torch, 2 = Brass Lantern / Shop Lantern / Firefly Relic
    const hasBrass = (!!inv && countItem(inv, 'brass_lantern') > 0)
      || (window.HERO_EQUIP && window.HERO_EQUIP.slots && window.HERO_EQUIP.slots.offhand === 'brass_lantern')
      || (window.RPG_SYSTEMS && window.RPG_SYSTEMS.hasUpgrade && window.RPG_SYSTEMS.hasUpgrade('lantern'))
      || (window.RELICS_SYSTEM && window.RELICS_SYSTEM.isEquipped && window.RELICS_SYSTEM.isEquipped('firefly_lantern'));
    if (hasBrass) return 2;
    if (!!inv && countItem(inv, 'torch') > 0) return 1;
    return 0;
  }

  function hasTorch(inv) {
    return getCaveLightTier(inv) > 0;
  }

  function getEquippedTool(inv) {
    const heldId = (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.getHeldItemId)
      ? window.HOTBAR_SYSTEM.getHeldItemId() : null;
    const AXE_SPECS = {
      iron_axe:   { id: 'iron_axe',   label: 'Rìu sắt',   iconId: 'iron_axe',   damage: 3, bushDamage: 10, cdMul: 0.60 },
      stone_axe:  { id: 'stone_axe',  label: 'Rìu đá',    iconId: 'stone_axe',  damage: 2, bushDamage: 5,  cdMul: 0.72 },
      wooden_axe: { id: 'wooden_axe', label: 'Rìu gỗ',    iconId: 'wooden_axe', damage: 1, bushDamage: 3,  cdMul: 0.85 }
    };
    if (heldId && AXE_SPECS[heldId] && inv && countItem(inv, heldId) > 0) {
      return AXE_SPECS[heldId];
    }
    if (inv && countItem(inv, 'iron_axe') > 0)   return AXE_SPECS.iron_axe;
    if (inv && countItem(inv, 'stone_axe') > 0)  return AXE_SPECS.stone_axe;
    if (inv && countItem(inv, 'wooden_axe') > 0) return AXE_SPECS.wooden_axe;
    return { id: 'hand', label: 'Tay không', iconId: null, damage: 1, bushDamage: 1, cdMul: 1.0 };
  }

  function loadProgress(inv) {
    try {
      const raw = localStorage.getItem(INV_STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.slots)) {
        for (let i = 0; i < inv.slots.length; i++) {
          inv.slots[i] = (i < data.slots.length && data.slots[i]) ? data.slots[i] : null;
        }
        inv.worldTreeBlessed = !!data.worldTreeBlessed;
        state.questDismissed = !!data.questDismissed || hasAxe(inv);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function saveProgress(inv) {
    try {
      localStorage.setItem(INV_STORAGE_KEY, JSON.stringify({
        slots: inv.slots,
        worldTreeBlessed: !!inv.worldTreeBlessed,
        questDismissed: state.questDismissed || hasAxe(inv)
      }));
    } catch (_) {}
  }

  // =========================================================================
  // 3. WEBAUDIO SFX (Thunk on locked tree + Warm Forge Chime on craft)
  // =========================================================================
  function playTone(freqStart, freqEnd, dur, type, vol) {
    if (window.GAME_SOUND_ENABLED === false) return;
    const s = window.GAME_SETTINGS || { masterVolume: 0.8, sfxVolume: 0.7, muted: false };
    if (s.muted) return;
    const gainVal = Math.max(0.01, (s.masterVolume ?? 0.8) * (s.sfxVolume ?? 0.7) * vol);
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = window.__isoSfxCtx || (window.__isoSfxCtx = new AC());
      if (ac.state === 'suspended') ac.resume();
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), ac.currentTime + dur);
      g.gain.setValueAtTime(gainVal, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(g); g.connect(ac.destination);
      osc.start(); osc.stop(ac.currentTime + dur + 0.02);
    } catch (_) {}
  }

  function playThunkSfx() { playTone(145, 68, 0.11, 'triangle', 0.28); }
  function playCraftSfx() {
    playTone(520, 780, 0.12, 'square', 0.16);
    setTimeout(() => playTone(780, 1040, 0.18, 'triangle', 0.22), 85);
  }

  // =========================================================================
  // 4. SPAWN BREAKABLE BUSHES (28-38 per biome, 1x1 hitbox, drops 1-2 Que gỗ)
  // =========================================================================
  function spawnBreakableBushes(zone, SPRITES, T, CHUNK_SIZE, hash2) {
    if (!zone || zone.isCave || zone.isInterior) return 0;
    const N = zone.size;
    const tc = zone.townCenter || (N >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.TOWN_CENTER) || { gx: Math.floor(N / 2), gy: Math.floor(N / 2) };
    const CX = tc.gx, CY = tc.gy;
    const rk = zone.regionKey || zone.key || 'MEADOW';
    const biomeList = (SPRITES.biomeBushes && SPRITES.biomeBushes[rk] && SPRITES.biomeBushes[rk].length)
      ? SPRITES.biomeBushes[rk]
      : (Array.isArray(SPRITES.bush) ? SPRITES.bush : [SPRITES.bush]);
    const bushes = biomeList;
    const stump = (rk === 'FOUNDRY' && SPRITES.stumpFoundry) ? SPRITES.stumpFoundry : getBushStumpSprite();
    let count = 0;

    const placeBush = (gx, gy) => {
      if (gx < 10 || gy < 10 || gx >= N - 10 || gy >= N - 10) return false;
      const idx = gx * N + gy;
      const tid = zone.tiles[idx];
      if ((zone.flags[idx] & 1) === 0) return false;
      if (tid === T.VOID || tid === T.WATER_CLEAR || tid === T.CYBER_WATER || tid === T.LAVA || tid === T.PORTAL_TILE) return false;
      if (Math.hypot(gx - zone.spawn.gx, gy - zone.spawn.gy) < 2.2) return false;
      if (Math.hypot(gx - zone.portal.gx, gy - zone.portal.gy) < 3.0) return false;

      const spr = bushes[Math.floor(hash2(gx, gy, 31) * bushes.length) % bushes.length];
      if (!spr) return false;
      const cx = Math.floor(gx / CHUNK_SIZE), cy = Math.floor(gy / CHUNK_SIZE);
      const prop = {
        gx, gy,
        sprite: spr, origSprite: spr,
        ox: spr._anchorOx != null ? spr._anchorOx : Math.round(spr.width / 2),
        oy: spr._anchorOy != null ? spr._anchorOy : Math.round(spr.height * 0.88),
        origOx: spr._anchorOx != null ? spr._anchorOx : Math.round(spr.width / 2),
        origOy: spr._anchorOy != null ? spr._anchorOy : Math.round(spr.height * 0.88),
        shadowRx: 11, shadowRy: 5,
        blockRad: 0, // Small 1x1 bush footprint (never blocks paths!)
        choppable: true,
        isBush: true,
        noShadow: true,
        chopped: false,
        hp: 10, maxHp: 10,
        shakeT: 0, regrowT: 0,
        regrowDuration: 75,
        actionLabel: 'Phá bụi cây',
        resourceId: 'stick',
        dropQty: (hash2(gx, gy, 41) > 0.45) ? 2 : 1,
        rareId: 'stone',
        rareChance: 0.25,
        chipCol: '#8a5a32',
        leafCol: '#58b848',
        stumpSprite: stump,
        stumpOx: stump._anchorOx || 18, stumpOy: stump._anchorOy || 22,
        organic: true,
        flipX: hash2(gx, gy, 73) > 0.5,
        scale: 0.92 + hash2(gx, gy, 79) * 0.22
      };
      zone.propChunks[cx * zone.chunkCount + cy].push(prop);
      count++;
      return true;
    };

    // 1) 6 guaranteed starter bushes right around Vòng 0 rim & near spawn (visible immediately!)
    const starterOffsets = [
      [-6, 13], [6, 13], [-8, 17], [8, 17], [-11, 9], [11, 9]
    ];
    for (const [ox, oy] of starterOffsets) {
      placeBush(CX + ox, CY + oy);
    }

    // 2) ~28 more bushes along Vòng 1 roadsides & near Ring 2 forest gates
    let attempts = 0;
    while (count < 34 && attempts < 500) {
      attempts++;
      const ang = hash2(attempts, 11, 5) * Math.PI * 2;
      const rad = 18 + hash2(attempts, 23, 9) * 58; // r = 18..76
      const gx = Math.round(CX + Math.cos(ang) * rad);
      const gy = Math.round(CY + Math.sin(ang) * rad);
      if (placeBush(gx, gy)) continue;
    }
    return count;
  }

  // =========================================================================
  // 5. CRAFTING BENCH MODAL UI + TOOL HUD + EARLY-GAME QUEST HINT
  // =========================================================================
  function buildUI() {
    // 1) Tool indicator pill (bottom-left)
    toolBadgeEl = document.createElement('div');
    toolBadgeEl.id = 'tool-hud-badge';
    toolBadgeEl.innerHTML = `<canvas id="tool-hud-icon" width="20" height="20"></canvas><span id="tool-hud-label">✋ Tay không</span>`;
    const hud = document.getElementById('hud');
    if (hud) hud.appendChild(toolBadgeEl);

    // 2) Compact 1-line early-game objective hint (top-center)
    questHintEl = document.createElement('div');
    questHintEl.id = 'quest-hint-pill';
    if (hud) hud.appendChild(questHintEl);

    // 3) AAA Crafting Bench Modal (Obsidian & Burnished Gold + 5 Tabs + Live Filter)
    modalEl = document.createElement('div');
    modalEl.id = 'crafting-modal';
    modalEl.innerHTML = `
      <div class="craft-window">
        <div class="craft-header">
          <div class="craft-title-wrap">
            <div class="craft-title">⚒ BÀN CHẾ TẠO &amp; RÈN ĐÚC</div>
            <span class="craft-sub-pill" id="craft-count-pill">30 Công Thức</span>
          </div>
          <button class="rpg-m-x" id="btn-craft-close">✕ [Esc]</button>
        </div>
        <div class="craft-tabs-bar">
          <div class="craft-tabs" id="craft-tabs">
            <button class="craft-tab active" data-cat="all">✦ Tất cả</button>
            <button class="craft-tab" data-cat="weapon">⚔ Vũ khí (T1–T6)</button>
            <button class="craft-tab" data-cat="armor">🛡 Giáp &amp; Khiên</button>
            <button class="craft-tab" data-cat="tool">⚒ Công cụ</button>
            <button class="craft-tab" data-cat="food">🧪 Thuốc &amp; Ăn</button>
          </div>
          <button class="craft-filter-btn" id="btn-craft-ready">✓ Chỉ hiện Đủ Đồ</button>
        </div>
        <div class="craft-body">
          <div class="craft-list" id="craft-list"></div>
          <div class="craft-detail" id="craft-detail"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    document.getElementById('btn-craft-close').onclick = closeModal;
    modalEl.addEventListener('mousedown', (e) => {
      if (e.target === modalEl) closeModal();
    });
    const tabsHost = document.getElementById('craft-tabs');
    if (tabsHost) {
      tabsHost.addEventListener('click', (e) => {
        const b = e.target.closest('.craft-tab');
        if (!b) return;
        state.activeCat = b.dataset.cat || 'all';
        tabsHost.querySelectorAll('.craft-tab').forEach((x) => x.classList.toggle('active', x === b));
        renderModal();
      });
    }
    const readyBtn = document.getElementById('btn-craft-ready');
    if (readyBtn) {
      readyBtn.onclick = () => {
        state.onlyCraftable = !state.onlyCraftable;
        readyBtn.classList.toggle('on', state.onlyCraftable);
        renderModal();
      };
    }
  }

  function maxCraftableCount(recipe, inv, ITEM_DEFS) {
    let maxN = 99;
    for (const ing of recipe.ingredients) {
      const have = ing.anyWood ? countAnyWood(inv, ITEM_DEFS)
                 : (ing.anyStone ? countAnyStone(inv) : countItem(inv, ing.id));
      maxN = Math.min(maxN, Math.floor(have / Math.max(1, ing.qty)));
    }
    return Math.max(0, maxN);
  }

  function canCraftRecipe(recipe, inv, ITEM_DEFS) {
    return maxCraftableCount(recipe, inv, ITEM_DEFS) >= 1;
  }

  function renderModal() {
    if (!modalEl || !state.hooks.getInventory) return;
    const inv = state.hooks.getInventory();
    const ITEM_DEFS = state.hooks.getItemDefs();
    const ITEM_ICONS = state.hooks.getItemIcons();
    const listEl = document.getElementById('craft-list');
    const detEl = document.getElementById('craft-detail');
    const cntPill = document.getElementById('craft-count-pill');

    const filtered = [];
    RECIPES.forEach((rec, idx) => {
      if (state.activeCat !== 'all' && rec.cat !== state.activeCat) return;
      const ok = canCraftRecipe(rec, inv, ITEM_DEFS);
      if (state.onlyCraftable && !ok) return;
      filtered.push({ rec, idx, ok });
    });

    if (cntPill) cntPill.textContent = `${filtered.length} / ${RECIPES.length} Công Thức`;

    if (filtered.length > 0 && !filtered.some((f) => f.idx === state.selectedIdx)) {
      state.selectedIdx = filtered[0].idx;
    }

    listEl.innerHTML = '';
    if (filtered.length === 0) {
      listEl.innerHTML = `<div style="padding:24px 12px;text-align:center;color:#9c91b5;font-size:12px;">Chưa có công thức nào đủ nguyên liệu ở mục này — hãy farm thêm gỗ, quặng hoặc quái!</div>`;
    } else {
      filtered.forEach(({ rec, idx, ok }) => {
        const owned = countItem(inv, rec.id);
        const btn = document.createElement('button');
        btn.className = `craft-item ${idx === state.selectedIdx ? 'active' : ''} ${ok ? 'ready' : ''}`;
        btn.innerHTML = `
          <div class="ci-icon-box"><canvas width="30" height="30"></canvas></div>
          <div class="ci-meta">
            <span class="ci-name">${rec.name}</span>
            <div class="ci-sub">
              ${rec.tier ? `<span class="ci-tier ${rec.tierCls || ''}">${rec.tier}</span>` : ''}
              <span>${rec.stat || rec.tag}</span>
            </div>
          </div>
          <span class="ci-badge ${ok ? 'ok' : (owned > 0 ? 'owned' : '')}">${ok ? '✓ Đủ đồ' : (owned > 0 ? `Có ×${owned}` : 'Thiếu')}</span>
        `;
        const cv = btn.querySelector('canvas');
        if (cv && ITEM_ICONS[rec.id]) {
          const ictx = cv.getContext('2d');
          ictx.imageSmoothingEnabled = false;
          ictx.drawImage(ITEM_ICONS[rec.id], 0, 0, 30, 30);
        }
        btn.onclick = () => { state.selectedIdx = idx; renderModal(); };
        listEl.appendChild(btn);
      });
    }

    const rec = RECIPES[state.selectedIdx] || RECIPES[0];
    const ok = canCraftRecipe(rec, inv, ITEM_DEFS);
    const ownedNow = countItem(inv, rec.id);
    const ingHtml = rec.ingredients.map(ing => {
      const have = ing.anyWood ? countAnyWood(inv, ITEM_DEFS)
                 : (ing.anyStone ? countAnyStone(inv) : countItem(inv, ing.id));
      const enough = have >= ing.qty;
      return `<div class="craft-ing ${enough ? 'ok' : 'low'}"><span>${enough ? '✓' : '✕'} ${ing.label}</span><strong>${have} / ${ing.qty}</strong></div>`;
    }).join('');

    detEl.innerHTML = `
      <div class="craft-preview-wrap"><canvas id="craft-preview-cv" width="72" height="72"></canvas></div>
      <div class="craft-det-name">${rec.name}</div>
      <div class="craft-det-tag">${rec.tag}</div>
      <div class="craft-stat-row">
        ${rec.stat ? `<span class="craft-stat-pill">${rec.stat}</span>` : ''}
        ${rec.tier ? `<span class="craft-stat-pill" style="border-color:#5ef2ff;color:#8cf7ff;">${rec.tier}</span>` : ''}
        ${ownedNow > 0 ? `<span class="craft-stat-pill" style="border-color:#63e696;color:#9effc0;">Đang có: ×${ownedNow}</span>` : ''}
      </div>
      <div class="craft-det-desc">${rec.desc}</div>
      <div class="craft-ing-head">Nguyên Liệu Yêu Cầu</div>
      <div class="craft-ing-list">${ingHtml}</div>
      ${(rec.cat === 'food' && ok) ? (() => {
        const mx = maxCraftableCount(rec, inv, ITEM_DEFS);
        return `<div class="craft-multi-row">
          <button class="craft-do-btn ready" id="btn-do-craft">⚒ Chế ×1</button>
          <button class="craft-do-btn sub-qty ${mx >= 5 ? 'ready' : ''}" id="btn-do-craft-5" ${mx >= 5 ? '' : 'disabled'}>×5</button>
          <button class="craft-do-btn sub-qty ready" id="btn-do-craft-max">Max (×${mx})</button>
        </div>`;
      })() : `<button class="craft-do-btn ${ok ? 'ready' : ''}" id="btn-do-craft" ${ok ? '' : 'disabled'}>
        ${ok ? `⚒ CHẾ TẠO ${rec.name.toUpperCase()}` : '🔒 CHƯA ĐỦ NGUYÊN LIỆU'}
      </button>`}
    `;

    const pcv = document.getElementById('craft-preview-cv');
    if (pcv && ITEM_ICONS[rec.id]) {
      const pctx = pcv.getContext('2d');
      pctx.imageSmoothingEnabled = false;
      pctx.clearRect(0, 0, 72, 72);
      pctx.drawImage(ITEM_ICONS[rec.id], 4, 4, 64, 64);
    }

    const doBtn = document.getElementById('btn-do-craft');
    if (doBtn && ok) doBtn.onclick = () => doCraft(rec, 1);
    const doBtn5 = document.getElementById('btn-do-craft-5');
    if (doBtn5 && !doBtn5.disabled) doBtn5.onclick = () => doCraft(rec, 5);
    const doBtnMax = document.getElementById('btn-do-craft-max');
    if (doBtnMax && ok) doBtnMax.onclick = () => doCraft(rec, maxCraftableCount(rec, inv, ITEM_DEFS));
  }

  function doCraft(rec, times = 1) {
    const inv = state.hooks.getInventory();
    const ITEM_DEFS = state.hooks.getItemDefs();
    if (!inv || !ITEM_DEFS) return;
    // Last-line defense: guarantee recipe item is registered in ITEM_DEFS before adding!
    if (!ITEM_DEFS[rec.id]) {
      const catMap = { weapon: 'Weapon', tool: 'Tool', armor: 'Armor', food: 'Food' };
      ITEM_DEFS[rec.id] = { id: rec.id, name: rec.name, category: catMap[rec.cat] || 'Item', wood: false, desc: rec.desc || '' };
    }
    const n = Math.min(Math.max(1, Math.floor(times || 1)), maxCraftableCount(rec, inv, ITEM_DEFS));
    if (n <= 0) return;

    // Snapshot inventory slots so if bag is full & addItem fails, materials are 100% rolled back!
    const snapshot = inv.slots.map(s => (s ? { id: s.id, qty: s.qty } : null));

    for (const ing of rec.ingredients) {
      const need = ing.qty * n;
      if (ing.anyWood) consumeItems(inv, s => ITEM_DEFS[s.id] && ITEM_DEFS[s.id].wood, need);
      else if (ing.anyStone) consumeItems(inv, s => s.id === 'stone' || s.id === 'iron_ore', need);
      else consumeItems(inv, s => s.id === ing.id, need);
    }

    const added = state.hooks.addItem ? state.hooks.addItem(rec.id, n) : false;
    if (added === false) {
      // Rollback consumed ingredients cleanly!
      for (let i = 0; i < inv.slots.length; i++) inv.slots[i] = snapshot[i];
      if (state.hooks.showToast) {
        state.hooks.showToast('🎒 Túi đồ đã đầy!', 'Không còn ô trống để nhận ' + rec.name + '. Hãy cất bớt đồ hoặc mở rộng túi!');
      }
      renderModal();
      return;
    }

    playCraftSfx();
    if (rec.id === 'wooden_axe' && !state.questDoneAt) {
      state.questDoneAt = performance.now();
    }
    saveProgress(inv);
    updateHud(inv, state.hooks.getItemIcons(), true);
    if (state.hooks.onCrafted) state.hooks.onCrafted(rec);
    renderModal();
  }

  let _lastHudSig = '';
  function updateHud(inv, ITEM_ICONS, force = false) {
    if (!inv) return;
    const tool = getEquippedTool(inv);
    const hasT = hasTorch(inv);
    const sig = `${tool.id}|${hasT ? 1 : 0}|${state.questDismissed ? 1 : 0}`;
    if (!force && sig === _lastHudSig) return;
    _lastHudSig = sig;
    const lbl = document.getElementById('tool-hud-label');
    const cv = document.getElementById('tool-hud-icon');
    const torchTag = hasT ? ' • 🔥' : '';
    if (lbl) lbl.textContent = (tool.id === 'hand' ? '✋ ' : '') + tool.label + torchTag;
    if (cv) {
      const cctx = cv.getContext('2d');
      cctx.imageSmoothingEnabled = false;
      cctx.clearRect(0, 0, 20, 20);
      if (tool.iconId && ITEM_ICONS && ITEM_ICONS[tool.iconId]) {
        cv.style.display = 'inline-block';
        cctx.drawImage(ITEM_ICONS[tool.iconId], 0, 0, 20, 20);
      } else {
        cv.style.display = 'none';
      }
    }

    // Update early-game 1-line objective hint (hidden when v10 Compass & Tutorial are active!)
    if (!questHintEl) return;
    if (window.COMPASS_NAV) { questHintEl.style.display = 'none'; return; }
    if (state.questDismissed) {
      questHintEl.style.display = 'none';
      return;
    }
    const gotAxe = hasAxe(inv);
    if (gotAxe) {
      if (!state.questDoneAt) state.questDoneAt = performance.now();
      if (performance.now() - state.questDoneAt > 5500) {
        state.questDismissed = true;
        questHintEl.style.display = 'none';
      } else {
        questHintEl.style.display = 'block';
        questHintEl.className = 'done';
        questHintEl.textContent = '🪓 Đã có Rìu gỗ! Ra cổng chặt cây khám phá rừng';
      }
    } else {
      const sticks = countItem(inv, 'stick');
      questHintEl.style.display = 'block';
      questHintEl.className = sticks >= 3 ? 'ready' : '';
      questHintEl.textContent = sticks >= 3
        ? '🏠 Vào Nhà chính, tìm Bàn chế tạo để làm Rìu gỗ'
        : `🌿 Phá bụi cây lấy Que gỗ (${sticks}/3)`;
    }
  }

  function openModal() {
    if (state.hooks.onBeforeOpen) state.hooks.onBeforeOpen();
    state.open = true;
    renderModal();
    if (modalEl) modalEl.classList.add('show');
  }

  function closeModal() {
    state.open = false;
    if (modalEl) modalEl.classList.remove('show');
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', buildUI);
  } else {
    buildUI();
  }

  window.CRAFTING = {
    RECIPES,
    get open() { return state.open; },
    registerItems,
    applyItemSprites,
    getBushStumpSprite,
    loadProgress,
    saveProgress,
    hasAxe,
    hasTorch,
    getCaveLightTier,
    getEquippedTool,
    playThunkSfx,
    playCraftSfx,
    spawnBreakableBushes,
    openModal,
    closeModal,
    updateHud,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();

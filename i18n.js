(() => {
  'use strict';

  /**
   * BILINGUAL I18N ENGINE (i18n.js)
   * Instant Vietnamese (vi) / English (en) switching with ZERO page reload.
   * Persists to localStorage ('iso_lang_v1') and notifies all UI & Canvas modules.
   */

  const STORAGE_KEY = 'iso_lang_v1';
  let currentLang = 'vi';
  const listeners = new Set();

  const DICT = {
    vi: {
      // Language meta
      'lang.label': 'Ngôn ngữ / Language',
      'lang.vi': 'Tiếng Việt',
      'lang.en': 'English',

      // Biomes
      'biome.MEADOW.name': 'Thảo Nguyên Trung Tâm',
      'biome.WOODS.name': 'Rừng Ngọc Lục Bảo',
      'biome.CYBER.name': 'Siêu Đô Thị Neon',
      'biome.PYRAMID.name': 'Kim Tự Tháp Chìm',
      'biome.FROST.name': 'Thành Cổ Cực Băng',
      'biome.FOUNDRY.name': 'Lò Đúc Sắt Hơi Nước',

      'biome.MEADOW.desc': 'Ngã tư trù phú của 6 hòn đảo — nơi đặt Bệ Lõi Thiên Cầu cổ đại.',
      'biome.WOODS.desc': 'Bốn trảng rừng huyền bí nối bằng cầu gỗ, cất giữ 3 Đền Cổ Thụ.',
      'biome.CYBER.desc': 'Ô bàn cờ đô thị ánh sáng neon, bị khóa bởi Cổng Laser và 3 Trạm Biến Áp.',
      'biome.PYRAMID.desc': 'Ốc đảo cổ và hành lang xoắn ốc với 4 Trụ Gương Obelisk mặt trời.',
      'biome.FROST.desc': 'Đại lộ băng tuyết, làng Igloo ấm cúng và 2 sân trượt băng giải đố.',
      'biome.FOUNDRY.desc': 'Tổ hợp lò cao, rãnh dung nham và tuyến đường ray Xe Goòng tốc độ cao.',

      // HUD & Controls
      'hud.world_map': '🗺 World Hub [M]',
      'hud.bag': '🎒 Túi đồ [E]',
      'hud.journal': '📖 [J] Sổ Tay',
      'hud.settings': '⚙ Cài đặt [O]',
      'hud.day': 'Ngày {day}',
      'hud.explored': 'Khám phá {pct}%',
      'hud.world_hub_hint': 'Di chuột lên đảo để xem chi tiết • Click vào đảo để hạ cánh • [J] Sổ Tay',

      // Settings Modal
      'set.title': '⚙ CÀI ĐẶT HỆ THỐNG',
      'set.close': '✕ Đóng [O / Esc]',
      'set.tab.audio': '🔊 Âm thanh',
      'set.tab.display': '🖥 Hiển thị',
      'set.tab.world': '🌍 Thế giới',
      'set.tab.controls': '⌨ Điều khiển',
      'set.master_vol': 'Âm lượng tổng',
      'set.amb_vol': 'Nhạc / Môi trường (Mưa & Gió)',
      'set.sfx_vol': 'Hiệu ứng (SFX)',
      'set.sfx_toggle': 'Bật / Tắt Hiệu ứng SFX',
      'set.sfx_on': '🔔 SFX BẬT',
      'set.sfx_off': '🔕 SFX TẮT',
      'set.mute_quick': 'Tắt tiếng nhanh',
      'set.muted': '🔇 Đang tắt tiếng',
      'set.unmuted': '🔊 Đang bật âm',
      'set.occ_fade': 'Làm mờ vật cản che Hero',
      'set.occ_alpha': 'Độ mờ vật che',
      'set.day_night': 'Chu kỳ Ngày – Đêm',
      'set.world_fog': 'Sương mù bản đồ (World Fog)',
      'set.weather_q': 'Chất lượng thời tiết',
      'set.shake': 'Rung màn hình nhẹ',
      'set.fps': 'Hiển thị bộ đếm FPS',
      'set.ui_scale': 'Tỉ lệ kích thước UI',
      'set.on': 'BẬT',
      'set.off': 'TẮT',
      'set.clock': 'Đồng hồ thế giới',
      'set.pause': '⏸ Tạm dừng',
      'set.resume': '▶ Tiếp tục',
      'set.time_speed': 'Tốc độ thời gian',
      'set.jump_phase': 'Nhảy nhanh pha ngày',
      'set.force_weather': 'Ép thời tiết',
      'set.unstuck': '🧭 Gỡ kẹt nhân vật',
      'set.save_now': '💾 Lưu ngay',
      'set.reset_save': '🗑 Xóa dữ liệu lưu',
      'set.reset_confirm': '⚠ Bấm lại để XÓA HẾT!',

      // Items
      'item.stick': 'Que gỗ',
      'item.stone': 'Đá thô',
      'item.oak_wood': 'Gỗ Sồi',
      'item.frost_pine': 'Thông Băng',
      'item.palm_wood': 'Gỗ Cọ Sa Mạc',
      'item.holo_timber': 'Gỗ Quang Học',
      'item.charred_wood': 'Gỗ Cháy Sém',
      'item.scrap_wood': 'Ván Phế Liệu',
      'item.glow_shroom': 'Nấm Phát Quang',
      'item.forest_berry': 'Quả Mọng Rừng',
      'item.resin': 'Nhựa Cây Vàng',
      'item.ice_shard': 'Mảnh Pha Lê Băng',
      'item.desert_amber': 'Hổ Phách Sa Mạc',
      'item.neon_core': 'Lõi Năng Lượng Neon',
      'item.iron_ore': 'Quặng Sắt',
      'item.ancient_leaf': 'Lá Cổ Thụ',
      'item.wooden_axe': 'Rìu Gỗ',
      'item.stone_axe': 'Rìu Đá',
      'item.iron_axe': 'Rìu Sắt',
      'item.torch': 'Bó Đuốc',
      'item.bread': 'Bánh Mì',
      'item.herb_soup': 'Súp Thảo Dược',
      'item.wooden_sword': 'Kiếm Gỗ',
      'item.stone_sword': 'Kiếm Đá',
      'item.iron_sword': 'Kiếm Sắt',
      'item.crystal_sword': 'Kiếm Pha Lê',
      'item.leather_armor': 'Giáp Da',
      'item.iron_armor': 'Giáp Sắt',

      // RPG Modals (Shop, Forge, Sleep, Journal)
      'rpg.journal.title': '📖 SỔ TAY THẾ GIỚI [J]',
      'rpg.journal.tab_shards': '6 Mảnh Lõi & Nhiệm Vụ',
      'rpg.journal.tab_lore': 'Lore & Bí Mật',
      'rpg.journal.tab_ach': 'Thành Tựu',
      'rpg.shop.title': '🛒 CỬA HÀNG THƯƠNG NHÂN',
      'rpg.shop.buy': 'Mua Trang Bị',
      'rpg.shop.sell': 'Bán Tài Nguyên',
      'rpg.shop.owned': 'Đã sở hữu ✓',
      'rpg.shop.empty': 'Túi đồ chưa có tài nguyên để bán (hãy chặt cây, phá bụi hoặc đào quặng trong hang).',
      'rpg.forge.title': '⚒ LÒ RÈN NÂNG CẤP CÔNG CỤ',
      'rpg.sleep.title': '🛏 NGHỈ NGƠI TẠI GIƯỜNG',
      'rpg.sleep.desc': 'Chọn thời điểm bạn muốn thức dậy để khám phá bí mật ban ngày hoặc ban đêm:',
      'rpg.sleep.morning': '☀ Ngủ tới 06:00 Sáng',
      'rpg.sleep.night': '🌙 Ngủ tới 20:00 Đêm',
      'rpg.ending.title': '✨ THIÊN CẦU HỒI SINH — TRUE ENDING ✨',
      'rpg.ending.continue': 'Tiếp tục khám phá tự do',

      // Core Shards & [Q] Skills
      'shard.MEADOW': 'Mảnh Lõi Thảo Nguyên',
      'shard.WOODS': 'Mảnh Lõi Rừng',
      'shard.CYBER': 'Mảnh Lõi Dữ Liệu',
      'shard.PYRAMID': 'Mảnh Lõi Mặt Trời',
      'shard.FROST': 'Mảnh Lõi Băng',
      'shard.FOUNDRY': 'Mảnh Lõi Hơi Nước',

      // Compass directions
      'dir.N': 'hướng Bắc',
      'dir.NE': 'hướng Đông Bắc',
      'dir.E': 'hướng Đông',
      'dir.SE': 'hướng Đông Nam',
      'dir.S': 'hướng Nam',
      'dir.SW': 'hướng Tây Nam',
      'dir.W': 'hướng Tây',
      'dir.NW': 'hướng Tây Bắc',
      'dir.HERE': 'ngay gần vị trí này',

      // NPC Dialogue System
      'dlg.close': '✕ Đóng [Esc]',
      'dlg.skip_hint': 'Click / Space / F để hiện nhanh',
      'dlg.greet': 'Chào nhà thám hiểm! Hôm nay bạn cần giúp gì tại {biome}?',
      'dlg.opt.clue': '1. Hỏi manh mối Đền Boss & Mảnh Lõi',
      'dlg.opt.restore': '2. Tiến độ khôi phục thị trấn & đảo',
      'dlg.opt.service.shop': '3. 🛒 Mở Cửa hàng Mua / Bán',
      'dlg.opt.service.forge': '3. ⚒ Mở Lò Rèn nâng cấp rìu',
      'dlg.opt.service.craft': '3. 🪓 Mở Bàn Chế Tạo',
      'dlg.opt.service.quest': '3. 📜 Nhận / Nộp nhiệm vụ phụ',
      'dlg.opt.chat': '4. 💬 Tán gẫu',
      'dlg.opt.bye': 'Rời đi [Esc]',

      'dlg.clue.MEADOW': 'Bệ Lõi Thiên Cầu nằm ở {dir} (cách ~{dist} bước) ngay trước cổng Meadow Hub. Hãy mang đủ 6 Mảnh Lõi từ 6 đảo về cắm tại đó!',
      'dlg.clue.WOODS': 'Đại Thụ Thế Giới & 3 Đền Cổ Thụ nằm về {dir} (cách ~{dist} bước). Bấm [Q] Firefly Sonar để dò tiếng vọng các đền ẩn, và đi theo rễ phát sáng lúc ban đêm!',
      'dlg.clue.CYBER': 'Thành trì Cyber & Cổng Laser ở {dir} (cách ~{dist} bước). Bật [Q] Cyber-Vision để nhìn thấy dây cáp ngầm dẫn tới 3 Trạm Biến Áp cần hack!',
      'dlg.clue.PYRAMID': 'Kim Tự Tháp Chìm nằm về {dir} (cách ~{dist} bước). Xoay đúng 4 Trụ Gương Obelisk dọc hành lang xoắn ốc để mở niêm phong mặt trời!',
      'dlg.clue.FROST': 'Thành Cổ Cực Băng uy nghi ở {dir} (cách ~{dist} bước). Nhớ thắp đủ 4 Đài Lửa Cổ và thử giải đố 2 Sân Trượt Băng cánh Đông & Tây!',
      'dlg.clue.FOUNDRY': 'Lò Cao Chính nằm về {dir} (cách ~{dist} bước). Hãy dùng Xe Goòng dọc đường ray và xoay 3 Van Hơi Nước đúng thứ tự 1 → 2 → 3!',

      'dlg.restore.done': 'Tuyệt vời! Toàn bộ cơ sở và Mảnh Lõi của {biome} đã được khôi phục hoàn hảo ({socketed}/6 Mảnh Lõi đã cắm). Thị trấn đang hưng thịnh hơn bao giờ hết!',
      'dlg.restore.todo.MEADOW': 'Bệ Lõi Thiên Cầu mới cắm {socketed}/6 Mảnh Lõi. Hãy thu thập thêm Que gỗ/Gỗ sồi để nâng cấp công cụ tại Lò Rèn và chinh phục 5 đảo còn lại.',
      'dlg.restore.todo.WOODS': 'Còn {rem}/3 Đền Cổ Thụ trong rừng chưa được đánh thức. Hãy mang theo Rìu để mở lối và bấm [Q] dò sóng âm.',
      'dlg.restore.todo.CYBER': 'Còn {rem}/3 Trạm Biến Áp đang cấp điện cho Cổng Laser. Hãy bật [Q] Cyber-Vision để dò cáp và hack hết chúng.',
      'dlg.restore.todo.PYRAMID': 'Các Trụ Gương Obelisk vẫn chưa đồng trục ánh sáng vào cửa Kim Tự Tháp. Hãy xoay đủ 4 trụ và gom thêm Hổ Phách lúc Hoàng Hôn.',
      'dlg.restore.todo.FROST': 'Còn {rem}/4 Đài Lửa Cổ chưa được thắp sáng để xua tan bão tuyết. Hãy dùng [Q] Đuốc giữ ấm và mang theo Gỗ thông.',
      'dlg.restore.todo.FOUNDRY': 'Đã mở {done}/3 Van Hơi Nước cho Lò Cao. Hãy mở đủ 3 van theo thứ tự và khai thác thêm Quặng Sắt trong hang động.',

      'dlg.chat.night': 'Đêm xuống ở {biome} thật huyền ảo! Nhớ mang theo Đuốc hoặc Đèn Lồng để nhìn rõ đường nhé.',
      'dlg.chat.day': 'Ánh nắng ban ngày tại {biome} thật dễ chịu. Đây là lúc tuyệt vời để thu thập tài nguyên và giao thương!',
      'dlg.chat.rain': 'Trời đang có thời tiết đặc trưng của đảo — nghe tiếng gió mưa mà thấy ấm lòng khi đứng gần thị trấn.',
      'dlg.chat.boss_done': 'Danh tiếng của bạn đã vang khắp 6 hòn đảo! Mọi người đều gọi bạn là Người Gìn Giữ Thiên Cầu.',
      'dlg.chat.normal': 'Nếu túi đồ đầy gỗ, đá hay tinh thể quý, nhớ ghé Thương nhân bán lấy Gold mua Giày Chạy Nhanh nhé!',

      'dlg.role.merchant': 'Thương nhân',
      'dlg.role.blacksmith': 'Thợ rèn',
      'dlg.role.elder': 'Trưởng làng',
      'dlg.role.guide': 'Người dẫn đường',
      'dlg.role.villager': 'Cư dân địa phương',

      // Toasts
      'toast.lang_changed': 'Đã chuyển sang Tiếng Việt!',
      'toast.npc_prompt': '[F] Trò chuyện với {name}',

      // Inventory & Relics UI
      'inv.ribbon': 'TÚI ĐỒ & DI VẬT',
      'inv.close_btn': '[ESC] ĐÓNG',
      'inv.hero_build': 'XÂY DỰNG HERO',
      'inv.hero_lv': 'HERO · CẤP {lv}',
      'inv.stat.hp': 'HP',
      'inv.stat.stamina': 'THỂ LỰC',
      'inv.stat.atk': 'CÔNG',
      'inv.stat.crit': 'CHÍ MẠNG',
      'inv.stat.speed': 'TỐC ĐỘ',
      'inv.equipped_relics': 'DI VẬT TRANG BỊ ({cur}/3)',
      'inv.equipped_effect': 'HIỆU ỨNG TRANG BỊ',
      'inv.collection_title': 'TÚI ĐỒ & BỘ SƯU TẬP',
      'inv.tab.bag': 'TÚI ĐỒ',
      'inv.tab.relics': 'DI VẬT',
      'inv.tab.key': 'VẬT PHẨM KHÓA',
      'inv.item_details': 'CHI TIẾT VẬT PHẨM',
      'inv.empty_slot': 'Ô TRỐNG',
      'inv.empty_slot_desc': 'Thu thập gỗ, khoáng sản, chế tạo hoặc mở rương để lấp đầy túi đồ.',
      'inv.empty_relic_slot': 'TRỐNG',
      'inv.empty_relic_hint': 'Click chuột phải vào Di Vật trong tab DI VẬT để lắp vào ô này.',
      'inv.no_relic_selected': 'Di chuột hoặc chọn một Di Vật để xem hiệu ứng chiến đấu.',
      'inv.cat.Tool': 'Công cụ',
      'inv.cat.Material': 'Nguyên liệu',
      'inv.cat.Rare': 'Quý hiếm',
      'inv.cat.Food': 'Tiêu hao',
      'inv.cat.Weapon': 'Vũ khí',
      'inv.cat.Armor': 'Giáp trụ',
      'inv.cat.Key': 'Chìa khóa / Lõi',
      'inv.cat.Relic': 'Di vật',
      'inv.cat.BossRelic': 'Di vật Boss',
      'inv.cat.Empty': 'Trống',
      'inv.qty': 'SL: {qty}',
      'inv.equipped_badge': 'ĐÃ LẮP',
      'inv.owned_badge': 'ĐÃ SỞ HỮU',
      'inv.locked_badge': 'CHƯA MỞ',
      'inv.footer_hint': '[L-CLICK] Chọn món • [R-CLICK] Dùng / Trang bị • [E] Tháo Relic • [ESC] Đóng',
      'inv.used_item': 'Đã sử dụng {name}',
      'inv.equipped_relic_toast': 'Đã lắp Di Vật: {name}',
      'inv.unequipped_relic_toast': 'Đã tháo Di Vật: {name}',
      'inv.cant_use': 'Không thể dùng trực tiếp vật phẩm này.',
      'inv.key_shard_desc': 'Mảnh Lõi Thiên Cầu cổ đại giúp khôi phục Bệ Lõi tại Thảo Nguyên Trung Tâm.',
      'inv.key_ancient_desc': 'Chìa khóa cổ đại mở cửa các hầm ngục và rương bí mật trên 6 hòn đảo.',
      'item.starlight_dust': 'Bụi Ánh Sao',
      'item.hp_potion': 'Bình Máu',
      'item.mana_potion': 'Bình Năng Lượng',
      'item.ancient_key': 'Chìa Khóa Cổ Đại',
      'item.fiber': 'Sợi Dây Thừng',
      'item.ancient_relic': 'Mảnh Thiên Cầu Cổ',
      'lv.level_up': 'LÊN CẤP! LV. {lv}',
      'lv.exp_label': 'EXP: {cur} / {need}',
      'quest.hud_title': 'NHIỆM VỤ',
      'quest.journal_title': 'NHẬT KÝ NHIỆM VỤ',
      'quest.tab_main': 'Chính tuyến',
      'quest.tab_side': 'Nhiệm vụ phụ',
      'quest.tab_done': 'Đã xong',
      'quest.badge_main': 'CHÍNH TUYẾN',
      'quest.badge_side': 'NHIỆM VỤ PHỤ',
      'quest.howto_title': 'CÁCH LÀM',
      'quest.guide_title': 'HƯỚNG DẪN THỰC HIỆN',
      'quest.steps_title': 'CÁC BƯỚC THỰC HIỆN',
      'quest.rewards_title': 'PHẦN THƯỞNG',
      'quest.btn_track': 'Theo dõi & Dẫn đường',
      'quest.btn_tracking': 'Đang dẫn đường',
      'quest.btn_claim': 'Nhận Thưởng',
      'quest.btn_claimed': 'Đã nhận thưởng',
      'quest.status_ready': 'Sẵn sàng nhận!',
      'quest.status_done': 'Hoàn thành',
      'quest.empty_list': 'Chưa có nhiệm vụ nào trong mục này.',
      'quest.footer_hint': '[L] Mở/Đóng Nhật Ký • Rê chuột xem Cách Làm • [ESC] Đóng',
      'quest.toast_tracked': 'Đã ghim dẫn đường',
      'quest.toast_claimed': 'Hoàn thành nhiệm vụ!',
      'quest.dock_label': 'Nhật Ký Nhiệm Vụ [L]',
      'quest.m1.title': 'Khởi Đầu Sinh Tồn',
      'quest.m1.lore': 'Để tiến sâu vào vùng đất mới và chặt cây mở đường, bạn cần tự tay chế tạo chiếc Rìu Gỗ đầu tiên.',
      'quest.m1.s1': 'Phá 3 bụi cây quanh thị trấn để nhặt Que gỗ',
      'quest.m1.s2': 'Vào Nhà có Bàn Chế Tạo và chế tạo Rìu Gỗ',
      'quest.m1.howto': 'Đi tới bụi cây xanh gần quảng trường, bấm <kbd>F</kbd> hoặc <kbd>Chuột Trái</kbd> để phá lấy 3 Que gỗ. Sau đó bước qua cửa vào Nhà dân gần nhất, đến gần Bàn Chế Tạo và bấm <kbd>F</kbd> chọn chế tạo <b>Rìu Gỗ</b>.',
      'quest.m2.title': 'Thử Lửa Chiến Đấu',
      'quest.m2.lore': 'Quái vật hoang dã đang lảng vảng ngoài bìa rừng. Hãy rèn kỹ năng chiến đấu và nâng cấp sức mạnh lên LV. 2.',
      'quest.m2.s1': 'Hạ gục 3 quái vật ngoài bìa rừng',
      'quest.m2.s2': 'Đạt cấp độ nhân vật LV. 2 trở lên',
      'quest.m2.howto': 'Đi ra ngoài rìa khu dân cư để gặp quái vật. Bấm <kbd>Chuột Trái</kbd> hoặc <kbd>K</kbd> để vung vũ khí tấn công, bấm <kbd>Space</kbd> để lướt né đòn khi quái phát sáng đỏ.',
      'quest.m3.title': 'Phục Hưng Thị Trấn',
      'quest.m3.lore': 'Ba công trình hạ tầng cốt lõi của hòn đảo đang xuống cấp. Khôi phục chúng sẽ mở khóa sức mạnh phòng thủ và La Bàn Boss.',
      'quest.m3.s1': 'Khôi phục đủ 3 công trình hạ tầng trên đảo hiện tại',
      'quest.m3.howto': 'Mở Bản Đồ Lớn <kbd>Tab</kbd> hoặc đi theo mũi tên vàng quanh chân Hero tới 3 điểm công trình đang phát sáng. Đứng sát và bấm <kbd>F</kbd> để góp tài nguyên khôi phục.',
      'quest.m4.title': 'Giải Mã Dị Thường',
      'quest.m4.lore': 'Mỗi hòn đảo ẩn chứa một nguồn năng lượng đặc biệt. Hãy đánh thức kỹ năng thích ứng [Q] của vùng đất này.',
      'quest.m4.s1': 'Kích hoạt kỹ năng đặc trưng [Q] của hòn đảo hiện tại',
      'quest.m4.howto': 'Khi đang đứng ngoài trời trên đảo, bấm phím <kbd>Q</kbd> (hoặc click ô kỹ năng <kbd>Q</kbd> ở thanh dưới màn hình) để phóng kỹ năng đặc trưng của Biome.',
      'quest.m5.title': 'Hạ Gục Chủ Nhân Lâu Đài',
      'quest.m5.lore': 'Chủ nhân Pháo Đài Trung Tâm đang trấn giữ Cổng Thế Giới. Hãy đánh bại Boss để mở đường sang hòn đảo tiếp theo!',
      'quest.m5.s1': 'Bước qua cổng Tây Nam (SW) vào Lâu Đài Boss trung tâm',
      'quest.m5.s2': 'Hạ gục Boss của hòn đảo & mở khóa Cổng Thế Giới',
      'quest.m5.howto': 'Đi thẳng theo đại lộ Tây Nam vào cửa Lâu Đài trung tâm, bấm <kbd>F</kbd> để vào sảnh. Tiến lên Đấu Trường Khu 2, dùng <kbd>Chuột Trái</kbd>/<kbd>K</kbd> đánh và <kbd>Space</kbd> né đòn hạ Boss, rồi lên Khu 3 bấm <kbd>F</kbd> mở Cổng Thế Giới.',
      'quest.s_night.title': 'Săn Đêm Ánh Sao',
      'quest.s_night.lore': 'Ban đêm quái vật hung hãn hơn nhưng lại rơi Mảnh Ánh Sao quý hiếm và +40% EXP.',
      'quest.s_night.s1': 'Sở hữu ít nhất 2 Mảnh Ánh Sao (Starlight Dust)',
      'quest.s_night.howto': 'Chờ màn đêm buông xuống (hoặc ngủ ở giường trong nhà để tua sang Đêm), ra ngoài hạ quái bằng <kbd>Chuột Trái</kbd>/<kbd>K</kbd> hoặc mở Rương Ổ Quái để gom 2 Mảnh Ánh Sao.',
      'quest.s_lair.title': 'Dọn Sạch Ổ Quái',
      'quest.s_lair.lore': 'Những chiếc Rương Khóa Xích nằm sâu trong vùng hoang dã chỉ mở khi toàn bộ quái canh gác bị tiêu diệt.',
      'quest.s_lair.s1': 'Dọn sạch quái canh gác và mở 1 Rương Ổ Quái',
      'quest.s_lair.howto': 'Tìm ổ quái ngoài rừng (có rương xích sáng vàng), dùng <kbd>Chuột Trái</kbd>/<kbd>K</kbd> hạ toàn bộ quái xung quanh rồi lại gần rương bấm <kbd>F</kbd> để mở.',
      'quest.s_waystone.title': 'Thắp Sáng Cột Dịch Chuyển',
      'quest.s_waystone.lore': 'Các Cột Waystone cổ đại giúp bạn hồi đầy HP/Stamina và dịch chuyển tức thì trên bản đồ lớn.',
      'quest.s_waystone.s1': 'Thắp sáng ít nhất 1 Cột Waystone ngoài bản đồ',
      'quest.s_waystone.howto': 'Đi tới Cột Đá Waystone phát sáng xanh trên bản đồ, đứng gần và bấm <kbd>F</kbd> để kích hoạt điểm dịch chuyển nhanh.',
      'quest.s_fish.title': 'Thư Giãn Câu Cá',
      'quest.s_fish.lore': 'Mặt hồ có gợn sóng sủi bọt ẩn chứa nhiều cá tươi và vàng rơi.',
      'quest.s_fish.s1': 'Câu nhanh thành công 2 lần tại gợn sóng mặt nước',
      'quest.s_fish.howto': 'Đi ra bờ hồ/suối tìm các vòng gợn sóng sủi bọt trên mặt nước, đứng sát bờ và bấm <kbd>F</kbd> để giật cần câu nhanh.'
    },

    en: {
      'lang.label': 'Language / Ngôn ngữ',
      'lang.vi': 'Tiếng Việt',
      'lang.en': 'English',

      // Biomes
      'biome.MEADOW.name': 'Central Meadow',
      'biome.WOODS.name': 'Emerald Woods',
      'biome.CYBER.name': 'Neon Metropolis',
      'biome.PYRAMID.name': 'Sunken Pyramid',
      'biome.FROST.name': 'Frost Citadel',
      'biome.FOUNDRY.name': 'Iron Foundry',

      'biome.MEADOW.desc': 'Lush crossroads of the 6 sky islands — home to the Ancient Core Pedestal.',
      'biome.WOODS.desc': 'Four organic forest glades linked by timber bridges hiding 3 Ancient Shrines.',
      'biome.CYBER.desc': 'Cybernetic grid city locked behind a Laser Gate powered by 3 Substations.',
      'biome.PYRAMID.desc': 'Oasis ruins and a spiral canyon guarded by 4 Solar Mirror Obelisks.',
      'biome.FROST.desc': 'Royal Ice Avenue, cozy Igloo village, and 2 sliding-ice puzzle arenas.',
      'biome.FOUNDRY.desc': 'Parallel rail yards, molten trenches, and high-speed Minecart lines.',

      // HUD & Controls
      'hud.world_map': '🗺 World Hub [M]',
      'hud.bag': '🎒 Bag [E]',
      'hud.journal': '📖 [J] Journal',
      'hud.settings': '⚙ Settings [O]',
      'hud.day': 'Day {day}',
      'hud.explored': 'Explored {pct}%',
      'hud.world_hub_hint': 'Hover an island for details • Click an island to land • [J] Journal',

      // Settings Modal
      'set.title': '⚙ SYSTEM SETTINGS',
      'set.close': '✕ Close [O / Esc]',
      'set.tab.audio': '🔊 Audio',
      'set.tab.display': '🖥 Display',
      'set.tab.world': '🌍 World',
      'set.tab.controls': '⌨ Controls',
      'set.master_vol': 'Master Volume',
      'set.amb_vol': 'Ambience (Rain & Wind)',
      'set.sfx_vol': 'Sound Effects (SFX)',
      'set.sfx_toggle': 'Toggle SFX',
      'set.sfx_on': '🔔 SFX ON',
      'set.sfx_off': '🔕 SFX OFF',
      'set.mute_quick': 'Quick Mute',
      'set.muted': '🔇 Muted',
      'set.unmuted': '🔊 Sound On',
      'set.occ_fade': 'Fade Obstacles Covering Hero',
      'set.occ_alpha': 'Fade Opacity',
      'set.day_night': 'Day – Night Cycle',
      'set.world_fog': 'World Fog of War',
      'set.weather_q': 'Weather Quality',
      'set.shake': 'Subtle Screen Shake',
      'set.fps': 'Show FPS Counter',
      'set.ui_scale': 'UI Scale',
      'set.on': 'ON',
      'set.off': 'OFF',
      'set.clock': 'World Clock',
      'set.pause': '⏸ Pause',
      'set.resume': '▶ Resume',
      'set.time_speed': 'Time Speed',
      'set.jump_phase': 'Jump Time of Day',
      'set.force_weather': 'Force Weather',
      'set.unstuck': '🧭 Unstuck Hero',
      'set.save_now': '💾 Save Now',
      'set.reset_save': '🗑 Reset Save Data',
      'set.reset_confirm': '⚠ Click again to WIPE ALL!',

      // Items
      'item.stick': 'Wood Stick',
      'item.stone': 'Rough Stone',
      'item.oak_wood': 'Oak Wood',
      'item.frost_pine': 'Frost Pine',
      'item.palm_wood': 'Palm Wood',
      'item.holo_timber': 'Holo Timber',
      'item.charred_wood': 'Charred Wood',
      'item.scrap_wood': 'Scrap Wood',
      'item.glow_shroom': 'Glow Shroom',
      'item.forest_berry': 'Forest Berry',
      'item.resin': 'Golden Resin',
      'item.ice_shard': 'Ice Shard',
      'item.desert_amber': 'Desert Amber',
      'item.neon_core': 'Neon Core',
      'item.iron_ore': 'Iron Ore',
      'item.ancient_leaf': 'Ancient Leaf',
      'item.wooden_axe': 'Wooden Axe',
      'item.stone_axe': 'Stone Axe',
      'item.iron_axe': 'Iron Axe',
      'item.torch': 'Torch',
      'item.bread': 'Bread',
      'item.herb_soup': 'Herb Soup',
      'item.wooden_sword': 'Wooden Sword',
      'item.stone_sword': 'Stone Sword',
      'item.iron_sword': 'Iron Sword',
      'item.crystal_sword': 'Crystal Sword',
      'item.leather_armor': 'Leather Armor',
      'item.iron_armor': 'Iron Armor',

      // RPG Modals
      'rpg.journal.title': '📖 WORLD JOURNAL [J]',
      'rpg.journal.tab_shards': '6 Core Shards & Quests',
      'rpg.journal.tab_lore': 'Lore & Secrets',
      'rpg.journal.tab_ach': 'Achievements',
      'rpg.shop.title': '🛒 MERCHANT SHOP',
      'rpg.shop.buy': 'Buy Gear',
      'rpg.shop.sell': 'Sell Resources',
      'rpg.shop.owned': 'Owned ✓',
      'rpg.shop.empty': 'No sellable resources in your bag yet (chop trees, forage bushes, or mine cave ores).',
      'rpg.forge.title': '⚒ BLACKSMITH TOOL FORGE',
      'rpg.sleep.title': '🛏 REST IN BED',
      'rpg.sleep.desc': 'Choose when to wake up to explore day or night secrets:',
      'rpg.sleep.morning': '☀ Sleep until 06:00 Morning',
      'rpg.sleep.night': '🌙 Sleep until 20:00 Night',
      'rpg.ending.title': '✨ CELESTIAL CORE RESTORED — TRUE ENDING ✨',
      'rpg.ending.continue': 'Continue Free Exploration',

      // Core Shards
      'shard.MEADOW': 'Meadow Core Shard',
      'shard.WOODS': 'Emerald Core Shard',
      'shard.CYBER': 'Neon Core Shard',
      'shard.PYRAMID': 'Solar Core Shard',
      'shard.FROST': 'Frost Core Shard',
      'shard.FOUNDRY': 'Foundry Core Shard',

      // Compass directions
      'dir.N': 'to the North',
      'dir.NE': 'to the Northeast',
      'dir.E': 'to the East',
      'dir.SE': 'to the Southeast',
      'dir.S': 'to the South',
      'dir.SW': 'to the Southwest',
      'dir.W': 'to the West',
      'dir.NW': 'to the Northwest',
      'dir.HERE': 'right near here',

      // NPC Dialogue System
      'dlg.close': '✕ Close [Esc]',
      'dlg.skip_hint': 'Click / Space / F to reveal text',
      'dlg.greet': 'Welcome, traveler! How can I help you here in {biome}?',
      'dlg.opt.clue': '1. Ask about Boss Temple & Core Shard clues',
      'dlg.opt.restore': '2. Town & island restoration progress',
      'dlg.opt.service.shop': '3. 🛒 Open Merchant Shop (Buy / Sell)',
      'dlg.opt.service.forge': '3. ⚒ Open Forge (Upgrade Axe)',
      'dlg.opt.service.craft': '3. 🪓 Open Crafting Bench',
      'dlg.opt.service.quest': '3. 📜 Accept / Turn in Side Quest',
      'dlg.opt.chat': '4. 💬 Casual chat',
      'dlg.opt.bye': 'Leave [Esc]',

      'dlg.clue.MEADOW': 'The Core Pedestal lies {dir} (~{dist} tiles away) right in front of Meadow Hub. Bring all 6 Core Shards from every island here!',
      'dlg.clue.WOODS': 'The World Tree & 3 Ancient Shrines lie {dir} (~{dist} tiles away). Press [Q] Firefly Sonar to ping hidden shrines, and follow glowing roots at night!',
      'dlg.clue.CYBER': 'The Cyber Citadel & Laser Gate are {dir} (~{dist} tiles away). Toggle [Q] Cyber-Vision to reveal underground power cables to all 3 Substations!',
      'dlg.clue.PYRAMID': 'The Sunken Pyramid lies {dir} (~{dist} tiles away). Rotate all 4 Mirror Obelisks along the spiral ruins to beam sunlight into the gate!',
      'dlg.clue.FROST': 'Frost Citadel rises {dir} (~{dist} tiles away). Light all 4 Ancient Braziers and try the 2 sliding-ice puzzle arenas to the East & West!',
      'dlg.clue.FOUNDRY': 'The Great Iron Foundry lies {dir} (~{dist} tiles away). Ride Minecarts along the rails and turn all 3 Steam Valves in order 1 → 2 → 3!',

      'dlg.restore.done': 'Amazing! All facilities and the Core Shard of {biome} are fully restored ({socketed}/6 Shards socketed). The town is thriving!',
      'dlg.restore.todo.MEADOW': 'The Core Pedestal currently holds {socketed}/6 Core Shards. Gather wood and ore to upgrade your tools at the Forge and restore the other 5 islands.',
      'dlg.restore.todo.WOODS': '{rem}/3 Ancient Shrines in the forest are still dormant. Bring an Axe to clear paths and press [Q] to locate them.',
      'dlg.restore.todo.CYBER': '{rem}/3 Transformer Substations are still powering the Laser Gate. Use [Q] Cyber-Vision to trace their cables and hack them.',
      'dlg.restore.todo.PYRAMID': 'The 4 Mirror Obelisks are not yet aligned toward the Pyramid gate. Rotate them and look for Mirage Chests at Dusk!',
      'dlg.restore.todo.FROST': '{rem}/4 Ancient Braziers are still unlit against the blizzard. Use [Q] Ember Torch to stay warm and gather Frost Pine.',
      'dlg.restore.todo.FOUNDRY': '{done}/3 Steam Valves opened for the Blast Furnace. Open all 3 in order and mine Iron Ore inside the caverns.',

      'dlg.chat.night': 'Nighttime in {biome} is magical! Bring a Torch or Wide Lantern so you can see clearly in the dark.',
      'dlg.chat.day': 'Daylight in {biome} feels so peaceful. It is the best time to gather materials and trade in town!',
      'dlg.chat.rain': 'The island weather is picking up — nothing beats warming up near town when the wind blows.',
      'dlg.chat.boss_done': 'Your legend echoes across all 6 sky islands! Everyone hails you as the Celestial Core Guardian.',
      'dlg.chat.normal': 'If your bag is full of wood, stone, or rare crystals, sell them to a Merchant for Gold and grab the Speed Boots!',

      'dlg.role.merchant': 'Merchant',
      'dlg.role.blacksmith': 'Blacksmith',
      'dlg.role.elder': 'Village Elder',
      'dlg.role.guide': 'Island Guide',
      'dlg.role.villager': 'Local Villager',

      // Toasts
      'toast.lang_changed': 'Switched language to English!',
      'toast.npc_prompt': '[F] Talk to {name}',

      // Inventory & Relics UI
      'inv.ribbon': 'INVENTORY & RELICS',
      'inv.close_btn': '[ESC] CLOSE',
      'inv.hero_build': 'HERO BUILD',
      'inv.hero_lv': 'HERO · LV. {lv}',
      'inv.stat.hp': 'HP',
      'inv.stat.stamina': 'STAMINA',
      'inv.stat.atk': 'ATK',
      'inv.stat.crit': 'CRIT',
      'inv.stat.speed': 'SPEED',
      'inv.equipped_relics': 'EQUIPPED RELICS ({cur}/3)',
      'inv.equipped_effect': 'EQUIPPED EFFECT',
      'inv.collection_title': 'INVENTORY & COLLECTION',
      'inv.tab.bag': 'BAG',
      'inv.tab.relics': 'RELICS',
      'inv.tab.key': 'KEY ITEMS',
      'inv.item_details': 'ITEM DETAILS',
      'inv.empty_slot': 'EMPTY SLOT',
      'inv.empty_slot_desc': 'Gather resources, craft gear, or open chests across the 6 islands to fill this slot.',
      'inv.empty_relic_slot': 'EMPTY',
      'inv.empty_relic_hint': 'Right-click an owned Relic in the RELICS tab to equip it here.',
      'inv.no_relic_selected': 'Hover or select a Relic to inspect its combat effect.',
      'inv.cat.Tool': 'Tool',
      'inv.cat.Material': 'Material',
      'inv.cat.Rare': 'Rare',
      'inv.cat.Food': 'Consumable',
      'inv.cat.Weapon': 'Weapon',
      'inv.cat.Armor': 'Armor',
      'inv.cat.Key': 'Key Item',
      'inv.cat.Relic': 'Relic',
      'inv.cat.BossRelic': 'Boss Relic',
      'inv.cat.Empty': 'Empty',
      'inv.qty': 'QTY: {qty}',
      'inv.equipped_badge': 'EQUIPPED',
      'inv.owned_badge': 'OWNED',
      'inv.locked_badge': 'LOCKED',
      'inv.footer_hint': '[L-CLICK] Select • [R-CLICK] Use / Equip • [E] Unequip Relic • [ESC] Close',
      'inv.used_item': 'Used {name}',
      'inv.equipped_relic_toast': 'Equipped Relic: {name}',
      'inv.unequipped_relic_toast': 'Unequipped Relic: {name}',
      'inv.cant_use': 'This item cannot be used directly.',
      'inv.key_shard_desc': 'Ancient Celestial Core Shard used to restore the Core Pedestal in Central Meadow.',
      'inv.key_ancient_desc': 'Ancient key that unlocks sealed vaults and hidden chests across the 6 sky islands.',
      'item.starlight_dust': 'Starlight Dust',
      'item.hp_potion': 'Health Potion',
      'item.mana_potion': 'Mana Potion',
      'item.ancient_key': 'Ancient Key',
      'item.fiber': 'Sturdy Rope',
      'item.ancient_relic': 'Astrolabe Shard',
      'lv.level_up': 'LEVEL UP! LV. {lv}',
      'lv.exp_label': 'EXP: {cur} / {need}',
      'quest.hud_title': 'QUESTS',
      'quest.journal_title': 'QUEST JOURNAL',
      'quest.tab_main': 'Main Story',
      'quest.tab_side': 'Side Quests',
      'quest.tab_done': 'Completed',
      'quest.badge_main': 'MAIN QUEST',
      'quest.badge_side': 'SIDE QUEST',
      'quest.howto_title': 'HOW TO COMPLETE',
      'quest.guide_title': 'WALKTHROUGH GUIDE',
      'quest.steps_title': 'OBJECTIVES',
      'quest.rewards_title': 'REWARDS',
      'quest.btn_track': 'Track & Guide',
      'quest.btn_tracking': 'Tracking Active',
      'quest.btn_claim': 'Claim Reward',
      'quest.btn_claimed': 'Claimed',
      'quest.status_ready': 'Ready to claim!',
      'quest.status_done': 'Completed',
      'quest.empty_list': 'No quests in this category yet.',
      'quest.footer_hint': '[L] Toggle Journal • Hover for How-To • [ESC] Close',
      'quest.toast_tracked': 'Waypoint Tracked',
      'quest.toast_claimed': 'Quest Completed!',
      'quest.dock_label': 'Quest Journal [L]',
      'quest.m1.title': 'Survival Beginnings',
      'quest.m1.lore': 'To chop trees and venture deeper into the island, craft your very first Wooden Axe.',
      'quest.m1.s1': 'Break 3 bushes around town to collect Sticks',
      'quest.m1.s2': 'Enter a house with a Crafting Bench and craft a Wooden Axe',
      'quest.m1.howto': 'Walk up to green bushes near the plaza and press <kbd>F</kbd> or <kbd>Left-Click</kbd> to gather 3 Sticks. Enter the nearest house, approach the Crafting Bench and press <kbd>F</kbd> to craft a <b>Wooden Axe</b>.',
      'quest.m2.title': 'Trial by Combat',
      'quest.m2.lore': 'Wild monsters roam the outer woods. Hone your melee skills and reach Hero LV. 2.',
      'quest.m2.s1': 'Defeat 3 wild monsters outside town',
      'quest.m2.s2': 'Reach character level LV. 2 or higher',
      'quest.m2.howto': 'Head beyond the town border to encounter wild monsters. Use <kbd>Left-Click</kbd> or <kbd>K</kbd> to slash, and press <kbd>Space</kbd> to dodge-roll when enemies flash red.',
      'quest.m3.title': 'Town Restoration',
      'quest.m3.lore': 'Three core infrastructure sites on this island have fallen into disrepair. Restoring them empowers you and activates the Boss Beacon.',
      'quest.m3.s1': 'Restore all 3 town facilities on the current island',
      'quest.m3.howto': 'Open the Full Map with <kbd>Tab</kbd> or follow the golden foot arrow to the 3 glowing restoration sites. Stand close and press <kbd>F</kbd> to contribute materials.',
      'quest.m4.title': 'Decode the Anomaly',
      'quest.m4.lore': 'Every island resonates with a unique elemental technique. Awaken this biome’s adaptive [Q] skill.',
      'quest.m4.s1': 'Activate the current island’s [Q] Biome Skill',
      'quest.m4.howto': 'While outdoors on the island, press <kbd>Q</kbd> (or click the <kbd>Q</kbd> skill slot on the bottom dock) to unleash the biome’s signature ability.',
      'quest.m5.title': 'Conquer the Citadel',
      'quest.m5.lore': 'The Citadel Boss guards the World Portal at the heart of the island. Defeat them to unlock travel to the next realm!',
      'quest.m5.s1': 'Enter the central Boss Citadel via the Southwest (SW) gate',
      'quest.m5.s2': 'Defeat the Castle Boss & awaken the World Portal',
      'quest.m5.howto': 'Follow the SW Grand Avenue to the central fortress stairs and press <kbd>F</kbd> to enter. Fight the Boss in Zone 2 using <kbd>Left-Click</kbd>/<kbd>K</kbd> and <kbd>Space</kbd>, then interact with the Zone 3 Portal (<kbd>F</kbd>).',
      'quest.s_night.title': 'Starlight Night Hunt',
      'quest.s_night.lore': 'Nocturnal monsters are fiercer, but drop precious Starlight Dust and grant +40% EXP.',
      'quest.s_night.s1': 'Collect at least 2 Starlight Dust',
      'quest.s_night.howto': 'Wait for nightfall (or rest in a house bed to advance to Night), hunt wild monsters with <kbd>Left-Click</kbd>/<kbd>K</kbd>, or open Chained Lair Chests to gather 2 Starlight Dust.',
      'quest.s_lair.title': 'Clear a Monster Lair',
      'quest.s_lair.lore': 'Chained Chests in the wilderness unlock only after every guarding monster is defeated.',
      'quest.s_lair.s1': 'Clear guards and open 1 Chained Lair Chest',
      'quest.s_lair.howto': 'Locate a wilderness lair with a golden chained chest, defeat all nearby guardians with <kbd>Left-Click</kbd>/<kbd>K</kbd>, then press <kbd>F</kbd> on the chest.',
      'quest.s_waystone.title': 'Awaken a Waystone',
      'quest.s_waystone.lore': 'Ancient Waystones restore full HP/Stamina and unlock instant Fast Travel on the Full Map.',
      'quest.s_waystone.s1': 'Light at least 1 Waystone pillar on the map',
      'quest.s_waystone.howto': 'Walk up to a glowing blue Waystone pillar in the wilds and press <kbd>F</kbd> to ignite it for Fast Travel.',
      'quest.s_fish.title': 'Peaceful Angler',
      'quest.s_fish.lore': 'Bubbling ripples along the water edge hold fresh food and hidden gold.',
      'quest.s_fish.s1': 'Complete 2 quick fishing catches at water ripples',
      'quest.s_fish.howto': 'Approach bubbling water ripples along any pond or river bank and press <kbd>F</kbd> to reel in a quick catch.'
    }
  };

  function loadLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'vi' || saved === 'en') currentLang = saved;
    } catch (_) {}
  }

  function t(key, params) {
    const table = DICT[currentLang] || DICT.vi;
    let str = (table[key] !== undefined) ? table[key] : (DICT.vi[key] !== undefined ? DICT.vi[key] : key);
    if (params && typeof str === 'string') {
      for (const [k, v] of Object.entries(params)) {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }
    }
    return str;
  }

  function applyDomTranslations() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (k) el.textContent = t(k);
    });
    const bagBtn = document.getElementById('btn-bag');
    if (bagBtn && bagBtn.firstChild && bagBtn.firstChild.nodeType === 3) {
      bagBtn.firstChild.textContent = (currentLang === 'en' ? '🎒 Bag ' : '🎒 Túi đồ ');
    }
    const wmBtn = document.getElementById('btn-world-map');
    if (wmBtn) wmBtn.textContent = t('hud.world_map');
    const jBtn = document.getElementById('rpg-journal-btn');
    if (jBtn) jBtn.textContent = t('hud.journal');
  }

  function setLang(lang) {
    if (lang !== 'vi' && lang !== 'en') return currentLang;
    if (currentLang === lang) return currentLang;
    currentLang = lang;
    try { localStorage.setItem(STORAGE_KEY, currentLang); } catch (_) {}
    applyDomTranslations();
    listeners.forEach((fn) => { try { fn(currentLang); } catch (_) {} });
    try {
      window.dispatchEvent(new CustomEvent('iso-lang-change', { detail: { lang: currentLang } }));
    } catch (_) {}
    return currentLang;
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.add(fn);
    return () => listeners.delete(fn);
  }

  loadLang();

  const api = {
    getLang: () => currentLang,
    setLang,
    t,
    onChange,
    applyDomTranslations,
    DICT
  };

  window.I18N = api;
  window.t = t;
})();

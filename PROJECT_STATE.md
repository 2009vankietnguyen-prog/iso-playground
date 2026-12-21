# PROJECT STATE — ISO PLAYGROUND (PRODUCTION RELEASE)

Cập nhật: 2026-12-21 • Local Server: `python -m http.server 8799` → `http://127.0.0.1:8799/ISO_playground.html`

## 1. Kiến Trúc Module Hoàn Chỉnh (6 Thế Giới 640×640 • Hi-Bit Action RPG)
- `ISO_playground.html`: Engine Isometric (`TW=32, TH=16`), 6 thế giới **`640×640` tiles (~20,480 × 20,480 world px)** phẳng 100% (`elev = 0`), Hero 16 frame 4 hướng (`sw/se/nw/ne` × 4 bước, khóa đáy chân chống giật), **Smart Action-RPG Camera** (Overworld `1.05×` tự zoom vào gần `+0.12` kèm look-ahead khi chạy `WASD`, House `1.20×`, Boss Hall `1.52×` → Combat `1.28×` trọng số `70% Hero + 30% Boss`), gỡ bỏ hoàn toàn Click-to-Move, lưu tiến độ `localStorage`.
- `prep_assets.py` & `asset_loader.js`:
  - 6 Tòa Trung Tâm Thị Trấn (`center_<biome>.png`), 6 Waystone theo biome (`waystone_<biome>.png`), **20 mẫu nhà mở rộng** (`12` Pack-1 + `8` Pack-2: `frost_barracks`, `frost_bathhouse`, `desert_pottery`, `desert_caravanserai`, `foundry_depot`, `foundry_refinery`, `neon_arcade`, `neon_drone_garage` — giữ nguyên alpha gốc, không flood-fill).
  - **30 sprite cây/bụi/gốc RGBA sạch** (`18` cây mới + `6` bụi + `6` gốc cây theo biome `stump_<biome>`, 0 viền trắng).
  - **69 icon vật phẩm/di vật ánh xạ 1-1 không trùng** (`items_pack_1..4`, 128×128 căn giữa), 6 Pháo Đài Boss khổng lồ, 12 sprite quái vật (`mob_*`), 9 sprite động vật (`ani_*`), 10 ảnh nội thất nhà (`house_interior_*`), 6 tranh nền khán phòng Boss (`castle_interior_*`).
- `keybinds.js`, `ui_settings.js`, `dev_tools.js`, `fullmap_system.js`:
  - **27 phím tắt tùy chỉnh** chia 3 nhóm trong bảng Setting 3 Tab RPG (`O`), chống trùng phím bằng Auto-Swap, lưu `localStorage` và tự cập nhật nhãn UI động tức thì.
  - **Lăn chuột = Smooth Camera Zoom (`0.032×–2.2×`)** kèm **Multi-tier 60 FPS LOD** (`cam.zoom < 0.42`, vẽ toàn bộ map `640×640` trong `0.29 ms/frame`), phím `0` bật/tắt Zoom Full Map, **Dev Teleport 3 chế độ** (`F4`, `Alt+Click`, `Shift+Click` / `Click Đúp` trên Full Map).
- `meadow_town_layout.js`, `biome_layouts.js`, `buildings_geometry.js`, `landmark_footprints.js`, `occlusion_fade.js`, `world_borders.js`:
  - **Road-First Lock (`roadMask`):** khóa toàn bộ đường vòng cung 360°, 4 đại lộ chính và Đại Lộ Hoàng Gia rộng 5 tile trước khi đổ nền khu dân cư (0 đoạn đường bị đứt, 0 nhà đè đường, đệm ≥3 tile đường & ≥5 tile giữa nhà).
  - **6 Khúc Vào (Spawn Entrance) & Bố Cục Độc Bản:**
    1. `Central Meadow`: Đại Lộ Cổng Làng phía Nam (`2` hàng đèn lồng + Tiệm Bánh & Nhà Thảo Dược) → Quảng Trường Đài Phun Nước (`center_meadow`) → 4 phân khu rộng thoáng → Pháo Đài Boss Bắc (`meadow_hub` 2.5×).
    2. `Emerald Woods`: Bến Đò gỗ ven sông Ngọc & Cầu Gỗ Cổ phát sáng đom đóm → Trảng Thị Trấn (`center_woods`, Nhà Kiểm Lâm, Nhà Giả Kim Nấm) → 3 Đền Cổ Thụ → Đại Thụ Boss Bắc (`world_tree`).
    3. `Neon Metropolis`: Sân Đáp Tàu Bay Hologram bát giác viền neon cyan → Đại Lộ Chợ Đêm (Quán Ramen, Phòng Khám Cyber) & ô bàn cờ vuông vức → Pháo Đài Boss Đông Bắc (`cyber_castle`).
    4. `Sunken Pyramid`: Hồ Ốc Đảo xanh biếc + cầu gỗ + hàng dừa & dãy Lều Du Mục thẳng lối → Đại lộ sa thạch + 4 Trụ Gương Obelisk quanh `center_desert` → Đại Kim Tự Tháp Boss Tây Bắc (`sunken_pyramid`).
    5. `Frost Citadel`: Trạm Dừng Chân Bắc Cực (Quán Trọ Gỗ Tuyết, Xưởng Pha Lê Băng, 2 Igloo) → Cầu Đá Băng Hoàng Gia bắc qua khe băng → `center_frost` + 2 Sân Trượt Băng Đông/Tây → Hoàng Thành Băng Boss Bắc (`frost_citadel`).
    6. `Iron Foundry`: Nhà Ga Xe Goòng Nam → Cầu Thép Đinh Tán vượt rãnh dung nham → 3 phân xưởng song song quanh `center_foundry` → Đại Pháo Đài Lò Cao Boss Đông Bắc (`iron_foundry`).
  - **Hitbox Isometric 2:1 chuẩn `P_bottom`:** `computeBuildingDrawPos` khóa tuyệt đối mũi đáy `(baseBottomU, baseBottomV)` vào `P_bottom = iso(bx + isoW, by + isoH)`, `(isoW + isoH) × 16 ≈ drawW × 0.88–0.94`, Y-Sort & Occlusion chặt theo `isHeroBehindBuilding`, 2 ô cửa `DOOR` luôn `walkable = true`.
  - **Tối ưu hiệu năng 60 FPS:** Rừng bước so le `5–6` tile kèm tán `1.3×` (`Central Meadow` giảm từ `6,128 → 2,063` prop), culling `±2` chunk, tái sử dụng `renderList`, `BAKE_BUDGET_PER_FRAME = 1`, pre-bake 4 `GLOW_SPRITES` `64×64` (0 `ctx.filter`/`createRadialGradient`/`shadowBlur` mỗi frame), hạt thời tiết `<= 60`.
  - **4 Waystone cố định mỗi map** (`Cổng/Sân vào` mở sẵn, `Tây`, `Đông`, `Cổng Pháo Đài Boss`) trên sân đá tròn + 2 trụ đèn, hiện tên rõ trên Full Map & Minimap.
- `castle_interiors.js`, `house_interiors_data.js`, `interiors.js`, `boss_system.js`:
  - Nhà dân: Hero (`1.56×`, ~`60.8px`) đồng đều **`1.02×` NPC** (`1.35×`, ~`59.4px`), tốc độ đi bộ `0.72×`, zoom `1.20×`.
  - Khán Phòng Boss: Hero (`1.30×`, gấp `2.5×` cũ), Boss (`115px`, ~`2.26×` Hero), telegraph rõ nét, camera `1.52×` hành lang → `1.28×` đấu trường (`70% Hero + 30% Boss`).
- `hotbar_system.js` (`window.HOTBAR_SYSTEM`) & `held_item_action.js` (`window.HELD_ITEM_ACTION`):
  - **Thanh Hotbar 8 ô thống nhất (`1`–`8`)** tích hợp thẳng trên Dock đáy (đổi bằng phím `1–8`, lăn chuột `wheel`, hoặc click), ô đang chọn nổi `-4px` viền `#ffd166` + mũi tên đỉnh + **Held Item Banner** phía trên Dock, Auto-Equip thông minh, lưu `localStorage`.
  - **Held-Item Visuals & Smart Left-Click:** vẽ trực tiếp sprite món đồ đang cầm trên tay Hero (4 hướng, nhún theo bước chân, xoay theo chuột, con trỏ ngắm), Chuột Trái chém combo 3 nhịp / bổ chặt cây / đào quặng / ăn uống hồi máu (cooldown `0.4s`) theo đúng hướng trỏ chuột.
- `inventory_relics_ui.js` & `inventory_relics_ui.css` (`window.INVENTORY_RELICS_UI`):
  - Hàng `HOTBAR (1–8)` ngay dưới lưới `4×4 BAG`, **Kéo-Thả (Drag & Drop)** có icon bóng mờ giữa Bag ↔ Hotbar ↔ 3 ô Equipped Relics, **`Shift + Click`** chuyển nhanh 1 phím, **`Click Phải`** ăn/trang bị ngay, nút **`Sắp xếp gọn (Sort)`**, đồng bộ chỉ số **`ATK`** thực tế và dòng `Đang cầm:` dưới chân dung Hero.

## 2. Kết Quả Kiểm Định QA (`qa_autotest.js` — 2026-12-21)
- **6/6 Biomes (`MEADOW`, `WOODS`, `PYRAMID`, `FROST`, `FOUNDRY`, `CYBER`)**: **PASS 100%** (0 nhà đè đường, 0 đoạn đường bị đứt, 0 chồng hitbox, 0 sprite lỗi, 100% cửa 2 ô walkable & thông đường từ 6 Khúc Vào mới).
- **Hiệu năng `Central Meadow`**: Đứng yên `1.96 ms/frame` (**60 FPS**), chạy nhanh rìa rừng `9.35 ms/frame` (**60 FPS**), ban đêm rìa rừng `1.44 ms/frame` (**60 FPS**).
- **F3 Hitbox `P_bottom` / Hotbar 8 ô / Inventory Drag-Drop & Sort / Held-Item Left-Click / Smart Camera / Save-Load F5**: **PASS 100%** (0 lỗi console).

## 3. Phím Tắt Chuẩn (0 xung đột)
- `WASD` / Mũi tên: Di chuyển (`Shift` chạy nhanh) • `Space`: Lướt né Dodge Roll (`0.35s` i-frames)
- `1–8` / Lăn chuột (`Wheel`): Đổi ô Hotbar đang cầm trên tay • `Chuột Trái`: Chém / Chặt / Đào / Ăn theo hướng con trỏ
- `F`: Tương tác (NPC / Khôi phục / Vào-ra Lâu đài & Nhà / Nội thất / Thắp Waystone / Rương)
- `Q`: Kỹ năng Biome • `E`: Túi đồ, Hotbar & Relics • `L`: Nhật Ký Nhiệm Vụ • `J`: Sổ Tay Thế Giới • `Tab`: Full Map Pro • `M`: World Hub
- `H`: Ẩn/Hiện UI • `O`: Cài đặt (`vi/en`, Auto-Zoom Camera, âm thanh, FPS) • `F3`: Debug Hitbox/Door • `Esc`: Đóng modal.

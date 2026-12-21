# PROMPT GHÉP BỘ ẢNH `assets/` VÀO ISO PLAYGROUND (DÙNG CHO ANTIGRAVITY)

Mục tiêu: Đưa bộ ảnh pixel art vừa tạo trong `assets_raw/` vào dự án **ISO PLAYGROUND** mà KHÔNG bị treo `preparing tool call` (tách thành module nhỏ gọn, không ghi 1 file khổng lồ duy nhất trong 1 tool call).

---

## BƯỚC 1: XỬ LÝ ẢNH BẰNG `prep_assets.py`
1. Kiểm tra thư mục `assets_raw/` có đủ 8 ảnh (giữ nguyên tên mã gốc hoặc đã đổi tên chuẩn):
   - `cyber_castle` (`c020ecb9`), `frost_citadel` (`4fb721ab`), `sunken_pyramid` (`18e75282`), `iron_foundry` (`5a36af81`), `world_tree` (`c426af25`), `meadow_hub` (`7e03c955`), `hero_sheet` (`13733f16`), `tiles_sheet` (`b26dd7a5`).
2. Cài `pillow` nếu máy chưa có (`pip install pillow`) rồi chạy `python prep_assets.py`.
3. Đọc `assets/manifest.json` để lấy chính xác kích thước `w × h` của từng tile, landmark và kích thước `frameWidth × frameHeight` của `assets/characters/hero_walk_sheet.png`.
4. Dừng lại báo ngắn gọn kết quả (đủ file nào, thiếu file nào) trước khi qua Bước 2.

---

## BƯỚC 2: TÁCH CẤU TRÚC & TẠO `asset_loader.js`
Đừng sửa nhồi hết vào 1 file HTML dài. Hãy tổ chức thư mục gọn:
- `index.html` (khung canvas, HUD, overlay, nhúng script thường)
- `asset_loader.js` (preload toàn bộ ảnh từ `assets/manifest.json`, lưu cache `window.GAME_ASSETS`, có cờ `ready` và fallback về sprite vẽ bằng code nếu thiếu/lỗi ảnh)
- Phần code map/sprites/logic (tách từ `iso_playground_v4.html` hiện có hoặc chuyển dần sang Phaser 3 nếu dự án đã cài Phaser)

Yêu cầu kỹ thuật khi ghép ảnh:
1. **Khóa nét pixel:** bật `ctx.imageSmoothingEnabled = false` (hoặc `pixelArt: true` trong Phaser).
2. **Tỉ lệ hiển thị khớp lưới Isometric hiện tại (`TW=32, TH=16`, hoặc scale toàn cảnh lên `TW=64, TH=32`):**
   - **6 ô đất dày (`assets/tiles/tile_*.png`):** Các ảnh khối đất có phần vách đá dày bên dưới mặt thoi. Khi vẽ lên ô lưới `(wx, wy)`, phải canh tâm **mặt thoi phía trên** của ảnh khớp đúng tâm diamond lưới, không canh theo đáy ảnh (nếu muốn làm mượt hàng loạt mà không bị hở khe vách đá, ưu tiên ghép mặt thoi đúng tỉ lệ `2:1` và vẽ theo thứ tự back-to-front `gx + gy`). Nếu thấy vách đá dày lấn lên ô phía sau hoặc viền răng cưa, cắt lại phần đỉnh thoi trong `tile_*.png` (crop đúng tỉ lệ `2:1`) cho phần mặt sàn lặp lại và giữ khối dày cho viền bờ đảo.
   - **6 đại công trình (`assets/buildings/*.png`):** Vẽ scale vừa vặn (tầm `6–9` ô ngang ở mức zoom chơi, ~`210–300px` trong tọa độ world `TW=32` hoặc `360–460px` nếu dùng `TW=64`). Đặt anchor/origin ở **chính giữa cạnh đáy phần chân công trình** (`ox = drawW / 2`, `oy = drawH - footOffset`). Mở rộng biên chunk/frustum culling tối thiểu `±2 chunks` và padding `±200px` để công trình cao không bao giờ biến mất ở mép màn hình.
   - **Hero walk cycle (`assets/characters/hero_walk_sheet.png`):** Cắt ngang đúng `4` frame theo `frameWidth × frameHeight` từ `manifest.json`. Vẽ canh giữa ngang và sát đáy (`origin = (0.5, 1.0)`), chiều cao hiển thị khoảng `1.1–1.4` chiều cao tile (`~36–46px` với `TW=32` hoặc `~64–78px` với `TW=64`). Ảnh gốc nhân vật đang quay sang phải-dưới (southeast) nên lật ngang (`scale(-1, 1)` / `flipX`) khi đi sang trái. Chạy animation `~8–10 FPS` khi đang di chuyển và giữ frame đứng khi idle.
3. **Bóng đổ tiếp đất:** Vẽ thêm elip tối bán trong suốt ngay dưới chân hero và chân các đại công trình để nhân vật không có cảm giác bị "trôi nổi".
4. **Giữ nguyên lối chơi & phím:** `WASD`/mũi tên đi, `Shift` chạy nhanh, Click-to-move A*, `E` mở/đóng Kho đồ, `F` tương tác NPC/chặt cây, `M` về World Map.

---

## BƯỚC 3: KIỂM TRA & CẬP NHẬT `PROJECT_STATE.md`
1. Khởi chạy bằng Local Server (Live Server hoặc `python -m http.server 8000` — KHÔNG mở bằng `file://` vì trình duyệt chặn load PNG nội bộ).
2. Kiểm tra trên Console (F12) không còn lỗi CORS hay 404 thiếu ảnh.
3. Test 3 điểm:
   - Đi vòng ra trước và sau mỗi đại công trình xem xếp lớp che khuất (depth/Y-sort) có đúng không.
   - Chạy hero bằng `WASD` sang trái/phải xem 4 frame chân có bị giật lên xuống hay không.
   - Quay về World Map rồi vào lại biome khác xem ảnh giữ sắc nét và tốc độ ổn định.
4. Cập nhật lại file `PROJECT_STATE.md` (tối đa ~80 dòng) liệt kê các file mới, kích thước tile/sprite đang dùng, và những asset còn thiếu cần vẽ tiếp (nhà phụ, cây chặt được, NPC, gốc cây).

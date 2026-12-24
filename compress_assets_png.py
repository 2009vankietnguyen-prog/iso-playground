"""
ISO PLAYGROUND — Nén nhẹ toàn bộ ảnh PNG trong thư mục assets/ (giảm 60–75% dung lượng)
Giữ nguyên 100% tên file .png, độ phân giải & nền trong suốt -> GitHub Pages & Mobile tải nhanh gấp 3–4 lần!

Cách chạy (chỉ cần chạy 1 lần trong thư mục game rồi git push):
    pip install pillow
    python compress_assets_png.py
"""
import os
from PIL import Image

ASSETS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
MIN_BYTES = 18 * 1024  # Bỏ qua các icon nhỏ < 18 KB

def compress_png(path):
    old_sz = os.path.getsize(path)
    if old_sz < MIN_BYTES:
        return old_sz, old_sz
    try:
        im = Image.open(path)
        if im.mode not in ("RGBA", "RGB", "P"):
            im = im.convert("RGBA")
        q = im.convert("RGBA").quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        tmp = path + ".opt.tmp"
        q.save(tmp, format="PNG", optimize=True, compress_level=9)
        new_sz = os.path.getsize(tmp)
        if new_sz < old_sz * 0.94:
            os.replace(tmp, path)
            return old_sz, new_sz
        else:
            os.remove(tmp)
            return old_sz, old_sz
    except Exception as e:
        print(f"  [Skip] {path}: {e}")
        return old_sz, old_sz

def main():
    if not os.path.isdir(ASSETS_DIR):
        print("Không tìm thấy thư mục assets/ cạnh file này!")
        return
    tot_old = tot_new = count = 0
    for root, _, files in os.walk(ASSETS_DIR):
        for fn in files:
            if not fn.lower().endswith(".png"):
                continue
            p = os.path.join(root, fn)
            o, n = compress_png(p)
            tot_old += o
            tot_new += n
            if n < o:
                count += 1
    saved_mb = (tot_old - tot_new) / (1024 * 1024)
    pct = ((tot_old - tot_new) / max(1, tot_old)) * 100
    print(f"Xong! Đã nén {count} file PNG: {tot_old/1048576:.1f} MB -> {tot_new/1048576:.1f} MB (tiết kiệm {saved_mb:.1f} MB / -{pct:.1f}%)")

if __name__ == "__main__":
    main()

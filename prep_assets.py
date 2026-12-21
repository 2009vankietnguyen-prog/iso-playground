"""
prep_assets.py — Cat nen, tach frame va resize bo anh ISO PLAYGROUND
Chay:  pip install pillow
       python prep_assets.py
"""
import json
import os
from collections import deque
from pathlib import Path
from PIL import Image

RAW_DIR = Path("assets_raw")
OUT_DIR = Path("assets")

# Cau hinh kich thuoc xuat (pixel). Chinh neu muon lon/nho hon.
TILE_TARGET_WIDTH = 128      # 128px cho map hi-bit; doi 64 neu muon gon hon
LANDMARK_MAX_SIZE = 1024     # Canh dai nhat cua 6 dai cong trinh
HERO_FRAME_HEIGHT = 96       # Chieu cao moi frame di bo cua hero
WHITE_TOLERANCE = 232        # Nguong coi la nen trang/xam rat nhat (0-255)

# Mapping ten goc tu chat -> ten chuan trong game
NAME_MAP = {
    "cyber_castle":   ["cyber_castle", "c020ecb9"],
    "frost_citadel":  ["frost_citadel", "4fb721ab"],
    "sunken_pyramid": ["sunken_pyramid", "18e75282"],
    "iron_foundry":   ["iron_foundry", "5a36af81"],
    "world_tree":     ["world_tree", "c426af25"],
    "meadow_hub":     ["meadow_hub", "7e03c955"],
    "hero_sheet":     ["hero_sheet", "13733f16"],
    "tiles_sheet":    ["tiles_sheet", "b26dd7a5"],
}

TILE_NAMES = [
    ["meadow", "cyber", "woods"],
    ["sand",   "frost", "foundry"],
]

EXTS = [".png", ".jpg", ".jpeg", ".webp"]


def find_raw(key: str):
    for stem in NAME_MAP[key]:
        for ext in EXTS:
            p = RAW_DIR / f"{stem}{ext}"
            if p.exists():
                return p
    return None


def is_bg_pixel(r, g, b, a, bg_rgb, tol=22):
    if a < 20:
        return True
    # Coi la nen neu gan mau goc mep anh HOAC gan trang thuan
    near_corner = abs(r - bg_rgb[0]) <= tol and abs(g - bg_rgb[1]) <= tol and abs(b - bg_rgb[2]) <= tol
    near_white = r >= WHITE_TOLERANCE and g >= WHITE_TOLERANCE and b >= WHITE_TOLERANCE and max(r, g, b) - min(r, g, b) <= 18
    return near_corner or near_white


def remove_outer_bg(img: Image.Image) -> Image.Image:
    """Flood-fill tu tat ca cac mep ngoai de giu nguyen mau trang BEN TRONG vat the (tuyet, mat, tuong)."""
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()

    # Neu da co alpha trong suot o 4 goc thi chi giu nguyen alpha va lam sach pixel mo
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    if sum(1 for c in corners if c[3] < 20) >= 3:
        return img

    # Lay mau nen tu goc tren-trai
    bg_rgb = corners[0][:3]
    visited = bytearray(w * h)
    q = deque()

    def try_push(x, y):
        idx = y * w + x
        if visited[idx]:
            return
        r, g, b, a = px[x, y]
        if is_bg_pixel(r, g, b, a, bg_rgb):
            visited[idx] = 1
            q.append((x, y))

    for x in range(w):
        try_push(x, 0)
        try_push(x, h - 1)
    for y in range(h):
        try_push(0, y)
        try_push(w - 1, y)

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        if x > 0:     try_push(x - 1, y)
        if x < w - 1: try_push(x + 1, y)
        if y > 0:     try_push(x, y - 1)
        if y < h - 1: try_push(x, y + 1)

    return img


def strip_gemini_watermark(img: Image.Image) -> Image.Image:
    """
    Xoa sach dau sao watermark Gemini (✦) o goc duoi-phai anh RGBA:
    Tim cac vung lien thong (connected components) cua pixel co alpha > 8 nam tron
    trong goc duoi-phai (x >= 80% W, y >= 80% H) co dien tich < 2.5% dien tich anh -> xoa alpha = 0.
    """
    img = img.convert("RGBA")
    w, h = img.size
    if w < 16 or h < 16:
        return img
    px = img.load()
    x_min = int(w * 0.80)
    y_min = int(h * 0.80)
    max_area = max(4, int(w * h * 0.025))
    rw = w - x_min
    rh = h - y_min
    visited = bytearray(rw * rh)

    for sy in range(y_min, h):
        for sx in range(x_min, w):
            if px[sx, sy][3] <= 8:
                continue
            ridx = (sy - y_min) * rw + (sx - x_min)
            if visited[ridx]:
                continue
            # BFS inside the bottom-right 20%x20% ROI; track if component touches ROI inner edges (x_min or y_min)
            comp = []
            touches_inner = False
            q = deque([(sx, sy)])
            visited[ridx] = 1
            while q:
                cx, cy = q.popleft()
                comp.append((cx, cy))
                if cx == x_min or cy == y_min:
                    touches_inner = True
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if x_min <= nx < w and y_min <= ny < h:
                        nidx = (ny - y_min) * rw + (nx - x_min)
                        if not visited[nidx] and px[nx, ny][3] > 8:
                            visited[nidx] = 1
                            q.append((nx, ny))
            # Isolated small component strictly inside bottom-right corner -> Gemini watermark!
            if not touches_inner and len(comp) < max_area:
                for cx, cy in comp:
                    px[cx, cy] = (0, 0, 0, 0)
    return img


def strip_corner_watermark(img: Image.Image) -> Image.Image:
    """Wrapper giu tuong thich nguoc, goi thang strip_gemini_watermark."""
    return strip_gemini_watermark(img)


def trim_alpha(img: Image.Image, pad: int = 2) -> Image.Image:
    mask = img.getchannel("A").point(lambda a: 255 if a > 20 else 0)
    bbox = mask.getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(img.width, x1 + pad)
    y1 = min(img.height, y1 + pad)
    return img.crop((x0, y0, x1, y1))


def resize_max(img: Image.Image, max_dim: int) -> Image.Image:
    w, h = img.size
    if max(w, h) <= max_dim:
        return img
    scale = max_dim / max(w, h)
    return img.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.Resampling.LANCZOS)


def resize_width(img: Image.Image, target_w: int) -> Image.Image:
    w, h = img.size
    scale = target_w / w
    return img.resize((target_w, max(1, round(h * scale))), Image.Resampling.LANCZOS)


def resize_height(img: Image.Image, target_h: int) -> Image.Image:
    w, h = img.size
    scale = target_h / h
    return img.resize((max(1, round(w * scale)), target_h), Image.Resampling.LANCZOS)


def split_hero_frames(img: Image.Image):
    """Tach 4 frame nhan vat theo khoang trong ngang thay vi chia deu W/4."""
    w, h = img.size
    alpha = img.split()[3]
    apx = alpha.load()

    col_has_px = [any(apx[x, y] > 20 for y in range(h)) for x in range(w)]
    segments = []
    start = None
    for x, has_px in enumerate(col_has_px):
        if has_px and start is None:
            start = x
        elif not has_px and start is not None:
            if x - start >= 12:
                segments.append((start, x))
            start = None
    if start is not None and w - start >= 12:
        segments.append((start, w))

    # Fallback neu 4 frame qua sat nhau
    if len(segments) != 4:
        step = w // 4
        segments = [(i * step, (i + 1) * step if i < 3 else w) for i in range(4)]

    frames = []
    for x0, x1 in segments:
        f = trim_alpha(img.crop((x0, 0, x1, h)), pad=2)
        frames.append(resize_height(f, HERO_FRAME_HEIGHT))
    return frames


def main():
    if not RAW_DIR.exists():
        print(f"Chua co thu muc '{RAW_DIR}/'. Hay tao thu muc nay va tha 8 anh da tai vao trong.")
        return

    (OUT_DIR / "buildings").mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "characters").mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "tiles").mkdir(parents=True, exist_ok=True)

    manifest_path = OUT_DIR / "manifest.json"
    if manifest_path.exists():
        try:
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        except Exception:
            manifest = {}
    else:
        manifest = {}
    manifest.setdefault("buildings", {})
    manifest.setdefault("tiles", {})
    manifest.setdefault("characters", {})

    # 1) 6 dai cong trinh (nen trong suot RGBA -> giu nguyen alpha goc, KHONG flood-fill, crop sat alpha > 10)
    for key in ["cyber_castle", "frost_citadel", "sunken_pyramid", "iron_foundry", "world_tree", "meadow_hub"]:
        src = find_raw(key)
        if not src:
            print(f"[SKIP] Khong tim thay anh cho {key}")
            continue
        raw_lm = strip_gemini_watermark(Image.open(src).convert("RGBA"))
        # Crop sat cac pixel co alpha > 10 (giu nguyen kenh alpha goc, khong an vien sang)
        bbox = raw_lm.getchannel("A").point(lambda a: 255 if a > 10 else 0).getbbox()
        if bbox:
            x0, y0, x1, y1 = bbox
            raw_lm = raw_lm.crop((max(0, x0 - 2), max(0, y0 - 2), min(raw_lm.width, x1 + 2), min(raw_lm.height, y1 + 2)))
        im = resize_max(raw_lm, LANDMARK_MAX_SIZE)
        out_path = OUT_DIR / "buildings" / f"{key}.png"
        im.save(out_path)
        prev = manifest["buildings"].get(key, {})
        entry = {"file": out_path.as_posix(), "w": im.width, "h": im.height}
        if "anchorX" in prev:
            entry["anchorX"] = prev["anchorX"]
        if "anchorY" in prev:
            entry["anchorY"] = prev["anchorY"]
        manifest["buildings"][key] = entry
        print(f"[OK] {out_path} ({im.width}x{im.height}) [alpha-preserved]")

    # 2) Hero walk cycle 4 frame (can bang duong chan sat day)
    hero_src = find_raw("hero_sheet")
    if hero_src:
        hero_clean = remove_outer_bg(Image.open(hero_src))
        frames = split_hero_frames(hero_clean)
        cell_w = max(f.width for f in frames) + 8
        cell_h = max(f.height for f in frames) + 6

        sheet = Image.new("RGBA", (cell_w * len(frames), cell_h), (0, 0, 0, 0))
        for i, f in enumerate(frames):
            cell = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
            ox = (cell_w - f.width) // 2
            oy = cell_h - f.height - 2  # can sat day de chan ko giat
            cell.paste(f, (ox, oy), f)
            cell.save(OUT_DIR / "characters" / f"hero_walk_{i}.png")
            sheet.paste(cell, (i * cell_w, 0), cell)

        sheet_path = OUT_DIR / "characters" / "hero_walk_sheet.png"
        sheet.save(sheet_path)
        manifest["characters"]["hero_walk"] = {
            "sheet": sheet_path.as_posix(),
            "frames": len(frames),
            "frameWidth": cell_w,
            "frameHeight": cell_h,
        }
        print(f"[OK] {sheet_path} ({len(frames)} frames x {cell_w}x{cell_h})")
    else:
        print("[SKIP] Khong tim thay hero_sheet / 13733f16")

    # 3) Tach 6 o dat tu tam 3x2
    tile_src = find_raw("tiles_sheet")
    if tile_src:
        raw_tiles = Image.open(tile_src).convert("RGBA")
        tw, th = raw_tiles.size
        cw, ch = tw // 3, th // 2
        for r in range(2):
            for c in range(3):
                name = TILE_NAMES[r][c]
                crop = raw_tiles.crop((c * cw, r * ch, (c + 1) * cw if c < 2 else tw, (r + 1) * ch if r < 1 else th))
                clean = resize_width(trim_alpha(remove_outer_bg(crop), pad=1), TILE_TARGET_WIDTH)
                out_path = OUT_DIR / "tiles" / f"tile_{name}.png"
                clean.save(out_path)
                manifest["tiles"][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                print(f"[OK] {out_path} ({clean.width}x{clean.height})")
    else:
        print("[SKIP] Khong tim thay tiles_sheet / b26dd7a5")

    # 4) Tach props_forage.png (luoi 2x3: bush_green, bush_berry, bush_flower / crafting_bench, stick_pile, stump_moss)
    forage_src = RAW_DIR / "props_forage.png"
    if forage_src.exists():
        (OUT_DIR / "props").mkdir(parents=True, exist_ok=True)
        manifest.setdefault("forage_props", {})
        raw_f = Image.open(forage_src).convert("RGBA")
        fw, fh = raw_f.size
        cw, ch = fw // 3, fh // 2
        forage_grid = [
            ["bush_green", "bush_berry", "bush_flower"],
            ["crafting_bench", "stick_pile", "stump_moss"],
        ]
        for r in range(2):
            for c in range(3):
                name = forage_grid[r][c]
                crop = raw_f.crop((c * cw, r * ch, (c + 1) * cw if c < 2 else fw, (r + 1) * ch if r < 1 else fh))
                clean = resize_max(trim_alpha(strip_corner_watermark(remove_outer_bg(crop)), pad=2), 192)
                out_path = OUT_DIR / "props" / f"{name}.png"
                clean.save(out_path)
                manifest["forage_props"][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                print(f"[OK] {out_path} ({clean.width}x{clean.height})")

    # 5) Tach items_starter.png (luoi 2x4: stick, wood_axe, stone, stone_axe / wood_log, berries, fiber, iron_axe)
    items_src = RAW_DIR / "items_starter.png"
    if items_src.exists():
        (OUT_DIR / "items").mkdir(parents=True, exist_ok=True)
        manifest.setdefault("items", {})
        raw_it = Image.open(items_src).convert("RGBA")
        iw, ih = raw_it.size
        cw, ch = iw // 4, ih // 2
        items_grid = [
            ["stick", "wood_axe", "stone", "stone_axe"],
            ["wood_log", "berries", "fiber", "iron_axe"],
        ]
        for r in range(2):
            for c in range(4):
                name = items_grid[r][c]
                crop = raw_it.crop((c * cw, r * ch, (c + 1) * cw if c < 3 else iw, (r + 1) * ch if r < 1 else ih))
                clean = resize_max(trim_alpha(strip_corner_watermark(remove_outer_bg(crop)), pad=2), 96)
                out_path = OUT_DIR / "items" / f"{name}.png"
                clean.save(out_path)
                manifest["items"][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                print(f"[OK] {out_path} ({clean.width}x{clean.height})")

    # 6) Tach trees_foundry.png (luoi 2x3: foundry_tree_0/1/2, foundry_bush_0/1, foundry_stump)
    tf_src = RAW_DIR / "trees_foundry.png"
    if tf_src.exists():
        (OUT_DIR / "props").mkdir(parents=True, exist_ok=True)
        manifest.setdefault("props", {})
        raw_tf = Image.open(tf_src).convert("RGBA")
        tfw, tfh = raw_tf.size
        cw, ch = tfw // 3, tfh // 2
        tf_grid = [
            ["foundry_tree_0", "foundry_tree_1", "foundry_tree_2"],
            ["foundry_bush_0", "foundry_bush_1", "foundry_stump"],
        ]
        for r in range(2):
            for c in range(3):
                name = tf_grid[r][c]
                crop = raw_tf.crop((c * cw, r * ch, (c + 1) * cw if c < 2 else tfw, (r + 1) * ch if r < 1 else tfh))
                max_dim = 280 if r == 0 else 192
                clean = resize_max(trim_alpha(strip_corner_watermark(remove_outer_bg(crop)), pad=2), max_dim)
                out_path = OUT_DIR / "props" / f"{name}.png"
                clean.save(out_path)
                manifest["props"][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                print(f"[OK] {out_path} ({clean.width}x{clean.height})")
    else:
        print("[SKIP] Khong tim thay trees_foundry.png")

    # 7) Tach props_legacy_replace.png (luoi 2x4: cactus, frost crystal/bush, neon bush, foundry ore crate, desert rock, woods fern)
    lr_src = RAW_DIR / "props_legacy_replace.png"
    if lr_src.exists():
        (OUT_DIR / "props").mkdir(parents=True, exist_ok=True)
        manifest.setdefault("props", {})
        raw_lr = Image.open(lr_src).convert("RGBA")
        lrw, lrh = raw_lr.size
        cw, ch = lrw // 4, lrh // 2
        lr_grid = [
            ["desert_cactus_tall", "desert_cactus_bush", "frost_crystal_new", "frost_bush"],
            ["neon_bush", "foundry_ore_crate", "desert_rock_new", "woods_bush_fern"],
        ]
        for r in range(2):
            for c in range(4):
                name = lr_grid[r][c]
                crop = raw_lr.crop((c * cw, r * ch, (c + 1) * cw if c < 3 else lrw, (r + 1) * ch if r < 1 else lrh))
                max_dim = 240 if name in ("desert_cactus_tall", "frost_crystal_new") else 192
                clean = resize_max(trim_alpha(strip_corner_watermark(remove_outer_bg(crop)), pad=2), max_dim)
                out_path = OUT_DIR / "props" / f"{name}.png"
                clean.save(out_path)
                manifest["props"][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                print(f"[OK] {out_path} ({clean.width}x{clean.height})")
    else:
        print("[SKIP] Khong tim thay props_legacy_replace.png")

    # 8) Tach bosses_sheet.png (luoi 2x3: 6 con Boss doc ban cua 6 the gioi)
    boss_src = RAW_DIR / "bosses_sheet.png"
    if boss_src.exists():
        (OUT_DIR / "bosses").mkdir(parents=True, exist_ok=True)
        manifest.setdefault("bosses", {})
        raw_b = Image.open(boss_src).convert("RGBA")
        bw, bh = raw_b.size
        cw, ch = bw // 3, bh // 2
        boss_grid = [
            ["boss_meadow", "boss_woods", "boss_neon"],
            ["boss_desert", "boss_frost", "boss_foundry"],
        ]
        for r in range(2):
            for c in range(3):
                name = boss_grid[r][c]
                crop = raw_b.crop((c * cw, r * ch, (c + 1) * cw if c < 2 else bw, (r + 1) * ch if r < 1 else bh))
                clean = resize_max(trim_alpha(strip_corner_watermark(remove_outer_bg(crop)), pad=2), 360)
                out_path = OUT_DIR / "bosses" / f"{name}.png"
                clean.save(out_path)
                manifest["bosses"][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                print(f"[OK] {out_path} ({clean.width}x{clean.height})")
    else:
        print("[SKIP] Khong tim thay bosses_sheet.png")

    # 9) Tach hero_sheet_16.png (luoi 4x4: sw, se, nw, ne x 4 buoc, khoa deu day chan)
    h16_src = RAW_DIR / "hero_sheet_16.png"
    if h16_src.exists():
        (OUT_DIR / "characters").mkdir(parents=True, exist_ok=True)
        raw_h16 = Image.open(h16_src).convert("RGBA")
        hw, hh = raw_h16.size
        cw, ch = hw // 4, hh // 4
        dirs = ["sw", "se", "nw", "ne"]
        trimmed_map = {}
        max_w, max_h = 1, 1
        for r, dname in enumerate(dirs):
            trimmed_map[dname] = []
            for c in range(4):
                crop = raw_h16.crop((c * cw, r * ch, (c + 1) * cw if c < 3 else hw, (r + 1) * ch if r < 3 else hh))
                clean = trim_alpha(strip_corner_watermark(remove_outer_bg(crop)), pad=1)
                clean = resize_max(clean, 128)
                trimmed_map[dname].append(clean)
                max_w = max(max_w, clean.width)
                max_h = max(max_h, clean.height)
        cell_w, cell_h = max_w + 4, max_h + 4
        h16_manifest = {"frameWidth": cell_w, "frameHeight": cell_h, "dirs": {}}
        for dname in dirs:
            h16_manifest["dirs"][dname] = []
            for i, f in enumerate(trimmed_map[dname]):
                cell = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
                ox = (cell_w - f.width) // 2
                oy = cell_h - f.height - 2
                cell.paste(f, (ox, oy), f)
                out_path = OUT_DIR / "characters" / f"hero_{dname}_{i}.png"
                cell.save(out_path)
                h16_manifest["dirs"][dname].append(out_path.as_posix())
        manifest["characters"]["hero_16"] = h16_manifest
        print(f"[OK] hero_16: 16 frames ({cell_w}x{cell_h}) in assets/characters/hero_{{sw,se,nw,ne}}_0..3.png")
    else:
        print("[SKIP] Khong tim thay hero_sheet_16.png")

    # 10) Tach borders_natural.png & borders_extreme.png (moi tam 2x3)
    (OUT_DIR / "borders").mkdir(parents=True, exist_ok=True)
    manifest.setdefault("borders", {})
    border_sheets = [
        ("borders_natural.png", [
            ["border_meadow_1", "border_meadow_2", "border_woods_1"],
            ["border_woods_2", "border_frost_1", "border_frost_2"],
        ]),
        ("borders_extreme.png", [
            ["border_neon_1", "border_neon_2", "border_desert_1"],
            ["border_desert_2", "border_foundry_1", "border_foundry_2"],
        ]),
    ]
    for fname, grid in border_sheets:
        bsrc = RAW_DIR / fname
        if bsrc.exists():
            raw_b = Image.open(bsrc).convert("RGBA")
            bw, bh = raw_b.size
            cw, ch = bw // 3, bh // 2
            for r in range(2):
                for c in range(3):
                    name = grid[r][c]
                    crop = raw_b.crop((c * cw, r * ch, (c + 1) * cw if c < 2 else bw, (r + 1) * ch if r < 1 else bh))
                    clean = resize_max(trim_alpha(strip_corner_watermark(remove_outer_bg(crop)), pad=2), 420)
                    out_path = OUT_DIR / "borders" / f"{name}.png"
                    clean.save(out_path)
                    manifest["borders"][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                    print(f"[OK] {out_path} ({clean.width}x{clean.height})")
        else:
            print(f"[SKIP] Khong tim thay {fname}")

    # 11) Tach interior_castle_props.png (luoi 2x4)
    ip_src = RAW_DIR / "interior_castle_props.png"
    if ip_src.exists():
        (OUT_DIR / "interiors").mkdir(parents=True, exist_ok=True)
        manifest.setdefault("interior_props", {})
        raw_ip = Image.open(ip_src).convert("RGBA")
        iw, ih = raw_ip.size
        cw, ch = iw // 4, ih // 2
        ip_grid = [
            ["int_boss_gate", "int_astrolabe_altar", "int_brazier_pillar", "int_scholar_desk"],
            ["int_bed_chest", "int_world_portal", "int_armory_rack", "int_treasure_chest"],
        ]
        for r in range(2):
            for c in range(4):
                name = ip_grid[r][c]
                crop = raw_ip.crop((c * cw, r * ch, (c + 1) * cw if c < 3 else iw, (r + 1) * ch if r < 1 else ih))
                clean = resize_max(trim_alpha(strip_corner_watermark(remove_outer_bg(crop)), pad=2), 260)
                out_path = OUT_DIR / "interiors" / f"{name}.png"
                clean.save(out_path)
                manifest["interior_props"][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                print(f"[OK] {out_path} ({clean.width}x{clean.height})")
    else:
        print("[SKIP] Khong tim thay interior_castle_props.png")

    # 12) 6 anh nen noi that lau dai (KHONG flood-fill nen trang! Chi copy nguyen ven + che goc 60x60 #16132b)
    (OUT_DIR / "interiors").mkdir(parents=True, exist_ok=True)
    manifest.setdefault("castle_interiors", {})
    for bkey in ["meadow", "woods", "neon", "desert", "frost", "foundry"]:
        csrc = RAW_DIR / f"castle_interior_{bkey}.png"
        if csrc.exists():
            im = Image.open(csrc).convert("RGBA")
            w, h = im.size
            # Mask bottom-right 95x95 Gemini corner watermark with exact dark background #16132b
            patch = Image.new("RGBA", (min(95, w), min(95, h)), (0x16, 0x13, 0x2B, 255))
            im.paste(patch, (max(0, w - 95), max(0, h - 95)))
            out_path = OUT_DIR / "interiors" / f"castle_interior_{bkey}.png"
            im.save(out_path)
            manifest["castle_interiors"][bkey] = {"file": out_path.as_posix(), "w": w, "h": h}
            print(f"[OK] {out_path} ({w}x{h}) [dark-bg intact]")
        else:
            print(f"[SKIP] Khong tim thay castle_interior_{bkey}.png")

    # 12b) 10 anh nen noi that nha doc ban (KHONG flood-fill nen trang! Copy nguyen ven + che goc 80x80 #16132b)
    (OUT_DIR / "interiors").mkdir(parents=True, exist_ok=True)
    manifest.setdefault("house_interiors", {})
    house_keys = [
        "cottage", "barn", "blacksmith", "tavern", "church",
        "guildhall", "woods_cabin", "desert_bazaar", "frost_igloo", "cyber_shop"
    ]
    for hkey in house_keys:
        hsrc = RAW_DIR / f"house_interior_{hkey}.png"
        if hsrc.exists():
            im = Image.open(hsrc).convert("RGBA")
            w, h = im.size
            patch = Image.new("RGBA", (min(150, w), min(150, h)), (0x16, 0x13, 0x2B, 255))
            im.paste(patch, (max(0, w - 150), max(0, h - 150)))
            out_path = OUT_DIR / "interiors" / f"house_interior_{hkey}.png"
            im.save(out_path)
            manifest["house_interiors"][hkey] = {"file": out_path.as_posix(), "w": w, "h": h}
            print(f"[OK] {out_path} ({w}x{h}) [dark-bg intact]")
        else:
            print(f"[SKIP] Khong tim thay house_interior_{hkey}.png")

    # 13) Tach items_pack_1.png & items_pack_2.png (nen trong suot RGBA, luoi 4x4, KHONG flood-fill)
    (OUT_DIR / "items").mkdir(parents=True, exist_ok=True)
    manifest.setdefault("items", {})

    def _split_4_bands(mask_1d, total_len):
        """Tim 3 khoang trong noi bo (alpha <= 10) de chia thanh 4 hang/cot khong cat pham icon."""
        bands = []
        st = None
        for i, empty in enumerate(mask_1d):
            if empty and st is None:
                st = i
            elif not empty and st is not None:
                if i - st >= 2:
                    bands.append((st, i))
                st = None
        if st is not None and total_len - st >= 2:
            bands.append((st, total_len))
        # Bo 2 khoang trong sat mep dau/cuoi
        interior = [b for b in bands if b[0] > 4 and b[1] < total_len - 4]
        if len(interior) == 3:
            cuts = [0] + [(a + b) // 2 for a, b in interior] + [total_len]
            return [(cuts[i], cuts[i + 1]) for i in range(4)]
        step = total_len / 4.0
        return [(round(i * step), round((i + 1) * step)) for i in range(4)]

    def _strip_sheet_corner_watermark(img: Image.Image) -> Image.Image:
        """Xoa dau sao watermark nho co lap o goc duoi-phai toan sheet (khong cham vao icon (3,3))."""
        w, h = img.size
        px = img.load()
        x0 = max(0, w - 165)
        y0 = max(0, h - 180)
        border_hit = (
            any(px[x0, y][3] > 10 for y in range(y0, h))
            or any(px[x, y0][3] > 10 for x in range(x0, w))
        )
        if not border_hit:
            for y in range(y0, h):
                for x in range(x0, w):
                    px[x, y] = (0, 0, 0, 0)
        return img

    def _center_on_square_canvas(crop: Image.Image, canvas_size: int = 128, pad_ratio: float = 0.08) -> Image.Image:
        """Crop sat noi dung co alpha > 10 roi dat can giua vao canvas vuong co dinh (padding ~8%)."""
        alpha = crop.getchannel("A")
        bbox = alpha.point(lambda a: 255 if a > 10 else 0).getbbox()
        if not bbox:
            return Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
        tight = crop.crop(bbox)
        tw, th = tight.size
        inner = max(1, round(canvas_size * (1.0 - 2.0 * pad_ratio)))
        scale = min(inner / tw, inner / th)
        nw = max(1, round(tw * scale))
        nh = max(1, round(th * scale))
        resized = tight.resize((nw, nh), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
        ox = (canvas_size - nw) // 2
        oy = (canvas_size - nh) // 2
        canvas.paste(resized, (ox, oy), resized)
        return canvas

    item_packs = [
        ("items_pack_1.png", [
            ["stick", "wood_axe", "stone", "stone_axe"],
            ["wood_log", "iron_axe", "iron_pickaxe", "iron_sword"],
            ["starlight_dust", "hp_potion", "mana_potion", "bread"],
            ["berries", "hunter_boots", "brass_lantern", "ancient_key"],
        ]),
        ("items_pack_2.png", [
            ["relic_wind_claw", "relic_lightning_stone", "relic_soul_ring", "relic_firefly_lantern"],
            ["relic_hunter_boots", "relic_fire_amulet", "relic_thief_ring", "frost_crystal"],
            ["coal_ore", "iron_ingot", "rope", "gold_pouch"],
            ["astrolabe_shard", "crafting_bench_icon", "anvil_icon", "chest_icon"],
        ]),
    ]
    for fname, grid in item_packs:
        isrc = RAW_DIR / fname
        if isrc.exists():
            raw_it = _strip_sheet_corner_watermark(Image.open(isrc).convert("RGBA"))
            iw, ih = raw_it.size
            alpha_ch = raw_it.getchannel("A")
            apx = alpha_ch.load()
            row_empty = [all(apx[x, y] <= 10 for x in range(iw)) for y in range(ih)]
            col_empty = [all(apx[x, y] <= 10 for y in range(ih)) for x in range(iw)]
            y_ranges = _split_4_bands(row_empty, ih)
            x_ranges = _split_4_bands(col_empty, iw)
            for r in range(4):
                y0, y1 = y_ranges[r]
                for c in range(4):
                    x0, x1 = x_ranges[c]
                    name = grid[r][c]
                    crop = raw_it.crop((x0, y0, x1, y1))
                    clean = _center_on_square_canvas(crop, canvas_size=128, pad_ratio=0.08)
                    out_path = OUT_DIR / "items" / f"{name}.png"
                    clean.save(out_path)
                    manifest["items"][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                    print(f"[OK] {out_path} ({clean.width}x{clean.height}) [alpha-preserved]")
        else:
            print(f"[SKIP] Khong tim thay {fname}")

    # 14) Tach monsters_sheet.png (3x4, 12 quai vat RGBA) & animals_sheet.png (3x3, 9 dong vat RGBA)
    #     KHONG flood-fill, giu alpha goc, crop sat alpha > 10, can giua day chan!
    def _split_n_bands(mask_1d, total_len, n_parts):
        bands = []
        st = None
        for i, empty in enumerate(mask_1d):
            if empty and st is None:
                st = i
            elif not empty and st is not None:
                if i - st >= 2:
                    bands.append((st, i))
                st = None
        if st is not None and total_len - st >= 2:
            bands.append((st, total_len))
        interior = [b for b in bands if b[0] > 4 and b[1] < total_len - 4]
        if len(interior) == n_parts - 1:
            cuts = [0] + [(a + b) // 2 for a, b in interior] + [total_len]
            return [(cuts[i], cuts[i + 1]) for i in range(n_parts)]
        step = total_len / float(n_parts)
        return [(round(i * step), round((i + 1) * step)) for i in range(n_parts)]

    def _bottom_center_square(crop: Image.Image, canvas_size: int = 128, pad_ratio: float = 0.06) -> Image.Image:
        alpha = crop.getchannel("A")
        bbox = alpha.point(lambda a: 255 if a > 10 else 0).getbbox()
        if not bbox:
            return Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
        tight = crop.crop(bbox)
        tw, th = tight.size
        inner = max(1, round(canvas_size * (1.0 - 2.0 * pad_ratio)))
        scale = min(inner / tw, inner / th)
        nw = max(1, round(tw * scale))
        nh = max(1, round(th * scale))
        resized = tight.resize((nw, nh), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
        ox = (canvas_size - nw) // 2
        oy = canvas_size - nh - max(2, round(canvas_size * pad_ratio * 0.5))
        canvas.paste(resized, (ox, oy), resized)
        return canvas

    creature_sheets = [
        ("monsters_sheet.png", "monsters", 3, 4, 128, [
            ["mob_meadow_slime", "mob_meadow_goblin", "mob_woods_wolf", "mob_woods_mushroom"],
            ["mob_neon_drone", "mob_neon_trooper", "mob_desert_scorpion", "mob_desert_mummy"],
            ["mob_frost_wolf", "mob_frost_wisp", "mob_foundry_beetle", "mob_foundry_lava_imp"],
        ]),
        ("animals_sheet.png", "animals", 3, 3, 96, [
            ["ani_chicken", "ani_rabbit", "ani_sheep"],
            ["ani_butterfly", "ani_songbird", "ani_koi_fish"],
            ["ani_snow_fox", "ani_fennec_fox", "ani_forest_owl"],
        ]),
    ]
    for fname, folder, rows, cols, csize, grid in creature_sheets:
        csrc = RAW_DIR / fname
        if csrc.exists():
            (OUT_DIR / folder).mkdir(parents=True, exist_ok=True)
            manifest.setdefault(folder, {})
            raw_c = strip_gemini_watermark(Image.open(csrc).convert("RGBA"))
            cw, ch = raw_c.size
            apx = raw_c.getchannel("A").load()
            row_empty = [all(apx[x, y] <= 10 for x in range(cw)) for y in range(ch)]
            col_empty = [all(apx[x, y] <= 10 for y in range(ch)) for x in range(cw)]
            y_ranges = _split_n_bands(row_empty, ch, rows)
            x_ranges = _split_n_bands(col_empty, cw, cols)
            for r in range(rows):
                y0, y1 = y_ranges[r]
                for c in range(cols):
                    x0, x1 = x_ranges[c]
                    name = grid[r][c]
                    crop = raw_c.crop((x0, y0, x1, y1))
                    clean = _bottom_center_square(crop, canvas_size=csize, pad_ratio=0.06)
                    out_path = OUT_DIR / folder / f"{name}.png"
                    clean.save(out_path)
                    manifest[folder][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                    print(f"[OK] {out_path} ({clean.width}x{clean.height}) [alpha-preserved, bottom-centered]")
        else:
            print(f"[SKIP] Khong tim thay {fname}")

    manifest_path = OUT_DIR / "manifest.json"
    # 15) 6 model trung tam thi tran cu hau to " (2)" -> center_<biome>.png (giu alpha neu co, chi flood-fill neu nen trang)
    center_map = [
        ("center_meadow",  ["meadow_hub (2).png", "meadow_hub.png"]),
        ("center_woods",   ["world_tree (2).png", "world_tree.png"]),
        ("center_neon",    ["cyber_castle (2).png", "cyber_castle.png"]),
        ("center_desert",  ["sunken_pyramid (2).png", "sunken_pyramid.png"]),
        ("center_frost",   ["frost_citadel (2).png", "frost_citadel.png"]),
        ("center_foundry", ["iron_foundry (2).png", "iron_foundry.png"]),
    ]
    for ckey, candidates in center_map:
        csrc = None
        for cand in candidates:
            p = RAW_DIR / cand
            if p.exists():
                csrc = p
                break
        if not csrc:
            print(f"[SKIP] Khong tim thay anh cho {ckey}")
            continue
        raw_c = strip_gemini_watermark(Image.open(csrc).convert("RGBA"))
        w, h = raw_c.size
        px = raw_c.load()
        corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
        has_alpha = sum(1 for c in corners if c[3] < 20) >= 3
        if not has_alpha:
            raw_c = remove_outer_bg(raw_c)
        bbox = raw_c.getchannel("A").point(lambda a: 255 if a > 10 else 0).getbbox()
        if bbox:
            x0, y0, x1, y1 = bbox
            raw_c = raw_c.crop((max(0, x0 - 2), max(0, y0 - 2), min(raw_c.width, x1 + 2), min(raw_c.height, y1 + 2)))
        im = resize_max(raw_c, 768)
        out_path = OUT_DIR / "buildings" / f"{ckey}.png"
        im.save(out_path)
        prev = manifest["buildings"].get(ckey, {})
        entry = {"file": out_path.as_posix(), "w": im.width, "h": im.height, "anchorX": prev.get("anchorX", 0.50), "anchorY": prev.get("anchorY", 0.89)}
        manifest["buildings"][ckey] = entry
        print(f"[OK] {out_path} ({im.width}x{im.height}) [{'alpha-preserved' if has_alpha else 'bg-removed'} from {csrc.name}]")

    # 16) Cat waystones_6biomes.png (2x3, giu alpha goc, KHONG flood-fill, crop sat, can day)
    ws_src = RAW_DIR / "waystones_6biomes.png"
    if ws_src.exists():
        (OUT_DIR / "waystones").mkdir(parents=True, exist_ok=True)
        manifest.setdefault("waystones", {})
        raw_ws = strip_gemini_watermark(Image.open(ws_src).convert("RGBA"))
        ww, wh = raw_ws.size
        apx = raw_ws.getchannel("A").load()
        row_empty = [all(apx[x, y] <= 10 for x in range(ww)) for y in range(wh)]
        col_empty = [all(apx[x, y] <= 10 for y in range(wh)) for x in range(ww)]
        y_ranges = _split_n_bands(row_empty, wh, 2)
        x_ranges = _split_n_bands(col_empty, ww, 3)
        ws_grid = [
            ["waystone_meadow", "waystone_woods", "waystone_neon"],
            ["waystone_desert", "waystone_frost", "waystone_foundry"],
        ]
        for r in range(2):
            y0, y1 = y_ranges[r]
            for c in range(3):
                x0, x1 = x_ranges[c]
                name = ws_grid[r][c]
                crop = raw_ws.crop((x0, y0, x1, y1))
                clean = _bottom_center_square(crop, canvas_size=220, pad_ratio=0.04)
                out_path = OUT_DIR / "waystones" / f"{name}.png"
                clean.save(out_path)
                manifest["waystones"][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                print(f"[OK] {out_path} ({clean.width}x{clean.height}) [alpha-preserved, bottom-centered]")
    else:
        print("[SKIP] Khong tim thay waystones_6biomes.png")

    # 17b) 4 sheet nha moi pack2 (1x2, giu alpha goc, KHONG flood-fill, crop sat alpha > 8)
    extra_house_sheets = [
        ("houses_extra_meadow.png",  ["meadow_bakery",          "meadow_apothecary"]),
        ("houses_extra_woods.png",   ["woods_ranger_lodge",     "woods_mushroom_alchemist"]),
        ("houses_extra_neon.png",    ["neon_ramen_shop",        "neon_cyber_clinic"]),
        ("houses_extra_desert.png",  ["desert_spice_house",     "desert_observatory"]),
        ("houses_extra_frost.png",   ["frost_arctic_tavern",    "frost_crystal_workshop"]),
        ("houses_extra_foundry.png", ["foundry_boiler_smelter", "foundry_clockwork_armory"]),
        ("houses_pack2_frost.png",   ["frost_barracks",         "frost_bathhouse"]),
        ("houses_pack2_desert.png",  ["desert_pottery",         "desert_caravanserai"]),
        ("houses_pack2_foundry.png", ["foundry_depot",          "foundry_refinery"]),
        ("houses_pack2_neon.png",    ["neon_arcade",            "neon_drone_garage"]),
    ]
    (OUT_DIR / "houses_extra").mkdir(parents=True, exist_ok=True)
    manifest.setdefault("houses_extra", {})
    for fname, names in extra_house_sheets:
        hsrc = RAW_DIR / fname
        if not hsrc.exists():
            print(f"[SKIP] Khong tim thay {fname}")
            continue
        raw_h = strip_gemini_watermark(Image.open(hsrc).convert("RGBA"))
        hw, hh = raw_h.size
        apx = raw_h.getchannel("A").load()
        col_empty = [all(apx[x, y] <= 8 for y in range(hh)) for x in range(hw)]
        x_ranges = _split_n_bands(col_empty, hw, 2)
        for c, name in enumerate(names):
            x0, x1 = x_ranges[c]
            crop = raw_h.crop((x0, 0, x1, hh))
            bbox = crop.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
            if bbox:
                bx0, by0, bx1, by1 = bbox
                crop = crop.crop((max(0, bx0 - 2), max(0, by0 - 2), min(crop.width, bx1 + 2), min(crop.height, by1 + 2)))
            clean = resize_max(crop, 640)
            out_path = OUT_DIR / "houses_extra" / f"{name}.png"
            clean.save(out_path)
            manifest["houses_extra"][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
            print(f"[OK] {out_path} ({clean.width}x{clean.height}) [alpha-preserved, tight-crop]")

    # 18) Cat 3 sheet cay moi (2x3) + bushes_stumps_6biomes.png (3x4) — GIU NGUYEN ALPHA GOC, KHONG flood-fill!
    def _slice_rgba_sheet(fname, grid, out_sub, manifest_key, mode="bottom", canvas_size=320):
        src = RAW_DIR / fname
        if not src.exists():
            print(f"[SKIP] Khong tim thay {fname}")
            return
        (OUT_DIR / out_sub).mkdir(parents=True, exist_ok=True)
        manifest.setdefault(manifest_key, {})
        raw = strip_gemini_watermark(Image.open(src).convert("RGBA"))
        rw, rh = raw.size
        apx = raw.getchannel("A").load()
        rows = len(grid)
        cols = len(grid[0])
        row_empty = [all(apx[x, y] <= 8 for x in range(rw)) for y in range(rh)]
        col_empty = [all(apx[x, y] <= 8 for y in range(rh)) for x in range(rw)]
        y_ranges = _split_n_bands(row_empty, rh, rows)
        x_ranges = _split_n_bands(col_empty, rw, cols)
        for r in range(rows):
            y0, y1 = y_ranges[r]
            for c in range(cols):
                x0, x1 = x_ranges[c]
                name = grid[r][c]
                crop = raw.crop((x0, y0, x1, y1))
                bbox = crop.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
                if bbox:
                    bx0, by0, bx1, by1 = bbox
                    crop = crop.crop((max(0, bx0 - 2), max(0, by0 - 2), min(crop.width, bx1 + 2), min(crop.height, by1 + 2)))
                if mode == "center_square":
                    # Center inside 128x128 square canvas for crisp uniform item icons
                    inner = int(canvas_size * 0.86)
                    scale = min(inner / max(1, crop.width), inner / max(1, crop.height))
                    nw = max(1, int(round(crop.width * scale)))
                    nh = max(1, int(round(crop.height * scale)))
                    rs = crop.resize((nw, nh), Image.Resampling.LANCZOS)
                    clean = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
                    clean.paste(rs, ((canvas_size - nw) // 2, (canvas_size - nh) // 2), rs)
                else:
                    # Bottom-aligned tight crop preserving natural aspect ratio for trees/bushes/stumps
                    clean = resize_max(crop, canvas_size)
                out_path = OUT_DIR / out_sub / f"{name}.png"
                clean.save(out_path)
                manifest[manifest_key][name] = {"file": out_path.as_posix(), "w": clean.width, "h": clean.height}
                print(f"[OK] {out_path} ({clean.width}x{clean.height}) [RGBA-clean, {mode}]")

    _slice_rgba_sheet("trees_meadow_woods.png", [
        ["tree_meadow_oak",   "tree_meadow_birch",    "tree_meadow_blossom"],
        ["tree_woods_mossy",  "tree_woods_mushroom",  "tree_woods_willow"],
    ], "props", "props", mode="bottom", canvas_size=340)

    _slice_rgba_sheet("trees_frost_desert.png", [
        ["tree_frost_pine",   "tree_frost_spruce",    "tree_frost_crystal"],
        ["tree_desert_palm",  "tree_desert_acacia",   "tree_desert_cactus"],
    ], "props", "props", mode="bottom", canvas_size=340)

    _slice_rgba_sheet("trees_foundry_neon.png", [
        ["tree_foundry_ash",  "tree_foundry_cinder",  "tree_foundry_ember"],
        ["tree_neon_bio",     "tree_neon_willow",     "tree_neon_bonsai"],
    ], "props", "props", mode="bottom", canvas_size=340)

    _slice_rgba_sheet("bushes_stumps_6biomes.png", [
        ["bush_meadow",  "bush_woods",   "bush_frost",   "bush_foundry"],
        ["bush_desert",  "bush_neon",    "stump_meadow", "stump_woods"],
        ["stump_neon",   "stump_desert", "stump_frost",  "stump_foundry"],
    ], "props", "props", mode="bottom", canvas_size=192)

    # 19) Cat items_pack_3.png & items_pack_4.png (3x4, can giua khung vuong 128x128, GIU NGUYEN ALPHA)
    _slice_rgba_sheet("items_pack_3.png", [
        ["wood_sword",      "stone_sword",    "crystal_sword", "solar_blade"],
        ["frost_battleaxe", "magma_hammer",   "leather_armor", "iron_armor"],
        ["crystal_shield",  "fishing_rod",    "treasure_map",  "boss_crown"],
    ], "items", "items", mode="center_square", canvas_size=128)

    _slice_rgba_sheet("items_pack_4.png", [
        ["woods_log",      "cyber_plank",    "palm_wood",      "frost_log"],
        ["ash_log",        "koi_fish",       "roasted_fish",   "herbal_soup"],
        ["apple_pie",      "stamina_potion", "shadow_essence", "prismatic_core"],
    ], "items", "items", mode="center_square", canvas_size=128)

    # 19b) Cat training_dummy.png (1x1, giu alpha goc -> assets/training_dummy.png) & skills_pack_1.png (3x4, 128x128 -> assets/skills/)
    td_src = RAW_DIR / "training_dummy.png"
    if td_src.exists():
        raw_td = strip_gemini_watermark(Image.open(td_src).convert("RGBA"))
        bbox = raw_td.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
        if bbox:
            bx0, by0, bx1, by1 = bbox
            raw_td = raw_td.crop((max(0, bx0 - 2), max(0, by0 - 2), min(raw_td.width, bx1 + 2), min(raw_td.height, by1 + 2)))
        clean_td = resize_max(raw_td, 256)
        td_out = OUT_DIR / "training_dummy.png"
        clean_td.save(td_out)
        td_meta = {"file": td_out.as_posix(), "w": clean_td.width, "h": clean_td.height}
        manifest["training_dummy"] = td_meta
        manifest.setdefault("props", {})["training_dummy"] = td_meta
        print(f"[OK] {td_out} ({clean_td.width}x{clean_td.height}) [RGBA-clean, 1x1]")
    else:
        print("[SKIP] Khong tim thay training_dummy.png")

    _slice_rgba_sheet("skills_pack_1.png", [
        ["skill_gale_crescent",     "skill_volt_chain",    "skill_black_hole",  "skill_phantom_omnislash"],
        ["skill_astral_meteor",     "skill_frost_nova",    "skill_magma_fissure","skill_solar_chakram"],
        ["skill_verdant_sanctuary", "skill_cyber_railgun", "skill_icon_slash",  "skill_icon_dash"],
    ], "skills", "skills", mode="center_square", canvas_size=128)

    # 20) Quet sach dau sao watermark Gemini o moi anh PNG RGBA con lai trong assets/ (props, npcs, caves, terrain, ...)
    for sub in ["buildings", "props", "waystones", "houses_extra", "bosses", "borders", "monsters", "animals", "npcs", "caves", "terrain", "tiles"]:
        sub_dir = OUT_DIR / sub
        if not sub_dir.exists():
            continue
        for p in sub_dir.rglob("*.png"):
            try:
                im = Image.open(p).convert("RGBA")
                cleaned = strip_gemini_watermark(im)
                cleaned.save(p)
            except Exception:
                pass

    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nXong! Da tao {manifest_path}")
    print("Luu y: kiem tra tile_foundry.png (co dau sao mo nho o goc duoi-phai) va cac khe kin trong tan cay/canh quat neu muon cham lai bang Piskel.")


if __name__ == "__main__":
    main()

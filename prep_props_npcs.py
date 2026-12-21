"""
prep_props_npcs.py — Cat nen trang (flood-fill tu mep ngoai), tach luoi 3x2 / 2x2
cho 8 sheet moi trong assets_raw/ -> assets/props/ & assets/npcs/, cap nhat assets/manifest.json.
"""
import json
from collections import deque
from pathlib import Path
from PIL import Image

RAW_DIR = Path("assets_raw")
OUT_DIR = Path("assets")
PROPS_DIR = OUT_DIR / "props"
NPCS_DIR = OUT_DIR / "npcs"
TERRAIN_DIR = OUT_DIR / "terrain"
CAVES_DIR = OUT_DIR / "caves"
MANIFEST_PATH = OUT_DIR / "manifest.json"

WHITE_TOLERANCE = 232
BUILDING_MAX = 384
SMALL_MAX = 192

# Measured/tuned normalized isometric base-diamond center anchors for the 6 Mega Landmarks
# (anchorX ~ 0.50, anchorY ~ 0.85-0.92 so the front diamond base locks tightly to the ground tile)
LANDMARK_ANCHORS = {
    "cyber_castle":   (0.50, 0.89),
    "frost_citadel":  (0.50, 0.89),
    "sunken_pyramid": (0.50, 0.86),
    "iron_foundry":   (0.50, 0.87),
    "world_tree":     (0.50, 0.90),
    "meadow_hub":     (0.50, 0.88),
}

# (raw_filename, cols, rows, out_subdir, manifest_section, cells[(name, max_dim)])
SHEETS = [
    ("props_neon.png", 3, 2, PROPS_DIR, "props", [
        ("neon_tower_cyan",  BUILDING_MAX),
        ("neon_tower_pink",  BUILDING_MAX),
        ("neon_arcade",      BUILDING_MAX),
        ("neon_spire_gold",  BUILDING_MAX),
        ("neon_holo_tree",   SMALL_MAX),
        ("neon_kiosk",       SMALL_MAX),
    ]),
    ("props_woods.png", 3, 2, PROPS_DIR, "props", [
        ("woods_cabin_small", BUILDING_MAX),
        ("woods_cabin_large", BUILDING_MAX),
        ("woods_shrine",      BUILDING_MAX),
        ("woods_tree_oak",    SMALL_MAX),
        ("woods_mushroom",    SMALL_MAX),
        ("woods_tree_willow", SMALL_MAX),
    ]),
    ("props_desert.png", 3, 2, PROPS_DIR, "props", [
        ("desert_temple",  BUILDING_MAX),
        ("desert_tent",    BUILDING_MAX),
        ("desert_stall",   BUILDING_MAX),
        ("desert_obelisk", SMALL_MAX),
        ("desert_palm",    SMALL_MAX),
        ("desert_arch",    BUILDING_MAX),
    ]),
    ("props_meadow.png", 3, 2, PROPS_DIR, "props", [
        ("meadow_castle",      BUILDING_MAX),
        ("meadow_cottage",     BUILDING_MAX),
        ("meadow_windmill",    BUILDING_MAX),
        ("meadow_fountain",    BUILDING_MAX),
        ("meadow_tree",        SMALL_MAX),
        ("meadow_crystal_hub", BUILDING_MAX),
    ]),
    ("props_frost.png", 3, 2, PROPS_DIR, "props", [
        ("frost_igloo",        BUILDING_MAX),
        ("frost_watchtower",   BUILDING_MAX),
        ("frost_arch",         BUILDING_MAX),
        ("frost_crystal",      SMALL_MAX),
        ("frost_pine_tall",    SMALL_MAX),
        ("frost_pine_crystal", SMALL_MAX),
    ]),
    ("props_foundry.png", 3, 2, PROPS_DIR, "props", [
        ("foundry_steam_tower", BUILDING_MAX),
        ("foundry_workshop",    BUILDING_MAX),
        ("foundry_gears",       BUILDING_MAX),
        ("foundry_crucible",    BUILDING_MAX),
        ("foundry_ore_cart",    SMALL_MAX),
        ("foundry_crates_lamp", SMALL_MAX),
    ]),
    ("props_shared.png", 2, 2, PROPS_DIR, "props", [
        ("shared_portal", BUILDING_MAX),
        ("shared_stump",  SMALL_MAX),
        ("shared_lamp",   SMALL_MAX),
        ("shared_crates", SMALL_MAX),
    ]),
    ("npc_sheet.png", 3, 2, NPCS_DIR, "npcs", [
        ("cyber",   SMALL_MAX),
        ("woods",   SMALL_MAX),
        ("desert",  SMALL_MAX),
        ("meadow",  SMALL_MAX),
        ("frost",   SMALL_MAX),
        ("foundry", SMALL_MAX),
    ]),
    ("terrain_desert.png", 3, 2, TERRAIN_DIR, "terrain", [
        ("desert_boulder", BUILDING_MAX),
        ("desert_mesa",    BUILDING_MAX),
        ("desert_stairs",  BUILDING_MAX),
        ("desert_oasis",   BUILDING_MAX),
        ("desert_bridge",  BUILDING_MAX),
        ("desert_scatter", 256),
    ]),
    ("caves_sheet.png", 3, 2, CAVES_DIR, "caves", [
        ("meadow",  BUILDING_MAX),
        ("woods",   BUILDING_MAX),
        ("desert",  BUILDING_MAX),
        ("frost",   BUILDING_MAX),
        ("foundry", BUILDING_MAX),
        ("neon",    BUILDING_MAX),
    ]),
]


def is_bg_pixel(r, g, b, a, bg_rgb, tol=22):
    if a < 20:
        return True
    near_corner = abs(r - bg_rgb[0]) <= tol and abs(g - bg_rgb[1]) <= tol and abs(b - bg_rgb[2]) <= tol
    near_white = r >= WHITE_TOLERANCE and g >= WHITE_TOLERANCE and b >= WHITE_TOLERANCE and (max(r, g, b) - min(r, g, b)) <= 18
    return near_corner or near_white


def remove_outer_bg(img: Image.Image) -> Image.Image:
    """Flood-fill tu tat ca 4 mep ngoai de tach nen trang ma van giu nguyen mau trang ben trong vat the."""
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()
    corners = [px[0, 0][:3], px[w - 1, 0][:3], px[0, h - 1][:3], px[w - 1, h - 1][:3]]
    bg_rgb = tuple(sorted(c[i] for c in corners)[1] for i in range(3))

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


def trim_alpha(img: Image.Image, pad: int = 2) -> Image.Image:
    bbox = img.getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    return img.crop((
        max(0, x0 - pad),
        max(0, y0 - pad),
        min(img.width, x1 + pad),
        min(img.height, y1 + pad),
    ))


def resize_max(img: Image.Image, max_dim: int) -> Image.Image:
    w, h = img.size
    if max(w, h) <= max_dim:
        return img
    scale = max_dim / max(w, h)
    return img.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.Resampling.LANCZOS)


def main():
    PROPS_DIR.mkdir(parents=True, exist_ok=True)
    NPCS_DIR.mkdir(parents=True, exist_ok=True)
    TERRAIN_DIR.mkdir(parents=True, exist_ok=True)
    CAVES_DIR.mkdir(parents=True, exist_ok=True)

    manifest = {}
    if MANIFEST_PATH.exists():
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    manifest.setdefault("props", {})
    manifest.setdefault("npcs", {})
    manifest.setdefault("terrain", {})
    manifest.setdefault("caves", {})

    # Annotate buildings with calibrated anchorX, anchorY ratios
    if "buildings" in manifest:
        for bkey, meta in manifest["buildings"].items():
            ax, ay = LANDMARK_ANCHORS.get(bkey, (0.50, 0.88))
            meta["anchorX"] = ax
            meta["anchorY"] = ay

    total_new = 0
    for filename, cols, rows, out_dir, section, cells in SHEETS:
        src_path = RAW_DIR / filename
        if not src_path.exists():
            print(f"[MISSING] {src_path}")
            continue

        # Check if all outputs for this sheet already exist (fast-path for props/npcs)
        def make_out_name(sec, nm):
            if sec == "npcs": return f"npc_{nm}.png"
            if sec == "caves": return f"cave_{nm}.png"
            return f"{nm}.png"

        all_exist = all((out_dir / make_out_name(section, nm)).exists() for nm, _ in cells)
        if all_exist and section in ("props", "npcs"):
            for name, _ in cells:
                out_name = make_out_name(section, name)
                out_path = out_dir / out_name
                with Image.open(out_path) as existing:
                    w, h = existing.size
                manifest[section][name] = {
                    "file": f"assets/{section}/{out_name}",
                    "w": w,
                    "h": h,
                }
            continue

        sheet = Image.open(src_path).convert("RGBA")
        sw, sh = sheet.size
        cell_w = sw / cols
        cell_h = sh / rows

        for idx, (name, max_dim) in enumerate(cells):
            r = idx // cols
            c = idx % cols
            box = (round(c * cell_w), round(r * cell_h), round((c + 1) * cell_w), round((r + 1) * cell_h))
            tile = sheet.crop(box)
            tile = remove_outer_bg(tile)
            tile = trim_alpha(tile, pad=2)
            tile = resize_max(tile, max_dim)

            out_name = make_out_name(section, name)
            out_path = out_dir / out_name
            tile.save(out_path, optimize=True)

            rel_path = f"assets/{section}/{out_name}"
            manifest[section][name] = {
                "file": rel_path,
                "w": tile.width,
                "h": tile.height,
            }
            print(f"[OK] {rel_path} ({tile.width}x{tile.height})")
            total_new += 1

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nXong! Da tach moi {total_new} sprite va cap nhat {MANIFEST_PATH}")


if __name__ == "__main__":
    main()

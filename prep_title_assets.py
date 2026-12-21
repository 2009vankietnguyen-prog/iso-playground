"""
prep_title_assets.py — Xu ly 3 anh Title Screen trong assets_raw/ -> assets/title/
va cap nhat assets/manifest.json (giu nguyen cac muc da co).
"""
import json
from collections import deque
from pathlib import Path
from PIL import Image

RAW_DIR = Path("assets_raw")
OUT_DIR = Path("assets/title")
MANIFEST_PATH = Path("assets/manifest.json")

TITLE_PROPS_GRID = [
    # Hang tren
    "sky_airship",
    "hot_air_balloon",
    "cloud_bank",
    # Hang duoi
    "cloud_wisp",
    "distant_islet",
    "sail_boat",
]


def remove_outer_bg(img: Image.Image, white_tol: int = 236, corner_tol: int = 20) -> Image.Image:
    """Flood-fill CHI tu 4 mep ngoai de tach nen trang ma van giu chi tiet trang/vang ben trong."""
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()
    corners = [px[0, 0][:3], px[w - 1, 0][:3], px[0, h - 1][:3], px[w - 1, h - 1][:3]]
    bg_rgb = tuple(sorted(c[i] for c in corners)[1] for i in range(3))

    # Chi tach neu mep ngoai thuc su la nen sang/trang (hoac trong suot)
    is_light_bg = min(bg_rgb) >= 210

    visited = bytearray(w * h)
    q = deque()

    def is_bg(r, g, b, a):
        if a < 20:
            return True
        if not is_light_bg:
            return False
        near_corner = (
            abs(r - bg_rgb[0]) <= corner_tol
            and abs(g - bg_rgb[1]) <= corner_tol
            and abs(b - bg_rgb[2]) <= corner_tol
        )
        near_white = r >= white_tol and g >= white_tol and b >= white_tol and (max(r, g, b) - min(r, g, b)) <= 14
        return near_corner or near_white

    def try_push(x, y):
        idx = y * w + x
        if visited[idx]:
            return
        r, g, b, a = px[x, y]
        if is_bg(r, g, b, a):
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


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8")) if MANIFEST_PATH.exists() else {}
    title_manifest = {}

    # 1) title_bg -> giu full 16:9, resize toi da 1920x1080
    bg_src = RAW_DIR / "title_bg.png"
    if bg_src.exists():
        bg = Image.open(bg_src).convert("RGBA")
        if bg.width > 1920 or bg.height > 1080:
            bg.thumbnail((1920, 1080), Image.Resampling.LANCZOS)
        bg_out = OUT_DIR / "title_bg.png"
        bg.save(bg_out, optimize=True)
        title_manifest["title_bg"] = {"file": "assets/title/title_bg.png", "w": bg.width, "h": bg.height}
        print(f"[OK] assets/title/title_bg.png ({bg.width}x{bg.height})")
    else:
        print(f"[MISSING] {bg_src}")

    # 2) title_logo -> flood-fill tu mep ngoai, crop sat pad ~8px, max width 1024px
    logo_src = RAW_DIR / "title_logo.png"
    if logo_src.exists():
        logo = Image.open(logo_src).convert("RGBA")
        logo = remove_outer_bg(logo)
        logo = trim_alpha(logo, pad=8)
        if logo.width > 1024:
            sc = 1024 / logo.width
            logo = logo.resize((1024, max(1, round(logo.height * sc))), Image.Resampling.LANCZOS)
        logo_out = OUT_DIR / "title_logo.png"
        logo.save(logo_out, optimize=True)
        title_manifest["title_logo"] = {"file": "assets/title/title_logo.png", "w": logo.width, "h": logo.height}
        print(f"[OK] assets/title/title_logo.png ({logo.width}x{logo.height})")
    else:
        print(f"[MISSING] {logo_src}")

    # 3) title_props (luoi 3x2) -> flood-fill tu mep ngoai, crop sat, max 512px
    props_src = RAW_DIR / "title_props.png"
    if props_src.exists():
        sheet = Image.open(props_src).convert("RGBA")
        cols, rows = 3, 2
        cw, ch = sheet.width / cols, sheet.height / rows
        for idx, name in enumerate(TITLE_PROPS_GRID):
            r, c = divmod(idx, cols)
            cell = sheet.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
            cell = remove_outer_bg(cell)
            cell = trim_alpha(cell, pad=2)
            if max(cell.width, cell.height) > 512:
                sc = 512 / max(cell.width, cell.height)
                cell = cell.resize((max(1, round(cell.width * sc)), max(1, round(cell.height * sc))), Image.Resampling.LANCZOS)
            out_p = OUT_DIR / f"{name}.png"
            cell.save(out_p, optimize=True)
            title_manifest[name] = {"file": f"assets/title/{name}.png", "w": cell.width, "h": cell.height}
            print(f"[OK] assets/title/{name}.png ({cell.width}x{cell.height})")
    else:
        print(f"[MISSING] {props_src}")

    manifest["title"] = title_manifest
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nXong! Da cap nhat muc 'title' ({len(title_manifest)} file) trong {MANIFEST_PATH}")


if __name__ == "__main__":
    main()

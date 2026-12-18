#!/usr/bin/env python3
"""Generate every AnUIme logo, icon, favicon and social asset from the one approved master.

The master is brand/anuime-logo-lockup.png: the square lockup on navy that vikky approved
(rounded window, sparkle star, ^_^ face, "AnUIme" wordmark). Nothing here redraws the logo.
Every output is a crop, a resize or a background key of that same artwork, so all assets match.
"""

from __future__ import annotations

from pathlib import Path
from shutil import copyfile

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
MASTER = ROOT / "brand" / "anuime-logo-lockup.png"
PUBLIC = ROOT / "public"
LOGO = PUBLIC / "logo"
RESAMPLE = Image.Resampling.LANCZOS
LIGHT_INK = np.array([7, 21, 47], dtype=float)  # #07152F, used for text on light surfaces


def save_png(image: Image.Image, path: Path) -> None:
    image.save(path, "PNG", optimize=True, compress_level=9)


def contain(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    result = image.copy()
    result.thumbnail(size, RESAMPLE)
    return result


def background_color(master: Image.Image) -> np.ndarray:
    pixels = np.asarray(master.convert("RGB"), dtype=float)
    edge = np.concatenate([pixels[:64].reshape(-1, 3), pixels[-64:].reshape(-1, 3)])
    return np.median(edge, axis=0)


def content_box(master: Image.Image, bg: np.ndarray) -> tuple[int, int, int, int]:
    pixels = np.asarray(master.convert("RGB"), dtype=float)
    mask = np.abs(pixels - bg).max(axis=2) > 40
    ys, xs = np.where(mask)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def pad_box(box: tuple[int, int, int, int], pad: int, size: tuple[int, int]) -> tuple[int, int, int, int]:
    return (max(0, box[0] - pad), max(0, box[1] - pad), min(size[0], box[2] + pad), min(size[1], box[3] + pad))


def mark_box(master: Image.Image, bg: np.ndarray, box: tuple[int, int, int, int]) -> tuple[int, int, int, int]:
    """The mark ends at the first empty column gap between the star and the 'A'."""
    pixels = np.asarray(master.convert("RGB"), dtype=float)
    mask = np.abs(pixels - bg).max(axis=2) > 40
    columns = mask[box[1] : box[3], :].any(axis=0)
    width = box[2] - box[0]
    for x in range(box[0] + round(width * 0.25), box[0] + round(width * 0.5)):
        if not columns[x] and not columns[x + 1]:
            sub = mask[:, box[0] : x]
            ys = np.where(sub.any(axis=1))[0]
            return box[0], int(ys.min()), x, int(ys.max()) + 1
    raise RuntimeError("Could not find the gap between the logo mark and the wordmark")


def key_out(image: Image.Image, bg: np.ndarray, *, light_surface: bool = False) -> Image.Image:
    """Turn the navy background transparent (colour-to-alpha), keeping edges smooth."""
    rgb = np.asarray(image.convert("RGB"), dtype=float)
    diff = rgb - bg
    # Every part of the logo is lighter than the navy, so only brighter-than-background
    # differences count. A small floor drops the faint grain in the master's background.
    alpha = np.clip(np.clip(diff, 0, None) / (255 - bg), 0, 1).max(axis=2)
    alpha = np.clip((alpha - 0.07) / 0.75, 0, 1)
    safe = np.maximum(alpha, 1e-6)[..., None]
    fg = np.clip(bg + diff / safe, 0, 255)
    if light_surface:
        # Off-white letters and face become navy so they read on white. Coloured parts stay.
        saturation = fg.max(axis=2) - fg.min(axis=2)
        whiteish = ((fg.min(axis=2) > 170) & (saturation < 40))[..., None]
        fg = np.where(whiteish, LIGHT_INK, fg)
    out = np.dstack([fg, alpha * 255]).round().astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def on_canvas(art: Image.Image, size: tuple[int, int], fill: float, bg_rgb: tuple[int, int, int]) -> Image.Image:
    canvas = Image.new("RGB", size, bg_rgb)
    fitted = contain(art, (round(size[0] * fill), round(size[1] * fill)))
    canvas.paste(fitted, ((size[0] - fitted.width) // 2, (size[1] - fitted.height) // 2))
    return canvas


def transparent_canvas(art: Image.Image, size: tuple[int, int], fill: float) -> Image.Image:
    canvas = Image.new("RGBA", size, (0, 0, 0, 0))
    fitted = contain(art, (round(size[0] * fill), round(size[1] * fill)))
    canvas.alpha_composite(fitted, ((size[0] - fitted.width) // 2, (size[1] - fitted.height) // 2))
    return canvas


def main() -> None:
    LOGO.mkdir(parents=True, exist_ok=True)
    master = Image.open(MASTER).convert("RGB")
    bg = background_color(master)
    bg_rgb = tuple(int(round(v)) for v in bg)

    box = content_box(master, bg)
    mark = mark_box(master, bg, box)
    wordmark_crop = master.crop(pad_box(box, round(master.height * 0.02), master.size))
    mark_pad = round(master.height * 0.015)
    mark_art = master.crop(mark)  # ends exactly at the gap before the "A"
    mark_crop = Image.new("RGB", (mark_art.width + 2 * mark_pad, mark_art.height + 2 * mark_pad), bg_rgb)
    mark_crop.paste(mark_art, (mark_pad, mark_pad))

    # Transparent wordmarks and marks for dark and light surfaces.
    dark_wordmark = key_out(wordmark_crop, bg)
    light_wordmark = key_out(wordmark_crop, bg, light_surface=True)
    save_png(dark_wordmark, LOGO / "dark_theme_logo.png")
    save_png(light_wordmark, LOGO / "light_theme_logo.png")
    # Navigation copies: 960px wide is sharp at 2x for any header size the site uses.
    save_png(contain(dark_wordmark, (960, 960)), LOGO / "dark_theme_logo_site.png")
    save_png(contain(light_wordmark, (960, 960)), LOGO / "light_theme_logo_site.png")
    save_png(transparent_canvas(key_out(mark_crop, bg), (1024, 1024), 0.88), LOGO / "mark_for_dark.png")
    save_png(
        transparent_canvas(key_out(mark_crop, bg, light_surface=True), (1024, 1024), 0.88),
        LOGO / "mark_for_light.png",
    )

    # Small marks for the compact header logo.
    save_png(Image.open(LOGO / "mark_for_dark.png").resize((192, 192), RESAMPLE), LOGO / "mark_for_dark_site.png")
    save_png(Image.open(LOGO / "mark_for_light.png").resize((192, 192), RESAMPLE), LOGO / "mark_for_light_site.png")

    # App icons: the same mark on the master's own navy.
    primary_icon = on_canvas(mark_crop, (1024, 1024), 0.78, bg_rgb)
    maskable_icon = on_canvas(mark_crop, (1024, 1024), 0.62, bg_rgb)
    favicon_icon = on_canvas(mark_crop, (1024, 1024), 0.94, bg_rgb)
    save_png(primary_icon, LOGO / "app_icon_1024.png")
    save_png(maskable_icon, LOGO / "maskable_icon_1024.png")

    for path, size, source in [
        (LOGO / "favicon_16.png", 16, favicon_icon),
        (LOGO / "favicon_32.png", 32, favicon_icon),
        (LOGO / "favicon_48.png", 48, favicon_icon),
        (LOGO / "apple_touch_icon_180.png", 180, primary_icon),
        (LOGO / "android_chrome_192.png", 192, primary_icon),
        (LOGO / "android_chrome_512.png", 512, primary_icon),
        (LOGO / "mstile_150.png", 150, primary_icon),
    ]:
        save_png(source.resize((size, size), RESAMPLE), path)
    save_png(maskable_icon.resize((512, 512), RESAMPLE), LOGO / "maskable_icon_512.png")

    favicon_icon.save(PUBLIC / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    copyfile(LOGO / "favicon_16.png", PUBLIC / "favicon-16x16.png")
    copyfile(LOGO / "favicon_32.png", PUBLIC / "favicon-32x32.png")
    copyfile(LOGO / "apple_touch_icon_180.png", PUBLIC / "apple-touch-icon.png")
    copyfile(LOGO / "android_chrome_192.png", PUBLIC / "android-chrome-192x192.png")
    copyfile(LOGO / "android_chrome_512.png", PUBLIC / "android-chrome-512x512.png")
    copyfile(LOGO / "maskable_icon_512.png", PUBLIC / "maskable-icon-512x512.png")
    copyfile(LOGO / "mstile_150.png", PUBLIC / "mstile-150x150.png")

    # Social cards: the approved lockup itself, centred on its own navy.
    transparent_social = transparent_canvas(dark_wordmark, (1200, 630), 0.84)
    save_png(transparent_social, LOGO / "social_logo_transparent.png")
    save_png(transparent_social, LOGO / "social_logo.png")
    for name, size in [
        ("og_image.png", (1200, 630)),
        ("twitter_card.png", (1200, 600)),
        ("github_social_preview.png", (1280, 640)),
    ]:
        save_png(on_canvas(wordmark_crop, size, 0.8, bg_rgb), LOGO / name)


if __name__ == "__main__":
    main()

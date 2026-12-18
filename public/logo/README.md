# AnUIme brand assets

## Source

Everything here is generated from one approved master, `brand/anuime-logo-lockup.png` (the
square lockup on navy with the window, sparkle star, ^_^ face and wordmark). Do not redraw or
regenerate the logo with an image model; crop and resize this master so every asset matches.

## Masters

- `dark_theme_logo.png`: transparent full-size wordmark for dark surfaces (off-white lettering).
- `light_theme_logo.png`: transparent full-size wordmark for light surfaces (navy lettering).
- `mark_for_dark.png` and `mark_for_light.png`: transparent square logo marks (1024px).

## Web delivery

- `*_theme_logo_site.png`: 960px transparent wordmarks used by `SiteLogo`.
- `mark_for_*_site.png`: 192px marks used by the compact `SiteLogo`.
- `favicon_16.png`, `favicon_32.png`, and `favicon_48.png`: browser icon sizes.
- `apple_touch_icon_180.png`: Apple home-screen icon.
- `android_chrome_192.png` and `android_chrome_512.png`: installable web-app icons.
- `maskable_icon_512.png`: safe-zone PWA icon.
- `mstile_150.png`: Microsoft tile icon.

## Social

- `og_image.png`: 1200×630 Open Graph card.
- `twitter_card.png`: 1200×600 social card.
- `github_social_preview.png`: 1280×640 GitHub repository preview.
- `social_logo_transparent.png`: transparent 1200×630 wordmark canvas.

Conventional browser copies are also published at the root of `public/`, including the multi-size
`favicon.ico`, Apple touch icon, Android icons, maskable icon, Microsoft tile and manifest.

Regenerate all derived assets after updating the master:

```bash
python3 scripts/generate-brand-assets.py
```

# Fonts and licences

Every typeface the site ships, checked against the `LICENSE` file inside its npm package on
2026-12-22. All of them use the SIL Open Font License 1.1, which allows use on commercial sites.
The licence text ships with each package.

| Typeface         | Used for       | Weights               | Package                              | Copyright                                |
| ---------------- | -------------- | --------------------- | ------------------------------------ | ---------------------------------------- |
| Inter            | Kira           | 400 to 700 (variable) | `@fontsource-variable/inter` 5.3.0   | 2016 The Inter Project Authors           |
| Zen Maru Gothic  | Mochi          | 500, 700, 900         | `@fontsource/zen-maru-gothic` 5.3.0  | 2021 The Zen Maru Gothic Project Authors |
| Barlow           | Atlas          | 500, 600, 700         | `@fontsource/barlow` 5.3.0           | 2017 The Barlow Project Authors          |
| Barlow Condensed | Atlas headings | 600, 700              | `@fontsource/barlow-condensed` 5.3.0 | 2017 The Barlow Project Authors          |

Geist, Geist Mono and JetBrains Mono carry the site's own text and code. Their packages hold their
licences too.

Only the Latin files of Zen Maru Gothic ship: the full family holds thousands of Japanese letters.
A browser downloads a face only when text on the page uses it, so a page dressed as one character
loads that character's font and not the others.

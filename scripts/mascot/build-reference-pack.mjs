#!/usr/bin/env node
// Builds a character's locked 8-sheet reference pack for Make Mascot.
//
//   NEON_AI_GATEWAY_BASE_URL=… NEON_AI_GATEWAY_TOKEN=… \
//   node scripts/mascot/build-reference-pack.mjs kira --refs path/to/approved-concept-art
//
// Run it where the gateway is reachable (a PC or a server, not the dev container).
// The pack is made once: a sheet that already exists is never generated again.
// The script writes pack.json with "approved": false. Generation stays closed for
// the character until a person has looked at all 8 sheets and set it to true.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";

const SPECS = {
  kira: "Kira Tsukishiro, 19. Black hair, chin-length in front and longer at the back, never a long ponytail. Violet-grey eyes. A cybernetic right forearm with a thin silver seam where it meets the elbow. Midnight-black high-collar coat cut short at the back, silver piping, violet light seams. Twin blades: Hikari (light) and Kurayami (dark), exactly two swords.",
  mochi:
    "Yume Mochizuki, called Mochi, 17. Pink-to-lavender gradient hair in two loose buns with ribbon tails. Large amber eyes. Layered cream and sakura robe with oversized sleeves, a lavender bow, crescent hairpins, a halo of pearls. One celestial staff, Luminelle. A faint static shimmer along her left side.",
  atlas:
    "Atlas Rennick, 28. Dark brown skin, short beard, close-cropped hair with a grey streak. Steel-blue eyes. A burn scar across his left palm. Heavy modular workwear. Gridforge, a gauntlet that unfolds into one structural hammer. Rivet, a palm-sized repair drone.",
};

const PROPS = {
  kira: "her twin blades Hikari and Kurayami, drawn and sheathed, with hilt and edge details",
  mochi: "her staff Luminelle, front and side, with the pearls and the crescent head",
  atlas: "the Gridforge gauntlet, its hammer form, his hand tools and the drone Rivet",
};

const SHEETS = [
  [
    "front",
    "01-front-turnaround.png",
    "Front turnaround, full body, neutral standing pose, arms slightly away from the body.",
  ],
  [
    "side-back",
    "02-side-back-turnaround.png",
    "Side view and back view, full body, same neutral pose, side by side.",
  ],
  [
    "face",
    "03-face-closeup.png",
    "Face close-up, neutral expression, front and three-quarter view, with separate detail callouts of one eye and the hair.",
  ],
  [
    "expressions",
    "04-expression-sheet.png",
    "Expression sheet: exactly 8 head-and-shoulders faces in a 4 by 2 grid: neutral, smiling, determined, surprised, apologetic, curious, laughing, tired.",
  ],
  [
    "outfit",
    "05-outfit-sheet.png",
    "Outfit sheet: the default outfit, front and back, with flat detail callouts of the collar, sleeves and footwear.",
  ],
  ["props", "06-signature-props.png", "Signature prop sheet: {props}. No character, props only."],
  [
    "style",
    "07-colour-line-style.png",
    "Colour and line style card: the palette as labelled flat swatches, a line weight sample, and one small bust showing the shading style.",
  ],
  [
    "actions",
    "08-signature-actions.png",
    "Three signature action poses, full body, side by side, each with the signature props in use.",
  ],
];

const [character, ...rest] = process.argv.slice(2);
if (!SPECS[character]) {
  console.error("Usage: build-reference-pack.mjs <kira|mochi|atlas> [--refs dir] [--out dir]");
  process.exit(1);
}
const option = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
const outDir = resolve(option("--out") ?? join("public", "mascot", "reference", character));
const refsDir = option("--refs");
const base = process.env.NEON_AI_GATEWAY_BASE_URL?.replace(/\/+$/u, "");
const token = process.env.NEON_AI_GATEWAY_TOKEN;
if (!base || !token) {
  console.error("Set NEON_AI_GATEWAY_BASE_URL and NEON_AI_GATEWAY_TOKEN.");
  process.exit(1);
}
const model = process.env.MASCOT_IMAGE_MODEL || "gemini-nano-banana-2-1";

const MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};
const toPart = (path) => ({
  type: "image_url",
  image_url: {
    url: `data:${MIME[extname(path).toLowerCase()] ?? "image/png"};base64,${readFileSync(path).toString("base64")}`,
  },
});

async function generate(prompt, imagePaths) {
  const response = await fetch(`${base}/v1/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        { role: "user", content: [{ type: "text", text: prompt }, ...imagePaths.map(toPart)] },
      ],
    }),
  });
  if (!response.ok) throw new Error(`Gateway answered ${response.status}`);
  const payload = await response.json();
  const message = payload.choices?.[0]?.message;
  const text = typeof message?.content === "string" ? message.content : "";
  const url =
    message?.images?.[0]?.image_url?.url ??
    (Array.isArray(message?.content)
      ? message.content.find((part) => part.image_url)?.image_url.url
      : undefined) ??
    text.match(/data:image\/[\w.+-]+;base64,[\w+/=]+/u)?.[0] ??
    text.match(/https:\/\/[^\s)"']+/u)?.[0];
  if (payload.data?.[0]?.b64_json) return Buffer.from(payload.data[0].b64_json, "base64");
  if (!url) throw new Error("The model returned no image.");
  if (url.startsWith("data:")) return Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
  return Buffer.from(await (await fetch(url)).arrayBuffer());
}

mkdirSync(outDir, { recursive: true });
const concept = refsDir
  ? readdirSync(refsDir)
      .filter((file) => MIME[extname(file).toLowerCase()])
      .slice(0, 3)
      .map((file) => join(refsDir, file))
  : [];

for (const [id, file, brief] of SHEETS) {
  const target = join(outDir, file);
  if (existsSync(target)) {
    console.log(`kept      ${file} (the pack is never regenerated)`);
    continue;
  }
  // Later sheets are drawn from the earlier ones, so the pack agrees with itself.
  const earlier = SHEETS.map(([, name]) => join(outDir, name)).filter((path) => existsSync(path));
  const references = [...earlier.slice(0, 3), ...concept].slice(0, 4);
  const prompt = [
    `Character model sheet for ${SPECS[character]}`,
    references.length > 0
      ? "Match the attached images exactly: same face, hair, outfit, palette and line style."
      : "",
    `Sheet: ${brief.replace("{props}", PROPS[character])}`,
    "Flat neutral light-grey background, clean anime cel shading, consistent line weight, no text other than small labels, no watermark, no logo.",
  ]
    .filter(Boolean)
    .join("\n");
  process.stdout.write(`drawing   ${file} … `);
  writeFileSync(target, await generate(prompt, references));
  console.log(`done (${id})`);
}

const manifestPath = join(outDir, "pack.json");
if (!existsSync(manifestPath)) {
  writeFileSync(
    manifestPath,
    `${JSON.stringify(
      {
        character,
        approved: false,
        approvedBy: null,
        createdAt: new Date().toISOString(),
        sheets: Object.fromEntries(SHEETS.map(([id, file]) => [id, file])),
      },
      null,
      2,
    )}\n`,
  );
}
console.log(
  `\nPack written to ${outDir}. Review all 8 sheets, then set "approved": true in pack.json.`,
);

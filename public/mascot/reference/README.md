# Make Mascot reference packs

Each character gets one folder here (`kira/`, `mochi/`, `atlas/`) with 8 locked sheets and a
`pack.json`. Build a pack once with `node scripts/mascot/build-reference-pack.mjs <character>`.

Generation for a character stays closed until its `pack.json` says `"approved": true`.
A pack is never regenerated: the script skips every sheet that already exists.

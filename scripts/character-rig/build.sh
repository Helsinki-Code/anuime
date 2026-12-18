#!/usr/bin/env bash
# Rig and animate the runtime character models in Blender (bpy), then re-measure framing.
#
#   scripts/character-rig/build.sh <dir-with-unrigged-runtime-glbs> [python-with-bpy]
#
# The unrigged inputs are what scripts/character-runtime.mjs writes (<id>-desktop.glb and
# <id>-mobile.glb). Outputs replace public/characters/3d-models/<id>-{desktop,mobile}.glb.
# Skeleton landmarks and every clip live in characters.py.
set -euo pipefail
src=${1:?unrigged model folder}
py=${2:-python}
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
out=$(mktemp -d)
for id in kira mochi atlas; do
  for variant in desktop mobile; do
    "$py" "$here/pipeline.py" -- "$id" "$src/$id-$variant.glb" "$out/$id-$variant.glb"
  done
done
"$py" "$here/finish.py" "$out"/*.glb
cp "$out"/*.glb "$root/public/characters/3d-models/"
node "$root/scripts/measure-character-framing.mjs"

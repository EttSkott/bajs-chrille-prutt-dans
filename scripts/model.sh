#!/usr/bin/env bash
set -euo pipefail
mkdir -p tmp public/model
transform() {
  npx --yes @gltf-transform/cli@4.2.1 "$@"
}
transform simplify assets/BajsChrille.glb tmp/simplified.glb --ratio 0.36 --error 0.002
transform jpeg tmp/simplified.glb tmp/atlas.glb --quality 90
transform meshopt tmp/atlas.glb public/model/chrille.glb --level medium
ls -lh public/model/
